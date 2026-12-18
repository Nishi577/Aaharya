import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, CookingPot, Eye, EyeOff, LockKeyhole, QrCode, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";

import { btnAmber, btnSecondary, WarmShiftLogo } from "@/components/warmshift";
import { TAGLINE } from "@/data";
import { destinationFor } from "@/lib/access";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/auth/login")({
  head: () => ({
    meta: [{ title: "Log In — Aaharya" }],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { signIn, kicked } = useWarmShift();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await signIn(email, password, rememberMe);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      const dest = destinationFor(res.session);
      await navigate({ to: dest, replace: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-12">
      {/* Left editorial brand & photo panel */}
      <aside className="relative hidden overflow-hidden bg-[#0E1A30] text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(255,128,24,0.38),rgba(226,133,36,0.12)_55%,transparent_75%)] blur-[60px]"
        />
        <div className="relative z-10">
          <WarmShiftLogo onDark />
        </div>

        <div className="relative z-10 my-auto py-8">
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/5 shadow-2xl">
            <img
              src="/images/hero-night-meal.jpg"
              alt="Night-shift worker enjoying a hot meal at an Aaharya partner kitchen"
              className="h-[250px] w-full object-cover"
            />
            <div className="border-t border-white/10 bg-[#0A1324]/90 p-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AAHARYA · NIGHT MEAL ACCESS</span>
              </div>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-white">
                Long shifts deserve warm meals.
              </h2>
              <p className="mt-1.5 text-sm text-slate-300">{TAGLINE}</p>
            </div>
          </div>

          <div className="mt-6 space-y-3 text-sm text-slate-200">
            <div className="flex items-center gap-3">
              <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>ShiftProof verified workplace &amp; gig-worker access</span>
            </div>
            <div className="flex items-center gap-3">
              <QrCode className="h-4 w-4 shrink-0 text-accent" />
              <span>Single-use QR meal passes with 90-second counter holds</span>
            </div>
            <div className="flex items-center gap-3">
              <CookingPot className="h-4 w-4 shrink-0 text-amber-300" />
              <span>FSSAI-verified kitchens &amp; traceable MealLoop surplus</span>
            </div>
          </div>
        </div>

        <p className="relative z-10 font-mono text-xs text-slate-400">
          Aaharya Winter Meal Access Network
        </p>
      </aside>

      {/* Right login form panel */}
      <div className="flex min-h-screen flex-col lg:col-span-7">
        <header className="border-b border-border bg-card lg:border-none lg:bg-transparent">
          <div className="mx-auto flex w-full max-w-[680px] items-center justify-between px-6 py-5">
            <div className="lg:hidden">
              <WarmShiftLogo />
            </div>
            <div className="ml-auto flex items-center gap-3 text-sm">
              <span className="hidden text-muted-foreground sm:inline">New to Aaharya?</span>
              <Link to="/auth/signup" className={btnSecondary}>Create Account</Link>
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[500px] flex-1 flex-col justify-center px-6 py-10">
          <div className="rounded-2xl border border-border bg-card p-7 shadow-sm sm:p-9">
            <div className="flex items-center gap-2 text-accent">
              <LockKeyhole className="h-4 w-4" />
              <span className="label-mono">Account Sign In</span>
            </div>
            <h1 className="mt-2 text-3xl font-semibold text-primary">Welcome back to Aaharya</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Enter your registered email and password. You&apos;ll be routed straight to your role dashboard.
            </p>

            {kicked ? (
              <div role="alert" className="mt-5 rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive">
                Your previous session ended because the account was suspended or disabled.
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <label className="block text-sm font-medium">
                Registered Email Address
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm focus-visible:border-primary"
                />
              </label>

              <label className="block text-sm font-medium">
                Password
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2.5 pr-10 text-sm focus-visible:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-3 -translate-y-1/2 pt-1.5 text-muted-foreground hover:text-primary"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <div className="flex items-center justify-between text-sm">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Remember me</span>
                </label>
                <Link to="/auth/forgot-password" className="font-medium text-primary hover:text-accent">
                  Forgot password?
                </Link>
              </div>

              {error ? (
                <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
                  {error}
                </p>
              ) : null}

              <button type="submit" disabled={loading} className={`${btnAmber} w-full py-3`}>
                {loading ? "Signing in…" : "Log In"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
              Need a worker, sponsor, kitchen, or food partner account?{" "}
              <Link to="/auth/signup" className="font-semibold text-primary hover:text-accent">
                Sign up here
              </Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
