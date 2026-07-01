import type { Metadata } from "next";
import { Inter, Oswald } from "next/font/google";
import { SiteLayoutWrapper } from "@/components/layout/site-layout-wrapper";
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
  title: "SkullBreaker Esports",
  description:
    "The premier esports organization and tournament platform. Professional rosters, high-stakes tournaments, and a thriving community.",
  icons: {
    icon: "/SkullBreaker.webp",
    shortcut: "/SkullBreaker.webp",
    apple: "/SkullBreaker.webp",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${oswald.variable} dark h-full`}
    >
      <body className="min-h-full flex flex-col text-zinc-100 font-sans selection:bg-brand/30 selection:text-brand-hover antialiased bg-fixed">
        <div className="fixed inset-0 grid-pattern pointer-events-none opacity-40 z-[-1]" />
        <SiteLayoutWrapper>
          <main className="flex-1">{children}</main>
        </SiteLayoutWrapper>
      </body>
    </html>
  );
}
