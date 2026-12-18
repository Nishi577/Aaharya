import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Building2, ClipboardCheck, ShieldCheck } from "lucide-react";

import { RequireRole } from "@/components/require-role";
import { adminNav } from "@/components/role-navs";
import { btnAmber, btnSecondary, Card, Chip, DashboardShell, Stat, tdCls, thCls } from "@/components/warmshift";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/admin/dashboard")({
  head: () => ({ meta: [{ title: "Admin Dashboard — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="ADMIN">
      <AdminDashboardPage />
    </RequireRole>
  ),
});

function AdminDashboardPage() {
  const {
    users,
    workerVerifications,
    organisations,
    kitchenPartners,
    communityPartners,
    auditLogs,
  } = useWarmShift();

  const pendingWorkers = workerVerifications.filter((v) =>
    ["PENDING_EMPLOYER_APPROVAL", "PENDING_PARTNER_APPROVAL", "PENDING_ADMIN_REVIEW"].includes(v.status),
  );
  const pendingOrgs = organisations.filter((o) => o.approvalStatus === "PENDING_APPROVAL");
  const pendingKitchens = kitchenPartners.filter((k) => k.approvalStatus === "PENDING_APPROVAL");
  const pendingPartners = communityPartners.filter((cp) => cp.approvalStatus === "PENDING_APPROVAL");
  const suspendedAccounts = users.filter((u) => u.accountStatus === "SUSPENDED" || u.accountStatus === "DISABLED");

  return (
    <DashboardShell roleLabel="Aaharya Admin" orgName="Trust & Operations Console" items={adminNav}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-mono text-accent">Private Operations Console</p>
          <h1 className="mt-1 text-3xl font-semibold text-primary">Verification &amp; Network Control</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review ShiftProof worker applications, organisation approvals, kitchens, and community partners.
          </p>
        </div>
        <Link to="/admin/verifications" className={btnAmber}>
          <ShieldCheck className="h-4 w-4" /> Review ShiftProof Queue ({pendingWorkers.length})
        </Link>
      </div>

      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Pending ShiftProof"
          value={String(pendingWorkers.length)}
          sub={`${workerVerifications.filter((v) => v.pathway === "GIG_PLATFORM" && v.status === "PENDING_ADMIN_REVIEW").length} gig · ${workerVerifications.filter((v) => v.pathway === "COMMUNITY").length} community`}
        />
        <Stat
          label="Pending Organisations"
          value={String(pendingOrgs.length)}
          sub={`${organisations.filter((o) => o.approvalStatus === "APPROVED").length} approved sponsors`}
        />
        <Stat
          label="Pending Kitchens & NGOs"
          value={String(pendingKitchens.length + pendingPartners.length)}
          sub={`${kitchenPartners.filter((k) => k.approvalStatus === "APPROVED").length} kitchens · ${communityPartners.filter((cp) => cp.approvalStatus === "APPROVED").length} NGOs`}
        />
        <Stat
          label="Suspended / Disabled"
          value={String(suspendedAccounts.length)}
          sub={`of ${users.length} total accounts`}
        />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
        <Card className="p-5">
          <ShieldCheck className="h-5 w-5 text-accent" />
          <h2 className="mt-3 text-lg font-semibold text-primary">Worker Verification Queue</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Inspect gig screenshots, community partner confirmations, and employer verifications.
          </p>
          <Link to="/admin/verifications" className={`${btnSecondary} mt-4 w-full`}>
            Open Verifications <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>
        <Card className="p-5">
          <Building2 className="h-5 w-5 text-accent" />
          <h2 className="mt-3 text-lg font-semibold text-primary">Organisation Approvals</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Approve housing societies, hospitals, malls, and contract security agencies.
          </p>
          <Link to="/admin/organisations" className={`${btnSecondary} mt-4 w-full`}>
            Manage Organisations <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>
        <Card className="p-5">
          <ClipboardCheck className="h-5 w-5 text-accent" />
          <h2 className="mt-3 text-lg font-semibold text-primary">Kitchens &amp; Community Partners</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Verify 14-digit FSSAI licences and NGO registration details before go-live.
          </p>
          <Link to="/admin/partners" className={`${btnSecondary} mt-4 w-full`}>
            Manage Partners <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>
      </div>

      <h2 className="mt-9 text-xl font-semibold text-primary">Recent Verification &amp; Admin Activity</h2>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Timestamp</th>
              <th className={thCls}>Actor</th>
              <th className={thCls}>Action</th>
              <th className={thCls}>Detail</th>
            </tr>
          </thead>
          <tbody>
            {auditLogs.slice(0, 10).map((log) => (
              <tr key={log.id}>
                <td className={`${tdCls} font-mono text-xs whitespace-nowrap`}>
                  {new Date(log.timestamp).toLocaleString("en-IN")}
                </td>
                <td className={tdCls}>
                  <span className="font-medium">{log.actorName}</span>
                  <span className="ml-2"><Chip status={log.actorRole} /></span>
                </td>
                <td className={`${tdCls} font-mono text-xs`}>{log.action}</td>
                <td className={tdCls}>{log.detail}</td>
              </tr>
            ))}
            {auditLogs.length === 0 ? (
              <tr><td colSpan={4} className={`${tdCls} text-muted-foreground`}>No audit activity recorded yet.</td></tr>
            ) : null}
          </tbody>
        </table>
      </Card>
    </DashboardShell>
  );
}
