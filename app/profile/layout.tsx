import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Player Dashboard & Squad Management | CHARUSAT SPOURAL Esports",
  description:
    "View your registered squads, match history, room details, and update your player roster on CHARUSAT SPOURAL Esports.",
  alternates: {
    canonical: "/profile",
  },
};

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
