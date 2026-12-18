import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, IndianRupee, ScanLine, UtensilsCrossed } from "lucide-react";

import { RequireRole } from "@/components/require-role";
import { kitchenNav } from "@/components/role-navs";
import { btnAmber, btnPrimary, btnSecondary, Card, Chip, DashboardShell, Stat, tdCls, thCls } from "@/components/warmshift";
import { rupees } from "@/data";
import { inventory, payable } from "@/lib/reservations";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/kitchen/dashboard")({
  head: () => ({ meta: [{ title: "Kitchen Dashboard — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="RESTAURANT">
      <KitchenDashboardPage />
    </RequireRole>
  ),
});

function KitchenDashboardPage() {
  const { session, kitchenPartners, mealListings, reservations, ledger, cancelReservation } = useWarmShift();
  if (!session) return null;

  const kitchen = kitchenPartners.find((k) => k.ownerUserId === session.id);
  const kitchenName = kitchen?.name ?? session.orgName;
  const myListings = mealListings.filter((l) => l.kitchenName === kitchenName && l.active);
  const totalSlots = myListings.reduce((sum, l) => sum + l.totalSlots, 0) || kitchen?.slotsPerNight || 10;
  const here = reservations.filter((r) => r.kitchen === kitchenName);
  const inv = inventory(reservations, kitchenName, totalSlots);
  const myLedger = ledger.filter((l) => l.kitchen === kitchenName);

  return (
    <DashboardShell roleLabel="Approved Kitchen" orgName={`${kitchenName} · ${kitchen?.area ?? "Mumbai"}`} items={kitchenNav}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-mono text-accent">
            FSSAI {kitchen?.fssaiNumber ?? "Verified"} · Hours {kitchen?.operatingHours ?? "19:00 – 02:00"}
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-primary">{kitchenName}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="label-mono inline-flex items-center gap-2 rounded-lg border border-accent/60 bg-accent/10 px-3 py-2 text-primary">
            <Award className="h-4 w-4 text-accent" /> Approved Partner
          </span>
          <Link to="/kitchen/redemptions" className={btnAmber}>
            <ScanLine className="h-4 w-4" /> Scan QR Pass
          </Link>
        </div>
      </div>

      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Available Slots" value={String(inv.available)} sub={`of ${totalSlots} tonight`} />
        <Stat label="Active Reservations" value={String(inv.reserved)} sub="90-second counter holds" />
        <Stat label="Meals Redeemed" value={String(inv.redeemed)} sub="verified tonight" />
        <Stat label="Pending Payable" value={rupees(payable(myLedger))} sub="weekly settlement" />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <h2 className="text-xl font-semibold text-primary">Tonight&apos;s Reservations</h2>
          <Card className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={thCls}>Token · Worker</th>
                  <th className={thCls}>Sponsor</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Action</th>
                </tr>
              </thead>
              <tbody>
                {[...here].reverse().map((r) => (
                  <tr key={r.id}>
                    <td className={tdCls}>
                      <span className="font-mono text-xs font-semibold text-primary">{r.token}</span>
                      <span className="block text-xs text-muted-foreground">{r.worker}</span>
                    </td>
                    <td className={tdCls}>{r.sponsor}</td>
                    <td className={tdCls}><Chip status={r.status} /></td>
                    <td className={tdCls}>
                      {r.status === "RESERVED" ? (
                        <button
                          type="button"
                          onClick={() => cancelReservation(r.id)}
                          className={btnSecondary}
                        >
                          Mark unavailable
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
                {here.length === 0 ? (
                  <tr>
                    <td colSpan={4} className={`${tdCls} text-muted-foreground`}>
                      No reservations for {kitchenName} yet tonight.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-primary">Quick Actions</h2>
            <div className="mt-4 flex flex-col gap-3">
              <Link to="/kitchen/redemptions" className={btnPrimary}>
                <ScanLine className="h-4 w-4" /> Open QR Redemption Counter
              </Link>
              <Link to="/kitchen/listings" className={btnSecondary}>
                <UtensilsCrossed className="h-4 w-4" /> Manage Listings &amp; MealLoop
              </Link>
              <Link to="/kitchen/earnings" className={btnSecondary}>
                <IndianRupee className="h-4 w-4" /> View Earnings &amp; Settlements
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
