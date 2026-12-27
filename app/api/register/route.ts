import { NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { purgeCacheTag } from "@/lib/cached-queries";
import { registrationFormSchema } from "@/lib/validators";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { filterSpouralTournaments, isSpouralTournament } from "@/lib/tournament-scope";
import {
  generateRegistrationId,
  uploadPaymentScreenshot,
  uploadTeamLogo,
  createInitialsLogoAndUpload,
  validateRegistrationAgainstBans,
} from "@/lib/registration";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { formatIndianPhone, getPlacementPoints } from "@/lib/utils";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = rateLimit(ip);
  if (!limit.success) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute." },
      { status: 429 },
    );
  }

  try {
    const formData = await request.formData();
    const logo = formData.get("logo");
    const existingLogoUrl = formData.get("existing_logo_url");
    const dataRaw = formData.get("data");
    const rawUserId = formData.get("user_id");
    const tournamentId = formData.get("tournament_id");

    if (typeof dataRaw !== "string" || typeof rawUserId !== "string" || typeof tournamentId !== "string") {
      return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
    }

    const parsed = registrationFormSchema.safeParse(JSON.parse(dataRaw));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Validation failed" },
        { status: 400 },
      );
    }

    const data = parsed.data;

    // 1. Authenticate caller session
    const userClient = await createClient();
    const { data: { user: currentUser } } = await userClient.auth.getUser();

    if (!currentUser) {
      return NextResponse.json(
        { error: "Unauthorized: Please log in to register." },
        { status: 401 }
      );
    }

    const supabase = createServiceClient();
    let userId = currentUser.id;

    // 2. Only allow registering for another user if caller is an authorized admin
    if (rawUserId && rawUserId !== currentUser.id && rawUserId !== currentUser.email) {
      const [{ data: superAdminRole }, { data: orgRoles }] = await Promise.all([
        supabase.from("admin_roles").select("role").eq("user_id", currentUser.id).maybeSingle(),
        supabase.from("org_admin_roles").select("role").eq("user_id", currentUser.id).limit(1),
      ]);

      const isAdmin = !!superAdminRole || (orgRoles && orgRoles.length > 0);
      if (!isAdmin) {
        return NextResponse.json(
          { error: "Forbidden: You cannot register teams on behalf of another user." },
          { status: 403 }
        );
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (emailRegex.test(rawUserId)) {
        const { data: userData, error: userError } = await supabase
          .schema('auth')
          .from('users')
          .select('id')
          .eq('email', rawUserId.toLowerCase())
          .maybeSingle();

        if (userError || !userData) {
          return NextResponse.json(
            { error: `User with email "${rawUserId}" not found in auth system.` },
            { status: 404 }
          );
        }
        userId = userData.id;
      } else {
        userId = rawUserId;
      }
    }

    // --- BAN SYSTEM Safeguard Check ---
    const allPlayerNames = [
      ...data.players.map((p) => p.player_name),
      ...(data.substitute_name ? [data.substitute_name] : []),
    ];
    const banCheck = await validateRegistrationAgainstBans({
      userId,
      whatsapp: data.whatsapp,
      teamName: data.team_name,
      playerNames: allPlayerNames,
    });

    if (banCheck.isBanned) {
      return NextResponse.json(
        { error: banCheck.reason },
        { status: 403 }
      );
    }

    // Fetch tournament details
    const { data: tournament, error: tournamentError } = await supabase
      .from("tournaments")
      .select("*")
      .eq("id", tournamentId)
      .single();

    if (tournamentError || !tournament || !isSpouralTournament(tournament)) {
      return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
    }

    if (tournament.status !== "registration") {
      return NextResponse.json(
        { error: "Registration is closed" },
        { status: 403 },
      );
    }

    // Get registered teams count
    const { count: registeredCount } = await supabase
      .from("tournament_teams")
      .select("*", { count: "exact", head: true })
      .eq("tournament_id", tournamentId)
      .eq("payment_status", "verified");

    const registered = registeredCount || 0;

    // Check slot availability (skip for unlimited registration)
    const isUnlimited = tournament.registration_type === "unlimited" || tournament.max_teams === null || tournament.max_teams <= 0;
    if (!isUnlimited && registered >= tournament.max_teams) {
      return NextResponse.json(
        { error: "All team slots are filled" },
        { status: 403 },
      );
    }

    // Check if the user already has a registration for this tournament
    const { data: userExistingTeam } = await supabase
      .from("tournament_teams")
      .select("id, payment_status")
      .eq("tournament_id", tournamentId)
      .eq("user_id", userId)
      .not("payment_status", "eq", "rejected")
      .maybeSingle();

    if (userExistingTeam) {
      const statusText = userExistingTeam.payment_status === "verified" ? "a verified" : "a pending";
      return NextResponse.json(
        { error: `You already have ${statusText} registration for this tournament.` },
        { status: 409 },
      );
    }

    // Check if team name taken in this tournament
    const { data: existingTeam } = await supabase
      .from("tournament_teams")
      .select("id")
      .eq("tournament_id", tournamentId)
      .ilike("team_name", data.team_name.trim())
      .maybeSingle();

    if (existingTeam) {
      return NextResponse.json(
        { error: "Team name already taken in this tournament" },
        { status: 409 },
      );
    }

    // Check if they won a free slot in the last completed tournament (only if current tournament has a fee > 0)
    let userHasFreeSlot = false;
    let freeSlotDiscount = 0;
    let freeSlotSourceTournamentId: string | null = null;

    if (tournament.entry_fee > 0) {
      let tourneyQuery = supabase
        .from("tournaments")
        .select("id, name, slug, entry_fee, prize_distribution, point_system")
        .eq("status", "completed")
        .ilike("game", (tournament.game || "").trim())
        .neq("id", tournamentId);

      if (tournament.org_id) {
        tourneyQuery = tourneyQuery.eq("org_id", tournament.org_id);
      } else {
        tourneyQuery = tourneyQuery.is("org_id", null);
      }

      const { data: rawCompletedTournaments } = await tourneyQuery
        .order("created_at", { ascending: false })
        .limit(10);
      const lastCompletedTournaments = filterSpouralTournaments(rawCompletedTournaments || []);

      if (lastCompletedTournaments && lastCompletedTournaments.length > 0) {
        for (const targetTourney of lastCompletedTournaments) {
          // Optimization check: Did the user even participate with a verified team in this completed tournament?
          const { data: userParticipation } = await supabase
            .from("tournament_teams")
            .select("id")
            .eq("tournament_id", targetTourney.id)
            .eq("user_id", userId)
            .eq("payment_status", "verified")
            .limit(1);

          if (!userParticipation || userParticipation.length === 0) {
            // User did not participate in this tournament, skip computing leaderboard
            continue;
          }

          // Check if user has already claimed a free slot from this targetTourney in a non-rejected registration
          const { data: existingClaim } = await supabase
            .from("tournament_teams")
            .select("id")
            .eq("user_id", userId)
            .eq("free_slot_source_tournament_id", targetTourney.id)
            .neq("payment_status", "rejected")
            .limit(1);

          if (existingClaim && existingClaim.length > 0) {
            // User already claimed free slot from this targetTourney
            continue;
          }

          const { data: matches } = await supabase
            .from("tournament_matches")
            .select("id")
            .eq("tournament_id", targetTourney.id);
          const matchIds = matches?.map(m => m.id) || [];

          if (matchIds.length > 0) {
            const { data: results } = await supabase
              .from("match_results")
              .select("team_id, kills, points, placement")
              .in("match_id", matchIds);

            const { data: lastTeams } = await supabase
              .from("tournament_teams")
              .select("id, user_id")
              .eq("tournament_id", targetTourney.id)
              .eq("payment_status", "verified");

            const teamStats = new Map();
            lastTeams?.forEach(team => {
              teamStats.set(team.id, { ...team, total_points: 0, total_kills: 0, total_placement_points: 0 });
            });

            results?.forEach(result => {
              const team = teamStats.get(result.team_id);
              if (team) {
                team.total_points += result.points;
                team.total_kills += result.kills;
                team.total_placement_points += getPlacementPoints(result.placement || 0);
              }
            });

            const sortedWinners = Array.from(teamStats.values())
              .sort((a, b) => {
                if (b.total_points !== a.total_points) return b.total_points - a.total_points;
                if (b.total_placement_points !== a.total_placement_points) return b.total_placement_points - a.total_placement_points;
                return b.total_kills - a.total_kills;
              });

            const userWinnerIndex = sortedWinners.findIndex(w => w.user_id === userId);
            if (userWinnerIndex !== -1) {
              const rank = userWinnerIndex + 1;
              
              const rawDist = targetTourney.prize_distribution || {};
              const prizes: Record<string, { amount: number; free_slot?: boolean }> = {};
              
              let parsedDist = rawDist;
              if (typeof rawDist === "string") {
                try {
                  parsedDist = JSON.parse(rawDist);
                } catch {
                  parsedDist = {};
                }
              }
              
              for (const [rankKey, val] of Object.entries(parsedDist || {})) {
                if (typeof val === "number" || typeof val === "string") {
                  prizes[rankKey] = { amount: Number(val), free_slot: false };
                } else if (val && typeof val === "object") {
                  prizes[rankKey] = {
                    amount: Number((val as any).amount) || 0,
                    free_slot: !!(val as any).free_slot,
                  };
                }
              }

              const prizeConfig = prizes[String(rank)];
              if (prizeConfig && prizeConfig.free_slot) {
                userHasFreeSlot = true;
                freeSlotDiscount = targetTourney.entry_fee || 0;
                freeSlotSourceTournamentId = targetTourney.id;
                break; // Found a qualified free slot, stop checking
              }
            }
          }
        }
      }
    }

    const netFee = userHasFreeSlot ? Math.max(0, tournament.entry_fee - freeSlotDiscount) : tournament.entry_fee;
    const isFullyFreeClaim = userHasFreeSlot && netFee === 0;

    // Process payment screenshot upload (optional for free tournaments and free slot claims)
    const screenshot = formData.get("screenshot");
    let screenshotUrl: string | null = null;
    if (screenshot && screenshot instanceof File && screenshot.size > 0) {
      const screenshotResult = await uploadPaymentScreenshot(screenshot, "payment-screenshots");
      if ("error" in screenshotResult) {
        return NextResponse.json({ error: screenshotResult.error }, { status: 400 });
      }
      screenshotUrl = screenshotResult.url;
    } else if (netFee > 0) {
      return NextResponse.json({ error: "Transaction screenshot is required" }, { status: 400 });
    }

    let logoResult;
    if (logo instanceof File) {
      logoResult = await uploadTeamLogo(logo, "teams");
    } else if (typeof existingLogoUrl === "string" && existingLogoUrl.startsWith("http")) {
      // Reuse logo from a previous tournament registration
      logoResult = { url: existingLogoUrl };
    } else {
      logoResult = await createInitialsLogoAndUpload(data.team_name, "teams");
    }
    if ("error" in logoResult) {
      return NextResponse.json({ error: logoResult.error }, { status: 400 });
    }

    const players = data.players.map((p) => ({
      player_name: p.player_name,
      is_substitute: false,
    }));

    if (data.substitute_name?.trim()) {
      players.push({
        player_name: data.substitute_name.trim(),
        is_substitute: true,
      });
    }



    let finalRegistrationId = `PENDING-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    let paymentStatus = "pending";
    let roomSlot = null;

    if (isFullyFreeClaim || tournament.entry_fee === 0) {
      paymentStatus = "verified";
      const newSeq = (tournament.registration_seq || 0) + 1;
      finalRegistrationId = `${tournament.slug.toUpperCase()}-${newSeq.toString().padStart(4, '0')}`;
      
      // Update seq in tournaments table
      await supabase.from("tournaments").update({ registration_seq: newSeq }).eq("id", tournament.id);

      const isBgmiOrFF = tournament.game?.toLowerCase()?.includes("bgmi") || tournament.game?.toLowerCase()?.includes("free fire");
      // Multi-stage/qualifier tournaments assign slots per group during stage draw, not globally upon registration
      if (isBgmiOrFF && !tournament.is_multi_stage) {
        // Get all existing room slots for this tournament (only verified teams count)
        const { data: existingTeams } = await supabase
          .from("tournament_teams")
          .select("room_slot")
          .eq("tournament_id", tournament.id)
          .eq("payment_status", "verified")
          .not("room_slot", "is", null);

        const usedSlots = new Set(existingTeams?.map(t => t.room_slot) || []);
        let nextSlot = tournament.game?.toLowerCase()?.includes("free fire") ? 1 : 5;
        while (usedSlots.has(nextSlot)) {
          nextSlot++;
        }
        roomSlot = nextSlot;
      }
    }

    const { data: team, error: teamError } = await supabase
      .from("tournament_teams")
      .insert({
        tournament_id: tournamentId,
        registration_id: finalRegistrationId,
        user_id: userId,
        team_name: data.team_name.trim(),
        logo_url: logoResult.url,
        captain_name: data.captain_name.trim(),
        whatsapp: formatIndianPhone(data.whatsapp),
        payment_status: paymentStatus,
        transaction_id: null,
        payment_screenshot_url: screenshotUrl,
        room_slot: roomSlot,
        has_free_slot: userHasFreeSlot,
        free_slot_discount: userHasFreeSlot ? freeSlotDiscount : 0,
        net_fee: netFee,
        free_slot_source_tournament_id: userHasFreeSlot ? freeSlotSourceTournamentId : null,
      })
      .select("id")
      .single();

    if (teamError || !team) {
      if (teamError?.code === "23505") {
        return NextResponse.json(
          { error: "Team already registered" },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: teamError?.message ?? "Failed to save team" },
        { status: 500 }
      );
    }

    const playerRows = players.map((p) => ({
      tournament_team_id: team.id,
      player_name: p.player_name,
      is_substitute: p.is_substitute,
    }));

    const { error: playersError } = await supabase.from("tournament_players").insert(playerRows);
    if (playersError) {
      await supabase.from("tournament_teams").delete().eq("id", team.id);
      return NextResponse.json(
        { error: "Failed to save players" },
        { status: 500 }
      );
    }

    // Broadcast notifications based on registration status
    try {
      const { broadcastNotification } = await import("@/lib/broadcast-notifications");

      if (paymentStatus === "verified") {
        // 1. Admin notification for auto-verified (free slot)
        await broadcastNotification({
          target: "admin",
          title: "Team Auto-Verified (Free Slot)",
          message: `Team "${data.team_name.trim()}" registered and auto-verified for "${tournament.name}" (Free Slot).`,
          type: "verify_team_auto",
          link: `/admin/tournaments/${tournament.id}`
        });

        // 2. Captain notification
        await broadcastNotification({
          target: "user",
          userId: userId,
          title: "Team Approved!",
          message: `Your team "${data.team_name.trim()}" has been approved for "${tournament.name}".`,
          type: "team_approved",
          link: `/profile`
        });
      } else {
        // Admin notification: New team registered, pending verification
        await broadcastNotification({
          target: "admin",
          title: "New Team Registered — Verify Payment",
          message: `Team "${data.team_name.trim()}" registered for "${tournament.name}" and is pending payment verification.`,
          type: "verify_team_pending",
          link: `/admin/tournaments/${tournament.id}`
        });
      }
    } catch (notifErr) {
      console.error("Failed to broadcast registration notifications:", notifErr);
    }

    purgeCacheTag(`tournament_teams_${tournamentId}`);
    purgeCacheTag(`tournament_players_${tournamentId}`);

    return NextResponse.json({
      success: true,
      registrationId: finalRegistrationId,
      teamName: data.team_name.trim(),
      paymentStatus: paymentStatus,
      teamId: team.id,
    });
  } catch (err: any) {
    console.error("register error:", err?.message || err, err?.stack);
    return NextResponse.json(
      { error: err?.message || "Failed to process registration" },
      { status: 500 },
    );
  }
}
