"use client";

import { useState } from "react";
import { createTournament } from "@/app/actions/v2-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import { TournamentBannerField } from "@/components/admin/tournament-banner-field";
import { TemplateSelector } from "@/components/admin/template-selector";
import {
  DEFAULT_SPOURAL_TOURNAMENT_NAME,
  DEFAULT_SPOURAL_TOURNAMENT_SLUG,
} from "@/lib/tournament-scope";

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

  return (
    <div className="p-6 md:p-10 w-full">
      <div className="mb-8">
        <Link
          href="/admin/tournaments"
          className="inline-flex items-center text-sm text-zinc-500 hover:text-brand transition-colors mb-4 font-bold uppercase tracking-widest"
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to SPOURAL&apos;27
        </Link>
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">
          Launch SPOURAL&apos;27
        </h1>
        <p className="text-zinc-400 font-sans mt-2">
          Configure and publish the official CHARUSAT SPOURAL&apos;27 tournament.
        </p>
      </div>

      <form
        action={createTournament}
        className="glass-card p-6 md:p-8 border border-zinc-800 rounded-xl space-y-6"
      >
        <div className="space-y-4">
          <TemplateSelector
            selectedTemplateName={selectedTemplateName}
            onSelectTemplate={handleSelectTemplate}
          />

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
              Tournament Name
            </label>
            <Input
              name="name"
              defaultValue={DEFAULT_SPOURAL_TOURNAMENT_NAME}
              placeholder="SPOURAL'27"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
              URL Slug
            </label>
            <Input
              name="slug"
              defaultValue={DEFAULT_SPOURAL_TOURNAMENT_SLUG}
              placeholder="spoural-27"
              required
            />
            <p className="text-[10px] text-zinc-500 mt-1 font-mono">
              Will be: /tournaments/{DEFAULT_SPOURAL_TOURNAMENT_SLUG}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
                Game
              </label>
              <select
                name="game"
                required
                value={game}
                onChange={(e) => setGame(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand"
              >
                <option value="BGMI">BGMI</option>
                <option value="Valorant">Valorant</option>
                <option value="Free Fire">Free Fire</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
                Format
              </label>
              <select
                name="format"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                required
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand"
              >
                <option value="points">Points System (Battle Royale)</option>
                <option value="knockout">Knockout Bracket (5v5)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
                Duration Type
              </label>
              <select
                name="is_multiple_days"
                value={isMultipleDays}
                onChange={(e) => setIsMultipleDays(e.target.value)}
                required
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand"
              >
                <option value="false">Single Day Tournament</option>
                <option value="true">Multiple Days Tournament</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
                Registration Type
              </label>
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
                <span className="block text-sm font-bold uppercase text-white tracking-widest">
                  Multi-Stage Qualifier
                </span>
                <span className="block text-xs text-zinc-400 font-sans mt-0.5">
                  Enable qualifier rounds, group stages, semi-finals, and finals.
                </span>
              </div>
            </label>
            {isMultiStage && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
                  Default Group Size
                </label>
                <Input
                  type="number"
                  name="group_size"
                  placeholder="16"
                  value={groupSize}
                  onChange={(e) => setGroupSize(parseInt(e.target.value) || 16)}
                  min="2"
                  max="100"
                />
                <p className="text-[10px] text-zinc-500 mt-1 font-mono">
                  Max teams per group (16 for BGMI, 12 for Free Fire)
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
                Entry Fee (₹)
              </label>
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
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
                Prize Pool
              </label>
              <Input type="text" name="prize_pool" placeholder="e.g. Trophy & Certificates" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
                Organising Cost (₹)
              </label>
              <Input type="number" name="cost_of_organising" placeholder="0" defaultValue="0" />
            </div>
            {registrationType === "finite" && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
                  Max Teams
                </label>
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
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
              Start Date
            </label>
            <Input type="datetime-local" name="start_date" />
          </div>

          <TournamentBannerField initialGame={game} key={game} />

          <label className="flex items-center gap-3 p-4 bg-zinc-900 border border-zinc-800 rounded-lg cursor-pointer hover:border-brand/30 transition-colors my-4">
            <input
              type="checkbox"
              name="auto_verify"
              defaultChecked
              className="w-5 h-5 accent-brand rounded border-zinc-700 bg-zinc-950"
            />
            <div>
              <span className="block text-sm font-bold uppercase text-white tracking-widest">
                Enable AI Auto-Verification
              </span>
              <span className="block text-xs text-zinc-400 font-sans mt-0.5">
                Use OCR payment verification automatically when entry fee is enabled.
              </span>
            </div>
          </label>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
              WhatsApp Group Link
            </label>
            <Input name="whatsapp_group_link" placeholder="https://chat.whatsapp.com/..." />
            <p className="text-[10px] text-zinc-500 mt-1 font-mono">
              Players will be prompted to join this group after registering.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-zinc-900 flex justify-end">
          <Button
            type="submit"
            className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider"
          >
            <Save className="h-4 w-4 mr-2" /> Launch SPOURAL&apos;27
          </Button>
        </div>
      </form>
    </div>
  );
}
