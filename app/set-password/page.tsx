import { KeyRound } from "lucide-react";
import { SetPasswordForm } from "./set-password-form";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Set Password | CHARUSAT SPOURAL Esports",
  description: "Set a new secure password for your CHARUSAT SPOURAL organization admin or player account.",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default function SetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-zinc-950 font-sans">
      <div className="w-full max-w-md glass-card p-8 rounded-2xl border border-zinc-800 shadow-2xl">
        <div className="text-center mb-8">
          <div className="h-14 w-14 rounded-2xl bg-brand/10 border border-brand/20 text-brand mx-auto flex items-center justify-center mb-4 font-bold">
            <KeyRound className="h-7 w-7 text-brand" />
          </div>
          <h1 className="text-2xl font-bold uppercase tracking-widest text-white">Create New Password</h1>
          <p className="text-zinc-400 text-xs font-sans mt-2">
            Please choose a secure password to activate your account and access your organization portal.
          </p>
        </div>

        <SetPasswordForm />
      </div>
    </div>
  );
}
