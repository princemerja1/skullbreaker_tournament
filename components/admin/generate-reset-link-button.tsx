"use client";

import { useState } from "react";
import { generateOrgAdminResetLink } from "@/app/actions/deals";
import { Button } from "@/components/ui/button";
import { KeyRound, Copy, Check } from "lucide-react";

interface Props {
  orgId: string;
  email: string;
}

export function GenerateResetLinkButton({ orgId, email }: Props) {
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [resetUrl, setResetUrl] = useState<string | null>(null);

  async function handleGenerateLink() {
    setLoading(true);
    try {
      const link = await generateOrgAdminResetLink(orgId, email);
      setResetUrl(link);
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 4000);
    } catch (err: any) {
      alert(err.message || "Failed to generate password reset link.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={handleGenerateLink}
        disabled={loading}
        className="h-8 text-xs border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white font-mono gap-1.5"
        title="Generate password reset link to send to Org Admin"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-emerald-400 font-bold">Link Copied!</span>
          </>
        ) : (
          <>
            <KeyRound className="h-3.5 w-3.5 text-brand" />
            {loading ? "Generating..." : "Reset Link"}
          </>
        )}
      </Button>
    </div>
  );
}
