const fs = require('fs');

let code = fs.readFileSync('app/layout.tsx', 'utf-8');
const lines = code.split(/\r?\n/);

const newHeader = [
  'import { branding } from "@/config/branding";',
  'import type { Metadata } from "next";',
  'import { SiteLayoutWrapper } from "@/components/layout/site-layout-wrapper";',
  'import { AuthProvider } from "@/contexts/auth-context";',
  'import { SpeedInsights } from "@vercel/speed-insights/next";',
  'import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";',
  'import { PwaInstallPrompt } from "@/components/pwa/pwa-install-prompt";',
  'import { PwaNotificationSubscriber } from "@/components/pwa/pwa-notification-subscriber";',
  'import "./globals.css";',
  '',
  '// Locally bundled / system font fallback definitions (offline build safe)',
  'const inter = { variable: "font-sans" };',
  'const oswald = { variable: "font-heading" };',
  ''
];

const remaining = lines.slice(25);
const result = newHeader.concat(remaining).join('\n');
fs.writeFileSync('app/layout.tsx', result, 'utf-8');
console.log('Successfully replaced Google Fonts in app/layout.tsx');

