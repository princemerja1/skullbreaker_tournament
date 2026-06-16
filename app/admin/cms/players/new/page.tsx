import { createOrgPlayer } from "@/app/actions/v2-admin";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PlayerForm } from "@/components/admin/player-form";

export const dynamic = "force-dynamic";

export default async function NewPlayerPage() {
  const supabase = await createClient();
  const { data: teams } = await supabase.from("org_teams").select("id, name, game");

  return (
    <div className="p-6 md:p-10 max-w-2xl mx-auto">
      <div className="mb-8">
        <Link href="/admin/cms" className="inline-flex items-center text-sm text-zinc-500 hover:text-brand transition-colors mb-4 font-bold uppercase tracking-widest">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to CMS
        </Link>
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Add Roster Member</h1>
        <p className="text-zinc-400 font-sans mt-2">Add a new player or content creator to the organization.</p>
      </div>

      <PlayerForm teams={teams || []} action={createOrgPlayer} />
    </div>
  );
}
