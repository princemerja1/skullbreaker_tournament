import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { ObsController } from "./obs-controller";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "OBS Live Stream Overlay | SkullBreaker Esports",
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
    .select("id, org_id, organizations (id, slug, features)")
    .eq("slug", slug)
    .single();

  if (!tournament) {
    notFound();
  }

  // If tournament belongs to an organization, verify obs_overlays feature permission
  if (tournament.org_id && tournament.organizations) {
    const org = tournament.organizations as any;
    if (!org.features?.obs_overlays) {
      notFound();
    }
  }

  return (
    <div className="w-full h-full relative">
      <ObsController slug={slug} />
    </div>
  );
}
