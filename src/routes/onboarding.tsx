import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, LogOut } from "lucide-react";
import { useEffect } from "react";

import { RequireRole } from "@/components/require-role";
import { btnPrimary, btnSecondary, Card, Chip, WarmShiftLogo } from "@/components/warmshift";
import { destinationFor } from "@/lib/access";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [{ title: "Onboarding — Aaharya" }],
  }),
  component: () => (
    <RequireRole
      allowed={["WORKER", "SPONSOR", "RESTAURANT", "COMMUNITY_PARTNER", "ADMIN"]}
      options={{ requireVerifiedOrApproved: false, allowUnverifiedContact: true }}
    >
      <OnboardingPage />
    </RequireRole>
  ),
});

function OnboardingPage() {
  const { session, signOut } = useWarmShift();
  const navigate = useNavigate();

  useEffect(() => {
    if (session) {
      void navigate({ to: destinationFor(session), replace: true });
    }
  }, [session, navigate]);

  if (!session) return null;

  const handleSignOut = async () => {
    await signOut();
    await navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1000px] items-center justify-between px-6 py-4">
          <WarmShiftLogo />
          <button type="button" onClick={handleSignOut} className={btnSecondary}>
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[780px] px-6 py-12">
        <Card className="p-7 sm:p-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="label-mono text-accent">Account Onboarding · {session.role.replace(/_/g, " ")}</p>
              <h1 className="mt-1 text-3xl font-semibold text-primary">Welcome, {session.fullName}</h1>
            </div>
            <Chip status={session.accountStatus} />
          </div>

          <div className="mt-6 space-y-5">
            <div className="flex items-center gap-3 rounded-lg border border-success/40 bg-success/10 p-4 text-sm text-success">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>Your Aaharya account is ready. Redirecting to your workspace…</span>
            </div>
            <Link to={destinationFor(session)} className={btnPrimary}>
              Continue to Dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
