"use client";

import { useState } from "react";
import { BUILTIN_TEMPLATES } from "@/lib/tournament-templates";
import type { TournamentTemplate, TemplateConfig } from "@/types";
import { Sparkles, Check, ChevronDown, Layers, ShieldCheck, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TemplateSelectorProps {
  templates?: TournamentTemplate[];
  onSelectTemplate: (template: TournamentTemplate | (typeof BUILTIN_TEMPLATES)[0]) => void;
  selectedTemplateName?: string;
}

export function TemplateSelector({
  templates = [],
  onSelectTemplate,
  selectedTemplateName,
}: TemplateSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Combine built-in templates with custom DB templates
  const allTemplates = [
    ...BUILTIN_TEMPLATES,
    ...templates.filter((t) => !t.is_builtin),
  ];

  return (
    <div className="relative font-sans">
      <div className="flex items-center justify-between mb-2">
        <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-zinc-400">
          <Sparkles className="h-3.5 w-3.5 text-brand" /> Start From Template (Optional)
        </label>
        <span className="text-[11px] text-zinc-500">Auto-fill settings & stage pipeline</span>
      </div>

      {/* Selector Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 bg-zinc-950 border border-zinc-800 hover:border-zinc-700 rounded-xl text-left transition-all"
      >
        <div className="flex items-center gap-3">
          <span className="text-xl">
            {allTemplates.find((t) => t.name === selectedTemplateName)?.icon || "📋"}
          </span>
          <div>
            <p className="text-sm font-bold text-white">
              {selectedTemplateName || "Choose a blueprint or preset..."}
            </p>
            <p className="text-xs text-zinc-400">
              {allTemplates.find((t) => t.name === selectedTemplateName)?.description ||
                "Select a pre-built setup for quick match, open qualifier, or league format"}
            </p>
          </div>
        </div>
        <ChevronDown className={`h-4 w-4 text-zinc-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {/* Dropdown Options */}
      {isOpen && (
        <div className="absolute z-30 mt-2 w-full bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 rounded-xl shadow-2xl p-2 space-y-1 max-h-[420px] overflow-y-auto">
          {allTemplates.map((template, idx) => {
            const isSelected = selectedTemplateName === template.name;
            const config = template.config;

            return (
              <div
                key={template.name + idx}
                onClick={() => {
                  onSelectTemplate(template);
                  setIsOpen(false);
                }}
                className={`p-3 rounded-lg cursor-pointer transition-all border ${
                  isSelected
                    ? "bg-brand/10 border-brand/40 text-white"
                    : "border-transparent hover:bg-zinc-900/80 hover:border-zinc-800 text-zinc-300"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <span className="text-2xl mt-0.5">{template.icon || "📋"}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-white">{template.name}</p>
                        {template.is_builtin && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-zinc-800 text-zinc-400">
                            Preset
                          </span>
                        )}
                        {config.is_multi_stage && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-brand/20 text-brand border border-brand/30">
                            Multi-Stage
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5">{template.description}</p>
                      
                      {/* Configuration Badges */}
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-900 text-zinc-300 border border-zinc-800">
                          {config.registration_type === "unlimited" ? "Slots: ∞ Unlimited" : `Max: ${config.max_teams} Teams`}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-900 text-zinc-300 border border-zinc-800">
                          Group Size: {config.group_size}
                        </span>
                        {config.stages && config.stages.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-brand/10 text-brand border border-brand/20">
                            <Layers className="h-3 w-3" /> {config.stages.length} Stages ({config.stages.map((s) => s.stage_name).join(" → ")})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {isSelected && <Check className="h-5 w-5 text-brand shrink-0 mt-1" />}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
