import { createFileRoute } from "@tanstack/react-router";
import { Clock, Eye, Plus, UserCheck } from "lucide-react";
import { useState, type FormEvent } from "react";

import { RequireRole } from "@/components/require-role";
import { sponsorNav } from "@/components/role-navs";
import { btnPrimary, btnSecondary, Card, Chip, DashboardShell, Modal, tdCls, thCls } from "@/components/warmshift";
import { WORKER_CATEGORIES } from "@/lib/access";
import { useWarmShift } from "@/store";
import type { WorkerVerification } from "@/types/warmshift";

export const Route = createFileRoute("/sponsor/workers")({
  head: () => ({ meta: [{ title: "Workforce & Shifts — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="SPONSOR">
      <SponsorWorkersPage />
    </RequireRole>
  ),
});

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm focus-visible:border-primary";

function SponsorWorkersPage() {
  const {
    session,
    organisations,
    workerVerifications,
    organisationMembers,
    workerInvitations,
    workShifts,
    sponsorReviewWorker,
    sponsorClaimUnlinkedRequest,
    sponsorAddMember,
    createWorkShift,
  } = useWarmShift();

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<WorkerVerification | null>(null);

  const [workerName, setWorkerName] = useState("");
  const [workerEmail, setWorkerEmail] = useState("");
  const [workerMobile, setWorkerMobile] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [workCategory, setWorkCategory] = useState<string>(WORKER_CATEGORIES[0]);
  const [designation, setDesignation] = useState("");
  const [shiftTiming, setShiftTiming] = useState("10:00 PM – 6:00 AM");

  const [shiftTitle, setShiftTitle] = useState("");
  const [shiftCategory, setShiftCategory] = useState<string>(WORKER_CATEGORIES[0]);
  const [shiftWindow, setShiftWindow] = useState("10:00 PM – 06:00 AM");
  const [activationCode, setActivationCode] = useState("");
  const [shiftDate, setShiftDate] = useState("2026-12-18");

  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  if (!session) return null;
  const org = organisations.find((o) => o.ownerUserId === session.id);
  if (!org) {
    return (
      <DashboardShell roleLabel="Sponsor" orgName={session.orgName} items={sponsorNav}>
        <Card className="p-6 text-sm text-muted-foreground">
          Organisation profile for {session.orgName} is loading.
        </Card>
      </DashboardShell>
    );
  }

  const orgVerifications = workerVerifications.filter(
    (v) => v.pathway === "EMPLOYER" && v.targetOrganisationId === org.id,
  );
  const unlinkedRequests = workerVerifications.filter(
    (v) => v.pathway === "EMPLOYER" && !v.targetOrganisationId && v.status === "PENDING_EMPLOYER_APPROVAL",
  );
  const myMembers = organisationMembers.filter((m) => m.organisationId === org.id);
  const myInvites = workerInvitations.filter((i) => i.organisationId === org.id && i.status === "PENDING");
  const myShifts = workShifts.filter((s) => s.organisationId === org.id);

  const handleReview = async (id: string, approve: boolean) => {
    setError("");
    setMsg("");
    const res = await sponsorReviewWorker(
      id,
      approve,
      approve ? undefined : "Employment could not be confirmed by organisation administrator.",
    );
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSelectedRequest(null);
    setMsg(approve ? "Worker approved, linked to organisation, and Worker Pass issued." : "Worker request rejected.");
  };

  const handleClaim = async (id: string, approve: boolean) => {
    setError("");
    setMsg("");
    const res = await sponsorClaimUnlinkedRequest(id, approve);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setMsg(approve ? "Unlinked worker request claimed and approved." : "Unlinked request rejected.");
  };

  const handleAddMember = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMsg("");
    const res = await sponsorAddMember({
      workerName,
      workerEmail,
      workerMobile,
      employeeId,
      workCategory,
      designation: designation || workCategory,
      shiftTiming,
      post: designation || workCategory,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setMsg(`Processed workforce addition for ${workerName}.`);
    setWorkerName("");
    setWorkerEmail("");
    setWorkerMobile("");
    setEmployeeId("");
    setDesignation("");
    setShowAddModal(false);
  };

  const handleCreateShift = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMsg("");
    const res = createWorkShift({
      title: shiftTitle,
      workCategory: shiftCategory,
      shiftWindow,
      activationCode,
      date: shiftDate,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setMsg(`Created shift "${shiftTitle}" with activation code ${activationCode.toUpperCase()}.`);
    setShiftTitle("");
    setActivationCode("");
  };

  return (
    <DashboardShell roleLabel="Sponsor Organisation" orgName={org.name} items={sponsorNav}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-mono text-accent">Workforce Linking &amp; Shift Control</p>
          <h1 className="mt-1 text-3xl font-semibold text-primary">Worker Requests &amp; Workforce</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review incoming worker join requests for {org.name}, add workers directly, and manage shift activation codes.
          </p>
        </div>
        <button type="button" onClick={() => setShowAddModal(true)} className={btnPrimary}>
          <Plus className="h-4 w-4" /> Add Worker
        </button>
      </div>

      {msg ? <p role="status" className="mt-4 rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-medium text-success">{msg}</p> : null}
      {error ? <p role="alert" className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{error}</p> : null}

      {/* Incoming Worker Requests */}
      <h2 className="mt-8 text-xl font-semibold text-primary">Incoming Worker Requests ({orgVerifications.length})</h2>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Worker &amp; Phone</th>
              <th className={thCls}>Category &amp; Designation</th>
              <th className={thCls}>Employee ID</th>
              <th className={thCls}>Requested Shift</th>
              <th className={thCls}>Date</th>
              <th className={thCls}>Status</th>
              <th className={thCls}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {orgVerifications.map((v) => (
              <tr key={v.id}>
                <td className={tdCls}>
                  <p className="font-semibold text-primary">{v.workerName}</p>
                  <p className="font-mono text-xs text-muted-foreground">{v.workerMobile || v.workerEmail}</p>
                </td>
                <td className={tdCls}>
                  <p>{v.workCategory}</p>
                  <p className="text-xs text-muted-foreground">{v.designation || "—"}</p>
                </td>
                <td className={`${tdCls} font-mono text-xs`}>{v.employeeId || "Not provided"}</td>
                <td className={tdCls}>{v.requestedShift || "Night Shift"}</td>
                <td className={`${tdCls} font-mono text-xs`}>{new Date(v.submittedAt).toLocaleDateString("en-IN")}</td>
                <td className={tdCls}><Chip status={v.status} /></td>
                <td className={`${tdCls} whitespace-nowrap`}>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setSelectedRequest(v)} className={btnSecondary}>
                      <Eye className="h-3.5 w-3.5" /> View Profile
                    </button>
                    <button
                      type="button"
                      disabled={v.status === "VERIFIED"}
                      onClick={() => handleReview(v.id, true)}
                      className={btnPrimary}
                    >
                      Approve Worker
                    </button>
                    <button
                      type="button"
                      disabled={v.status === "REJECTED"}
                      onClick={() => handleReview(v.id, false)}
                      className={btnSecondary}
                    >
                      Reject
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {orgVerifications.length === 0 ? (
              <tr>
                <td className={`${tdCls} text-muted-foreground`} colSpan={7}>
                  No workers have requested to join {org.name} yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </Card>

      {/* Unlinked Requests that can be claimed */}
      {unlinkedRequests.length > 0 ? (
        <div className="mt-9">
          <h2 className="text-xl font-semibold text-primary">
            Unlinked Organisation Requests ({unlinkedRequests.length})
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Workers who entered an organisation name before registration. Claim and approve if they belong to {org.name}.
          </p>
          <Card className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={thCls}>Worker</th>
                  <th className={thCls}>Entered Organisation</th>
                  <th className={thCls}>Role &amp; Shift</th>
                  <th className={thCls}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {unlinkedRequests.map((u) => (
                  <tr key={u.id}>
                    <td className={tdCls}>
                      <p className="font-semibold text-primary">{u.workerName}</p>
                      <p className="font-mono text-xs text-muted-foreground">{u.workerMobile}</p>
                    </td>
                    <td className={tdCls}>{u.targetOrganisationName}</td>
                    <td className={tdCls}>{u.designation || u.workCategory} · {u.requestedShift || "Night"}</td>
                    <td className={tdCls}>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => handleClaim(u.id, true)} className={btnPrimary}>
                          Claim &amp; Approve
                        </button>
                        <button type="button" onClick={() => handleClaim(u.id, false)} className={btnSecondary}>
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      ) : null}

      {/* Workforce Roster + Pending Invitations + Shift Codes */}
      <div className="mt-9 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="overflow-x-auto">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="label-mono text-muted-foreground">Linked Workforce Roster ({myMembers.length})</p>
            {myInvites.length > 0 ? (
              <span className="font-mono text-xs text-accent">{myInvites.length} pending invite(s)</span>
            ) : null}
          </div>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={thCls}>Name</th>
                <th className={thCls}>Designation / Shift</th>
                <th className={thCls}>ID</th>
                <th className={thCls}>Status</th>
              </tr>
            </thead>
            <tbody>
              {myMembers.map((m) => (
                <tr key={m.id}>
                  <td className={tdCls}>
                    <p className="font-medium text-primary">{m.workerName}</p>
                    <p className="text-xs text-muted-foreground">{m.workerMobile || m.workerEmail}</p>
                  </td>
                  <td className={tdCls}>
                    <p>{m.designation || m.post}</p>
                    <p className="text-xs text-muted-foreground">{m.shiftTiming || "Night shift"}</p>
                  </td>
                  <td className={`${tdCls} font-mono text-xs`}>{m.employeeId || "—"}</td>
                  <td className={tdCls}><Chip status={m.status} /></td>
                </tr>
              ))}
              {myMembers.length === 0 ? (
                <tr><td colSpan={4} className={`${tdCls} text-muted-foreground`}>No roster members added yet.</td></tr>
              ) : null}
            </tbody>
          </table>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 text-primary">
            <Clock className="h-5 w-5 text-accent" />
            <h2 className="text-xl font-semibold">Shift Activation Codes ({myShifts.length})</h2>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Verified workers enter this code on their dashboard to confirm active shift eligibility.
          </p>
          <form onSubmit={handleCreateShift} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium sm:col-span-2">
              Shift Title
              <input className={inputCls} value={shiftTitle} onChange={(e) => setShiftTitle(e.target.value)} placeholder="Night Gate Patrol" required />
            </label>
            <label className="block text-xs font-medium">
              Work Category
              <select className={inputCls} value={shiftCategory} onChange={(e) => setShiftCategory(e.target.value)}>
                {WORKER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium">
              Shift Activation Code
              <input className={`${inputCls} font-mono uppercase`} value={activationCode} onChange={(e) => setActivationCode(e.target.value)} placeholder="LOTUS-N1" required />
            </label>
            <label className="block text-xs font-medium">
              Shift Window
              <input className={inputCls} value={shiftWindow} onChange={(e) => setShiftWindow(e.target.value)} />
            </label>
            <label className="block text-xs font-medium">
              Date
              <input type="date" className={inputCls} value={shiftDate} onChange={(e) => setShiftDate(e.target.value)} />
            </label>
            <div className="sm:col-span-2 pt-2">
              <button type="submit" className={btnSecondary}><Plus className="h-4 w-4" /> Issue Shift Code</button>
            </div>
          </form>

          {myShifts.length > 0 ? (
            <div className="mt-5 border-t border-border pt-4">
              <ul className="space-y-2 text-xs">
                {myShifts.map((s) => (
                  <li key={s.id} className="flex items-center justify-between rounded border border-border bg-background px-3 py-2">
                    <span>{s.title} ({s.shiftWindow})</span>
                    <span className="font-mono font-semibold text-primary">{s.activationCode}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>
      </div>

      {/* Add Worker Modal */}
      {showAddModal ? (
        <Modal title={`Add Worker to ${org.name}`} onClose={() => setShowAddModal(false)}>
          <form onSubmit={handleAddMember} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs font-medium sm:col-span-2">
              Worker Name
              <input className={inputCls} value={workerName} onChange={(e) => setWorkerName(e.target.value)} required />
            </label>
            <label className="block text-xs font-medium">
              Registered Email
              <input type="email" className={inputCls} value={workerEmail} onChange={(e) => setWorkerEmail(e.target.value)} placeholder="worker@example.com" />
            </label>
            <label className="block text-xs font-medium">
              Mobile Number
              <input className={inputCls} value={workerMobile} onChange={(e) => setWorkerMobile(e.target.value)} placeholder="98XXXXXXXX" />
            </label>
            <label className="block text-xs font-medium">
              Employee ID
              <input className={inputCls} value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} placeholder="EMP-01" />
            </label>
            <label className="block text-xs font-medium">
              Work Category
              <select className={inputCls} value={workCategory} onChange={(e) => setWorkCategory(e.target.value)}>
                {WORKER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium">
              Designation
              <input className={inputCls} value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Night Gate Guard" required />
            </label>
            <label className="block text-xs font-medium">
              Shift Timings
              <input className={inputCls} value={shiftTiming} onChange={(e) => setShiftTiming(e.target.value)} placeholder="10:00 PM – 6:00 AM" required />
            </label>
            <p className="text-xs text-muted-foreground sm:col-span-2">
              If the worker already has an Aaharya account, they are linked immediately and notified. Otherwise, a pending invitation is created for when they register.
            </p>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" onClick={() => setShowAddModal(false)} className={btnSecondary}>Cancel</button>
              <button type="submit" className={btnPrimary}><UserCheck className="h-4 w-4" /> Add Worker</button>
            </div>
          </form>
        </Modal>
      ) : null}

      {/* View Worker Profile Modal */}
      {selectedRequest ? (
        <Modal title={`Worker Profile · ${selectedRequest.workerName}`} onClose={() => setSelectedRequest(null)}>
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-background p-4">
              <div><dt className="label-mono text-muted-foreground">Name</dt><dd className="mt-1 font-semibold">{selectedRequest.workerName}</dd></div>
              <div><dt className="label-mono text-muted-foreground">Status</dt><dd className="mt-1"><Chip status={selectedRequest.status} /></dd></div>
              <div><dt className="label-mono text-muted-foreground">Mobile</dt><dd className="mt-1 font-mono">{selectedRequest.workerMobile || "—"}</dd></div>
              <div><dt className="label-mono text-muted-foreground">Email</dt><dd className="mt-1">{selectedRequest.workerEmail}</dd></div>
              <div><dt className="label-mono text-muted-foreground">Category</dt><dd className="mt-1">{selectedRequest.workCategory}</dd></div>
              <div><dt className="label-mono text-muted-foreground">Designation</dt><dd className="mt-1">{selectedRequest.designation || "—"}</dd></div>
              <div><dt className="label-mono text-muted-foreground">Employee ID</dt><dd className="mt-1 font-mono">{selectedRequest.employeeId || "Not provided"}</dd></div>
              <div><dt className="label-mono text-muted-foreground">Requested Shift</dt><dd className="mt-1">{selectedRequest.requestedShift || "—"}</dd></div>
              <div className="col-span-2"><dt className="label-mono text-muted-foreground">Notes</dt><dd className="mt-1">{selectedRequest.summaryNote}</dd></div>
            </dl>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={selectedRequest.status === "REJECTED"}
                onClick={() => handleReview(selectedRequest.id, false)}
                className={btnSecondary}
              >
                Reject Request
              </button>
              <button
                type="button"
                disabled={selectedRequest.status === "VERIFIED"}
                onClick={() => handleReview(selectedRequest.id, true)}
                className={btnPrimary}
              >
                Approve Worker
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </DashboardShell>
  );
}
