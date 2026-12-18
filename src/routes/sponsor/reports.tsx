import { createFileRoute } from "@tanstack/react-router";

import { RequireRole } from "@/components/require-role";
import { sponsorNav } from "@/components/role-navs";
import { ActivityLog, Card, Chip, DashboardShell, tdCls, thCls } from "@/components/warmshift";
import { MEAL_PRICE, rupees } from "@/data";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/sponsor/reports")({
  head: () => ({ meta: [{ title: "Sponsor Reports — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="SPONSOR">
      <SponsorReportsPage />
    </RequireRole>
  ),
});

function SponsorReportsPage() {
  const { session, organisations, reservations, log, programmes } = useWarmShift();
  if (!session) return null;

  const org = organisations.find((o) => o.ownerUserId === session.id);
  const orgName = org?.name ?? session.orgName;
  const orgReservations = reservations.filter((r) => r.sponsor === orgName);
  const redeemed = orgReservations.filter((r) => r.status === "REDEEMED");
  const myProgrammes = programmes.filter((p) => p.organisationId === org?.id);
  const totalBudget = myProgrammes.reduce((s, p) => s + p.mealsAllocated * p.capPerMeal, 0);

  return (
    <DashboardShell roleLabel="Approved Sponsor" orgName={orgName} items={sponsorNav}>
      <p className="label-mono text-accent">Accountability &amp; Spend</p>
      <h1 className="mt-1 text-3xl font-semibold text-primary">Sponsor Reports &amp; Ledger</h1>

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Card className="p-5">
          <p className="label-mono text-muted-foreground">Total Budget Committed</p>
          <p className="figure-num mt-2 text-3xl text-primary">{rupees(totalBudget)}</p>
        </Card>
        <Card className="p-5">
          <p className="label-mono text-muted-foreground">Redeemed Meals</p>
          <p className="figure-num mt-2 text-3xl text-primary">{redeemed.length}</p>
        </Card>
        <Card className="p-5">
          <p className="label-mono text-muted-foreground">Verified Spend</p>
          <p className="figure-num mt-2 text-3xl text-primary">{rupees(redeemed.length * MEAL_PRICE)}</p>
        </Card>
      </div>

      <h2 className="mt-8 text-xl font-semibold text-primary">Organisation Reservation Ledger</h2>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Token</th>
              <th className={thCls}>Worker</th>
              <th className={thCls}>Kitchen</th>
              <th className={thCls}>Date</th>
              <th className={thCls}>Status</th>
            </tr>
          </thead>
          <tbody>
            {orgReservations.map((r) => (
              <tr key={r.id}>
                <td className={`${tdCls} font-mono text-xs`}>{r.token}</td>
                <td className={tdCls}>{r.worker}</td>
                <td className={tdCls}>{r.kitchen}</td>
                <td className={`${tdCls} font-mono text-xs`}>{r.date}</td>
                <td className={tdCls}><Chip status={r.status} /></td>
              </tr>
            ))}
            {orgReservations.length === 0 ? (
              <tr><td colSpan={5} className={`${tdCls} text-muted-foreground`}>No reservations recorded for {orgName} yet.</td></tr>
            ) : null}
          </tbody>
        </table>
      </Card>

      <div className="mt-8">
        <ActivityLog id="sponsor-activity" events={log} />
      </div>
    </DashboardShell>
  );
}
