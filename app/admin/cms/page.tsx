import { createClient } from "@/lib/supabase/server";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, Users, Star, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { deleteOrgPlayer, deleteContent } from "@/app/actions/v2-admin";

export const dynamic = "force-dynamic";

export default async function AdminCMSPage() {
  const supabase = await createClient();

  // Fetch data for all CMS tabs in parallel
  const [
    newsRes,
    playersRes,
    sponsorsRes
  ] = await Promise.all([
    supabase.from("content").select("*").order("created_at", { ascending: false }),
    supabase.from("org_players").select("*, org_teams(name, game)").order("created_at", { ascending: false }),
    supabase.from("sponsors").select("*").order("created_at", { ascending: false })
  ]);

  const news = newsRes.data;
  const players = playersRes.data;
  const sponsors = sponsorsRes.data;

  const creators = players?.filter(p => !p.team_id || p.role?.toLowerCase().includes('creator') || p.role?.toLowerCase().includes('streamer') || p.role?.toLowerCase().includes('influencer')) || [];
  const rosterPlayers = players?.filter(p => !creators.includes(p)) || [];
  
  const rostersByGame = rosterPlayers.reduce((acc, player) => {
    const game = player.org_teams?.game || "Unassigned";
    if (!acc[game]) acc[game] = [];
    acc[game].push(player);
    return acc;
  }, {} as Record<string, typeof rosterPlayers>);

  return (
    <div className="p-6 md:p-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Content Management</h1>
          <p className="text-zinc-400 font-sans mt-2 text-sm">Manage website content, rosters, creators, and sponsors.</p>
        </div>
      </div>

      <Tabs defaultValue="news" className="space-y-8">
        <TabsList className="bg-zinc-900 border border-zinc-800 p-1">
          <TabsTrigger value="news" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold gap-2">
            <FileText className="h-4 w-4" /> Articles & Media
          </TabsTrigger>
          <TabsTrigger value="rosters" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold gap-2">
            <Users className="h-4 w-4" /> Rosters & Creators
          </TabsTrigger>
          <TabsTrigger value="sponsors" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold gap-2">
            <Star className="h-4 w-4" /> Partners
          </TabsTrigger>
        </TabsList>

        <TabsContent value="news" className="glass-card p-6 border border-zinc-800">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold uppercase tracking-widest text-white">Articles & VODs</h2>
            <Link href="/admin/cms/content/new">
              <Button size="sm" className="bg-zinc-800 hover:bg-zinc-700 text-white"><Plus className="h-4 w-4 mr-1"/> Create</Button>
            </Link>
          </div>
          {news && news.length > 0 ? (
            <div className="space-y-4">
              {news.map((item) => (
                <div key={item.id} className="flex justify-between items-center p-4 bg-zinc-900/50 border border-zinc-800 rounded-lg">
                  <div>
                    <span className="text-[10px] text-brand font-bold uppercase tracking-widest mb-1 block">{item.type}</span>
                    <h3 className="font-bold text-white">{item.title}</h3>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Link href={`/admin/cms/content/${item.id}/edit`}>
                      <Button size="sm" variant="outline" className="w-full border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800 text-[10px] uppercase h-6 px-2">Edit</Button>
                    </Link>
                    <form action={deleteContent}>
                      <input type="hidden" name="id" value={item.id} />
                      <Button type="submit" size="sm" className="w-full bg-red-950/30 hover:bg-red-900/50 text-red-500 border border-red-900/30 text-[10px] uppercase h-6 px-2">Delete</Button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-zinc-500 font-sans py-8 text-center">No content published.</p>
          )}
        </TabsContent>

        <TabsContent value="rosters" className="glass-card p-6 border border-zinc-800">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold uppercase tracking-widest text-white">Rosters & Creators</h2>
            <div className="flex items-center gap-2">
              <Link href="/admin/cms/teams/new">
                <Button size="sm" variant="outline" className="border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800"><Plus className="h-4 w-4 mr-1"/> Add Team</Button>
              </Link>
              <Link href="/admin/cms/players/new">
                <Button size="sm" className="bg-zinc-800 hover:bg-zinc-700 text-white"><Plus className="h-4 w-4 mr-1"/> Add Member</Button>
              </Link>
            </div>
          </div>
          {players && players.length > 0 ? (
            <div className="space-y-8">
              {/* Creators Section */}
              {creators.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold uppercase text-brand tracking-widest mb-4 border-b border-zinc-800 pb-2">Content Creators</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {creators.map((player) => (
                      <div key={player.id} className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-lg flex items-center gap-4">
                        <div className="w-12 h-12 rounded bg-zinc-800 flex items-center justify-center font-bold text-zinc-600 uppercase">
                          {player.ign.substring(0, 2)}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-white uppercase">{player.ign}</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">{player.role}</p>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Link href={`/admin/cms/players/${player.id}/edit`}>
                            <Button size="sm" variant="outline" className="w-full border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800 text-[10px] uppercase h-6 px-2">Edit</Button>
                          </Link>
                          <form action={deleteOrgPlayer}>
                            <input type="hidden" name="id" value={player.id} />
                            <Button type="submit" size="sm" className="w-full bg-red-950/30 hover:bg-red-900/50 text-red-500 border border-red-900/30 text-[10px] uppercase h-6 px-2">Delete</Button>
                          </form>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Rosters grouped by game */}
              {Object.entries(rostersByGame).map(([game, gamePlayers]) => (
                <div key={game}>
                  <h3 className="text-sm font-bold uppercase text-brand tracking-widest mb-4 border-b border-zinc-800 pb-2">{game} Roster</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(gamePlayers as any[]).map((player) => (
                      <div key={player.id} className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-lg flex items-center gap-4">
                        <div className="w-12 h-12 rounded bg-zinc-800 flex items-center justify-center font-bold text-zinc-600 uppercase">
                          {player.ign.substring(0, 2)}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-white uppercase">{player.ign}</h3>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
                            {player.org_teams?.name} • {player.role}
                          </p>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Link href={`/admin/cms/players/${player.id}/edit`}>
                            <Button size="sm" variant="outline" className="w-full border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800 text-[10px] uppercase h-6 px-2">Edit</Button>
                          </Link>
                          <form action={deleteOrgPlayer}>
                            <input type="hidden" name="id" value={player.id} />
                            <Button type="submit" size="sm" className="w-full bg-red-950/30 hover:bg-red-900/50 text-red-500 border border-red-900/30 text-[10px] uppercase h-6 px-2">Delete</Button>
                          </form>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-zinc-500 font-sans py-8 text-center">No organization members added.</p>
          )}
        </TabsContent>

        <TabsContent value="sponsors" className="glass-card p-6 border border-zinc-800">
           <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold uppercase tracking-widest text-white">Partners & Sponsors</h2>
            <Link href="/admin/cms/sponsors/new">
              <Button size="sm" className="bg-zinc-800 hover:bg-zinc-700 text-white"><Plus className="h-4 w-4 mr-1"/> Add Partner</Button>
            </Link>
          </div>
          {sponsors && sponsors.length > 0 ? (
            <div className="space-y-4">
              {sponsors.map((sponsor) => (
                <div key={sponsor.id} className="flex justify-between items-center p-4 bg-zinc-900/50 border border-zinc-800 rounded-lg">
                  <div>
                    <h3 className="font-bold text-white uppercase tracking-wider">{sponsor.name}</h3>
                    <p className="text-xs text-zinc-500 font-mono mt-1">{sponsor.website_url}</p>
                  </div>
                  <span className={`px-2 py-1 text-[10px] font-bold uppercase tracking-widest border rounded ${sponsor.is_active ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-zinc-800 text-zinc-500 border-zinc-700'}`}>
                    {sponsor.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-zinc-500 font-sans py-8 text-center">No partners added.</p>
          )}
        </TabsContent>

      </Tabs>
    </div>
  );
}
