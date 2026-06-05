import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Shield, Video, Award, Clock, FileText } from "lucide-react";

const ruleSections = [
  {
    title: "Verification & ID Requirements",
    icon: Shield,
    rules: [
      {
        title: "Deathcam & POV Mandatory",
        body: "Both Deathcam and POV recordings are strictly compulsory. Without both, organizers will not investigate any allegations of cheating or rule breaks.",
      },
      {
        title: "Level 40+ Only",
        body: "All players must be level 40 or above. Low-level accounts (including exactly level 40) will be kicked from the room. No exceptions or DM requests regarding kicks will be resolved within 3 minutes of the match start time. If a slot stealer is present, wait in slots 1 or 2 and DM organizers 3 minutes prior.",
      },
      {
        title: "Result Screenshots",
        body: "Screenshots of the final match results are compulsory. No placement points (PP) or kill points will be credited without screenshot verification.",
      },
    ],
  },
  {
    title: "Gameplay & Bans",
    icon: AlertTriangle,
    rules: [
      {
        title: "No Emergency Pickups",
        body: "Emergency Pickups and custom backpacks are not allowed. If used, the team receives 0 points, and affected opposing teams may receive up to 10 grace points.",
      },
      {
        title: "No Self-Revive Kits",
        body: "Using a self-revive kit leads to immediate disqualification for the current match. No compensation will be given to other squads killed by self-revived players.",
      },
      {
        title: "Auto-Revive & Solo Ban",
        body: "Auto-revive rewards 0 points. Playing as a solo player is strictly prohibited and results in disqualification.",
      },
    ],
  },
  {
    title: "POV & Recordings",
    icon: Video,
    rules: [
      {
        title: "Whole Gameplay Capture",
        body: "All 4 players must record their entire match with sound. You must show your active background applications at least three times during the match, and once immediately after WWCD or elimination. Unedited, uncropped video must be ready to upload.",
      },
      {
        title: "iOS Purchase History Check",
        body: "Prize money is reserved only for teams that provide full recordings. iOS users must show their game being launched from App Store 'Purchased History' inside their POV, or they will receive 0 placement points.",
      },
      {
        title: "Random POV Requests",
        body: "Organizers have the right to inspect any player's POV or summon all 4 players to a Discord call within 2 to 3 hours of the match. Failing to comply leads to a ban and point forfeiture.",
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
        body: "If your squad is entirely wiped out by a confirmed hacker, a 6-point compensation will be credited to your team.",
      },
      {
        title: "Tie-Breaker Hierarchy",
        body: "Ties between teams are resolved using the following order: (1) Recent match WWCD, (2) Cumulative Placement Points, (3) Total Kills. If still tied, the team with the higher placement in the second match will take priority.",
      },
    ],
  },
  {
    title: "Match Day & Slots",
    icon: Clock,
    rules: [
      {
        title: "Early Room Entry",
        body: "All players must join the custom room at least 5 minutes before the start time. Organizers are not responsible for slot scammers occupying slots once the match begins.",
      },
      {
        title: "Timeouts & Missing Players",
        body: "Management is not responsible for random players entering slots or players failing to join due to last-second issues at start time.",
      },
    ],
  },
  {
    title: "Refunds & Slot Validity",
    icon: FileText,
    rules: [
      {
        title: "No Refunds",
        body: "No refunds are issued if you fail to join the room on time or get kicked for failing requirements.",
      },
      {
        title: "Free Slot Validity",
        body: "Free slots won from placing 4th are valid for a maximum of 3 days.",
      },
      {
        title: "Final Decision",
        body: "Failing to follow any rules forfeits all prize claims. In all disputes, the organizers' final decision is absolute.",
      },
    ],
  },
];

export default function RulesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="mb-12 text-center">
        <h1 className="text-3xl font-bold text-brand sm:text-4xl">Official Rules & Regulations</h1>
        <p className="mt-2 text-zinc-400">
          Make sure your squad understands all points. Ignorance of rules will not prevent disqualification.
        </p>
      </div>

      <div className="space-y-8">
        {ruleSections.map((section) => {
          const Icon = section.icon;
          return (
            <div key={section.title} className="space-y-4">
              <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2">
                <Icon className="h-5 w-5 text-brand" />
                <h2 className="text-lg font-bold text-white uppercase tracking-wider">{section.title}</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {section.rules.map((rule) => (
                  <Card key={rule.title} className="border-zinc-800 bg-zinc-950/40 hover:border-brand/40 transition">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-semibold text-zinc-200">{rule.title}</CardTitle>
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
                                <tr><td className="py-1 pr-4">1st</td><td className="py-1">10</td></tr>
                                <tr><td className="py-1 pr-4">2nd</td><td className="py-1">6</td></tr>
                                <tr><td className="py-1 pr-4">3rd</td><td className="py-1">5</td></tr>
                                <tr><td className="py-1 pr-4">4th</td><td className="py-1">4</td></tr>
                                <tr><td className="py-1 pr-4">5th</td><td className="py-1">3</td></tr>
                                <tr><td className="py-1 pr-4">6th</td><td className="py-1">2</td></tr>
                                <tr><td className="py-1 pr-4">7th</td><td className="py-1">1</td></tr>
                                <tr><td className="py-1 pr-4">8th</td><td className="py-1">1</td></tr>
                                <tr className="border-t border-zinc-800"><td className="py-2 pr-4">Per Kill</td><td className="py-2">1 point</td></tr>
                              </tbody>
                            </table>
                          </div>
                          <p className="mt-2 text-xs text-zinc-400">Match points = placement points + kill points (1 per kill). Tournament points = sum of match points across rounds.</p>
                        </div>
                      ) : (
                        <p className="text-xs text-zinc-400 leading-relaxed">{rule.body}</p>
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

