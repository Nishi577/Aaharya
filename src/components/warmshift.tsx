import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { ChevronDown, LogOut, ShieldCheck, X, type LucideIcon } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState, type ReactNode } from "react";

import type { LogEvent } from "@/data";
import { cn } from "@/lib/utils";
import { useWarmShift } from "@/store";
import type { WorkerPass } from "@/types/warmshift";

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer";
export const btnPrimary = cn(
  btnBase,
  "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
);
export const btnAmber = cn(
  btnBase,
  "border-accent bg-accent text-accent-foreground font-semibold hover:bg-accent/90",
);
export const btnSecondary = cn(
  btnBase,
  "border-border bg-card text-foreground hover:border-primary hover:text-primary",
);

export function WarmShiftLogo({ onDark = false }: { onDark?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5" aria-label="Aaharya home">
      <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true">
        <rect
          x="2"
          y="2"
          width="32"
          height="32"
          rx="8"
          className={onDark ? "fill-white/10" : "fill-primary"}
        />
        <path
          d="M18 7.5c2.6 2.8 3.6 4.7 3.6 6.3a3.6 3.6 0 0 1-7.2 0c0-1.6 1-3.5 3.6-6.3z"
          className="fill-accent"
        />
        <rect x="10.5" y="19.5" width="15" height="3.2" rx="1.6" className="fill-primary-foreground" />
        <rect x="9.5" y="24" width="17" height="4.2" rx="1.8" className="fill-primary-foreground/85" />
      </svg>
      <div className="leading-none">
        <span
          className={cn(
            "font-serif text-[1.55rem] font-semibold tracking-tight",
            onDark ? "text-primary-foreground" : "text-primary",
          )}
        >
          Aaharya
        </span>
      </div>
    </Link>
  );
}

export const Logo = WarmShiftLogo;

const chipSolidSuccess = "border-success bg-success text-success-foreground";
const chipSuccess = "border-success/50 bg-success/10 text-success";
const chipDanger = "border-destructive/50 bg-destructive/10 text-destructive";
const chipAmber = "border-accent/60 bg-accent/15 text-foreground";
const chipNavy = "border-primary/40 bg-primary/10 text-primary";
const chipSolidNavy = "border-primary bg-primary text-primary-foreground";
const chipMuted = "border-border bg-secondary text-muted-foreground";

const chipStyles: Record<string, string> = {
  ACTIVE: chipSuccess,
  REDEEMED: chipSolidSuccess,
  VERIFIED: chipSolidSuccess,
  APPROVED: chipSolidSuccess,
  SETTLED: chipSolidSuccess,
  COMPLETED: chipSolidSuccess,
  RESERVED: chipNavy,
  PICKUP_CONFIRMED: chipNavy,
  RELEASED: chipAmber,
  SPONSORED: chipSolidNavy,
  EXPIRED: chipDanger,
  SUSPENDED: chipDanger,
  DISABLED: chipDanger,
  REJECTED: chipDanger,
  PENDING: chipAmber,
  PENDING_APPROVAL: chipAmber,
  PENDING_EMPLOYER_APPROVAL: chipAmber,
  PENDING_PARTNER_APPROVAL: chipAmber,
  PENDING_ADMIN_REVIEW: chipAmber,
  NEEDS_EVIDENCE: chipAmber,
  SUBSIDISED: chipAmber,
  RESTORED: chipSuccess,
  COMMUNITY: chipSuccess,
  INACTIVE: chipMuted,
  NOT_SUBMITTED: chipMuted,
  UNVERIFIED: chipMuted,
  CANCELLED: chipMuted,
  PAID: chipMuted,
  SHIFT: chipNavy,
  MEALLOOP: chipSuccess,
  ADMIN: chipSolidNavy,
};

export function formatStatusLabel(status: string): string {
  return status.replace(/_/g, " ");
}

export function Chip({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "label-mono inline-block rounded-sm border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        chipStyles[status] ?? chipMuted,
      )}
    >
      {formatStatusLabel(status)}
    </span>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-xl border border-border bg-card", className)}>{children}</div>;
}

export function WorkerPassCard({
  pass,
  shiftActive,
  credits,
}: {
  pass: WorkerPass;
  shiftActive: boolean;
  credits: number;
}) {
  const pathwayLabel =
    pass.verificationMethod === "EMPLOYER"
      ? "Employer Verified"
      : pass.verificationMethod === "GIG_PLATFORM"
        ? "Gig Platform Verified"
        : "Community Verified";

  return (
    <div className="overflow-hidden rounded-2xl border border-primary/20 bg-primary text-primary-foreground shadow-sm">
      <div className="flex items-center justify-between border-b border-white/15 px-6 py-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-accent" />
          <span className="label-mono text-primary-foreground/90">Aaharya Digital Worker Pass</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "label-mono rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
              shiftActive ? "bg-success text-white" : "bg-white/15 text-white/80",
            )}
          >
            {shiftActive ? "ON SHIFT" : "OFF SHIFT"}
          </span>
          <span
            className={cn(
              "label-mono rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
              pass.status === "ACTIVE" ? "bg-accent text-primary" : "bg-destructive text-white",
            )}
          >
            {pass.status}
          </span>
        </div>
      </div>
      <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto]">
        <div className="space-y-4">
          <div>
            <p className="label-mono text-primary-foreground/70">Worker ID · {pass.uniqueWorkerId}</p>
            <h2 className="mt-1 font-serif text-3xl text-white">{pass.workerName}</h2>
            <p className="mt-1 text-sm text-primary-foreground/80">
              {pass.workCategory} · {pathwayLabel}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 border-t border-white/15 pt-4 text-sm">
            <div>
              <p className="label-mono text-primary-foreground/65">Verification source</p>
              <p className="mt-1 font-medium text-white">{pass.verificationSource}</p>
            </div>
            <div>
              <p className="label-mono text-primary-foreground/65">Available credits</p>
              <p className="mt-1 font-mono text-lg font-semibold text-accent">{credits} meals</p>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center rounded-xl bg-white p-3 text-foreground">
          <QRCodeSVG
            value={pass.qrCredential}
            size={126}
            bgColor="#ffffff"
            fgColor="#12233f"
            title={`Worker Pass QR ${pass.qrCredential}`}
          />
          <span className="mt-2 font-mono text-xs font-semibold tracking-wider text-primary">
            {pass.qrCredential}
          </span>
        </div>
      </div>
    </div>
  );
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
    <div className="relative overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-start justify-between gap-6 p-6">
        <div className="min-w-0">
          <p className="label-mono text-muted-foreground">Meal reservation pass</p>
          <p className="mt-2 font-serif text-2xl leading-snug font-semibold text-primary">{holder}</p>
          <div className="mt-2 text-sm text-muted-foreground">{note}</div>
        </div>
        <div className="shrink-0 rounded-lg border border-border bg-white p-2.5">
          <QRCodeSVG
            value={code}
            size={qrSize}
            bgColor="transparent"
            fgColor="#12233f"
            title={`QR code for pass ${code}`}
          />
        </div>
      </div>
      <div className="relative">
        <div className="border-t border-dashed border-border" />
        <span className="absolute top-1/2 -left-[10px] h-5 w-5 -translate-y-1/2 rounded-full border border-border bg-background" />
        <span className="absolute top-1/2 -right-[10px] h-5 w-5 -translate-y-1/2 rounded-full border border-border bg-background" />
      </div>
      <div className="flex items-center justify-between gap-4 px-6 py-4">
        <span className="font-mono text-lg font-semibold tracking-wider text-primary">{code}</span>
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-primary/60 p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-full w-full max-w-[580px] overflow-y-auto rounded-xl border border-border bg-background shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-xl font-semibold text-primary">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg border border-border bg-card p-2 hover:border-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export type NavItem = { to: string; label: string; icon: LucideIcon };

/** Midnight-navy sidebar with route navigation and real sign-out. */
export function DashboardShell({
  roleLabel,
  orgName,
  items,
  children,
}: {
  roleLabel: string;
  orgName: string;
  items: NavItem[];
  children: ReactNode;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { session, signOut } = useWarmShift();

  const handleSignOut = async () => {
    await signOut();
    await navigate({ to: "/" });
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[268px_minmax(0,1fr)]">
      <aside className="flex flex-col bg-primary px-5 py-6 text-primary-foreground lg:sticky lg:top-0 lg:h-screen">
        <WarmShiftLogo onDark />
        <div className="mt-7 rounded-lg border border-white/15 bg-white/5 px-3.5 py-3">
          <p className="label-mono text-accent">{roleLabel}</p>
          <p className="mt-1 font-medium text-white">{session?.fullName ?? orgName}</p>
          <p className="truncate text-xs text-primary-foreground/75">{orgName}</p>
        </div>
        <nav className="mt-6 flex flex-col gap-1" aria-label={`${roleLabel} navigation`}>
          {items.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "border-accent bg-white/10 font-medium text-white"
                    : "border-transparent text-primary-foreground/80 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto space-y-2 border-t border-white/15 pt-5">
          <Link
            to="/"
            className="block rounded-lg px-3 py-2 text-sm text-primary-foreground/80 transition-colors hover:bg-white/5 hover:text-white"
          >
            Aaharya Home
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-primary-foreground/85 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>
      <main className="min-w-0 px-6 py-8 lg:px-10 lg:py-9">
        <div className="mx-auto max-w-[1160px]">{children}</div>
      </main>
    </div>
  );
}

export function SectionTitle({ id, title, aside }: { id?: string; title: string; aside?: ReactNode }) {
  return (
    <div id={id} className="flex scroll-mt-8 items-end justify-between gap-4">
      <h2 className="text-2xl font-semibold text-primary">{title}</h2>
      {aside}
    </div>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card className="p-5">
      <p className="label-mono text-muted-foreground">{label}</p>
      <p className="figure-num mt-2.5 text-4xl text-primary">{value}</p>
      {sub ? <p className="mt-1.5 text-sm text-muted-foreground">{sub}</p> : null}
    </Card>
  );
}

export const thCls =
  "label-mono border-b border-border px-4 py-3 text-left font-medium text-muted-foreground";
export const tdCls = "border-b border-border px-4 py-3 align-middle text-sm";

export function ActivityLog({ id, events }: { id: string; events: LogEvent[] }) {
  const [open, setOpen] = useState(false);
  return (
    <section id={id} className="scroll-mt-8 overflow-hidden rounded-xl border border-border bg-card" aria-label="Activity log">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={`${id}-rows`}
        className="flex w-full cursor-pointer items-center justify-between gap-6 px-6 py-4 text-left"
      >
        <span className="font-serif text-xl font-semibold text-primary">Activity log</span>
        <span className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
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
                <th className={thCls}>Token / Ref</th>
                <th className={thCls}>Detail</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td className={`${tdCls} font-mono text-xs whitespace-nowrap`}>{e.time}</td>
                  <td className={tdCls}><Chip status={e.type} /></td>
                  <td className={`${tdCls} font-mono text-xs whitespace-nowrap`}>{e.token || "—"}</td>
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
