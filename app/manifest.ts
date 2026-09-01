import { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SkullBreaker Esports Platform",
    short_name: "SkullBreaker",
    description: "The premier esports organization and tournament platform. Play BGMI, Free Fire, and Valorant tournaments.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "window-controls-overlay", "minimal-ui"],
    background_color: "#07080a",
    theme_color: "#07080a",
    orientation: "portrait",
    lang: "en",
    dir: "ltr",
    prefer_related_applications: false,
    categories: ["games", "entertainment", "sports"],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/SB.webp?v=2",
        sizes: "192x192",
        type: "image/webp",
        purpose: "any",
      },
      {
        src: "/SkullBreaker.webp",
        sizes: "512x512",
        type: "image/webp",
        purpose: "any",
      },
    ],
    screenshots: [
      {
        src: "/screenshot-wide.png",
        sizes: "1280x720",
        type: "image/png",
        form_factor: "wide",
        label: "SkullBreaker Esports Desktop Portal",
      },
      {
        src: "/screenshot-mobile.png",
        sizes: "1080x1920",
        type: "image/png",
        form_factor: "narrow",
        label: "SkullBreaker Mobile Match Hub",
      },
    ],
    shortcuts: [
      {
        name: "Tournaments Feed",
        short_name: "Tournaments",
        description: "Browse live and upcoming championships",
        url: "/tournaments",
        icons: [{ src: "/SB.webp?v=2", sizes: "192x192" }],
      },
      {
        name: "My Profile & Matches",
        short_name: "My Matches",
        description: "View your verified tournament slots and room credentials",
        url: "/profile",
        icons: [{ src: "/SB.webp?v=2", sizes: "192x192" }],
      },
      {
        name: "Organizer Hub",
        short_name: "Host Scrims",
        description: "Launch white-label tournament portal for your clan or college",
        url: "/org",
        icons: [{ src: "/SB.webp?v=2", sizes: "192x192" }],
      },
    ],
  };
}
