"use client";

import { useState, useRef } from "react";
import { createTournament } from "@/app/actions/v2-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Save, Trophy, Loader2, RefreshCw, X } from "lucide-react";
import Link from "next/link";
import { TournamentBannerField } from "@/components/admin/tournament-banner-field";
import { TemplateSelector } from "@/components/admin/template-selector";
import type { TournamentTemplate } from "@/types";

export default function NewTournamentPage() {
  const [game, setGame] = useState("BGMI");
  const [format, setFormat] = useState("points");
  const [registrationType, setRegistrationType] = useState("finite");
  const [isMultiStage, setIsMultiStage] = useState(false);
  const [groupSize, setGroupSize] = useState(16);
  const [maxTeams, setMaxTeams] = useState<number | string>(100);
  const [entryFee, setEntryFee] = useState<number | string>(0);
  const [isMultipleDays, setIsMultipleDays] = useState("false");
  const [selectedTemplateName, setSelectedTemplateName] = useState<string>("");
  const formRef = useRef<HTMLFormElement>(null);

  const handleSelectTemplate = (template: any) => {
    setSelectedTemplateName(template.name);
    const cfg = template.config;
    if (template.game) setGame(template.game);
    if (cfg.format) setFormat(cfg.format);
    if (cfg.registration_type) setRegistrationType(cfg.registration_type);
    setIsMultiStage(!!cfg.is_multi_stage);
    if (cfg.group_size) setGroupSize(cfg.group_size);
    if (cfg.max_teams !== undefined) setMaxTeams(cfg.max_teams ?? 100);
    if (cfg.entry_fee !== undefined) setEntryFee(cfg.entry_fee);
    if (cfg.is_multiple_days !== undefined) setIsMultipleDays(cfg.is_multiple_days ? "true" : "false");
  };

  // News states
  const [showModal, setShowModal] = useState(false);
  const [newsConfirmed, setNewsConfirmed] = useState(false);
  const [newsTitle, setNewsTitle] = useState("");
  const [newsContent, setNewsContent] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    if (newsConfirmed) {
      // Allow form to submit to Server Action naturally
      return;
    }

    e.preventDefault();
    
    // Read current form values
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const desc = formData.get("description") as string;

    setShowModal(true);
    setIsLoading(true);

    try {
      const res = await fetch(`/api/admin/generate-news-launch-preview?name=${encodeURIComponent(name)}&game=${encodeURIComponent(game)}&description=${encodeURIComponent(desc)}&t=${Date.now()}`);
      const data = await res.json();
      if (data.error) {
        alert(data.error);
        setShowModal(false);
      } else {
        setNewsTitle(data.title || "");
        setNewsContent(data.content || "");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to draft news announcement.");
      setShowModal(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePublishClick = () => {
    setIsSubmitting(true);
    setNewsConfirmed(true);
    setTimeout(() => {
      formRef.current?.requestSubmit();
    }, 50);
  };

  const triggerRegenerate = async () => {
    setIsLoading(true);
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);
    const name = formData.get("name") as string;
    const desc = formData.get("description") as string;

    try {
      const res = await fetch(`/api/admin/generate-news-launch-preview?name=${encodeURIComponent(name)}&game=${encodeURIComponent(game)}&description=${encodeURIComponent(desc)}&t=${Date.now()}`);
      const data = await res.json();
      setNewsTitle(data.title || "");
      setNewsContent(data.content || "");
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 md:p-10 w-full">
      <div className="mb-8">
        <Link href="/admin/tournaments" className="inline-flex items-center text-sm text-zinc-500 hover:text-brand transition-colors mb-4 font-bold uppercase tracking-widest">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Tournaments
        </Link>
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">New Tournament</h1>
        <p className="text-zinc-400 font-sans mt-2">Launch a new tournament on the platform.</p>
      </div>

      <form 
        ref={formRef}
        onSubmit={handleSubmit}
        action={createTournament} 
        className="glass-card p-6 md:p-8 border border-zinc-800 rounded-xl space-y-6"
      >
        <div className="space-y-4">
          <TemplateSelector
            selectedTemplateName={selectedTemplateName}
            onSelectTemplate={handleSelectTemplate}
          />

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Tournament Name</label>
            <Input name="name" placeholder="e.g. SkullBreaker Championship S3" required />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">URL Slug (Optional)</label>
            <Input name="slug" placeholder="e.g. sb-champ-s3 (leave blank to auto-generate)" />
            <p className="text-[10px] text-zinc-500 mt-1 font-mono">Will be: skullbreaker.in/tournaments/your-slug</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Game</label>
              <select name="game" required value={game} onChange={(e) => setGame(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand">
                <option value="BGMI">BGMI</option>
                <option value="Valorant">Valorant</option>
                <option value="Free Fire">Free Fire</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Format</label>
              <select name="format" value={format} onChange={(e) => setFormat(e.target.value)} required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand">
                <option value="points">Points System (Battle Royale)</option>
                <option value="knockout">Knockout Bracket (5v5)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Duration Type</label>
              <select name="is_multiple_days" value={isMultipleDays} onChange={(e) => setIsMultipleDays(e.target.value)} required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand">
                <option value="false">Single Day Tournament</option>
                <option value="true">Multiple Days Tournament</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Registration Type</label>
              <select
                name="registration_type"
                required
                value={registrationType}
                onChange={(e) => setRegistrationType(e.target.value)}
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
                checked={isMultiStage}
                onChange={(e) => setIsMultiStage(e.target.checked)}
                className="w-5 h-5 accent-brand rounded border-zinc-700 bg-zinc-950"
              />
              <input type="hidden" name="is_multi_stage" value={isMultiStage ? "true" : "false"} />
              <div>
                <span className="block text-sm font-bold uppercase text-white tracking-widest">Multi-Stage Qualifier</span>
                <span className="block text-xs text-zinc-400 font-sans mt-0.5">Enable qualifier rounds, group stages, semi-finals, and finals.</span>
              </div>
            </label>
            {isMultiStage && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Default Group Size</label>
                <Input
                  type="number"
                  name="group_size"
                  placeholder="16"
                  value={groupSize}
                  onChange={(e) => setGroupSize(parseInt(e.target.value) || 16)}
                  min="2"
                  max="100"
                />
                <p className="text-[10px] text-zinc-500 mt-1 font-mono">Max teams per group (16 for BGMI, 12 for Free Fire)</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Entry Fee (₹)</label>
              <Input
                type="number"
                name="entry_fee"
                placeholder="0 for Free"
                required
                value={entryFee}
                onChange={(e) => setEntryFee(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Prize Pool</label>
              <Input type="text" name="prize_pool" placeholder="e.g. ₹1,00,000" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Organising Cost (₹)</label>
              <Input type="number" name="cost_of_organising" placeholder="e.g. 5000" defaultValue="0" />
            </div>
            {registrationType === "finite" && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Max Teams</label>
                <Input
                  type="number"
                  name="max_teams"
                  placeholder="100"
                  value={maxTeams}
                  onChange={(e) => setMaxTeams(e.target.value)}
                  required
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Start Date</label>
            <Input type="datetime-local" name="start_date" />
          </div>
          
          <TournamentBannerField initialGame={game} key={game} />

          <label className="flex items-center gap-3 p-4 bg-zinc-900 border border-zinc-800 rounded-lg cursor-pointer hover:border-brand/30 transition-colors my-4">
            <input type="checkbox" name="auto_verify" defaultChecked className="w-5 h-5 accent-brand rounded border-zinc-700 bg-zinc-950" />
            <div>
              <span className="block text-sm font-bold uppercase text-white tracking-widest">Enable AI Auto-Verification</span>
              <span className="block text-xs text-zinc-400 font-sans mt-0.5">Use OCR and FamPay email confirmation to verify payments automatically.</span>
            </div>
          </label>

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

        {/* Launch Announcement Confirmation Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 overflow-y-auto animate-fade-in">
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl max-w-2xl w-full p-6 shadow-2xl space-y-6 my-8">
              <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
                <h3 className="text-xl font-bold uppercase text-white tracking-widest flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-brand" /> Launch Announcement News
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
                    AI is drafting the announcement news article...
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">News Title</label>
                      <Input 
                        name="news_title" 
                        value={newsTitle} 
                        onChange={(e) => setNewsTitle(e.target.value)} 
                        placeholder="Announcement headline..." 
                        required 
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">News Body</label>
                      <Textarea 
                        name="news_content" 
                        value={newsContent} 
                        onChange={(e) => setNewsContent(e.target.value)} 
                        placeholder="News announcement body..." 
                        rows={8} 
                        required 
                      />
                    </div>

                    <div className="border border-zinc-900 rounded-lg p-3 bg-zinc-900/20">
                      <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">News Thumbnail Banner</p>
                      <p className="text-xs text-zinc-400 font-sans italic">
                        Reusing the same tournament banner you just selected.
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-zinc-900 flex flex-wrap items-center justify-between gap-4">
                    <Button
                      type="button"
                      disabled={isSubmitting}
                      onClick={triggerRegenerate}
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
                        type="button" 
                        disabled={isSubmitting}
                        onClick={handlePublishClick}
                        className="bg-brand hover:bg-brand-hover text-white font-bold uppercase text-xs tracking-wider gap-2"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" /> Launching...
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4" /> Publish & Launch
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
