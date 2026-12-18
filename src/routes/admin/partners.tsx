import { createFileRoute } from "@tanstack/react-router";
import { Eye } from "lucide-react";
import { useState } from "react";

import { RequireRole } from "@/components/require-role";
import { adminNav } from "@/components/role-navs";
import { btnPrimary, btnSecondary, Card, Chip, DashboardShell, Modal, tdCls, thCls } from "@/components/warmshift";
import { useWarmShift } from "@/store";
import type { ApprovalStatus, CommunityPartner, KitchenPartner } from "@/types/warmshift";

export const Route = createFileRoute("/admin/partners")({
  head: () => ({ meta: [{ title: "Kitchens & Partners — Admin — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="ADMIN">
      <AdminPartnersPage />
    </RequireRole>
  ),
});

function AdminPartnersPage() {
  const { kitchenPartners, communityPartners, adminReviewKitchen, adminReviewCommunityPartner } = useWarmShift();
  const [selectedKitchen, setSelectedKitchen] = useState<KitchenPartner | null>(null);
  const [selectedCP, setSelectedCP] = useState<CommunityPartner | null>(null);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");

  const decideKitchen = async (k: KitchenPartner, status: ApprovalStatus) => {
    const res = await adminReviewKitchen(k.id, status, reason);
    if (res.ok) {
      setMsg(`Kitchen ${k.name} → ${status}.`);
      setReason("");
      setSelectedKitchen(null);
    }
  };

  const decideCP = async (cp: CommunityPartner, status: ApprovalStatus) => {
    const res = await adminReviewCommunityPartner(cp.id, status, reason);
    if (res.ok) {
      setMsg(`Community Partner ${cp.name} → ${status}.`);
      setReason("");
      setSelectedCP(null);
    }
  };

  return (
    <DashboardShell roleLabel="Aaharya Admin" orgName="Trust & Operations Console" items={adminNav}>
      <p className="label-mono text-accent">Supply &amp; Redistribution Partners</p>
      <h1 className="mt-1 text-3xl font-semibold text-primary">Kitchens &amp; Community Food Partners</h1>

      {msg ? <p role="status" className="mt-4 rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-medium text-success">{msg}</p> : null}

      <h2 className="mt-7 text-xl font-semibold text-primary">Restaurant &amp; Kitchen Partners ({kitchenPartners.length})</h2>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Kitchen</th>
              <th className={thCls}>FSSAI &amp; Hours</th>
              <th className={thCls}>Owner</th>
              <th className={thCls}>Status</th>
              <th className={thCls}>Review</th>
            </tr>
          </thead>
          <tbody>
            {kitchenPartners.map((k) => (
              <tr key={k.id}>
                <td className={tdCls}>
                  <p className="font-semibold text-primary">{k.name}</p>
                  <p className="text-xs text-muted-foreground">{k.area} · {k.category}</p>
                </td>
                <td className={tdCls}>
                  <p className="font-mono text-xs">{k.fssaiNumber}</p>
                  <p className="text-xs text-muted-foreground">{k.operatingHours}</p>
                </td>
                <td className={tdCls}>
                  <p>{k.ownerName}</p>
                  <p className="text-xs text-muted-foreground">{k.email}</p>
                </td>
                <td className={tdCls}><Chip status={k.approvalStatus} /></td>
                <td className={tdCls}>
                  <button type="button" onClick={() => setSelectedKitchen(k)} className={btnSecondary}>
                    <Eye className="h-4 w-4" /> Review
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <h2 className="mt-10 text-xl font-semibold text-primary">Community Food Partners ({communityPartners.length})</h2>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Partner</th>
              <th className={thCls}>Region &amp; Capacity</th>
              <th className={thCls}>Contact</th>
              <th className={thCls}>Status</th>
              <th className={thCls}>Review</th>
            </tr>
          </thead>
          <tbody>
            {communityPartners.map((cp) => (
              <tr key={cp.id}>
                <td className={tdCls}>
                  <p className="font-semibold text-primary">{cp.name}</p>
                  <p className="text-xs text-muted-foreground">{cp.registrationDetails}</p>
                </td>
                <td className={tdCls}>
                  <p>{cp.operatingRegion}</p>
                  <p className="text-xs text-muted-foreground">{cp.receivingCapacity} portions/night</p>
                </td>
                <td className={tdCls}>
                  <p>{cp.contactPerson}</p>
                  <p className="text-xs text-muted-foreground">{cp.email}</p>
                </td>
                <td className={tdCls}><Chip status={cp.approvalStatus} /></td>
                <td className={tdCls}>
                  <button type="button" onClick={() => setSelectedCP(cp)} className={btnSecondary}>
                    <Eye className="h-4 w-4" /> Review
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {selectedKitchen ? (
        <Modal title={`Kitchen Review · ${selectedKitchen.name}`} onClose={() => setSelectedKitchen(null)}>
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-background p-4">
              <div><dt className="label-mono text-muted-foreground">FSSAI Licence</dt><dd className="mt-1 font-mono">{selectedKitchen.fssaiNumber}</dd></div>
              <div><dt className="label-mono text-muted-foreground">Operating Hours</dt><dd className="mt-1">{selectedKitchen.operatingHours}</dd></div>
              <div className="col-span-2"><dt className="label-mono text-muted-foreground">Address</dt><dd className="mt-1">{selectedKitchen.address}</dd></div>
              <div className="col-span-2"><dt className="label-mono text-muted-foreground">Info</dt><dd className="mt-1">{selectedKitchen.supportingInfo || "—"}</dd></div>
            </dl>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Admin notes or rejection reason"
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => decideKitchen(selectedKitchen, "APPROVED")} className={btnPrimary}>Approve</button>
              <button type="button" onClick={() => decideKitchen(selectedKitchen, "NEEDS_EVIDENCE")} className={btnSecondary}>Request Evidence</button>
              <button type="button" onClick={() => decideKitchen(selectedKitchen, "REJECTED")} className="rounded-lg border border-destructive px-3 py-2 text-sm text-destructive">Reject</button>
              <button type="button" onClick={() => decideKitchen(selectedKitchen, "SUSPENDED")} className="rounded-lg border border-destructive px-3 py-2 text-sm text-destructive">Suspend</button>
            </div>
          </div>
        </Modal>
      ) : null}

      {selectedCP ? (
        <Modal title={`Community Partner Review · ${selectedCP.name}`} onClose={() => setSelectedCP(null)}>
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-background p-4">
              <div className="col-span-2"><dt className="label-mono text-muted-foreground">Registration</dt><dd className="mt-1">{selectedCP.registrationDetails}</dd></div>
              <div><dt className="label-mono text-muted-foreground">Region</dt><dd className="mt-1">{selectedCP.operatingRegion}</dd></div>
              <div><dt className="label-mono text-muted-foreground">Capacity</dt><dd className="mt-1">{selectedCP.receivingCapacity} portions</dd></div>
              <div className="col-span-2"><dt className="label-mono text-muted-foreground">Accepted Food</dt><dd className="mt-1">{selectedCP.acceptedCategories.join(", ")}</dd></div>
            </dl>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Admin notes or rejection reason"
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => decideCP(selectedCP, "APPROVED")} className={btnPrimary}>Approve</button>
              <button type="button" onClick={() => decideCP(selectedCP, "NEEDS_EVIDENCE")} className={btnSecondary}>Request Evidence</button>
              <button type="button" onClick={() => decideCP(selectedCP, "REJECTED")} className="rounded-lg border border-destructive px-3 py-2 text-sm text-destructive">Reject</button>
              <button type="button" onClick={() => decideCP(selectedCP, "SUSPENDED")} className="rounded-lg border border-destructive px-3 py-2 text-sm text-destructive">Suspend</button>
            </div>
          </div>
        </Modal>
      ) : null}
    </DashboardShell>
  );
}
