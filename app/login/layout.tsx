import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In / Register | CHARUSAT SPOURAL Esports",
  description:
    "Sign in to your CHARUSAT SPOURAL account to manage your squads, register for tournaments, and access organization admin dashboards.",
  alternates: {
    canonical: "/login",
  },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
