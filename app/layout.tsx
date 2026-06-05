import type { Metadata } from "next";
import { Geist, Geist_Mono, Orbitron, Teko } from "next/font/google";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
});

const teko = Teko({
  variable: "--font-teko",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "BGMI Squad Tournament | Skullbreaker",
  description:
    "Register your BGMI squad for the Skullbreaker tournament. ₹30 entry, 16 teams, exciting prizes.",
  icons: {
    icon: "/SkullBreaker.webp",
    shortcut: "/SkullBreaker.webp",
    apple: "/SkullBreaker.webp",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${orbitron.variable} ${teko.variable} dark h-full`}
    >
      <body className="min-h-full flex flex-col epic-bg text-zinc-100 font-sans selection:bg-brand/30 selection:text-brand-hover">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
