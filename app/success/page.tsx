import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSettings } from "@/lib/tournament";

interface SuccessPageProps {
  searchParams: Promise<{
    registration_id?: string;
    team_name?: string;
    payment_id?: string;
    status?: string;
  }>;
}

export default async function SuccessPage({ searchParams }: SuccessPageProps) {
  const params = await searchParams;
  const settings = await getSettings();

  if (!params.registration_id) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="text-zinc-400">Invalid or missing registration details.</p>
        <Link href="/" className="mt-6 inline-block">
          <Button>Go Home</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Card className="border-green-500/30">
        <CardHeader className="text-center">
          <CheckCircle2 className={`mx-auto h-16 w-16 ${params.status === 'pending' ? 'text-yellow-500' : 'text-green-500'}`} />
          <CardTitle className={`mt-4 text-2xl ${params.status === 'pending' ? 'text-yellow-400' : 'text-green-400'}`}>
            {params.status === 'pending' ? 'Registration Pending Verification' : 'Registration Successful!'}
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
            <p className="font-medium text-zinc-200">{settings.tournament_name}</p>
            <p className="mt-1">
              Date:{" "}
              {new Date(settings.tournament_date).toLocaleString("en-IN", {
                dateStyle: "full",
                timeStyle: "short",
              })}
            </p>
            {params.status === 'pending' ? (
              <p className="mt-1 text-yellow-500">Your payment is being verified by our team. Please check back later or wait for WhatsApp confirmation.</p>
            ) : (
              <p className="mt-1">Save your Registration ID. Organizers may contact you on WhatsApp.</p>
            )}
          </div>
          {settings.whatsapp_group_link && (
            <div className="rounded-lg bg-green-900/30 border border-green-500/30 p-4 text-center">
              <p className="font-medium text-green-400 mb-2">Join our Official WhatsApp Group for updates!</p>
              <a href={settings.whatsapp_group_link} target="_blank" rel="noopener noreferrer">
                <Button className="bg-[#25D366] hover:bg-[#128C7E] text-white">
                  Join WhatsApp Group
                </Button>
              </a>
            </div>
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link href="/profile">
              <Button className="bg-brand hover:bg-brand-hover text-white">View My Profile</Button>
            </Link>
            <Link href="/teams">
              <Button variant="outline">View All Teams</Button>
            </Link>
            <Link href="/">
              <Button variant="secondary">Home</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
