"use client";

import React, { useState } from "react";
import { History, ChevronDown, ChevronRight, Filter } from "lucide-react";

interface AuditLogRecord {
  id: string;
  actor_id: string;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  created_at: string;
  previous_state: any;
  new_state: any;
  metadata: any;
}

interface AuditLogViewerProps {
  initialLogs: AuditLogRecord[];
  totalLogs: number;
  tournamentId: string;
}

export function AuditLogViewer({
  initialLogs,
  totalLogs,
  tournamentId,
}: AuditLogViewerProps) {
  const [logs] = useState<AuditLogRecord[]>(initialLogs || []);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterAction, setFilterAction] = useState<string>("all");

  const filteredLogs = logs.filter((log) => {
    if (filterAction === "all") return true;
    return log.action === filterAction;
  });

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden">
      {/* Header & Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border-b border-zinc-800 bg-zinc-900/40 gap-3">
        <div className="flex items-center gap-2 text-zinc-100 font-bold text-sm">
          <History className="w-4 h-4 text-amber-500" />
          <span>Audit Log Trail ({totalLogs} recorded events)</span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Filter className="w-3.5 h-3.5 text-zinc-400" />
          <select
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1 text-zinc-200 outline-none"
          >
            <option value="all">All Actions</option>
            <option value="stage_status_changed">Stage Status Changed</option>
            <option value="groups_generated">Groups Generated</option>
            <option value="teams_promoted">Teams Promoted</option>
            <option value="match_scores_saved">Scores Saved</option>
            <option value="scores_aggregated">Scores Aggregated</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-900/80 text-zinc-400 border-b border-zinc-800">
            <tr>
              <th className="py-2.5 px-4 font-medium w-8"></th>
              <th className="py-2.5 px-4 font-medium">Timestamp</th>
              <th className="py-2.5 px-4 font-medium">Action</th>
              <th className="py-2.5 px-4 font-medium">Entity</th>
              <th className="py-2.5 px-4 font-medium">Actor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/50 font-mono">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-zinc-500 font-sans">
                  No audit logs recorded matching this filter.
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => {
                const isExpanded = expandedId === log.id;
                return (
                  <React.Fragment key={log.id}>
                    <tr
                      onClick={() => toggleExpand(log.id)}
                      className="hover:bg-zinc-900/50 cursor-pointer transition-colors"
                    >
                      <td className="py-2 px-4 text-zinc-500">
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </td>
                      <td className="py-2 px-4 text-zinc-400">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="py-2 px-4 font-sans font-medium text-amber-400">
                        {log.action}
                      </td>
                      <td className="py-2 px-4 text-zinc-300">
                        {log.entity_type} ({log.entity_id?.slice(0, 8)}...)
                      </td>
                      <td className="py-2 px-4 text-zinc-400 font-sans">
                        {log.actor_email || log.actor_id?.slice(0, 8)}
                      </td>
                    </tr>

                    {/* Expanded State Details */}
                    {isExpanded && (
                      <tr className="bg-zinc-900/80">
                        <td colSpan={5} className="p-4 space-y-3 font-mono text-[11px]">
                          {log.metadata && Object.keys(log.metadata).length > 0 && (
                            <div>
                              <strong className="text-zinc-400 font-sans block mb-1">Metadata:</strong>
                              <pre className="p-2.5 rounded bg-black/60 border border-zinc-800 text-zinc-300 overflow-x-auto">
                                {JSON.stringify(log.metadata, null, 2)}
                              </pre>
                            </div>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {log.previous_state && (
                              <div>
                                <strong className="text-zinc-400 font-sans block mb-1">Previous State:</strong>
                                <pre className="p-2.5 rounded bg-black/60 border border-zinc-800 text-red-400 overflow-x-auto">
                                  {JSON.stringify(log.previous_state, null, 2)}
                                </pre>
                              </div>
                            )}

                            {log.new_state && (
                              <div>
                                <strong className="text-zinc-400 font-sans block mb-1">New State:</strong>
                                <pre className="p-2.5 rounded bg-black/60 border border-zinc-800 text-emerald-400 overflow-x-auto">
                                  {JSON.stringify(log.new_state, null, 2)}
                                </pre>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
