import { getOrgBranding } from "@/lib/org-context";
import { notFound } from "next/navigation";
import { OrgLayoutWrapper } from "@/components/org/org-layout-wrapper";

interface Props {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}

export default async function OrgPublicLayout({ children, params }: Props) {
  const { orgSlug } = await params;
  const branding = await getOrgBranding(orgSlug);

  if (!branding.orgId || branding.dealStatus === "suspended" || branding.dealStatus === "expired") {
    notFound();
  }

  return (
    <OrgLayoutWrapper orgSlug={orgSlug} branding={branding}>
      {children}
    </OrgLayoutWrapper>
  );
}
