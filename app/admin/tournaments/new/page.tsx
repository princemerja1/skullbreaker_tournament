import { createTournament } from "@/app/actions/v2-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function NewTournamentPage() {
  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto">
      <div className="mb-8">
        <Link href="/admin/tournaments" className="inline-flex items-center text-sm text-zinc-500 hover:text-brand transition-colors mb-4 font-bold uppercase tracking-widest">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Tournaments
        </Link>
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">New Tournament</h1>
        <p className="text-zinc-400 font-sans mt-2">Launch a new tournament on the platform.</p>
      </div>

      <form action={createTournament} className="glass-card p-6 md:p-8 border border-zinc-800 rounded-xl space-y-6">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Tournament Name</label>
            <Input name="name" placeholder="e.g. SkullBreaker Championship S3" required />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Game</label>
              <select name="game" required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand">
                <option value="BGMI">BGMI</option>
                <option value="Valorant">Valorant</option>
                <option value="Free Fire">Free Fire</option>
                <option value="CODM">Call of Duty: Mobile</option>
                <option value="Pokemon Unite">Pokemon Unite</option>
                <option value="CS2">Counter-Strike 2</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Format</label>
              <select name="format" required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand">
                <option value="points">Points System (Battle Royale)</option>
                <option value="knockout">Knockout Bracket (5v5)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">URL Slug</label>
            <Input name="slug" placeholder="e.g. sb-champ-s3" required />
            <p className="text-[10px] text-zinc-500 mt-1 font-mono">This will be the URL: skullbreaker.com/tournaments/your-slug</p>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Description</label>
            <Textarea name="description" placeholder="Tournament details, rules, and schedules..." rows={4} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Entry Fee (₹)</label>
              <Input type="number" name="entry_fee" placeholder="0 for Free" required defaultValue="0" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Prize Pool</label>
              <Input type="text" name="prize_pool" placeholder="e.g. ₹1,00,000" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Max Teams</label>
              <Input type="number" name="max_teams" placeholder="100" defaultValue="100" required />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Start Date</label>
            <Input type="datetime-local" name="start_date" />
          </div>
          
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Banner Image URL</label>
            <Input name="banner_url" placeholder="https://example.com/banner.jpg" />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">WhatsApp Group Link</label>
            <Input name="whatsapp_group_link" placeholder="https://chat.whatsapp.com/..." />
            <p className="text-[10px] text-zinc-500 mt-1 font-mono">Players will be prompted to join this group after registering.</p>
          </div>
        </div>

        <div className="pt-6 border-t border-zinc-900 flex justify-end">
          <Button type="submit" className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider">
            <Save className="h-4 w-4 mr-2" /> Create Tournament
          </Button>
        </div>
      </form>
    </div>
  );
}
