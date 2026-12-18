import { createFileRoute } from "@tanstack/react-router";
import { Eye } from "lucide-react";
import { useState } from "react";

import { RequireRole } from "@/components/require-role";
import { adminNav } from "@/components/role-navs";
import { btnPrimary, btnSecondary, Card, Chip, DashboardShell, Modal, tdCls, thCls } from "@/components/warmshift";
import { cn } from "@/lib/utils";
import { useWarmShift } from "@/store";
import type { WorkerVerification } from "@/types/warmshift";

export const Route = createFileRoute("/admin/verifications")({
  head: () => ({ meta: [{ title: "ShiftProof Verifications — Admin — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="ADMIN">
      <AdminVerificationsPage />
    </RequireRole>
  ),
});

function AdminVerificationsPage() {
  const { workerVerifications, verificationEvidence, adminReviewVerification } = useWarmShift();
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "EMPLOYER" | "GIG_PLATFORM" | "COMMUNITY" | "VERIFIED" | "REJECTED" | "SUSPENDED">("ALL");
  const [selected, setSelected] = useState<WorkerVerification | null>(null);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");

  const filtered = workerVerifications.filter((v) => {
    if (filter === "ALL") return true;
    if (filter === "PENDING") return v.status.startsWith("PENDING");
    if (filter === "EMPLOYER" || filter === "GIG_PLATFORM" || filter === "COMMUNITY") return v.pathway === filter;
    return v.status === filter;
  });

  const handleDecision = async (
    ver: WorkerVerification,
    decision: "APPROVE" | "REJECT" | "REQUEST_EVIDENCE" | "SUSPEND" | "REACTIVATE",
  ) => {
    const res = await adminReviewVerification(ver.id, decision, reason);
    if (res.ok) {
      setMsg(`Updated ${ver.workerName} (${ver.pathway}) → ${decision}.`);
      setReason("");
      setSelected(null);
    }
  };

  const evidenceFor = (verId: string) =>
    verificationEvidence.filter((e) => e.verificationId === verId);

  return (
    <DashboardShell roleLabel="Aaharya Admin" orgName="Trust & Operations Console" items={adminNav}>
      <p className="label-mono text-accent">ShiftProof Operations</p>
      <h1 className="mt-1 text-3xl font-semibold text-primary">Worker Verification Queue</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Inspect applications, examine uploaded gig/community evidence, and approve, reject, request evidence, suspend, or reactivate passes.
      </p>

      {msg ? <p role="status" className="mt-4 rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-medium text-success">{msg}</p> : null}

      <div className="mt-6 flex flex-wrap gap-2">
        {(["ALL", "PENDING", "EMPLOYER", "GIG_PLATFORM", "COMMUNITY", "VERIFIED", "REJECTED", "SUSPENDED"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={cn(
              "cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium",
              filter === tab ? "border-primary bg-primary text-white" : "border-border bg-card text-foreground hover:border-primary",
            )}
          >
            {tab.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      <Card className="mt-5 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Applicant</th>
              <th className={thCls}>Pathway &amp; Source</th>
              <th className={thCls}>Submitted</th>
              <th className={thCls}>Status</th>
              <th className={thCls}>Review</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((v) => (
              <tr key={v.id}>
                <td className={tdCls}>
                  <p className="font-semibold text-primary">{v.workerName}</p>
                  <p className="text-xs text-muted-foreground">{v.workCategory} · {v.workerEmail}</p>
                </td>
                <td className={tdCls}>
                  <Chip status={v.pathway} />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {v.targetOrganisationName ||
                      v.targetPartnerName ||
                      v.platformLinks?.map((p) => `${p.platform} (${p.platformWorkerId})`).join(", ") ||
                      "—"}
                  </p>
                </td>
                <td className={`${tdCls} font-mono text-xs`}>{new Date(v.submittedAt).toLocaleDateString("en-IN")}</td>
                <td className={tdCls}><Chip status={v.status} /></td>
                <td className={tdCls}>
                  <button type="button" onClick={() => setSelected(v)} className={btnSecondary}>
                    <Eye className="h-4 w-4" /> Inspect &amp; Decide
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr><td colSpan={5} className={`${tdCls} text-muted-foreground`}>No matching verification applications.</td></tr>
            ) : null}
          </tbody>
        </table>
      </Card>

      {selected ? (
        <Modal title={`Review Application · ${selected.workerName}`} onClose={() => setSelected(null)}>
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-muted-foreground">{selected.id}</span>
              <Chip status={selected.status} />
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-background p-4">
              <div><dt className="label-mono text-muted-foreground">Applicant</dt><dd className="mt-1 font-medium">{selected.workerName}</dd></div>
              <div><dt className="label-mono text-muted-foreground">Work Category</dt><dd className="mt-1">{selected.workCategory}</dd></div>
              <div><dt className="label-mono text-muted-foreground">Email / Mobile</dt><dd className="mt-1">{selected.workerEmail} · {selected.workerMobile}</dd></div>
              <div><dt className="label-mono text-muted-foreground">Pathway</dt><dd className="mt-1">{selected.pathway}</dd></div>
              {selected.targetOrganisationName ? (
                <div className="col-span-2">
                  <dt className="label-mono text-muted-foreground">Organisation &amp; Employee ID</dt>
                  <dd className="mt-1">{selected.targetOrganisationName} · ID: {selected.employeeId || "—"} (Employer confirmed: {selected.employerConfirmed ? "Yes" : "No"})</dd>
                </div>
              ) : null}
              {selected.targetPartnerName ? (
                <div className="col-span-2">
                  <dt className="label-mono text-muted-foreground">Community Partner</dt>
                  <dd className="mt-1">{selected.targetPartnerName} (Partner confirmed: {selected.partnerConfirmed ? "Yes" : "No"})</dd>
                </div>
              ) : null}
              {selected.platformLinks && selected.platformLinks.length > 0 ? (
                <div className="col-span-2">
                  <dt className="label-mono text-muted-foreground">Gig Platform IDs</dt>
                  <dd className="mt-1 space-y-1">
                    {selected.platformLinks.map((lp) => (
                      <div key={lp.id} className="font-mono text-xs">
                        {lp.platform}: {lp.platformWorkerId} (Mobile: {lp.registeredMobile})
                      </div>
                    ))}
                  </dd>
                </div>
              ) : null}
              <div className="col-span-2">
                <dt className="label-mono text-muted-foreground">Applicant Statement</dt>
                <dd className="mt-1">{selected.summaryNote}</dd>
              </div>
            </dl>

            {/* Supporting evidence */}
            <div>
              <p className="label-mono text-muted-foreground">Supporting Evidence ({evidenceFor(selected.id).length})</p>
              <div className="mt-2 space-y-2">
                {evidenceFor(selected.id).map((ev) => (
                  <div key={ev.id} className="rounded-lg border border-border bg-card p-3">
                    <p className="font-medium text-primary">{ev.label} — {ev.fileName}</p>
                    {ev.dataUrl.startsWith("data:image/") ? (
                      <img src={ev.dataUrl} alt={ev.label} className="mt-2 max-h-48 rounded border border-border object-contain" />
                    ) : null}
                  </div>
                ))}
                {evidenceFor(selected.id).length === 0 ? (
                  <p className="text-xs text-muted-foreground">No file evidence attached.</p>
                ) : null}
              </div>
            </div>

            <label className="block text-sm font-medium">
              Review Note / Rejection Reason
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Required if rejecting or requesting additional evidence"
                className="mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
              />
            </label>

            <div className="flex flex-wrap gap-2 pt-2">
              <button type="button" onClick={() => handleDecision(selected, "APPROVE")} className={btnPrimary}>
                Approve &amp; Issue Pass
              </button>
              <button type="button" onClick={() => handleDecision(selected, "REQUEST_EVIDENCE")} className={btnSecondary}>
                Request Additional Evidence
              </button>
              <button type="button" onClick={() => handleDecision(selected, "REJECT")} className="rounded-lg border border-destructive px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10">
                Reject
              </button>
              {selected.status === "VERIFIED" ? (
                <button type="button" onClick={() => handleDecision(selected, "SUSPEND")} className="rounded-lg border border-destructive px-3 py-2 text-sm font-medium text-destructive">
                  Suspend
                </button>
              ) : null}
              {selected.status === "SUSPENDED" ? (
                <button type="button" onClick={() => handleDecision(selected, "REACTIVATE")} className={btnSecondary}>
                  Reactivate
                </button>
              ) : null}
            </div>
          </div>
        </Modal>
      ) : null}
    </DashboardShell>
  );
}
