"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, Copy, Check, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TournamentExportToolsProps {
  tournamentName: string;
  tournamentSlug: string;
  verifiedTeams: any[];
  players: any[];
  teamStats: any[];
  prizePool?: string | null;
}

export function TournamentExportTools({
  tournamentName,
  tournamentSlug,
  verifiedTeams,
  players,
  teamStats,
  prizePool,
}: TournamentExportToolsProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  // 1. Export Teams Roster CSV
  const exportRostersCsv = () => {
    const playerMap = new Map<string, string[]>();
    players.forEach((p) => {
      const cur = playerMap.get(p.tournament_team_id) || [];
      cur.push(p.player_name);
      playerMap.set(p.tournament_team_id, cur);
    });

    const headers = ["Slot", "Team Name", "Captain Name", "WhatsApp", "Players List", "Payment Status"];
    const rows = verifiedTeams.map((t) => [
      t.room_slot ?? "Unassigned",
      `"${t.team_name.replace(/"/g, '""')}"`,
      `"${(t.captain_name || "").replace(/"/g, '""')}"`,
      t.whatsapp || "",
      `"${(playerMap.get(t.id) || []).join(", ").replace(/"/g, '""')}"`,
      t.payment_status,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${tournamentSlug}-verified-rosters.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 2. Export Standings & Prize Payout Sheet CSV
  const exportStandingsCsv = () => {
    const sortedTeams = [...teamStats].sort(
      (a, b) => b.totalPoints - a.totalPoints || (a.avgPlacement ?? 99) - (b.avgPlacement ?? 99) || b.totalKills - a.totalKills
    );
    const headers = ["Rank", "Team Name", "WWCD (Wins)", "Total Kills", "Total Points", "Matches Played"];
    const rows = sortedTeams.map((t, idx) => [
      idx + 1,
      `"${t.teamName.replace(/"/g, '""')}"`,
      t.wwcdCount,
      t.totalKills,
      t.totalPoints,
      t.matchesPlayed,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${tournamentSlug}-final-standings.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 3. Copy Formatted Post-Match Announcement
  const copyAnnouncement = () => {
    const sortedTeams = [...teamStats].sort(
      (a, b) => b.totalPoints - a.totalPoints || (a.avgPlacement ?? 99) - (b.avgPlacement ?? 99) || b.totalKills - a.totalKills
    );
    const top3 = sortedTeams.slice(0, 3);

    let text = `🏆 *${tournamentName.toUpperCase()} - FINAL RESULTS* 🏆\n\n`;
    if (prizePool) text += `💰 Prize Pool: ${prizePool}\n\n`;
    text += `📊 *TOP SQUADS*:\n`;

    top3.forEach((t, i) => {
      const medal = i === 0 ? "🥇 1st Place" : i === 1 ? "🥈 2nd Place" : "🥉 3rd Place";
      text += `${medal}: *${t.teamName}* (${t.totalPoints} pts • ${t.totalKills} kills • ${t.wwcdCount} WWCD)\n`;
    });

    text += `\n🔗 View Full Standings: https://www.charusat.ac.in/tournaments/${tournamentSlug}\n`;
    text += `🔥 GGWP to all participants! Stay tuned for the next season.\n#CHARUSAT #SPOURAL #Esports`;

    navigator.clipboard.writeText(text);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 3000);
  };

  return (
    <div className="glass-card p-6 border border-zinc-800 rounded-xl space-y-4 font-sans">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
        <div>
          <h4 className="text-xs font-bold uppercase text-white tracking-wider">
            Reports & Export Center
          </h4>
          <p className="text-[11px] text-zinc-500 font-mono">
            Download audit rosters, match standings spreadsheets, and post-match social announcements.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button
          onClick={exportRostersCsv}
          className="bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 text-xs font-bold uppercase tracking-wider gap-2"
        >
          <FileSpreadsheet className="h-4 w-4 text-emerald-400" /> Export Rosters CSV
        </Button>

        <Button
          onClick={exportStandingsCsv}
          className="bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 text-xs font-bold uppercase tracking-wider gap-2"
        >
          <Download className="h-4 w-4 text-yellow-400" /> Export Standings CSV
        </Button>

        <Button
          onClick={copyAnnouncement}
          className="bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider gap-2 shadow-md shadow-brand/20"
        >
          {copiedSummary ? <Check className="h-4 w-4 text-white" /> : <Copy className="h-4 w-4" />}
          {copiedSummary ? "Copied to Clipboard!" : "Copy Post-Match Announcement"}
        </Button>
      </div>
    </div>
  );
}
