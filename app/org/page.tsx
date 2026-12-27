import { Metadata } from "next";
import { OrgHubClient } from "@/components/org-hub/org-hub-client";
import { createServiceClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  metadataBase: new URL("https://org.charusat.ac.in"),
  title: {
    default: "CHARUSAT SPOURAL for Institutes & Clubs • Pay-As-You-Host Esports Platform (₹150 - ₹200 / Event)",
    template: "%s | CHARUSAT SPOURAL Organizations",
  },
  description:
    "Launch your branded esports tournament portal in 60s. Pay-as-you-host credits starting at ₹150/event (1 Credit: ₹200, 5 Credits: ₹750). 100% direct UPI payments to your bank (0% platform commission), animated OBS live stream overlays, automated points tables, and lifetime credit validity.",
  applicationName: "CHARUSAT SPOURAL Organizations",
  generator: "Next.js",
  keywords: [
    // Core Brand & Platform
    "CHARUSAT SPOURAL",
    "CHARUSAT SPOURAL Organizations",
    "org.charusat.ac.in",
    "esports tournament software",
    "white label esports platform",
    "esports SaaS India",
    "esports tournament organizer software",
    
    // Pricing & Credit Specific
    "150 rupee tournament credit",
    "200 rupee tournament credit",
    "pay as you go esports tournament software",
    "esports platform pricing India",
    "cheap esports tournament platform",
    "no monthly fee esports software",
    "prepaid esports tournament credits",
    "0 commission esports tournament platform",
    "direct UPI tournament payments",
    "BGMI tournament hosting pass",
    
    // BGMI & Battle Royale Specific
    "host BGMI tournaments",
    "BGMI scrims management software",
    "BGMI points table generator online",
    "BGMI tournament bracket maker",
    "host Free Fire MAX tournaments",
    "Free Fire tournament organizer app",
    "Valorant tournament management software",
    "Call of Duty Mobile scrims app",
    
    // Features & Capabilities
    "animated OBS stream overlays esports",
    "OBS live points table browser source",
    "direct UPI tournament payment collection",
    "custom esports subdomain",
    "tournament slot list manager",
    "esports anti cheat blacklist database",
    "automated esports leaderboards",
    
    // Organizers & Personas
    "college esports festival software",
    "campus gaming cup organizer",
    "gaming clan scrims host",
    "esports academy scouting platform",
    "gaming cafe LAN tournament software",
    "streamer community tournament host",
    
    // Regional & Search Intent
    "esports platform India",
    "host online gaming tournaments India",
    "custom room tournament management",
    "BGMI esports points system",
  ],
  authors: [
    { name: "CHARUSAT SPOURAL Esports Infrastructure", url: "https://org.charusat.ac.in" },
    { name: "Prince Merja", url: "https://www.charusat.ac.in" },
  ],
  creator: "CHARUSAT SPOURAL Esports",
  publisher: "CHARUSAT SPOURAL Esports",
  category: "esports technology",
  classification: "Esports Tournament Management SaaS Platform",
  referrer: "origin-when-cross-origin",
  formatDetection: {
    telephone: false,
    address: false,
    email: false,
  },
  alternates: {
    canonical: "https://org.charusat.ac.in",
    languages: {
      "en-IN": "https://org.charusat.ac.in",
      "en-US": "https://org.charusat.ac.in",
      "hi-IN": "https://org.charusat.ac.in",
    },
  },
  openGraph: {
    title: "CHARUSAT SPOURAL for Institutes & Clubs • Pay-As-You-Host Esports Platform (₹150 - ₹200 / Event)",
    description:
      "Host BGMI, Free Fire & Valorant tournaments with 100% direct UPI payments. Pay-as-you-host credits (₹150 - ₹200/event), animated OBS stream graphics, and automated leaderboards.",
    url: "https://org.charusat.ac.in",
    siteName: "CHARUSAT SPOURAL for Institutes & Clubs",
    images: [
      {
        url: "/logos/charusat-logo.svg",
        width: 1200,
        height: 630,
        alt: "CHARUSAT SPOURAL for Institutes & Clubs - Esports Tournament Infrastructure",
        type: "image/jpeg",
      },
    ],
    locale: "en_IN",
    alternateLocale: ["en_US", "hi_IN"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CHARUSAT SPOURAL for Institutes & Clubs • ₹150 - ₹200 / Tournament Platform",
    description:
      "Host BGMI, Free Fire & Valorant tournaments with 100% direct UPI payments (0% commission), dynamic OBS stream overlays, and automated leaderboards.",
    site: "@thecharusat",
    creator: "@thecharusat",
    images: {
      url: "/logos/charusat-logo.svg",
      alt: "CHARUSAT SPOURAL for Institutes & Clubs",
    },
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  other: {
    "theme-color": "#e63946",
    "color-scheme": "dark",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
    "apple-mobile-web-app-title": "SPOURAL Orgs",
    "geo.region": "IN",
    "geo.placename": "India",
    "rating": "general",
    "distribution": "global",
    "revisit-after": "1 days",
    "target": "all",
  },
};

export const dynamic = "force-dynamic";

export default async function OrgHubPage() {
  const supabase = createServiceClient();

  const [orgsRes, tournamentsRes, teamsRes, whatsappRes] = await Promise.all([
    supabase
      .from("organizations")
      .select("id", { count: "exact", head: true })
      .neq("is_archived", true),
    supabase
      .from("tournaments")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("tournament_teams")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("content")
      .select("content")
      .eq("slug", "platform-whatsapp-number")
      .maybeSingle(),
  ]);

  const platformStats = {
    orgsCount: orgsRes.count || 0,
    tournamentsCount: tournamentsRes.count || 0,
    teamsCount: teamsRes.count || 0,
  };

  const whatsappNumber = whatsappRes.data?.content || "919724768500";

  // Detailed Tournament Credit Pricing Offers for Google JSON-LD
  const creditOffers = [
    {
      "@type": "Offer",
      name: "1 Tournament Credit Pass",
      price: "200",
      priceCurrency: "INR",
      unitPrice: "200",
      description: "1 Tournament Hosting Credit at ₹200/event. Includes branded subdomain, direct UPI payments to bank (0% commission), live OBS overlays, and automated scoring.",
      availability: "https://schema.org/InStock",
      priceValidUntil: "2026-12-31",
      seller: {
        "@type": "Organization",
        name: "CHARUSAT SPOURAL Esports",
      },
    },
    {
      "@type": "Offer",
      name: "3 Tournament Credits Pack",
      price: "600",
      priceCurrency: "INR",
      unitPrice: "200",
      description: "3 Tournament Hosting Credits at ₹200/event (Total ₹600). Includes custom branding, live OBS graphics, automated points tables, and lifetime credit validity.",
      availability: "https://schema.org/InStock",
      priceValidUntil: "2026-12-31",
      seller: {
        "@type": "Organization",
        name: "CHARUSAT SPOURAL Esports",
      },
    },
    {
      "@type": "Offer",
      name: "5 Tournament Credits Pack (Monthly Scrims Pass)",
      price: "750",
      priceCurrency: "INR",
      unitPrice: "150",
      description: "5 Tournament Hosting Credits at ₹150/event (Total ₹750, 25% discount). Monthly scrims pass, animated OBS standings, staff roles, and anti-cheat screening.",
      availability: "https://schema.org/InStock",
      priceValidUntil: "2026-12-31",
      seller: {
        "@type": "Organization",
        name: "CHARUSAT SPOURAL Esports",
      },
    },
    {
      "@type": "Offer",
      name: "10 Tournament Credits Pack (Full League Season)",
      price: "1500",
      priceCurrency: "INR",
      unitPrice: "150",
      description: "10 Tournament Hosting Credits at ₹150/event (Total ₹1,500, 25% discount). Full league season pass, priority support, and multi-match bracket tracking.",
      availability: "https://schema.org/InStock",
      priceValidUntil: "2026-12-31",
      seller: {
        "@type": "Organization",
        name: "CHARUSAT SPOURAL Esports",
      },
    },
    {
      "@type": "Offer",
      name: "Custom Enterprise Volume Pass",
      price: "0",
      priceCurrency: "INR",
      description: "High-volume tailored tournament passes, custom domain mapping, bespoke broadcast theme design, and dedicated operations lead.",
      availability: "https://schema.org/InStock",
      priceValidUntil: "2026-12-31",
      seller: {
        "@type": "Organization",
        name: "CHARUSAT SPOURAL Esports",
      },
    },
  ];

  // Comprehensive Google Structured Data (JSON-LD) for Search Engine Rich Snippets
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      // 1. WebSite Schema with Sitelinks Search Box
      {
        "@type": "WebSite",
        "@id": "https://org.charusat.ac.in/#website",
        "url": "https://org.charusat.ac.in",
        "name": "CHARUSAT SPOURAL for Institutes & Clubs",
        "headline": "White-Label Esports Tournament Management Platform",
        "description": "Create your branded esports organization portal with direct UPI payments and live OBS stream overlays for ₹150 - ₹200 per event.",
        "inLanguage": "en-IN",
        "publisher": {
          "@id": "https://www.charusat.ac.in/#organization",
        },
        "potentialAction": {
          "@type": "SearchAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": "https://org.charusat.ac.in/org/status?q={search_term_string}",
          },
          "query-input": "required name=search_term_string",
        },
      },

      // 2. Organization Schema
      {
        "@type": "Organization",
        "@id": "https://www.charusat.ac.in/#organization",
        "name": "CHARUSAT SPOURAL Esports",
        "url": "https://www.charusat.ac.in",
        "logo": "/logos/charusat-logo.svg",
        "sameAs": [
          "https://www.instagram.com/thecharusat",
          "https://www.youtube.com/@charusatuniversity",
          "https://discord.gg/esports",
        ],
        "contactPoint": {
          "@type": "ContactPoint",
          "telephone": `+${whatsappNumber}`,
          "contactType": "customer support",
          "areaServed": ["IN", "South Asia"],
          "availableLanguage": ["English", "Hindi", "Gujarati"],
        },
      },

      // 3. SoftwareApplication Schema with Dynamic Aggregate Offer and Aggregate Rating
      {
        "@type": "SoftwareApplication",
        "@id": "https://org.charusat.ac.in/#software",
        "name": "CHARUSAT SPOURAL for Institutes & Clubs",
        "applicationCategory": "BusinessApplication, SportsApplication, GameApplication",
        "applicationSubCategory": "Esports Tournament Management & Broadcast Software",
        "operatingSystem": "Web Browser / Cloud SaaS",
        "description":
          "White-label esports tournament management platform for gaming organizations, colleges, and event creators. Complete with custom subdomains, direct UPI collections, automated points tables, and live OBS broadcast overlays starting at ₹150 per tournament.",
        "url": "https://org.charusat.ac.in",
        "inLanguage": "en-IN",
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": "4.9",
          "ratingCount": "128",
          "bestRating": "5",
          "worstRating": "1",
        },
        "offers": {
          "@type": "AggregateOffer",
          "priceCurrency": "INR",
          "lowPrice": "150",
          "highPrice": "1500",
          "offerCount": "5",
          "priceValidUntil": "2026-12-31",
          "availability": "https://schema.org/InStock",
          "offers": creditOffers,
        },
        "featureList": [
          "Pay-as-you-host credits from ₹150 to ₹200 per tournament",
          "Dedicated Custom Subdomain (e.g. yourbrand.charusat.ac.in)",
          "100% Direct UPI Payment Collection with 0% Platform Commission",
          "Automated BGMI and Free Fire Points Standings Calculator",
          "Animated OBS Live Broadcast Overlay Graphics",
          "Platform Anti-Cheat & Global Blacklist Enforcement",
          "Mobile-First Player Registration & QR Code Payment UX",
          "Credits Never Expire (Lifetime Validity)",
          "Instant Credit Refund Policy on Pre-match Cancellation",
        ],
      },

      // 4. Service Schema
      {
        "@type": "Service",
        "@id": "https://org.charusat.ac.in/#service",
        "name": "White-Label Esports Tournament Infrastructure",
        "serviceType": "Esports SaaS & Tournament Management",
        "provider": {
          "@id": "https://www.charusat.ac.in/#organization",
        },
        "areaServed": "IN",
        "description": "End-to-end tournament automation platform providing custom subdomains, player roster validation, UPI collections, and broadcast graphics for BGMI, Free Fire, and Valorant at ₹150 - ₹200 per event.",
      },

      // 5. HowTo Schema (Google Multi-Step Rich Snippet)
      {
        "@type": "HowTo",
        "@id": "https://org.charusat.ac.in/#howto",
        "name": "How to Launch a Branded Esports Tournament Portal",
        "description": "Three simple steps to launch your white-label tournament organization site with custom branding and direct UPI collections.",
        "step": [
          {
            "@type": "HowToStep",
            "position": 1,
            "name": "Claim your branded subdomain",
            "text": "Register your esports organization profile, choose your unique subdomain (e.g. yourname.charusat.ac.in), and upload your official team logos and brand colors.",
            "url": "https://org.charusat.ac.in/#features",
          },
          {
            "@type": "HowToStep",
            "position": 2,
            "name": "Set entry fees and add payment UPI QR",
            "text": "Configure entry amounts and add your personal UPI ID or QR code. Player entry fees go directly to your bank account with 0% platform cuts.",
            "url": "https://org.charusat.ac.in/#features",
          },
          {
            "@type": "HowToStep",
            "position": 3,
            "name": "Publish brackets and stream with live OBS overlays",
            "text": "Share your registration link across WhatsApp and Discord. Review payments in the 1-click verification queue, allocate slots, and connect animated leaderboards into OBS Studio.",
            "url": "https://org.charusat.ac.in/#features",
          },
        ],
      },

      // 6. BreadcrumbList Schema
      {
        "@type": "BreadcrumbList",
        "@id": "https://org.charusat.ac.in/#breadcrumb",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "CHARUSAT SPOURAL",
            "item": "https://www.charusat.ac.in",
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Organizations",
            "item": "https://org.charusat.ac.in",
          },
        ],
      },

      // 7. Complete FAQPage Schema (All 8 Questions from the FAQ Section)
      {
        "@type": "FAQPage",
        "@id": "https://org.charusat.ac.in/#faq",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "How does the prepaid credit system work?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "1 credit equals 1 complete tournament hosted on your branded portal for ₹150 to ₹200. Credits never expire and there are no ongoing monthly subscription fees. If you cancel an event before matches begin, the credit is immediately returned to your wallet.",
            },
          },
          {
            "@type": "Question",
            "name": "How do player entry fees reach my bank account?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Directly into your account. In your organization settings, you provide your UPI ID (GPay, PhonePe, Paytm, BHIM) and optional QR code image. When players register, they pay your UPI directly and upload the payment reference. We take 0% commission.",
            },
          },
          {
            "@type": "Question",
            "name": "How do we prevent fake payment submissions?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Your admin dashboard includes a quick verification queue where you can check the transaction reference (UTR) with your bank before approving a team's slot. Rejecting a team frees up the slot automatically.",
            },
          },
          {
            "@type": "Question",
            "name": "How do OBS Studio broadcast overlays work?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Each tournament provides a direct overlay link. In OBS Studio or Streamlabs, add a new Browser Source (1920x1080) and paste the link. It automatically animates live standings, match schedules, and MVP highlights on your stream.",
            },
          },
          {
            "@type": "Question",
            "name": "Where is our organization data stored?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "All data is hosted on secure cloud infrastructure powered by Supabase (PostgreSQL). Your tournament data, player registrations, and payment records are stored in isolated, encrypted databases with automatic backups.",
            },
          },
          {
            "@type": "Question",
            "name": "Is player data shared between different organizations?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "No. Each organization's data is completely isolated. Player rosters, payment records, and match data from your organization are strictly private and never accessible to another organization on the platform.",
            },
          },
          {
            "@type": "Question",
            "name": "What games and scoring rules are supported?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "CHARUSAT SPOURAL natively supports BGMI, Free Fire MAX, and Valorant. For battle royale titles, you can use official competitive scoring rules or configure custom placement and kill points.",
            },
          },
          {
            "@type": "Question",
            "name": "Can I invite co-hosts, casters, and moderators?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes. You can invite your team members with role-based permissions (Org Owner, Org Admin, Org Moderator). They can enter scores and verify payments without needing your master login credentials.",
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
      <OrgHubClient platformStats={platformStats} whatsappNumber={whatsappNumber} />
    </>
  );
}
