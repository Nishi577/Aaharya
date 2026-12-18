import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Clock, PackageCheck } from "lucide-react";
import { useState } from "react";

import { RequireRole } from "@/components/require-role";
import { communityNav } from "@/components/role-navs";
import { btnAmber, btnPrimary, btnSecondary, Card, Chip, DashboardShell, tdCls, thCls } from "@/components/warmshift";
import { isBatchPastDeadline } from "@/lib/mealloop";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/community/collections")({
  head: () => ({ meta: [{ title: "MealLoop Collections — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="COMMUNITY_PARTNER">
      <CommunityCollectionsPage />
    </RequireRole>
  ),
});

function CommunityCollectionsPage() {
  const {
    session,
    communityPartners,
    foodBatches,
    donationReservations,
    foodHandoffs,
    reserveSurplus,
    confirmSurplusPickup,
    acknowledgeSurplusReceipt,
  } = useWarmShift();

  const [reserveQty, setReserveQty] = useState<Record<string, string>>({});
  const [ackQty, setAckQty] = useState<Record<string, string>>({});
  const [ackNotes, setAckNotes] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  if (!session) return null;
  const partner = communityPartners.find((cp) => cp.ownerUserId === session.id);
  const partnerName = partner?.name ?? session.orgName;

  const surplusBatches = foodBatches.filter(
    (b) => b.channel === "MEALLOOP_SURPLUS" && b.status === "RELEASED" && b.remainingQuantity > 0,
  );
  const myDonations = donationReservations.filter((d) => d.partnerId === partner?.id);
  const myHandoffs = foodHandoffs.filter((h) => h.partnerId === partner?.id);

  const handleReserve = (batchId: string, maxQty: number) => {
    setError("");
    setMsg("");
    const qty = Number(reserveQty[batchId] ?? maxQty);
    const res = reserveSurplus(batchId, qty);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setMsg(`Reserved ${qty} portions from FoodPass batch ${batchId}.`);
  };

  const handleConfirmPickup = (donationId: string) => {
    setError("");
    setMsg("");
    const res = confirmSurplusPickup(donationId);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setMsg("Pickup confirmed. Acknowledge actual quantity received once inspected.");
  };

  const handleAcknowledge = (donationId: string, defaultQty: number) => {
    setError("");
    setMsg("");
    const actual = Number(ackQty[donationId] ?? defaultQty);
    const note = ackNotes[donationId] ?? "Received hot, sealed, and within declared deadline.";
    const res = acknowledgeSurplusReceipt(donationId, actual, note);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setMsg(`Handover completed: ${actual} portions acknowledged.`);
  };

  return (
    <DashboardShell roleLabel="Approved Food Partner" orgName={partnerName} items={communityNav}>
      <p className="label-mono text-success">MealLoop Redistribution &amp; FoodPass Traceability</p>
      <h1 className="mt-1 text-3xl font-semibold text-primary">Surplus Food Collections</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Donations are tracked separately from commercial meal redemptions. Verify preparation time, allergens, and safe-consumption deadlines before collecting.
      </p>

      {msg ? <p role="status" className="mt-4 rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-medium text-success">{msg}</p> : null}
      {error ? <p role="alert" className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{error}</p> : null}

      <h2 className="mt-8 text-xl font-semibold text-primary">Available Surplus FoodBatches ({surplusBatches.length})</h2>
      <div className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-2">
        {surplusBatches.map((batch) => {
          const pastDeadline = isBatchPastDeadline(batch);
          return (
            <Card key={batch.id} className="flex flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="label-mono text-accent">FoodPass · {batch.id}</p>
                  <h3 className="mt-1 text-xl font-semibold text-primary">{batch.kitchenName}</h3>
                </div>
                <Chip status={pastDeadline ? "EXPIRED" : batch.status} />
              </div>
              <p className="mt-3 text-sm font-medium text-foreground">{batch.foodDescription}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-border bg-background p-3 text-xs">
                <div>
                  <dt className="label-mono text-muted-foreground">Available Portions</dt>
                  <dd className="mt-1 font-mono text-base font-semibold text-primary">{batch.remainingQuantity}</dd>
                </div>
                <div>
                  <dt className="label-mono text-muted-foreground">Use-By Deadline</dt>
                  <dd className="mt-1 font-mono font-medium text-destructive">
                    <Clock className="mr-1 inline h-3.5 w-3.5" />
                    {new Date(batch.safeConsumeBy).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                  </dd>
                </div>
                <div>
                  <dt className="label-mono text-muted-foreground">Allergens</dt>
                  <dd className="mt-1">{batch.allergens}</dd>
                </div>
                <div>
                  <dt className="label-mono text-muted-foreground">Handling</dt>
                  <dd className="mt-1">{batch.handlingRequirements}</dd>
                </div>
              </dl>
              <div className="mt-auto flex items-center gap-3 pt-4">
                <input
                  type="number"
                  min={1}
                  max={batch.remainingQuantity}
                  value={reserveQty[batch.id] ?? String(batch.remainingQuantity)}
                  onChange={(e) => setReserveQty({ ...reserveQty, [batch.id]: e.target.value })}
                  aria-label={`Portions to reserve from ${batch.id}`}
                  className="w-24 rounded-lg border border-border bg-card px-3 py-2 font-mono text-sm"
                />
                <button
                  type="button"
                  disabled={pastDeadline}
                  onClick={() => handleReserve(batch.id, batch.remainingQuantity)}
                  className={`${btnAmber} flex-1`}
                >
                  <PackageCheck className="h-4 w-4" /> Reserve Surplus
                </button>
              </div>
            </Card>
          );
        })}
        {surplusBatches.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground md:col-span-2">
            No unclaimed MealLoop batches are currently released. Check back as partner kitchens close tonight.
          </Card>
        ) : null}
      </div>

      {/* Donation Reservations & Acknowledgment */}
      <h2 className="mt-10 text-xl font-semibold text-primary">Your Collection Reservations ({myDonations.length})</h2>
      <div className="mt-3 space-y-4">
        {myDonations.map((d) => (
          <Card key={d.id} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="label-mono text-muted-foreground">{d.id} · Batch {d.batchId}</p>
                <p className="mt-1 text-lg font-semibold text-primary">
                  {d.kitchenName} — {d.quantityReserved} portions reserved
                </p>
              </div>
              <Chip status={d.status} />
            </div>

            {d.status === "RESERVED" ? (
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
                <button type="button" onClick={() => handleConfirmPickup(d.id)} className={btnSecondary}>
                  Confirm Pickup Started / Collected
                </button>
              </div>
            ) : null}

            {(d.status === "PICKUP_CONFIRMED" || d.status === "RESERVED") ? (
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-12">
                <label className="block text-xs font-medium sm:col-span-3">
                  Actual Qty Received
                  <input
                    type="number"
                    min={0}
                    value={ackQty[d.id] ?? String(d.quantityReserved)}
                    onChange={(e) => setAckQty({ ...ackQty, [d.id]: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 font-mono text-sm"
                  />
                </label>
                <label className="block text-xs font-medium sm:col-span-6">
                  Condition &amp; Temperature Notes
                  <input
                    value={ackNotes[d.id] ?? ""}
                    onChange={(e) => setAckNotes({ ...ackNotes, [d.id]: e.target.value })}
                    placeholder="Sealed containers, warm on handover"
                    className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
                  />
                </label>
                <div className="flex items-end sm:col-span-3">
                  <button
                    type="button"
                    onClick={() => handleAcknowledge(d.id, d.quantityReserved)}
                    className={`${btnPrimary} w-full`}
                  >
                    <CheckCircle2 className="h-4 w-4" /> Acknowledge Receipt
                  </button>
                </div>
              </div>
            ) : null}
          </Card>
        ))}
      </div>

      {/* Handover History */}
      {myHandoffs.length > 0 ? (
        <>
          <h2 className="mt-10 text-xl font-semibold text-primary">FoodHandoff Traceability History</h2>
          <Card className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={thCls}>Handoff ID</th>
                  <th className={thCls}>Batch</th>
                  <th className={thCls}>Kitchen</th>
                  <th className={thCls}>Reserved vs Received</th>
                  <th className={thCls}>Notes</th>
                  <th className={thCls}>Acknowledged</th>
                </tr>
              </thead>
              <tbody>
                {myHandoffs.map((h) => (
                  <tr key={h.id}>
                    <td className={`${tdCls} font-mono text-xs`}>{h.id}</td>
                    <td className={`${tdCls} font-mono text-xs`}>{h.batchId}</td>
                    <td className={tdCls}>{h.kitchenName}</td>
                    <td className={`${tdCls} font-mono`}>{h.actualQuantityReceived ?? "—"} / {h.quantityReserved}</td>
                    <td className={tdCls}>{h.conditionNotes || "—"}</td>
                    <td className={`${tdCls} font-mono text-xs`}>
                      {h.acknowledgedAt ? new Date(h.acknowledgedAt).toLocaleString("en-IN") : "Pending"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      ) : null}
    </DashboardShell>
  );
}
