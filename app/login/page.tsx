"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { createBrowserClient } from "@/lib/supabase/client";
import { sendPasswordResetLink, getUserRoleContext } from "@/app/actions/auth-actions";
import { resolvePostAuthRedirect, sanitizeRedirectPath, isPotentialAdminRoute, toSubdomainAwarePath } from "@/lib/auth-redirect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Loader2,
  User,
  Mail,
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

  const [mode, setMode] = useState<"signin" | "signup" | "forgot">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Google OAuth Login
  const handleGoogleOAuth = async () => {
    setLoading(true);
    setError(null);
    const supabase = createBrowserClient();
    const callbackUrl = redirectTo
      ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(redirectTo)}`
      : `${window.location.origin}/auth/callback`;

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callbackUrl,
      },
    });

    if (oauthError) {
      setError(oauthError.message);
      setLoading(false);
    }
  };

  // Sign In with Email & Password
  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    const supabase = createBrowserClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
    } else {
      const safePath = sanitizeRedirectPath(redirectTo);
      // If user is returning to a standard page (tournament, squad, profile, etc.), redirect immediately!
      if (safePath && !isPotentialAdminRoute(safePath)) {
        window.location.assign(toSubdomainAwarePath(safePath));
        return;
      }

      // If user is requesting an admin route or no specific target, verify authority via role context
      try {
        const roleContext = await getUserRoleContext();
        const destination = resolvePostAuthRedirect(redirectTo, roleContext);
        window.location.assign(toSubdomainAwarePath(destination));
      } catch {
        window.location.assign(toSubdomainAwarePath(safePath || "/profile"));
      }
    }
  };

  // Sign Up with Email & Password
  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMessage(null);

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
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          gamer_tag: fullName.trim(),
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
    } else {
      if (data?.session) {
        // Logged in immediately
        setSuccessMessage("Account created successfully! Redirecting...");
        const safePath = sanitizeRedirectPath(redirectTo);
        if (safePath && !isPotentialAdminRoute(safePath)) {
          setTimeout(() => {
            window.location.assign(toSubdomainAwarePath(safePath));
          }, 500);
          return;
        }

        try {
          const roleContext = await getUserRoleContext();
          const destination = resolvePostAuthRedirect(redirectTo, roleContext);
          setTimeout(() => {
            window.location.assign(toSubdomainAwarePath(destination));
          }, 500);
        } catch {
          setTimeout(() => {
            window.location.assign(toSubdomainAwarePath(safePath || "/profile"));
          }, 500);
        }
      } else {
        setSuccessMessage(
          "Account created! Please check your email to verify your address before signing in."
        );
        setLoading(false);
        setMode("signin");
      }
    }
  };

  // Forgot Password Reset Link
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    const formData = new FormData();
    formData.append("email", email.trim());

    try {
      const res = await sendPasswordResetLink(formData);
      if (res.success) {
        setSuccessMessage(
          `Password reset link has been dispatched to ${email.trim()}. Please check your inbox or spam folder.`
        );
      } else {
        setError(res.error || "Failed to dispatch password reset email.");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Mode Switcher Tabs */}
      <div className="grid grid-cols-2 p-1 bg-zinc-900/80 rounded-xl border border-zinc-800">
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setError(null);
          }}
          className={`py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
            mode === "signin" || mode === "forgot"
              ? "bg-brand text-white shadow-md shadow-brand/20"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError(null);
          }}
          className={`py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
            mode === "signup"
              ? "bg-brand text-white shadow-md shadow-brand/20"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          Create Account
        </button>
      </div>

      {/* Google 1-Click OAuth */}
      <Button
        type="button"
        variant="outline"
        onClick={handleGoogleOAuth}
        disabled={loading}
        className="w-full bg-white hover:bg-zinc-200 text-black font-bold uppercase tracking-wider h-11 flex items-center justify-center gap-2 border-none shadow-md"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
        {mode === "signup" ? "Sign up with Google" : "Continue with Google"}
      </Button>

      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-zinc-800" />
        </div>
        <div className="relative flex justify-center text-[10px] uppercase">
          <span className="bg-[#0c0c0c] px-3 text-zinc-500 font-bold tracking-widest font-mono">
            Or continue with email
          </span>
        </div>
      </div>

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

      {/* 1. SIGN IN FORM */}
      {mode === "signin" && (
        <form onSubmit={handleEmailSignIn} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
              Email Address
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="captain@team.com"
                className="pl-9 bg-zinc-900 border-zinc-800 focus-visible:ring-brand text-white text-xs h-10"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setMode("forgot");
                  setError(null);
                  setSuccessMessage(null);
                }}
                className="text-[10px] text-brand hover:text-brand-hover uppercase font-bold tracking-wider"
              >
                Forgot Password?
              </button>
            </div>
            <div className="relative">
              <KeyRound className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <Input
                type={showPassword ? "text" : "password"}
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
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign In to Arena"}
          </Button>
        </form>
      )}

      {/* 2. SIGN UP FORM */}
      {mode === "signup" && (
        <form onSubmit={handleEmailSignUp} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
              Full Name / Gamer Tag
            </label>
            <div className="relative">
              <User className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <Input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Mortal / Scout"
                className="pl-9 bg-zinc-900 border-zinc-800 focus-visible:ring-brand text-white text-xs h-10"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
              Email Address
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="player@esports.com"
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
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Gamer Account"}
          </Button>
        </form>
      )}

      {/* 3. FORGOT PASSWORD FORM */}
      {mode === "forgot" && (
        <form onSubmit={handleForgotPassword} className="space-y-4">
          <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-xl">
            <p className="text-xs text-zinc-400 font-sans">
              Enter your registered email address below. We will dispatch a secure password reset link to your inbox.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
              Registered Email
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your-email@example.com"
                className="pl-9 bg-zinc-900 border-zinc-800 focus-visible:ring-brand text-white text-xs h-10"
                required
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
              className="flex-1 bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white text-xs h-10 uppercase font-bold"
            >
              Back to Sign In
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1 bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider h-10"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send Reset Link"}
            </Button>
          </div>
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
            <Sparkles className="h-3 w-3" /> Arena Access Portal
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold uppercase text-white tracking-widest">
            Skull<span className="text-brand">Breaker</span>
          </h1>
          <p className="text-zinc-500 font-sans mt-1 text-xs">
            Sign in to manage tournament rosters, track match stats, and access admin tools.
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
            By authenticating, you agree to SkullBreaker&apos;s{" "}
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
