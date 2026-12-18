import { ClientOnly, createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { RequireRole } from "@/components/require-role";
import { sponsorNav } from "@/components/role-navs";
import {
  btnPrimary,
  btnSecondary,
  Card,
  DashboardShell,
  SectionTitle,
  Stat,
  tdCls,
  thCls,
} from "@/components/warmshift";
import { CHIP_IN_AMOUNTS, MEAL_PRICE, rupees, sponsorRedemptions, sponsorStats, weeklyRedemptions } from "@/data";
import { POOL_MEAL_COST } from "@/lib/reservations";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/sponsor/dashboard")({
  head: () => ({ meta: [{ title: "Sponsor Dashboard — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="SPONSOR">
      <SponsorDashboardPage />
    </RequireRole>
  ),
});

function WeeklyChart() {
  return (
    <div className="h-[250px]">
      <ClientOnly fallback={null}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weeklyRedemptions} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="week"
              tickLine={false}
              axisLine={{ stroke: "var(--border)" }}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12, fontFamily: "var(--font-mono)" }}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12, fontFamily: "var(--font-mono)" }}
            />
            <Tooltip
              cursor={{ fill: "var(--background)" }}
              contentStyle={{
                border: "1px solid var(--border)",
                borderRadius: 8,
                boxShadow: "none",
                background: "var(--card)",
              }}
            />
            <Bar dataKey="meals" name="Meals" fill="var(--primary)" radius={[4, 4, 0, 0]} barSize={40} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </ClientOnly>
    </div>
  );
}

function SponsorDashboardPage() {
  const {
    session,
    organisations,
    programmes,
    organisationMembers,
    workerVerifications,
    reservations,
    pool,
    addToPool,
    contributed,
    chipIn,
  } = useWarmShift();
  const [thanks, setThanks] = useState<number | null>(null);

  if (!session) return null;
  const org = organisations.find((o) => o.ownerUserId === session.id);
  const orgName = org?.name ?? session.orgName;
  const myProgrammes = programmes.filter((p) => p.organisationId === org?.id);
  const myMembers = organisationMembers.filter((m) => m.organisationId === org?.id);
  const pendingVerifications = workerVerifications.filter(
    (v) => v.targetOrganisationId === org?.id && v.status === "PENDING_EMPLOYER_APPROVAL",
  );

  const ownRedeemed = reservations.filter(
    (r) => r.status === "REDEEMED" && r.sponsor === orgName,
  );
  const redemptions = [
    ...[...ownRedeemed].reverse().map((r) => ({
      kitchen: r.kitchen,
      date: r.date,
      time: r.redeemedTime ?? "",
      worker: r.worker,
    })),
    ...sponsorRedemptions,
  ];
  const boughtTotal =
    myProgrammes.reduce((sum, p) => sum + p.mealsAllocated, 0) || sponsorStats.bought;
  const redeemedCount = ownRedeemed.length + sponsorRedemptions.length;
  const remaining = Math.max(0, boughtTotal - redeemedCount);
  const spent = redeemedCount * MEAL_PRICE;
  const budgetTotal =
    myProgrammes.reduce((sum, p) => sum + p.mealsAllocated * p.capPerMeal, 0) || sponsorStats.budgetTotal;

  return (
    <DashboardShell roleLabel="Approved Sponsor" orgName={orgName} items={sponsorNav}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-mono text-accent">{org?.category ?? "Sponsor Organisation"} · {org?.location ?? "Mumbai"}</p>
          <h1 className="mt-1 text-3xl font-semibold text-primary">{orgName}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {myMembers.length} roster workers · {pendingVerifications.length} pending employer verification requests
          </p>
        </div>
        <div className="flex items-center gap-3">
          {pendingVerifications.length > 0 ? (
            <Link to="/sponsor/workers" className={btnSecondary}>
              Review {pendingVerifications.length} Worker Request(s)
            </Link>
          ) : null}
          <Link to="/sponsor/programmes" className={btnPrimary}>
            <Plus className="h-4 w-4" /> Manage Programmes
          </Link>
        </div>
      </div>

      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Credits Allocated" value={String(boughtTotal)} sub={`${myProgrammes.length} active programme(s)`} />
        <Stat label="Meals Redeemed" value={String(redeemedCount)} sub="verified counter scans" />
        <Stat label="Credits Remaining" value={String(remaining)} sub="available this cycle" />
        <Stat label="Budget Spent" value={rupees(spent)} sub={`of ${rupees(budgetTotal)}`} />
      </div>

      <div className="mt-9 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SectionTitle title="Recent Redemptions" />
          <Card className="mt-4 overflow-x-auto">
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
                    <td className={`${tdCls} font-mono text-xs whitespace-nowrap`}>{r.date}</td>
                    <td className={`${tdCls} font-mono text-xs whitespace-nowrap`}>{r.time}</td>
                    <td className={tdCls}>{r.worker}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <SectionTitle title="Weekly Meals Redeemed" />
          <Card className="mt-4 p-5">
            <WeeklyChart />
          </Card>
        </div>
      </div>

      <div className="mt-9 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <p className="label-mono text-muted-foreground">Resident &amp; Member Chip-In</p>
          <p className="mt-2 text-lg">
            Contributed <span className="figure-num text-3xl text-primary">{rupees(contributed)}</span> this month
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Funds {Math.floor(contributed / MEAL_PRICE)} extra night dinners at {rupees(MEAL_PRICE)} each.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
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
                +{rupees(amount)}
              </button>
            ))}
          </div>
          {thanks !== null ? (
            <p role="status" className="mt-3 text-sm font-medium text-success">
              Added {rupees(thanks)} to resident contributions.
            </p>
          ) : null}
        </Card>

        <Card className="p-6">
          <p className="label-mono text-muted-foreground">Community Meal Pool</p>
          <p className="mt-2 text-lg">
            Balance <span className="figure-num text-3xl text-primary" data-testid="pool-balance">{rupees(pool)}</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Covers {Math.floor(pool / POOL_MEAL_COST)} fallback community meals at {rupees(POOL_MEAL_COST)}.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {CHIP_IN_AMOUNTS.map((amount) => (
              <button
                key={amount}
                type="button"
                className={`${btnSecondary} font-mono`}
                onClick={() => addToPool(amount)}
              >
                +{rupees(amount)} to Pool
              </button>
            ))}
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}
