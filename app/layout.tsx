import type { Metadata } from "next";
import { Inter, Oswald } from "next/font/google";
import { SiteLayoutWrapper } from "@/components/layout/site-layout-wrapper";
import { headers } from "next/headers";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin"],
  display: "swap",
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.skullbreaker.in"),
  alternates: {
    canonical: "/",
  },
  title: "SkullBreaker Esports",
  description:
    "The premier esports organization and tournament platform. Professional rosters, high-stakes tournaments, and a thriving community.",
  keywords: [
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
    "Esports Platform"
  ],
  icons: {
    icon: [
      { url: "/SkullBreaker.webp", sizes: "512x512", type: "image/webp" },
      { url: "/SB.webp?v=2", sizes: "16x16 32x32 48x48", type: "image/webp" },
    ],
    shortcut: "/SB.webp?v=2",
    apple: "/SkullBreaker.webp",
  },
  verification: {
    google: "UBhSzVqcQlRDH5LCOqPImXNlJTU9rsuwqSsmF30HmOI",
    yandex: "6d95268ad266e799",
  },
  openGraph: {
    title: "SkullBreaker Esports",
    description:
      "The premier esports organization and tournament platform. Professional rosters, high-stakes tournaments, and a thriving community.",
    url: "https://www.skullbreaker.in",
    siteName: "SkullBreaker Esports",
    images: [
      {
        url: "/SkullBreaker.webp",
        width: 512,
        height: 512,
        alt: "SkullBreaker Logo",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SkullBreaker Esports",
    description:
      "The premier esports organization and tournament platform. Professional rosters, high-stakes tournaments, and a thriving community.",
    images: ["/SkullBreaker.webp"],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headersList = await headers();
  const host = headersList.get("host") || "";
  const isAdminDomain = host === "admin.skullbreaker.in" || host.startsWith("admin.");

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
      className={`${inter.variable} ${oswald.variable} dark h-full`}
    >
      <body className="min-h-full flex flex-col text-zinc-100 font-sans selection:bg-brand/30 selection:text-brand-hover antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <SiteLayoutWrapper isAdminDomain={isAdminDomain}>
          <main className="flex-1">{children}</main>
        </SiteLayoutWrapper>
      </body>
    </html>
  );
}
