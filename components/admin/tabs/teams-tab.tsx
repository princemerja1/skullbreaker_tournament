import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { deleteTeam } from "@/app/actions/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Download, Trash2, Loader2, Share2, X } from "lucide-react";
import { getSlotNo } from "@/lib/utils";
import type { Team, Settings } from "@/types";

interface AdminTeam extends Team {
  players?: { id: string; player_name: string; is_substitute: boolean }[];
}

interface TeamsTabProps {
  teams: AdminTeam[];
  settings?: Settings;
}

export function TeamsTab({ teams, settings }: TeamsTabProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [verifyingIds, setVerifyingIds] = useState<Set<string>>(new Set());
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [resolution, setResolution] = useState<"portrait-3-4" | "landscape-4-3" | "portrait-9-16" | "landscape-16-9">("portrait-3-4");
  const boardRef = useRef<HTMLDivElement>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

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
  }, [isShareModalOpen, resolution, teams]);

  const filtered = teams.filter(
    (t: AdminTeam) =>
      t.team_name.toLowerCase().includes(search.toLowerCase()) ||
      t.registration_id.toLowerCase().includes(search.toLowerCase()),
  );

  async function handleDelete(id: string, name: string) {
    if (deletingIds.has(id)) return;
    if (!confirm(`Delete team "${name}"? This cannot be undone.`)) return;
    
    setDeletingIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });

    try {
      await deleteTeam(id);
      router.refresh();
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  async function handleVerify(id: string, name: string) {
    if (verifyingIds.has(id)) return;
    if (!confirm(`Confirm payment for "${name}"?`)) return;
    
    setVerifyingIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });

    try {
      const { confirmTeamPayment } = await import("@/app/actions/admin");
      await confirmTeamPayment(id);
      router.refresh();
    } catch (err) {
      console.error(err);
    } finally {
      setVerifyingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  async function handleExport() {
    const res = await fetch("/api/admin/export-csv");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `teams-${Date.now()}.csv`;
    a.click();
  }

  const confirmedTeams = teams.filter((t) => t.payment_status === "paid");
  const sortedConfirmedTeams = [...confirmedTeams].sort((a, b) => {
    return getSlotNo(a.registration_id) - getSlotNo(b.registration_id);
  });

  const count = sortedConfirmedTeams.length;
  
  // Dynamic layout calculations to fit exactly in 2560x1440 / 1440x2560 / 1600x1200 / 1200x1600 without overflow
  const isPortrait = resolution === "portrait-3-4" || resolution === "portrait-9-16";
  const isQHD = resolution === "portrait-9-16" || resolution === "landscape-16-9";

  let cols = isPortrait ? 2 : 4;
  if (isPortrait) {
    if (isQHD) {
      if (count > 16) cols = 3;
      if (count > 24) cols = 4;
    } else { // 3:4 portrait
      if (count > 20) cols = 3;
      if (count > 30) cols = 4;
    }
  } else { // landscape
    if (isQHD) {
      if (count > 20) cols = 5;
      if (count > 30) cols = 6;
    } else { // 4:3 landscape
      if (count > 24) cols = 5;
      if (count > 35) cols = 6;
    }
  }
  
  const rows = Math.ceil(count / cols) || 1;

  // Sizing styles based on active resolution
  let cardPadding = "p-4";
  let cardGap = "gap-4";
  let logoSize = "h-14 w-14";
  let logoTextFont = "text-lg";
  let badgePadding = "px-3 py-2";
  let badgeSlotFont = "text-[9px]";
  let badgeNumFont = "text-lg";
  let titleFont = "text-base";
  let detailsFont = "text-xs";
  let playersFont = "text-[11px]";
  let gapClass = "gap-4";

  if (isQHD) {
    // Proportional sizing based on the number of rows for QHD (2560x1440 / 1440x2560)
    if (rows <= 4) {
      cardPadding = "p-6";
      cardGap = "gap-6";
      logoSize = "h-20 w-20";
      logoTextFont = "text-2xl";
      badgePadding = "px-5 py-3";
      badgeSlotFont = "text-xs";
      badgeNumFont = "text-2xl";
      titleFont = "text-2xl";
      detailsFont = "text-sm";
      playersFont = "text-sm";
      gapClass = "gap-6";
    } else if (rows <= 6) {
      cardPadding = "p-5";
      cardGap = "gap-5";
      logoSize = "h-16 w-16";
      logoTextFont = "text-xl";
      badgePadding = "px-4 py-2.5";
      badgeSlotFont = "text-[11px]";
      badgeNumFont = "text-xl";
      titleFont = "text-xl";
      detailsFont = "text-xs";
      playersFont = "text-xs";
      gapClass = "gap-5";
    } else if (rows <= 8) {
      cardPadding = "p-4";
      cardGap = "gap-4";
      logoSize = "h-14 w-14";
      logoTextFont = "text-lg";
      badgePadding = "px-3 py-2";
      badgeSlotFont = "text-[10px]";
      badgeNumFont = "text-lg";
      titleFont = "text-lg";
      detailsFont = "text-xs";
      playersFont = "text-[11px]";
      gapClass = "gap-4";
    } else { // rows > 8
      cardPadding = "p-3";
      cardGap = "gap-3";
      logoSize = "h-12 w-12";
      logoTextFont = "text-base";
      badgePadding = "px-2.5 py-1.5";
      badgeSlotFont = "text-[9px]";
      badgeNumFont = "text-base";
      titleFont = "text-base";
      detailsFont = "text-[11px]";
      playersFont = "text-[10px]";
      gapClass = "gap-3";
    }
  } else {
    // Proportional sizing based on the number of rows for Standard (1600x1200 / 1200x1600)
    if (rows <= 3) {
      cardPadding = "p-4";
      cardGap = "gap-4";
      logoSize = "h-14 w-14";
      logoTextFont = "text-lg";
      badgePadding = "px-3 py-2";
      badgeSlotFont = "text-[9px]";
      badgeNumFont = "text-lg";
      titleFont = "text-base";
      detailsFont = "text-xs";
      playersFont = "text-[11px]";
      gapClass = "gap-6";
    } else if (rows <= 4) {
      cardPadding = "p-4";
      cardGap = "gap-4";
      logoSize = "h-14 w-14";
      logoTextFont = "text-lg";
      badgePadding = "px-3 py-2";
      badgeSlotFont = "text-[9px]";
      badgeNumFont = "text-lg";
      titleFont = "text-base";
      detailsFont = "text-xs";
      playersFont = "text-[11px]";
      gapClass = "gap-4";
    } else if (rows <= 5) {
      cardPadding = "p-3";
      cardGap = "gap-3";
      logoSize = "h-12 w-12";
      logoTextFont = "text-base";
      badgePadding = "px-2.5 py-1.5";
      badgeSlotFont = "text-[8px]";
      badgeNumFont = "text-base";
      titleFont = "text-sm";
      detailsFont = "text-[11px]";
      playersFont = "text-[10px]";
      gapClass = "gap-3";
    } else if (rows <= 6) {
      cardPadding = "p-2";
      cardGap = "gap-2.5";
      logoSize = "h-11 w-11";
      logoTextFont = "text-sm";
      badgePadding = "px-2 py-1";
      badgeSlotFont = "text-[8px]";
      badgeNumFont = "text-sm";
      titleFont = "text-xs";
      detailsFont = "text-[10px]";
      playersFont = "text-[9px]";
      gapClass = "gap-2.5";
    } else if (rows <= 8) {
      cardPadding = "p-2";
      cardGap = "gap-2";
      logoSize = "h-10 w-10";
      logoTextFont = "text-sm";
      badgePadding = "px-2 py-1";
      badgeSlotFont = "text-[8px]";
      badgeNumFont = "text-sm";
      titleFont = "text-xs";
      detailsFont = "text-[10px]";
      playersFont = "text-[9px]";
      gapClass = "gap-2";
    } else { // rows > 8
      cardPadding = "p-1.5";
      cardGap = "gap-1.5";
      logoSize = "h-9 w-9";
      logoTextFont = "text-xs";
      badgePadding = "px-1.5 py-0.5";
      badgeSlotFont = "text-[7px]";
      badgeNumFont = "text-xs";
      titleFont = "text-[11px]";
      detailsFont = "text-[9px]";
      playersFont = "text-[8px]";
      gapClass = "gap-1.5";
    }
  }

  // Header styles based on resolution
  const headerLogoSize = isQHD ? "h-48 w-48" : "h-36 w-36";
  const headerBadgeFont = isQHD ? "text-xs px-4 py-1.5" : "text-[10px] px-3 py-1";
  const headerTitleFont = isQHD ? "text-5xl" : "text-3xl";
  const headerSubFont = isQHD ? "text-base" : "text-xs";

  const handleDownload = async () => {
    if (!boardRef.current) return;
    setIsExporting(true);
    try {
      const { toPng } = await import("html-to-image");
      await new Promise((resolve) => setTimeout(resolve, 350));
      
      const dataUrl = await toPng(boardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#09090b",
      });
      
      const link = document.createElement("a");
      link.download = `${settings?.tournament_name?.replace(/\s+/g, "_") || "tournament"}-slots-${resolution}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Failed to export image:", err);
      alert("Failed to export image. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleWhatsAppShare = async () => {
    if (!boardRef.current) return;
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
      const file = new File([blob], `slots.png`, { type: "image/png" });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${settings?.tournament_name || "Tournament"} Slots`,
          text: `Check out the confirmed team slots for ${settings?.tournament_name || "the tournament"}!`,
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
          link.download = `slots.png`;
          link.href = dataUrl;
          link.click();
          alert("Image downloaded! Redirecting to WhatsApp...");
        }
        
        const text = encodeURIComponent(`Check out the confirmed team slots for ${settings?.tournament_name || "the tournament"}!`);
        window.open(`https://web.whatsapp.com/send?text=${text}`, "_blank");
      }
    } catch (err) {
      console.error("Failed to share slots to WhatsApp:", err);
      alert("Failed to share to WhatsApp. Please try downloading instead.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-2xl font-bold text-white mb-4">Teams</h2>
      <Card>
        <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <CardTitle>Team Management</CardTitle>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-auto">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-zinc-500" />
              <Input
                placeholder="Search teams…"
                className="pl-8 w-full sm:w-48"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExport}
              className="w-full sm:w-auto"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => setIsShareModalOpen(true)}
              className="w-full sm:w-auto bg-brand text-black hover:bg-brand/90 font-bold"
            >
              <Share2 className="h-4 w-4" />
              Share Slots
            </Button>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500">
                <th className="py-2 pr-4">Slot</th>
                <th className="py-2 pr-4">ID</th>
                <th className="py-2 pr-4">Team</th>
                <th className="py-2 pr-4">Captain</th>
                <th className="py-2 pr-4">WhatsApp</th>
                <th className="py-2 pr-4">Status / UTR</th>
                <th className="py-2 pr-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((team) => (
                <tr key={team.id} className="border-b border-zinc-800/50">
                  <td className="py-3 pr-4 font-bold text-white">
                    Slot {getSlotNo(team.registration_id) === 999 ? "N/A" : getSlotNo(team.registration_id)}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-brand">
                    {team.registration_id}
                  </td>
                  <td className="py-3 pr-4">{team.team_name}</td>
                  <td className="py-3 pr-4">{team.captain_name}</td>
                  <td className="py-3 pr-4">{team.whatsapp}</td>
                  <td className="py-3 pr-4">
                    <div className="flex flex-col gap-1">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full w-fit ${
                        team.payment_status === "paid" ? "bg-green-500/10 text-green-500" : "bg-yellow-500/10 text-yellow-500"
                      }`}>
                        {team.payment_status.toUpperCase()}
                      </span>
                      {team.payment_id && <span className="text-xs font-mono text-zinc-500">{team.payment_id}</span>}
                      {team.payment_screenshot_url && (
                        <a 
                          href={team.payment_screenshot_url} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-xs text-brand hover:underline font-semibold mt-1 inline-flex items-center"
                        >
                          [View Screenshot]
                        </a>
                      )}
                    </div>
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      {team.payment_status === "pending" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={verifyingIds.has(team.id)}
                          className="h-8 border-green-500/30 text-green-500 hover:bg-green-500/10"
                          onClick={() => handleVerify(team.id, team.team_name)}
                        >
                          {verifyingIds.has(team.id) ? (
                            <>
                              <Loader2 className="h-3 w-3 animate-spin mr-1" />
                              Verifying
                            </>
                          ) : (
                            "Verify"
                          )}
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={deletingIds.has(team.id)}
                        className="h-8"
                        onClick={() => handleDelete(team.id, team.team_name)}
                      >
                        {deletingIds.has(team.id) ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Share Modal */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-4xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-6 my-8 animate-in fade-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-6">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Share2 className="h-5 w-5 text-brand" />
                  Share Slots Sheet
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Preview and download a beautiful image of confirmed slots to share with your community.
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

              <Button
                type="button"
                variant="default"
                onClick={handleDownload}
                disabled={isExporting || sortedConfirmedTeams.length === 0}
                className="bg-brand text-black hover:bg-brand/90 font-bold px-6"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Generating PNG...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Download PNG
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="default"
                onClick={handleWhatsAppShare}
                disabled={isExporting || sortedConfirmedTeams.length === 0}
                className="bg-green-600 hover:bg-green-500 text-white font-bold px-6 flex items-center gap-1.5"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Sharing...
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4 mr-1.5" />
                    Share to WhatsApp
                  </>
                )}
              </Button>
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
              {sortedConfirmedTeams.length === 0 ? (
                <div className="text-center py-12 text-zinc-500">
                  No confirmed (paid) teams to display.
                </div>
              ) : isPreviewLoading ? (
                <div className="flex flex-col items-center justify-center text-zinc-500 gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-brand" />
                  <span className="text-xs font-semibold uppercase tracking-wider">Generating Preview...</span>
                </div>
              ) : previewImage ? (
                <img 
                  src={previewImage} 
                  alt="Slots Sheet Preview" 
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
              {sortedConfirmedTeams.length > 0 && (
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
                        Official Slots
                      </span>
                      <h1 className={`${headerTitleFont} font-black text-white uppercase tracking-widest mt-1 leading-tight`}>
                        {settings?.tournament_name || "BGMI Squad Tournament"}
                      </h1>
                      <p className={`${headerSubFont} text-zinc-500 tracking-wider uppercase font-medium mt-0.5`}>
                        Confirmed Team List & Room Slots
                      </p>
                    </div>
                  </div>

                  {/* Slots Grid */}
                  <div 
                    className="grid relative z-10 overflow-hidden flex-1"
                    style={{
                      gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                      gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                      gap: gapClass === "gap-6" ? "1.5rem" : gapClass === "gap-4" ? "1rem" : gapClass === "gap-3" ? "0.75rem" : gapClass === "gap-2.5" ? "0.625rem" : gapClass === "gap-2" ? "0.5rem" : "0.375rem"
                    }}
                  >
                    {sortedConfirmedTeams.map((team) => {
                      const slotNum = getSlotNo(team.registration_id);
                      const regularPlayers = team.players?.filter(p => !p.is_substitute).map(p => p.player_name) || [];
                      const substitutePlayer = team.players?.find(p => p.is_substitute)?.player_name;
                      const initials = team.team_name.slice(0, 2).toUpperCase();

                      return (
                        <div
                          key={team.id}
                          className={`flex items-center ${cardGap} bg-zinc-900 border border-zinc-700/50 ${cardPadding} rounded-xl shadow-md flex-shrink-0 min-h-0 h-full w-full overflow-hidden`}
                        >
                          {/* Slot Badge */}
                          <div className={`flex flex-col items-center justify-center bg-brand text-black font-extrabold ${badgePadding} rounded-lg tracking-wider min-w-[65px] flex-shrink-0`}>
                            <span className={`${badgeSlotFont} uppercase font-bold opacity-70`}>Slot</span>
                            <span className={`${badgeNumFont} leading-none mt-0.5`}>{slotNum === 999 ? "N/A" : String(slotNum).padStart(2, "0")}</span>
                          </div>

                          {/* Logo */}
                          <div className={`${logoSize} rounded-full border border-zinc-800 bg-zinc-900 flex-shrink-0 overflow-hidden flex items-center justify-center`}>
                            {team.logo_url ? (
                              <img
                                src={team.logo_url}
                                alt={team.team_name}
                                crossOrigin="anonymous"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span className={`text-zinc-400 font-bold ${logoTextFont}`}>{initials}</span>
                            )}
                          </div>

                          {/* Details */}
                          <div className="flex-1 min-w-0">
                            <h3 className={`font-extrabold text-white truncate ${titleFont}`}>
                              {team.team_name}
                            </h3>
                            <p className={`${detailsFont} text-brand font-bold truncate mt-0.5`}>
                              Captain: <span className="text-white font-semibold">{team.captain_name}</span>
                            </p>
                            <p className={`${playersFont} text-zinc-300 mt-1 whitespace-normal break-words leading-tight`}>
                              Players: <span className="text-white font-semibold">{regularPlayers.join(", ")}</span>
                              {substitutePlayer && <span className="text-zinc-400"> + {substitutePlayer} (Sub)</span>}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Esports Footer */}
                  <div className="flex items-center justify-between border-t border-zinc-800/80 pt-6 mt-2 relative z-10 text-[10px] text-zinc-500 uppercase tracking-widest font-medium">
                    <span>{confirmedTeams.length} Confirmed Teams</span>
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
