import { redirect } from "next/navigation";
import { getOrgBranding } from "@/lib/org-context";
import { createServiceClient } from "@/lib/supabase/server";
import { OrgPolicyView } from "@/components/org/org-policy-view";

import type { Metadata } from "next";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { orgSlug } = await params;
  const branding = await getOrgBranding(orgSlug);
  return {
    title: `Refund Policy | ${branding.orgName || "Organization"}`,
    description: `Refund and cancellation terms for tournament entry fees for ${branding.orgName || "this organization"}.`,
  };
}

export default async function OrgRefundPage({ params }: Props) {
  const { orgSlug } = await params;
  const branding = await getOrgBranding(orgSlug);

  if (!branding.orgId) {
    redirect("/refund");
  }

  const supabase = createServiceClient();
  const { data: policy } = await supabase
    .from("org_policies")
    .select("use_custom, title, content, updated_at")
    .eq("org_id", branding.orgId)
    .eq("policy_type", "refund")
    .single();

  if (!policy || !policy.use_custom) {
    redirect("/refund");
  }

  return (
    <OrgPolicyView
      orgSlug={orgSlug}
      orgName={branding.orgName}
      title={policy.title || "Refund & Cancellation Policy"}
      content={policy.content}
      updatedAt={policy.updated_at}
    />
  );
}
