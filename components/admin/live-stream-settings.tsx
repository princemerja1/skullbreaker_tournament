"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { updateLiveStreamLink } from "@/app/admin/live-stream-action";
import { Play } from "lucide-react";
import { useRouter } from "next/navigation";

export function LiveStreamSettings({ initialLink }: { initialLink: string }) {
  const [link, setLink] = useState(initialLink);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function handleSave() {
    setSaving(true);
    setMessage("");
    
    try {
      await updateLiveStreamLink(link);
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
      <p className="text-zinc-400 text-sm mb-4">
        Enter a YouTube Live Stream URL or video ID to display it on the homepage. Leave blank to hide the live stream section.
      </p>
      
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
