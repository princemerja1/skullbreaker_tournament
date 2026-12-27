import { branding } from "@/config/branding";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Shield,
  Users,
  Smartphone,
  Award,
  Clock,
  AlertTriangle,
  Calendar,
  ListOrdered,
} from "lucide-react";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: `SPOURAL 2027 – Official BGMI Rules | ${branding.appName}`,
  description:
    `Official SPOURAL 2027 E-Sports Rules for BGMI (Battlegrounds Mobile India) at CHARUSAT: Team Rules, Custom Room Rules, Device Rules, Scoring System, Tie-Breakers, and 3-Day Schedule.`,
  alternates: {
    canonical: "/rules",
  },
  openGraph: {
    title: `SPOURAL 2027 – Official BGMI Rules | ${branding.appName}`,
    description: `Official SPOURAL 2027 BGMI rules, scoring matrix, and provisional slot allocation at CHARUSAT.`,
    url: `${branding.urls.appUrl}/rules`,
    siteName: branding.appName,
  },
};

const SLOT_ALLOCATION = [
  { slot: 1, dept: "PDPIAS" },
  { slot: 2, dept: "CIVIL/EE" },
  { slot: 3, dept: "BDIAS" },
  { slot: 4, dept: "DCSE" },
  { slot: 5, dept: "DIT" },
  { slot: 6, dept: "ARIP" },
  { slot: 7, dept: "CE-CSPIT" },
  { slot: 8, dept: "AIML" },
  { slot: 9, dept: "EC-CSPIT" },
  { slot: 10, dept: "IT-CSPIT" },
  { slot: 11, dept: "IIIM/CLASS" },
  { slot: 12, dept: "CSE-CSPIT" },
  { slot: 13, dept: "DCE" },
  { slot: 14, dept: "RPCP" },
  { slot: 15, dept: "DIT (CMPICA)" },
  { slot: 16, dept: "ME" },
  { slot: 17, dept: "DCA (CMPICA)" },
  { slot: 18, dept: "MTIN" },
];

export default function RulesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 pt-28 sm:pt-32 animate-fade-in-up space-y-10 font-sans">
      <div className="text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-2 text-xs font-semibold text-brand-hover tracking-wider uppercase mb-5">
          <Shield className="h-4 w-4 text-brand" />
          6, 7 and 8 January 2027
        </div>
        <h1 className="text-4xl sm:text-6xl font-bold uppercase tracking-widest text-white leading-none">
          SPOURAL 2027 – <span className="text-brand">E-Sports Rules</span>
        </h1>
        <p className="mt-3 text-zinc-400 max-w-xl mx-auto text-sm font-mono uppercase tracking-wider">
          BGMI – Battlegrounds Mobile India (Mixed)
        </p>
      </div>

      {/* 1. Team Rules */}
      <Card className="border-zinc-800 bg-zinc-950/60">
        <CardHeader className="pb-3 border-b border-zinc-900">
          <CardTitle className="text-lg font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Users className="h-5 w-5 text-brand" /> Team Rules
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <ol className="list-decimal list-inside space-y-2.5 text-sm text-zinc-300 leading-relaxed">
            <li>Each Department/Institute shall register four playing members and two substitutes (4 + 2). The department shall appoint one captain from the squad.</li>
            <li>All players must be current CHARUSAT students and carry their University ID cards. The prescribed sports dress is compulsory.</li>
            <li>The captain must submit the names and registered BGMI Player IDs of the four playing members before each match.</li>
            <li>Substitutions are allowed only between matches. Substitutes shall attend the playing area only when selected to play.</li>
            <li>Both male and female students may participate. Teams may be all male, all female or mixed, with no prescribed gender ratio or minimum number of either gender.</li>
          </ol>
        </CardContent>
      </Card>

      {/* 2. Custom Room Rules */}
      <Card className="border-zinc-800 bg-zinc-950/60">
        <CardHeader className="pb-3 border-b border-zinc-900">
          <CardTitle className="text-lg font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Clock className="h-5 w-5 text-brand" /> Custom Room Rules
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <ol className="list-decimal list-inside space-y-2.5 text-sm text-zinc-300 leading-relaxed">
            <li>The organisers will share the room ID and password in the captains&apos; group 15 minutes before each match. Captains may share them only with their playing members.</li>
            <li>Players must join the allotted slot at least five minutes before the scheduled start. Maps will be revealed in the custom room.</li>
            <li>Players must use their registered Player IDs. A player using a different ID will be removed from the room and disqualified.</li>
            <li>The match will start with the players present. Late arrivals will not be granted a rematch.</li>
            <li>Sharing room credentials with outsiders will result in a team ban for the rest of that match day.</li>
          </ol>
        </CardContent>
      </Card>

      {/* 3. Device Rules */}
      <Card className="border-zinc-800 bg-zinc-950/60">
        <CardHeader className="pb-3 border-b border-zinc-900">
          <CardTitle className="text-lg font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-brand" /> Device Rules
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <ol className="list-decimal list-inside space-y-2.5 text-sm text-zinc-300 leading-relaxed">
            <li>Only mobile phones running Battlegrounds Mobile India are permitted. Tablets, emulators, controllers and gaming triggers are prohibited.</li>
            <li>Headphones and finger sleeves are permitted. Power banks may be used provided they do not interrupt play.</li>
            <li>Players must charge their phones and close unnecessary background applications before joining the room.</li>
            <li>A player may change devices during a match only with prior permission and under the supervision of the organising committee. The player must continue using their own registered BGMI Player ID. Account sharing is strictly prohibited.</li>
          </ol>
        </CardContent>
      </Card>

      {/* 4. Fair Play & Violations */}
      <Card className="border-zinc-800 bg-zinc-950/60">
        <CardHeader className="pb-3 border-b border-zinc-900">
          <CardTitle className="text-lg font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-brand" /> Fair Play, Violations & Administration
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-5">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-brand mb-2">Fair Play Rules</h3>
            <ol className="list-decimal list-inside space-y-2 text-sm text-zinc-300 leading-relaxed">
              <li>Hacks, cheats, modified game clients, stream sniping and applications that provide extra visibility are prohibited.</li>
              <li>Officials may question players and inspect the playing device if they suspect unfair play.</li>
              <li>Individual network failures or disconnections shall not entitle a team to a restart. However, in case of server failure, widespread player disconnection or organiser-side technical failure, the ULSC may authorise a match restart.</li>
              <li>Captains should retain screenshots or recordings of the results and present them to the officials in case of a scoring dispute.</li>
            </ol>
          </div>
          <div className="border-t border-zinc-900 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-brand mb-2">Violations and Administration</h3>
            <ol className="list-decimal list-inside space-y-2 text-sm text-zinc-300 leading-relaxed">
              <li>Misconduct, including abusive language directed at others, may result in a warning, match forfeiture or team disqualification.</li>
              <li>Confirmed cheating will disqualify the team and bar the offending player from future CHARUSAT E-Sports events.</li>
              <li>The ULSC and ILSC will decide matters not covered by these rules, including unresolved ties. Only the ULSC may revise rules or authorise a rematch. Its decision is final.</li>
            </ol>
          </div>
        </CardContent>
      </Card>

      {/* 5. Scoring System & Tie-Breakers */}
      <Card className="border-zinc-800 bg-zinc-950/60">
        <CardHeader className="pb-3 border-b border-zinc-900">
          <CardTitle className="text-lg font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Award className="h-5 w-5 text-brand" /> Scoring System & Tie-Breakers
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-5">
          <p className="text-sm text-zinc-300">
            The team&apos;s score for each match is the sum of its placement points and finish points. Each confirmed finish earns one point. Scores are added across all three days.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-center text-xs sm:text-sm border border-zinc-800 rounded-lg overflow-hidden">
              <thead className="bg-zinc-900 text-zinc-200 uppercase font-mono">
                <tr>
                  <th className="p-2.5 border border-zinc-800">Rank</th>
                  <th className="p-2.5 border border-zinc-800">1st</th>
                  <th className="p-2.5 border border-zinc-800">2nd</th>
                  <th className="p-2.5 border border-zinc-800">3rd</th>
                  <th className="p-2.5 border border-zinc-800">4th</th>
                  <th className="p-2.5 border border-zinc-800">5th</th>
                  <th className="p-2.5 border border-zinc-800">6th</th>
                  <th className="p-2.5 border border-zinc-800">7–8</th>
                  <th className="p-2.5 border border-zinc-800">9–18</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-zinc-950 text-white font-bold">
                  <td className="p-2.5 border border-zinc-800 text-zinc-400">Points</td>
                  <td className="p-2.5 border border-zinc-800 text-brand">10</td>
                  <td className="p-2.5 border border-zinc-800">6</td>
                  <td className="p-2.5 border border-zinc-800">5</td>
                  <td className="p-2.5 border border-zinc-800">4</td>
                  <td className="p-2.5 border border-zinc-800">3</td>
                  <td className="p-2.5 border border-zinc-800">2</td>
                  <td className="p-2.5 border border-zinc-800">1</td>
                  <td className="p-2.5 border border-zinc-800 text-zinc-500">0</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-brand mb-2">Tie-Breakers</h3>
            <p className="text-xs text-zinc-400 mb-2">
              If teams have equal total points, compare the following in order. The higher figure wins at the first point of difference:
            </p>
            <ol className="list-decimal list-inside space-y-1.5 text-sm text-zinc-300">
              <li>Match wins (Winner Winner Chicken Dinners or WWCDs).</li>
              <li>Total placement points.</li>
              <li>Total finish points.</li>
              <li>Placement points in the most recent match.</li>
            </ol>
          </div>
        </CardContent>
      </Card>

      {/* 6. Proposed Three-Day Schedule & Slot Allocation */}
      <Card className="border-zinc-800 bg-zinc-950/60">
        <CardHeader className="pb-3 border-b border-zinc-900">
          <CardTitle className="text-lg font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Calendar className="h-5 w-5 text-brand" /> Proposed Three-Day Schedule
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          <p className="text-sm text-zinc-300">
            Six matches are proposed each day. Captains will receive reporting times separately. The map for each match will remain undisclosed until the room opens.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border border-zinc-800">
              <thead className="bg-zinc-900 text-zinc-200 uppercase font-mono">
                <tr>
                  <th className="p-3 border border-zinc-800">Day and Date</th>
                  <th className="p-3 border border-zinc-800">Match Numbers</th>
                  <th className="p-3 border border-zinc-800">Number of Matches</th>
                </tr>
              </thead>
              <tbody className="text-zinc-300">
                <tr>
                  <td className="p-3 border border-zinc-800">Day 1 – 6 January 2027</td>
                  <td className="p-3 border border-zinc-800">1–6</td>
                  <td className="p-3 border border-zinc-800">6</td>
                </tr>
                <tr>
                  <td className="p-3 border border-zinc-800">Day 2 – 7 January 2027</td>
                  <td className="p-3 border border-zinc-800">7–12</td>
                  <td className="p-3 border border-zinc-800">6</td>
                </tr>
                <tr>
                  <td className="p-3 border border-zinc-800">Day 3 – 8 January 2027</td>
                  <td className="p-3 border border-zinc-800">13–18</td>
                  <td className="p-3 border border-zinc-800">6</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-zinc-400">
            <strong className="text-zinc-200">Punctuality and Lunch Break:</strong> A lunch break will depend on the match schedule and is not guaranteed. Captains must ensure that their players return to the room on time after any break.
          </p>
        </CardContent>
      </Card>

      {/* 7. Provisional Slot Allocation */}
      <Card className="border-zinc-800 bg-zinc-950/60">
        <CardHeader className="pb-3 border-b border-zinc-900">
          <CardTitle className="text-lg font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <ListOrdered className="h-5 w-5 text-brand" /> Provisional Slot Allocation
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          <p className="text-sm text-zinc-300">
            The organisers will confirm the 2027 list after registration. Teams must use the slot shown on the final list.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
            {SLOT_ALLOCATION.map((item) => (
              <div
                key={item.slot}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-900/60 border border-zinc-800"
              >
                <span className="font-mono font-bold text-brand">Slot {item.slot}</span>
                <span className="font-semibold text-white">{item.dept}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-zinc-400 pt-2 border-t border-zinc-900">
            <strong className="text-zinc-200">Results:</strong> Captains must check their team&apos;s placement and finish count against the published results. Report any discrepancy to the officials with the match number, slot number and supporting evidence.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
