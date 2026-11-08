import { branding } from "@/config/branding";
import { Card, CardContent } from "@/components/ui/card";
import { Crosshair } from "lucide-react";

export const metadata = {
  title: "Fair Play & Anti-Cheat | ${branding.appName}",
  alternates: {
    canonical: "/fairplay",
  },
};

export default function FairPlayPage() {
  return (
    <div className="hero-gradient grid-pattern relative min-h-screen pt-16 sm:pt-24 pb-16">
      <div className="mx-auto max-w-4xl px-4 relative z-10">
        <div className="mb-12 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-400 tracking-wider uppercase mb-6">
            <Crosshair className="h-4 w-4" />
            Competitive Integrity
          </div>
          <h1 className="text-5xl sm:text-7xl font-teko uppercase tracking-widest text-white mb-4 drop-shadow-lg">
            Fair Play <span className="text-red-500">Policy</span>
          </h1>
          <p className="text-zinc-400 font-mono text-sm tracking-widest uppercase">
            Zero Tolerance for Cheating
          </p>
        </div>

        <Card className="bgmi-metallic-card border-red-900/30">
          <CardContent className="p-6 sm:p-12 space-y-10 text-zinc-300 text-sm sm:text-base leading-relaxed">
            
            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-red-400 mb-3 flex items-center gap-2">
                <span className="text-white/20">01.</span> Anti-Cheat & Device Guidelines
              </h3>
              <p>
                ${branding.appName} maintains a strict zero-tolerance policy against any form of cheating. The use of third-party software, GFX tools that modify game files, aimbots, wallhacks, iPads/tablets (iPads and tablets are strictly prohibited; only mobile phone / smartphone gameplay is allowed), or any unauthorized hardware (like emulators) will result in an immediate and permanent ban.
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-red-400 mb-3 flex items-center gap-2">
                <span className="text-white/20">02.</span> No Collusion or Teaming
              </h3>
              <p>
                Teams must play to win at all times. Collusion, teaming up with enemy squads, intentionally dropping items for enemies, or match-fixing is strictly forbidden. Any team caught coordinating with opponents will be disqualified immediately without refund.
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-red-400 mb-3 flex items-center gap-2">
                <span className="text-white/20">03.</span> Account Sharing & Ringing
              </h3>
              <p>
                Players must play on their registered, official game accounts. Account sharing or allowing an unregistered player to play on your behalf (ringing) is illegal. The IGN of the player in the lobby must exactly match the IGN submitted during registration.
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-red-400 mb-3 flex items-center gap-2">
                <span className="text-white/20">04.</span> Bug Exploits
              </h3>
              <p>
                Abusing known in-game bugs or glitches to gain an unfair advantage (e.g., shooting through solid walls, glitching inside textures, abusing vehicle mechanics) is strictly prohibited and will lead to point deductions or disqualification.
              </p>
            </div>

            <div className="bg-zinc-900/40 p-6 rounded-2xl border border-zinc-800">
              <h3 className="text-2xl font-teko uppercase tracking-wider text-brand mb-3 flex items-center gap-2">
                <span className="text-white/20">05.</span> POV Recording Requirement
              </h3>
              <p className="text-zinc-400">
                If a team's performance is flagged as highly suspicious by admins or reported by multiple opponents with valid proof, the team may be required to submit their POV (Point of View) recordings. Players must be prepared to screen record their gameplay with audio. Failure to provide POV upon admin request will result in immediate disqualification.
              </p>
            </div>
            
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
