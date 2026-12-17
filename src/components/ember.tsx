import { Link } from "@tanstack/react-router";
import { ChevronDown, X, type LucideIcon } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState, type ReactNode } from "react";

import type { LogEvent } from "@/data";
import { cn } from "@/lib/utils";

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-base font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";
export const btnPrimary = cn(
  btnBase,
  "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
);
export const btnSecondary = cn(
  btnBase,
  "border-border bg-card text-foreground hover:border-primary hover:text-primary",
);

export function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5" aria-label="ember home">
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
        <path
          d="M16 2.5c2.2 2.3 3 3.8 3 5a3 3 0 0 1-6 0c0-1.2.8-2.7 3-5z"
          className="fill-accent"
        />
        <g className={onDark ? "fill-primary-foreground" : "fill-primary"}>
          <rect x="9" y="11" width="14" height="2.6" rx="1.3" />
          <rect x="7.5" y="14.6" width="17" height="6.4" rx="1.8" />
          <rect x="7.5" y="22.2" width="17" height="6.4" rx="1.8" />
          <rect x="4.8" y="12" width="1.5" height="16.6" rx="0.75" />
          <rect x="25.7" y="12" width="1.5" height="16.6" rx="0.75" />
        </g>
      </svg>
      <span
        className={cn(
          "font-serif text-[1.7rem] leading-none font-semibold",
          onDark ? "text-primary-foreground" : "text-primary",
        )}
      >
        ember
      </span>
    </Link>
  );
}

const chipSolidMoss = "border-success bg-success text-success-foreground";
const chipBrick = "border-destructive bg-card text-destructive";
const chipAmber = "border-accent bg-card text-foreground";
const chipMoss = "border-success bg-card text-success";
const chipMuted = "border-border bg-card text-muted-foreground";

const chipStyles: Record<string, string> = {
  ACTIVE: "border-accent bg-accent text-accent-foreground",
  REDEEMED: chipSolidMoss,
  VERIFIED: chipSolidMoss,
  SETTLED: chipSolidMoss,
  RESERVED: "border-primary bg-card text-primary",
  SPONSORED: "border-primary bg-primary text-primary-foreground",
  EXPIRED: chipBrick,
  SUSPENDED: chipBrick,
  REJECTED: chipBrick,
  PENDING: chipAmber,
  SUBSIDISED: chipAmber,
  RESTORED: chipMoss,
  COMMUNITY: chipMoss,
  INACTIVE: chipMuted,
  CANCELLED: chipMuted,
  PAID: chipMuted,
};

export function Chip({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "label-mono inline-block rounded-sm border px-2 py-0.5 font-medium whitespace-nowrap",
        chipStyles[status] ?? chipMuted,
      )}
    >
      {status}
    </span>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-lg border border-border bg-card", className)}>{children}</div>;
}

/** Paper meal-pass ticket with a perforated tear line. */
export function MealPassTicket({
  code,
  status,
  holder,
  note,
  qrSize = 132,
}: {
  code: string;
  status: string;
  holder: string;
  note: ReactNode;
  qrSize?: number;
}) {
  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-start justify-between gap-6 p-7">
        <div className="min-w-0">
          <p className="label-mono text-muted-foreground">Meal pass</p>
          <p className="mt-3 font-serif text-2xl leading-snug font-semibold">{holder}</p>
          <div className="mt-3 text-muted-foreground">{note}</div>
        </div>
        <div className="shrink-0 rounded-lg border border-border p-2.5">
          <QRCodeSVG
            value={code}
            size={qrSize}
            bgColor="transparent"
            fgColor="var(--foreground)"
            title={`QR code for pass ${code}`}
          />
        </div>
      </div>
      <div className="relative">
        <div className="border-t border-dashed border-border" />
        <span className="absolute top-1/2 -left-[10px] h-5 w-5 -translate-y-1/2 rounded-full border border-border bg-background" />
        <span className="absolute top-1/2 -right-[10px] h-5 w-5 -translate-y-1/2 rounded-full border border-border bg-background" />
      </div>
      <div className="flex items-center justify-between gap-4 px-7 py-5">
        <span className="font-mono text-xl font-medium tracking-wider">{code}</span>
        <Chip status={status} />
      </div>
    </div>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-8"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-full w-full max-w-[560px] overflow-y-auto rounded-lg border border-border bg-background"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-7 py-5">
          <h2 className="text-2xl">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg border border-border bg-card p-2 hover:border-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-7">{children}</div>
      </div>
    </div>
  );
}

export type NavItem = { id: string; label: string; icon: LucideIcon };

/** Forest sidebar on the left, wide content on the right. */
export function DashboardShell({
  role,
  org,
  items,
  children,
}: {
  role: string;
  org: string;
  items: NavItem[];
  children: ReactNode;
}) {
  const [active, setActive] = useState(items[0]?.id ?? "");

  return (
    <div className="grid min-h-screen grid-cols-[264px_minmax(0,1fr)]">
      <aside className="sticky top-0 flex h-screen flex-col bg-primary px-5 py-7 text-primary-foreground">
        <Logo onDark />
        <p className="label-mono mt-8 text-primary-foreground/70">{role}</p>
        <p className="mt-1 font-medium">{org}</p>
        <nav className="mt-8 flex flex-col gap-1" aria-label={`${role} sections`}>
          {items.map(({ id, label, icon: Icon }) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={() => setActive(id)}
              aria-current={active === id ? "true" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg border-l-2 px-3 py-2.5",
                active === id
                  ? "border-accent bg-primary-foreground/10 font-medium"
                  : "border-transparent text-primary-foreground/80 hover:bg-primary-foreground/5",
              )}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
              {label}
            </a>
          ))}
        </nav>
        <Link to="/" className="mt-auto text-primary-foreground/80 underline-offset-4 hover:underline">
          Back to ember.in
        </Link>
      </aside>
      <main className="min-w-0 px-12 py-10">
        <div className="mx-auto max-w-[1180px]">{children}</div>
      </main>
    </div>
  );
}

export function SectionTitle({ id, title, aside }: { id?: string; title: string; aside?: ReactNode }) {
  return (
    <div id={id} className="flex scroll-mt-8 items-end justify-between gap-6">
      <h2 className="text-[1.75rem]">{title}</h2>
      {aside}
    </div>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card className="p-6">
      <p className="label-mono text-muted-foreground">{label}</p>
      <p className="figure-num mt-3 text-5xl">{value}</p>
      {sub ? <p className="mt-2 text-muted-foreground">{sub}</p> : null}
    </Card>
  );
}

export const thCls = "label-mono border-b border-border px-5 py-3 text-left font-medium text-muted-foreground";
export const tdCls = "border-b border-border px-5 py-3.5 align-middle";


/** Collapsible list of every reservation event, newest first. */
export function ActivityLog({ id, events }: { id: string; events: LogEvent[] }) {
  const [open, setOpen] = useState(false);
  return (
    <section id={id} className="scroll-mt-8 overflow-hidden rounded-lg border border-border bg-card" aria-label="Activity log">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={`${id}-rows`}
        className="flex w-full items-center justify-between gap-6 px-6 py-4 text-left"
      >
        <span className="font-serif text-[1.75rem] leading-tight font-semibold">Activity log</span>
        <span className="flex items-center gap-3 font-mono text-sm text-muted-foreground">
          {events.length} events · newest first
          <ChevronDown className={cn("h-5 w-5 transition-transform", open && "rotate-180")} strokeWidth={1.75} />
        </span>
      </button>
      {open ? (
        <div id={`${id}-rows`} className="max-h-[420px] overflow-y-auto border-t border-border">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={thCls}>Time</th>
                <th className={thCls}>Event</th>
                <th className={thCls}>Token</th>
                <th className={thCls}>Detail</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td className={`${tdCls} font-mono text-sm whitespace-nowrap`}>{e.time}</td>
                  <td className={tdCls}><Chip status={e.type} /></td>
                  <td className={`${tdCls} font-mono text-sm whitespace-nowrap`}>{e.token}</td>
                  <td className={tdCls}>{e.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
