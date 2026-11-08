const fs = require('fs');

let layout = fs.readFileSync('app/layout.tsx', 'utf-8');

// Replace import { Inter, Oswald } from "next/font/google";
layout = layout.replace('import { Inter, Oswald } from "next/font/google";\n', '');

// Replace the Inter and Oswald declarations
const fontDecl = `const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  fallback: ["system-ui", "arial", "sans-serif"],
});

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "700"],
  fallback: ["impact", "sans-serif"],
});`;

layout = layout.replace(fontDecl, `// Offline-compatible system font fallbacks
const inter = { variable: "font-sans" };
const oswald = { variable: "font-heading" };`);

// Update <html> tag classes to use standard system classes
layout = layout.replace('${inter.variable} ${oswald.variable}', 'font-sans');

fs.writeFileSync('app/layout.tsx', layout, 'utf-8');
console.log('Successfully detached remote Google Fonts for offline-safe builds.');

