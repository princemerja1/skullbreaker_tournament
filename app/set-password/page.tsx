import { KeyRound } from "lucide-react";
import { SetPasswordForm } from "./set-password-form";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function SetPasswordPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?error=Session_Expired_Please_Login_Again");
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-zinc-950 font-sans">
      <div className="w-full max-w-md glass-card p-8 rounded-2xl border border-zinc-800 shadow-2xl">
        <div className="text-center mb-8">
          <div className="h-14 w-14 rounded-2xl bg-brand/10 border border-brand/20 text-brand mx-auto flex items-center justify-center mb-4">
            <KeyRound className="h-7 w-7" />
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
