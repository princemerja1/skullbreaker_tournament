import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertTriangle,
  Shield,
  Video,
  Award,
  Clock,
  FileText,
} from "lucide-react";

const ruleSections = [
  {
    title: "Verification & ID Requirements",
    icon: Shield,
    rules: [
      {
        title: "Deathcam & POV Mandatory",
        body: "Deathcam and POV (both) are compulsory for any allegation or dispute. Without both, organizers will not investigate or award placement points.",
      },
      {
        title: "Account Level Requirement",
        body: "Minimum account level: 35+. Accounts with level below or exactly 35 will be removed from the room. No special requests; kicks will be enforced up to 3 minutes before match start.",
      },
      {
        title: "Slot Guidance",
        body: "If someone is occupying your slot, wait in slots 1 or 2 and DM organizers at least 3 minutes prior to start. Do not send kick requests after the match starts.",
      },
    ],
  },
  {
    title: "Gameplay & Bans",
    icon: AlertTriangle,
    rules: [
      {
        title: "No Emergency Pickups / Custom Backpacks",
        body: "Emergency pickups and custom backpacks are not allowed. Violations lead to 0 points for the match; opposing teams may receive up to 10 grace points.",
      },
      {
        title: "Auto-Revive & Self-Revive Kits",
        body: "Auto-revive grants 0 points. Using self-revive kits results in immediate disqualification from the current match (no compensation to other teams).",
      },
      {
        title: "Solo Play Not Allowed",
        body: "Playing as a solo is strictly prohibited and will result in disqualification.",
      },
    ],
  },
  {
    title: "POV & Recordings",
    icon: Video,
    rules: [
      {
        title: "Full Match Recording",
        body: "All 4 players must record the entire match with audio. Show background apps at least three times during the match and once after WWCD or elimination. Keep unedited, uncropped POVs ready for verification.",
      },
      {
        title: "iOS Users",
        body: "iOS players must show the game being launched from App Store 'Purchased History' in their POV. Failure to provide this will result in no placement points.",
      },
      {
        title: "Random Verification",
        body: "Management may request any player's POV or call all 4 players on Discord within 24-36 hours of the match. Non-compliance may lead to bans and point forfeiture.",
      },
    ],
  },
  {
    title: "Points & Tie-Breakers",
    icon: Award,
    rules: [
      {
        title: "Points System",
        body: "",
      },
      {
        title: "Hacker Compensation",
        body: "If a confirmed hacker wipes your whole team, a compensation of 6 points will be awarded.",
      },
      {
        title: "Tie-Breaker Hierarchy",
        body: "Ties are resolved by: (1) Recent match WWCD, (2) Cumulative placement points, (3) Total kills, (4) Higher placement in the second match if still tied.",
      },
    ],
  },
  {
    title: "Match Day & Slots",
    icon: Clock,
    rules: [
      {
        title: "Room Entry",
        body: "All players must join the room at least 5 minutes before start. Organizers are not responsible for random players occupying your slot after the match starts.",
      },
      {
        title: "No Refunds",
        body: "No refunds will be issued if you fail to join the match on time or are kicked for rule violations.",
      },
    ],
  },
  {
    title: "Miscellaneous",
    icon: FileText,
    rules: [
      {
        title: "Screenshots Required",
        body: "Screenshots of final match results are compulsory. Without screenshots, placement or kill points will not be awarded.",
      },
      {
        title: "Prize Eligibility",
        body: "Prize money is awarded only to teams that provide full unedited recordings with audio. iOS users must include purchase history in POV.",
      },
      {
        title: "Free Slot Validity",
        body: "Free slots won (e.g., from placing 4th) are valid for a maximum of 3 days.",
      },
      {
        title: "Final Decision",
        body: "Organizers' decisions are final. Failure to follow rules forfeits prize claims.",
      },
    ],
  },
];

export default function RulesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="mb-12 text-center">
        <h1 className="text-3xl font-bold text-brand sm:text-4xl">
          Official Rules & Regulations
        </h1>
        <p className="mt-2 text-zinc-400">
          Make sure your squad understands all points. Ignorance of rules will
          not prevent disqualification.
        </p>
      </div>

      <div className="space-y-8">
        {ruleSections.map((section) => {
          const Icon = section.icon;
          return (
            <div key={section.title} className="space-y-4">
              <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
                <Icon className="h-5 w-5 text-brand" />
                <h2 className="text-lg font-bold text-white uppercase tracking-wider">
                  {section.title}
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {section.rules.map((rule) => (
                  <Card
                    key={rule.title}
                    className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition"
                  >
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-semibold text-zinc-200">
                        {rule.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {rule.title === "Points System" ? (
                        <div className="text-xs text-zinc-400 leading-relaxed">
                          <div className="overflow-auto">
                            <table className="w-full table-auto text-left text-sm">
                              <thead>
                                <tr>
                                  <th className="py-2 pr-4">Position</th>
                                  <th className="py-2">Points</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td className="py-1 pr-4">1st</td>
                                  <td className="py-1">10</td>
                                </tr>
                                <tr>
                                  <td className="py-1 pr-4">2nd</td>
                                  <td className="py-1">6</td>
                                </tr>
                                <tr>
                                  <td className="py-1 pr-4">3rd</td>
                                  <td className="py-1">5</td>
                                </tr>
                                <tr>
                                  <td className="py-1 pr-4">4th</td>
                                  <td className="py-1">4</td>
                                </tr>
                                <tr>
                                  <td className="py-1 pr-4">5th</td>
                                  <td className="py-1">3</td>
                                </tr>
                                <tr>
                                  <td className="py-1 pr-4">6th</td>
                                  <td className="py-1">2</td>
                                </tr>
                                <tr>
                                  <td className="py-1 pr-4">7th</td>
                                  <td className="py-1">1</td>
                                </tr>
                                <tr>
                                  <td className="py-1 pr-4">8th</td>
                                  <td className="py-1">1</td>
                                </tr>
                                <tr className="border-t border-zinc-800">
                                  <td className="py-2 pr-4">Per Kill</td>
                                  <td className="py-2">1 point</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                          <p className="mt-2 text-xs text-zinc-400">
                            Match points = placement points + kill points (1 per
                            kill). Tournament points = sum of match points
                            across rounds.
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          {rule.body}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
