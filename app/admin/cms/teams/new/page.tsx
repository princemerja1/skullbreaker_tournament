import { createOrgTeam } from "@/app/actions/v2-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function NewTeamPage() {
  return (
    <div className="p-6 md:p-10 max-w-2xl mx-auto">
      <div className="mb-8">
        <Link href="/admin/cms" className="inline-flex items-center text-sm text-zinc-500 hover:text-brand transition-colors mb-4 font-bold uppercase tracking-widest">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to CMS
        </Link>
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Add New Roster / Team</h1>
        <p className="text-zinc-400 font-sans mt-2">Create a new organizational team (e.g., SkullBreaker BGMI).</p>
      </div>

      <form action={createOrgTeam} className="glass-card p-6 md:p-8 border border-zinc-800 rounded-xl space-y-6">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Team Name</label>
              <Input name="name" placeholder="e.g. SkullBreaker BGMI" required />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Game / Division</label>
              <Input name="game" placeholder="e.g. BGMI, Valorant, Content" required />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Description</label>
            <Textarea name="description" placeholder="Short description of this team/roster..." rows={3} />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Cover Image (Upload or URL)</label>
            <div className="flex flex-col gap-3">
              <Input type="file" name="cover_image_file" accept="image/png, image/jpeg, image/webp" className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-brand file:text-white hover:file:bg-brand-hover bg-zinc-950 text-zinc-400 p-0 h-auto" />
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-600 font-bold uppercase">OR</span>
                <Input name="cover_image_url" placeholder="https://example.com/cover.jpg" className="flex-1" />
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-zinc-900 flex justify-end">
          <Button type="submit" className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider">
            <Save className="h-4 w-4 mr-2" /> Create Team
          </Button>
        </div>
      </form>
    </div>
  );
}
