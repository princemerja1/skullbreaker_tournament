"use client";

import React, { useState } from "react";
import { Copy, Check, KeyRound, Radio, Clock } from "lucide-react";
import { MatchCredential } from "@/types/qualifier";

interface CredentialsHUDProps {
  credentials: MatchCredential[];
  groupName: string;
  isCaptain: boolean;
}

export function CredentialsHUD({ credentials, groupName, isCaptain }: CredentialsHUDProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isCaptain || !credentials || credentials.length === 0) {
    return null;
  }

  const copyToClipboard = (text: string, key: string) => {
    if (!navigator?.clipboard) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="mt-4 sm:mt-6 p-3.5 sm:p-5 rounded-2xl bg-zinc-950/80 border border-brand/30 shadow-2xl relative overflow-hidden">
      <div className="flex items-center justify-between mb-3 sm:mb-4 pb-2 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-brand" />
          <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
            Captain's Match Lobby Credentials
          </h3>
        </div>
        <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800">
          {groupName}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
        {credentials.map((match) => {
          const isLive = match.status === "active";
          const isCompleted = match.status === "completed";
          const hasCreds = Boolean(match.room_id && match.room_pass);

          return (
            <div
              key={match.match_id}
              className={`p-3 rounded-xl border transition-all ${
                isLive
                  ? "bg-brand/10 border-brand/60 shadow-[0_0_15px_rgba(255,70,85,0.2)]"
                  : isCompleted
                  ? "bg-zinc-900/30 border-zinc-800/50 opacity-60"
                  : "bg-zinc-900/50 border-zinc-800/80 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold text-white uppercase tracking-wider truncate">
                  {match.round_name}
                </span>
                {isLive ? (
                  <span className="flex items-center gap-1 text-[10px] font-black uppercase text-brand animate-pulse">
                    <Radio className="w-3 h-3 text-brand" /> LIVE
                  </span>
                ) : isCompleted ? (
                  <span className="text-[10px] font-bold uppercase text-zinc-500">
                    Done
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[10px] font-mono text-zinc-400">
                    <Clock className="w-3 h-3 text-zinc-500" />
                    {match.scheduled_time
                      ? new Date(match.scheduled_time).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "TBD"}
                  </span>
                )}
              </div>

              <p className="text-[10px] text-zinc-400 font-mono mb-2">
                Map: <span className="text-zinc-300 font-bold">{match.map_name || "TBD"}</span>
              </p>

              {hasCreds ? (
                <div className="space-y-1.5 pt-1 border-t border-zinc-800/80">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-zinc-500 text-[10px] uppercase font-bold">Room ID:</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(match.room_id!, `room-${match.match_id}`)}
                      className="flex items-center gap-1.5 font-bold text-white hover:text-brand transition-colors"
                      title="Click to copy"
                    >
                      <span>{match.room_id}</span>
                      {copiedKey === `room-${match.match_id}` ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3 text-zinc-500" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-zinc-500 text-[10px] uppercase font-bold">Password:</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(match.room_pass!, `pass-${match.match_id}`)}
                      className="flex items-center gap-1.5 font-bold text-brand hover:text-white transition-colors"
                      title="Click to copy"
                    >
                      <span>{match.room_pass}</span>
                      {copiedKey === `pass-${match.match_id}` ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3 text-zinc-500" />
                      )}
                    </button>
                  </div>
                </div>
              ) : isCompleted ? (
                <div className="pt-1 text-[10px] text-zinc-600 font-mono text-center">
                  Match completed — credentials archived
                </div>
              ) : (
                <div className="pt-1 text-[10px] text-zinc-500 font-mono text-center">
                  Credentials released 15-30m prior to match start
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
