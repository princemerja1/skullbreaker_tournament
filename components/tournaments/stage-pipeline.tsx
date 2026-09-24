import Link from "next/link";
import { Layers, ChevronRight, Users, Trophy, ExternalLink } from "lucide-react";

interface StagePipelineProps {
  stages: any[];
  tournamentSlug?: string;
}

export function StagePipeline({ stages, tournamentSlug }: StagePipelineProps) {
  if (!stages || stages.length === 0) return null;

  return (
    <section className="animate-fade-in-up" style={{ animationDelay: "20ms" }}>
      <h2 className="text-2xl font-bold uppercase text-white mb-6 flex items-center gap-3">
        <Layers className="h-6 w-6 text-brand" /> Tournament Stages & Groups
      </h2>

      {/* Stage Flow Indicator */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-none mb-6">
        {stages.map((stage: any, idx: number) => {
          const isFinal = stage.stage_type === "final" || idx === stages.length - 1;
          const groupCount = stage.stage_groups?.length || 0;
          const totalTeams = stage.stage_groups?.reduce(
            (acc: number, g: any) => acc + (g.stage_group_teams?.length || 0),
            0
          ) || 0;

          return (
            <div key={stage.id} className="flex items-center gap-2 shrink-0">
              <div
                className={`p-4 rounded-xl border min-w-[210px] ${
                  stage.status === "ongoing"
                    ? "bg-brand/10 border-brand shadow-lg shadow-brand/10 ring-1 ring-brand"
                    : stage.status === "completed"
                    ? "bg-zinc-900/90 border-emerald-500/40"
                    : "bg-zinc-950/70 border-zinc-800"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                    Stage {stage.stage_order}
                  </span>
                  <span
                    className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                      stage.status === "completed"
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        : stage.status === "ongoing"
                        ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                        : "bg-zinc-800 text-zinc-500"
                    }`}
                  >
                    {stage.status}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  {isFinal && <Trophy className="h-3.5 w-3.5 text-yellow-500 shrink-0" />}
                  <span className="truncate">{stage.stage_name}</span>
                </h4>
                <p className="text-[11px] text-zinc-400 mt-1 font-sans">
                  {groupCount > 0 ? `${groupCount} Groups (${totalTeams} Teams)` : "Draw Pending"}
                </p>
                {stage.qualify_count && (
                  <p className="text-[10px] font-mono text-brand mt-1">
                    Top {stage.qualify_count} from each group qualify →
                  </p>
                )}
              </div>
              {idx < stages.length - 1 && (
                <ChevronRight className="h-5 w-5 text-zinc-600 shrink-0" />
              )}
            </div>
          );
        })}
      </div>

      {/* Groups Display for Ongoing/Active Stages */}
      <div className="space-y-6">
        {stages.map((stage: any) => {
          if (!stage.stage_groups || stage.stage_groups.length === 0) return null;

          return (
            <div key={stage.id} className="glass-card p-6 rounded-xl border border-zinc-800">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-800">
                <div className="flex items-center gap-3">
                  <h3 className="text-base font-bold uppercase tracking-wider text-white">
                    {stage.stage_name} Groups
                  </h3>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                    {stage.stage_groups.length} Groups
                  </span>
                </div>
                {stage.whatsapp_group_link && (
                  <a
                    href={stage.whatsapp_group_link}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold text-emerald-400 hover:text-emerald-300 underline"
                  >
                    Stage WhatsApp Group →
                  </a>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {stage.stage_groups.map((group: any) => {
                  const teams = group.stage_group_teams || [];

                  return (
                    <div
                      key={group.id}
                      className="rounded-lg bg-zinc-950/70 border border-zinc-800/80 p-3"
                    >
                      <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-zinc-800">
                        <span className="text-xs font-bold uppercase text-white tracking-wider">
                          {group.group_name}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-400">
                          {teams.length} Teams
                        </span>
                      </div>

                      <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                        {[...teams].sort((a: any, b: any) => {
                          if ((b.total_points || 0) !== (a.total_points || 0)) {
                            return (b.total_points || 0) - (a.total_points || 0);
                          }
                          if ((b.total_kills || 0) !== (a.total_kills || 0)) {
                            return (b.total_kills || 0) - (a.total_kills || 0);
                          }
                          return (a.seed || 0) - (b.seed || 0);
                        }).map((gt: any, idx: number) => {
                          const t = gt.tournament_teams;
                          const isQ = gt.is_qualified;
                          const hasBye = !!gt.is_bye;

                          return (
                            <div
                              key={gt.id}
                              className={`flex items-center justify-between text-xs px-2 py-1 rounded ${
                                isQ === true
                                  ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
                                  : isQ === false
                                  ? "opacity-50 line-through text-zinc-500"
                                  : "bg-zinc-900/50 text-zinc-300"
                              }`}
                            >
                              <div className="flex items-center gap-1.5 truncate max-w-[140px]">
                                <span className={`font-mono text-[10px] w-4 ${
                                  idx === 0 ? "text-yellow-400 font-bold" : idx === 1 ? "text-zinc-300" : idx === 2 ? "text-amber-600" : "text-zinc-500"
                                }`}>#{idx + 1}</span>
                                <span className="truncate font-medium">{t?.team_name || "Team"}</span>
                                {hasBye && (
                                  <span className="px-1 py-0.2 text-[8px] font-mono font-bold uppercase rounded bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                                    BYE
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {(gt.total_points || 0) > 0 && (
                                  <span className="text-[10px] font-mono text-zinc-400 font-bold">
                                    {gt.total_points}p
                                  </span>
                                )}
                                {isQ === true && (
                                  <span className="text-[9px] font-bold uppercase text-emerald-400 font-mono">
                                    Adv
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {tournamentSlug && (
                        <Link
                          href={`/tournaments/${tournamentSlug}/groups/${group.id}`}
                          className="mt-2.5 pt-2 border-t border-zinc-800/80 flex items-center justify-between text-[11px] font-mono text-zinc-400 hover:text-brand transition-colors group/link"
                        >
                          <span className="font-bold uppercase tracking-wider text-[10px]">
                            View Group Page
                          </span>
                          <ExternalLink className="h-3 w-3 group-hover/link:translate-x-0.5 transition-transform" />
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
