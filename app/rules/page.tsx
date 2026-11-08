import { branding } from "@/config/branding";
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
  Gift,
} from "lucide-react";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Official Esports Rules & Tournament Regulations | ${branding.appName}",
  description:
    "Review official tournament rules, competitive point matrices, anti-cheat regulations, and match code of conduct for BGMI, Free Fire, and Valorant on ${branding.appName}.",
  alternates: {
    canonical: "/rules",
  },
  openGraph: {
    title: "Official Esports Rules & Tournament Regulations | ${branding.appName}",
    description: "Official rules, point systems, and fair-play regulations for ${branding.shortName} esports tournaments.",
    url: "${branding.urls.appUrl}/rules",
    siteName: "${branding.appName}",
  },
};

export default function RulesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 pt-32 animate-fade-in-up">
      <div className="mb-12 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-2 text-xs font-semibold text-brand-hover tracking-wider uppercase mb-6">
          <Shield className="h-4 w-4 text-brand" />
          ${branding.shortName} Fair Play Guidelines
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
          {/* <TabsTrigger value="valorant" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold flex-1 py-2.5">
            Valorant
          </TabsTrigger>
          <TabsTrigger value="freefire" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold flex-1 py-2.5">
            Free Fire
          </TabsTrigger> */}
        </TabsList>

        {/* GENERAL RULES */}
        <TabsContent value="general" className="space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <Shield className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Verification & Accounts</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Age Requirement (18+)</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    All participants must be at least <strong className="text-brand">18 years of age</strong> at the time of tournament registration. Participation by minors is strictly prohibited. Age proof may be required for prize claims.
                  </p>
                </CardContent>
              </Card>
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
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Mobile Only Policy</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    iPads, tablets, and emulators are strictly <strong className="text-brand">prohibited</strong>. Only mobile phone / smartphone gameplay is allowed for all participants.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <Gift className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Free Slot & Differential Payment Policy</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Free Slot Value Credit</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Teams that earn a Free Slot reward from a completed tournament carry forward a credit value equal to the entry fee of that winning tournament.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Differential Fee Adjustment</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    If entering a tournament with a higher entry fee, your free slot value is deducted (Payable = New Fee - Previous Fee). If entering an equal or lower fee tournament, entry is 100% free with no roll-over balance.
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
                    The use of any cheats, hacks, scripts, third-party programs, modifiers, or hardware assistance (like macros or emulator bypasses) is strictly banned and results in a lifetime ban from ${branding.shortName}.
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
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Match Day Conduct & Technical Disclaimer</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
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
                    Toxicity, verbal abuse, slurs, or harassment towards other players or ${branding.shortName} admins will lead to immediate disqualification and potential community ban.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Network Issues Disclaimer</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    The organization (Org) will <strong className="text-brand">NOT</strong> be responsible for any player's network issues, lag, high ping, or disconnections. Matches will proceed as scheduled.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <FileText className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Reports & Disputes (All Games)</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Mandatory Proof Requirement</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    If you wish to report any player or team for rules violation, cheats, or hacking, you <strong className="text-white">MUST</strong> provide clear and concrete proof (video recording, screenshot, or official stream clip). Any player/team wishing to appeal or tackle that report must also present their own proof. Reports/appeals without proof will be immediately dismissed.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Disqualification & Point Penalty</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    If a report is found to be true upon admin review, the offending player/team will face immediate penalties. The team may either be <strong className="text-brand">banned/disqualified from the tournament</strong> or have their <strong className="text-brand">points for that match set to 0</strong>.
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
            <div className="grid gap-4 sm:grid-cols-3">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Level Restriction & Time Limit</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Minimum required player level is <strong className="text-brand">Level 40+</strong>. Only players with a level of 40 or higher can participate. Accounts below Level 40 will be automatically kicked from the match room. No exceptions.
                  </p>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    If a user&apos;s ID has exceeded the 6-hour daily play limit and the user is participating from a lower rank or alternate ID, you <strong className="text-white">MUST</strong> inform management at least <strong className="text-brand">1 hour before the tournament</strong>.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200">Device Restriction (No iPad)</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    iPads, tablets, and emulators are strictly <strong className="text-brand">banned</strong>. Only mobile phone / smartphone gameplay is allowed. Players using iPads will be disqualified immediately.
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
            <div className="grid gap-4 sm:grid-cols-3">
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
              <Card className="border-red-500/30 bg-red-500/5 hover:border-red-500/50 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-red-400">Mortal Gun — Strictly Prohibited</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Mortal Gun is <strong className="text-red-400">strictly prohibited</strong> throughout the tournament. If any player is found using the Mortal Gun during a match, a penalty of <strong className="text-red-400">−5 points</strong> will be applied to the player/team. All participants are required to follow this rule, and the Tournament Organizers&apos; decision will be final.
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
          {/* Section 1: Tournament Format */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <Gamepad2 className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">1. Tournament Format</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200 font-sans">Format & Mode</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-zinc-400 font-sans leading-relaxed">
                  <ul className="list-disc list-inside space-y-1">
                    <li><strong className="text-zinc-200">Tournament Mode:</strong> Squad</li>
                    <li><strong className="text-zinc-200">Total Matches:</strong> 6</li>
                    <li>Overall standings will be determined by the total points earned across all matches.</li>
                    <li>The map order will be announced in the official match schedule.</li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200 font-sans">Official Map Pool & Download Notice</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-zinc-400 font-sans leading-relaxed">
                  <div className="flex flex-wrap gap-1.5">
                    {["Bermuda", "Purgatory", "Kalahari", "Alpine", "NexTerra", "Solara"].map(map => (
                      <span key={map} className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 font-medium font-mono text-[10px]">{map}</span>
                    ))}
                  </div>
                  <div className="rounded border border-yellow-500/20 bg-yellow-500/5 p-2.5 text-[11px] text-yellow-400">
                    <strong className="block mb-0.5">⚠️ Important Map Download Notice</strong>
                    Every player must download all maps before the tournament begins. Players who fail to join a match due to missing map downloads will not receive a restart, rematch, or compensation.
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Section 2: Scoring System */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <Award className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">2. Scoring System</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 items-start">
              <div className="glass-card p-6 border border-zinc-800 bg-zinc-950/50">
                <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Placement Points Matrix</h3>
                <table className="w-full text-left text-xs font-sans">
                  <thead>
                    <tr className="border-b border-zinc-800 text-zinc-400 font-bold">
                      <th className="py-1.5">Placement</th>
                      <th className="py-1.5 text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="text-zinc-300">
                    <tr><td className="py-1">🥇 1st Place</td><td className="py-1 text-right font-bold text-yellow-500">12</td></tr>
                    <tr><td className="py-1">🥈 2nd Place</td><td className="py-1 text-right font-bold">9</td></tr>
                    <tr><td className="py-1">🥉 3rd Place</td><td className="py-1 text-right font-bold">8</td></tr>
                    <tr><td className="py-1">4th Place</td><td className="py-1 text-right font-bold">7</td></tr>
                    <tr><td className="py-1">5th Place</td><td className="py-1 text-right font-bold">6</td></tr>
                    <tr><td className="py-1">6th Place</td><td className="py-1 text-right font-bold">5</td></tr>
                    <tr><td className="py-1">7th Place</td><td className="py-1 text-right font-bold">4</td></tr>
                    <tr><td className="py-1">8th Place</td><td className="py-1 text-right font-bold">3</td></tr>
                    <tr><td className="py-1">9th Place</td><td className="py-1 text-right font-bold">2</td></tr>
                    <tr><td className="py-1">10th Place</td><td className="py-1 text-right font-bold">1</td></tr>
                    <tr><td className="py-1 text-zinc-500">11th - 12th Place</td><td className="py-1 text-right font-bold text-zinc-500">0</td></tr>
                  </tbody>
                </table>
              </div>

              <div className="space-y-4">
                <Card className="border-zinc-800 bg-zinc-950/40">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold text-zinc-200 font-sans">Kill Points</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-zinc-400 font-sans">
                    Every elimination (<strong className="text-brand">Kill</strong>) awards <strong className="text-zinc-200">1 Point</strong>.
                  </CardContent>
                </Card>

                <Card className="border-brand/20 bg-brand/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold text-brand font-sans">Total Score Formula</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-zinc-300 font-mono font-bold">
                    Total Score = Placement Points + Kill Points
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>

          {/* Section 3 & 4: Lobby & Teams */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <Clock className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">3. Lobby & 4. Team Requirements</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200 font-sans">Lobby Rules</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-zinc-400 font-sans leading-relaxed">
                  <ul className="list-disc list-inside space-y-1">
                    <li>Players must join the custom room before the scheduled room joining time.</li>
                    <li><strong className="text-yellow-500">Late joining is not permitted</strong> under any circumstances.</li>
                    <li>Matches will begin according to the official schedule.</li>
                    <li>Teams are responsible for ensuring all registered players are present before the room closes.</li>
                    <li>Tournament schedules will not be delayed for absent players.</li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200 font-sans">Team Requirements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-zinc-400 font-sans leading-relaxed">
                  <ul className="list-disc list-inside space-y-1">
                    <li>Only registered players may participate.</li>
                    <li>Player substitutions are not allowed unless approved by tournament administrators before the tournament starts.</li>
                    <li>Account sharing is strictly prohibited.</li>
                    <li>Each player may compete for only one registered team during the tournament.</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Section 5 & 6: Fair Play & Technicals */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <AlertTriangle className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">5. Fair Play & 6. Technical Policies</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200 font-sans">Fair Play Policy</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-zinc-400 font-sans leading-relaxed">
                  <p>
                    Using hacks, cheats, scripts, macros, third-party software, exploiting bugs/glitches, teaming, stream sniping, match fixing, or exhibiting abusive behavior is strictly prohibited.
                  </p>
                  <div className="rounded border border-red-500/20 bg-red-500/5 p-2.5 text-[11px] text-red-400 leading-normal font-sans">
                    <strong className="block mb-0.5">Penalties include:</strong>
                    Warnings, point deductions, match or tournament disqualification, and temporary or permanent bans from future ${branding.shortName} events.
                  </div>
                </CardContent>
              </Card>

              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200 font-sans">Technical & Disconnect Policy</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-zinc-400 font-sans leading-relaxed">
                  <p>
                    Every participant is responsible for having a stable connection, compatible device, and all maps downloaded.
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    No restart/rematch will be granted for disconnections, device/game crashes, low battery, or missing downloads.
                  </p>
                  <p className="text-[11px] border-t border-zinc-900 pt-1 text-zinc-400">
                    A match may only be restarted if tournament officials determine that a server-wide technical issue has affected the fairness of the match.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Section 7, 8, 9, 10: Results & Disputes */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
              <FileText className="h-5 w-5 text-brand" />
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">7. Results, 8. Disputes, 9. Organizer Rights & 10. Conduct</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200 font-sans">Results & Disputes</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-zinc-400 font-sans leading-relaxed">
                  <p>
                    <strong className="text-zinc-300">Results:</strong> Screenshots are optional unless requested. Official organizer records are final. Scoring corrections will only be made after verification by staff.
                  </p>
                  <p>
                    <strong className="text-zinc-300">Disputes:</strong> Report immediately after the match with supporting screenshot/video evidence. Complaints submitted after the dispute window may not be considered.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-zinc-200 font-sans">Organizer Decisions & Conduct</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-zinc-400 font-sans leading-relaxed">
                  <p>
                    <strong className="text-zinc-300">Organizer:</strong> We reserve the right to modify rules, penalize teams, resolve unforeseen situations, and remove players to protect tournament integrity. All decisions are final and binding.
                  </p>
                  <p>
                    <strong className="text-zinc-300">Conduct:</strong> Respect opponents, officials, and staff. Good sportsmanship is mandatory at all times.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Section 11: Important Note */}
          <div className="rounded-xl border border-brand/30 bg-brand/5 p-6 shadow-xl relative overflow-hidden">
            <h3 className="text-base font-black text-white uppercase tracking-widest mb-2">11. Important Agreement Notice</h3>
            <p className="text-xs text-zinc-400 font-sans leading-relaxed">
              By registering for a ${branding.shortName} tournament, every participant confirms that they have read and understood all tournament rules, downloaded all required tournament maps, agreed to abide by all regulations, and accepted that the organizers' decisions are final, fair, and binding.
            </p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
