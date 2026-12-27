import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { searchRateLimit, getClientIp } from "@/lib/rate-limit";
import { formatAccountHandle } from "@/lib/username-auth";
import { filterSpouralTournaments } from "@/lib/tournament-scope";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const limit = searchRateLimit(ip);
  if (!limit.success) {
    return NextResponse.json(
      { error: "Too many search requests. Please slow down." },
      { status: 429 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") || "").trim().toLowerCase();
    const mode = searchParams.get("mode") || "account";
    const orgSlug = searchParams.get("orgSlug")?.trim() || null;

    // 1. Authenticate user session
    const supabaseUser = await createClient();
    const {
      data: { user },
    } = await supabaseUser.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const serviceClient = createServiceClient();

    // 2. Verify platform admin role
    const { data: superAdminRole } = await serviceClient
      .from("admin_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    const isSuperAdmin = !!superAdminRole;
    let targetOrgId: string | null = null;

    if (orgSlug) {
      const { data: org, error: orgErr } = await serviceClient
        .from("organizations")
        .select("id, slug, deal_status")
        .eq("slug", orgSlug)
        .maybeSingle();

      if (orgErr || !org) {
        return NextResponse.json({ error: "Organization not found" }, { status: 404 });
      }

      targetOrgId = org.id;

      if (!isSuperAdmin) {
        const { data: orgRole } = await serviceClient
          .from("org_admin_roles")
          .select("role")
          .eq("org_id", org.id)
          .eq("user_id", user.id)
          .maybeSingle();

        if (!orgRole || org.deal_status !== "active") {
          return NextResponse.json(
            { error: "Forbidden: Not an authorized admin for this organization." },
            { status: 403 }
          );
        }
      }
    } else {
      // Platform tournament search requires platform admin
      if (!isSuperAdmin) {
        return NextResponse.json(
          { error: "Forbidden: Platform administrator permissions required." },
          { status: 403 }
        );
      }
    }

    // 3. Handle Mode: "account" (Google / Supabase Auth users)
    if (mode === "account") {
      const { data: userData, error: userError } = await serviceClient.auth.admin.listUsers({
        perPage: 1000,
      });

      if (userError || !userData?.users) {
        return NextResponse.json({ error: "Failed to list users" }, { status: 500 });
      }

      let matchedUsers = userData.users;

      if (query) {
        matchedUsers = matchedUsers.filter((u) => {
          const email = (u.email || "").toLowerCase();
          const username = (u.user_metadata?.username || "").toLowerCase();
          const fullName = (
            u.user_metadata?.full_name ||
            u.user_metadata?.name ||
            ""
          ).toLowerCase();
          const id = (u.id || "").toLowerCase();

          return email.includes(query) || username.includes(query) || fullName.includes(query) || id.startsWith(query);
        });
      }

      const results = matchedUsers.slice(0, 12).map((u) => {
        const fullName =
          u.user_metadata?.username ||
          u.user_metadata?.full_name ||
          u.user_metadata?.name ||
          u.email?.split("@")[0] ||
          "User";
        const avatarUrl =
          u.user_metadata?.avatar_url ||
          u.user_metadata?.picture ||
          null;

        return {
          id: u.id,
          email: formatAccountHandle(u.email, u.user_metadata),
          fullName,
          avatarUrl,
          createdAt: u.created_at,
        };
      });

      return NextResponse.json({ results });
    }

    // 4. Handle Mode: "team" (Past registrations)
    if (mode === "team") {
      // Scope to tournaments: Org's tournaments only if orgSlug, else SPOURAL'27 only
      let tourneyQuery = serviceClient.from("tournaments").select("id, name, slug, point_system");

      if (targetOrgId) {
        tourneyQuery = tourneyQuery.eq("org_id", targetOrgId);
      } else {
        tourneyQuery = tourneyQuery.is("org_id", null);
      }

      const { data: rawTournaments, error: tourneyErr } = await tourneyQuery;
      const tournaments = targetOrgId ? (rawTournaments || []) : filterSpouralTournaments(rawTournaments || []);
      if (tourneyErr || tournaments.length === 0) {
        return NextResponse.json({ results: [] });
      }

      const tourneyMap = new Map<string, string>();
      tournaments.forEach((t) => tourneyMap.set(t.id, t.name));
      const tournamentIds = tournaments.map((t) => t.id);

      let teamsQuery = serviceClient
        .from("tournament_teams")
        .select(`
          id,
          tournament_id,
          user_id,
          team_name,
          captain_name,
          whatsapp,
          logo_url,
          created_at,
          tournament_players (
            id,
            player_name,
            is_substitute
          )
        `)
        .in("tournament_id", tournamentIds)
        .order("created_at", { ascending: false });

      if (query) {
        teamsQuery = teamsQuery.or(
          `team_name.ilike.%${query}%,captain_name.ilike.%${query}%,whatsapp.ilike.%${query}%`
        );
      }

      teamsQuery = teamsQuery.limit(15);

      const { data: teams, error: teamsErr } = await teamsQuery;
      if (teamsErr) {
        console.error("Error fetching teams for search:", teamsErr);
        return NextResponse.json({ error: teamsErr.message }, { status: 500 });
      }

      if (!teams || teams.length === 0) {
        return NextResponse.json({ results: [] });
      }

      // Collect unique user_ids to resolve email and name
      const userIds = Array.from(
        new Set(teams.map((t: any) => t.user_id).filter(Boolean))
      ) as string[];

      const userMap = new Map<string, { email: string; fullName: string }>();
      if (userIds.length > 0) {
        const { data: userData } = await serviceClient.auth.admin.listUsers({ perPage: 1000 });
        if (userData?.users) {
          userData.users.forEach((u) => {
            if (userIds.includes(u.id)) {
              userMap.set(u.id, {
                email: u.email || "",
                fullName:
                  u.user_metadata?.full_name ||
                  u.user_metadata?.name ||
                  u.email?.split("@")[0] ||
                  "",
              });
            }
          });
        }
      }

      const results = teams.map((team: any) => {
        const userInfo = userMap.get(team.user_id);
        const regularPlayers = (team.tournament_players || [])
          .filter((p: any) => !p.is_substitute)
          .map((p: any) => ({ player_name: p.player_name }));
        const substitutePlayer = (team.tournament_players || []).find(
          (p: any) => p.is_substitute
        );

        return {
          id: team.id,
          userId: team.user_id,
          teamName: team.team_name,
          captainName: team.captain_name,
          whatsapp: team.whatsapp,
          logoUrl: team.logo_url,
          tournamentId: team.tournament_id,
          tournamentName: tourneyMap.get(team.tournament_id) || "Tournament",
          createdAt: team.created_at,
          userEmail: userInfo?.email || "",
          userFullName: userInfo?.fullName || "",
          players: regularPlayers,
          substituteName: substitutePlayer?.player_name || "",
        };
      });

      return NextResponse.json({ results });
    }

    return NextResponse.json({ error: "Invalid search mode" }, { status: 400 });
  } catch (err: any) {
    console.error("Admin search users error:", err);
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
