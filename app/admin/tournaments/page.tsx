import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/utils";
import { Plus, Edit2, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminTournamentsPage() {
  const supabase = await createClient();

  const { data: tournaments } = await supabase
    .from("tournaments")
    .select("id, name, game, slug, status, format, entry_fee")
    .order("created_at", { ascending: false });

  return (
    <div className="p-6 md:p-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Tournament Management</h1>
          <p className="text-zinc-400 font-sans mt-2 text-sm">Create, edit, and manage all platform tournaments.</p>
        </div>
        <Link href="/admin/tournaments/new">
          <Button className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider">
            <Plus className="h-4 w-4 mr-2" /> New Tournament
          </Button>
        </Link>
      </div>

      <div className="glass-card rounded-xl overflow-hidden border border-zinc-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/60 uppercase tracking-wider text-zinc-400 text-xs font-bold">
              <tr>
                <th className="px-6 py-4">Name / Game</th>
                <th className="px-6 py-4 text-center">Status</th>
                <th className="px-6 py-4 text-center">Format</th>
                <th className="px-6 py-4 text-center">Entry Fee</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="font-sans text-sm divide-y divide-zinc-900/50">
              {tournaments && tournaments.length > 0 ? (
                tournaments.map((tournament) => (
                  <tr key={tournament.id} className="hover:bg-zinc-900/40 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-bold text-white uppercase tracking-wider">{tournament.name}</div>
                      <div className="text-xs text-brand font-mono mt-1">{tournament.game} • /{tournament.slug}</div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex px-2 py-1 text-[10px] font-bold uppercase tracking-widest border ${
                        tournament.status === 'registration' ? 'bg-brand/10 text-brand border-brand/20' : 
                        tournament.status === 'ongoing' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' :
                        'bg-zinc-800 text-zinc-400 border-zinc-700'
                      }`}>
                        {tournament.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center text-zinc-300 font-mono uppercase text-xs">
                      {tournament.format}
                    </td>
                    <td className="px-6 py-4 text-center text-zinc-300">
                      {tournament.entry_fee > 0 ? formatCurrency(tournament.entry_fee) : 'FREE'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link href={`/admin/tournaments/${tournament.id}`}>
                          <Button variant="outline" size="sm" className="h-8 w-8 p-0 bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-500">
                            <Settings2 className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-zinc-500 font-sans">
                    No tournaments found. Create your first one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
