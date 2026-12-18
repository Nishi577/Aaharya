import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, PackageCheck } from "lucide-react";
import { useState } from "react";

import { RequireRole } from "@/components/require-role";
import { communityNav } from "@/components/role-navs";
import { btnAmber, btnPrimary, btnSecondary, Card, Chip, DashboardShell, Stat, tdCls, thCls } from "@/components/warmshift";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/community/dashboard")({
  head: () => ({ meta: [{ title: "Community Partner Dashboard — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="COMMUNITY_PARTNER">
      <CommunityDashboardPage />
    </RequireRole>
  ),
});

function CommunityDashboardPage() {
  const {
    session,
    communityPartners,
    workerVerifications,
    foodBatches,
    donationReservations,
    foodHandoffs,
    partnerConfirmWorker,
  } = useWarmShift();
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  if (!session) return null;
  const partner = communityPartners.find((cp) => cp.ownerUserId === session.id);
  const partnerName = partner?.name ?? session.orgName;

  const pendingWorkers = workerVerifications.filter(
    (v) => v.pathway === "COMMUNITY" && v.targetPartnerId === partner?.id,
  );
  const availableBatches = foodBatches.filter(
    (b) => b.channel === "MEALLOOP_SURPLUS" && b.status === "RELEASED" && b.remainingQuantity > 0,
  );
  const myReservations = donationReservations.filter((r) => r.partnerId === partner?.id);
  const totalCollected = foodHandoffs
    .filter((h) => h.partnerId === partner?.id)
    .reduce((sum, h) => sum + (h.actualQuantityReceived ?? h.quantityReserved), 0);

  const handleConfirm = async (verificationId: string, confirm: boolean) => {
    setError("");
    setMsg("");
    const res = await partnerConfirmWorker(
      verificationId,
      confirm,
      confirm ? undefined : "Community association could not be verified.",
    );
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setMsg(
      confirm
        ? "Worker association confirmed and forwarded to Aaharya Admin for final approval."
        : "Community verification request rejected.",
    );
  };

  return (
    <DashboardShell roleLabel="Approved Food Partner" orgName={partnerName} items={communityNav}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-mono text-accent">{partner?.operatingRegion ?? "Community Network"} · Capacity {partner?.receivingCapacity ?? 50} portions</p>
          <h1 className="mt-1 text-3xl font-semibold text-primary">{partnerName}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Confirm informal night-shift workers and coordinate MealLoop surplus collections.
          </p>
        </div>
        <Link to="/community/collections" className={btnAmber}>
          <PackageCheck className="h-4 w-4" /> Browse Surplus Collections <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Available Surplus Batches" value={String(availableBatches.length)} sub="ready for collection" />
        <Stat label="Active Reservations" value={String(myReservations.filter((r) => r.status !== "COMPLETED").length)} sub="in pickup flow" />
        <Stat label="Portions Received" value={String(totalCollected)} sub="acknowledged handoffs" />
        <Stat label="Worker Confirmations" value={String(pendingWorkers.filter((w) => w.status === "PENDING_PARTNER_APPROVAL").length)} sub="awaiting your confirmation" />
      </div>

      {msg ? <p role="status" className="mt-5 rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-medium text-success">{msg}</p> : null}
      {error ? <p role="alert" className="mt-5 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{error}</p> : null}

      <h2 className="mt-9 text-xl font-semibold text-primary">Community Worker Verification Requests ({pendingWorkers.length})</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Confirming an independent worker forwards their application to Aaharya Admin for final ShiftProof approval.
      </p>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Worker</th>
              <th className={thCls}>Category &amp; Details</th>
              <th className={thCls}>Submitted</th>
              <th className={thCls}>Status</th>
              <th className={thCls}>Action</th>
            </tr>
          </thead>
          <tbody>
            {pendingWorkers.map((v) => (
              <tr key={v.id}>
                <td className={tdCls}>
                  <p className="font-semibold text-primary">{v.workerName}</p>
                  <p className="text-xs text-muted-foreground">{v.workerEmail} · {v.workerMobile}</p>
                </td>
                <td className={tdCls}>
                  <p className="font-medium">{v.workCategory}</p>
                  <p className="text-xs text-muted-foreground">{v.summaryNote}</p>
                </td>
                <td className={`${tdCls} font-mono text-xs`}>{new Date(v.submittedAt).toLocaleDateString("en-IN")}</td>
                <td className={tdCls}><Chip status={v.status} /></td>
                <td className={tdCls}>
                  {v.status === "PENDING_PARTNER_APPROVAL" ? (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => handleConfirm(v.id, true)} className={btnPrimary}>
                        Confirm Association
                      </button>
                      <button type="button" onClick={() => handleConfirm(v.id, false)} className={btnSecondary}>
                        Reject
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">Reviewed</span>
                  )}
                </td>
              </tr>
            ))}
            {pendingWorkers.length === 0 ? (
              <tr>
                <td colSpan={5} className={`${tdCls} text-muted-foreground`}>
                  No community verification applications assigned to {partnerName}.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </Card>
    </DashboardShell>
  );
}
