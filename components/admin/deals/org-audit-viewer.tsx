import { Activity, Clock, User, Shield } from "lucide-react";
import type { OrgAuditLog } from "@/types/org";

interface OrgAuditViewerProps {
  logs: OrgAuditLog[];
  userEmailMap: Record<string, string>;
}

export function OrgAuditViewer({ logs, userEmailMap }: OrgAuditViewerProps) {
  if (!logs || logs.length === 0) {
    return (
      <div className="p-8 text-center glass-card border border-zinc-800 rounded-xl">
        <Activity className="h-8 w-8 text-zinc-600 mx-auto mb-2" />
        <p className="text-sm font-bold text-white uppercase tracking-wider">No Activity Logged</p>
        <p className="text-xs text-zinc-500 font-sans mt-1">This organization has not performed any recorded administrative actions yet.</p>
      </div>
    );
  }

  return (
    <div className="glass-card border border-zinc-800 rounded-xl overflow-hidden">
      <div className="p-4 bg-zinc-950/60 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-brand" />
          <h3 className="text-xs font-bold text-white uppercase tracking-widest">Organization Audit Trail</h3>
        </div>
        <span className="text-[10px] text-zinc-400 font-mono">{logs.length} events logged</span>
      </div>

      <div className="divide-y divide-zinc-800/60 max-h-96 overflow-y-auto font-mono text-xs">
        {logs.map((log) => {
          const userEmail = log.user_id ? (userEmailMap[log.user_id] || log.user_id) : "System / SuperAdmin";
          return (
            <div key={log.id} className="p-3.5 hover:bg-zinc-900/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="bg-zinc-900 text-brand px-2 py-0.5 rounded text-[10px] font-bold uppercase border border-zinc-800">
                    {log.action}
                  </span>
                  <span className="text-zinc-300 font-sans text-xs">{userEmail}</span>
                </div>
                {log.details && Object.keys(log.details).length > 0 && (
                  <p className="text-[11px] text-zinc-500 font-mono truncate max-w-xl">
                    {JSON.stringify(log.details)}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-zinc-500 text-[10px] whitespace-nowrap">
                <Clock className="h-3 w-3" />
                <span>{new Date(log.created_at).toLocaleString()}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
