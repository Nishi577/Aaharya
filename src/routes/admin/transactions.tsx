import { createFileRoute } from "@tanstack/react-router";

import { RequireRole } from "@/components/require-role";
import { adminNav } from "@/components/role-navs";
import { btnSecondary, Card, Chip, DashboardShell, Stat, tdCls, thCls } from "@/components/warmshift";
import { rupees } from "@/data";
import { payable } from "@/lib/reservations";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/admin/transactions")({
  head: () => ({ meta: [{ title: "Transactions & MealLoop — Admin — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="ADMIN">
      <AdminTransactionsPage />
    </RequireRole>
  ),
});

function AdminTransactionsPage() {
  const { reservations, ledger, foodBatches, foodHandoffs, settleKitchen } = useWarmShift();

  return (
    <DashboardShell roleLabel="Aaharya Admin" orgName="Trust & Operations Console" items={adminNav}>
      <p className="label-mono text-accent">Ledger &amp; Traceability</p>
      <h1 className="mt-1 text-3xl font-semibold text-primary">Commercial Redemptions &amp; MealLoop Handoffs</h1>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Meal Reservations" value={String(reservations.length)} sub={`${reservations.filter((r) => r.status === "REDEEMED").length} redeemed`} />
        <Stat label="Pending Settlements" value={rupees(payable(ledger))} sub="across all kitchens" />
        <Stat label="MealLoop Handoffs" value={String(foodHandoffs.length)} sub={`${foodBatches.filter((b) => b.channel === "MEALLOOP_SURPLUS").length} surplus batches`} />
      </div>

      <Card className="mt-7 overflow-x-auto">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <p className="label-mono text-muted-foreground">Kitchen Settlement Ledger</p>
          <button
            type="button"
            disabled={payable(ledger) === 0}
            onClick={() => settleKitchen()}
            className={btnSecondary}
          >
            Settle All Pending
          </button>
        </div>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Token</th>
              <th className={thCls}>Kitchen</th>
              <th className={thCls}>Meal</th>
              <th className={thCls}>Amount</th>
              <th className={thCls}>Status</th>
            </tr>
          </thead>
          <tbody>
            {ledger.map((l) => (
              <tr key={l.token}>
                <td className={`${tdCls} font-mono text-xs`}>{l.token}</td>
                <td className={tdCls}>{l.kitchen}</td>
                <td className={tdCls}>{l.meal}</td>
                <td className={`${tdCls} font-mono`}>{rupees(l.amount)}</td>
                <td className={tdCls}><Chip status={l.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <h2 className="mt-9 text-xl font-semibold text-primary">FoodPass &amp; MealLoop Surplus Handoffs</h2>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Batch ID</th>
              <th className={thCls}>Kitchen</th>
              <th className={thCls}>Partner</th>
              <th className={thCls}>Reserved / Received</th>
              <th className={thCls}>Acknowledged</th>
            </tr>
          </thead>
          <tbody>
            {foodHandoffs.map((h) => (
              <tr key={h.id}>
                <td className={`${tdCls} font-mono text-xs`}>{h.batchId}</td>
                <td className={tdCls}>{h.kitchenName}</td>
                <td className={tdCls}>{h.partnerName}</td>
                <td className={`${tdCls} font-mono`}>{h.actualQuantityReceived ?? "—"} / {h.quantityReserved}</td>
                <td className={`${tdCls} font-mono text-xs`}>{h.acknowledgedAt ? new Date(h.acknowledgedAt).toLocaleString("en-IN") : "In transit"}</td>
              </tr>
            ))}
            {foodHandoffs.length === 0 ? (
              <tr><td colSpan={5} className={`${tdCls} text-muted-foreground`}>No MealLoop handoffs recorded yet.</td></tr>
            ) : null}
          </tbody>
        </table>
      </Card>
    </DashboardShell>
  );
}
