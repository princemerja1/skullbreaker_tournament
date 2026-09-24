"use client";

import { useState } from "react";
import { updateTournament } from "@/app/actions/v2-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Save } from "lucide-react";
import { TournamentBannerField } from "@/components/admin/tournament-banner-field";
import { DeleteTournamentModal } from "@/components/admin/delete-tournament-modal";

interface EditTournamentFormProps {
  tournament: any;
  liveStreamUrl: string;
  isLiveStreamActive: boolean;
}

export function EditTournamentForm({ 
  tournament, 
  liveStreamUrl, 
  isLiveStreamActive 
}: EditTournamentFormProps) {
  const [game, setGame] = useState(tournament.game || "BGMI");
  const [registrationType, setRegistrationType] = useState(tournament.registration_type || "finite");

  // Convert dates for datetime-local input (YYYY-MM-DDThh:mm)
  const formatDateTimeInput = (dateStr: string | null) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toISOString().slice(0, 16);
  };

  return (
    <form action={updateTournament} className="glass-card p-6 md:p-8 border border-zinc-800 rounded-xl space-y-6">
      <input type="hidden" name="id" value={tournament.id} />
      
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Tournament Name</label>
          <Input name="name" defaultValue={tournament.name} placeholder="e.g. SkullBreaker Championship S3" required />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Game</label>
            <select name="game" value={game} onChange={(e) => setGame(e.target.value)} required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand">
              <option value="BGMI">BGMI</option>
              <option value="Valorant">Valorant</option>
              <option value="Free Fire">Free Fire</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Format</label>
            <select name="format" defaultValue={tournament.format} required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand">
              <option value="points">Points System (Battle Royale)</option>
              <option value="knockout">Knockout Bracket (5v5)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Duration Type</label>
            <select name="is_multiple_days" defaultValue={tournament.is_multiple_days ? "true" : "false"} required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand">
              <option value="false">Single Day Tournament</option>
              <option value="true">Multiple Days Tournament</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Registration Type</label>
            <select
              name="registration_type"
              value={registrationType}
              onChange={(e) => setRegistrationType(e.target.value)}
              required
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand"
            >
              <option value="finite">Finite Slots (Fixed Max Teams)</option>
              <option value="unlimited">Unlimited Registration (Open)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex items-center gap-3 p-4 bg-zinc-900 border border-zinc-800 rounded-lg cursor-pointer hover:border-brand/30 transition-colors">
            <input
              type="checkbox"
              name="is_multi_stage"
              value="true"
              defaultChecked={tournament.is_multi_stage}
              className="w-5 h-5 accent-brand rounded border-zinc-700 bg-zinc-950"
            />
            <div>
              <span className="block text-sm font-bold uppercase text-white tracking-widest">Multi-Stage Qualifier</span>
              <span className="block text-xs text-zinc-400 font-sans mt-0.5">Enable qualifier rounds, group stages, semi-finals, and finals.</span>
            </div>
          </label>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Default Group Size</label>
            <Input type="number" name="group_size" defaultValue={tournament.group_size || 16} min="2" max="100" />
            <p className="text-[10px] text-zinc-500 mt-1 font-mono">Max teams per group (16 for BGMI, 12 for Free Fire)</p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">URL Slug</label>
          <Input name="slug" defaultValue={tournament.slug} placeholder="e.g. sb-champ-s3" required />
          <p className="text-[10px] text-zinc-500 mt-1 font-mono">This will be the URL: skullbreaker.com/tournaments/your-slug</p>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Description</label>
          <Textarea name="description" defaultValue={tournament.description || ""} placeholder="Tournament details, rules, and schedules..." rows={4} />
        </div>

        <div className={`grid grid-cols-1 ${registrationType === "finite" ? "md:grid-cols-4" : "md:grid-cols-3"} gap-4`}>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Entry Fee (₹)</label>
            <Input type="number" name="entry_fee" defaultValue={tournament.entry_fee} placeholder="0 for Free" required />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Prize Pool</label>
            <Input type="text" name="prize_pool" defaultValue={tournament.prize_pool || ""} placeholder="e.g. ₹1,00,000" />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Organising Cost (₹)</label>
            <Input type="number" name="cost_of_organising" defaultValue={tournament.cost_of_organising || 0} placeholder="e.g. 5000" />
          </div>
          {registrationType === "finite" && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Max Teams</label>
              <Input type="number" name="max_teams" defaultValue={tournament.max_teams || 100} placeholder="100" required />
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Start Date</label>
          <Input type="datetime-local" name="start_date" defaultValue={formatDateTimeInput(tournament.start_date)} />
        </div>
        
        <TournamentBannerField initialValue={tournament.banner_url || ""} initialGame={game} key={game} />

        <label className="flex items-center gap-3 p-4 bg-zinc-900 border border-zinc-800 rounded-lg cursor-pointer hover:border-brand/30 transition-colors my-4">
          <input type="checkbox" name="auto_verify" defaultChecked={tournament.auto_verify !== false} className="w-5 h-5 accent-brand rounded border-zinc-700 bg-zinc-950" />
          <div>
            <span className="block text-sm font-bold uppercase text-white tracking-widest">Enable AI Auto-Verification</span>
            <span className="block text-xs text-zinc-400 font-sans mt-0.5">Use OCR and FamPay email confirmation to verify payments automatically.</span>
          </div>
        </label>

        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">WhatsApp Group Link</label>
          <Input name="whatsapp_group_link" defaultValue={tournament.whatsapp_group_link || ""} placeholder="https://chat.whatsapp.com/..." />
          <p className="text-[10px] text-zinc-500 mt-1 font-mono">Players will be prompted to join this group after registering.</p>
        </div>

        <div className="pt-4 mt-4 border-t border-zinc-800">
          <h3 className="text-xl font-bold uppercase text-brand mb-4">Live Stream Settings</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Live Stream URL</label>
              <Input name="live_stream_url" defaultValue={liveStreamUrl} placeholder="https://youtube.com/watch?v=..." />
              <p className="text-[10px] text-zinc-500 mt-1 font-mono">YouTube URL to show on the tournament page.</p>
            </div>
            
            <label className="flex items-center gap-3 p-4 bg-zinc-900 border border-zinc-800 rounded-lg cursor-pointer hover:border-brand/30 transition-colors">
              <input type="checkbox" name="is_live_stream_active" defaultChecked={isLiveStreamActive} className="w-5 h-5 accent-brand rounded border-zinc-700 bg-zinc-950" />
              <div>
                <span className="block text-sm font-bold uppercase text-white tracking-widest">Show on Tournament Page</span>
                <span className="block text-xs text-zinc-400 font-sans mt-0.5">Check this to display the live stream section. If unchecked, it shows as 'Scheduled' or hides.</span>
              </div>
            </label>
          </div>
        </div>

        <div className="pt-4 mt-4 border-t border-zinc-800">
          <h3 className="text-xl font-bold uppercase text-brand mb-4">Point System Configuration</h3>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Custom Point Rules (JSON)</label>
          <Textarea 
            name="point_system" 
            defaultValue={tournament.point_system ? JSON.stringify(tournament.point_system, null, 2) : 
              (game === "BGMI" ? 
                '{\n  "placement": {\n    "1": 10,\n    "2": 6,\n    "3": 5,\n    "4": 4,\n    "5": 3,\n    "6": 2,\n    "7": 1,\n    "8": 1,\n    "9": 0,\n    "10": 0,\n    "11": 0,\n    "12": 0\n  },\n  "kill_points": 1,\n  "alive_players": {\n    "51408eed-8131-4377-99d7-a99b99f8f8ab": true,\n    "65a6d34f-d71d-4ee0-a6c3-ff174a6c91bb": true,\n    "7f940da1-8d53-48f8-9079-d059c6ca3799": true,\n    "e400409c-3126-4e46-b002-0b02086fe8e2": true,\n    "fa5784b6-228f-4806-8081-78283a6fb7fc": true\n  },\n  "overlay_round": "Round 1"\n}' : 
                '{\n  "kill_points": 1,\n  "placement": {\n    "1": 15, "2": 12, "3": 10, "4": 8, "5": 6, "6": 4,\n    "7": 2, "8": 1, "9": 1, "10": 1, "11": 1, "12": 1\n  }\n}'
              )
            } 
            className="font-mono text-xs text-zinc-300 bg-zinc-950" 
            rows={12} 
            required 
          />
          <p className="text-[10px] text-zinc-500 mt-1 font-mono">Format: "kill_points" for per-kill score, "placement" maps rank to points.</p>
        </div>
      </div>

      <div className="pt-6 border-t border-zinc-900 flex items-center justify-between">
        <DeleteTournamentModal
          tournamentId={tournament.id}
          tournamentName={tournament.name}
          triggerVariant="danger-btn"
        />
        <Button type="submit" className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider">
          <Save className="h-4 w-4 mr-2" /> Save Changes
        </Button>
      </div>
    </form>
  );
}
