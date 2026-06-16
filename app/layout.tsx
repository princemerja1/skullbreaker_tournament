import type { Metadata } from "next";
import { Inter, Oswald } from "next/font/google";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin"],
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
      <body className="min-h-full flex flex-col text-zinc-100 font-sans selection:bg-brand/30 selection:text-brand-hover antialiased bg-[#0a0a0a] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(230,0,40,0.15),transparent_70%)] bg-fixed">
        <div className="fixed inset-0 grid-pattern pointer-events-none opacity-50 z-[-1]" />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
