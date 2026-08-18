import { notFound } from "next/navigation";
import { getOrgAdminContext } from "@/lib/org-guard";
import { createServiceClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import { Activity, Clock, Shield } from "lucide-react";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string }>;
}

export default async function OrgActivityLogPage({ params }: Props) {
  const { orgSlug } = await params;
  const adminCtx = await getOrgAdminContext(orgSlug);

  if (!adminCtx.allowed || !adminCtx.org) {
    notFound();
  }

  const supabase = createServiceClient();
  const { data: auditLogs } = await supabase
    .from("org_audit_log")
    .select("*")
    .eq("org_id", adminCtx.org.id)
    .order("created_at", { ascending: false })
    .limit(100);

  const logs = auditLogs || [];

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto font-sans">
      <div className="mb-8">
        <h1 className="text-3xl font-bold uppercase tracking-widest text-white flex items-center gap-3">
          <Activity className="h-7 w-7 text-brand" /> Activity Log
        </h1>
        <p className="text-zinc-400 font-sans mt-1 text-sm">
          Audit trail of actions taken within <span className="font-bold text-white">{adminCtx.org.name}</span>.
        </p>
      </div>

      <div className="glass-card border border-zinc-800 rounded-xl overflow-hidden">
        {logs.length === 0 ? (
          <div className="p-12 text-center text-zinc-500 font-sans">
            <Clock className="h-10 w-10 text-zinc-700 mx-auto mb-3" />
            <p className="text-base font-bold uppercase tracking-wider text-zinc-400 mb-1">No Activity Logged</p>
            <p className="text-xs">Actions taken by administrators will appear here in real-time.</p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-900 font-mono text-xs">
            {logs.map((log) => (
              <div key={log.id} className="p-4 hover:bg-zinc-900/40 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex px-2 py-0.5 rounded font-bold uppercase tracking-wider bg-brand/10 text-brand border border-brand/20">
                      {log.action.replace(/_/g, " ")}
                    </span>
                    <span className="text-zinc-500 text-[11px] font-mono">
                      {formatDateTime(log.created_at)}
                    </span>
                  </div>
                  {log.details && Object.keys(log.details).length > 0 && (
                    <div className="text-zinc-400 text-[11px] bg-zinc-950/60 p-2 rounded border border-zinc-900 font-mono overflow-x-auto">
                      {JSON.stringify(log.details)}
                    </div>
                  )}
                </div>
                {log.user_id && (
                  <div className="text-[10px] text-zinc-500 flex items-center gap-1 self-start md:self-center">
                    <Shield className="h-3 w-3" />
                    <span>User: {log.user_id.slice(0, 8)}...</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
