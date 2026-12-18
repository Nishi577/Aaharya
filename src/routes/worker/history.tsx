import { createFileRoute } from "@tanstack/react-router";

import { RequireRole } from "@/components/require-role";
import { workerNav } from "@/components/role-navs";
import { Card, Chip, DashboardShell, tdCls, thCls } from "@/components/warmshift";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/worker/history")({
  head: () => ({ meta: [{ title: "Meal History — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="WORKER">
      <WorkerHistoryPage />
    </RequireRole>
  ),
});

function WorkerHistoryPage() {
  const { session, workerProfiles, reservations, creditTransactions } = useWarmShift();
  if (!session) return null;

  const profile = workerProfiles.find((p) => p.userId === session.id);
  const myReservations = [...reservations.filter((r) => r.workerId === session.id)].reverse();
  const myCredits = creditTransactions.filter((t) => t.workerId === session.id);

  return (
    <DashboardShell
      roleLabel="Verified Worker"
      orgName={profile?.organisationName || profile?.communityPartnerName || "Independent"}
      items={workerNav}
    >
      <p className="label-mono text-accent">Worker Records</p>
      <h1 className="mt-1 text-3xl font-semibold text-primary">Meal Reservations &amp; Credit History</h1>

      <h2 className="mt-8 text-xl font-semibold text-primary">Meal Reservations</h2>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Date</th>
              <th className={thCls}>Kitchen</th>
              <th className={thCls}>Token</th>
              <th className={thCls}>Funding</th>
              <th className={thCls}>Status</th>
            </tr>
          </thead>
          <tbody>
            {myReservations.map((r) => (
              <tr key={r.id}>
                <td className={`${tdCls} font-mono text-xs whitespace-nowrap`}>{r.date}</td>
                <td className={tdCls}>{r.kitchen}</td>
                <td className={`${tdCls} font-mono text-xs`}>{r.token}</td>
                <td className={tdCls}><Chip status={r.funding} /></td>
                <td className={tdCls}><Chip status={r.status} /></td>
              </tr>
            ))}
            {myReservations.length === 0 ? (
              <tr>
                <td className={`${tdCls} text-muted-foreground`} colSpan={5}>
                  No meal reservations recorded yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </Card>

      <h2 className="mt-10 text-xl font-semibold text-primary">Sponsored Credit Transactions</h2>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Timestamp</th>
              <th className={thCls}>Detail</th>
              <th className={thCls}>Change</th>
              <th className={thCls}>Balance</th>
            </tr>
          </thead>
          <tbody>
            {myCredits.map((tx) => (
              <tr key={tx.id}>
                <td className={`${tdCls} font-mono text-xs whitespace-nowrap`}>
                  {new Date(tx.createdAt).toLocaleString("en-IN")}
                </td>
                <td className={tdCls}>{tx.reason}</td>
                <td className={`${tdCls} font-mono font-semibold ${tx.delta >= 0 ? "text-success" : "text-primary"}`}>
                  {tx.delta >= 0 ? `+${tx.delta}` : tx.delta}
                </td>
                <td className={`${tdCls} font-mono`}>{tx.balanceAfter}</td>
              </tr>
            ))}
            {myCredits.length === 0 ? (
              <tr>
                <td className={`${tdCls} text-muted-foreground`} colSpan={4}>
                  No credit transactions yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </Card>
    </DashboardShell>
  );
}
