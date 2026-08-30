import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { ObsController } from "@/app/overlay/[slug]/obs-controller";

import type { Metadata } from "next";

interface Props {
  params: Promise<{ orgSlug: string; slug: string }>;
}

export const metadata: Metadata = {
  title: "OBS Live Stream Overlay | Organization Portal",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function OrgOverlayPage({ params }: Props) {
  const { orgSlug, slug } = await params;
  const supabase = createServiceClient();

  // 1. Fetch tournament and organization feature permissions
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, org_id, organizations (id, slug, features)")
    .eq("slug", slug)
    .single();

  if (!tournament || !tournament.organizations) {
    notFound();
  }

  const org = tournament.organizations as any;
  if (org.slug !== orgSlug || !org.features?.obs_overlays) {
    notFound();
  }

  return (
    <Suspense fallback={null}>
      <ObsController slug={slug} />
    </Suspense>
  );
}
