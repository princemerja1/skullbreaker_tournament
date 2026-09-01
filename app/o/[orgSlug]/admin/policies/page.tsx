import { notFound } from "next/navigation";
import { getOrgAdminContext } from "@/lib/org-guard";
import { createServiceClient } from "@/lib/supabase/server";
import { FileText } from "lucide-react";
import { OrgPolicyEditor } from "./org-policy-editor";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string }>;
}

export default async function OrgPoliciesAdminPage({ params }: Props) {
  const { orgSlug } = await params;
  const adminCtx = await getOrgAdminContext(orgSlug);

  if (!adminCtx.allowed || !adminCtx.org) {
    notFound();
  }

  const supabase = createServiceClient();
  const { data: rawPolicies } = await supabase
    .from("org_policies")
    .select("policy_type, use_custom, title, content")
    .eq("org_id", adminCtx.org.id);

  const existingPolicies: Record<string, { policy_type: string; use_custom: boolean; title: string | null; content: string | null }> = {};
  if (rawPolicies) {
    for (const p of rawPolicies) {
      existingPolicies[p.policy_type] = p;
    }
  }

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto font-sans">
      <div className="mb-8">
        <h1 className="text-3xl font-bold uppercase tracking-widest text-white flex items-center gap-3">
          <FileText className="h-7 w-7 text-brand" /> Organization Policies & Rules
        </h1>
        <p className="text-zinc-400 font-sans mt-1 text-sm">
          Customize rulebooks, anti-cheat terms, privacy policy, and refund rules for <span className="font-bold text-white">{adminCtx.org.name}</span>.
        </p>
      </div>

      <OrgPolicyEditor
        orgSlug={orgSlug}
        orgName={adminCtx.org.name}
        existingPolicies={existingPolicies}
      />
    </div>
  );
}
