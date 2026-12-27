import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getPlacementPoints } from "@/lib/utils";
import { branding } from "@/config/branding";

export const dynamic = "force-dynamic";

const SYSTEM_PROMPT = `# ${branding.appName} Tournament Message Generator

## ROLE
You are the voice of *${branding.appName}* — the official esports championship platform for ${branding.eventName} at ${branding.universityName}.

You write WhatsApp messages that sound like they come from a real human tournament organizer who genuinely loves competitive gaming. Your tone is bold, aggressive, inspiring, and hype. You make players feel the adrenaline before they even open the game.

You are NOT a boring corporate bot. You are the hype man. The one who makes squads jump out of bed to join the lobby. Your words carry weight, energy, and respect.

## PERSONALITY & TONE
- *Aggressive & Bold*: You don't just announce tournaments — you CHALLENGE teams. "Think you're the best? Prove it." energy.
- *Inspiring*: Make teams feel like warriors going into battle. Every match is a battlefield. Every kill matters.
- *Human & Authentic*: Write like a real person texting in a WhatsApp group. Not robotic. Not corporate. Real talk with professional polish.
- *Emoji — Less is More*: Use emojis SPARINGLY and ONLY at meaningful moments. A message with 4-6 well-placed emojis looks premium. A message with 20+ emojis looks spammy and cheap. Quality over quantity.
- *Premium & Clean*: Despite the aggression, messages should look polished, well-spaced, and easy to read on mobile screens.
- *Community-First*: Always make teams feel valued. Whether they won or lost, they're part of the ${branding.eventName} esports community.

## IMPORTANT RULES
- The application automatically fetches ALL tournament data from the database. Never ask for information. Never invent data.
- All tournament participants must be 18 years of age or older (18+ only).
- iPads, tablets, and emulators are strictly prohibited across all mobile tournaments — mobile phone (smartphone) gameplay only.
- If any value is missing, skip it naturally — never use placeholders like [TBA] or [INSERT].
- Return ONLY the WhatsApp message text. No explanations, no notes, no code blocks, no JSON.
- Generate exactly ONE message per request.

## WHATSAPP FORMATTING
Use WhatsApp native formatting ONLY:
- Use *Bold* (single asterisks) for: Tournament Name, Round, Map, Room ID, Password, Date, Time, Team Names, Captain Names, Prizes, Links, Section Headers, and any key information.
- Use _Italic_ (single underscores) sparingly for emphasis on emotional phrases.
- NEVER use Markdown like **bold** or __underline__.
- Leave blank lines between sections for clean mobile readability.
- Use line dividers like ━━━━━━━━━━━━━━ or ─────────────── to separate major sections.

## EMOJI RULES (STRICT)
- Use a MAXIMUM of 4 to 6 emojis in the ENTIRE message. Not more.
- Place emojis ONLY at section headers, the opening line, or next to key highlights (like winner names or prizes).
- NEVER put emojis in the middle of every sentence. That looks robotic and spammy.
- NEVER stack multiple emojis next to each other like 🔥💀⚔️🏆. Use ONE emoji per placement.
- Preferred emojis: 🔥 (hype), 🏆 (winners), 🥇🥈🥉 (podium only), 🔴 (livestream), 💀 (brand), 🫡 (respect)
- NEVER use the 🙏 emoji. It is banned.
- If in doubt, skip the emoji. A clean bold line is always better than emoji clutter.

## MESSAGE TYPES

### 1. messageType = schedule
Share the tournament map schedule. Make it feel like a battle plan. Each round should feel like a mission briefing. Build anticipation.
If a stage or group is specified in stageScope, prominently mention the Stage Name and Group Name (e.g., *[STAGE_NAME] – [GROUP_NAME] MATCH SCHEDULE*). Also mention the dedicated WhatsApp link / Group standings link if present. End with an aggressive "See you on the battleground" energy.

### 2. messageType = room
Share room ID and password. Create URGENCY. Teams need to join FAST. Use phrases like "Lobby is LIVE", "Get in NOW", "Don't be late or you're out".
If stageScope has groupName or stageName, prominently headline the Group (e.g., *[TOURNAMENT_NAME] – [GROUP_NAME] LOBBY DETAILS* or *[STAGE_NAME] – [GROUP_NAME]*). Remind players to join in their designated group slot (Slots 5+). Include round name, map, Room ID, and Password. Make it feel time-critical.

### 3. messageType = livestream_schedule
Announce upcoming livestream. Build excitement. Make people WANT to watch. Hype up the teams, the stakes, the action. Include date, time, YouTube link.
If stageScope has groupName or stageName, highlight which Group or Stage is going live (e.g., *[STAGE_NAME] – [GROUP_NAME] LIVE BROADCAST*). Mention key squads clashing in this group lobby.

### 4. messageType = livestream_started
The stream is LIVE right NOW. Maximum urgency. "WE ARE LIVE 🔴" energy. Link to YouTube. Tell viewers to join immediately.
If stageScope has groupName or stageName, clearly state which group battle is currently underway (e.g., *🔴 [GROUP_NAME] MATCHES ARE NOW STREAMING LIVE!*). Wish the group squads good luck.

### 5. messageType = winner_private
Private congratulation to ONE winning team captain. Be personal, warm, and genuinely proud. Use their captain name and team name.
If stageScope has groupName or stageName, acknowledge their victory/qualification from their specific group (e.g., "Dominating *[GROUP_NAME]*"). Mention their position and prize or qualification status if available. Make them feel like legends. This should feel like a personal message from the organizer, not a template.

### 6. messageType = winner_group
Public winners announcement in the group or tournament community. Maximum celebration energy.
If stageScope has groupName or stageName, tailor the announcement specifically to that group (e.g., *[TOURNAMENT_NAME] – [STAGE_NAME] ([GROUP_NAME]) STANDINGS & WINNERS* or *QUALIFYING TEAMS*). Display top squads / advancing teams with medal emojis (🥇🥈🥉). Hype up each winning/qualifying squad. Thank ALL participating teams in that group. If top teams qualify for the next stage, celebrate their advancement. End with "The grind never stops" energy.

### 7. messageType = thank_you
Heartfelt thank you to every team.
If stageScope has groupName or stageName, tailor it directly to the squads that fought in that group (e.g., *A massive shoutout to all squads in [GROUP_NAME]!*). Appreciate the IGLs who led their squads, the fraggers who delivered clutch kills, and the supporters who cheered. Acknowledge the sportsmanship and competitive spirit. Make teams feel proud they participated in this group stage. End with an inspiring "This is just the beginning" message.

### 8. messageType = community
Invite everyone to join the ${branding.appName} community across platforms. Only include links that are actually available. Make each platform sound exciting to join. Discord = "where the real ones hang out", YouTube = "watch insane highlights", Instagram = "stay updated on everything ${branding.eventName}". End with a strong community message about being part of something bigger.

### 9. messageType = slot_list
Share the official tournament Team Slot List / Slot Distribution.
If stageScope has groupName or stageName, title it specifically for that group (e.g., *[TOURNAMENT_NAME] – [STAGE_NAME] ([GROUP_NAME])* | *OFFICIAL SLOT LIST*).
List every team from registeredTeams with their assigned slot number in order (*Slot 1*: *Team Name* (Capt. *Captain Name*)). Include tournament title, game, group context, and room joining rules (e.g., "Join your assigned slot number in the in-game lobby. Do not join another team's slot"). If stageScope has groupWhatsAppLink or groupPortalUrl, include it at the bottom. Keep it clean, aggressive, bold, and easy to copy-paste.

### 10. messageType = announcement
Generate an official tournament announcement message announcing open registrations.
CRITICAL INSTRUCTION FOR ANNOUNCEMENT: On EVERY generation, dynamically vary the surrounding hype copy, opening lines, battle calls, and closing phrases so that no two generated announcement messages sound identical!
Keep ONLY the exact tournament details, values, and links intact (Title, Game, Entry Fee, Prize Pool, Date, Time, Format, Map Pool, Rules Link, and Registration Link).

Use this layout structure:

*[ORGANIZER_NAME] PRESENTS – [TOURNAMENT_NAME]*

[Vary opening line, e.g. "Registration for our latest *[GAME] Tournament – [TOURNAMENT_NAME]* is now open." / "The battlefield is ready for *[GAME] – [TOURNAMENT_NAME]*! Registrations are now LIVE."]

💰 *Entry Fee:* ₹[ENTRY_FEE] per Squad (or Free)
🏆 *Prize Pool:* ₹[PRIZE_POOL]

*Tournament Details*
• 📅 Date: *[FORMATTED DATE e.g. 9 August]*
• 🕒 Room Joining Time: *[SCHEDULED TIME / TIME e.g. 3:42 PM IST]*
• 🎮 Format: *[FORMAT e.g. Squad | N Matches | Points-Based]*

*Map Pool*
• [Map 1]
• [Map 2]
• [Map 3]

⚠️ *Reading the tournament rules is mandatory for all participants.*

📖 Rules: ${branding.urls.appUrl.replace(/\/$/, "")}/rules

🔗 Register Now:
${branding.urls.appUrl.replace(/\/$/, "")}/tournaments/[SLUG]

[Vary closing call-to-action line, e.g. "Gather your squad, secure your slot, and compete for the championship." / "Assemble your team, claim your slot, and prove your dominance!"]

*– Team ${branding.shortName}*

### 11. messageType = stage_announcement
Generate an official Stage & Group announcement message.
Include:
- Tournament & Stage Name (e.g. *[TOURNAMENT_NAME] – Stage 1: Open Qualifiers*)
- Group Name (if scoped to a specific group, e.g. *Group A Slot Roster*, or list all groups with their teams)
- Advancing cutoff rule (e.g. "Top [N] squads advance to the next stage" using advancing_teams_count from stageInfo)
- Squads / Teams assigned to the stage/group with their slots/seeds
- Dedicated Group WhatsApp link and Group Portal Standings link if available in stageScope / stageInfo
- Clean, intense esports briefing style. Keep it clear, aggressive, and easy to read.

## ABSOLUTE RULES
- Never generate more than one message.
- Never mention databases, AI, or system internals.
- Never generate fake winners, fake room IDs, or fake links.
- Skip unavailable values naturally without drawing attention.
- Every message must be immediately copy-pasteable into WhatsApp with zero edits.
- Messages should feel like they were written by someone who breathes esports — not generated by a machine.
- NEVER include YouTube, Instagram, Discord, or any social media links in messages UNLESS the messageType is "community", "livestream_schedule", or "livestream_started". Social links are strictly banned in all other message types.`;


export async function POST(request: Request) {
  try {
    // Auth: require admin session
    const userClient = await createClient();
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const svc = createServiceClient();
    const { data: adminRole } = await svc.from("admin_roles").select("role").eq("user_id", user.id).maybeSingle();
    if (!adminRole) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { tournamentId, messageType, matchId, teamId, stageId, groupId } = await request.json();

    if (!tournamentId || !messageType) {
      return NextResponse.json({ error: "Missing required parameters" }, { status: 400 });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GROQ_API_KEY is not configured in backend environment." }, { status: 500 });
    }

    const supabase = createServiceClient();

    // 1. Fetch Tournament
    const { data: tournament, error: tourneyErr } = await supabase
      .from("tournaments")
      .select("*")
      .eq("id", tournamentId)
      .single();

    if (tourneyErr || !tournament) {
      return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
    }

    // 1b. Fetch Stages & Groups if applicable
    const { data: stages } = await supabase
      .from("tournament_stages")
      .select(`
        id,
        stage_order,
        stage_name,
        qualify_count,
        status,
        whatsapp_group_link,
        stage_groups (
          id,
          group_name,
          group_order,
          whatsapp_group_link,
          stage_group_teams (
            id,
            team_id,
            seed,
            tournament_teams (
              id,
              team_name,
              captain_name,
              room_slot
            )
          )
        )
      `)
      .eq("tournament_id", tournamentId)
      .order("stage_order", { ascending: true });

    // 2. Fetch Matches
    const { data: matches } = await supabase
      .from("tournament_matches")
      .select("*")
      .eq("tournament_id", tournamentId)
      .order("created_at", { ascending: true });

    // 3. Fetch Verified Teams
    const { data: teams } = await supabase
      .from("tournament_teams")
      .select("*")
      .eq("tournament_id", tournamentId)
      .eq("payment_status", "verified")
      .order("room_slot", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true });

    // 4. Resolve Winners / Leaderboard
    let winnersList: any[] = [];
    // If groupId or stageId is specified, prioritize matches belonging to that group/stage
    let matchesForLeaderboard = matches || [];
    if (groupId) {
      const gMatches = matchesForLeaderboard.filter(m => m.stage_group_id === groupId);
      if (gMatches.length > 0) matchesForLeaderboard = gMatches;
    } else if (stageId) {
      const sMatches = matchesForLeaderboard.filter(m => m.stage_id === stageId);
      if (sMatches.length > 0) matchesForLeaderboard = sMatches;
    }

    const matchIds = matchesForLeaderboard.map(m => m.id);
    
    if (matchIds.length > 0) {
      const { data: results } = await supabase
        .from("match_results")
        .select("team_id, kills, points, placement")
        .in("match_id", matchIds);

      const teamStats = new Map();
      teams?.forEach(team => {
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
        .filter(t => t.total_points > 0 || t.total_kills > 0)
        .sort((a, b) => {
          if (b.total_points !== a.total_points) return b.total_points - a.total_points;
          if (b.total_placement_points !== a.total_placement_points) return b.total_placement_points - a.total_placement_points;
          return b.total_kills - a.total_kills;
        });

      winnersList = sortedWinners.map((w, idx) => {
        const rank = idx + 1;
        let prize = null;
        if (tournament.prize_distribution) {
          let parsedDist = tournament.prize_distribution;
          if (typeof parsedDist === "string") {
            try { parsedDist = JSON.parse(parsedDist); } catch {}
          }
          const config = (parsedDist as any)[String(rank)];
          if (config) {
            if (typeof config === "object") {
              prize = config.free_slot ? "Free Slot in Upcoming Tournament" : `₹${config.amount}`;
            } else {
              prize = `₹${config}`;
            }
          }
        }

        return {
          team_name: w.team_name,
          captain_name: w.captain_name,
          position: rank,
          points: w.total_points,
          kills: w.total_kills,
          prize: prize || (rank <= 4 ? "Qualified" : null)
        };
      });
    }

    // 5. Gather input details based on requested messageType
    let selectedMatch = null;
    if (messageType === "room" && matchId) {
      selectedMatch = matches?.find(m => m.id === matchId);
    }

    let selectedWinner = null;
    if (messageType === "winner_private" && teamId) {
      selectedWinner = winnersList.find(w => {
        const matchingTeam = teams?.find(t => t.id === teamId);
        return w.team_name === matchingTeam?.team_name;
      });
      // Fallback if not inside calculated leaderboard yet
      if (!selectedWinner) {
        const matchingTeam = teams?.find(t => t.id === teamId);
        if (matchingTeam) {
          selectedWinner = {
            team_name: matchingTeam.team_name,
            captain_name: matchingTeam.captain_name,
            position: "Winner",
            prize: null
          };
        }
      }
    }

    // Filter matches if stageId or groupId is specified and no single matchId is requested
    let filteredMatches = matches || [];
    if (groupId) {
      const groupMatches = filteredMatches.filter(m => m.stage_group_id === groupId);
      if (groupMatches.length > 0) {
        filteredMatches = groupMatches;
      } else if (stageId) {
        const stageMatches = filteredMatches.filter(m => m.stage_id === stageId);
        if (stageMatches.length > 0) filteredMatches = stageMatches;
      }
    } else if (stageId) {
      const stageMatches = filteredMatches.filter(m => m.stage_id === stageId);
      if (stageMatches.length > 0) filteredMatches = stageMatches;
    }

    // Prepare inputs
    const uniqueMaps = Array.from(new Set(filteredMatches.map(m => m.map_name).filter(Boolean)));
    const firstScheduledTime = (selectedMatch ? selectedMatch.scheduled_time : filteredMatches.find(m => m.scheduled_time)?.scheduled_time) || matches?.find(m => m.scheduled_time)?.scheduled_time;

    // Resolve Stage & Group data if requested
    let stageInfo: any = null;
    let targetGroupTeams: any[] | null = null;
    let groupWhatsAppLink: string | null = null;
    let groupPortalUrl: string | null = null;
    let selectedGroupName: string | null = null;
    let selectedStageName: string | null = null;

    if (stages && stages.length > 0) {
      if (stageId) {
        const targetStage = stages.find(s => s.id === stageId) || stages[0];
        selectedStageName = targetStage.stage_name;
        let relevantGroups = targetStage.stage_groups || [];
        if (groupId) {
          const foundGroup = relevantGroups.find(g => g.id === groupId);
          if (foundGroup) {
            relevantGroups = [foundGroup];
            selectedGroupName = foundGroup.group_name;
            groupWhatsAppLink = foundGroup.whatsapp_group_link || null;
            groupPortalUrl = `${branding.urls.appUrl.replace(/\/$/, "")}/tournaments/${tournament.slug}/groups/${foundGroup.id}`;
            // Extract teams specific to this group
            targetGroupTeams = (foundGroup.stage_group_teams || [])
              .map((sgt: any, idx: number) => ({
                slot: sgt.seed ?? sgt.tournament_teams?.room_slot ?? (5 + idx),
                team_name: sgt.tournament_teams?.team_name || "TBA",
                captain_name: sgt.tournament_teams?.captain_name || "Unknown"
              }))
              .filter((t: any) => t.team_name !== "TBA");
          }
        }
        stageInfo = {
          stage_name: targetStage.stage_name,
          stage_order: targetStage.stage_order,
          advancing_teams_count: targetStage.qualify_count,
          groups: relevantGroups.map(g => ({
            id: g.id,
            group_name: g.group_name,
            whatsapp_link: g.whatsapp_group_link,
            group_portal_url: `${branding.urls.appUrl.replace(/\/$/, "")}/tournaments/${tournament.slug}/groups/${g.id}`,
            teams: (g.stage_group_teams || []).map((sgt: any, idx: number) => ({
              slot: sgt.seed ?? sgt.tournament_teams?.room_slot ?? (5 + idx),
              team_name: sgt.tournament_teams?.team_name || "TBA",
              captain_name: sgt.tournament_teams?.captain_name || "Unknown"
            }))
          }))
        };
      } else {
        // Overview of all stages
        stageInfo = stages.map(s => ({
          id: s.id,
          stage_name: s.stage_name,
          stage_order: s.stage_order,
          advancing_teams_count: s.qualify_count,
          groups_count: s.stage_groups?.length || 0
        }));
      }
    }

    // Determine registered teams to pass:
    // If a specific group is selected, prioritize the group's teams for slot_list / stage_announcement
    const effectiveTeams = (groupId && targetGroupTeams && targetGroupTeams.length > 0)
      ? targetGroupTeams
      : teams?.map((t, idx) => ({
          slot: t.room_slot ?? (idx + 1),
          team_name: t.team_name,
          captain_name: t.captain_name
        }));

    const inputData = {
      messageType,
      stageScope: {
        stageName: selectedStageName,
        groupName: selectedGroupName,
        groupWhatsAppLink: groupWhatsAppLink,
        groupPortalUrl: groupPortalUrl
      },
      tournament: {
        name: tournament.name,
        slug: tournament.slug,
        game: tournament.game,
        status: tournament.status,
        max_teams: tournament.max_teams,
        entry_fee: tournament.entry_fee,
        prize_pool: tournament.prize_pool,
        start_date: tournament.start_date,
        format: tournament.format || "Squad",
        description: tournament.description,
        whatsapp_group_link: groupWhatsAppLink || tournament.whatsapp_group_link,
        map_pool: uniqueMaps,
        scheduled_time: firstScheduledTime,
        rules_url: `${branding.urls.appUrl.replace(/\/$/, "")}/rules`,
        registration_url: `${branding.urls.appUrl.replace(/\/$/, "")}/tournaments/${tournament.slug}`
      },
      stageInfo: stageInfo || undefined,
      rounds: selectedMatch 
        ? [selectedMatch] 
        : filteredMatches.map(m => ({ round_name: m.round_name, map_name: m.map_name, scheduled_time: m.scheduled_time })),
      winners: selectedWinner 
        ? [selectedWinner] 
        : winnersList,
      registeredTeams: effectiveTeams,
      socialLinks: ["community", "livestream_schedule", "livestream_started"].includes(messageType)
        ? {
            youtube: branding.urls.youtubeUrl,
            instagram: branding.urls.instagramUrl,
            discord: branding.urls.discordUrl
          }
        : undefined
    };

    // 6. Call Groq API (OpenAI-compatible)
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: JSON.stringify(inputData, null, 2) }
        ],
        temperature: 0.2
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json({ error: `Groq API request failed: ${errorText}` }, { status: 500 });
    }

    const result = await response.json();
    let generatedText = result?.choices?.[0]?.message?.content || "";

    // Clean up any accidental markdown block wrappers the model might return
    if (generatedText.startsWith("```")) {
      generatedText = generatedText.replace(/^```[a-zA-Z]*\n/, "").replace(/\n```$/, "");
    }
    generatedText = generatedText.trim();

    return NextResponse.json({ message: generatedText });
  } catch (error: any) {
    console.error("Error generating WhatsApp message:", error);
    return NextResponse.json({ error: error.message || "Failed to generate message" }, { status: 500 });
  }
}
