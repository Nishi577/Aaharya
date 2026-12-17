import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Clock, MapPin } from "lucide-react";
import { useEffect, useState } from "react";

import { btnPrimary, btnSecondary, Card, Chip, Logo, MealPassTicket, Modal, tdCls, thCls } from "@/components/ember";
import {
  DISH,
  kitchens,
  MEALS_PER_MONTH,
  PICKUP,
  rupees,
  sponsor,
  thankYouNotes,
  workerHistory,
  type Funding,
  type Kitchen,
  type Reservation,
} from "@/data";
import { fundingFor, inventory } from "@/lib/reservations";
import { useEmber } from "@/store";
// import { RequireRole } from "@/components/require-role";

const description =
  "Your meal pass, your balance for the month, and the partner kitchens open near you tonight.";

export const Route = createFileRoute("/worker")({
  head: () => ({
    meta: [
      { title: "Your meal pass — Ember" },
      { name: "description", content: description },
      { property: "og:title", content: "Your meal pass — Ember" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GuardedWorkerApp,
});

const secondsLeft = (expiresAt: number | null) =>
  expiresAt === null ? 0 : Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));

function Countdown({ expiresAt, className }: { expiresAt: number | null; className: string }) {
  const [left, setLeft] = useState(() => secondsLeft(expiresAt));
  useEffect(() => {
    setLeft(secondsLeft(expiresAt));
    const t = window.setInterval(() => setLeft(secondsLeft(expiresAt)), 250);
    return () => window.clearInterval(t);
  }, [expiresAt]);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <span className={className} aria-label="Time left to redeem">
      {mm}:{ss}
    </span>
  );
}

/** Who pays, in the worker's words. Only funded meals are called free. */
function fundingLine(funding: Funding, workerPays: number) {
  if (funding === "SPONSORED") return `Free · paid by ${sponsor.name}`;
  if (funding === "COMMUNITY") return "Free · paid by the community pool";
  if (funding === "SUBSIDISED") return `You pay ${rupees(workerPays)}`;
  return `You pay ${rupees(workerPays)} · full price`;
}

const restoredNote = (r: Reservation) =>
  r.funding === "SUBSIDISED" ? "Slot released. Nothing was charged." : "Credit restored";

const modalTitle: Record<Reservation["status"], string> = {
  RESERVED: "Show this at the counter",
  REDEEMED: "Meal redeemed",
  EXPIRED: "Reservation expired",
  CANCELLED: "Reservation cancelled",
};

function PassModal({ reservationId, onClose }: { reservationId: string; onClose: () => void }) {
  const { reservations, workers, scan, cancel } = useEmber();
  const [thanks, setThanks] = useState<"none" | "notes" | "sent">("none");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const r = reservations.find((x) => x.id === reservationId);
  if (!r) return null;
  const kitchen = kitchens.find((k) => k.name === r.kitchen);
  const credits = workers.find((w) => w.id === r.workerId)?.credits ?? 0;
  const pays = r.funding === "SUBSIDISED" ? fundingFor({ status: "VERIFIED", credits: 0 }, 0).workerPays : 0;

  const simulateScan = () => {
    const result = scan(r.token, r.kitchen);
    if (result === "already") setError("Already redeemed");
    if (result === "expired") setError("Token expired");
  };

  return (
    <Modal title={modalTitle[r.status]} onClose={onClose}>
      <MealPassTicket
        code={r.token}
        status={r.status}
        holder={r.kitchen}
        note={
          <p>
            {kitchen?.area ?? "Mumbai"} · Pickup {PICKUP}
            <br />
            {DISH}
          </p>
        }
        qrSize={148}
      />
      <p className="mt-4 flex items-center gap-3">
        <Chip status={r.funding} />
        <span className="text-muted-foreground">{fundingLine(r.funding, pays)}</span>
      </p>

      {r.status === "RESERVED" ? (
        <div className="mt-6 flex items-center justify-between gap-6">
          <div>
            <p className="label-mono text-muted-foreground">Slot held for</p>
            <Countdown expiresAt={r.expiresAt} className="font-mono text-3xl font-medium" />
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              className={`${btnSecondary} whitespace-nowrap`}
              onClick={() => cancel(r.id)}
              aria-label="Cancel reservation"
            >
              Cancel
            </button>
            <button type="button" className={`${btnPrimary} whitespace-nowrap`} onClick={simulateScan}>
              Simulate kitchen scan
            </button>
          </div>
        </div>
      ) : null}

      {r.status === "EXPIRED" || r.status === "CANCELLED" ? (
        <div className="mt-6">
          <p role="alert" className="font-medium text-destructive">
            {r.status === "EXPIRED"
              ? "The 90 seconds ran out, so this reservation has expired."
              : "This reservation was cancelled."}
          </p>
          <p role="status" className="mt-3 rounded-lg border border-success bg-card p-4 font-medium text-success">
            {restoredNote(r)}
          </p>
        </div>
      ) : null}

      {error && r.status !== "REDEEMED" ? (
        <p role="alert" className="mt-4 font-medium text-destructive">{error}</p>
      ) : null}

      {r.status === "REDEEMED" ? (
        <div className="mt-6 rounded-lg border border-success bg-card p-5">
          <p className="flex items-center gap-2 text-lg font-medium text-success">
            <Check className="h-5 w-5" /> Meal redeemed
          </p>
          <p className="mt-1 text-muted-foreground">
            Enjoy your dinner. {credits} of {MEALS_PER_MONTH} meals left this month.
          </p>
        </div>
      ) : null}

      {r.status === "REDEEMED" && thanks === "none" ? (
        <button type="button" className={`${btnSecondary} mt-5`} onClick={() => setThanks("notes")}>
          Send a thank-you
        </button>
      ) : null}

      {r.status === "REDEEMED" && thanks === "notes" ? (
        <div className="mt-5">
          <p className="font-medium">Choose a note for {sponsor.name}</p>
          <div className="mt-3 flex flex-col gap-2">
            {thankYouNotes.map((n) => (
              <button
                key={n}
                type="button"
                className={`${btnSecondary} justify-start text-left`}
                onClick={() => {
                  setNote(n);
                  setThanks("sent");
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {thanks === "sent" ? (
        <p role="status" className="mt-5 font-medium text-success">
          Sent to {sponsor.name}: &ldquo;{note}&rdquo;
        </p>
      ) : null}
    </Modal>
  );
}

const reserveErrors = {
  unverified: "Awaiting verification by your sponsor",
  active: "You already have an active reservation.",
  "sold-out": "No meals left",
} as const;

function GuardWorkerApp() {
  const { workers, currentWorkerId, reservations, pool, reserve } = useEmber();
  const [openId, setOpenId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const worker = workers.find((w) => w.id === currentWorkerId) ?? workers[0];
  if (!worker) return null;

  const mine = reservations.filter((r) => r.workerId === worker.id);
  const active = mine.find((r) => r.status === "RESERVED");
  const last = mine[mine.length - 1];
  const verified = worker.status === "VERIFIED";
  const { funding, workerPays } = fundingFor(worker, pool);
  const history = [
    ...[...mine].reverse().map((r) => ({ date: r.date, kitchen: r.kitchen, code: r.token, status: r.status as string })),
    ...(worker.id === "w-ramesh" ? workerHistory : []),
  ];

  const switchWorker = (id: string) => {
    setCurrentWorker(id);
    setOpenId(null);
    setErrors({});
  };

  const openPass = (kitchen: Kitchen) => {
    const result = reserve(kitchen);
    if (!result.ok) {
      setErrors({ [kitchen.id]: reserveErrors[result.reason] });
      return;
    }
    setErrors({});
    setOpenId(result.reservation.id);
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between px-10 py-5">
          <div className="flex items-center gap-6">
            <Logo />
            <span className="label-mono border-l border-border pl-6 text-muted-foreground">Worker app</span>
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-3">
              <span className="label-mono text-muted-foreground">Demo worker</span>
              <select
                value={worker.id}
                onChange={(e) => switchWorker(e.target.value)}
                className="rounded-lg border border-border bg-card px-3 py-2.5 font-mono text-sm focus-visible:border-primary"
              >
                {workers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} · {w.post} · {w.status}
                  </option>
                ))}
              </select>
            </label>
            <Link to="/" className={btnSecondary}>Sign out</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1320px] grid-cols-12 gap-10 px-10 py-12">
        <div className="col-span-5">
          <p className="label-mono text-muted-foreground">Your meal pass from</p>
          <h1 className="mt-2 text-4xl">
            {sponsor.name}, {sponsor.group}
          </h1>

          <Card className="mt-8 p-7">
            <p className="text-lg">
              <span className="figure-num text-6xl">{worker.credits}</span>
              <span className="ml-3">of {MEALS_PER_MONTH} meals left this month</span>
            </p>
            <div
              className="mt-5 h-3 rounded-sm border border-border bg-background"
              role="progressbar"
              aria-label="Meals left this month"
              aria-valuemin={0}
              aria-valuemax={MEALS_PER_MONTH}
              aria-valuenow={worker.credits}
            >
              <div
                className="h-full rounded-sm bg-primary"
                style={{ width: `${(worker.credits / MEALS_PER_MONTH) * 100}%` }}
              />
            </div>
            <p className="mt-4 text-muted-foreground">One meal per night shift. Resets on 1 January.</p>
            {last && !active && (last.status === "EXPIRED" || last.status === "CANCELLED") ? (
              <p role="status" className="mt-4 border-t border-border pt-4 font-medium text-success">
                {restoredNote(last)}
                <span className="ml-2 font-mono text-sm font-normal text-muted-foreground">
                  {last.token} · {last.status}
                </span>
              </p>
            ) : null}
          </Card>

          <h2 className="mt-12 text-2xl">History</h2>
          <Card className="mt-4 overflow-hidden">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={thCls}>Date</th>
                  <th className={thCls}>Kitchen</th>
                  <th className={thCls}>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map((row) => (
                  <tr key={row.code}>
                    <td className={`${tdCls} font-mono text-sm whitespace-nowrap`}>{row.date}</td>
                    <td className={tdCls}>
                      {row.kitchen}
                      <span className="block font-mono text-sm text-muted-foreground">{row.code}</span>
                    </td>
                    <td className={tdCls}><Chip status={row.status} /></td>
                  </tr>
                ))}
                {history.length === 0 ? (
                  <tr>
                    <td className={`${tdCls} text-muted-foreground`} colSpan={3}>No meals yet.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="col-span-7">
          <p className="label-mono text-muted-foreground">Tonight · {PICKUP}</p>
          <h2 className="mt-2 text-4xl">Kitchens near you, open now</h2>

          {!verified ? (
            <p role="alert" className="mt-6 rounded-lg border border-destructive bg-card p-4 font-medium text-destructive">
              Awaiting verification by your sponsor
              <span className="mt-1 block font-normal text-muted-foreground">
                You can reserve a meal once {sponsor.name} approves your pass.
              </span>
            </p>
          ) : null}

          {active ? (
            <div className="mt-6 flex items-center justify-between gap-6 rounded-lg border border-accent bg-card p-5">
              <div>
                <p className="label-mono text-muted-foreground">Active reservation</p>
                <p className="mt-1 font-medium">
                  {active.kitchen}
                  <span className="ml-3 font-mono text-sm font-normal text-muted-foreground">{active.token}</span>
                </p>
              </div>
              <div className="flex items-center gap-5">
                <Countdown expiresAt={active.expiresAt} className="font-mono text-xl font-medium" />
                <button type="button" className={btnSecondary} onClick={() => setOpenId(active.id)}>
                  Show pass
                </button>
              </div>
            </div>
          ) : null}

          <div className="mt-8 grid grid-cols-2 gap-5">
            {kitchens.map((k) => {
              const inv = inventory(reservations, k.name, k.slots);
              return (
                <Card key={k.id} className="flex flex-col p-6">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="text-2xl leading-tight">{k.name}</h3>
                    <span className="shrink-0 font-mono text-sm text-muted-foreground">{k.distance}</span>
                  </div>
                  <p className="mt-3 flex items-center gap-2 text-muted-foreground">
                    <MapPin className="h-4 w-4 shrink-0" strokeWidth={1.75} /> {k.area}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-4 w-4 shrink-0" strokeWidth={1.75} /> Pickup {PICKUP}
                  </p>
                  <p className="mt-4 border-t border-border pt-4">{DISH}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Chip status={funding} />
                    <span className="text-muted-foreground">{fundingLine(funding, workerPays)}</span>
                  </p>
                  <p className="mt-2 font-mono text-sm text-muted-foreground">
                    {inv.available} of {k.slots} {k.slots === 1 ? "meal" : "meals"} available
                  </p>
                  <div className="mt-auto pt-5">
                    <button
                      type="button"
                      className={`${btnPrimary} w-full`}
                      onClick={() => openPass(k)}
                      aria-label={`Use pass at ${k.name}`}
                    >
                      Use pass
                    </button>
                    {errors[k.id] ? (
                      <p role="alert" className="mt-3 font-medium text-destructive">{errors[k.id]}</p>
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </main>

      {openId ? <PassModal reservationId={openId} onClose={() => setOpenId(null)} /> : null}
    </div>
  );
}
