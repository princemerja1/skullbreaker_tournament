import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertTriangle,
  Shield,
  Video,
  Award,
  Clock,
  FileText,
  Gamepad2,
} from "lucide-react";

export const metadata = {
  title: "Official Rules | Skullbreaker Esports",
  alternates: {
    canonical: "/rules",
  },
};

export default function RulesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 pt-32 animate-fade-in-up">
      <div className="mb-12 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-2 text-xs font-semibold text-brand-hover tracking-wider uppercase mb-6">
          <Shield className="h-4 w-4 text-brand" />
          Skullbreaker Fair Play Guidelines
        </div>
        <h1 className="text-4xl sm:text-6xl font-bold uppercase tracking-widest text-white leading-none">
          Official Rules & <span className="text-brand">Regulations</span>
        </h1>
        <p className="mt-4 text-zinc-400 max-w-xl mx-auto text-sm font-sans">
          Make sure your squad understands all rules. Ignorance of regulations will not prevent disqualification.
        </p>
      </div>

      <Tabs defaultValue="general" className="space-y-8">
        <TabsList className="bg-zinc-900 border border-zinc-800 p-1 flex overflow-x-auto scrollbar-none">
          <TabsTrigger value="general" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold flex-1 py-2.5">
            General
          </TabsTrigger>
          <TabsTrigger value="bgmi" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold flex-1 py-2.5">
            BGMI
          </TabsTrigger>
          <TabsTrigger value="valorant" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold flex-1 py-2.5">
            Valorant
          </TabsTrigger>
          <TabsTrigger value="freefire" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold flex-1 py-2.5">
            Free Fire
          </TabsTrigger>
        </TabsList>

        {/* GENERAL RULES */}
        <TabsContent value="general" className="space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <Shield className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Verification & Accounts</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Account Legitimacy</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    All players must play on their official, registered accounts. Account sharing or allowing unregistered players to stand in for matches results in immediate disqualification.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Matching Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    The In-Game Names (IGNs) and IDs of players in the match lobby must exactly match the registration data submitted. Unregistered accounts will be kicked from the lobby.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <AlertTriangle className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Fair Play & Anti-Cheat</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Zero Hack Policy</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    The use of any cheats, hacks, scripts, third-party programs, modifiers, or hardware assistance (like macros or emulator bypasses) is strictly banned and results in a lifetime ban from Skullbreaker.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Bug Exploits</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Intentionally exploiting in-game bugs or map glitches is prohibited. Matches impacted by severe exploits will have points adjusted or the offending team disqualified.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <Clock className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Match Day Conduct</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Punctuality</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Lobbies are created and IDs are shared in advance. Teams must join the lobby within the scheduled timeframe. Kicks or match starts will not be delayed for latecomers.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Sportsmanship</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Toxicity, verbal abuse, slurs, or harassment towards other players or Skullbreaker admins will lead to immediate disqualification and potential community ban.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* BGMI RULES */}
        <TabsContent value="bgmi" className="space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <Shield className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Lobby & Account Rules</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Level Restriction</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Minimum account level required is 35+. Accounts below level 35 will be automatically kicked from the match room. No exceptions.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">WWCD Tie-Breakers</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Ties are resolved chronologically by: (1) Total Winner Winner Chicken Dinners (WWCD), (2) Total placement points, (3) Cumulative kill points, (4) Rank in the final match.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <Video className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Mandatory POV Recording</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Deathcam & Screen Recording</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Both Deathcam and screen-recording POVs are mandatory for all players to investigate disputes. iOS users must capture their App Store 'Purchased History' when launching the game.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Random Audits</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Admins can request clean match POVs or call the squad to a Discord voice channel within 36 hours. Failure to provide POVs leads to match point forfeiture.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <AlertTriangle className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Banned Mechanics</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Items Restrictions</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Emergency Pickups and Custom Backpacks are strictly banned. Utilizing them will result in 0 points for that match.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Self-Revives</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Using self-revive kits or auto-revives results in immediate match disqualification. Opposing squads may receive up to 6 points compensation for hacker/glitch wipes.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* BGMI Points Matrix */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <Award className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Standard BGMI Points Table</h2>
            </div>
            <div className="glass-card p-6 border border-zinc-800 max-w-md bg-zinc-950/50">
              <table className="w-full text-left text-sm font-sans">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 font-bold">
                    <th className="py-2">Rank Position</th>
                    <th className="py-2 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="text-zinc-300">
                  <tr><td className="py-1.5">1st Place (WWCD)</td><td className="py-1.5 text-right font-bold text-yellow-500">10</td></tr>
                  <tr><td className="py-1.5">2nd Place</td><td className="py-1.5 text-right font-bold">6</td></tr>
                  <tr><td className="py-1.5">3rd Place</td><td className="py-1.5 text-right font-bold">5</td></tr>
                  <tr><td className="py-1.5">4th Place</td><td className="py-1.5 text-right font-bold">4</td></tr>
                  <tr><td className="py-1.5">5th Place</td><td className="py-1.5 text-right font-bold">3</td></tr>
                  <tr><td className="py-1.5">6th Place</td><td className="py-1.5 text-right font-bold">2</td></tr>
                  <tr><td className="py-1.5">7th - 8th Place</td><td className="py-1.5 text-right font-bold">1</td></tr>
                  <tr className="border-t border-zinc-800 text-brand"><td className="py-2 font-bold">Per Elimination/Kill</td><td className="py-2 text-right font-bold">1</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* VALORANT RULES */}
        <TabsContent value="valorant" className="space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <Shield className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Anticheat & Lobby</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Vanguard Requirement</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Riot Vanguard must be active. Any player unable to load Vanguard or currently experiencing hardware bans will not be permitted to enter custom matches.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Lobby Formats</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Matches are standard 5v5 competitive mode. Map picks, bans, and side selections will be coordinated by the referee or admin before lobby creation.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <AlertTriangle className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Restrictions & Overtime</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Exploits & Ability Glitches</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Glitched setups, Cypher camera placements inside solid geometry, or pixel walking are strictly prohibited. Utilizing exploits will result in round forfeiture.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Overtime Rules</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Standard overtime rules apply (Win by 2 rounds). Teams alternate attack and defense. There is no draw consensus unless approved by the tournament director in long-format schedules.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* FREE FIRE RULES */}
        <TabsContent value="freefire" className="space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <Shield className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Device & Client Rules</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Emulator Ban</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Only mobile and tablet devices are permitted. Emulators are strictly banned. Any team found with an emulator player will be immediately disqualified.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Graphics & Settings</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Modifying Free Fire configuration files (such as removing grass/textures or enhancing player models) is considered cheating and leads to a lifetime ban.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <Gamepad2 className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">In-Game & Loadouts</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Skin Restrictions</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Unless stated otherwise by administrators, gun attributes/skins will be disabled in the lobby room setup to ensure purely skill-based competitive play.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Re-hosts</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Lobbies will only be re-hosted in case of custom room server glitches, or if 3 or more squads experience massive disconnects before the first zone.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
