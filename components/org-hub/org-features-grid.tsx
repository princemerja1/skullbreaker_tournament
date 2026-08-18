import {
  Globe,
  IndianRupee,
  Tv,
  ShieldCheck,
  FileText,
  Users,
  Palette,
  CheckCircle,
} from "lucide-react";

const FEATURES = [
  {
    icon: Globe,
    title: "Dedicated Custom Subdomain",
    desc: "Get your own branded tournament portal at yourname.skullbreaker.in with personalized logos, themes, and social links.",
    tag: "White-Label",
  },
  {
    icon: IndianRupee,
    title: "Direct UPI & QR Collection",
    desc: "100% of player entry fees go directly to your organization's Google Pay / PhonePe / Paytm UPI. No platform escrow holding your funds.",
    tag: "Direct Cashflow",
  },
  {
    icon: Tv,
    title: "Broadcast-Ready OBS Overlays",
    desc: "Animated live match scoreboards, dynamic leaderboards, kill trackers, and stream overlays ready for YouTube and Twitch broadcasts.",
    tag: "Stream Tech",
  },
  {
    icon: ShieldCheck,
    title: "Anti-Cheat & Blacklist Engine",
    desc: "Integrated player verification, device restriction checks, and platform-wide blacklist enforcement to ensure competitive integrity.",
    tag: "Fair Play",
  },
  {
    icon: FileText,
    title: "Customizable Rulebooks & Policies",
    desc: "Use SkullBreaker's default policies or write your own custom tournament rules, fair play terms, and refund policies in markdown.",
    tag: "Compliance",
  },
  {
    icon: Users,
    title: "Self-Service Admin & Staff Roles",
    desc: "Invite moderators and match organizers with role-based permissions (Org Owner, Org Admin, Org Moderator) and audit logging.",
    tag: "Team Management",
  },
];

export function OrgFeaturesGrid() {
  return (
    <section className="py-16 px-4 max-w-7xl mx-auto font-sans">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <h2 className="text-xs font-bold text-brand uppercase tracking-widest font-mono mb-2">
          Enterprise Esports Engine
        </h2>
        <h3 className="text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white">
          Everything You Need to Host Pro Leagues
        </h3>
        <p className="text-zinc-400 text-sm mt-2">
          Eliminate manual Google Forms, WhatsApp chaos, and payment tracking spreadsheets.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {FEATURES.map((f, i) => {
          const Icon = f.icon;
          return (
            <div
              key={i}
              className="glass-card p-6 md:p-8 rounded-xl border border-zinc-800 hover:border-zinc-700 transition-all group relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="h-12 w-12 rounded-xl bg-brand/10 border border-brand/30 flex items-center justify-center text-brand group-hover:scale-110 transition-transform">
                  <Icon className="h-6 w-6" />
                </div>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded font-bold bg-zinc-900 text-zinc-400 border border-zinc-800">
                  {f.tag}
                </span>
              </div>

              <h4 className="text-lg font-bold text-white uppercase tracking-wider mb-2">
                {f.title}
              </h4>
              <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                {f.desc}
              </p>
            </div>
          );
        })}
      </div>

      {/* WhatsApp Concierge Banner */}
      <div className="mt-12 p-6 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/30 via-zinc-950 to-zinc-950 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="space-y-1 text-center md:text-left">
          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Dedicated Org Concierge
          </span>
          <h4 className="text-base font-bold text-white uppercase tracking-wider">
            Need customized league features, live demo, or multi-game setup?
          </h4>
          <p className="text-xs text-zinc-400 font-sans">
            Chat directly with our esports infrastructure engineering team on WhatsApp: <strong className="text-emerald-400 font-mono">+91 9724768500</strong>
          </p>
        </div>

        <a
          href="https://wa.me/919724768500?text=Hi%20SkullBreaker,%20I%20am%20exploring%20organization%20features%20and%20want%20to%20know%20more."
          target="_blank"
          rel="noopener noreferrer"
          className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider transition-colors shrink-0 shadow-lg shadow-emerald-600/20 inline-flex items-center gap-2"
        >
          <span>Chat on WhatsApp</span>
        </a>
      </div>
    </section>
  );
}
