import { branding } from "@/config/branding";
import type { Metadata } from "next";
import { SiteLayoutWrapper } from "@/components/layout/site-layout-wrapper";
import { AuthProvider } from "@/contexts/auth-context";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import { PwaInstallPrompt } from "@/components/pwa/pwa-install-prompt";
import { PwaNotificationSubscriber } from "@/components/pwa/pwa-notification-subscriber";
import "./globals.css";

// Locally bundled / system font fallback definitions (offline build safe)
const inter = { variable: "font-sans" };
const oswald = { variable: "font-heading" };


export const metadata: Metadata = {
  metadataBase: new URL(branding.urls.appUrl),
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: branding.shortName,
  },
  alternates: {
    canonical: "/",
  },
  title: branding.appName,
  description: branding.description,
  keywords: [
    "Skull Break",
    "Skull Breaker",
    "SkullBreaker",
    "Skullbreak",
    "SkullBreaker Esports",
    "SKB Esports",
    "SKB",
    "SB Esports",
    "SB",
    "Esports India",
    "Esports Tournaments",
    "BGMI Tournaments",
    "Valorant Tournaments",
    "Gaming Organization",
    "Esports Rosters",
    "Content Creators",
    "Gaming Community",
    "Esports Platform",
    "SkullBreaker Official",
    "Official SkullBreaker",
    "SkullBreaker Gaming Platform",
    "SkullBreaker Esports India",
    "SkullBreaker Community India",
    "SkullBreaker Arena India",
    "Play on SkullBreaker",
    "SkullBreaker Hub",
    "SkullBreaker League",
    "SkullBreaker Championship",
    "SkullBreaker Cup",
    "SkullBreaker Series",
    "SkullBreaker Masters",
    "SkullBreaker Pro League",
    "SkullBreaker Open",
    "SkullBreaker Invitational",

    // Tournament Types
    "Esports Cup",
    "Gaming Cup",
    "Gaming League",
    "Gaming Championship",
    "National Esports Tournament",
    "Regional Esports Tournament",
    "Open Tournament",
    "Invitational Tournament",
    "Knockout Tournament",
    "League Tournament",
    "Weekend Tournament",
    "Monthly Tournament",
    "Community Tournament",
    "Amateur Esports",
    "Semi Professional Esports",
    "Professional Esports Tournament",

    // Registration
    "Tournament Sign Up",
    "Register Team",
    "Register Squad",
    "Gaming Registration",
    "Esports Registration Portal",
    "Tournament Entry",
    "Tournament Entry Fee",
    "Online Tournament Platform",
    "Gaming Match Registration",

    // BGMI
    "BGMI Scrim Room",
    "BGMI Custom Match",
    "BGMI Competitive Scene",
    "BGMI Esports India",
    "BGMI League",
    "BGMI Championship",
    "BGMI Cup",
    "BGMI Weekly Tournament",
    "BGMI Daily Tournament",
    "BGMI Open Tournament",
    "BGMI Cash Prize",
    "BGMI Prize Pool",
    "BGMI Squad Tournament",
    "BGMI Competitive Platform",
    "BGMI Match Schedule",

    // Valorant
    "Valorant Scrim",
    "Valorant League",
    "Valorant Championship",
    "Valorant Cup",
    "Valorant Match Registration",
    "Valorant Cash Tournament",
    "Valorant Open Tournament",
    "Valorant India Community",

    // Free Fire
    "Free Fire League",
    "Free Fire Championship",
    "Free Fire Community",
    "Free Fire Cash Tournament",
    "Free Fire Open Tournament",

    // Other Games
    "PUBG Tournament India",
    "Counter Strike 2 Tournament",
    "CS2 India",
    "Rocket League Tournament",
    "Rainbow Six Siege Tournament",
    "Overwatch Tournament",
    "Dota 2 Tournament",
    "League of Legends Tournament",
    "EA FC Tournament",
    "FIFA Tournament",
    "Chess Esports",
    "Brawl Stars Tournament",
    "Clash Royale Tournament",

    // Community
    "Gaming Discord Server",
    "Indian Gaming Discord",
    "Gaming Clan India",
    "Esports Clan",
    "Gaming Squad",
    "Gaming Team Recruitment",
    "Esports Recruitment",
    "Gaming Networking",
    "Gaming Events India",
    "Gaming Meetups",
    "Gaming Academy",
    "Competitive Gaming India",

    // Content
    "Gaming Highlights",
    "Esports Highlights",
    "Tournament Highlights",
    "Gaming Clips",
    "Gaming Livestream",
    "Esports Livestream",
    "Gaming Videos",
    "Gaming Content",
    "Gaming Creator Platform",
    "Gaming News India",

    // Search Intent
    "Best BGMI Tournament",
    "Best Valorant Tournament",
    "Best Gaming Tournament",
    "Best Esports Website",
    "Best Gaming Platform",
    "Play Competitive BGMI",
    "Play Competitive Valorant",
    "Competitive Mobile Gaming",
    "Competitive PC Gaming",
    "Online Gaming League",
    "India Esports League",
    "India Gaming League",
    "Gaming Prize Money",
    "Cash Prize Gaming",
    "Win Cash Gaming Tournament",
    "Esports Cash Prize",
    "Gaming Competition India",
    "Gaming Tournament India",
    "Indian Gaming Tournaments",
    "Indian Esports Platform",
    "Gaming Event Organizer",
    "Esports Organizer",
    "Esports Management",
    "Gaming Management Platform",
    "Tournament Management System",
    "Gaming Tournament Software",
    "Esports Match Management",
    "Tournament Dashboard",
    "Tournament Leaderboard",
    "Gaming Leaderboard",
    "Live Tournament Results",
    "Tournament Rankings",
    "Gaming Rankings",
    "Esports Rankings",
    "Gaming Statistics",
    "Tournament Schedule",
    "Gaming Fixtures",
    "Gaming Match Results",
    "Tournament Bracket",
    "Esports Bracket",
    "Gaming Bracket",
    "Gaming Matchmaking",
    "Competitive Matchmaking"
  ],
  icons: {
    icon: [
      { url: branding.assets.logoUrl, sizes: "512x512", type: "image/webp" },
      { url: branding.assets.logoSquareUrl, sizes: "16x16 32x32 48x48", type: "image/webp" },
    ],
    shortcut: branding.assets.logoSquareUrl,
    apple: branding.assets.logoUrl,
  },
  verification: {
    google: "UBhSzVqcQlRDH5LCOqPImXNlJTU9rsuwqSsmF30HmOI",
    yandex: "6d95268ad266e799",
    other: {
      "strix-verification": "strix-verify-2145baae88101b28f2e783b64b8ade6e",
    },
  },
  openGraph: {
    title: branding.appName,
    description: branding.description,
    url: branding.urls.appUrl,
    siteName: branding.appName,
    images: [
      {
        url: branding.assets.logoUrl,
        width: 512,
        height: 512,
        alt: `${branding.appName} Logo`,
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: branding.appName,
    description: branding.description,
    images: [branding.assets.logoUrl],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#07080a",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "SkullBreaker Esports",
    "alternateName": ["SKB Esports", "SKB", "SkullBreaker", "SB Esports", "SB", "Skullbreak"],
    "url": "https://www.skullbreaker.in",
    "logo": "https://www.skullbreaker.in/SkullBreaker.webp",
    "sameAs": [
      "https://youtube.com/@5kullbreaker",
      "https://www.instagram.com/skullbreakerrv",
      "https://discord.gg/EM9Unap9gZ"
    ]
  };

  return (
    <html
      lang="en"
      className={`font-sans dark h-full`}
    >
      <head>
        {/* TCP/TLS Connection Warm-up and DNS Prefetching */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://img.youtube.com" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        {process.env.NEXT_PUBLIC_SUPABASE_URL && (
          <>
            <link rel="preconnect" href={process.env.NEXT_PUBLIC_SUPABASE_URL} crossOrigin="anonymous" />
            <link rel="dns-prefetch" href={process.env.NEXT_PUBLIC_SUPABASE_URL} />
          </>
        )}
      </head>
      <body className="min-h-full flex flex-col text-zinc-100 font-sans selection:bg-brand/30 selection:text-brand-hover antialiased">
        <SpeedInsights/>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <AuthProvider>
          <SiteLayoutWrapper>
            <main className="flex-1">{children}</main>
          </SiteLayoutWrapper>
          <PwaInstallPrompt />
          <ServiceWorkerRegister />
          <PwaNotificationSubscriber />
        </AuthProvider>
      </body>
    </html>
  );
}
