import { createFileRoute } from "@tanstack/react-router";
import { ScanLine } from "lucide-react";
import { useState, type FormEvent } from "react";

import { RequireRole } from "@/components/require-role";
import { kitchenNav } from "@/components/role-navs";
import { btnPrimary, Card, Chip, DashboardShell, tdCls, thCls } from "@/components/warmshift";
import { MEAL_PRICE, rupees } from "@/data";
import { normaliseCode, type ScanResult } from "@/lib/reservations";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/kitchen/redemptions")({
  head: () => ({ meta: [{ title: "QR Redemptions — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="RESTAURANT">
      <KitchenRedemptionsPage />
    </RequireRole>
  ),
});

const failureCopy: Partial<Record<ScanResult, [string, string]>> = {
  already: ["Duplicate Redemption Blocked", "This pass code has already been redeemed. Do not serve twice."],
  expired: ["Token Expired", "The 90-second reservation hold expired and credit was restored."],
  cancelled: ["Reservation Cancelled", "This meal reservation was cancelled."],
  unknown: ["Code Not Recognised", "No active reservation matches this token at your kitchen."],
};

function KitchenRedemptionsPage() {
  const { session, kitchenPartners, reservations, qrRedemptions, scanToken } = useWarmShift();
  const [code, setCode] = useState("");
  const [outcome, setOutcome] = useState<{ result: ScanResult; code: string } | null>(null);

  if (!session) return null;
  const kitchen = kitchenPartners.find((k) => k.ownerUserId === session.id);
  const kitchenName = kitchen?.name ?? session.orgName;
  const myReservations = reservations.filter((r) => r.kitchen === kitchenName);
  const myRedemptions = qrRedemptions.filter((q) => q.kitchenName === kitchenName);

  const handleScan = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    const result = scanToken(code, kitchenName);
    setOutcome({ result, code: normaliseCode(code) });
  };

  const failure = outcome ? failureCopy[outcome.result] : undefined;

  return (
    <DashboardShell roleLabel="Approved Kitchen" orgName={kitchenName} items={kitchenNav}>
      <p className="label-mono text-accent">Counter Verification</p>
      <h1 className="mt-1 text-3xl font-semibold text-primary">QR Pass Scanner &amp; Redemptions</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Every pass can be redeemed exactly once. Duplicate scans are automatically rejected and logged.
      </p>

      <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-5">
          <div className="flex items-center gap-2 text-primary">
            <ScanLine className="h-5 w-5 text-accent" />
            <h2 className="text-xl font-semibold">Redeem Worker QR Token</h2>
          </div>
          <form onSubmit={handleScan} className="mt-4 space-y-4">
            <label className="block text-sm font-medium">
              Pass Code
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="WS-XXXX-XXXX"
                autoComplete="off"
                className="mt-1.5 w-full rounded-lg border border-border bg-card px-3.5 py-2.5 font-mono text-lg tracking-wider uppercase focus-visible:border-primary"
              />
            </label>
            <button type="submit" className={`${btnPrimary} w-full`}>Redeem Meal Pass</button>
          </form>

          <div className="mt-5">
            {outcome?.result === "redeemed" ? (
              <div role="status" className="rounded-lg border border-success bg-success/10 p-4">
                <p className="font-semibold text-success">Meal Redeemed</p>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {outcome.code} · {rupees(MEAL_PRICE)} recorded on settlement ledger
                </p>
              </div>
            ) : null}
            {outcome && failure ? (
              <div role="alert" className="rounded-lg border border-destructive bg-destructive/10 p-4">
                <p className="font-semibold text-destructive">{failure[0]}</p>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {outcome.code} · {failure[1]}
                </p>
              </div>
            ) : null}
          </div>
        </Card>

        <Card className="overflow-x-auto lg:col-span-7">
          <p className="label-mono border-b border-border px-4 py-3 text-muted-foreground">
            Active &amp; Recent Reservations ({myReservations.length})
          </p>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={thCls}>Token</th>
                <th className={thCls}>Worker</th>
                <th className={thCls}>Sponsor</th>
                <th className={thCls}>Status</th>
              </tr>
            </thead>
            <tbody>
              {[...myReservations].reverse().map((r) => (
                <tr key={r.id}>
                  <td className={`${tdCls} font-mono text-xs font-semibold text-primary`}>{r.token}</td>
                  <td className={tdCls}>{r.worker}</td>
                  <td className={tdCls}>{r.sponsor}</td>
                  <td className={tdCls}><Chip status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      {myRedemptions.length > 0 ? (
        <div className="mt-8">
          <h2 className="text-xl font-semibold text-primary">Verified QR Redemptions Log</h2>
          <Card className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={thCls}>Token</th>
                  <th className={thCls}>Worker</th>
                  <th className={thCls}>Payable</th>
                  <th className={thCls}>Redeemed At</th>
                </tr>
              </thead>
              <tbody>
                {myRedemptions.map((q) => (
                  <tr key={q.id}>
                    <td className={`${tdCls} font-mono text-xs`}>{q.token}</td>
                    <td className={tdCls}>{q.workerName}</td>
                    <td className={`${tdCls} font-mono`}>{rupees(q.amountPayable)}</td>
                    <td className={`${tdCls} font-mono text-xs`}>{new Date(q.redeemedAt).toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      ) : null}
    </DashboardShell>
  );
}
