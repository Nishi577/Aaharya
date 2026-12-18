import { createFileRoute, Link } from "@tanstack/react-router";

import { RequireRole } from "@/components/require-role";
import { workerNav } from "@/components/role-navs";
import { btnAmber, Card, DashboardShell, MealPassTicket, WorkerPassCard } from "@/components/warmshift";
import { isShiftSessionActive } from "@/lib/shiftproof";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/worker/pass")({
  head: () => ({ meta: [{ title: "Worker Pass — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="WORKER">
      <WorkerPassPage />
    </RequireRole>
  ),
});

function WorkerPassPage() {
  const { session, workerProfiles, workerPasses, shiftSessions, reservations } = useWarmShift();
  if (!session) return null;

  const profile = workerProfiles.find((p) => p.userId === session.id);
  const pass = workerPasses.find((p) => p.workerId === session.id);
  const activeShift = shiftSessions.find((s) => s.workerId === session.id && isShiftSessionActive(s));
  const activeRes = reservations.find((r) => r.workerId === session.id && r.status === "RESERVED");

  return (
    <DashboardShell
      roleLabel="Worker Pass"
      orgName={profile?.organisationName || profile?.communityPartnerName || "Independent"}
      items={workerNav}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-mono text-accent">Digital Credential</p>
          <h1 className="mt-1 text-3xl font-semibold text-primary">Your ShiftProof Worker Pass</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Locked to your authenticated Aaharya account ({session.email}).
          </p>
        </div>
        <Link to="/worker/meals" className={btnAmber}>Reserve a Meal</Link>
      </div>

      <div className="mt-7">
        {pass ? (
          <WorkerPassCard pass={pass} shiftActive={Boolean(activeShift)} credits={profile?.credits ?? 0} />
        ) : (
          <Card className="p-6 text-sm text-muted-foreground">
            Your Worker Pass will appear once your ShiftProof verification or organisation linking is approved.
          </Card>
        )}
      </div>

      {activeRes ? (
        <div className="mt-8">
          <h2 className="mb-3 text-xl font-semibold text-primary">Active Meal Reservation QR</h2>
          <MealPassTicket
            code={activeRes.token}
            status={activeRes.status}
            holder={activeRes.kitchen}
            note={<p>Show this token at the kitchen counter.</p>}
          />
        </div>
      ) : null}
    </DashboardShell>
  );
}
