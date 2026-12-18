import type {
  AuditLog,
  Organisation,
  Role,
  ShiftSession,
  SponsorProgramme,
  VerificationPathway,
  WorkShift,
  WorkerPass,
  WorkerProfile,
  WorkerVerification,
  WorkerVerificationStatus,
} from "@/types/warmshift";

export function createWorkerPass(input: {
  workerId: string;
  workerCode: string;
  workerName: string;
  verificationMethod: VerificationPathway;
  verificationSource: string;
  workCategory: string;
  nowIso: string;
}): WorkerPass {
  const cleanCode = input.workerCode.replace(/[^A-Z0-9]/gi, "").slice(-6).toUpperCase();
  const suffix = Math.random().toString(16).slice(2, 6).toUpperCase();
  return {
    id: `PASS-${Date.now().toString(36)}-${suffix}`,
    workerId: input.workerId,
    uniqueWorkerId: input.workerCode,
    workerName: input.workerName,
    verificationMethod: input.verificationMethod,
    verificationSource: input.verificationSource,
    workCategory: input.workCategory,
    qrCredential: `WS-${cleanCode}-${suffix}`,
    issuedAt: input.nowIso,
    status: "ACTIVE",
  };
}

export function canEmployerVerify(
  organisation: Pick<Organisation, "id" | "approvalStatus">,
  verification: Pick<WorkerVerification, "pathway" | "targetOrganisationId" | "status">,
): boolean {
  if (organisation.approvalStatus !== "APPROVED") return false;
  if (verification.pathway !== "EMPLOYER") return false;
  if (verification.targetOrganisationId !== organisation.id) return false;
  return (
    verification.status === "PENDING_EMPLOYER_APPROVAL" ||
    verification.status === "PENDING_ADMIN_REVIEW" ||
    verification.status === "REJECTED"
  );
}

export function canPartnerConfirm(
  partnerId: string,
  partnerApproved: boolean,
  verification: Pick<WorkerVerification, "pathway" | "targetPartnerId" | "status">,
): boolean {
  if (!partnerApproved) return false;
  if (verification.pathway !== "COMMUNITY") return false;
  if (verification.targetPartnerId !== partnerId) return false;
  return verification.status === "PENDING_PARTNER_APPROVAL";
}

export function initialStatusForPathway(pathway: VerificationPathway): WorkerVerificationStatus {
  if (pathway === "EMPLOYER") return "PENDING_EMPLOYER_APPROVAL";
  if (pathway === "COMMUNITY") return "PENDING_PARTNER_APPROVAL";
  return "PENDING_ADMIN_REVIEW";
}

export function isShiftSessionActive(session: ShiftSession | undefined, nowMs = Date.now()): boolean {
  if (!session) return false;
  return session.active && session.expiresAt > nowMs;
}

/** Parses HH:MM (24-hour) into minutes since midnight. */
function toMinutes(hhmm: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

/** Checks if current HH:MM (or Date) falls inside start..end, supporting overnight windows (e.g. 21:00 to 05:00). */
export function isWithinAllowedHours(startHHMM: string, endHHMM: string, now = new Date()): boolean {
  const start = toMinutes(startHHMM);
  const end = toMinutes(endHHMM);
  if (start === null || end === null) return true;
  const current = now.getHours() * 60 + now.getMinutes();
  if (start <= end) {
    return current >= start && current <= end;
  }
  // Overnight window (e.g., 21:00 to 05:00)
  return current >= start || current <= end;
}

export type EligibilityResult =
  | { eligible: true; programme?: SponsorProgramme }
  | { eligible: false; reason: string };

/**
 * Checks whether a verified worker satisfies active shift & sponsor programme eligibility
 * before redeeming a sponsored meal.
 */
export function checkMealEligibility(input: {
  worker: Pick<WorkerProfile, "userId" | "workCategory" | "verificationStatus" | "organisationId" | "credits">;
  accountActive: boolean;
  shiftSession?: ShiftSession | undefined;
  programmes: readonly SponsorProgramme[];
  now?: Date | undefined;
}): EligibilityResult {
  const now = input.now ?? new Date();
  const nowMs = now.getTime();

  if (!input.accountActive) {
    return { eligible: false, reason: "Account is suspended or disabled." };
  }
  if (input.worker.verificationStatus !== "VERIFIED") {
    return { eligible: false, reason: "Complete ShiftProof verification before redeeming meals." };
  }
  if (!isShiftSessionActive(input.shiftSession, nowMs)) {
    return { eligible: false, reason: "Activate an active night-shift session before reserving a meal." };
  }

  // If worker belongs to an employer organisation with active programmes, check programme constraints.
  const orgProgrammes = input.programmes.filter(
    (p) => p.active && p.organisationId === input.worker.organisationId,
  );
  if (orgProgrammes.length === 0) {
    return { eligible: true };
  }

  const todayIso = now.toISOString().slice(0, 10);
  const activeValid = orgProgrammes.filter((p) => !p.expiryDate || p.expiryDate >= todayIso);
  if (activeValid.length === 0) {
    return { eligible: false, reason: "Your organisation's sponsorship programme has expired." };
  }

  const matching = activeValid.find((p) => {
    const categoryOk =
      p.eligibleCategories.length === 0 || p.eligibleCategories.includes(input.worker.workCategory);
    const workerOk =
      p.eligibleWorkerIds.length === 0 || p.eligibleWorkerIds.includes(input.worker.userId);
    const shiftCapOk = (input.shiftSession?.mealsRedeemedThisShift ?? 0) < p.maxMealsPerShift;
    const hoursOk = isWithinAllowedHours(p.allowedHoursStart, p.allowedHoursEnd, now);
    return categoryOk && workerOk && shiftCapOk && hoursOk;
  });

  if (!matching) {
    const overShiftCap = activeValid.some(
      (p) => (input.shiftSession?.mealsRedeemedThisShift ?? 0) >= p.maxMealsPerShift,
    );
    if (overShiftCap) {
      return { eligible: false, reason: "Maximum meals per shift reached for your active programme." };
    }
    const outsideHours = activeValid.some(
      (p) => !isWithinAllowedHours(p.allowedHoursStart, p.allowedHoursEnd, now),
    );
    if (outsideHours) {
      const firstProg = activeValid[0];
      return {
        eligible: false,
        reason: firstProg
          ? `Sponsored redemptions are allowed during ${firstProg.allowedHoursStart}–${firstProg.allowedHoursEnd}.`
          : "Outside allowed sponsored meal redemption hours.",
      };
    }
    return { eligible: false, reason: "Your work category or account is not covered by an active programme." };
  }

  return { eligible: true, programme: matching };
}

export function validateShiftActivationCode(
  shifts: readonly WorkShift[],
  organisationId: string,
  code: string,
): WorkShift | undefined {
  const clean = code.trim().toUpperCase();
  if (!clean) return undefined;
  return shifts.find(
    (s) => s.active && s.organisationId === organisationId && s.activationCode.toUpperCase() === clean,
  );
}

export function makeAuditLog(input: {
  actorId: string;
  actorName: string;
  actorRole: Role | "SYSTEM";
  action: string;
  targetType: string;
  targetId: string;
  detail: string;
  timestamp?: string;
}): AuditLog {
  return {
    id: `AUD-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 6)}`,
    actorId: input.actorId,
    actorName: input.actorName,
    actorRole: input.actorRole,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    detail: input.detail,
    timestamp: input.timestamp ?? new Date().toISOString(),
  };
}
