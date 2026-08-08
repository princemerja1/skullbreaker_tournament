import { createServiceClient } from "@/lib/supabase/server";
import { Users, Trophy, IndianRupee, Activity } from "lucide-react";
import { PlatformUpiSettings } from "@/components/admin/platform-upi-settings";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const supabase = createServiceClient();

  // Basic stats, platform settings, and recent items fetching in parallel
  const [
    pendingCountRes,
    tournamentCountRes,
    matchCountRes,
    recentRegistrationsRes,
    recentMatchesRes,
    upiContentRes
  ] = await Promise.all([
    supabase
      .from("tournament_teams")
      .select("*", { count: "exact", head: true })
      .eq("payment_status", "pending"),
    supabase
      .from("tournaments")
      .select("*", { count: "exact", head: true }),
    supabase
      .from("tournament_matches")
      .select("*", { count: "exact", head: true })
      .in("status", ["pending", "active", "live"]),
    supabase
      .from("tournament_teams")
      .select("id, team_name, payment_status, created_at, tournaments(name)")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("tournament_matches")
      .select("id, round_name, map_name, status, scheduled_time, created_at, tournaments(name)")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("content")
      .select("content")
      .eq("slug", "platform-upi-id")
      .maybeSingle()
  ]);

  const pendingCount = pendingCountRes.count;
  const tournamentCount = tournamentCountRes.count;
  const matchCount = matchCountRes.count;
  const recentRegistrations = recentRegistrationsRes.data;
  const recentMatches = recentMatchesRes.data;
  const platformUpiId = upiContentRes?.data?.content || "princemerja@yesfam";

  return (
    <div className="p-6 md:p-10">
      <div className="mb-10">
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Dashboard Overview</h1>
        <p className="text-zinc-400 font-sans mt-2">Welcome to the SkullBreaker Esports operations center.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <div className="glass-card p-6 border-t-4 border-t-brand">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Pending Verifications</p>
              <h3 className="text-3xl font-bold text-white mt-1">{pendingCount || 0}</h3>
            </div>
            <div className="p-3 bg-brand/10 rounded-lg">
              <IndianRupee className="h-5 w-5 text-brand" />
            </div>
          </div>
          <p className="text-xs text-brand font-mono">Requires attention</p>
        </div>

        <div className="glass-card p-6 border-t-4 border-t-blue-500">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Total Tournaments</p>
              <h3 className="text-3xl font-bold text-white mt-1">{tournamentCount || 0}</h3>
            </div>
            <div className="p-3 bg-blue-500/10 rounded-lg">
              <Trophy className="h-5 w-5 text-blue-500" />
            </div>
          </div>
          <p className="text-xs text-zinc-400 font-mono">Active & Past</p>
        </div>

        <div className="glass-card p-6 border-t-4 border-t-yellow-500">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Pending Matches</p>
              <h3 className="text-3xl font-bold text-white mt-1">{matchCount || 0}</h3>
            </div>
            <div className="p-3 bg-yellow-500/10 rounded-lg">
              <Activity className="h-5 w-5 text-yellow-500" />
            </div>
          </div>
          <p className="text-xs text-zinc-400 font-mono">Scores to be entered</p>
        </div>

        <div className="glass-card p-6 border-t-4 border-t-purple-500">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">System Health</p>
              <h3 className="text-3xl font-bold text-white mt-1">Online</h3>
            </div>
            <div className="p-3 bg-purple-500/10 rounded-lg">
              <Users className="h-5 w-5 text-purple-500" />
            </div>
          </div>
          <p className="text-xs text-green-500 font-mono">All services operational</p>
        </div>
      </div>

      {/* Platform Payment UPI Management Card */}
      <div className="mb-10">
        <PlatformUpiSettings initialUpiId={platformUpiId} />
      </div>
      
      {/* Detailed Sections */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        
        {/* Recent Registrations */}
        <div className="glass-card p-6 border border-zinc-800">
          <h2 className="text-xl font-bold uppercase text-white tracking-widest mb-6 border-b border-zinc-800 pb-2">Recent Registrations</h2>
          {recentRegistrations && recentRegistrations.length > 0 ? (
            <div className="space-y-4">
              {recentRegistrations.map((team: any) => (
                <div key={team.id} className="flex items-center justify-between p-3 bg-zinc-900/50 rounded-lg border border-zinc-800/50">
                  <div>
                    <h4 className="font-bold text-white">{team.team_name}</h4>
                    <p className="text-xs text-zinc-500">{(team.tournaments as any)?.name || "Tournament"}</p>
                  </div>
                  <div>
                    <span className={`text-[10px] uppercase font-bold px-2 py-1 rounded tracking-wider ${
                      team.payment_status === 'verified' ? 'bg-green-500/10 text-green-500' :
                      team.payment_status === 'rejected' ? 'bg-red-500/10 text-red-500' :
                      'bg-yellow-500/10 text-yellow-500'
                    }`}>
                      {team.payment_status || 'pending'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-zinc-500 font-sans text-sm text-center py-4">No recent registrations.</p>
          )}
        </div>

        {/* Recent Matches */}
        <div className="glass-card p-6 border border-zinc-800">
          <h2 className="text-xl font-bold uppercase text-white tracking-widest mb-6 border-b border-zinc-800 pb-2">Upcoming / Recent Matches</h2>
          {recentMatches && recentMatches.length > 0 ? (
            <div className="space-y-4">
              {recentMatches.map((match: any) => (
                <div key={match.id} className="flex items-center justify-between p-3 bg-zinc-900/50 rounded-lg border border-zinc-800/50">
                  <div>
                    <h4 className="font-bold text-white">
                      {(match.tournaments as any)?.name || "Tournament"}
                      {(match.round_name || match.map_name) ? ` - ${match.round_name || match.map_name}` : ""}
                    </h4>
                    <p className="text-xs text-zinc-500 font-mono">
                      {match.scheduled_time 
                        ? `${new Date(match.scheduled_time).toLocaleDateString()} @ ${new Date(match.scheduled_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`
                        : "Time TBA"
                      }
                    </p>
                  </div>
                  <div>
                    <span className={`text-[10px] uppercase font-bold px-2 py-1 rounded tracking-wider ${
                      match.status === 'completed' ? 'bg-green-500/10 text-green-500' :
                      match.status === 'live' || match.status === 'active' ? 'bg-red-500/10 text-red-500' :
                      'bg-zinc-800 text-zinc-400'
                    }`}>
                      {match.status || 'pending'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-zinc-500 font-sans text-sm text-center py-4">No matches scheduled.</p>
          )}
        </div>

      </div>
    </div>
  );
}

