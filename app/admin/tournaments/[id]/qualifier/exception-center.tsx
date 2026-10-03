"use client";

import React, { useState } from "react";
import { AlertCircle, AlertTriangle, Info, ChevronDown, ChevronUp, ArrowRight, CheckCircle2 } from "lucide-react";
import { WorkflowBlocker } from "@/types/cockpit";

interface ExceptionCenterProps {
  blockers: WorkflowBlocker[];
  warnings: WorkflowBlocker[];
  infoAlerts: WorkflowBlocker[];
  onActionClick: (target: string, entityId?: string) => void;
}

export function ExceptionCenter({
  blockers = [],
  warnings = [],
  infoAlerts = [],
  onActionClick,
}: ExceptionCenterProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const totalExceptions = blockers.length + warnings.length;

  if (totalExceptions === 0 && infoAlerts.length === 0) {
    return (
      <div className="flex items-center justify-between px-4 py-3 bg-emerald-950/20 border border-emerald-800/40 rounded-xl text-xs">
        <div className="flex items-center gap-2 text-emerald-400 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>All stage operational health checks nominal. No blockers detected.</span>
        </div>
        <span className="text-[10px] font-mono text-emerald-500 uppercase tracking-widest bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/50">
          HEALTHY
        </span>
      </div>
    );
  }

  return (
    <div
      className={`border rounded-2xl transition-all overflow-hidden ${
        blockers.length > 0
          ? "bg-red-950/20 border-red-900/60 shadow-lg shadow-red-950/20"
          : warnings.length > 0
          ? "bg-amber-950/20 border-amber-900/60 shadow-lg shadow-amber-950/20"
          : "bg-zinc-900/40 border-zinc-800"
      }`}
    >
      {/* Header Bar */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between px-5 py-3 cursor-pointer select-none hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-3">
          {blockers.length > 0 ? (
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 animate-pulse" />
          ) : warnings.length > 0 ? (
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          ) : (
            <Info className="w-5 h-5 text-zinc-400 shrink-0" />
          )}

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              Operational Exception Center
            </span>
            <div className="flex items-center gap-1.5 ml-2">
              {blockers.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-900/80 text-red-200 border border-red-700">
                  {blockers.length} {blockers.length === 1 ? "Blocker" : "Blockers"}
                </span>
              )}
              {warnings.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-900/80 text-amber-200 border border-amber-700">
                  {warnings.length} {warnings.length === 1 ? "Warning" : "Warnings"}
                </span>
              )}
              {infoAlerts.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-zinc-800 text-zinc-300">
                  {infoAlerts.length} Notice
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-zinc-400 text-xs">
          <span>{isExpanded ? "Collapse" : "View Details"}</span>
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </div>

      {/* Expanded Alert List */}
      {isExpanded && (
        <div className="px-5 pb-4 pt-1 space-y-2 border-t border-zinc-800/60 divide-y divide-zinc-800/40">
          {/* Blockers */}
          {blockers.map((item) => (
            <div key={item.id} className="pt-2 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 font-bold text-red-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                  {item.title}
                </div>
                <p className="text-zinc-400 pl-3">{item.description}</p>
              </div>
              {item.actionLabel && (
                <button
                  type="button"
                  onClick={() => onActionClick(item.actionTarget || "general", item.entityId)}
                  className="self-start md:self-auto flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-900/60 hover:bg-red-800 text-red-100 border border-red-700 transition-colors shrink-0"
                >
                  {item.actionLabel}
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}

          {/* Warnings */}
          {warnings.map((item) => (
            <div key={item.id} className="pt-2 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 font-bold text-amber-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                  {item.title}
                </div>
                <p className="text-zinc-400 pl-3">{item.description}</p>
              </div>
              {item.actionLabel && (
                <button
                  type="button"
                  onClick={() => onActionClick(item.actionTarget || "general", item.entityId)}
                  className="self-start md:self-auto flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-900/60 hover:bg-amber-800 text-amber-100 border border-amber-700 transition-colors shrink-0"
                >
                  {item.actionLabel}
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}

          {/* Info Alerts */}
          {infoAlerts.map((item) => (
            <div key={item.id} className="pt-2 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 font-medium text-zinc-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 shrink-0" />
                  {item.title}
                </div>
                <p className="text-zinc-400 pl-3">{item.description}</p>
              </div>
              {item.actionLabel && (
                <button
                  type="button"
                  onClick={() => onActionClick(item.actionTarget || "general", item.entityId)}
                  className="self-start md:self-auto flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition-colors shrink-0"
                >
                  {item.actionLabel}
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
