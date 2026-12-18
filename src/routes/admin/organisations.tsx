import { createFileRoute } from "@tanstack/react-router";
import { Eye } from "lucide-react";
import { useState } from "react";

import { RequireRole } from "@/components/require-role";
import { adminNav } from "@/components/role-navs";
import { btnPrimary, btnSecondary, Card, Chip, DashboardShell, Modal, tdCls, thCls } from "@/components/warmshift";
import { useWarmShift } from "@/store";
import type { ApprovalStatus, Organisation } from "@/types/warmshift";

export const Route = createFileRoute("/admin/organisations")({
  head: () => ({ meta: [{ title: "Organisations — Admin — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="ADMIN">
      <AdminOrganisationsPage />
    </RequireRole>
  ),
});

function AdminOrganisationsPage() {
  const { organisations, adminReviewOrganisation } = useWarmShift();
  const [selected, setSelected] = useState<Organisation | null>(null);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");

  const decide = async (org: Organisation, status: ApprovalStatus) => {
    const res = await adminReviewOrganisation(org.id, status, reason);
    if (res.ok) {
      setMsg(`${org.name} updated to ${status}.`);
      setReason("");
      setSelected(null);
    }
  };

  return (
    <DashboardShell roleLabel="Aaharya Admin" orgName="Trust & Operations Console" items={adminNav}>
      <p className="label-mono text-accent">Sponsor Governance</p>
      <h1 className="mt-1 text-3xl font-semibold text-primary">Organisation &amp; Sponsor Registrations</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Approve or reject societies, hospitals, malls, companies, and contract security agencies.
      </p>

      {msg ? <p role="status" className="mt-4 rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-medium text-success">{msg}</p> : null}

      <Card className="mt-6 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Organisation</th>
              <th className={thCls}>Category</th>
              <th className={thCls}>Contact</th>
              <th className={thCls}>Status</th>
              <th className={thCls}>Review</th>
            </tr>
          </thead>
          <tbody>
            {organisations.map((org) => (
              <tr key={org.id}>
                <td className={tdCls}>
                  <p className="font-semibold text-primary">{org.name}</p>
                  <p className="text-xs text-muted-foreground">{org.location}</p>
                </td>
                <td className={tdCls}>
                  {org.category}
                  {org.isStaffingAgency ? <span className="block text-xs text-accent">Staffing / Security Agency</span> : null}
                </td>
                <td className={tdCls}>
                  <p>{org.contactPerson}</p>
                  <p className="text-xs text-muted-foreground">{org.email} · {org.mobile}</p>
                </td>
                <td className={tdCls}><Chip status={org.approvalStatus} /></td>
                <td className={tdCls}>
                  <button type="button" onClick={() => setSelected(org)} className={btnSecondary}>
                    <Eye className="h-4 w-4" /> Review
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {selected ? (
        <Modal title={`Organisation Review · ${selected.name}`} onClose={() => setSelected(null)}>
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-background p-4">
              <div><dt className="label-mono text-muted-foreground">Category</dt><dd className="mt-1">{selected.category}</dd></div>
              <div><dt className="label-mono text-muted-foreground">Status</dt><dd className="mt-1"><Chip status={selected.approvalStatus} /></dd></div>
              <div className="col-span-2"><dt className="label-mono text-muted-foreground">Address</dt><dd className="mt-1">{selected.address}</dd></div>
              <div className="col-span-2"><dt className="label-mono text-muted-foreground">Supporting Details</dt><dd className="mt-1">{selected.supportingDetails}</dd></div>
              {selected.documentName ? (
                <div className="col-span-2"><dt className="label-mono text-muted-foreground">Document</dt><dd className="mt-1 font-mono text-xs">{selected.documentName}</dd></div>
              ) : null}
            </dl>
            <label className="block font-medium">
              Review Reason / Notes
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => decide(selected, "APPROVED")} className={btnPrimary}>Approve</button>
              <button type="button" onClick={() => decide(selected, "NEEDS_EVIDENCE")} className={btnSecondary}>Request Evidence</button>
              <button type="button" onClick={() => decide(selected, "REJECTED")} className="rounded-lg border border-destructive px-3 py-2 text-sm text-destructive">Reject</button>
              <button type="button" onClick={() => decide(selected, "SUSPENDED")} className="rounded-lg border border-destructive px-3 py-2 text-sm text-destructive">Suspend</button>
            </div>
          </div>
        </Modal>
      ) : null}
    </DashboardShell>
  );
}
