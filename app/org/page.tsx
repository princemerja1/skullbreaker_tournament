import { Metadata } from "next";
import { OrgHubClient } from "@/components/org-hub/org-hub-client";

export const metadata: Metadata = {
  metadataBase: new URL("https://org.skullbreaker.in"),
  title: "SkullBreaker for Organizations • White-Label Esports Tournament Platform & SaaS",
  description:
    "Launch your branded esports tournament portal in minutes. Dedicated organization subdomain, 100% direct UPI payments (0% commission), automated brackets, dynamic OBS live stream overlays, anti-cheat enforcement, and pay-as-you-go prepaid tournament passes.",
  keywords: [
    "esports tournament software",
    "white label esports platform",
    "host BGMI tournaments",
    "host Free Fire tournaments",
    "Valorant tournament manager",
    "esports SaaS India",
    "tournament bracket generator",
    "automated points table",
    "OBS stream overlays esports",
    "direct UPI tournament payment",
    "prepaid tournament passes",
    "custom esports subdomain",
    "SkullBreaker Organizations",
  ],
  authors: [{ name: "SkullBreaker Esports Infrastructure", url: "https://org.skullbreaker.in" }],
  creator: "SkullBreaker Esports",
  publisher: "SkullBreaker Esports",
  alternates: {
    canonical: "https://org.skullbreaker.in",
    languages: {
      "en-IN": "https://org.skullbreaker.in",
      "en-US": "https://org.skullbreaker.in",
    },
  },
  openGraph: {
    title: "SkullBreaker for Organizations • White-Label Esports Tournament Platform",
    description:
      "Launch your branded esports portal. 100% Direct UPI payments, automated points tables, live OBS animated graphics, and prepaid tournament passes.",
    url: "https://org.skullbreaker.in",
    siteName: "SkullBreaker for Organizations",
    images: [
      {
        url: "https://www.skullbreaker.in/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "SkullBreaker for Organizations - Esports Tournament Infrastructure",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SkullBreaker for Organizations • White-Label Esports Platform",
    description:
      "Host BGMI, Free Fire & Valorant tournaments with 100% direct UPI payments and dynamic OBS stream overlays.",
    creator: "@skullbreaker_in",
    images: ["https://www.skullbreaker.in/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  category: "technology",
};

export const dynamic = "force-dynamic";

export default function OrgHubPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "name": "SkullBreaker for Organizations",
        "applicationCategory": "BusinessApplication, GameApplication",
        "operatingSystem": "Cloud / Web Browser",
        "description":
          "White-label esports tournament management platform for gaming organizations, colleges, and event creators. Complete with custom subdomains, direct UPI collections, automated points tables, and live OBS broadcast overlays.",
        "url": "https://org.skullbreaker.in",
        "offers": {
          "@type": "AggregateOffer",
          "priceCurrency": "INR",
          "lowPrice": "999",
          "highPrice": "3999",
          "offerCount": "4",
          "offers": [
            {
              "@type": "Offer",
              "name": "Starter Pass",
              "price": "999",
              "priceCurrency": "INR",
              "description": "2 Tournament Credits, custom branding, 100% direct UPI, automated points table.",
            },
            {
              "@type": "Offer",
              "name": "Pro Series Pack",
              "price": "2199",
              "priceCurrency": "INR",
              "description": "5 Tournament Credits, live OBS stream overlays, automated standings, priority support.",
            },
            {
              "@type": "Offer",
              "name": "Elite League Pass",
              "price": "3999",
              "priceCurrency": "INR",
              "description": "10 Tournament Credits, custom domain support, full broadcast overlays, staff roles.",
            },
            {
              "@type": "Offer",
              "name": "Custom Enterprise",
              "price": "0",
              "priceCurrency": "INR",
              "description": "Tailored credits volume, custom domain support, bespoke OBS themes, dedicated SLA.",
            },
          ],
        },
        "featureList": [
          "Dedicated Custom Subdomain (e.g. yourbrand.skullbreaker.in)",
          "100% Direct UPI Payment Collection with 0% Platform Commission",
          "Automated BGMI and Free Fire Points Standings Calculator",
          "Animated OBS Live Broadcast Overlay Graphics",
          "Platform Anti-Cheat & Global Blacklist Enforcement",
          "Pay-as-you-go Prepaid Tournament Passes",
        ],
      },
      {
        "@type": "Organization",
        "name": "SkullBreaker Esports",
        "url": "https://www.skullbreaker.in",
        "logo": "https://www.skullbreaker.in/logo.png",
        "sameAs": [
          "https://instagram.com/skullbreaker_esports",
          "https://youtube.com/@skullbreaker_esports",
          "https://discord.gg/skullbreaker",
        ],
      },
      {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "How do the prepaid credits work?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "1 credit equals 1 tournament hosted on your branded portal. Credits never expire and you can top up anytime with UPI Scan & Pay. If you delete a tournament before it starts, your credit is immediately refunded.",
            },
          },
          {
            "@type": "Question",
            "name": "Do you take commission on entry fees?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Zero commission. 100% of player entry fees go straight into your own UPI ID (PhonePe, GPay, Paytm, BHIM, Bank).",
            },
          },
          {
            "@type": "Question",
            "name": "Can I use our own rulebook, terms, and anti-cheat policies?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes! You can choose to use SkullBreaker's official esports rules or upload your organization's custom rulebooks and fair-play policies.",
            },
          },
          {
            "@type": "Question",
            "name": "How do OBS overlays connect to our live stream?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Each tournament generates unique animated browser source URLs for Standings, Match Results, MVP Fraggers, and Schedule. Simply paste the link into OBS Studio or Streamlabs as a Browser Source.",
            },
          },
          {
            "@type": "Question",
            "name": "What happens if a tournament is cancelled?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "If you delete an upcoming tournament before matches are scheduled, the tournament credit is automatically returned to your organization's wallet ledger.",
            },
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <OrgHubClient />
    </>
  );
}
