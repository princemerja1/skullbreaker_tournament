"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { updateLiveStreamLink } from "@/app/admin/live-stream-action";
import { Play } from "lucide-react";
import { useRouter } from "next/navigation";

export function LiveStreamSettings({ initialLink, initialActive = false }: { initialLink: string, initialActive?: boolean }) {
  const [link, setLink] = useState(initialLink);
  const [isActive, setIsActive] = useState(initialActive);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function handleSave() {
    setSaving(true);
    setMessage("");
    
    try {
      await updateLiveStreamLink(link, isActive);
      setMessage("Live stream link updated successfully!");
    } catch (err: any) {
      setMessage("Error updating link: " + err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="glass-card p-6 border border-zinc-800">
      <div className="flex items-center gap-3 mb-4">
        <Play className="h-5 w-5 text-brand" />
        <h2 className="text-xl font-bold uppercase tracking-widest text-white">Homepage Live Stream</h2>
      </div>
      <p className="text-zinc-400 text-sm mb-6">
        Enter a YouTube Live Stream URL or video ID to display it on the homepage.
      </p>

      <div className="flex items-center justify-between p-4 bg-zinc-900 rounded-lg border border-zinc-800 mb-6">
        <div>
          <h4 className="text-sm font-bold text-white uppercase tracking-widest">Live Stream Status</h4>
          <p className="text-xs text-zinc-400 mt-1">Toggle whether the live stream is currently active on the homepage</p>
        </div>
        <button 
          onClick={() => setIsActive(!isActive)}
          className={`w-12 h-6 rounded-full relative transition-colors duration-300 ${isActive ? 'bg-brand' : 'bg-zinc-700'}`}
        >
          <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform duration-300 ${isActive ? 'translate-x-6' : 'translate-x-0.5'}`}></div>
        </button>
      </div>
      
      <div className="flex flex-col sm:flex-row gap-4">
        <input 
          type="text" 
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="e.g. https://www.youtube.com/watch?v=..." 
          className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-brand"
        />
        <Button 
          onClick={handleSave} 
          disabled={saving}
          className="bg-brand hover:bg-brand-hover text-white uppercase tracking-wider font-bold"
        >
          {saving ? "Saving..." : "Save Link"}
        </Button>
      </div>
      {message && (
        <p className={`mt-3 text-sm ${message.includes('Error') ? 'text-red-500' : 'text-green-500'}`}>
          {message}
        </p>
      )}
    </div>
  );
}
