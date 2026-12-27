"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MessageCircle, Copy, ExternalLink, Loader2, Check } from "lucide-react";

type Match = {
  id: string;
  round_name: string;
  map_name: string;
  status: string;
  room_id: string | null;
  room_pass: string | null;
  stage_id?: string | null;
  stage_group_id?: string | null;
};

type Team = {
  id: string;
  team_name: string;
  captain_name: string;
  room_slot?: number | null;
};

type Stage = {
  id: string;
  stage_order: number;
  stage_name: string;
  stage_groups?: Array<{
    id: string;
    group_name: string;
    whatsapp_group_link?: string | null;
    stage_group_teams?: Array<{
      id: string;
      team_id: string;
      seed?: number | null;
    }>;
  }>;
};

export function MessageGenerator({
  tournamentId,
  matches,
  teams,
  stages = []
}: {
  tournamentId: string;
  matches: Match[];
  teams: Team[];
  stages?: Stage[];
}) {
  const [messageType, setMessageType] = useState<string>("announcement");
  const [selectedMatchId, setSelectedMatchId] = useState<string>(matches[0]?.id || "");
  const [selectedTeamId, setSelectedTeamId] = useState<string>(teams[0]?.id || "");
  const [selectedStageId, setSelectedStageId] = useState<string>(stages[0]?.id || "");
  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [generatedMessage, setGeneratedMessage] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const messageTypes = [
    { value: "announcement", label: "📢 Tournament Announcement & Registration" },
    { value: "stage_announcement", label: "⚡ Stage & Group Slot Distribution / Announcement" },
    { value: "slot_list", label: "🎮 Team Slot List Distribution" },
    { value: "schedule", label: "🗺️ Tournament Map Schedule" },
    { value: "room", label: "🔑 Room ID & Password Details" },
    { value: "livestream_schedule", label: "📅 Livestream Schedule announcement" },
    { value: "livestream_started", label: "🔴 Livestream Has Started" },
    { value: "winner_private", label: "🏆 Winner Congratulation (Private PM)" },
    { value: "winner_group", label: "🎖️ Winners Announcement (Group)" },
    { value: "thank_you", label: "🤝 Thank You Message to Teams" },
    { value: "community", label: "💬 Join CHARUSAT SPOURAL Community" }
  ];

  const groupWiseMessageTypes = [
    "stage_announcement",
    "slot_list",
    "schedule",
    "room",
    "winner_group",
    "winner_private",
    "thank_you",
    "livestream_schedule",
    "livestream_started"
  ];
  const isGroupWiseEligible = stages.length > 0 && groupWiseMessageTypes.includes(messageType);

  const currentStage = stages.find((s) => s.id === selectedStageId);
  const stageGroups = currentStage?.stage_groups || [];
  const selectedGroup = stageGroups.find((g) => g.id === selectedGroupId);

  // Filter matches based on selected stage and group if applicable
  const availableMatches = matches.filter((m) => {
    if (selectedGroupId && m.stage_group_id) {
      return m.stage_group_id === selectedGroupId;
    }
    if (selectedStageId && m.stage_id) {
      return m.stage_id === selectedStageId;
    }
    return true;
  });

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    setCopied(false);
    try {
      const response = await fetch("/api/admin/generate-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentId,
          messageType,
          matchId: messageType === "room" ? selectedMatchId : undefined,
          teamId: messageType === "winner_private" ? selectedTeamId : undefined,
          stageId: isGroupWiseEligible && selectedStageId ? selectedStageId : undefined,
          groupId: isGroupWiseEligible && selectedGroupId ? selectedGroupId : undefined
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate message");
      }
      setGeneratedMessage(data.message);
    } catch (err: any) {
      setError(err.message || "An error occurred during generation.");
    } finally {
      setLoading(false);
    }
  }

  function handleCopy() {
    if (!generatedMessage) return;
    navigator.clipboard.writeText(generatedMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleWhatsAppShare() {
    if (!generatedMessage) return;
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(generatedMessage)}`;
    window.open(url, "_blank");
  }

  function handleOpenGroupChat() {
    if (!selectedGroup?.whatsapp_group_link) return;
    window.open(selectedGroup.whatsapp_group_link, "_blank");
  }

  return (
    <div className="glass-card border border-zinc-800 p-6 md:p-8 rounded-xl bg-zinc-950/40">
      <div className="flex items-center gap-3 border-b border-zinc-800 pb-4 mb-6">
        <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500">
          <MessageCircle className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-xl font-bold uppercase text-white tracking-wider">WhatsApp Message Generator</h3>
          <p className="text-xs text-zinc-500 font-sans mt-0.5">Generate pre-formatted WhatsApp template copy with qualifier group-wise targeting</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: Selector Form */}
        <div className="space-y-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Message Template Type</label>
            <select
              value={messageType}
              onChange={(e) => {
                setMessageType(e.target.value);
                setGeneratedMessage("");
              }}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-brand font-sans"
            >
              {messageTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          {/* Group-Wise / Stage Selector for Qualifiers */}
          {isGroupWiseEligible && (
            <div className="space-y-4 p-4 rounded-lg bg-zinc-900/40 border border-zinc-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Qualifier Scope</span>
                {selectedGroup?.whatsapp_group_link && (
                  <span className="text-[11px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded font-mono">
                    WhatsApp Group Linked
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Select Stage</label>
                <select
                  value={selectedStageId}
                  onChange={(e) => {
                    setSelectedStageId(e.target.value);
                    setSelectedGroupId("");
                  }}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-brand font-sans"
                >
                  {stages.map((stg) => (
                    <option key={stg.id} value={stg.id}>
                      Stage {stg.stage_order}: {stg.stage_name}
                    </option>
                  ))}
                </select>
              </div>

              {stageGroups.length > 0 && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">
                    Select Group {messageType === "slot_list" ? "(Group Slot List)" : "(Group Targeting)"}
                  </label>
                  <select
                    value={selectedGroupId}
                    onChange={(e) => {
                      const newGroupId = e.target.value;
                      setSelectedGroupId(newGroupId);
                      // Auto-select first matching match for this group if room message
                      if (messageType === "room") {
                        const matchingMatch = matches.find(m => m.stage_group_id === newGroupId);
                        if (matchingMatch) setSelectedMatchId(matchingMatch.id);
                      }
                    }}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-brand font-sans"
                  >
                    <option value="">All Groups in this Stage</option>
                    {stageGroups.map((grp) => (
                      <option key={grp.id} value={grp.id}>
                        {grp.group_name} {grp.whatsapp_group_link ? "📱" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Conditional Dropdown for Room details */}
          {messageType === "room" && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Select Match / Round</label>
              {(availableMatches.length > 0 ? availableMatches : matches).length > 0 ? (
                <select
                  value={selectedMatchId}
                  onChange={(e) => setSelectedMatchId(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-brand font-sans"
                >
                  {(availableMatches.length > 0 ? availableMatches : matches).map((match) => (
                    <option key={match.id} value={match.id}>
                      {match.round_name} ({match.map_name})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-xs text-zinc-500 font-sans italic">No matches scheduled for this tournament.</p>
              )}
            </div>
          )}

          {/* Conditional Dropdown for Private Winner congratulations */}
          {messageType === "winner_private" && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
                Select Team to Congratulate {selectedGroup ? `(${selectedGroup.group_name})` : ""}
              </label>
              {(() => {
                const groupTeamIds = new Set(
                  selectedGroup?.stage_group_teams?.map((gt) => gt.team_id) || []
                );
                const displayTeams = selectedGroupId
                  ? teams.filter((t) => groupTeamIds.has(t.id))
                  : teams;

                return displayTeams.length > 0 ? (
                  <select
                    value={selectedTeamId}
                    onChange={(e) => setSelectedTeamId(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-brand font-sans"
                  >
                    {displayTeams.map((team) => {
                      const groupSeed = selectedGroup?.stage_group_teams?.find(
                        (gt) => gt.team_id === team.id
                      )?.seed;
                      const slotText = groupSeed ? `Slot ${groupSeed}` : team.room_slot ? `Slot ${team.room_slot}` : null;
                      return (
                        <option key={team.id} value={team.id}>
                          {team.team_name} (Capt. {team.captain_name})
                          {slotText ? ` [${slotText}]` : ""}
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <p className="text-xs text-zinc-500 font-sans italic">
                    {selectedGroupId
                      ? `No teams in ${selectedGroup?.group_name || "selected group"}.`
                      : "No verified teams registered in this tournament."}
                  </p>
                );
              })()}
            </div>
          )}

          <Button
            onClick={handleGenerate}
            disabled={loading || (messageType === "room" && matches.length === 0) || (messageType === "winner_private" && teams.length === 0)}
            className="w-full bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider py-3 h-11"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Generating Message...
              </>
            ) : (
              "Generate WhatsApp Copy"
            )}
          </Button>

          {error && (
            <div className="p-4 bg-red-950/20 border border-red-900/40 rounded-lg text-red-400 text-xs font-sans">
              <strong>Error:</strong> {error}
            </div>
          )}
        </div>

        {/* Right Column: Preview & Output */}
        <div className="flex flex-col justify-between h-full min-h-[300px]">
          <div className="flex-1 flex flex-col">
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">WhatsApp Text Output</label>
            <div className="flex-1 relative min-h-[220px] bg-zinc-950 border border-zinc-900 rounded-xl p-4 flex flex-col">
              {generatedMessage ? (
                <textarea
                  value={generatedMessage}
                  readOnly
                  className="w-full h-full bg-transparent resize-none border-none text-zinc-200 focus:outline-none font-mono text-sm leading-relaxed whitespace-pre-wrap select-all cursor-text flex-1"
                />
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-zinc-600 font-sans">
                  <MessageCircle className="h-10 w-10 text-zinc-800 mb-2" />
                  <p className="text-sm">Click "Generate WhatsApp Copy" to build the message template.</p>
                </div>
              )}
            </div>
          </div>

          {generatedMessage && (
            <div className="mt-4 flex flex-col gap-2">
              <div className="flex gap-4">
                <Button
                  onClick={handleCopy}
                  variant="outline"
                  className="flex-1 border-zinc-800 hover:bg-zinc-900 text-zinc-300 hover:text-white font-bold uppercase tracking-wider text-xs h-10 gap-2"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-green-500" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" /> Copy Text
                    </>
                  )}
                </Button>
                <Button
                  onClick={handleWhatsAppShare}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-wider text-xs h-10 gap-2"
                >
                  <ExternalLink className="h-4 w-4" /> Share on WhatsApp
                </Button>
              </div>

              {selectedGroup?.whatsapp_group_link && (
                <Button
                  onClick={handleOpenGroupChat}
                  variant="outline"
                  className="w-full border-emerald-800/60 bg-emerald-950/20 hover:bg-emerald-900/30 text-emerald-400 font-bold uppercase tracking-wider text-xs h-9 gap-2"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open {selectedGroup.group_name} WhatsApp Group Link
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
