import { branding } from "@/config/branding";
import type { Metadata } from "next";
import { SiteLayoutWrapper } from "@/components/layout/site-layout-wrapper";
import { AuthProvider } from "@/contexts/auth-context";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

// Locally bundled / system font fallback definitions (offline build safe)
const inter = { variable: "font-sans" };
const oswald = { variable: "font-heading" };


export const metadata: Metadata = {
  metadataBase: new URL(branding.urls.appUrl),
  alternates: {
    canonical: "/",
  },
  title: branding.appName,
  description: branding.description,
  keywords: [
    "CHARUSAT",
    "CHARUSAT University",
    "Charotar University of Science and Technology",
    "SPOURAL",
    "CHARUSAT SPOURAL",
    "SPOURAL Esports",
    "CHARUSAT Esports",
    "CHARUSAT Gaming",
    "Changa Esports",
    "College Esports India",
    "University Esports Championship",
    "Esports India",
    "Esports Tournaments",
    "BGMI Tournaments",
    "Valorant Tournaments",
    "Free Fire Tournaments",
    "Campus Gaming Community",
    "Esports Platform",
    "SPOURAL Championship",
    "SPOURAL BGMI",
    "SPOURAL Valorant",
    "SPOURAL Free Fire",
    "CSPIT Esports",
    "DEPSTAR Esports",
    "CMPICA Esports",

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
      { url: branding.assets.logoSquareUrl, type: "image/svg+xml" },
      { url: branding.assets.faviconUrl, sizes: "any" },
    ],
    shortcut: branding.assets.logoSquareUrl,
    apple: branding.assets.logoSquareUrl,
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
    "name": branding.appName,
    "alternateName": ["CHARUSAT SPOURAL", "SPOURAL Esports", "CHARUSAT Esports", "SPOURAL"],
    "url": branding.urls.appUrl,
    "logo": `${branding.urls.appUrl.replace(/\/$/, "")}${branding.assets.logoUrl}`,
    "sameAs": [
      branding.urls.youtubeUrl,
      branding.urls.instagramUrl,
      branding.urls.twitterUrl,
    ].filter(Boolean),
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
        </AuthProvider>
      </body>
    </html>
  );
}
