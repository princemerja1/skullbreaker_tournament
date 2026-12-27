"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { createBrowserClient } from "@/lib/supabase/client";
import { getUserRoleContext, registerUsernameAccount } from "@/app/actions/auth-actions";
import {
  resolvePostAuthRedirect,
  sanitizeRedirectPath,
  isPotentialAdminRoute,
  toSubdomainAwarePath,
} from "@/lib/auth-redirect";
import { usernameToAuthEmail, validateUsername } from "@/lib/username-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Loader2,
  User,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  Sparkles,
  Shield,
  Gamepad2,
} from "lucide-react";

function LoginForm() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || searchParams.get("next");
  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "signin";

  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const redirectAfterLogin = async () => {
    const safePath = sanitizeRedirectPath(redirectTo);
    if (safePath && !isPotentialAdminRoute(safePath)) {
      window.location.assign(toSubdomainAwarePath(safePath));
      return;
    }

    try {
      const roleContext = await getUserRoleContext();
      const destination = resolvePostAuthRedirect(redirectTo, roleContext);
      window.location.assign(toSubdomainAwarePath(destination));
    } catch {
      window.location.assign(toSubdomainAwarePath(safePath || "/profile"));
    }
  };

  // Sign In with Username & Password
  const handleUsernameSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    const validationError = validateUsername(username);
    if (validationError) {
      setError(validationError);
      setLoading(false);
      return;
    }

    const supabase = createBrowserClient();
    const authEmail = usernameToAuthEmail(username);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: authEmail,
      password,
    });

    if (signInError) {
      const msg = signInError.message.toLowerCase();
      if (msg.includes("invalid login credentials")) {
        setError("Invalid username or password.");
      } else {
        setError(signInError.message);
      }
      setLoading(false);
      return;
    }

    await redirectAfterLogin();
  };

  // Create Account with Username & Password
  const handleUsernameSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    const validationError = validateUsername(username);
    if (validationError) {
      setError(validationError);
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      setLoading(false);
      return;
    }

    const supabase = createBrowserClient();
    const serverRes = await registerUsernameAccount(username, password);

    if (!serverRes.success) {
      setError(serverRes.error || "Failed to create account.");
      setLoading(false);
      return;
    }

    const authEmail = serverRes.authEmail!;
    const cleanUsername = serverRes.cleanUsername!;

    if (serverRes.autoConfirmed) {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: authEmail,
        password,
      });

      if (signInError) {
        setSuccessMessage("Account created! Please sign in with your username and password.");
        setLoading(false);
        setMode("signin");
        return;
      }

      setSuccessMessage("Account created! Redirecting...");
      await redirectAfterLogin();
      return;
    }

    // Fallback client-side signUp when SUPABASE_SERVICE_ROLE_KEY is not configured
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: authEmail,
      password,
      options: {
        data: {
          username: cleanUsername,
          full_name: cleanUsername,
          gamer_tag: cleanUsername,
        },
      },
    });

    if (signUpError) {
      if (signUpError.message.toLowerCase().includes("already registered")) {
        setError("This username is already taken. Please sign in or pick another username.");
      } else {
        setError(signUpError.message);
      }
      setLoading(false);
      return;
    }

    if (data?.session) {
      setSuccessMessage("Account created! Redirecting...");
      await redirectAfterLogin();
      return;
    }

    setSuccessMessage("Account created! You can now sign in with your username and password.");
    setLoading(false);
    setMode("signin");
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Success Alert */}
      {successMessage && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs rounded-xl flex items-start gap-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-3.5 bg-red-500/10 border border-red-500/30 text-red-400 text-xs rounded-xl flex items-start gap-2.5">
          <Shield className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. SIGN IN FORM (Username + Password Only) */}
      {mode === "signin" && (
        <form onSubmit={handleUsernameSignIn} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
              Username
            </label>
            <div className="relative">
              <User className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <Input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                className="pl-9 bg-zinc-900 border-zinc-800 focus-visible:ring-brand text-white text-xs h-10"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
              Password
            </label>
            <div className="relative">
              <KeyRound className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <Input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-9 pr-9 bg-zinc-900 border-zinc-800 focus-visible:ring-brand text-white text-xs h-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider h-11 shadow-lg shadow-brand/20 mt-2"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign In"}
          </Button>
        </form>
      )}

      {/* 2. CREATE ACCOUNT FORM (Username + Password Only) */}
      {mode === "signup" && (
        <form onSubmit={handleUsernameSignUp} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
              Username
            </label>
            <div className="relative">
              <User className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <Input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. 23ce001 or gamer_tag"
                className="pl-9 bg-zinc-900 border-zinc-800 focus-visible:ring-brand text-white text-xs h-10"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
              Password
            </label>
            <div className="relative">
              <KeyRound className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <Input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="pl-9 pr-9 bg-zinc-900 border-zinc-800 focus-visible:ring-brand text-white text-xs h-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
              Confirm Password
            </label>
            <div className="relative">
              <KeyRound className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <Input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="pl-9 bg-zinc-900 border-zinc-800 focus-visible:ring-brand text-white text-xs h-10"
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider h-11 shadow-lg shadow-brand/20 mt-2"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Account"}
          </Button>
        </form>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-black font-sans">
      {/* Background Ambience */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-brand/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-md w-full glass-card p-8 rounded-2xl border border-zinc-800 relative z-10 shadow-2xl animate-fade-in-up bg-zinc-950/90">
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="h-14 w-14 bg-brand/10 border border-brand/30 rounded-2xl flex items-center justify-center mb-3 shadow-inner text-brand">
            <Gamepad2 className="h-7 w-7" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-brand/20 bg-brand/5 text-[10px] font-mono font-bold uppercase tracking-widest text-brand mb-1">
            <Sparkles className="h-3 w-3" /> Admin Access Portal
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold uppercase text-white tracking-widest">
            CHARUSAT <span className="text-brand">SPOURAL</span>
          </h1>
          <p className="text-zinc-500 font-sans mt-1 text-xs">
            Authorized administrator sign in for tournament operations.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-brand" />
            </div>
          }
        >
          <LoginForm />
        </Suspense>

        <div className="mt-8 pt-4 border-t border-zinc-900 text-center">
          <p className="text-[11px] text-zinc-500 font-sans">
            By authenticating, you agree to CHARUSAT SPOURAL&apos;s{" "}
            <Link href="/terms" className="text-zinc-400 hover:text-white underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/fairplay" className="text-zinc-400 hover:text-white underline">
              Fair Play Rules
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
