"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Save } from "lucide-react";

export function PlayerForm({ teams, action, initialData }: { teams: any[], action: any, initialData?: any }) {
  const [teamId, setTeamId] = useState(initialData?.team_id || "");
  const [role, setRole] = useState(initialData?.role || "");

  const selectedTeam = teams.find(t => t.id === teamId);
  const game = selectedTeam?.game?.toLowerCase() || "";

  let roleOptions = ["Esports Player", "Captain", "Coach / Analyst"];
  if (!teamId) {
    roleOptions = ["Content Creator", "Streamer", "Influencer"];
  } else if (game === "bgmi") {
    roleOptions = ["Assaulter", "Support", "Sniper", "IGL", "Filter", "Coach"];
  } else if (game === "valorant") {
    roleOptions = ["Duelist", "Initiator", "Controller", "Sentinel", "IGL", "Coach", "Sub"];
  }

  // Ensure the current role is in the options or added if it's custom
  if (role && !roleOptions.includes(role)) {
    roleOptions.push(role);
  }

  return (
    <form action={action} className="glass-card p-6 md:p-8 border border-zinc-800 rounded-xl space-y-6">
      <div className="space-y-4">
        {initialData?.id && <input type="hidden" name="id" value={initialData.id} />}
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">{!teamId ? "Creator / Brand Name" : "In-Game Name (IGN)"}</label>
            <Input name="ign" defaultValue={initialData?.ign || ""} placeholder={!teamId ? "e.g. CHARUSAT SPOURAL Gaming" : "e.g. Sc0ut"} required />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Real Name</label>
            <Input name="real_name" defaultValue={initialData?.real_name || ""} placeholder="e.g. John Doe" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Assign to Team / Roster</label>
          <select 
            name="team_id" 
            value={teamId}
            onChange={(e) => {
              setTeamId(e.target.value);
              setRole(""); // Reset role when team changes
            }}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand"
          >
            <option value="">-- No Team (Creator Only) --</option>
            {teams?.map(t => (
              <option key={t.id} value={t.id}>{t.name} ({t.game})</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Role</label>
          <Input 
            name="role" 
            list="role-options"
            required 
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="e.g. Duelist / IGL"
          />
          <datalist id="role-options">
            {roleOptions.map(r => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Profile Photo (Upload or URL)</label>
          <div className="flex flex-col gap-3">
            <Input type="file" name="photo_file" accept="image/png, image/jpeg, image/webp" className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-brand file:text-white hover:file:bg-brand-hover bg-zinc-950 text-zinc-400 p-0 h-auto" />
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-600 font-bold uppercase">OR</span>
              <Input name="photo_url" defaultValue={initialData?.photo_url || ""} placeholder="https://example.com/avatar.jpg" className="flex-1" />
            </div>
            {initialData?.photo_url && (
              <div className="mt-1 text-xs text-zinc-500 flex items-center gap-2">
                <span>Current:</span>
                <a href={initialData.photo_url} target="_blank" rel="noreferrer" className="text-brand hover:underline truncate max-w-[200px]">{initialData.photo_url}</a>
              </div>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-zinc-900">
          <h3 className="text-sm font-bold uppercase text-white mb-4">Social Links (Optional)</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">YouTube URL</label>
              <Input name="social_youtube" defaultValue={initialData?.social_links?.youtube || ""} placeholder="https://youtube.com/..." />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Twitch URL</label>
              <Input name="social_twitch" defaultValue={initialData?.social_links?.twitch || ""} placeholder="https://twitch.tv/..." />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Instagram URL</label>
              <Input name="social_instagram" defaultValue={initialData?.social_links?.instagram || ""} placeholder="https://instagram.com/..." />
            </div>
          </div>
        </div>
      </div>

      <div className="pt-6 border-t border-zinc-900 flex justify-end">
        <Button type="submit" className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider">
          <Save className="h-4 w-4 mr-2" /> {initialData ? "Save Changes" : "Add Member"}
        </Button>
      </div>
    </form>
  );
}
