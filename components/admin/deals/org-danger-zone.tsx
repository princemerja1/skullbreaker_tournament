"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { archiveOrDeleteOrg } from "@/app/actions/deals";
import { AlertTriangle, Archive, RefreshCw, Trash2, Loader2 } from "lucide-react";

interface OrgDangerZoneProps {
  orgId: string;
  orgName: string;
  isArchived: boolean;
  tournamentsCount: number;
}

export function OrgDangerZone({ orgId, orgName, isArchived, tournamentsCount }: OrgDangerZoneProps) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleAction = (action: "archive" | "unarchive" | "delete") => {
    let confirmMsg = "";
    if (action === "archive") {
      confirmMsg = `Are you sure you want to archive "${orgName}"? Their portal will be suspended and users will not be able to log in.`;
    } else if (action === "unarchive") {
      confirmMsg = `Restore "${orgName}" to active status?`;
    } else if (action === "delete") {
      confirmMsg = `DANGER: Are you sure you want to PERMANENTLY delete "${orgName}"?\n\nThis will completely purge this organization, wallets, and configs from the database. This action cannot be undone!`;
    }

    if (!window.confirm(confirmMsg)) return;

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("org_id", orgId);
        formData.append("action", action);
        await archiveOrDeleteOrg(formData);
        if (action === "delete") {
          router.push("/admin/deals");
        }
      } catch (err: any) {
        alert("Action failed: " + (err?.message || "Error"));
      }
    });
  };

  return (
    <Card className="glass-card border-red-900/40 bg-red-950/10">
      <CardHeader>
        <CardTitle className="text-red-400 text-lg uppercase tracking-wider flex items-center gap-2">
          <AlertTriangle className="h-5 w-5" /> Danger Zone & Organization Lifecycle
        </CardTitle>
        <CardDescription className="text-zinc-400 text-xs font-sans">
          Archive or permanently remove this tenant organization from the CHARUSAT SPOURAL platform.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 font-sans">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-zinc-950/80 border border-zinc-800">
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              {isArchived ? "Restore Organization" : "Archive Organization"}
            </h4>
            <p className="text-xs text-zinc-400 mt-0.5">
              {isArchived
                ? "Re-enable access and restore deal to active status."
                : "Suspends portal, disallows logins, and hides tournaments while preserving all historical data."}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => handleAction(isArchived ? "unarchive" : "archive")}
            className="border-zinc-700 text-zinc-200 hover:text-white hover:bg-zinc-800 font-bold uppercase tracking-wider text-xs gap-2 shrink-0"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : isArchived ? (
              <RefreshCw className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Archive className="h-3.5 w-3.5 text-yellow-400" />
            )}
            {isArchived ? "Unarchive Deal" : "Archive Deal"}
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-zinc-950/80 border border-red-900/30">
          <div>
            <h4 className="text-xs font-bold text-red-400 uppercase tracking-wider">
              Permanently Delete Organization
            </h4>
            <p className="text-xs text-zinc-400 mt-0.5">
              Permanently delete this organization, wallets, and custom policies from the database. This cannot be undone.
            </p>
          </div>
          <Button
            type="button"
            disabled={isPending}
            onClick={() => handleAction("delete")}
            className="bg-red-950/80 hover:bg-red-900 text-red-400 border border-red-800 font-bold uppercase tracking-wider text-xs gap-2 shrink-0"
          >
            {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            Delete Org
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
