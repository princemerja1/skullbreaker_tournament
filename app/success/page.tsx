import Link from "next/link";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createServiceClient } from "@/lib/supabase/server";
import { LiveVerification } from "@/components/register/live-verification";
import { extractWhatsAppLink } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Registration Confirmed | CHARUSAT SPOURAL Esports",
  description: "Tournament registration received. View your team registration ID, room slot details, and official WhatsApp group.",
  robots: {
    index: false,
    follow: false,
  },
};

interface SuccessPageProps {
  searchParams: Promise<{
    registration_id?: string;
    team_name?: string;
    payment_id?: string;
    status?: string;
    tournament_id?: string;
    team_id?: string;
    org_slug?: string;
  }>;
}

export default async function SuccessPage({ searchParams }: SuccessPageProps) {
  const params = await searchParams;

  if (!params.registration_id) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="text-zinc-400">Invalid or missing registration details.</p>
        <Link href={params.org_slug ? `/o/${params.org_slug}` : "/"} className="mt-6 inline-block">
          <Button>{params.org_slug ? "Back to Organization" : "Go Home"}</Button>
        </Link>
      </div>
    );
  }

  let whatsappGroupLink = null;
  let autoVerify = true;
  let orgSlug = params.org_slug || null;
  let isMultiStage = false;

  if (params.tournament_id) {
    const supabase = createServiceClient();
    const { data } = await supabase
      .from("tournaments")
      .select("whatsapp_group_link, auto_verify, org_id, is_multi_stage, organizations(slug)")
      .eq("id", params.tournament_id)
      .single();
    
    if (data) {
      whatsappGroupLink = extractWhatsAppLink(data.whatsapp_group_link);
      if (data.auto_verify === false) {
        autoVerify = false;
      }
      if (!orgSlug && (data as any).organizations?.slug) {
        orgSlug = (data as any).organizations.slug;
      }
      isMultiStage = Boolean(data.is_multi_stage);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      {params.status === "pending" && params.team_id ? (
        <LiveVerification
          teamId={params.team_id}
          initialStatus={params.status}
          tournamentId={params.tournament_id || ""}
          teamName={params.team_name || ""}
          whatsappGroupLink={whatsappGroupLink}
          autoVerify={autoVerify}
          orgSlug={orgSlug}
          isMultiStage={isMultiStage}
        />
      ) : (
        <Card className="border-green-500/30">
          <CardHeader className="text-center">
            <CheckCircle2 className="mx-auto h-16 w-16 text-green-500" />
            <CardTitle className="mt-4 text-2xl text-green-400">
              Registration Successful!
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <div>
              <p className="text-sm text-zinc-500">Team Name</p>
              <p className="text-xl font-bold text-white">{params.team_name}</p>
            </div>
            <div>
              <p className="text-sm text-zinc-500">Registration ID</p>
              <p className="font-mono text-lg text-brand">{params.registration_id}</p>
            </div>
            {params.payment_id && (
              <div>
                <p className="text-sm text-zinc-500">Payment ID</p>
                <p className="font-mono text-sm text-zinc-300">{params.payment_id}</p>
              </div>
            )}
            <div className="rounded-lg bg-zinc-800/50 p-4 text-left text-sm text-zinc-400">
              <p className="font-medium text-zinc-200">Registration Received</p>
              <p className="mt-1">Save your Registration ID. Organizers may contact you on WhatsApp.</p>
            </div>
            
            {whatsappGroupLink && (
              <div className="mt-6 rounded-xl border border-[#25D366]/30 bg-[#25D366]/10 p-5 text-center shadow-[0_0_15px_rgba(37,211,102,0.1)]">
                <h3 className="text-lg font-bold text-white mb-2 uppercase tracking-wider">Join Official WhatsApp Group</h3>
                <p className="text-sm text-zinc-300 mb-4 font-sans">
                  All tournament related information (updates, schedules, ID/Pass) will be provided in the WhatsApp group. Please join immediately.
                </p>
                <a href={whatsappGroupLink} target="_blank" rel="noopener noreferrer">
                  <Button className="w-full bg-[#25D366] hover:bg-[#1DA851] text-black font-bold uppercase tracking-wider gap-2">
                    <MessageCircle className="h-5 w-5" /> Join WhatsApp Group
                  </Button>
                </a>
              </div>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Link href="/profile">
                <Button className="bg-brand hover:bg-brand-hover text-white">View My Profile</Button>
              </Link>
              <Link href={orgSlug ? `/o/${orgSlug}/tournaments` : "/tournaments"}>
                <Button variant="outline">View Tournaments</Button>
              </Link>
              <Link href={orgSlug ? `/o/${orgSlug}` : "/"}>
                <Button variant="secondary">{orgSlug ? "Org Home" : "Home"}</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
