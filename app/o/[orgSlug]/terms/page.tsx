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
    title: `Terms & Conditions | ${branding.orgName || "Organization"}`,
    description: `Terms and conditions for players and teams participating in tournaments hosted by ${branding.orgName || "this organization"}.`,
  };
}

export default async function OrgTermsPage({ params }: Props) {
  const { orgSlug } = await params;
  const branding = await getOrgBranding(orgSlug);

  if (!branding.orgId) {
    redirect("/terms");
  }

  const supabase = createServiceClient();
  const { data: policy } = await supabase
    .from("org_policies")
    .select("use_custom, title, content, updated_at")
    .eq("org_id", branding.orgId)
    .eq("policy_type", "terms")
    .single();

  if (!policy || !policy.use_custom) {
    redirect("/terms");
  }

  return (
    <OrgPolicyView
      orgSlug={orgSlug}
      orgName={branding.orgName}
      title={policy.title || "Terms & Conditions"}
      content={policy.content}
      updatedAt={policy.updated_at}
    />
  );
}
