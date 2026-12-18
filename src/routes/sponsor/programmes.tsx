import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";

import { RequireRole } from "@/components/require-role";
import { sponsorNav } from "@/components/role-navs";
import { btnPrimary, btnSecondary, Card, Chip, DashboardShell, tdCls, thCls } from "@/components/warmshift";
import { rupees } from "@/data";
import { WORKER_CATEGORIES } from "@/lib/access";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/sponsor/programmes")({
  head: () => ({ meta: [{ title: "Sponsor Programmes — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="SPONSOR">
      <SponsorProgrammesPage />
    </RequireRole>
  ),
});

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm focus-visible:border-primary";

function SponsorProgrammesPage() {
  const { session, organisations, programmes, organisationMembers, addProgramme, toggleProgramme } = useWarmShift();

  const [name, setName] = useState("");
  const [group, setGroup] = useState("");
  const [eligibleCategories, setEligibleCategories] = useState<string[]>(["Security Guard", "Housekeeping Employee"]);
  const [allowedHoursStart, setAllowedHoursStart] = useState("20:00");
  const [allowedHoursEnd, setAllowedHoursEnd] = useState("06:00");
  const [maxMealsPerShift, setMaxMealsPerShift] = useState("1");
  const [eligibleWorkerIds, setEligibleWorkerIds] = useState<string[]>([]);
  const [expiryDate, setExpiryDate] = useState("2027-03-31");
  const [mealsAllocated, setMealsAllocated] = useState("30");
  const [capPerMeal, setCapPerMeal] = useState("120");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  if (!session) return null;
  const org = organisations.find((o) => o.ownerUserId === session.id);
  if (!org) return null;

  const myProgrammes = programmes.filter((p) => p.organisationId === org.id);
  const myMembers = organisationMembers.filter((m) => m.organisationId === org.id && m.workerId);

  const toggleCat = (cat: string) =>
    setEligibleCategories((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));

  const toggleWorker = (id: string) =>
    setEligibleWorkerIds((prev) => (prev.includes(id) ? prev.filter((w) => w !== id) : [...prev, id]));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMsg("");
    if (!name.trim() || !group.trim()) {
      setError("Enter a programme name and shift group.");
      return;
    }
    const res = addProgramme({
      name: name.trim(),
      group: group.trim(),
      eligibleCategories,
      allowedHoursStart,
      allowedHoursEnd,
      maxMealsPerShift: Math.max(1, Number(maxMealsPerShift) || 1),
      eligibleWorkerIds,
      expiryDate,
      mealsAllocated: Math.max(1, Number(mealsAllocated) || 30),
      capPerMeal: Math.max(50, Number(capPerMeal) || 120),
      active: true,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setMsg(`Created sponsorship programme "${name}".`);
    setName("");
    setGroup("");
  };

  return (
    <DashboardShell roleLabel="Approved Sponsor" orgName={org.name} items={sponsorNav}>
      <p className="label-mono text-accent">Meal Sponsorship Controls</p>
      <h1 className="mt-1 text-3xl font-semibold text-primary">Sponsorship Programmes</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Define eligible work categories, allowed redemption hours, maximum meals per shift, specific workers, and programme expiry dates.
      </p>

      {msg ? <p role="status" className="mt-4 rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-medium text-success">{msg}</p> : null}
      {error ? <p role="alert" className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{error}</p> : null}

      <Card className="mt-6 p-6">
        <h2 className="text-xl font-semibold text-primary">Create New Programme</h2>
        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block text-sm font-medium sm:col-span-2">
            Programme Name
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Winter Night Shift Support" required />
          </label>
          <label className="block text-sm font-medium">
            Team / Group
            <input className={inputCls} value={group} onChange={(e) => setGroup(e.target.value)} placeholder="Night Security" required />
          </label>
          <label className="block text-sm font-medium">
            Allowed Start Hour
            <input type="time" className={inputCls} value={allowedHoursStart} onChange={(e) => setAllowedHoursStart(e.target.value)} />
          </label>
          <label className="block text-sm font-medium">
            Allowed End Hour
            <input type="time" className={inputCls} value={allowedHoursEnd} onChange={(e) => setAllowedHoursEnd(e.target.value)} />
          </label>
          <label className="block text-sm font-medium">
            Max Meals Per Shift
            <input type="number" min={1} max={3} className={inputCls} value={maxMealsPerShift} onChange={(e) => setMaxMealsPerShift(e.target.value)} />
          </label>
          <label className="block text-sm font-medium">
            Meals Allocated
            <input type="number" min={1} className={inputCls} value={mealsAllocated} onChange={(e) => setMealsAllocated(e.target.value)} />
          </label>
          <label className="block text-sm font-medium">
            Cap Per Meal (₹)
            <input type="number" min={50} className={inputCls} value={capPerMeal} onChange={(e) => setCapPerMeal(e.target.value)} />
          </label>
          <label className="block text-sm font-medium">
            Programme Expiry Date
            <input type="date" className={inputCls} value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} required />
          </label>

          <div className="sm:col-span-3">
            <p className="text-sm font-medium">Eligible Work Categories</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {WORKER_CATEGORIES.slice(0, 7).map((cat) => (
                <label key={cat} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-xs">
                  <input type="checkbox" checked={eligibleCategories.includes(cat)} onChange={() => toggleCat(cat)} className="accent-primary" />
                  <span>{cat}</span>
                </label>
              ))}
            </div>
          </div>

          {myMembers.length > 0 ? (
            <div className="sm:col-span-3">
              <p className="text-sm font-medium">Specific Worker Eligibility (leave empty to cover all verified workers)</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {myMembers.map((m) => (
                  <label key={m.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={eligibleWorkerIds.includes(m.workerId!)}
                      onChange={() => toggleWorker(m.workerId!)}
                      className="accent-primary"
                    />
                    <span>{m.workerName} ({m.employeeId})</span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          <div className="sm:col-span-3 flex justify-end">
            <button type="submit" className={btnPrimary}><Plus className="h-4 w-4" /> Launch Programme</button>
          </div>
        </form>
      </Card>

      <h2 className="mt-9 text-xl font-semibold text-primary">Organisation Programmes ({myProgrammes.length})</h2>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Programme</th>
              <th className={thCls}>Eligible Categories</th>
              <th className={thCls}>Hours &amp; Shift Cap</th>
              <th className={thCls}>Budget</th>
              <th className={thCls}>Expiry</th>
              <th className={thCls}>Status</th>
              <th className={thCls}>Toggle</th>
            </tr>
          </thead>
          <tbody>
            {myProgrammes.map((p) => (
              <tr key={p.id}>
                <td className={tdCls}>
                  <p className="font-semibold text-primary">{p.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">{p.id} · {p.group}</p>
                </td>
                <td className={tdCls}>{p.eligibleCategories.join(", ") || "All"}</td>
                <td className={tdCls}>
                  {p.allowedHoursStart}–{p.allowedHoursEnd}
                  <span className="block text-xs text-muted-foreground">Max {p.maxMealsPerShift}/shift</span>
                </td>
                <td className={`${tdCls} font-mono`}>{p.mealsAllocated} × {rupees(p.capPerMeal)}</td>
                <td className={`${tdCls} font-mono text-xs`}>{p.expiryDate}</td>
                <td className={tdCls}><Chip status={p.active ? "ACTIVE" : "INACTIVE"} /></td>
                <td className={tdCls}>
                  <button type="button" onClick={() => toggleProgramme(p.id)} className={btnSecondary}>
                    {p.active ? "Pause" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </DashboardShell>
  );
}
