import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { updateAllLeaderboardScores } from "@/app/actions/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { getSlotNo, getPlacementPoints } from "@/lib/utils";
import { Share2, X, Loader2, Download } from "lucide-react";
import type { Team, LeaderboardEntry, Settings } from "@/types";

interface LeaderboardTeam extends Team {
  leaderboard?: LeaderboardEntry | LeaderboardEntry[];
  players?: {
    id: string;
    team_id?: string;
    player_name: string;
    is_substitute: boolean;
    r1_kills?: number;
    r2_kills?: number;
    r3_kills?: number;
  }[];
}

export function LeaderboardTab({ teams, settings }: { teams: LeaderboardTeam[]; settings?: Settings }) {
  const router = useRouter();

  const [activeRoundTab, setActiveRoundTab] = useState<1 | 2 | 3>(1);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportRange, setExportRange] = useState<"all" | "part1" | "part2">("all");
  const [resolution, setResolution] = useState<"portrait-3-4" | "landscape-4-3" | "portrait-9-16" | "landscape-16-9">("portrait-3-4");
  const [exportType, setExportType] = useState<"overall" | "r1" | "r2" | "r3">("overall");
  const boardRef = useRef<HTMLDivElement>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  const [scores, setScores] = useState(() => {
    return teams.map((team) => {
      const lb = Array.isArray(team.leaderboard)
        ? team.leaderboard[0]
        : team.leaderboard;
      return {
        team_id: team.id,
        team_name: team.team_name,
        logo_url: team.logo_url,
        registration_id: team.registration_id,
        r1_kills: lb?.r1_kills ?? 0,
        r1_rank: lb?.r1_rank ?? 0,
        r2_kills: lb?.r2_kills ?? 0,
        r2_rank: lb?.r2_rank ?? 0,
        r3_kills: lb?.r3_kills ?? 0,
        r3_rank: lb?.r3_rank ?? 0,
        total_kills: lb?.total_kills ?? 0,
        total_placement: lb?.total_placement ?? 0,
        total_points: lb?.total_points ?? 0,
        rank: lb?.rank ?? null,
        players: team.players?.map((p) => ({
          id: p.id,
          player_name: p.player_name,
          is_substitute: p.is_substitute,
          r1_kills: p.r1_kills ?? 0,
          r2_kills: p.r2_kills ?? 0,
          r3_kills: p.r3_kills ?? 0,
        })) ?? [],
      };
    });
  });

  useEffect(() => {
    if (!isShareModalOpen) return;
    
    let active = true;
    const updatePreview = async () => {
      setIsPreviewLoading(true);
      await new Promise((resolve) => setTimeout(resolve, 350));
      if (!active) return;
      
      try {
        if (boardRef.current) {
          const { toPng } = await import("html-to-image");
          const dataUrl = await toPng(boardRef.current, {
            cacheBust: true,
            pixelRatio: 1.5,
            backgroundColor: "#09090b",
          });
          if (active) {
            setPreviewImage(dataUrl);
          }
        }
      } catch (err) {
        console.error("Failed to generate preview image:", err);
      } finally {
        if (active) {
          setIsPreviewLoading(false);
        }
      }
    };
    
    updatePreview();
    return () => {
      active = false;
    };
  }, [isShareModalOpen, resolution, exportType, exportRange, scores]);

  const updateScoreField = (
    teamId: string,
    field: "r1_rank" | "r2_rank" | "r3_rank",
    value: number,
  ) => {
    setScores((prev) =>
      prev.map((s) => {
        if (s.team_id !== teamId) return s;
        const nextState = { ...s, [field]: value };
        const r1Points = getPlacementPoints(nextState.r1_rank);
        const r2Points = getPlacementPoints(nextState.r2_rank);
        const r3Points = getPlacementPoints(nextState.r3_rank);
        nextState.total_kills =
          Number(nextState.r1_kills) +
          Number(nextState.r2_kills) +
          Number(nextState.r3_kills);
        nextState.total_placement = r1Points + r2Points + r3Points;
        nextState.total_points =
          nextState.total_kills + nextState.total_placement;
        return nextState;
      }),
    );
  };

  const updatePlayerScoreField = (
    teamId: string,
    playerId: string,
    field: "r1_kills" | "r2_kills" | "r3_kills",
    value: number,
  ) => {
    setScores((prev) =>
      prev.map((s) => {
        if (s.team_id !== teamId) return s;

        const newPlayers = s.players.map((p) => {
          if (p.id !== playerId) return p;
          return { ...p, [field]: value };
        });

        const newR1Kills = newPlayers.reduce((acc: number, p) => acc + (p.r1_kills || 0), 0);
        const newR2Kills = newPlayers.reduce((acc: number, p) => acc + (p.r2_kills || 0), 0);
        const newR3Kills = newPlayers.reduce((acc: number, p) => acc + (p.r3_kills || 0), 0);

        const nextState = { ...s, players: newPlayers, r1_kills: newR1Kills, r2_kills: newR2Kills, r3_kills: newR3Kills };
        
        const r1Points = getPlacementPoints(nextState.r1_rank);
        const r2Points = getPlacementPoints(nextState.r2_rank);
        const r3Points = getPlacementPoints(nextState.r3_rank);
        
        nextState.total_kills = nextState.r1_kills + nextState.r2_kills + nextState.r3_kills;
        nextState.total_placement = r1Points + r2Points + r3Points;
        nextState.total_points = nextState.total_kills + nextState.total_placement;
        
        return nextState;
      }),
    );
  };

  const sortedScores = [...scores].sort((a, b) => {
    return getSlotNo(a.registration_id) - getSlotNo(b.registration_id);
  });

  const getUsedRanksForRound = (roundNum: 1 | 2 | 3) => {
    const used = new Set<number>();
    scores.forEach((s) => {
      const val =
        roundNum === 1 ? s.r1_rank : roundNum === 2 ? s.r2_rank : s.r3_rank;
      if (val > 0) {
        used.add(val);
      }
    });
    return used;
  };

  // Dynamically compute the list of standings based on overall or specific round
  const processedStandings = [...scores].map((s) => {
    let placePts = 0;
    let killPts = 0;
    let totalPts = 0;
    let displayRank: number | null = null;

    if (exportType === "overall") {
      placePts = s.total_placement;
      killPts = s.total_kills;
      totalPts = s.total_points;
      displayRank = s.rank;
    } else {
      const isR1 = exportType === "r1";
      const isR2 = exportType === "r2";
      const roundRank = isR1 ? s.r1_rank : isR2 ? s.r2_rank : s.r3_rank;
      
      placePts = getPlacementPoints(roundRank);
      killPts = isR1 ? s.r1_kills : isR2 ? s.r2_kills : s.r3_kills;
      totalPts = placePts + killPts;
    }

    return {
      ...s,
      placePts,
      killPts,
      totalPts,
      displayRank,
    };
  });

  // Sort list: overall uses existing overall rank/points sorting; rounds sort by round total points
  const sortedProcessedStandings = processedStandings.sort((a, b) => {
    if (exportType === "overall") {
      const rankA = a.displayRank ?? 999;
      const rankB = b.displayRank ?? 999;
      if (rankA !== rankB) return rankA - rankB;
      if (b.totalPts !== a.totalPts) return b.totalPts - a.totalPts;
      return b.killPts - a.killPts;
    } else {
      // Round sorting: points desc, kills desc, slot asc
      if (b.totalPts !== a.totalPts) return b.totalPts - a.totalPts;
      if (b.killPts !== a.killPts) return b.killPts - a.killPts;
      return getSlotNo(a.registration_id) - getSlotNo(b.registration_id);
    }
  });

  const leaderboardForExport = sortedProcessedStandings;

  // Dynamic leaderboard table styles to prevent overflow in 1600x1200 or 1200x1600
  const renderedCount = sortedProcessedStandings.filter((_, idx) => {
    const position = idx + 1;
    if (exportRange === "part1") return position <= 8;
    if (exportRange === "part2") return position > 8;
    return true;
  }).length;

  let rowPadding = "py-3 px-4";
  let thPadding = "py-3 px-4";
  let lbLogoSize = "h-9 w-9";
  let logoTextFont = "text-[10px]";
  let teamNameFont = "text-base";
  let rankBadgeSize = "h-7 w-7 text-xs";
  let ptsFont = "text-lg";

  const isPortrait = resolution === "portrait-3-4" || resolution === "portrait-9-16";
  const isQHD = resolution === "portrait-9-16" || resolution === "landscape-16-9";
  
  if (isPortrait) {
    if (isQHD) {
      if (renderedCount <= 8) {
        rowPadding = "py-8 px-6";
        thPadding = "py-6 px-6";
        lbLogoSize = "h-16 w-16";
        logoTextFont = "text-xl font-bold";
        teamNameFont = "text-2xl";
        rankBadgeSize = "h-12 w-12 text-lg";
        ptsFont = "text-2xl";
      } else if (renderedCount <= 12) {
        rowPadding = "py-6 px-6";
        thPadding = "py-5 px-6";
        lbLogoSize = "h-14 w-14";
        logoTextFont = "text-lg font-bold";
        teamNameFont = "text-xl";
        rankBadgeSize = "h-10 w-10 text-base";
        ptsFont = "text-xl";
      } else if (renderedCount <= 16) {
        rowPadding = "py-4 px-5";
        thPadding = "py-4 px-5";
        lbLogoSize = "h-12 w-12";
        logoTextFont = "text-base font-bold";
        teamNameFont = "text-lg";
        rankBadgeSize = "h-8 w-8 text-sm";
        ptsFont = "text-lg";
      } else { // renderedCount > 16 (e.g. up to 20 or 24 teams)
        rowPadding = "py-3 px-4";
        thPadding = "py-3 px-4";
        lbLogoSize = "h-10 w-10";
        logoTextFont = "text-sm font-semibold";
        teamNameFont = "text-base";
        rankBadgeSize = "h-7 w-7 text-xs";
        ptsFont = "text-base";
      }
    } else { // 3:4 portrait
      if (renderedCount <= 8) {
        rowPadding = "py-4 px-4";
        thPadding = "py-3.5 px-4";
        lbLogoSize = "h-11 w-11";
        logoTextFont = "text-xs font-bold";
        teamNameFont = "text-lg";
        rankBadgeSize = "h-9 w-9 text-sm";
        ptsFont = "text-xl";
      } else if (renderedCount <= 12) {
        rowPadding = "py-3 px-4";
        thPadding = "py-3 px-4";
        lbLogoSize = "h-9 w-9";
        logoTextFont = "text-[10px] font-bold";
        teamNameFont = "text-base";
        rankBadgeSize = "h-7 w-7 text-xs";
        ptsFont = "text-lg";
      } else if (renderedCount <= 16) {
        rowPadding = "py-2.5 px-3.5";
        thPadding = "py-2.5 px-3.5";
        lbLogoSize = "h-8 w-8";
        logoTextFont = "text-[9px] font-semibold";
        teamNameFont = "text-sm";
        rankBadgeSize = "h-6 w-6 text-xs";
        ptsFont = "text-base";
      } else { // renderedCount > 16
        rowPadding = "py-1.5 px-3";
        thPadding = "py-2 px-3";
        lbLogoSize = "h-7 w-7";
        logoTextFont = "text-[8px] font-semibold";
        teamNameFont = "text-xs";
        rankBadgeSize = "h-6 w-6 text-[10px]";
        ptsFont = "text-sm";
      }
    }
  } else { // landscape
    if (isQHD) {
      if (renderedCount <= 8) {
        rowPadding = "py-6 px-6";
        thPadding = "py-5 px-6";
        lbLogoSize = "h-14 w-14";
        logoTextFont = "text-lg font-bold";
        teamNameFont = "text-xl";
        rankBadgeSize = "h-10 w-10 text-base";
        ptsFont = "text-xl";
      } else if (renderedCount <= 12) {
        rowPadding = "py-4 px-5";
        thPadding = "py-4 px-5";
        lbLogoSize = "h-12 w-12";
        logoTextFont = "text-base font-bold";
        teamNameFont = "text-lg";
        rankBadgeSize = "h-8 w-8 text-sm";
        ptsFont = "text-lg";
      } else if (renderedCount <= 16) {
        rowPadding = "py-3 px-4";
        thPadding = "py-3 px-4";
        lbLogoSize = "h-10 w-10";
        logoTextFont = "text-sm font-semibold";
        teamNameFont = "text-base";
        rankBadgeSize = "h-7 w-7 text-xs";
        ptsFont = "text-base";
      } else { // renderedCount > 16
        rowPadding = "py-2 px-3";
        thPadding = "py-2.5 px-3";
        lbLogoSize = "h-8 w-8";
        logoTextFont = "text-[9px] font-semibold";
        teamNameFont = "text-sm";
        rankBadgeSize = "h-6.5 w-6.5 text-xs";
        ptsFont = "text-sm";
      }
    } else { // 4:3 landscape
      if (renderedCount <= 8) {
        rowPadding = "py-3 px-4";
        thPadding = "py-3 px-4";
        lbLogoSize = "h-9 w-9";
        logoTextFont = "text-[10px] font-bold";
        teamNameFont = "text-base";
        rankBadgeSize = "h-7 w-7 text-xs";
        ptsFont = "text-lg";
      } else if (renderedCount <= 12) {
        rowPadding = "py-2 px-3";
        thPadding = "py-2 px-3";
        lbLogoSize = "h-8 w-8";
        logoTextFont = "text-[9px] font-semibold";
        teamNameFont = "text-sm";
        rankBadgeSize = "h-6.5 w-6.5 text-xs";
        ptsFont = "text-base";
      } else if (renderedCount <= 16) {
        rowPadding = "py-1.5 px-2.5";
        thPadding = "py-1.5 px-2.5";
        lbLogoSize = "h-7 w-7";
        logoTextFont = "text-[8px] font-semibold";
        teamNameFont = "text-xs";
        rankBadgeSize = "h-5.5 w-5.5 text-[10px]";
        ptsFont = "text-sm";
      } else { // renderedCount > 16
        rowPadding = "py-1 px-2";
        thPadding = "py-1 px-2";
        lbLogoSize = "h-6 w-6";
        logoTextFont = "text-[7px]";
        teamNameFont = "text-[11px]";
        rankBadgeSize = "h-5 w-5 text-[9px]";
        ptsFont = "text-xs";
      }
    }
  }

  // Header styles based on resolution
  const headerLogoSize = isQHD ? "h-48 w-48" : "h-36 w-36";
  const headerBadgeFont = isQHD ? "text-xs px-4 py-1.5" : "text-[10px] px-3 py-1";
  const headerTitleFont = isQHD ? "text-5xl" : "text-3xl";
  const headerSubFont = isQHD ? "text-base" : "text-xs";

  const handleDownloadRange = async (range: "all" | "part1" | "part2") => {
    if (!boardRef.current) return;
    setExportRange(range);
    setIsExporting(true);
    
    try {
      const { toPng } = await import("html-to-image");
      await new Promise((resolve) => setTimeout(resolve, 350));
      
      const typeLabel = exportType === "overall" ? "overall" : `round_${exportType.slice(1)}`;
      const filenameSuffix = range === "all" ? `${typeLabel}-full` : range === "part1" ? `${typeLabel}-ranks_1-8` : `${typeLabel}-ranks_9-16`;
      const dataUrl = await toPng(boardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#09090b",
      });
      
      const link = document.createElement("a");
      link.download = `${settings?.tournament_name?.replace(/\s+/g, "_") || "tournament"}-leaderboard-${filenameSuffix}-${resolution}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Failed to export leaderboard image:", err);
      alert("Failed to export leaderboard image. Please try again.");
    } finally {
      setIsExporting(false);
      setExportRange("all");
    }
  };

  const handleWhatsAppShare = async (range: "all" | "part1" | "part2") => {
    if (!boardRef.current) return;
    setExportRange(range);
    setIsExporting(true);
    
    try {
      const { toPng } = await import("html-to-image");
      await new Promise((resolve) => setTimeout(resolve, 350));
      
      const dataUrl = await toPng(boardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#09090b",
      });
      
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      const file = new File([blob], `leaderboard.png`, { type: "image/png" });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${settings?.tournament_name || "Tournament"} Standings`,
          text: `Check out the standings for ${settings?.tournament_name || "the tournament"}!`,
        });
      } else {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({
              "image/png": blob
            })
          ]);
          alert("Image copied to clipboard! Redirecting to WhatsApp... Paste (Ctrl+V) the image in the chat.");
        } catch (clipErr) {
          console.warn("Clipboard write failed, downloading instead:", clipErr);
          const link = document.createElement("a");
          link.download = `leaderboard.png`;
          link.href = dataUrl;
          link.click();
          alert("Image downloaded! Redirecting to WhatsApp...");
        }
        
        const text = encodeURIComponent(`Check out the standings for ${settings?.tournament_name || "the tournament"}!`);
        window.open(`https://web.whatsapp.com/send?text=${text}`, "_blank");
      }
    } catch (err) {
      console.error("Failed to share leaderboard to WhatsApp:", err);
      alert("Failed to share to WhatsApp. Please try downloading instead.");
    } finally {
      setIsExporting(false);
      setExportRange("all");
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-2xl font-bold text-white mb-4">Leaderboard</h2>
      <Card>
        <form
          action={async (fd) => {
            const res = await updateAllLeaderboardScores(fd);
            if (res?.error) {
              alert(res.error);
            } else {
              alert("Leaderboard saved successfully!");
              router.refresh();
            }
          }}
        >
          <CardHeader className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>Leaderboard Management</CardTitle>
              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto items-stretch sm:items-center">
                <div className="flex items-center gap-2 bg-zinc-900/60 p-1 rounded-lg border border-zinc-800 self-start sm:self-auto">
                  {([1, 2, 3] as const).map((rNum) => (
                    <button
                      key={rNum}
                      type="button"
                      onClick={() => setActiveRoundTab(rNum)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                        activeRoundTab === rNum
                          ? "bg-brand text-black shadow-lg shadow-brand/20 font-bold"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      Round {rNum}
                    </button>
                  ))}
                </div>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => setIsShareModalOpen(true)}
                  className="bg-brand text-black hover:bg-brand/90 font-bold self-stretch sm:self-auto h-9"
                >
                  <Share2 className="h-4 w-4 mr-1.5" />
                  Share Leaderboard
                </Button>
              </div>
            </div>
            <p className="text-[11px] text-zinc-500">
              * The list below shows teams sorted by their assigned Room Slot.
              Adjust scores and click &quot;Save Leaderboard&quot; at the bottom to submit.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {sortedScores.map((s) => {
              const usedRanks = getUsedRanksForRound(activeRoundTab);
              const currentVal =
                activeRoundTab === 1
                  ? s.r1_rank
                  : activeRoundTab === 2
                    ? s.r2_rank
                    : s.r3_rank;
              const currentKills =
                activeRoundTab === 1
                  ? s.r1_kills
                  : activeRoundTab === 2
                    ? s.r2_kills
                    : s.r3_kills;

              return (
                <div
                  key={s.team_id}
                  className="grid grid-cols-1 lg:grid-cols-[220px_1fr_120px_150px] gap-4 items-start lg:items-center rounded-lg border border-zinc-800 p-4 bg-zinc-950/20 hover:border-zinc-700/80 transition-colors"
                >
                  <input type="hidden" name={`team_${s.team_id}_r1_kills`} value={s.r1_kills} />
                  <input type="hidden" name={`team_${s.team_id}_r1_rank`} value={s.r1_rank} />
                  <input type="hidden" name={`team_${s.team_id}_r2_kills`} value={s.r2_kills} />
                  <input type="hidden" name={`team_${s.team_id}_r2_rank`} value={s.r2_rank} />
                  <input type="hidden" name={`team_${s.team_id}_r3_kills`} value={s.r3_kills} />
                  <input type="hidden" name={`team_${s.team_id}_r3_rank`} value={s.r3_rank} />

                  {/* Team Details */}
                  <div className="flex items-center gap-3">
                    {s.logo_url ? (
                      <img
                        src={s.logo_url}
                        alt={s.team_name}
                        className="h-10 w-10 rounded-full object-cover border border-zinc-800 bg-zinc-900"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-zinc-850 flex items-center justify-center text-[12px] text-zinc-400 font-bold">
                        {s.team_name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="font-bold text-white text-base flex items-center gap-2">
                        {s.team_name}
                        <span className="bg-brand/20 text-brand text-[10px] px-1.5 py-0.5 rounded font-mono font-bold border border-brand/20">
                          Slot {getSlotNo(s.registration_id) === 999 ? "N/A" : getSlotNo(s.registration_id)}
                        </span>
                      </div>
                      <div className="text-[10px] text-zinc-500 font-mono">
                        ID: {s.registration_id}
                      </div>
                    </div>
                  </div>

                  {/* Player Kills Grid */}
                  <div>
                    <Label className="text-[10px] text-zinc-400 font-medium mb-1.5 flex justify-between items-center">
                      <span>Player Kills (R{activeRoundTab})</span>
                      <span className="text-brand font-bold bg-brand/10 px-1.5 py-0.5 rounded">Team Kills: {currentKills}</span>
                    </Label>
                    <div className="grid grid-cols-2 xl:grid-cols-3 gap-2">
                      {s.players?.map((p) => {
                        const pKills = activeRoundTab === 1 ? p.r1_kills : activeRoundTab === 2 ? p.r2_kills : p.r3_kills;
                        return (
                          <div key={p.id} className="flex items-center justify-between gap-2 bg-zinc-900/50 p-2 rounded border border-zinc-800/50">
                            <span className="text-xs font-medium text-zinc-200 truncate max-w-[100px]" title={p.player_name}>
                              {p.player_name} {p.is_substitute && <span className="text-zinc-600 text-[10px]">(Sub)</span>}
                            </span>
                            <Input
                              type="number"
                              name={`player_${p.id}_r${activeRoundTab}_kills`}
                              value={pKills}
                              onChange={(e) => {
                                const val = Math.max(0, parseInt(e.target.value) || 0);
                                updatePlayerScoreField(
                                  s.team_id,
                                  p.id,
                                  activeRoundTab === 1 ? "r1_kills" : activeRoundTab === 2 ? "r2_kills" : "r3_kills",
                                  val
                                );
                              }}
                              className="h-6 w-14 text-xs bg-zinc-900 border-zinc-700 px-1 text-center font-bold text-white"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Rank Selector */}
                  <div>
                    <Label className="text-[10px] text-zinc-400 font-medium mb-1.5 block">
                      Rank (R{activeRoundTab})
                    </Label>
                    <select
                      value={currentVal}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 0;
                        updateScoreField(
                          s.team_id,
                          activeRoundTab === 1 ? "r1_rank" : activeRoundTab === 2 ? "r2_rank" : "r3_rank",
                          val,
                        );
                      }}
                      className="flex h-9 w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 text-sm text-white focus:ring-brand focus:border-brand"
                    >
                      <option value={0}>None</option>
                      {Array.from({ length: 16 }, (_, i) => i + 1).map((r) => {
                        const isDisabled = r !== currentVal && usedRanks.has(r);
                        return (
                          <option key={r} value={r} disabled={isDisabled}>
                            #{r} ({getPlacementPoints(r)} pt) {isDisabled ? " (Taken)" : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Real-time Summary */}
                  <div className="flex flex-row lg:flex-col justify-between lg:justify-center items-center lg:items-end border-t border-zinc-800 lg:border-t-0 pt-3 lg:pt-0">
                    <div className="text-xs text-zinc-400 flex items-center gap-2">
                      Kills: <span className="text-white font-bold">{s.total_kills}</span>
                    </div>
                    <div className="text-xs text-zinc-400 flex items-center gap-2">
                      Place: <span className="text-white font-bold">{s.total_placement}</span>
                    </div>
                    <div className="text-sm font-black text-brand mt-1 bg-brand/10 px-2 py-0.5 rounded">
                      {s.total_points} PTS <span className="text-zinc-500 font-normal mx-1">|</span> #{s.rank ?? "—"}
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="pt-4 flex justify-end">
              <Button type="submit" size="lg" className="w-full sm:w-auto px-8 font-bold">
                Save Leaderboard
              </Button>
            </div>
          </CardContent>
        </form>
      </Card>

      {/* Leaderboard Share Modal */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-4xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-6 my-8 animate-in fade-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-6">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Share2 className="h-5 w-5 text-brand" />
                  Share Leaderboard Sheet
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Preview and download a beautiful image of the current overall standings to share with your community.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsShareModalOpen(false)}
                className="text-zinc-400 hover:text-white p-1.5 hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-wrap gap-4 items-center mb-6">
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400 font-semibold">Aspect Ratio:</span>
                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value as typeof resolution)}
                  className="bg-zinc-850 text-white border border-zinc-750 text-xs rounded-lg px-2.5 py-1.5 focus:ring-brand focus:border-brand font-semibold"
                >
                  <option value="portrait-3-4">3:4 Portrait (1200x1600)</option>
                  <option value="landscape-4-3">4:3 Landscape (1600x1200)</option>
                  <option value="portrait-9-16">9:16 Portrait (1440x2560)</option>
                  <option value="landscape-16-9">16:9 Landscape (2560x1440)</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400 font-semibold">Standings Type:</span>
                <select
                  value={exportType}
                  onChange={(e) => setExportType(e.target.value as typeof exportType)}
                  className="bg-zinc-850 text-white border border-zinc-750 text-xs rounded-lg px-2.5 py-1.5 focus:ring-brand focus:border-brand font-semibold"
                >
                  <option value="overall">Overall Standings</option>
                  <option value="r1">Round 1 Standings</option>
                  <option value="r2">Round 2 Standings</option>
                  <option value="r3">Round 3 Standings</option>
                </select>
              </div>

              <Button
                type="button"
                variant="default"
                onClick={() => handleDownloadRange("all")}
                disabled={isExporting || leaderboardForExport.length === 0}
                className="bg-brand text-black hover:bg-brand/90 font-bold"
              >
                {isExporting && exportRange === "all" ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Download Full List
              </Button>

              <Button
                type="button"
                variant="default"
                onClick={() => handleWhatsAppShare("all")}
                disabled={isExporting || leaderboardForExport.length === 0}
                className="bg-green-600 hover:bg-green-500 text-white font-bold flex items-center gap-1.5"
              >
                {isExporting && exportRange === "all" ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Share2 className="h-4 w-4 mr-1.5" />
                )}
                Share to WhatsApp
              </Button>

              {leaderboardForExport.length > 8 && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleDownloadRange("part1")}
                    disabled={isExporting}
                    className="border-brand/40 text-brand hover:bg-brand/10 font-bold"
                  >
                    {isExporting && exportRange === "part1" ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Download className="h-4 w-4 mr-2" />
                    )}
                    Download Ranks 1-8
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleDownloadRange("part2")}
                    disabled={isExporting}
                    className="border-brand/40 text-brand hover:bg-brand/10 font-bold"
                  >
                    {isExporting && exportRange === "part2" ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Download className="h-4 w-4 mr-2" />
                    )}
                    Download Ranks 9-16
                  </Button>
                </>
              )}
              
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsShareModalOpen(false)}
                className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 ml-auto"
              >
                Close
              </Button>
            </div>

            {/* Live Image Preview Area */}
            <div className="overflow-auto max-h-[60vh] border border-zinc-800 rounded-xl bg-zinc-950 p-4 flex items-center justify-center min-h-[300px]">
              {leaderboardForExport.length === 0 ? (
                <div className="text-center py-12 text-zinc-500">
                  No teams found to display.
                </div>
              ) : isPreviewLoading ? (
                <div className="flex flex-col items-center justify-center text-zinc-500 gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-brand" />
                  <span className="text-xs font-semibold uppercase tracking-wider">Generating Preview...</span>
                </div>
              ) : previewImage ? (
                <img 
                  src={previewImage} 
                  alt="Leaderboard Standings Preview" 
                  className="max-w-full max-h-[55vh] rounded-lg border border-zinc-850 object-contain shadow-2xl animate-in fade-in duration-300"
                />
              ) : (
                <div className="text-center py-12 text-zinc-500">
                  Preview not available.
                </div>
              )}
            </div>

            {/* Hidden DOM element for image capturing */}
            <div className="absolute left-[-9999px] top-[-9999px] pointer-events-none overflow-hidden">
              {leaderboardForExport.length > 0 && (
                <div
                  ref={boardRef}
                  className={`${
                    resolution === "portrait-3-4"
                      ? "w-[1200px] h-[1600px] p-10 gap-8"
                      : resolution === "landscape-4-3"
                      ? "w-[1600px] h-[1200px] p-8 gap-6"
                      : resolution === "portrait-9-16"
                      ? "w-[1440px] h-[2560px] p-12 gap-10"
                      : "w-[2560px] h-[1440px] p-12 gap-10"
                  } bg-zinc-950 border border-zinc-800 rounded-2xl relative overflow-hidden flex flex-col shadow-2xl flex-shrink-0`}
                  style={{
                    backgroundImage: "radial-gradient(circle at top right, rgba(34, 197, 94, 0.05), transparent 400px), radial-gradient(circle at bottom left, rgba(34, 197, 94, 0.03), transparent 300px)",
                  }}
                >
                  {/* Cyberpunk Grid Accent Lines */}
                  <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{
                    backgroundImage: "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
                    backgroundSize: "20px 20px"
                  }}></div>

                  {/* Esports Header */}
                  <div className="flex flex-row items-center justify-start gap-8 text-left relative z-10 border-b border-zinc-800/80 pb-6 flex-shrink-0 w-full">
                    <img 
                      src="/SkullBreaker.webp" 
                      alt="Skull Breaker Logo" 
                      className={`${headerLogoSize} object-contain`}
                    />
                    <div className="flex flex-col items-start gap-1 w-full">
                      <span className={`${headerBadgeFont} uppercase tracking-[0.4em] font-black text-brand bg-brand/10 rounded-full border border-brand/20`}>
                        Standings
                      </span>
                      <h1 className={`${headerTitleFont} font-black text-white uppercase tracking-widest mt-1 leading-tight`}>
                        {settings?.tournament_name || "BGMI Squad Tournament"}
                      </h1>
                      <p className={`${headerSubFont} text-zinc-500 tracking-wider uppercase font-medium mt-0.5`}>
                        {exportType === "overall"
                          ? "Overall Standings"
                          : exportType === "r1"
                          ? "Round 1 Standings"
                          : exportType === "r2"
                          ? "Round 2 Standings"
                          : "Round 3 Standings"}
                      </p>
                    </div>
                  </div>

                  {/* Leaderboard Table */}
                  <div className="relative z-10 w-full overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-zinc-800 bg-zinc-950 text-zinc-400 uppercase text-[11px] font-bold tracking-wider">
                          <th className={`${thPadding} text-center w-16`}>Rank</th>
                          <th className={`${thPadding}`}>Team</th>
                          <th className={`${thPadding} text-center w-24`}>Place Pts</th>
                          <th className={`${thPadding} text-center w-24`}>Kill Pts</th>
                          <th className={`${thPadding} text-center w-28 text-brand font-black`}>Total Pts</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leaderboardForExport
                          .filter((_, idx) => {
                            const position = idx + 1;
                            if (exportRange === "part1") return position <= 8;
                            if (exportRange === "part2") return position > 8;
                            return true;
                          })
                          .map((s) => {
                            const absoluteIndex = leaderboardForExport.findIndex((x) => x.team_id === s.team_id);
                            const rankNum = exportType === "overall" ? (s.rank ?? (absoluteIndex + 1)) : (absoluteIndex + 1);
                            const initials = s.team_name.slice(0, 2).toUpperCase();

                            let rankBadgeBg = "bg-zinc-950 text-zinc-200 border border-zinc-700/80 font-bold";
                            if (rankNum === 1) rankBadgeBg = "bg-yellow-500 text-black font-extrabold shadow-lg shadow-yellow-500/20";
                            else if (rankNum === 2) rankBadgeBg = "bg-zinc-300 text-black font-extrabold shadow-lg shadow-zinc-300/20";
                            else if (rankNum === 3) rankBadgeBg = "bg-amber-600 text-white font-extrabold shadow-lg shadow-amber-600/20";

                            return (
                              <tr
                                key={s.team_id}
                                className="border-b border-zinc-800 hover:bg-zinc-900/50 transition-colors"
                              >
                                {/* Rank */}
                                <td className={`text-center ${rowPadding}`}>
                                  <div className={`inline-flex items-center justify-center rounded-full font-mono ${rankBadgeSize} ${rankBadgeBg}`}>
                                    #{rankNum}
                                  </div>
                                </td>

                                {/* Team Info */}
                                <td className={`font-bold text-white ${rowPadding}`}>
                                  <div className="flex items-center gap-3">
                                    {s.logo_url ? (
                                      <img
                                        src={s.logo_url}
                                        alt={s.team_name}
                                        crossOrigin="anonymous"
                                        className={`${lbLogoSize} rounded-full object-cover border border-zinc-800 bg-zinc-900 flex-shrink-0`}
                                      />
                                    ) : (
                                      <div className={`${lbLogoSize} rounded-full bg-zinc-800 flex items-center justify-center ${logoTextFont} text-zinc-400 font-bold border border-zinc-750 flex-shrink-0`}>
                                        {initials}
                                      </div>
                                    )}
                                    <div className="flex flex-col min-w-0">
                                      <span className={`tracking-wide truncate ${teamNameFont}`}>{s.team_name}</span>
                                    </div>
                                  </div>
                                </td>

                                {/* Place Pts */}
                                <td className={`text-center font-semibold text-zinc-200 ${rowPadding}`}>
                                  {s.placePts}
                                </td>

                                {/* Kill Pts */}
                                <td className={`text-center font-semibold text-zinc-200 ${rowPadding}`}>
                                  {s.killPts}
                                </td>

                                {/* Total Pts */}
                                <td className={`text-center font-black text-brand bg-brand/10 ${ptsFont} ${rowPadding}`}>
                                  {s.totalPts}
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>

                  {/* Esports Footer */}
                  <div className="flex items-center justify-between border-t border-zinc-800/80 pt-6 mt-2 relative z-10 text-[10px] text-zinc-500 uppercase tracking-widest font-medium">
                    <span>
                      {exportType === "overall"
                        ? "Overall Standings"
                        : exportType === "r1"
                        ? "Round 1 Standings"
                        : exportType === "r2"
                        ? "Round 2 Standings"
                        : "Round 3 Standings"}
                    </span>
                    <span>Skullbreaker Tournament</span>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
