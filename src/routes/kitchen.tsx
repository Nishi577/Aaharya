import { createFileRoute } from "@tanstack/react-router";
import { Award, Clock, IndianRupee, ScanLine, ScrollText, UtensilsCrossed } from "lucide-react";
import { useState, type FormEvent } from "react";

import {
  ActivityLog,
  btnPrimary,
  btnSecondary,
  Card,
  Chip,
  DashboardShell,
  SectionTitle,
  tdCls,
  thCls,
  type NavItem,
} from "@/components/ember";
import { kitchenProfile, kitchens, MEAL_PRICE, PICKUP, rupees } from "@/data";
import { inventory, normaliseCode, payable, type ScanResult } from "@/lib/reservations";
import { useEmber } from "@/store";

const description =
  "Tonight's reserved sponsored meals, pass scanning, weekly earnings and closing-time options for partner kitchens.";

export const Route = createFileRoute("/kitchen")({
  head: () => ({
    meta: [
      { title: "Kitchen dashboard — Ember" },
      { name: "description", content: description },
      { property: "og:title", content: "Kitchen dashboard — Ember" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: KitchenDashboard,
});

const nav: NavItem[] = [
  { id: "slots", label: "Meal slots", icon: UtensilsCrossed },
  { id: "scan", label: "Scan", icon: ScanLine },
  { id: "earnings", label: "Earnings", icon: IndianRupee },
  { id: "closing", label: "Closing-time", icon: Clock },
  { id: "activity", label: "Activity log", icon: ScrollText },
];

const SLOTS = kitchens.find((k) => k.name === kitchenProfile.name)?.slots ?? 10;

const rejected: Partial<Record<ScanResult, [string, string]>> = {
  already: ["Already redeemed", "Do not serve a second meal"],
  expired: ["Token expired", "The hold ran out and the credit was restored"],
  cancelled: ["Reservation cancelled", "This meal was marked unavailable"],
  unknown: ["Code not recognised", "Not one of tonight's slots"],
};

const discounted = Math.round(MEAL_PRICE * 0.7);

function ScanPanel() {
  const { scan, ledger } = useEmber();
  const [code, setCode] = useState("");
  const [outcome, setOutcome] = useState<{ result: ScanResult; code: string } | null>(null);
  const failure = outcome ? rejected[outcome.result] : undefined;
  const added = outcome ? (ledger.find((l) => l.token === outcome.code)?.amount ?? MEAL_PRICE) : MEAL_PRICE;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setOutcome({ result: scan(code, kitchenProfile.name), code: normaliseCode(code) });
  };

  return (
    <Card className="mt-4 p-7">
      <form onSubmit={submit}>
        <label htmlFor="pass-code" className="font-medium">Pass code</label>
        <div className="mt-2 flex gap-3">
          <input
            id="pass-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="EM-7F3A-91C2"
            autoComplete="off"
            className="min-w-0 flex-1 rounded-lg border border-border bg-card px-3 py-2.5 font-mono text-lg tracking-wider uppercase focus-visible:border-primary"
          />
          <button type="submit" className={btnPrimary}>Redeem</button>
        </div>
      </form>
      <div className="mt-5 min-h-[76px]">
        {outcome?.result === "redeemed" ? (
          <div role="status" className="rounded-lg border border-success p-4">
            <p className="text-lg font-medium text-success">Redeemed</p>
            <p className="font-mono text-sm text-muted-foreground">
              {outcome.code} · {rupees(added)} added to this week
            </p>
          </div>
        ) : null}
        {outcome && failure ? (
          <div role="alert" className="rounded-lg border border-destructive p-4">
            <p className="text-lg font-medium text-destructive">{failure[0]}</p>
            <p className="font-mono text-sm text-muted-foreground">
              {outcome.code} · {failure[1]}
            </p>
          </div>
        ) : null}
        {!outcome ? (
          <p className="text-muted-foreground">Type the code under the worker's QR, or pick one from tonight's list.</p>
        ) : null}
      </div>
    </Card>
  );
}

function ClosingPanel() {
  const [choice, setChoice] = useState<"discount" | "release">("discount");
  const [safe, setSafe] = useState(false);
  const [confirmed, setConfirmed] = useState("");

  const confirm = () =>
    setConfirmed(
      choice === "discount"
        ? `${kitchenProfile.unclaimed} meals offered at 30% off (${rupees(discounted)} each) until midnight.`
        : `${kitchenProfile.unclaimed} meals released to ${kitchenProfile.communityKitchen}. Pickup at 11:45 PM.`,
    );

  return (
    <Card className="mt-4 p-7">
      <p className="text-lg">
        <span className="font-medium">{kitchenProfile.unclaimed} meals unclaimed.</span> Offer at 30% off or release
        to {kitchenProfile.communityKitchen}.
      </p>
      <fieldset className="mt-5 grid grid-cols-2 gap-3" disabled={confirmed !== ""}>
        <legend className="sr-only">What to do with unclaimed meals</legend>
        {(
          [
            ["discount", "Offer at 30% off", `${rupees(discounted)} each to walk-in night workers`],
            ["release", `Release to ${kitchenProfile.communityKitchen}`, "Collected by a volunteer at 11:45 PM"],
          ] as const
        ).map(([value, title, sub]) => (
          <label
            key={value}
            className={`cursor-pointer rounded-lg border p-4 ${choice === value ? "border-primary bg-background" : "border-border"}`}
          >
            <input
              type="radio"
              name="closing"
              value={value}
              checked={choice === value}
              onChange={() => setChoice(value)}
              className="mr-2 accent-primary"
            />
            <span className="font-medium">{title}</span>
            <span className="mt-1 block text-muted-foreground">{sub}</span>
          </label>
        ))}
      </fieldset>
      <label className="mt-5 flex items-start gap-3">
        <input
          type="checkbox"
          checked={safe}
          disabled={confirmed !== ""}
          onChange={(e) => setSafe(e.target.checked)}
          className="mt-1 h-4 w-4 accent-primary"
        />
        <span>Food safety: these meals were cooked within the last 4 hours and kept hot and covered.</span>
      </label>
      <div className="mt-5 flex items-center gap-5">
        <button type="button" className={btnPrimary} disabled={!safe || confirmed !== ""} onClick={confirm}>
          Confirm
        </button>
        {confirmed ? (
          <p role="status" className="font-medium text-success">{confirmed}</p>
        ) : (
          <p className="text-muted-foreground">Tick the food-safety check to confirm.</p>
        )}
      </div>
    </Card>
  );
}

const smallBtn =
  "inline-flex items-center rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors hover:border-destructive hover:text-destructive";

function KitchenDashboard() {
  const { reservations, ledger: allLedger, log, cancel, settle } = useEmber();
  const ledger = allLedger.filter((l) => l.kitchen === kitchenProfile.name);
  const here = reservations.filter((r) => r.kitchen === kitchenProfile.name);
  const inv = inventory(reservations, kitchenProfile.name, SLOTS);
  const pending = ledger.filter((l) => l.status === "PENDING");
  const counters = [
    ["Available", inv.available],
    ["Reserved", inv.reserved],
    ["Redeemed", inv.redeemed],
  ] as const;

  return (
    <DashboardShell role="Partner kitchen" org={`${kitchenProfile.name}, ${kitchenProfile.area}`} items={nav}>
      <div className="flex items-start justify-between gap-8">
        <div>
          <p className="label-mono text-muted-foreground">Thursday 17 Dec 2026 · Pickup {PICKUP}</p>
          <h1 className="mt-2 text-[2.6rem] leading-tight">{kitchenProfile.name}</h1>
        </div>
        <p className="label-mono inline-flex shrink-0 items-center gap-2 rounded-lg border border-accent bg-card px-3 py-2 font-medium">
          <Award className="h-4 w-4 text-accent" /> Kitchen of the Week
        </p>
      </div>

      <div className="mt-10 grid grid-cols-12 gap-8">
        <div className="col-span-7">
          <SectionTitle
            id="slots"
            title="Tonight"
            aside={
              <span className="font-mono text-sm text-muted-foreground">
                {inv.redeemed} of {SLOTS} redeemed
              </span>
            }
          />
          <Card className="mt-4 overflow-x-auto">
            <p className="border-b border-border px-5 py-4 text-lg">
              <span className="figure-num text-3xl">{SLOTS}</span> sponsored slots tonight at{" "}
              <span className="font-medium">{rupees(MEAL_PRICE)}</span>
            </p>
            <dl className="grid grid-cols-3 border-b border-border">
              {counters.map(([label, n], i) => (
                <div key={label} className={i > 0 ? "border-l border-border px-5 py-4" : "px-5 py-4"}>
                  <dt className="label-mono text-muted-foreground">{label}</dt>
                  <dd className="figure-num mt-1 text-4xl" data-testid={`inv-${label.toLowerCase()}`}>{n}</dd>
                </div>
              ))}
            </dl>
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={thCls}>Token · worker</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}><span className="sr-only">Action</span></th>
                </tr>
              </thead>
              <tbody>
                {[...here].reverse().map((r) => (
                  <tr key={r.id}>
                    <td className={tdCls}>
                      <span className="font-mono text-sm whitespace-nowrap">{r.token}</span>
                      <span className="block text-muted-foreground">
                        {r.worker} · {r.sponsor}
                      </span>
                    </td>
                    <td className={tdCls}><Chip status={r.status} /></td>
                    <td className={`${tdCls} text-right`}>
                      {r.status === "RESERVED" ? (
                        <button
                          type="button"
                          className={smallBtn}
                          onClick={() => cancel(r.id)}
                          aria-label={`Mark ${r.token} unavailable`}
                        >
                          Mark unavailable
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="col-span-5">
          <SectionTitle id="scan" title="Scan" />
          <ScanPanel />

          <div className="mt-10">
            <SectionTitle id="earnings" title="Earnings" />
            <Card className="mt-4 p-7">
              <p className="label-mono text-muted-foreground">Payable this week</p>
              <p className="figure-num mt-3 text-6xl" data-testid="payable">{rupees(payable(ledger))}</p>
              <p className="mt-3 text-muted-foreground">
                {pending.length} {pending.length === 1 ? "meal" : "meals"} awaiting settlement. Paid to your bank
                account on Monday.
              </p>
              <button
                type="button"
                className={`${btnSecondary} mt-4`}
                disabled={pending.length === 0}
                onClick={() => settle(kitchenProfile.name)}
              >
                Simulate settlement
              </button>
            </Card>
            <Card className="mt-4 overflow-x-auto">
              <p className="label-mono border-b border-border px-4 py-3 text-muted-foreground">Settlement ledger</p>
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className={`${thCls} px-4`}>Token · meal</th>
                    <th className={`${thCls} px-4`}>Amount</th>
                    <th className={`${thCls} px-4`}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((l) => (
                    <tr key={l.token}>
                      <td className={`${tdCls} px-4`}>
                        <span className="font-mono text-sm whitespace-nowrap">{l.token}</span>
                        <span className="block text-muted-foreground">{l.meal}</span>
                      </td>
                      <td className={`${tdCls} px-4 font-mono whitespace-nowrap`}>{rupees(l.amount)}</td>
                      <td className={`${tdCls} px-4`}><Chip status={l.status} /></td>
                    </tr>
                  ))}
                  {ledger.length === 0 ? (
                    <tr>
                      <td className={`${tdCls} px-4 text-muted-foreground`} colSpan={3}>No redeemed meals yet.</td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </Card>
          </div>
        </div>
      </div>

      <div className="mt-12">
        <SectionTitle id="closing" title="Closing-time" />
        <ClosingPanel />
      </div>

      <div className="mt-12">
        <ActivityLog id="activity" events={log} />
      </div>
    </DashboardShell>
  );
}
