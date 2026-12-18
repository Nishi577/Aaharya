import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, EyeOff, KeyRound, ShieldAlert } from "lucide-react";
import { useState, type FormEvent } from "react";

import * as auth from "@/authService";
import { btnPrimary, btnSecondary, Card, WarmShiftLogo } from "@/components/warmshift";
import { validatePassword } from "@/lib/access";

export const Route = createFileRoute("/auth/forgot-password")({
  head: () => ({
    meta: [{ title: "Reset Password — Aaharya" }],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [email, setEmail] = useState("");
  const [devResetCode, setDevResetCode] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRequest = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await auth.requestPasswordReset(email);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setDevResetCode(res.devResetCode);
      setStep("reset");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await auth.resetPassword(email, code, newPassword, confirmPassword);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setStep("done");
    } finally {
      setLoading(false);
    }
  };

  const pwChecks = validatePassword(newPassword).checks;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between px-6 py-4">
          <WarmShiftLogo />
          <Link to="/auth/login" className={btnSecondary}>Back to Log In</Link>
        </div>
      </header>

      <main className="mx-auto max-w-[500px] px-6 py-14">
        <Card className="p-7 sm:p-9">
          <div className="flex items-center gap-2 text-accent">
            <KeyRound className="h-4 w-4" />
            <span className="label-mono">Password Recovery</span>
          </div>
          <h1 className="mt-2 text-3xl font-semibold text-primary">Reset your password</h1>

          {step === "request" ? (
            <form onSubmit={handleRequest} className="mt-6 space-y-5">
              <p className="text-sm text-muted-foreground">
                Enter your registered email address to receive a password reset verification code.
              </p>
              <label className="block text-sm font-medium">
                Registered Email Address
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="mt-1.5 w-full rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm focus-visible:border-primary"
                />
              </label>
              {error ? (
                <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
                  {error}
                </p>
              ) : null}
              <button type="submit" disabled={loading} className={`${btnPrimary} w-full`}>
                {loading ? "Requesting reset…" : "Request reset code"}
              </button>
            </form>
          ) : null}

          {step === "reset" ? (
            <form onSubmit={handleReset} className="mt-6 space-y-4">
              <div className="rounded-lg border border-accent/50 bg-accent/10 p-3.5 text-xs">
                <p className="flex items-center gap-1.5 font-semibold text-primary">
                  <ShieldAlert className="h-4 w-4 text-accent" /> Local Reset Verification Token
                </p>
                <p className="mt-1 text-muted-foreground">
                  Use recovery token{" "}
                  <span className="font-mono font-semibold text-primary">{devResetCode}</span> for{" "}
                  <span className="font-mono">{email}</span>.
                </p>
              </div>
              <label className="block text-sm font-medium">
                6-digit Reset Code
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  maxLength={6}
                  required
                  className="mt-1.5 w-full rounded-lg border border-border bg-card px-3.5 py-2.5 font-mono text-base tracking-widest focus-visible:border-primary"
                />
              </label>
              <label className="block text-sm font-medium">
                New Password
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-lg border border-border bg-card px-3.5 py-2.5 pr-10 text-sm focus-visible:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 pt-1.5 text-muted-foreground"
                    aria-label={showPw ? "Hide password" : "Show password"}
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>
              <ul className="grid grid-cols-3 gap-1 text-xs">
                <li className={pwChecks.minLength ? "text-success" : "text-muted-foreground"}>8+ chars</li>
                <li className={pwChecks.hasLetter ? "text-success" : "text-muted-foreground"}>Has letter</li>
                <li className={pwChecks.hasNumber ? "text-success" : "text-muted-foreground"}>Has number</li>
              </ul>
              <label className="block text-sm font-medium">
                Confirm New Password
                <input
                  type={showPw ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="mt-1.5 w-full rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm focus-visible:border-primary"
                />
              </label>
              {error ? (
                <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
                  {error}
                </p>
              ) : null}
              <button type="submit" disabled={loading} className={`${btnPrimary} w-full`}>
                {loading ? "Updating password…" : "Update Password"}
              </button>
            </form>
          ) : null}

          {step === "done" ? (
            <div className="mt-6 space-y-5">
              <p className="rounded-lg border border-success/40 bg-success/10 p-4 text-sm font-medium text-success">
                Your password has been updated. You can now log in with your new credentials.
              </p>
              <Link to="/auth/login" className={`${btnPrimary} w-full`}>
                Go to Log In
              </Link>
            </div>
          ) : null}
        </Card>
      </main>
    </div>
  );
}
