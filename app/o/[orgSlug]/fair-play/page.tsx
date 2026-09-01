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
    title: `Anti-Cheat & Fair Play Guidelines | ${branding.orgName || "Organization"}`,
    description: `Anti-cheat guidelines, device rules, and fair play enforcement policies for tournaments hosted by ${branding.orgName || "this organization"}.`,
  };
}

export default async function OrgFairPlayPage({ params }: Props) {
  const { orgSlug } = await params;
  const branding = await getOrgBranding(orgSlug);

  if (!branding.orgId) {
    redirect("/rules");
  }

  const supabase = createServiceClient();
  const { data: policy } = await supabase
    .from("org_policies")
    .select("use_custom, title, content, updated_at")
    .eq("org_id", branding.orgId)
    .eq("policy_type", "anti_cheat")
    .single();

  if (!policy || !policy.use_custom) {
    redirect("/rules");
  }

  return (
    <OrgPolicyView
      orgSlug={orgSlug}
      orgName={branding.orgName}
      title={policy.title || "Anti-Cheat & Fair Play Guidelines"}
      content={policy.content}
      updatedAt={policy.updated_at}
    />
  );
}
