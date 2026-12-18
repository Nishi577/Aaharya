import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Clock, MapPin, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";

import { RequireRole } from "@/components/require-role";
import { workerNav } from "@/components/role-navs";
import {
  btnAmber,
  btnPrimary,
  btnSecondary,
  Card,
  Chip,
  DashboardShell,
  MealPassTicket,
  Modal,
} from "@/components/warmshift";
import { MEALS_PER_MONTH, rupees, thankYouNotes, type Funding, type Reservation } from "@/data";
import { fundingFor, inventory } from "@/lib/reservations";
import { checkMealEligibility, isShiftSessionActive } from "@/lib/shiftproof";
import { useWarmShift } from "@/store";
import type { MealListing } from "@/types/warmshift";

export const Route = createFileRoute("/worker/meals")({
  head: () => ({ meta: [{ title: "Find Meals — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="WORKER">
      <WorkerMealsPage />
    </RequireRole>
  ),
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
  return <span className={className}>{mm}:{ss}</span>;
}

function fundingLine(funding: Funding, workerPays: number, sponsorName: string) {
  if (funding === "SPONSORED") return `Free · funded by ${sponsorName}`;
  if (funding === "COMMUNITY") return "Free · funded by community pool";
  if (funding === "SUBSIDISED") return `You pay ${rupees(workerPays)}`;
  return `You pay ${rupees(workerPays)}`;
}

const modalTitle: Record<Reservation["status"], string> = {
  RESERVED: "Show this QR at the kitchen counter",
  REDEEMED: "Meal redeemed",
  EXPIRED: "Reservation expired",
  CANCELLED: "Reservation cancelled",
};

function PassModal({ reservationId, onClose }: { reservationId: string; onClose: () => void }) {
  const { reservations, workerProfiles, cancelReservation } = useWarmShift();
  const [thanks, setThanks] = useState<"none" | "notes" | "sent">("none");
  const [note, setNote] = useState("");

  const r = reservations.find((x) => x.id === reservationId);
  if (!r) return null;
  const credits = workerProfiles.find((w) => w.userId === r.workerId)?.credits ?? 0;
  const pays = r.funding === "SUBSIDISED" ? fundingFor({ status: "VERIFIED", credits: 0 }, 0).workerPays : 0;

  return (
    <Modal title={modalTitle[r.status]} onClose={onClose}>
      <MealPassTicket
        code={r.token}
        status={r.status}
        holder={r.kitchen}
        note={<p>Present this token at the counter before the 90-second hold expires.</p>}
        qrSize={148}
      />
      <p className="mt-4 flex items-center gap-3 text-sm">
        <Chip status={r.funding} />
        <span className="text-muted-foreground">{fundingLine(r.funding, pays, r.sponsor)}</span>
      </p>

      {r.status === "RESERVED" ? (
        <div className="mt-6 flex items-center justify-between gap-4">
          <div>
            <p className="label-mono text-muted-foreground">Slot held for</p>
            <Countdown expiresAt={r.expiresAt} className="font-mono text-3xl font-semibold text-primary" />
          </div>
          <button
            type="button"
            className={btnSecondary}
            onClick={() => cancelReservation(r.id)}
          >
            Cancel reservation
          </button>
        </div>
      ) : null}

      {r.status === "EXPIRED" || r.status === "CANCELLED" ? (
        <div className="mt-5 space-y-2 rounded-lg border border-border bg-background p-4 text-sm">
          <p className="font-medium text-destructive">
            {r.status === "EXPIRED" ? "The 90-second hold expired." : "Reservation was cancelled."}
          </p>
          <p className="text-success">
            {r.funding === "SUBSIDISED" ? "Slot released without charge." : "Meal credit restored to your account."}
          </p>
        </div>
      ) : null}

      {r.status === "REDEEMED" ? (
        <div className="mt-5 rounded-lg border border-success/40 bg-success/10 p-4">
          <p className="flex items-center gap-2 font-semibold text-success">
            <Check className="h-5 w-5" /> Meal redeemed at {r.kitchen}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {credits} of {MEALS_PER_MONTH} monthly credits remaining.
          </p>
        </div>
      ) : null}

      {r.status === "REDEEMED" && thanks === "none" ? (
        <button type="button" className={`${btnSecondary} mt-4`} onClick={() => setThanks("notes")}>
          Send thank-you note to {r.sponsor}
        </button>
      ) : null}

      {r.status === "REDEEMED" && thanks === "notes" ? (
        <div className="mt-4 space-y-2">
          {thankYouNotes.map((n) => (
            <button
              key={n}
              type="button"
              className={`${btnSecondary} w-full justify-start text-left`}
              onClick={() => {
                setNote(n);
                setThanks("sent");
              }}
            >
              {n}
            </button>
          ))}
        </div>
      ) : null}

      {thanks === "sent" ? (
        <p role="status" className="mt-4 text-sm font-medium text-success">
          Sent to {r.sponsor}: &ldquo;{note}&rdquo;
        </p>
      ) : null}
    </Modal>
  );
}

function WorkerMealsPage() {
  const {
    session,
    workerProfiles,
    shiftSessions,
    programmes,
    mealListings,
    kitchenPartners,
    foodBatches,
    reservations,
    pool,
    reserveMeal,
  } = useWarmShift();

  const [openId, setOpenId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!session) return null;
  const profile = workerProfiles.find((p) => p.userId === session.id) ?? {
    userId: session.id,
    workerCode: "AH-WRK-NEW",
    fullName: session.fullName,
    workCategory: "Night-Shift Worker",
    preferredMethod: "EMPLOYER" as const,
    post: "Night-Shift Worker",
    employeeId: "",
    organisationId: "",
    organisationName: "",
    communityPartnerId: "",
    communityPartnerName: "",
    linkedPlatforms: [],
    verificationStatus: session.workerVerificationStatus ?? ("NOT_SUBMITTED" as const),
    credits: 0,
    monthlyAllocation: MEALS_PER_MONTH,
    updatedAt: new Date().toISOString(),
  };

  const activeShift = shiftSessions.find((s) => s.workerId === session.id && isShiftSessionActive(s));
  const eligibility = checkMealEligibility({
    worker: profile,
    accountActive: session.accountStatus === "ACTIVE",
    shiftSession: activeShift,
    programmes,
  });

  const activeListings = mealListings.filter((l) => {
    if (!l.active) return false;
    const k = kitchenPartners.find((kp) => kp.id === l.kitchenId);
    return !k || k.approvalStatus === "APPROVED";
  });

  const mine = reservations.filter((r) => r.workerId === session.id);
  const activeRes = mine.find((r) => r.status === "RESERVED");
  const { funding, workerPays } = fundingFor(
    { status: profile.verificationStatus === "VERIFIED" ? "VERIFIED" : "PENDING", credits: profile.credits },
    pool,
  );
  const sponsorName = profile.organisationName || profile.communityPartnerName || "Aaharya Pool";

  const handleReserve = (listing: MealListing) => {
    const out = reserveMeal(listing);
    if (!out.ok) {
      setErrors({ [listing.id]: out.message || "Unable to reserve meal." });
      return;
    }
    setErrors({});
    setOpenId(out.reservation.id);
  };

  return (
    <DashboardShell roleLabel="Verified Worker" orgName={sponsorName} items={workerNav}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-mono text-accent">Night Meal Marketplace</p>
          <h1 className="mt-1 text-3xl font-semibold text-primary">Approved partner kitchens open tonight</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Available credits: <strong className="font-mono text-primary">{profile.credits}</strong> · Shift status:{" "}
            <strong>{activeShift ? "ON SHIFT" : "OFF SHIFT"}</strong>
          </p>
        </div>
        {!activeShift ? (
          <Link to="/worker/dashboard" className={btnAmber}>Activate Shift Session</Link>
        ) : null}
      </div>

      {!eligibility.eligible ? (
        <div role="alert" className="mt-6 flex items-start gap-3 rounded-xl border border-accent/50 bg-accent/10 p-4 text-sm">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
          <div>
            <p className="font-semibold text-primary">Shift Eligibility Required</p>
            <p className="mt-1 text-muted-foreground">{eligibility.reason}</p>
          </div>
        </div>
      ) : null}

      {activeRes ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-accent bg-card p-5">
          <div>
            <p className="label-mono text-accent">Active 90-second Reservation</p>
            <p className="mt-1 font-semibold text-primary">
              {activeRes.kitchen} · <span className="font-mono">{activeRes.token}</span>
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Countdown expiresAt={activeRes.expiresAt} className="font-mono text-2xl font-semibold text-primary" />
            <button type="button" className={btnPrimary} onClick={() => setOpenId(activeRes.id)}>
              Show QR Pass
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2">
        {activeListings.map((listing) => {
          const inv = inventory(reservations, listing.kitchenName, listing.totalSlots);
          const batch = foodBatches.find((b) => b.id === listing.batchId);
          return (
            <Card key={listing.id} className="flex flex-col p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="label-mono text-muted-foreground">{listing.kitchenName}</p>
                  <h2 className="mt-1 text-2xl font-semibold text-primary">{listing.title}</h2>
                </div>
                <span className="font-mono text-xs text-muted-foreground">{listing.distance}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {listing.area}</span>
                <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> {listing.pickupWindow}</span>
              </div>
              <p className="mt-4 border-t border-border pt-4 text-sm text-foreground">{listing.description}</p>
              {batch ? (
                <p className="mt-1.5 font-mono text-xs text-muted-foreground">
                  FoodPass {batch.id} · Allergens: {batch.allergens} · Use by {new Date(batch.safeConsumeBy).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </p>
              ) : null}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <Chip status={funding} />
                <span className="text-muted-foreground">{fundingLine(funding, workerPays, sponsorName)}</span>
              </div>
              <p className="mt-2 font-mono text-xs text-muted-foreground">
                {inv.available} of {listing.totalSlots} slots available tonight
              </p>
              <div className="mt-auto pt-5">
                <button
                  type="button"
                  disabled={!eligibility.eligible || inv.available <= 0}
                  onClick={() => handleReserve(listing)}
                  className={`${btnPrimary} w-full`}
                >
                  {inv.available <= 0 ? "Sold out tonight" : "Reserve meal & generate QR"}
                </button>
                {errors[listing.id] ? (
                  <p role="alert" className="mt-2 text-xs font-medium text-destructive">{errors[listing.id]}</p>
                ) : null}
              </div>
            </Card>
          );
        })}
      </div>

      {openId ? <PassModal reservationId={openId} onClose={() => setOpenId(null)} /> : null}
    </DashboardShell>
  );
}
