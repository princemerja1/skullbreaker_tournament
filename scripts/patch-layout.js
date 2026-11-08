const fs = require('fs');
let code = fs.readFileSync('app/layout.tsx', 'utf-8');

// Insert import at top
code = 'import { branding } from "@/config/branding";\n' + code;

// Replace metadataBase
code = code.replace(/metadataBase:\s*new URL\("https:\/\/www\.skullbreaker\.in"\),/, 'metadataBase: new URL(branding.urls.appUrl),');

// Replace appleWebApp title
code = code.replace(/title:\s*"SkullBreaker",/, 'title: branding.shortName,');

// Replace title & description
code = code.replace(/title:\s*"SkullBreaker Esports",/, 'title: branding.appName,');
code = code.replace(/description:\s*\n\s*"The premier esports organization and tournament platform\. Professional rosters, high-stakes tournaments, and a thriving community\.",/, 'description: branding.description,');

// Replace openGraph
code = code.replace(/openGraph:\s*\{[\s\S]*?locale:\s*"en_US",\s*type:\s*"website",\s*\},/, `openGraph: {
    title: branding.appName,
    description: branding.description,
    url: branding.urls.appUrl,
    siteName: branding.appName,
    images: [
      {
        url: branding.assets.logoUrl,
        width: 512,
        height: 512,
        alt: \`\${branding.appName} Logo\`,
      },
    ],
    locale: "en_US",
    type: "website",
  },`);

// Replace twitter
code = code.replace(/twitter:\s*\{[\s\S]*?images:\s*\["\/SkullBreaker\.webp"\],\s*\},/, `twitter: {
    card: "summary_large_image",
    title: branding.appName,
    description: branding.description,
    images: [branding.assets.logoUrl],
  },`);

// Replace icons
code = code.replace(/icons:\s*\{[\s\S]*?apple:\s*"\/SkullBreaker\.webp",\s*\},/, `icons: {
    icon: [
      { url: branding.assets.logoUrl, sizes: "512x512", type: "image/webp" },
      { url: branding.assets.logoSquareUrl, sizes: "16x16 32x32 48x48", type: "image/webp" },
    ],
    shortcut: branding.assets.logoSquareUrl,
    apple: branding.assets.logoUrl,
  },`);

fs.writeFileSync('app/layout.tsx', code, 'utf-8');
console.log('Successfully updated app/layout.tsx to use centralized branding.');

