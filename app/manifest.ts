import { MetadataRoute } from "next";
import { branding } from "@/config/branding";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: branding.appName,
    short_name: branding.shortName,
    description: branding.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "window-controls-overlay", "minimal-ui"],
    background_color: branding.theme.backgroundColor,
    theme_color: branding.theme.backgroundColor,
    orientation: "portrait",
    lang: "en",
    dir: "ltr",
    prefer_related_applications: false,
    launch_handler: {
      client_mode: "navigate-existing",
    },
    categories: ["games", "entertainment", "sports"],
    icons: [
      {
        src: branding.assets.pwaIcon192,
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: branding.assets.pwaIcon512,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: branding.assets.maskableIcon512,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    screenshots: [
      {
        src: "/screenshot-wide.png",
        sizes: "1280x720",
        type: "image/png",
        form_factor: "wide",
        label: `${branding.appName} Desktop Portal`,
      },
      {
        src: "/screenshot-mobile.png",
        sizes: "1080x1920",
        type: "image/png",
        form_factor: "narrow",
        label: `${branding.appName} Mobile Match Hub`,
      },
    ],
    shortcuts: [
      {
        name: "Tournaments Feed",
        short_name: "Tournaments",
        description: "Browse live and upcoming championships",
        url: "/tournaments",
        icons: [{ src: branding.assets.pwaIcon192, sizes: "192x192", type: "image/png" }],
      },
      {
        name: "My Profile & Matches",
        short_name: "My Matches",
        description: "View your verified tournament slots and room credentials",
        url: "/profile",
        icons: [{ src: branding.assets.pwaIcon192, sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Organizer Hub",
        short_name: "Host Scrims",
        description: "Launch white-label tournament portal for your clan or college",
        url: "/org",
        icons: [{ src: branding.assets.pwaIcon192, sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
