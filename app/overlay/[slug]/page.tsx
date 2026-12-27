import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { branding } from "@/config/branding";
import { isSpouralTournament } from "@/lib/tournament-scope";
import { fetchOverlayData } from "../overlay-actions";
import { ObsController } from "./obs-controller";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: `OBS Live Stream Overlay | ${branding.appName}`,
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function OverlayPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = createServiceClient();

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, name, slug, point_system, org_id, organizations (id, slug, features)")
    .eq("slug", slug)
    .single();

  if (!tournament || !isSpouralTournament(tournament)) {
    notFound();
  }

  // If tournament belongs to an organization, verify obs_overlays feature permission
  if (tournament.org_id && tournament.organizations) {
    const org = tournament.organizations as any;
    if (!org.features?.obs_overlays) {
      notFound();
    }
  }

  const initialData = await fetchOverlayData(slug);

  return (
    <div className="w-full h-full relative">
      <Suspense fallback={null}>
        <ObsController slug={slug} initialData={initialData && !("error" in initialData) ? initialData : null} />
      </Suspense>
    </div>
  );
}
