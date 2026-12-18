import { createFileRoute } from "@tanstack/react-router";
import { ShieldPlus } from "lucide-react";
import { useState, type FormEvent } from "react";

import { RequireRole } from "@/components/require-role";
import { adminNav } from "@/components/role-navs";
import { btnPrimary, btnSecondary, Card, Chip, DashboardShell, tdCls, thCls } from "@/components/warmshift";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/admin/reports")({
  head: () => ({ meta: [{ title: "Reports & Audit Log — Admin — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="ADMIN">
      <AdminReportsPage />
    </RequireRole>
  ),
});

const inputCls =
  "mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm focus-visible:border-primary";

function AdminReportsPage() {
  const { users, auditLogs, adminSetAccountStatus, adminProvisionAccount } = useWarmShift();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const handleProvision = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMsg("");
    const res = await adminProvisionAccount({ fullName, email, mobile, password, confirmPassword });
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setMsg(`Provisioned private ADMIN account for ${res.user.email}.`);
    setFullName("");
    setEmail("");
    setMobile("");
    setPassword("");
    setConfirmPassword("");
  };

  return (
    <DashboardShell roleLabel="Aaharya Admin" orgName="Trust & Operations Console" items={adminNav}>
      <p className="label-mono text-accent">Governance &amp; Security</p>
      <h1 className="mt-1 text-3xl font-semibold text-primary">Account Control, Audit Log &amp; Private Admin Setup</h1>

      {msg ? <p role="status" className="mt-4 rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-medium text-success">{msg}</p> : null}
      {error ? <p role="alert" className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{error}</p> : null}

      <h2 className="mt-7 text-xl font-semibold text-primary">All Registered Accounts ({users.length})</h2>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>User</th>
              <th className={thCls}>Role</th>
              <th className={thCls}>Contact</th>
              <th className={thCls}>Approval</th>
              <th className={thCls}>Account</th>
              <th className={thCls}>Control</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td className={tdCls}>
                  <p className="font-medium text-primary">{u.fullName}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </td>
                <td className={tdCls}><Chip status={u.role} /></td>
                <td className={tdCls}><Chip status={u.contactStatus} /></td>
                <td className={tdCls}><Chip status={u.approvalStatus} /></td>
                <td className={tdCls}><Chip status={u.accountStatus} /></td>
                <td className={tdCls}>
                  {u.role !== "ADMIN" ? (
                    <div className="flex gap-2">
                      {u.accountStatus === "ACTIVE" ? (
                        <button
                          type="button"
                          onClick={() => adminSetAccountStatus(u.id, "SUSPENDED")}
                          className="rounded-lg border border-destructive px-2.5 py-1 text-xs font-medium text-destructive"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => adminSetAccountStatus(u.id, "ACTIVE")}
                          className={btnSecondary}
                        >
                          Reactivate
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">Protected</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Private Administrative Setup */}
      <Card className="mt-8 p-6">
        <div className="flex items-center gap-2 text-primary">
          <ShieldPlus className="h-5 w-5 text-accent" />
          <h2 className="text-xl font-semibold">Private Administrative Setup</h2>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Provision an additional Aaharya Admin account. Public signup never exposes Admin registration.
        </p>
        <form onSubmit={handleProvision} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block text-xs font-medium">
            Full Name
            <input className={inputCls} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </label>
          <label className="block text-xs font-medium">
            Admin Email
            <input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="block text-xs font-medium">
            Mobile Number
            <input className={inputCls} value={mobile} onChange={(e) => setMobile(e.target.value)} required />
          </label>
          <label className="block text-xs font-medium">
            Password
            <input type="password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <label className="block text-xs font-medium">
            Confirm Password
            <input type="password" className={inputCls} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
          </label>
          <div className="flex items-end">
            <button type="submit" className={`${btnPrimary} w-full`}>Provision Admin</button>
          </div>
        </form>
      </Card>

      <h2 className="mt-9 text-xl font-semibold text-primary">Complete Administrative Audit Log ({auditLogs.length})</h2>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Time</th>
              <th className={thCls}>Actor</th>
              <th className={thCls}>Action</th>
              <th className={thCls}>Target</th>
              <th className={thCls}>Detail</th>
            </tr>
          </thead>
          <tbody>
            {auditLogs.map((a) => (
              <tr key={a.id}>
                <td className={`${tdCls} font-mono text-xs whitespace-nowrap`}>
                  {new Date(a.timestamp).toLocaleString("en-IN")}
                </td>
                <td className={tdCls}>{a.actorName} ({a.actorRole})</td>
                <td className={`${tdCls} font-mono text-xs`}>{a.action}</td>
                <td className={`${tdCls} font-mono text-xs`}>{a.targetType}:{a.targetId}</td>
                <td className={tdCls}>{a.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </DashboardShell>
  );
}
