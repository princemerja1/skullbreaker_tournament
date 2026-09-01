import Link from "next/link";
import { ArrowLeft, Building2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NewDealForm } from "@/components/admin/deals/new-deal-form";

export default function NewOrgDealPage() {
  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto font-sans">
      <div className="mb-6">
        <Link
          href="/admin/deals"
          className="text-zinc-400 hover:text-white flex items-center gap-2 text-sm font-mono mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Deals
        </Link>
        <h1 className="text-3xl font-bold uppercase tracking-widest text-white flex items-center gap-3">
          <Building2 className="h-8 w-8 text-brand" /> Create Organization Deal
        </h1>
        <p className="text-zinc-400 font-sans mt-1 text-sm">
          Set up a new tenant partner organization deal with initial quotas, branding, and permissions.
        </p>
      </div>

      <Card className="glass-card border-zinc-800">
        <CardHeader>
          <CardTitle className="text-white text-base uppercase tracking-wider">Deal Details & Tier Setup</CardTitle>
          <CardDescription className="text-zinc-400 text-xs font-sans">
            Choose a preset template or configure custom limits for this organization.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NewDealForm />
        </CardContent>
      </Card>
    </div>
  );
}
