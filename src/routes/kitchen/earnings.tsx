import { createFileRoute } from "@tanstack/react-router";

import { RequireRole } from "@/components/require-role";
import { kitchenNav } from "@/components/role-navs";
import { btnSecondary, Card, Chip, DashboardShell, Stat, tdCls, thCls } from "@/components/warmshift";
import { rupees } from "@/data";
import { payable } from "@/lib/reservations";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/kitchen/earnings")({
  head: () => ({ meta: [{ title: "Earnings & Settlements — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="RESTAURANT">
      <KitchenEarningsPage />
    </RequireRole>
  ),
});

function KitchenEarningsPage() {
  const { session, kitchenPartners, ledger, settleKitchen } = useWarmShift();
  if (!session) return null;

  const kitchen = kitchenPartners.find((k) => k.ownerUserId === session.id);
  const kitchenName = kitchen?.name ?? session.orgName;
  const myLedger = ledger.filter((l) => l.kitchen === kitchenName);
  const pendingRows = myLedger.filter((l) => l.status === "PENDING");
  const settledTotal = myLedger
    .filter((l) => l.status === "SETTLED")
    .reduce((sum, l) => sum + l.amount, 0);

  return (
    <DashboardShell roleLabel="Approved Kitchen" orgName={kitchenName} items={kitchenNav}>
      <p className="label-mono text-accent">Financial Ledger</p>
      <h1 className="mt-1 text-3xl font-semibold text-primary">Kitchen Earnings &amp; Settlements</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Paid meal redemptions are recorded on this ledger separately from MealLoop surplus food donations.
      </p>

      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Pending Payable" value={rupees(payable(myLedger))} sub={`${pendingRows.length} meal(s) awaiting payout`} />
        <Stat label="Settled Total" value={rupees(settledTotal)} sub="paid out to kitchen" />
        <Stat label="Total Recorded Meals" value={String(myLedger.length)} sub="redeemed via QR" />
      </div>

      <Card className="mt-7 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-4">
          <p className="label-mono text-muted-foreground">Settlement Ledger · {kitchenName}</p>
          <button
            type="button"
            disabled={pendingRows.length === 0}
            onClick={() => settleKitchen(kitchenName)}
            className={btnSecondary}
          >
            Mark Pending Batch Settled
          </button>
        </div>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Token</th>
              <th className={thCls}>Meal</th>
              <th className={thCls}>Amount</th>
              <th className={thCls}>Status</th>
            </tr>
          </thead>
          <tbody>
            {myLedger.map((row) => (
              <tr key={row.token}>
                <td className={`${tdCls} font-mono text-xs font-semibold text-primary`}>{row.token}</td>
                <td className={tdCls}>{row.meal}</td>
                <td className={`${tdCls} font-mono`}>{rupees(row.amount)}</td>
                <td className={tdCls}><Chip status={row.status} /></td>
              </tr>
            ))}
            {myLedger.length === 0 ? (
              <tr>
                <td colSpan={4} className={`${tdCls} text-muted-foreground`}>
                  No redeemed meal invoices yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </Card>
    </DashboardShell>
  );
}
