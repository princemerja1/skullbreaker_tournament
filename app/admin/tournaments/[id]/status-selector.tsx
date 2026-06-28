"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { updateTournamentStatus, completeTournamentWithNews } from "@/app/actions/v2-admin";
import { TournamentBannerField } from "@/components/admin/tournament-banner-field";
import { Trophy, RefreshCw, X, Loader2, Save } from "lucide-react";

export function TournamentStatusSelector({ 
  tournamentId, 
  currentStatus,
  tournamentName,
  game
}: { 
  tournamentId: string; 
  currentStatus: string;
  tournamentName: string;
  game: string;
}) {
  const [status, setStatus] = useState(currentStatus);
  const [showModal, setShowModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  // News states
  const [newsTitle, setNewsTitle] = useState("");
  const [newsContent, setNewsContent] = useState("");
  const [newsImageUrl, setNewsImageUrl] = useState("");

  const triggerGenerate = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/generate-news-preview?tournamentId=${tournamentId}&t=${Date.now()}`);
      const data = await res.json();
      if (data.error) {
        alert(data.error);
        setShowModal(false);
      } else {
        setNewsTitle(data.title || "");
        setNewsContent(data.content || "");
        setNewsImageUrl(data.imageUrl || "");
      }
    } catch (e) {
      console.error(e);
      alert("Failed to pre-generate news article.");
      setShowModal(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitStatus = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "completed") {
      setShowModal(true);
      await triggerGenerate();
    } else {
      const formData = new FormData(e.currentTarget);
      try {
        await updateTournamentStatus(formData);
        setToastMsg("✅ Tournament status updated successfully!");
        setTimeout(() => setToastMsg(""), 3000);
      } catch (err) {
        console.error("Failed to update status:", err);
        alert("Failed to update status.");
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const formData = new FormData(e.currentTarget);
    try {
      await completeTournamentWithNews(formData);
      setToastMsg("✅ Tournament completed and news published successfully!");
      setShowModal(false);
      setTimeout(() => setToastMsg(""), 4000);
    } catch (err) {
      console.error("Failed to complete tournament:", err);
      alert("Failed to complete tournament and post news.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmitStatus} className="flex items-center gap-2">
        <input type="hidden" name="id" value={tournamentId} />
        <select 
          name="status" 
          value={status} 
          onChange={(e) => setStatus(e.target.value)}
          className="bg-zinc-950 border border-zinc-800 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-brand"
        >
          <option value="upcoming">Upcoming</option>
          <option value="registration">Registration Open</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
        </select>
        <Button type="submit" size="sm" className="bg-zinc-800 hover:bg-zinc-700 text-white font-bold uppercase tracking-wider text-xs">
          Update Status
        </Button>
      </form>

      {/* Pop-up News Confirmation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 overflow-y-auto animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl max-w-2xl w-full p-6 shadow-2xl space-y-6 my-8">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
              <h3 className="text-xl font-bold uppercase text-white tracking-widest flex items-center gap-2">
                <Trophy className="h-5 w-5 text-brand" /> Complete Tournament & Post News
              </h3>
              <button 
                type="button" 
                onClick={() => setShowModal(false)}
                className="text-zinc-500 hover:text-white transition-colors"
                disabled={isLoading || isSubmitting}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <Loader2 className="h-10 w-10 text-brand animate-spin" />
                <p className="text-sm text-zinc-400 font-sans animate-pulse">
                  Calculating winners and pre-generating news article with Groq AI...
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <input type="hidden" name="id" value={tournamentId} />
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">News Title</label>
                    <Input 
                      name="title" 
                      value={newsTitle} 
                      onChange={(e) => setNewsTitle(e.target.value)} 
                      placeholder="Catchy headline..." 
                      required 
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">News Body</label>
                    <Textarea 
                      name="content" 
                      value={newsContent} 
                      onChange={(e) => setNewsContent(e.target.value)} 
                      placeholder="Esports news body..." 
                      rows={8} 
                      required 
                    />
                  </div>

                  {/* Dynamic image input selector with SteamGridDB search and cropping */}
                  <div className="border border-zinc-900 rounded-lg p-4 bg-zinc-950/50">
                    <TournamentBannerField 
                      name="imageUrl"
                      label="Banner Image"
                      initialValue={newsImageUrl}
                      initialGame={game}
                      onlyHeroes={true}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-900 flex flex-wrap items-center justify-between gap-4">
                  <Button
                    type="button"
                    disabled={isSubmitting}
                    onClick={triggerGenerate}
                    variant="outline"
                    className="border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white hover:bg-zinc-800 font-bold uppercase text-xs tracking-wider gap-2"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Re-generate with AI
                  </Button>

                  <div className="flex items-center gap-3">
                    <Button 
                      type="button" 
                      disabled={isSubmitting}
                      onClick={() => setShowModal(false)}
                      className="bg-zinc-900 hover:bg-zinc-800 text-zinc-400 font-bold uppercase text-xs tracking-wider"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={isSubmitting}
                      className="bg-brand hover:bg-brand-hover text-white font-bold uppercase text-xs tracking-wider gap-2"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Publishing...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" /> Publish & Complete
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 bg-zinc-950 border border-zinc-800 text-white px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 animate-fade-in z-[100]">
          <span className="font-bold text-sm tracking-wide text-white">{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
