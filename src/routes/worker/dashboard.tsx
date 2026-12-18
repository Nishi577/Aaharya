import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Power,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  UtensilsCrossed,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { RequireRole } from "@/components/require-role";
import { workerNav } from "@/components/role-navs";
import {
  btnAmber,
  btnPrimary,
  btnSecondary,
  Card,
  Chip,
  DashboardShell,
  Stat,
  WorkerPassCard,
} from "@/components/warmshift";
import { MEALS_PER_MONTH } from "@/data";
import { isShiftSessionActive } from "@/lib/shiftproof";
import { useWarmShift } from "@/store";
import type { WorkerProfile } from "@/types/warmshift";

export const Route = createFileRoute("/worker/dashboard")({
  head: () => ({ meta: [{ title: "Worker Dashboard — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="WORKER">
      <WorkerDashboard />
    </RequireRole>
  ),
});

function WorkerDashboard() {
  const {
    session,
    users,
    workerProfiles,
    workerPasses,
    workerVerifications,
    workerInvitations,
    shiftSessions,
    workShifts,
    reservations,
    programmes,
    activateShift,
    endShift,
    acceptInvitation,
  } = useWarmShift();

  const [activationCode, setActivationCode] = useState("");
  const [activityNote, setActivityNote] = useState("");
  const [shiftError, setShiftError] = useState("");
  const [shiftMsg, setShiftMsg] = useState("");
  const [inviteMsg, setInviteMsg] = useState("");

  if (!session) return null;

  const userRecord = users.find((u) => u.id === session.id);
  const profile: WorkerProfile = workerProfiles.find((p) => p.userId === session.id) ?? {
    userId: session.id,
    workerCode: "AH-WRK-NEW",
    fullName: session.fullName,
    workCategory: "Night-Shift Worker",
    preferredMethod: "EMPLOYER",
    post: "Night-Shift Worker",
    employeeId: "",
    organisationId: "",
    organisationName: "",
    communityPartnerId: "",
    communityPartnerName: "",
    linkedPlatforms: [],
    verificationStatus: session.workerVerificationStatus ?? "NOT_SUBMITTED",
    credits: 0,
    monthlyAllocation: MEALS_PER_MONTH,
    updatedAt: new Date().toISOString(),
  };

  const pass = workerPasses.find((p) => p.workerId === session.id);
  const latestVer = workerVerifications.find((v) => v.workerId === session.id);
  const pendingInvites = workerInvitations.filter(
    (inv) =>
      inv.status === "PENDING" &&
      ((inv.workerEmail && inv.workerEmail === session.email.toLowerCase()) ||
        (inv.workerMobile && userRecord?.mobile && inv.workerMobile === userRecord.mobile)),
  );
  const activeShift = shiftSessions.find((s) => s.workerId === session.id && isShiftSessionActive(s));
  const myReservations = reservations.filter((r) => r.workerId === session.id);
  const activeReservation = myReservations.find((r) => r.status === "RESERVED");
  const orgShifts = workShifts.filter((s) => s.active && s.organisationId === profile.organisationId);
  const eligibleProgrammes = programmes.filter(
    (p) => p.active && p.organisationId === profile.organisationId,
  );

  const handleStartShift = (e: FormEvent) => {
    e.preventDefault();
    setShiftError("");
    setShiftMsg("");
    const res = activateShift({ activationCode, activityNote });
    if (!res.ok) {
      setShiftError(res.error);
      return;
    }
    setShiftMsg("Active night-shift session started. Meal reservations are now unlocked for 10 hours.");
    setActivationCode("");
    setActivityNote("");
  };

  const handleAcceptInvite = async (invitationId: string, orgName: string) => {
    const res = await acceptInvitation(invitationId);
    if (res.ok) {
      setInviteMsg(`Linked to ${orgName}. Your Worker Pass and meal credits are now active.`);
    }
  };

  const isVerified = profile.verificationStatus === "VERIFIED";
  const sourceLabel = profile.organisationName || profile.communityPartnerName || "Independent / Night Shift";

  return (
    <DashboardShell roleLabel={isVerified ? "Verified Worker" : "Worker Account"} orgName={sourceLabel} items={workerNav}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-mono text-accent">
            {isVerified ? `ShiftProof Verified · ${profile.workerCode}` : `Worker ID · ${profile.workerCode}`}
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-primary">Welcome, {profile.fullName}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {profile.designation || profile.workCategory} · {sourceLabel}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/verification" className={btnSecondary}>
            <ShieldCheck className="h-4 w-4" /> {isVerified ? "ShiftProof Details" : "Link Workplace / Verify"}
          </Link>
          <Link to="/worker/pass" className={btnSecondary}>
            <QrCode className="h-4 w-4" /> Worker Pass
          </Link>
          <Link to="/worker/meals" className={btnAmber}>
            <UtensilsCrossed className="h-4 w-4" /> Find Meals
          </Link>
        </div>
      </div>

      {/* Pending Organisation Invitations */}
      {pendingInvites.length > 0 ? (
        <div className="mt-6 space-y-3">
          {pendingInvites.map((inv) => (
            <Card key={inv.id} className="flex flex-wrap items-center justify-between gap-4 border-accent bg-accent/10 p-5">
              <div>
                <p className="label-mono text-accent">Organisation Workforce Invitation</p>
                <p className="mt-1 font-semibold text-primary">
                  {inv.organisationName} invited you as {inv.designation} ({inv.shiftTiming})
                </p>
                <p className="text-xs text-muted-foreground">
                  Employee ID: {inv.employeeId || "Provided on acceptance"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleAcceptInvite(inv.id, inv.organisationName)}
                className={btnPrimary}
              >
                <Building2 className="h-4 w-4" /> Accept &amp; Link Account
              </button>
            </Card>
          ))}
        </div>
      ) : null}

      {inviteMsg ? (
        <p role="status" className="mt-4 rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-medium text-success">
          {inviteMsg}
        </p>
      ) : null}

      {/* Verification / Association Status Banner when not yet verified */}
      {!isVerified ? (
        <Card className="mt-6 border-accent/60 bg-accent/10 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-primary">ShiftProof Verification Status:</p>
                  <Chip status={profile.verificationStatus} />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {profile.verificationStatus === "NOT_SUBMITTED"
                    ? "Submit an employer/society join request, gig platform evidence, or community partner verification to unlock sponsored meal credits."
                    : latestVer?.unlinkedOrganisation
                      ? `Your request for "${latestVer.targetOrganisationName}" is saved as an unlinked request until that organisation registers on Aaharya.`
                      : latestVer?.targetOrganisationName
                        ? `Your join request to ${latestVer.targetOrganisationName} is awaiting review by their organisation administrator.`
                        : "Your verification application is currently under review."}
                </p>
              </div>
            </div>
            <Link to="/verification" className={btnPrimary}>
              {profile.verificationStatus === "NOT_SUBMITTED" ? "Link Society / Verify Now" : "View Application"}
            </Link>
          </div>
        </Card>
      ) : null}

      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Sponsored Credits" value={String(profile.credits)} sub={`of ${MEALS_PER_MONTH} monthly allocation`} />
        <Stat
          label="Active Shift Status"
          value={activeShift ? "ON SHIFT" : "OFF SHIFT"}
          sub={activeShift ? `${activeShift.mealsRedeemedThisShift} meals redeemed this shift` : "Activate shift before reserving"}
        />
        <Stat
          label="Total Meals Redeemed"
          value={String(myReservations.filter((r) => r.status === "REDEEMED").length)}
          sub="Recorded on your pass"
        />
      </div>

      {/* Shift Activation Card */}
      <Card className="mt-7 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="label-mono text-accent">ShiftProof · Active Shift Eligibility</p>
            <h2 className="mt-1 text-xl font-semibold text-primary">
              {activeShift ? "Your night shift is currently active" : "Activate your current shift session"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Work verification and active shift eligibility are separate checks. Activate your shift to reserve meals.
            </p>
          </div>
          {activeShift ? <Chip status="ACTIVE" /> : <Chip status="INACTIVE" />}
        </div>

        {!isVerified ? (
          <p className="mt-4 rounded-lg border border-border bg-background p-4 text-sm text-muted-foreground">
            Complete ShiftProof verification first to activate a night-shift session and redeem sponsored meals.
          </p>
        ) : activeShift ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-success/40 bg-success/10 p-4">
            <div className="flex items-center gap-3 text-sm">
              <CheckCircle2 className="h-5 w-5 text-success" />
              <div>
                <p className="font-semibold text-success">
                  Shift active until {new Date(activeShift.expiresAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </p>
                <p className="text-muted-foreground">
                  Pathway: {activeShift.pathway}
                  {activeShift.activationCodeUsed ? ` · Code: ${activeShift.activationCodeUsed}` : ""}
                  {activeShift.activityNote ? ` · ${activeShift.activityNote}` : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/worker/meals" className={btnPrimary}>
                Browse Meals <ArrowRight className="h-4 w-4" />
              </Link>
              <button type="button" onClick={endShift} className={btnSecondary}>
                <Power className="h-4 w-4" /> End shift
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleStartShift} className="mt-5 grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-12">
            {profile.preferredMethod === "EMPLOYER" && orgShifts.length > 0 ? (
              <div className="sm:col-span-8">
                <label className="block text-sm font-medium">
                  Employer Shift Activation Code
                  <input
                    value={activationCode}
                    onChange={(e) => setActivationCode(e.target.value)}
                    placeholder={`Enter shift code from ${profile.organisationName}`}
                    className="mt-1.5 w-full rounded-lg border border-border bg-card px-3.5 py-2.5 font-mono text-sm uppercase focus-visible:border-primary"
                    required
                  />
                </label>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Active schedule: {orgShifts[0]?.title} ({orgShifts[0]?.shiftWindow})
                </p>
              </div>
            ) : (
              <div className="sm:col-span-8">
                <label className="block text-sm font-medium">
                  {profile.preferredMethod === "GIG_PLATFORM"
                    ? "Recent Delivery / Active Shift Note"
                    : "Shift / Night Work Check-in Note"}
                  <input
                    value={activityNote}
                    onChange={(e) => setActivityNote(e.target.value)}
                    placeholder="e.g., Logged into Swiggy night zone Andheri West (10 PM – 3 AM)"
                    className="mt-1.5 w-full rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm focus-visible:border-primary"
                    required={profile.preferredMethod === "GIG_PLATFORM"}
                  />
                </label>
              </div>
            )}
            <div className="flex items-start pt-6 sm:col-span-4">
              <button type="submit" className={`${btnAmber} w-full`}>
                <Clock className="h-4 w-4" /> Start Shift Session
              </button>
            </div>
            {shiftError ? (
              <p role="alert" className="text-sm font-medium text-destructive sm:col-span-12">{shiftError}</p>
            ) : null}
          </form>
        )}

        {shiftMsg ? <p role="status" className="mt-3 text-sm font-medium text-success">{shiftMsg}</p> : null}
      </Card>

      {activeReservation ? (
        <Card className="mt-6 flex flex-wrap items-center justify-between gap-4 border-accent bg-accent/10 p-5">
          <div>
            <p className="label-mono text-accent">Active Meal Reservation</p>
            <p className="mt-1 font-semibold text-primary">
              {activeReservation.kitchen} · <span className="font-mono">{activeReservation.token}</span>
            </p>
          </div>
          <Link to="/worker/meals" className={btnPrimary}>Show QR Ticket</Link>
        </Card>
      ) : null}

      {eligibleProgrammes.length > 0 ? (
        <Card className="mt-6 p-6">
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck className="h-5 w-5 text-success" />
            <h2 className="text-lg font-semibold">Sponsor Programme Eligibility</h2>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {eligibleProgrammes.map((prog) => (
              <div key={prog.id} className="rounded-lg border border-border bg-background p-4 text-sm">
                <p className="font-semibold text-primary">{prog.name}</p>
                <p className="mt-1 text-muted-foreground">
                  Allowed hours: {prog.allowedHoursStart}–{prog.allowedHoursEnd} · Max {prog.maxMealsPerShift} meal/shift
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Categories: {prog.eligibleCategories.join(", ") || "All"} · Expires {prog.expiryDate}
                </p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {pass ? (
        <div className="mt-7">
          <WorkerPassCard pass={pass} shiftActive={Boolean(activeShift)} credits={profile.credits} />
        </div>
      ) : null}
    </DashboardShell>
  );
}
