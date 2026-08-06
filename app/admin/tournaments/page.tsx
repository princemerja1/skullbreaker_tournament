import { createServiceClient } from "@/lib/supabase/server";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { TournamentManagementTable } from "./tournament-management-table";

export const dynamic = "force-dynamic";

export default async function AdminTournamentsPage() {
  const supabase = createServiceClient();

  const { data: tournaments } = await supabase
    .from("tournaments")
    .select(`
      id, name, game, slug, status, format, entry_fee, created_at, org_id,
      organizations ( id, name, slug )
    `)
    .order("created_at", { ascending: false });

  return (
    <div className="p-6 md:p-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Tournament Management</h1>
          <p className="text-zinc-400 font-sans mt-2 text-sm">Create, edit, search, and manage all platform tournaments (Core & External Organizations).</p>
        </div>
        <Link href="/admin/tournaments/new">
          <Button className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider">
            <Plus className="h-4 w-4 mr-2" /> New Tournament
          </Button>
        </Link>
      </div>

      <TournamentManagementTable tournaments={tournaments || []} />
    </div>
  );
}
