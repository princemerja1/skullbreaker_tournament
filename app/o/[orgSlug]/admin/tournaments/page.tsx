import Link from "next/link";
import { getOrgAdminContext } from "@/lib/org-guard";
import { createServiceClient } from "@/lib/supabase/server";
import { Trophy, Plus, ExternalLink, Calendar, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { hasOrgPermission } from "@/lib/org-permissions";
import { OrgDeleteTournamentModal } from "@/components/org/org-delete-tournament-modal";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string }>;
}

export default async function OrgTournamentsPage({ params }: Props) {
  const { orgSlug } = await params;
  const adminCtx = await getOrgAdminContext(orgSlug);
  const org = adminCtx.org!;

  const supabase = createServiceClient();
  const { data: tournaments } = await supabase
    .from("tournaments")
    .select("*")
    .eq("org_id", org.id)
    .order("created_at", { ascending: false });

  const list = tournaments || [];
  const primaryColor = org.primary_color || "#ef4444";
  const canDelete = hasOrgPermission(adminCtx.role, "delete_tournament");

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold uppercase tracking-widest text-white flex items-center gap-3">
            <Trophy className="h-8 w-8 text-brand" /> Tournaments
          </h1>
          <p className="text-zinc-400 font-sans mt-1 text-sm">
            Manage tournaments for {org.name}.
          </p>
        </div>
        <Link href={`/o/${orgSlug}/admin/tournaments/new`}>
          <Button 
            className="text-white font-bold uppercase tracking-wider text-xs gap-2"
            style={{ backgroundColor: primaryColor }}
          >
            <Plus className="h-4 w-4" /> Create New Tournament
          </Button>
        </Link>
      </div>

      {list.length === 0 ? (
        <div className="glass-card p-12 text-center border border-zinc-800 rounded-xl">
          <Trophy className="h-12 w-12 text-zinc-600 mx-auto mb-3" />
          <h3 className="text-xl font-bold text-white uppercase tracking-wider mb-2">No Tournaments Yet</h3>
          <p className="text-zinc-500 font-sans text-sm mb-6 max-w-md mx-auto">
            You haven't created any tournaments for {org.name} yet. Create your first tournament to start accepting team registrations.
          </p>
          <Link href={`/o/${orgSlug}/admin/tournaments/new`}>
            <Button className="bg-brand text-white font-bold uppercase tracking-wider text-xs">
              Create First Tournament
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {list.map((t) => (
            <div key={t.id} className="glass-card border border-zinc-800 rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-video relative bg-zinc-900 border-b border-zinc-800">
                {t.banner_url ? (
                  <img src={t.banner_url} alt={t.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Trophy className="h-10 w-10 text-zinc-700" />
                  </div>
                )}
                <span className={`absolute top-3 left-3 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest rounded ${
                  t.status === 'registration' ? 'bg-brand text-white' : 'bg-zinc-900/90 text-zinc-300 border border-zinc-700'
                }`}>
                  {t.status}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-mono uppercase text-brand tracking-widest block mb-1">
                    {t.game} · {t.format}
                  </span>
                  <h3 className="text-lg font-bold uppercase text-white mb-3">{t.name}</h3>

                  <div className="grid grid-cols-2 gap-2 text-xs text-zinc-400 font-mono mb-4">
                    <div>Entry Fee: <span className="text-white font-bold">₹{t.entry_fee}</span></div>
                    <div>Prize Pool: <span className="text-white font-bold">{t.prize_pool || 'TBA'}</span></div>
                    <div>Max Teams: <span className="text-white font-bold">{t.max_teams}</span></div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-zinc-800">
                  <Link href={`/o/${orgSlug}/tournaments/${t.slug}`} target="_blank" className="flex-1">
                    <Button variant="outline" size="sm" className="w-full text-xs font-mono border-zinc-800 text-zinc-400 hover:text-white gap-1">
                      Public Page <ExternalLink className="h-3 w-3" />
                    </Button>
                  </Link>
                  <Link href={`/o/${orgSlug}/admin/tournaments/${t.id}`} className="flex-1">
                    <Button size="sm" className="w-full text-xs font-bold uppercase tracking-wider bg-zinc-900 border border-zinc-700 text-white hover:bg-zinc-800">
                      Manage →
                    </Button>
                  </Link>
                  {canDelete && (
                    <OrgDeleteTournamentModal
                      tournamentId={t.id}
                      tournamentName={t.name}
                      orgSlug={orgSlug}
                      triggerVariant="icon"
                    />
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
