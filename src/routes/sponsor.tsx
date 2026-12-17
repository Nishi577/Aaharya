import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { FileText, HandCoins, LayoutDashboard, ListChecks, Plus, ScrollText, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import {
  ActivityLog,
  btnPrimary,
  btnSecondary,
  Card,
  Chip,
  DashboardShell,
  Modal,
  SectionTitle,
  Stat,
  tdCls,
  thCls,
  type NavItem,
} from "@/components/ember";
import { CHIP_IN_AMOUNTS, MEAL_PRICE, rupees, sponsor, sponsorRedemptions, sponsorStats, weeklyRedemptions } from "@/data";
import { POOL_MEAL_COST } from "@/lib/reservations";
import { useEmber } from "@/store";

const description =
  "Credits bought, meals redeemed, budget used and resident contributions for the Lotus Heights Society night security programme.";

export const Route = createFileRoute("/sponsor")({
  head: () => ({
    meta: [
      { title: "Sponsor dashboard — Ember" },
      { name: "description", content: description },
      { property: "og:title", content: "Sponsor dashboard — Ember" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SponsorDashboard,
});

const nav: NavItem[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "programmes", label: "Programmes", icon: ListChecks },
  { id: "workers", label: "Workers", icon: Users },
  { id: "chip-in", label: "Chip in", icon: HandCoins },
  { id: "reports", label: "Reports", icon: FileText },
  { id: "activity", label: "Activity log", icon: ScrollText },
];

const smallBtn =
  "inline-flex items-center rounded-lg border border-border bg-card px-3 py-1.5 text-base font-medium transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:text-foreground";

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-2.5 text-base focus-visible:border-primary";

function CreateProgrammeModal({ onClose }: { onClose: () => void }) {
  const { addProgramme } = useEmber();
  const [group, setGroup] = useState("");
  const [shift, setShift] = useState("10 PM to 6 AM");
  const [meals, setMeals] = useState("30");
  const [cap, setCap] = useState("120");
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const m = Number(meals);
    const c = Number(cap);
    if (!group.trim()) return setError("Enter the group this programme is for.");
    if (!Number.isInteger(m) || m < 1) return setError("Meals must be a whole number of 1 or more.");
    if (!Number.isFinite(c) || c < 1) return setError("Enter a price cap in rupees.");
    addProgramme({ group: group.trim(), shift: shift.trim() || "10 PM to 6 AM", meals: m, cap: c });
    onClose();
  };

  return (
    <Modal title="Create programme" onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-2 gap-5">
        <label className="col-span-2 font-medium">
          Group
          <input
            className={inputCls}
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            placeholder="Housekeeping, B Wing"
            autoFocus
          />
        </label>
        <label className="col-span-2 font-medium">
          Shift window
          <input className={inputCls} value={shift} onChange={(e) => setShift(e.target.value)} />
        </label>
        <label className="font-medium">
          Meals per month
          <input className={inputCls} type="number" min={1} value={meals} onChange={(e) => setMeals(e.target.value)} />
        </label>
        <label className="font-medium">
          Cap per meal (₹)
          <input className={inputCls} type="number" min={1} value={cap} onChange={(e) => setCap(e.target.value)} />
        </label>
        {error ? (
          <p role="alert" className="col-span-2 font-medium text-destructive">{error}</p>
        ) : null}
        <div className="col-span-2 flex justify-end gap-3 pt-2">
          <button type="button" className={btnSecondary} onClick={onClose}>Cancel</button>
          <button type="submit" className={btnPrimary}>Add programme</button>
        </div>
      </form>
    </Modal>
  );
}

function WeeklyChart() {
  return (
    <div className="h-[260px]">
      <ClientOnly fallback={null}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weeklyRedemptions} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="week"
              tickLine={false}
              axisLine={{ stroke: "var(--border)" }}
              tick={{ fill: "var(--muted-foreground)", fontSize: 13, fontFamily: "var(--font-mono)" }}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 13, fontFamily: "var(--font-mono)" }}
            />
            <Tooltip
              cursor={{ fill: "var(--background)" }}
              contentStyle={{
                border: "1px solid var(--border)",
                borderRadius: 6,
                boxShadow: "none",
                background: "var(--card)",
              }}
            />
            <Bar dataKey="meals" name="Meals" fill="var(--primary)" radius={[2, 2, 0, 0]} barSize={44} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </ClientOnly>
    </div>
  );
}

function SponsorDashboard() {
  const { reservations, workers, log, pool, addToPool, setWorkerStatus, programmes, contributed, chipIn } = useEmber();
  const [creating, setCreating] = useState(false);
  const [thanks, setThanks] = useState<number | null>(null);

  // Meals redeemed tonight by this sponsor's own workers.
  const ownRedeemed = reservations.filter(
    (r) => r.status === "REDEEMED" && workers.some((w) => w.id === r.workerId),
  );
  const redemptions = [
    ...[...ownRedeemed].reverse().map((r) => ({ kitchen: r.kitchen, date: r.date, time: r.redeemedTime ?? "", worker: r.worker })),
    ...sponsorRedemptions,
  ];
  const redeemedCount = sponsorStats.redeemed + ownRedeemed.filter((r) => r.funding === "SPONSORED").length;
  const remaining = Math.max(0, sponsorStats.bought - redeemedCount);
  const spent = redeemedCount * MEAL_PRICE;

  return (
    <DashboardShell role="Sponsor" org={sponsor.name} items={nav}>
      <div id="overview" className="flex scroll-mt-8 items-start justify-between gap-8">
        <div>
          <p className="label-mono text-muted-foreground">December 2026 · {sponsor.location}</p>
          <h1 className="mt-2 text-[2.6rem] leading-tight">
            {sponsor.name}, {sponsor.group} Programme
          </h1>
        </div>
        <button type="button" className={`${btnPrimary} shrink-0`} onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" /> Create programme
        </button>
      </div>

      <div className="mt-8 grid grid-cols-4 gap-5">
        <Stat label="Credits bought" value={String(sponsorStats.bought)} sub="meals this month" />
        <Stat label="Redeemed" value={String(redeemedCount)} sub="meals served" />
        <Stat label="Remaining" value={String(remaining)} sub="meals left" />
        <Stat label="Budget" value={rupees(spent)} sub={`of ${rupees(sponsorStats.budgetTotal)}`} />
      </div>

      <div className="mt-10 grid grid-cols-12 gap-8">
        <div className="col-span-7">
          <SectionTitle title="Redemptions" />
          <Card className="mt-4 overflow-hidden">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={thCls}>Kitchen</th>
                  <th className={thCls}>Date</th>
                  <th className={thCls}>Time</th>
                  <th className={thCls}>Worker</th>
                </tr>
              </thead>
              <tbody>
                {redemptions.slice(0, 8).map((r, i) => (
                  <tr key={`${r.date}-${r.time}-${r.worker}-${i}`}>
                    <td className={tdCls}>{r.kitchen}</td>
                    <td className={`${tdCls} font-mono text-sm whitespace-nowrap`}>{r.date}</td>
                    <td className={`${tdCls} font-mono text-sm whitespace-nowrap`}>{r.time}</td>
                    <td className={`${tdCls} whitespace-nowrap`}>{r.worker}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
        <div className="col-span-5">
          <SectionTitle title="Meals redeemed per week" />
          <Card className="mt-4 p-6">
            <WeeklyChart />
            <p className="mt-3 font-mono text-sm text-muted-foreground">Week starting · meals redeemed</p>
          </Card>
        </div>
      </div>

      <div className="mt-12">
        <SectionTitle
          id="programmes"
          title="Programmes"
          aside={
            <button type="button" className={btnSecondary} onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" /> New programme
            </button>
          }
        />
        <Card className="mt-4 overflow-hidden">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={thCls}>ID</th>
                <th className={thCls}>Group</th>
                <th className={thCls}>Shift window</th>
                <th className={thCls}>Meals</th>
                <th className={thCls}>Cap per meal</th>
                <th className={thCls}>Monthly budget</th>
              </tr>
            </thead>
            <tbody>
              {programmes.map((p) => (
                <tr key={p.id}>
                  <td className={`${tdCls} font-mono text-sm`}>{p.id}</td>
                  <td className={`${tdCls} font-medium`}>{p.group}</td>
                  <td className={tdCls}>{p.shift}</td>
                  <td className={tdCls}>{p.meals}</td>
                  <td className={tdCls}>{rupees(p.cap)}</td>
                  <td className={tdCls}>{rupees(p.meals * p.cap)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <div className="mt-12">
        <SectionTitle
          id="workers"
          title="Worker verification"
          aside={
            <span className="font-mono text-sm text-muted-foreground">
              {workers.filter((w) => w.status === "VERIFIED").length} of {workers.length} verified
            </span>
          }
        />
        <Card className="mt-4 overflow-hidden">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={thCls}>Worker</th>
                <th className={thCls}>Post</th>
                <th className={thCls}>Meals left</th>
                <th className={thCls}>Status</th>
                <th className={thCls}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {workers.map((w) => (
                <tr key={w.id}>
                  <td className={`${tdCls} font-medium whitespace-nowrap`}>{w.name}</td>
                  <td className={tdCls}>{w.post}</td>
                  <td className={`${tdCls} font-mono`}>{w.credits}</td>
                  <td className={tdCls}><Chip status={w.status} /></td>
                  <td className={`${tdCls} text-right whitespace-nowrap`}>
                    <button
                      type="button"
                      className={smallBtn}
                      disabled={w.status === "VERIFIED"}
                      onClick={() => setWorkerStatus(w.id, "VERIFIED")}
                      aria-label={`Approve ${w.name}`}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className={`${smallBtn} ml-2`}
                      disabled={w.status === "SUSPENDED"}
                      onClick={() => setWorkerStatus(w.id, "SUSPENDED")}
                      aria-label={`Suspend ${w.name}`}
                    >
                      Suspend
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <div className="mt-12 grid grid-cols-12 gap-8">
        <div className="col-span-6">
          <SectionTitle id="chip-in" title="Chip in" />
          <Card className="mt-4 p-7">
            <p className="label-mono text-muted-foreground">Residents contributed</p>
            <p className="mt-3 text-lg">
              Residents contributed <span className="figure-num text-4xl">{rupees(contributed)}</span> this month
            </p>
            <p className="mt-3 text-muted-foreground">
              That covers {Math.floor(contributed / MEAL_PRICE)} extra dinners at {rupees(MEAL_PRICE)} each.
            </p>
            <div className="mt-5 flex gap-3">
              {CHIP_IN_AMOUNTS.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  className={`${btnSecondary} font-mono`}
                  onClick={() => {
                    chipIn(amount);
                    setThanks(amount);
                  }}
                >
                  Add {rupees(amount)}
                </button>
              ))}
            </div>
            <p role="status" className="mt-3 min-h-[1.6em] font-medium text-success">
              {thanks !== null ? `Thank you. ${rupees(thanks)} added.` : ""}
            </p>
          </Card>
        </div>
        <div className="col-span-6">
          <SectionTitle id="reports" title="Reports" />
          <Card className="mt-4 p-7">
            <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-y-3">
              <dt className="text-muted-foreground">Meals served this month</dt>
              <dd className="font-mono">{redeemedCount}</dd>
              <dt className="text-muted-foreground">Average cost per meal</dt>
              <dd className="font-mono">{rupees(MEAL_PRICE)}</dd>
              <dt className="text-muted-foreground">Budget used</dt>
              <dd className="font-mono">{Math.round((spent / sponsorStats.budgetTotal) * 100)}%</dd>
              <dt className="text-muted-foreground">Kitchens used</dt>
              <dd className="font-mono">{new Set(redemptions.map((r) => r.kitchen)).size}</dd>
            </dl>
            <p className="mt-5 border-t border-border pt-4 text-muted-foreground">
              The December statement is prepared on 1 January 2027.
            </p>
          </Card>
        </div>
      </div>

      <Card className="mt-8 flex items-center justify-between gap-8 p-6">
        <div>
          <p className="label-mono text-muted-foreground">Community pool</p>
          <p className="mt-2 text-lg">
            <span className="figure-num text-4xl" data-testid="pool-balance">{rupees(pool)}</span>
            <span className="ml-3 text-muted-foreground">
              funds {Math.floor(pool / POOL_MEAL_COST)} meals at {rupees(POOL_MEAL_COST)}
            </span>
          </p>
        </div>
        <div className="flex shrink-0 gap-3" role="group" aria-label="Add to the community pool">
          {CHIP_IN_AMOUNTS.map((amount) => (
            <button
              key={amount}
              type="button"
              className={`${btnSecondary} font-mono`}
              onClick={() => addToPool(amount)}
              aria-label={`Add ${rupees(amount)} to the community pool`}
            >
              +{rupees(amount)}
            </button>
          ))}
        </div>
      </Card>

      <div className="mt-12">
        <ActivityLog id="activity" events={log} />
      </div>

      {creating ? <CreateProgrammeModal onClose={() => setCreating(false)} /> : null}
    </DashboardShell>
  );
}
