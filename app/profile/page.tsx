"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import { getTeamProfile } from "@/app/actions/profile";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);
  const [team, setTeam] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const supabase = createBrowserClient();

  useEffect(() => {
    let active = true;

    async function initialize() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!active) return;
      if (!session) {
        setLoading(false);
        router.replace("/register");
        return;
      }

      setSession(session);
      fetchTeam(session.user.id);
    }

    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session) {
        setLoading(false);
        router.replace("/register");
        return;
      }
      setSession(session);
      fetchTeam(session.user.id);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase.auth, router]);

  async function fetchTeam(userId: string) {
    try {
      const data = await getTeamProfile(userId);
      setTeam(data?.team ?? null);
      setSettings(data?.settings ?? null);
    } catch (err) {
      console.error("Error fetching team profile:", err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center text-zinc-500">
        <Loader2 className="mb-4 h-8 w-8 animate-spin" />
        <p>Loading profile...</p>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="text-3xl font-bold text-brand">My Profile</h1>
        <p className="mt-4 text-zinc-400">You haven't registered a team yet.</p>
        <Button onClick={() => router.push("/register")} className="mt-6">
          Register Now
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 animate-slide-in-row">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-brand">Team Profile</h1>
        <Button
          variant="outline"
          size="sm"
          onClick={() => supabase.auth.signOut()}
        >
          Sign Out
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-1 space-y-6">
          <Card className="border-zinc-800 bg-zinc-900/50 shadow-xl">
            <CardHeader>
              <CardTitle>Team Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={team.logo_url}
                  alt={team.team_name}
                  className="h-32 w-32 rounded-lg border-2 border-zinc-800 object-cover"
                />
              </div>
              <div className="text-center">
                <h2 className="text-2xl font-bold text-white">
                  {team.team_name}
                </h2>
                <p className="font-mono text-brand mt-1">
                  {team.registration_id}
                </p>
              </div>

              <div className="pt-4 border-t border-zinc-800 space-y-2">
                <div className="flex items-center justify-between bg-brand/10 border border-brand/20 p-3 rounded-lg mb-4">
                  <span className="text-sm font-semibold text-brand tracking-wider uppercase">Room Slot</span>
                  <span className="text-xl font-orbitron font-bold text-white">
                    {team.registration_id ? (() => {
                      const match = team.registration_id.match(/CTX-BGMI-(\d+)/);
                      return match ? `Slot ${parseInt(match[1], 10) + 4}` : "Pending";
                    })() : "Pending"}
                  </span>
                </div>
                <p className="text-sm text-zinc-400">
                  IGL:{" "}
                  <span className="text-zinc-200">{team.captain_name}</span>
                </p>
                <p className="text-sm text-zinc-400">
                  WhatsApp:{" "}
                  <span className="text-zinc-200">{team.whatsapp}</span>
                </p>
                <p className="text-sm text-zinc-400">
                  Payment Status:{" "}
                  <span
                    className={
                      team.payment_status === "paid"
                        ? "text-green-400"
                        : "text-yellow-400"
                    }
                  >
                    {team.payment_status.toUpperCase()}
                  </span>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2">
          <Card className="border-zinc-800 bg-zinc-900/50 shadow-xl h-full">
            <CardHeader>
              <CardTitle>Squad Members</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                {team.players?.map((player: any, idx: number) => (
                  <div
                    key={player.id}
                    className="rounded-lg border border-zinc-800 bg-black/40 p-4"
                  >
                    <p className="text-xs text-brand uppercase tracking-wider mb-1">
                      {player.is_substitute
                        ? "Substitute"
                        : `Player ${idx + 1}`}
                      {idx === 0 && !player.is_substitute ? " (IGL)" : ""}
                    </p>
                    <p className="text-lg font-bold text-white">
                      {player.player_name}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {team.payment_status === "paid" && settings && (
        <Card className="border-zinc-800 bg-zinc-900/50 shadow-xl mt-6">
          <CardHeader>
            <CardTitle>Match Room IDs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl border border-zinc-800 bg-black/60 p-5 text-center">
                <p className="text-xs uppercase tracking-[0.28em] text-zinc-500 mb-2">
                  Round 1
                </p>
                <p className="text-lg font-semibold text-white">
                  {settings.r1_room_id ? `ID: ${settings.r1_room_id}` : "Not assigned"}
                </p>
                {settings.r1_room_pass && (
                  <p className="text-sm font-mono text-brand mt-1">
                    Pass: {settings.r1_room_pass}
                  </p>
                )}
              </div>
              <div className="rounded-3xl border border-zinc-800 bg-black/60 p-5 text-center">
                <p className="text-xs uppercase tracking-[0.28em] text-zinc-500 mb-2">
                  Round 2
                </p>
                <p className="text-lg font-semibold text-white">
                  {settings.r2_room_id ? `ID: ${settings.r2_room_id}` : "Not assigned"}
                </p>
                {settings.r2_room_pass && (
                  <p className="text-sm font-mono text-brand mt-1">
                    Pass: {settings.r2_room_pass}
                  </p>
                )}
              </div>
              <div className="rounded-3xl border border-zinc-800 bg-black/60 p-5 text-center">
                <p className="text-xs uppercase tracking-[0.28em] text-zinc-500 mb-2">
                  Round 3
                </p>
                <p className="text-lg font-semibold text-white">
                  {settings.r3_room_id ? `ID: ${settings.r3_room_id}` : "Not assigned"}
                </p>
                {settings.r3_room_pass && (
                  <p className="text-sm font-mono text-brand mt-1">
                    Pass: {settings.r3_room_pass}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {team.payment_status === "paid" && settings?.whatsapp_group_link && (
        <Card className="border-green-500/30 bg-green-900/10 shadow-xl mt-6">
          <CardContent className="p-6 text-center">
            <p className="font-medium text-green-400 mb-4 text-lg">Join our Official WhatsApp Group for updates!</p>
            <a href={settings.whatsapp_group_link} target="_blank" rel="noopener noreferrer">
              <Button className="bg-[#25D366] hover:bg-[#128C7E] text-white font-bold px-8">
                Join WhatsApp Group
              </Button>
            </a>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
