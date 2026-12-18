import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import * as auth from "@/authService";
import type {
  AuthResult,
  CommunityPartnerSignupInput,
  KitchenSignupInput,
  RegisterOutcome,
  SponsorSignupInput,
  WorkerSignupInput,
} from "@/authService";
import {
  COMMUNITY_POOL_START,
  MEALS_PER_MONTH,
  MEAL_PRICE,
  RESIDENTS_CONTRIBUTED,
  seedEmptyDomain,
  seedLedger,
  seedLog,
  seedReservations,
  type Kitchen,
  type LedgerRow,
  type LogEvent,
  type LogType,
  type Reservation,
} from "@/data";
import { isDisabled, type Session } from "@/lib/access";
import {
  acknowledgeHandoffReceipt,
  confirmPickupForReservation,
  releaseBatchToMealLoop,
  reserveSurplusForPartner,
} from "@/lib/mealloop";
import * as rules from "@/lib/reservations";
import type { ReserveResult, ScanResult, Stamp, State } from "@/lib/reservations";
import {
  canEmployerVerify,
  canPartnerConfirm,
  checkMealEligibility,
  createWorkerPass,
  initialStatusForPathway,
  isShiftSessionActive,
  makeAuditLog,
  validateShiftActivationCode,
} from "@/lib/shiftproof";
import type {
  AccountStatus,
  ApprovalStatus,
  AuditLog,
  CommunityPartner,
  CreditTransaction,
  DonationReservation,
  FoodBatch,
  FoodHandoff,
  GigPlatformName,
  KitchenPartner,
  MealListing,
  NotificationItem,
  Organisation,
  OrganisationMember,
  PublicUser,
  QRRedemption,
  RestaurantSettlement,
  ShiftSession,
  SponsorProgramme,
  VerificationEvidence,
  VerificationPathway,
  WorkShift,
  WorkerInvitation,
  WorkerPass,
  WorkerProfile,
  WorkerVerification,
  WorkerVerificationStatus,
} from "@/types/warmshift";

const DOMAIN_STORAGE_KEY = "aaharya.domain.v1";

type DomainState = {
  reservations: Reservation[];
  ledger: LedgerRow[];
  log: LogEvent[];
  pool: number;
  contributed: number;
  workerProfiles: WorkerProfile[];
  workerVerifications: WorkerVerification[];
  verificationEvidence: VerificationEvidence[];
  organisations: Organisation[];
  organisationMembers: OrganisationMember[];
  workerInvitations: WorkerInvitation[];
  workShifts: WorkShift[];
  shiftSessions: ShiftSession[];
  workerPasses: WorkerPass[];
  programmes: SponsorProgramme[];
  creditTransactions: CreditTransaction[];
  kitchenPartners: KitchenPartner[];
  communityPartners: CommunityPartner[];
  mealListings: MealListing[];
  foodBatches: FoodBatch[];
  qrRedemptions: QRRedemption[];
  settlements: RestaurantSettlement[];
  donationReservations: DonationReservation[];
  foodHandoffs: FoodHandoff[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
};

const createInitialDomain = (): DomainState => ({
  reservations: seedReservations,
  ledger: seedLedger,
  log: seedLog,
  pool: COMMUNITY_POOL_START,
  contributed: RESIDENTS_CONTRIBUTED,
  workerProfiles: seedEmptyDomain.workerProfiles,
  workerVerifications: seedEmptyDomain.workerVerifications,
  verificationEvidence: seedEmptyDomain.verificationEvidence,
  organisations: seedEmptyDomain.organisations,
  organisationMembers: seedEmptyDomain.organisationMembers,
  workerInvitations: seedEmptyDomain.workerInvitations,
  workShifts: seedEmptyDomain.workShifts,
  shiftSessions: seedEmptyDomain.shiftSessions,
  workerPasses: seedEmptyDomain.workerPasses,
  programmes: seedEmptyDomain.programmes,
  creditTransactions: seedEmptyDomain.creditTransactions,
  kitchenPartners: seedEmptyDomain.kitchenPartners,
  communityPartners: seedEmptyDomain.communityPartners,
  mealListings: seedEmptyDomain.mealListings,
  foodBatches: seedEmptyDomain.foodBatches,
  qrRedemptions: [],
  settlements: seedEmptyDomain.settlements,
  donationReservations: seedEmptyDomain.donationReservations,
  foodHandoffs: seedEmptyDomain.foodHandoffs,
  notifications: seedEmptyDomain.notifications,
  auditLogs: seedEmptyDomain.auditLogs,
});

function readDomain(): DomainState {
  if (typeof window === "undefined") return createInitialDomain();
  try {
    const raw = window.localStorage.getItem(DOMAIN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DomainState>;
      return { ...createInitialDomain(), ...parsed };
    }
  } catch {
    // fallback to clean initial state
  }
  return createInitialDomain();
}

function writeDomain(domain: DomainState) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(DOMAIN_STORAGE_KEY, JSON.stringify(domain));
  }
}

const stamp = (): Stamp => {
  const d = new Date();
  const t = (seconds: boolean) =>
    d
      .toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        ...(seconds ? { second: "2-digit" as const } : {}),
        hour12: true,
      })
      .toUpperCase();
  return {
    now: d.getTime(),
    time: t(true),
    clock: t(false),
    date: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
  };
}

const part = () =>
  Math.floor(Math.random() * 0x10000)
    .toString(16)
    .toUpperCase()
    .padStart(4, "0");

function newToken(taken: readonly string[]) {
  let token = `WS-${part()}-${part()}`;
  while (taken.includes(token)) token = `WS-${part()}-${part()}`;
  return token;
}

const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 5)}`;

export type SubmitVerificationInput = {
  pathway: VerificationPathway;
  workCategory: string;
  designation?: string | undefined;
  requestedShift?: string | undefined;
  targetOrganisationId?: string | undefined;
  targetOrganisationName?: string | undefined;
  employeeId?: string | undefined;
  staffingAgencyName?: string | undefined;
  post?: string | undefined;
  targetPartnerId?: string | undefined;
  platform?: GigPlatformName | undefined;
  platformWorkerId?: string | undefined;
  registeredMobile?: string | undefined;
  summaryNote: string;
  evidence?: { label: string; fileName: string; mimeType: string; dataUrl: string; note: string } | undefined;
};

type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

type WarmShiftStore = DomainState & {
  session: Session | null;
  authReady: boolean;
  kicked: boolean;
  users: PublicUser[];
  // Auth
  signIn: (email: string, password: string, remember: boolean) => Promise<AuthResult<{ session: Session }>>;
  signUpWorker: (input: WorkerSignupInput) => Promise<AuthResult<RegisterOutcome>>;
  signUpSponsor: (input: SponsorSignupInput) => Promise<AuthResult<RegisterOutcome>>;
  signUpKitchen: (input: KitchenSignupInput) => Promise<AuthResult<RegisterOutcome>>;
  signUpCommunityPartner: (input: CommunityPartnerSignupInput) => Promise<AuthResult<RegisterOutcome>>;
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<Session | null>;
  // ShiftProof & Verification
  submitVerification: (input: SubmitVerificationInput) => Promise<ActionResult>;
  addGigPlatform: (input: {
    platform: GigPlatformName;
    platformWorkerId: string;
    registeredMobile: string;
    evidence?: { label: string; fileName: string; mimeType: string; dataUrl: string; note: string } | undefined;
  }) => Promise<ActionResult>;
  appealVerification: (
    verificationId: string,
    summaryNote: string,
    evidence?: { label: string; fileName: string; mimeType: string; dataUrl: string; note: string } | undefined,
  ) => Promise<ActionResult>;
  sponsorReviewWorker: (verificationId: string, approve: boolean, note?: string) => Promise<ActionResult>;
  sponsorClaimUnlinkedRequest: (verificationId: string, approve: boolean) => Promise<ActionResult>;
  sponsorAddMember: (input: {
    workerName: string;
    workerEmail: string;
    workerMobile: string;
    employeeId: string;
    workCategory: string;
    designation: string;
    shiftTiming: string;
    post: string;
  }) => Promise<ActionResult>;
  acceptInvitation: (invitationId: string) => Promise<ActionResult>;
  partnerConfirmWorker: (verificationId: string, confirm: boolean, note?: string) => Promise<ActionResult>;
  adminReviewVerification: (
    verificationId: string,
    decision: "APPROVE" | "REJECT" | "REQUEST_EVIDENCE" | "SUSPEND" | "REACTIVATE",
    note?: string,
  ) => Promise<ActionResult>;
  // Shift Eligibility
  createWorkShift: (input: {
    title: string;
    workCategory: string;
    shiftWindow: string;
    activationCode: string;
    date: string;
  }) => ActionResult;
  activateShift: (input: {
    activationCode?: string;
    activityNote?: string;
    evidenceName?: string;
  }) => ActionResult;
  endShift: () => void;
  // Worker Meal Actions
  reserveMeal: (listing: MealListing) => ReserveResult & { message?: string };
  cancelReservation: (reservationId: string) => void;
  // Sponsor Actions
  addProgramme: (input: Omit<SponsorProgramme, "id" | "organisationId" | "organisationName" | "createdAt">) => ActionResult;
  toggleProgramme: (programmeId: string) => void;
  addToPool: (amount: number) => void;
  chipIn: (amount: number) => void;
  // Kitchen Actions
  createMealListing: (input: {
    title: string;
    description: string;
    price: number;
    subsidisedPrice: number;
    pickupWindow: string;
    totalSlots: number;
    preparedAt: string;
    safeConsumeBy: string;
    dietaryInfo: string;
    allergens: string;
    handlingRequirements: string;
    foodSafetyConfirmed: boolean;
  }) => ActionResult;
  scanToken: (rawToken: string, kitchenName?: string) => ScanResult;
  settleKitchen: (kitchenName?: string) => void;
  releaseBatchToMealLoop: (batchId: string, foodSafetyConfirmed: boolean) => ActionResult;
  createSurplusBatch: (input: {
    foodDescription: string;
    quantity: number;
    preparedAt: string;
    safeConsumeBy: string;
    dietaryInfo: string;
    allergens: string;
    handlingRequirements: string;
    foodSafetyConfirmed: boolean;
  }) => ActionResult;
  // Community Partner MealLoop Actions
  reserveSurplus: (batchId: string, quantity: number) => ActionResult;
  confirmSurplusPickup: (donationReservationId: string) => ActionResult;
  acknowledgeSurplusReceipt: (
    donationReservationId: string,
    actualQuantityReceived: number,
    conditionNotes: string,
  ) => ActionResult;
  // Admin & Partner Approvals
  adminReviewOrganisation: (orgId: string, status: ApprovalStatus, reason?: string) => Promise<ActionResult>;
  adminReviewKitchen: (kitchenId: string, status: ApprovalStatus, reason?: string) => Promise<ActionResult>;
  adminReviewCommunityPartner: (partnerId: string, status: ApprovalStatus, reason?: string) => Promise<ActionResult>;
  adminSetAccountStatus: (userId: string, status: AccountStatus) => Promise<ActionResult>;
  adminProvisionAccount: (input: {
    fullName: string;
    email: string;
    mobile: string;
    password: string;
    confirmPassword: string;
  }) => Promise<AuthResult<{ user: PublicUser }>>;
  resubmitPartnerApplication: (note: string) => Promise<ActionResult>;
  markNotificationRead: (id: string) => void;
};

const WarmShiftContext = createContext<WarmShiftStore | null>(null);

function toRuleState(domain: DomainState): State {
  const workers = domain.workerProfiles.map((wp) => ({
    id: wp.userId,
    name: wp.fullName,
    org: wp.organisationName || wp.communityPartnerName || "Independent",
    post: wp.post || wp.workCategory,
    status: (wp.verificationStatus === "VERIFIED"
      ? "VERIFIED"
      : wp.verificationStatus === "SUSPENDED"
        ? "SUSPENDED"
        : wp.verificationStatus === "EXPIRED" || wp.verificationStatus === "REJECTED"
          ? "INACTIVE"
          : "PENDING") as "PENDING" | "VERIFIED" | "SUSPENDED" | "INACTIVE",
    credits: wp.credits,
  }));
  return {
    workers,
    reservations: domain.reservations,
    ledger: domain.ledger,
    log: domain.log,
    pool: domain.pool,
  };
}

export function WarmShiftProvider({ children }: { children: ReactNode }) {
  const [domain, setDomain] = useState<DomainState>(createInitialDomain);
  const domainRef = useRef(domain);
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [kicked, setKicked] = useState(false);
  const [users, setUsers] = useState<PublicUser[]>([]);

  const commit = (updater: DomainState | ((prev: DomainState) => DomainState)) => {
    const next = typeof updater === "function" ? updater(domainRef.current) : updater;
    domainRef.current = next;
    writeDomain(next);
    setDomain(next);
  };

  const appendLog = (prev: DomainState, type: LogType, token: string, detail: string): LogEvent[] =>
    rules.addLog(prev.log, type, token, stamp().time, detail);

  const refreshAuth = async (): Promise<Session | null> => {
    const [list, current] = await Promise.all([auth.listUsers(), auth.getSession()]);
    setUsers(list);
    if (current && isDisabled(current.accountStatus)) {
      await auth.logout();
      setSession(null);
      setKicked(true);
      return null;
    }
    if (current?.role === "WORKER") {
      let profile = domainRef.current.workerProfiles.find((p) => p.userId === current.id);
      if (!profile) {
        const now = new Date().toISOString();
        const fallbackProfile: WorkerProfile = {
          userId: current.id,
          workerCode: `AH-WRK-${Math.floor(1000 + Math.random() * 9000)}`,
          fullName: current.fullName,
          workCategory: "Night-Shift Worker",
          preferredMethod: "EMPLOYER",
          post: "Night-Shift Worker",
          employeeId: "",
          organisationId: "",
          organisationName: "",
          communityPartnerId: "",
          communityPartnerName: "",
          linkedPlatforms: [],
          verificationStatus: current.workerVerificationStatus ?? "NOT_SUBMITTED",
          credits: 0,
          monthlyAllocation: MEALS_PER_MONTH,
          updatedAt: now,
        };
        commit((prev) => ({
          ...prev,
          workerProfiles: [...prev.workerProfiles, fallbackProfile],
        }));
        profile = fallbackProfile;
      }
      if (profile.verificationStatus !== current.workerVerificationStatus) {
        auth.setWorkerVerificationStatusCache(current.id, profile.verificationStatus);
        const refreshed = await auth.getSession();
        setSession(refreshed);
        return refreshed;
      }
    }
    setSession(current);
    return current;
  };

  useEffect(() => {
    const hydrated = readDomain();
    domainRef.current = hydrated;
    setDomain(hydrated);
    void refreshAuth().finally(() => setAuthReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Expire active 90s meal reservation holds automatically.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = domainRef.current;
      const rState = toRuleState(current);
      const nextRState = rules.expireDue(rState, stamp());
      if (nextRState !== rState) {
        commit((prev) => ({
          ...prev,
          reservations: nextRState.reservations,
          log: nextRState.log,
          pool: nextRState.pool,
          workerProfiles: prev.workerProfiles.map((wp) => {
            const updatedW = nextRState.workers.find((w) => w.id === wp.userId);
            return updatedW ? { ...wp, credits: updatedW.credits } : wp;
          }),
        }));
      }
    }, 500);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn: WarmShiftStore["signIn"] = async (email, password, remember) => {
    const res = await auth.login(email, password, remember);
    if (res.ok) {
      await refreshAuth();
      setKicked(false);
      commit((prev) => ({
        ...prev,
        log: appendLog(prev, "LOGIN", "", `${res.session.fullName} · ${res.session.role}`),
      }));
    }
    return res;
  };

  const signUpWorker: WarmShiftStore["signUpWorker"] = async (input) => {
    const res = await auth.registerWorker(input);
    if (!res.ok) return res;
    const now = new Date().toISOString();
    const profile: WorkerProfile = {
      userId: res.user.id,
      workerCode: `AH-WRK-${Math.floor(1000 + Math.random() * 9000)}`,
      fullName: res.user.fullName,
      workCategory: input.workCategory,
      preferredMethod: input.preferredMethod,
      post: input.workCategory,
      employeeId: "",
      organisationId: "",
      organisationName: "",
      communityPartnerId: "",
      communityPartnerName: "",
      linkedPlatforms: [],
      verificationStatus: "NOT_SUBMITTED",
      credits: 0,
      monthlyAllocation: MEALS_PER_MONTH,
      updatedAt: now,
    };
    commit((prev) => ({
      ...prev,
      workerProfiles: [...prev.workerProfiles, profile],
      notifications: [
        {
          id: uid("NTF"),
          userId: res.user.id,
          title: "Welcome to Aaharya",
          message: "Link your workplace or submit ShiftProof verification to unlock sponsored meals.",
          read: false,
          createdAt: now,
          link: "/verification",
        },
        ...prev.notifications,
      ],
      auditLogs: [
        makeAuditLog({
          actorId: res.user.id,
          actorName: res.user.fullName,
          actorRole: "WORKER",
          action: "REGISTER_WORKER",
          targetType: "User",
          targetId: res.user.id,
          detail: `Registered worker account (${input.workCategory}, preferred: ${input.preferredMethod})`,
        }),
        ...prev.auditLogs,
      ],
      log: appendLog(prev, "REGISTER", "", `${res.user.fullName} · WORKER`),
    }));
    await refreshAuth();
    return res;
  };

  const signUpSponsor: WarmShiftStore["signUpSponsor"] = async (input) => {
    const res = await auth.registerSponsor(input);
    if (!res.ok) return res;
    const now = new Date().toISOString();
    const org: Organisation = {
      id: uid("org"),
      ownerUserId: res.user.id,
      name: input.orgName.trim(),
      category: input.orgCategory,
      isStaffingAgency: input.isStaffingAgency,
      contactPerson: input.contactPerson.trim(),
      email: res.user.email,
      mobile: res.user.mobile,
      address: input.address.trim(),
      location: input.location.trim(),
      supportingDetails: input.supportingDetails.trim(),
      documentName: input.documentName,
      approvalStatus: "APPROVED",
      createdAt: now,
      updatedAt: now,
    };
    commit((prev) => ({
      ...prev,
      organisations: [...prev.organisations, org],
      auditLogs: [
        makeAuditLog({
          actorId: res.user.id,
          actorName: res.user.fullName,
          actorRole: "SPONSOR",
          action: "REGISTER_ORGANISATION",
          targetType: "Organisation",
          targetId: org.id,
          detail: `Registered organisation ${org.name} (${org.category})`,
        }),
        ...prev.auditLogs,
      ],
      log: appendLog(prev, "REGISTER", "", `${org.name} · SPONSOR (APPROVED)`),
    }));
    await refreshAuth();
    return res;
  };

  const signUpKitchen: WarmShiftStore["signUpKitchen"] = async (input) => {
    const res = await auth.registerKitchen(input);
    if (!res.ok) return res;
    const now = new Date().toISOString();
    const kitchen: KitchenPartner = {
      id: uid("kit"),
      ownerUserId: res.user.id,
      name: input.restaurantName.trim(),
      ownerName: input.ownerName.trim(),
      category: input.category,
      email: res.user.email,
      mobile: res.user.mobile,
      address: input.address.trim(),
      area: input.area.trim(),
      distance: "1.2 km",
      operatingHours: input.operatingHours.trim(),
      fssaiNumber: input.fssaiNumber.trim(),
      supportingInfo: input.supportingInfo.trim(),
      slotsPerNight: Math.max(1, Number(input.slotsPerNight) || 8),
      approvalStatus: "APPROVED",
      createdAt: now,
      updatedAt: now,
    };
    commit((prev) => ({
      ...prev,
      kitchenPartners: [...prev.kitchenPartners, kitchen],
      auditLogs: [
        makeAuditLog({
          actorId: res.user.id,
          actorName: res.user.fullName,
          actorRole: "RESTAURANT",
          action: "REGISTER_KITCHEN",
          targetType: "KitchenPartner",
          targetId: kitchen.id,
          detail: `Registered kitchen ${kitchen.name} (FSSAI ${kitchen.fssaiNumber})`,
        }),
        ...prev.auditLogs,
      ],
      log: appendLog(prev, "REGISTER", "", `${kitchen.name} · KITCHEN (APPROVED)`),
    }));
    await refreshAuth();
    return res;
  };

  const signUpCommunityPartner: WarmShiftStore["signUpCommunityPartner"] = async (input) => {
    const res = await auth.registerCommunityPartner(input);
    if (!res.ok) return res;
    const now = new Date().toISOString();
    const partner: CommunityPartner = {
      id: uid("cp"),
      ownerUserId: res.user.id,
      name: input.orgName.trim(),
      registrationDetails: input.registrationDetails.trim(),
      contactPerson: input.contactPerson.trim(),
      email: res.user.email,
      mobile: res.user.mobile,
      address: input.address.trim(),
      operatingRegion: input.operatingRegion.trim(),
      receivingCapacity: Math.max(5, Number(input.receivingCapacity) || 25),
      acceptedCategories: input.acceptedCategories,
      supportingDocName: input.supportingDocName,
      approvalStatus: "APPROVED",
      createdAt: now,
      updatedAt: now,
    };
    commit((prev) => ({
      ...prev,
      communityPartners: [...prev.communityPartners, partner],
      auditLogs: [
        makeAuditLog({
          actorId: res.user.id,
          actorName: res.user.fullName,
          actorRole: "COMMUNITY_PARTNER",
          action: "REGISTER_COMMUNITY_PARTNER",
          targetType: "CommunityPartner",
          targetId: partner.id,
          detail: `Registered community food partner ${partner.name}`,
        }),
        ...prev.auditLogs,
      ],
      log: appendLog(prev, "REGISTER", "", `${partner.name} · COMMUNITY_PARTNER (APPROVED)`),
    }));
    await refreshAuth();
    return res;
  };

  const signOut = async () => {
    const actor = session;
    await auth.logout();
    setSession(null);
    if (actor) {
      commit((prev) => ({
        ...prev,
        log: appendLog(prev, "LOGOUT", "", `${actor.fullName} · ${actor.role}`),
      }));
    }
  };

  const submitVerification: WarmShiftStore["submitVerification"] = async (input) => {
    if (!session || session.role !== "WORKER") {
      return { ok: false, error: "Sign in with a Worker account to submit verification." };
    }
    const profile = domainRef.current.workerProfiles.find((p) => p.userId === session.id);
    if (!profile) return { ok: false, error: "Worker profile not found." };

    const now = new Date().toISOString();
    const isGigPrototype = input.pathway === "GIG_PLATFORM";
    const status: WorkerVerificationStatus = isGigPrototype ? "VERIFIED" : initialStatusForPathway(input.pathway);
    const verificationId = uid("VER");

    let targetOrgName = input.targetOrganisationName?.trim() ?? "";
    const org = input.targetOrganisationId
      ? domainRef.current.organisations.find((o) => o.id === input.targetOrganisationId)
      : undefined;
    if (org) targetOrgName = org.name;
    const isUnlinkedOrg = input.pathway === "EMPLOYER" && !org && Boolean(targetOrgName);

    const partner = input.targetPartnerId
      ? domainRef.current.communityPartners.find((cp) => cp.id === input.targetPartnerId && cp.approvalStatus === "APPROVED")
      : undefined;

    if (input.pathway === "EMPLOYER" && !targetOrgName) {
      return { ok: false, error: "Select or enter your employer, society, or staffing agency." };
    }
    if (input.pathway === "COMMUNITY" && !partner) {
      return { ok: false, error: "Select an approved community food partner." };
    }
    if (input.pathway === "GIG_PLATFORM" && (!input.platform || !input.platformWorkerId?.trim())) {
      return { ok: false, error: "Select a gig platform and enter your registered platform ID." };
    }

    const platformLink =
      input.pathway === "GIG_PLATFORM" && input.platform
        ? [
            {
              id: uid("GIG"),
              platform: input.platform,
              platformWorkerId: input.platformWorkerId!.trim(),
              registeredMobile: input.registeredMobile?.trim() || session.email,
              status: "VERIFIED" as const,
              addedAt: now,
            },
          ]
        : undefined;

    const verification: WorkerVerification = {
      id: verificationId,
      workerId: session.id,
      workerName: session.fullName,
      workerEmail: session.email,
      workerMobile: users.find((u) => u.id === session.id)?.mobile ?? "",
      workCategory: input.workCategory || profile.workCategory,
      designation: input.designation?.trim() || undefined,
      requestedShift: input.requestedShift?.trim() || undefined,
      pathway: input.pathway,
      targetOrganisationId: org?.id,
      targetOrganisationName: targetOrgName || undefined,
      unlinkedOrganisation: isUnlinkedOrg || undefined,
      employeeId: input.employeeId?.trim() || undefined,
      staffingAgencyName: input.staffingAgencyName?.trim() || undefined,
      targetPartnerId: partner?.id,
      targetPartnerName: partner?.name,
      platformLinks: platformLink,
      summaryNote: input.summaryNote.trim(),
      status,
      employerConfirmed: false,
      partnerConfirmed: false,
      adminReviewNote: isGigPrototype
        ? "Prototype verification completed from submitted platform evidence (not an external platform API integration)."
        : undefined,
      submittedAt: now,
      updatedAt: now,
    };

    const evidenceItems: VerificationEvidence[] = input.evidence
      ? [
          {
            id: uid("EVD"),
            verificationId,
            workerId: session.id,
            label: input.evidence.label,
            fileName: input.evidence.fileName,
            mimeType: input.evidence.mimeType,
            dataUrl: input.evidence.dataUrl,
            note: input.evidence.note,
            uploadedAt: now,
          },
        ]
      : [];

    auth.setWorkerVerificationStatusCache(session.id, status);
    commit((prev) => {
      const gigPassPatch = isGigPrototype
        ? issuePassAndCreditWorker(
            prev,
            session.id,
            "GIG_PLATFORM",
            `${input.platform} (Prototype Evidence)`,
          )
        : {};
      return {
        ...prev,
        ...gigPassPatch,
        workerProfiles: (gigPassPatch.workerProfiles ?? prev.workerProfiles).map((wp) =>
          wp.userId === session.id
            ? {
                ...wp,
                workCategory: input.workCategory || wp.workCategory,
                designation: input.designation?.trim() || wp.designation,
                shiftTiming: input.requestedShift?.trim() || wp.shiftTiming,
                preferredMethod: input.pathway,
                post: input.designation?.trim() || input.post?.trim() || input.workCategory || wp.post,
                employeeId: input.employeeId?.trim() || wp.employeeId,
                organisationId: org?.id ?? wp.organisationId,
                organisationName: targetOrgName || wp.organisationName,
                communityPartnerId: partner?.id ?? wp.communityPartnerId,
                communityPartnerName: partner?.name ?? wp.communityPartnerName,
                linkedPlatforms: platformLink ? [...wp.linkedPlatforms, ...platformLink] : wp.linkedPlatforms,
                verificationStatus: status,
                updatedAt: now,
              }
            : wp,
        ),
        workerVerifications: [verification, ...prev.workerVerifications],
        verificationEvidence: [...evidenceItems, ...prev.verificationEvidence],
        auditLogs: [
          makeAuditLog({
            actorId: session.id,
            actorName: session.fullName,
            actorRole: "WORKER",
            action: "SUBMIT_SHIFTPROOF",
            targetType: "WorkerVerification",
            targetId: verificationId,
            detail: `Submitted ${input.pathway} verification (${status})`,
          }),
          ...prev.auditLogs,
        ],
      };
    });
    await refreshAuth();
    return { ok: true };
  };

  const addGigPlatform: WarmShiftStore["addGigPlatform"] = async (input) => {
    if (!session || session.role !== "WORKER") {
      return { ok: false, error: "Worker account required." };
    }
    const now = new Date().toISOString();
    const linkId = uid("GIG");
    const verId = uid("VER");
    const newLink = {
      id: linkId,
      platform: input.platform,
      platformWorkerId: input.platformWorkerId.trim(),
      registeredMobile: input.registeredMobile.trim(),
      status: "PENDING" as const,
      addedAt: now,
    };

    const existingVer = domainRef.current.workerVerifications.find(
      (v) => v.workerId === session.id && v.pathway === "GIG_PLATFORM",
    );

    commit((prev) => ({
      ...prev,
      workerProfiles: prev.workerProfiles.map((wp) =>
        wp.userId === session.id
          ? { ...wp, linkedPlatforms: [...wp.linkedPlatforms, newLink], updatedAt: now }
          : wp,
      ),
      workerVerifications: existingVer
        ? prev.workerVerifications.map((v) =>
            v.id === existingVer.id
              ? {
                  ...v,
                  platformLinks: [...(v.platformLinks ?? []), newLink],
                  status: v.status === "VERIFIED" ? "VERIFIED" : "PENDING_ADMIN_REVIEW",
                  updatedAt: now,
                }
              : v,
          )
        : [
            {
              id: verId,
              workerId: session.id,
              workerName: session.fullName,
              workerEmail: session.email,
              workerMobile: users.find((u) => u.id === session.id)?.mobile ?? "",
              workCategory: "Delivery Partner",
              pathway: "GIG_PLATFORM",
              platformLinks: [newLink],
              summaryNote: `Added ${input.platform} account (${input.platformWorkerId})`,
              status: "PENDING_ADMIN_REVIEW",
              employerConfirmed: false,
              partnerConfirmed: false,
              submittedAt: now,
              updatedAt: now,
            },
            ...prev.workerVerifications,
          ],
      verificationEvidence: input.evidence
        ? [
            {
              id: uid("EVD"),
              verificationId: existingVer?.id ?? verId,
              workerId: session.id,
              label: input.evidence.label,
              fileName: input.evidence.fileName,
              mimeType: input.evidence.mimeType,
              dataUrl: input.evidence.dataUrl,
              note: input.evidence.note,
              uploadedAt: now,
            },
            ...prev.verificationEvidence,
          ]
        : prev.verificationEvidence,
    }));
    return { ok: true };
  };

  const appealVerification: WarmShiftStore["appealVerification"] = async (verificationId, summaryNote, evidence) => {
    if (!session || session.role !== "WORKER") return { ok: false, error: "Worker account required." };
    const target = domainRef.current.workerVerifications.find(
      (v) => v.id === verificationId && v.workerId === session.id,
    );
    if (!target) return { ok: false, error: "Verification application not found." };
    const now = new Date().toISOString();
    const nextStatus = initialStatusForPathway(target.pathway);
    auth.setWorkerVerificationStatusCache(session.id, nextStatus);

    commit((prev) => ({
      ...prev,
      workerVerifications: prev.workerVerifications.map((v) =>
        v.id === verificationId
          ? {
              ...v,
              summaryNote: summaryNote.trim() || v.summaryNote,
              status: nextStatus,
              rejectionReason: undefined,
              updatedAt: now,
            }
          : v,
      ),
      workerProfiles: prev.workerProfiles.map((wp) =>
        wp.userId === session.id ? { ...wp, verificationStatus: nextStatus, updatedAt: now } : wp,
      ),
      verificationEvidence: evidence
        ? [
            {
              id: uid("EVD"),
              verificationId,
              workerId: session.id,
              label: evidence.label,
              fileName: evidence.fileName,
              mimeType: evidence.mimeType,
              dataUrl: evidence.dataUrl,
              note: evidence.note,
              uploadedAt: now,
            },
            ...prev.verificationEvidence,
          ]
        : prev.verificationEvidence,
      auditLogs: [
        makeAuditLog({
          actorId: session.id,
          actorName: session.fullName,
          actorRole: "WORKER",
          action: "APPEAL_VERIFICATION",
          targetType: "WorkerVerification",
          targetId: verificationId,
          detail: "Submitted additional evidence and appealed verification decision",
        }),
        ...prev.auditLogs,
      ],
    }));
    await refreshAuth();
    return { ok: true };
  };

  const issuePassAndCreditWorker = (
    prev: DomainState,
    workerId: string,
    pathway: VerificationPathway,
    source: string,
    orgId?: string,
    orgName?: string,
  ): Partial<DomainState> => {
    const now = new Date().toISOString();
    const profile = prev.workerProfiles.find((p) => p.userId === workerId);
    if (!profile) return {};

    const existingPass = prev.workerPasses.find((p) => p.workerId === workerId);
    const pass = existingPass
      ? { ...existingPass, status: "ACTIVE" as const, verificationSource: source, verificationMethod: pathway }
      : createWorkerPass({
          workerId,
          workerCode: profile.workerCode,
          workerName: profile.fullName,
          verificationMethod: pathway,
          verificationSource: source,
          workCategory: profile.workCategory,
          nowIso: now,
        });

    const newCredits = profile.credits > 0 ? profile.credits : MEALS_PER_MONTH;
    const creditTx: CreditTransaction[] =
      profile.credits === 0
        ? [
            {
              id: uid("CTX"),
              workerId,
              organisationId: orgId,
              delta: newCredits,
              balanceAfter: newCredits,
              reason: `Initial monthly credit allocation (${source})`,
              createdAt: now,
            },
            ...prev.creditTransactions,
          ]
        : prev.creditTransactions;

    return {
      workerProfiles: prev.workerProfiles.map((wp) =>
        wp.userId === workerId
          ? {
              ...wp,
              verificationStatus: "VERIFIED",
              credits: newCredits,
              organisationId: orgId ?? wp.organisationId,
              organisationName: orgName ?? wp.organisationName,
              linkedPlatforms: wp.linkedPlatforms.map((l) => ({ ...l, status: "VERIFIED" })),
              updatedAt: now,
            }
          : wp,
      ),
      workerPasses: existingPass
        ? prev.workerPasses.map((p) => (p.workerId === workerId ? pass : p))
        : [pass, ...prev.workerPasses],
      creditTransactions: creditTx,
    };
  };

  const sponsorReviewWorker: WarmShiftStore["sponsorReviewWorker"] = async (verificationId, approve, note) => {
    if (!session || session.role !== "SPONSOR") return { ok: false, error: "Sponsor access required." };
    const org = domainRef.current.organisations.find((o) => o.ownerUserId === session.id);
    if (!org || org.approvalStatus !== "APPROVED") {
      return { ok: false, error: "Your organisation must be approved before verifying workers." };
    }
    const ver = domainRef.current.workerVerifications.find((v) => v.id === verificationId);
    if (!ver || !canEmployerVerify(org, ver)) {
      return { ok: false, error: "You are only authorised to verify workers applying to your organisation." };
    }
    const now = new Date().toISOString();
    const nextStatus: WorkerVerificationStatus = approve ? "VERIFIED" : "REJECTED";
    auth.setWorkerVerificationStatusCache(ver.workerId, nextStatus);

    commit((prev) => {
      const passPatch = approve
        ? issuePassAndCreditWorker(prev, ver.workerId, "EMPLOYER", org.name, org.id, org.name)
        : {
            workerProfiles: prev.workerProfiles.map((wp) =>
              wp.userId === ver.workerId ? { ...wp, verificationStatus: "REJECTED" as const, updatedAt: now } : wp,
            ),
          };
      const memberExists = prev.organisationMembers.some(
        (m) => m.organisationId === org.id && m.workerId === ver.workerId,
      );
      const nextMembers: OrganisationMember[] =
        approve && !memberExists
          ? [
              {
                id: uid("MEM"),
                organisationId: org.id,
                workerId: ver.workerId,
                workerName: ver.workerName,
                workerEmail: ver.workerEmail,
                workerMobile: ver.workerMobile,
                employeeId: ver.employeeId || "EMP-VERIFIED",
                workCategory: ver.workCategory,
                post: ver.workCategory,
                status: "ACTIVE",
                addedBy: session.fullName,
                addedAt: now,
              },
              ...prev.organisationMembers,
            ]
          : prev.organisationMembers;

      return {
        ...prev,
        ...passPatch,
        organisationMembers: nextMembers,
        workerVerifications: prev.workerVerifications.map((v) =>
          v.id === verificationId
            ? {
                ...v,
                status: nextStatus,
                employerConfirmed: approve,
                rejectionReason: approve ? undefined : note || "Employment could not be confirmed by organisation.",
                reviewedAt: now,
                reviewedBy: session.fullName,
                updatedAt: now,
              }
            : v,
        ),
        notifications: [
          {
            id: uid("NTF"),
            userId: ver.workerId,
            title: approve ? "Employer Verification Approved" : "Employer Verification Rejected",
            message: approve
              ? `${org.name} confirmed your employment. Your Worker Pass is now active.`
              : `${org.name} could not verify your application: ${note || "Please check your employee ID and appeal."}`,
            read: false,
            createdAt: now,
            link: approve ? "/worker/pass" : "/verification",
          },
          ...prev.notifications,
        ],
        auditLogs: [
          makeAuditLog({
            actorId: session.id,
            actorName: session.fullName,
            actorRole: "SPONSOR",
            action: approve ? "EMPLOYER_APPROVE_WORKER" : "EMPLOYER_REJECT_WORKER",
            targetType: "WorkerVerification",
            targetId: verificationId,
            detail: `${org.name} ${approve ? "approved" : "rejected"} ${ver.workerName}`,
          }),
          ...prev.auditLogs,
        ],
        log: appendLog(prev, approve ? "APPROVED" : "REJECTED", "", `${ver.workerName} · verified by ${org.name}`),
      };
    });
    await refreshAuth();
    return { ok: true };
  };

  const sponsorAddMember: WarmShiftStore["sponsorAddMember"] = async (input) => {
    if (!session || session.role !== "SPONSOR") return { ok: false, error: "Sponsor access required." };
    const org = domainRef.current.organisations.find((o) => o.ownerUserId === session.id);
    if (!org || org.approvalStatus !== "APPROVED") {
      return { ok: false, error: "Organisation must be approved to add workers." };
    }
    if (!input.workerName.trim()) {
      return { ok: false, error: "Worker name is required." };
    }
    if (!input.workerEmail.trim() && !input.workerMobile.trim()) {
      return { ok: false, error: "Provide the worker's registered email or mobile number." };
    }

    const cleanEmail = input.workerEmail.trim().toLowerCase();
    const cleanMobile = input.workerMobile.replace(/\D/g, "").slice(-10);

    const duplicateMember = domainRef.current.organisationMembers.some(
      (m) =>
        m.organisationId === org.id &&
        ((cleanEmail && m.workerEmail === cleanEmail) || (cleanMobile && m.workerMobile === cleanMobile)),
    );
    if (duplicateMember) {
      return { ok: false, error: "This worker is already on your organisation's roster." };
    }

    const now = new Date().toISOString();
    const matchedUser = users.find(
      (u) =>
        u.role === "WORKER" &&
        ((cleanEmail && u.email.toLowerCase() === cleanEmail) || (cleanMobile && u.mobile === cleanMobile)),
    );

    if (matchedUser) {
      auth.setWorkerVerificationStatusCache(matchedUser.id, "VERIFIED");
    }

    commit((prev) => {
      const passPatch = matchedUser
        ? issuePassAndCreditWorker(prev, matchedUser.id, "EMPLOYER", org.name, org.id, org.name)
        : {};
      const nextNotifications: NotificationItem[] = matchedUser
        ? [
            {
              id: uid("NTF"),
              userId: matchedUser.id,
              title: `Linked to ${org.name}`,
              message: `${org.name} added you to their verified night-shift workforce. Your Worker Pass is active.`,
              read: false,
              createdAt: now,
              link: "/worker/pass",
            },
            ...prev.notifications,
          ]
        : prev.notifications;
      const nextInvitations: WorkerInvitation[] = !matchedUser
        ? [
            {
              id: uid("INV"),
              organisationId: org.id,
              organisationName: org.name,
              workerName: input.workerName.trim(),
              workerEmail: cleanEmail,
              workerMobile: cleanMobile,
              employeeId: input.employeeId.trim(),
              workCategory: input.workCategory,
              designation: input.designation.trim() || input.workCategory,
              shiftTiming: input.shiftTiming.trim() || "10:00 PM – 6:00 AM",
              status: "PENDING",
              invitedBy: session.fullName,
              invitedAt: now,
            },
            ...prev.workerInvitations,
          ]
        : prev.workerInvitations;

      return {
        ...prev,
        ...passPatch,
        notifications: nextNotifications,
        workerInvitations: nextInvitations,
        organisationMembers: [
          {
            id: uid("MEM"),
            organisationId: org.id,
            workerId: matchedUser?.id,
            workerName: input.workerName.trim(),
            workerEmail: cleanEmail,
            workerMobile: cleanMobile,
            employeeId: input.employeeId.trim(),
            workCategory: input.workCategory,
            designation: input.designation.trim() || input.workCategory,
            shiftTiming: input.shiftTiming.trim() || "10:00 PM – 6:00 AM",
            post: input.post.trim() || input.designation.trim() || input.workCategory,
            status: matchedUser ? "ACTIVE" : "INVITED",
            addedBy: session.fullName,
            addedAt: now,
          },
          ...prev.organisationMembers,
        ],
        auditLogs: [
          makeAuditLog({
            actorId: session.id,
            actorName: session.fullName,
            actorRole: "SPONSOR",
            action: matchedUser ? "ROSTER_LINK_WORKER" : "ROSTER_INVITE_WORKER",
            targetType: "OrganisationMember",
            targetId: org.id,
            detail: `${matchedUser ? "Linked" : "Invited"} ${input.workerName} (${input.employeeId || "No ID"}) to ${org.name}`,
          }),
          ...prev.auditLogs,
        ],
      };
    });
    await refreshAuth();
    return { ok: true };
  };

  const sponsorClaimUnlinkedRequest: WarmShiftStore["sponsorClaimUnlinkedRequest"] = async (
    verificationId,
    approve,
  ) => {
    if (!session || session.role !== "SPONSOR") return { ok: false, error: "Sponsor access required." };
    const org = domainRef.current.organisations.find((o) => o.ownerUserId === session.id);
    if (!org) return { ok: false, error: "Organisation not found." };
    const ver = domainRef.current.workerVerifications.find(
      (v) => v.id === verificationId && v.pathway === "EMPLOYER" && !v.targetOrganisationId,
    );
    if (!ver) return { ok: false, error: "Unlinked request not found." };

    const now = new Date().toISOString();
    const nextStatus: WorkerVerificationStatus = approve ? "VERIFIED" : "REJECTED";
    auth.setWorkerVerificationStatusCache(ver.workerId, nextStatus);

    commit((prev) => {
      const passPatch = approve
        ? issuePassAndCreditWorker(prev, ver.workerId, "EMPLOYER", org.name, org.id, org.name)
        : {
            workerProfiles: prev.workerProfiles.map((wp) =>
              wp.userId === ver.workerId ? { ...wp, verificationStatus: "REJECTED" as const, updatedAt: now } : wp,
            ),
          };
      return {
        ...prev,
        ...passPatch,
        workerVerifications: prev.workerVerifications.map((v) =>
          v.id === verificationId
            ? {
                ...v,
                targetOrganisationId: org.id,
                targetOrganisationName: org.name,
                unlinkedOrganisation: false,
                status: nextStatus,
                employerConfirmed: approve,
                reviewedAt: now,
                reviewedBy: session.fullName,
                updatedAt: now,
              }
            : v,
        ),
        organisationMembers: approve
          ? [
              {
                id: uid("MEM"),
                organisationId: org.id,
                workerId: ver.workerId,
                workerName: ver.workerName,
                workerEmail: ver.workerEmail,
                workerMobile: ver.workerMobile,
                employeeId: ver.employeeId || "EMP-CLAIMED",
                workCategory: ver.workCategory,
                designation: ver.designation || ver.workCategory,
                shiftTiming: ver.requestedShift || "10:00 PM – 6:00 AM",
                post: ver.designation || ver.workCategory,
                status: "ACTIVE",
                addedBy: session.fullName,
                addedAt: now,
              },
              ...prev.organisationMembers,
            ]
          : prev.organisationMembers,
      };
    });
    await refreshAuth();
    return { ok: true };
  };

  const acceptInvitation: WarmShiftStore["acceptInvitation"] = async (invitationId) => {
    if (!session || session.role !== "WORKER") return { ok: false, error: "Worker account required." };
    const inv = domainRef.current.workerInvitations.find((i) => i.id === invitationId && i.status === "PENDING");
    if (!inv) return { ok: false, error: "Invitation not found or already handled." };

    const now = new Date().toISOString();
    auth.setWorkerVerificationStatusCache(session.id, "VERIFIED");
    commit((prev) => {
      const passPatch = issuePassAndCreditWorker(
        prev,
        session.id,
        "EMPLOYER",
        inv.organisationName,
        inv.organisationId,
        inv.organisationName,
      );
      return {
        ...prev,
        ...passPatch,
        workerInvitations: prev.workerInvitations.map((i) =>
          i.id === invitationId ? { ...i, status: "ACCEPTED" } : i,
        ),
        organisationMembers: prev.organisationMembers.map((m) =>
          m.organisationId === inv.organisationId &&
          ((inv.workerEmail && m.workerEmail === inv.workerEmail) ||
            (inv.workerMobile && m.workerMobile === inv.workerMobile))
            ? { ...m, workerId: session.id, status: "ACTIVE" }
            : m,
        ),
        workerProfiles: (passPatch.workerProfiles ?? prev.workerProfiles).map((wp) =>
          wp.userId === session.id
            ? {
                ...wp,
                designation: inv.designation,
                shiftTiming: inv.shiftTiming,
                employeeId: inv.employeeId || wp.employeeId,
                updatedAt: now,
              }
            : wp,
        ),
      };
    });
    await refreshAuth();
    return { ok: true };
  };

  const partnerConfirmWorker: WarmShiftStore["partnerConfirmWorker"] = async (verificationId, confirm, note) => {
    if (!session || session.role !== "COMMUNITY_PARTNER") {
      return { ok: false, error: "Community partner access required." };
    }
    const partner = domainRef.current.communityPartners.find((cp) => cp.ownerUserId === session.id);
    if (!partner || partner.approvalStatus !== "APPROVED") {
      return { ok: false, error: "Community partner must be approved first." };
    }
    const ver = domainRef.current.workerVerifications.find((v) => v.id === verificationId);
    if (!ver || !canPartnerConfirm(partner.id, true, ver)) {
      return { ok: false, error: "This application is not assigned to your community partner." };
    }
    const now = new Date().toISOString();
    const nextStatus: WorkerVerificationStatus = confirm ? "PENDING_ADMIN_REVIEW" : "REJECTED";
    auth.setWorkerVerificationStatusCache(ver.workerId, nextStatus);

    commit((prev) => ({
      ...prev,
      workerProfiles: prev.workerProfiles.map((wp) =>
        wp.userId === ver.workerId ? { ...wp, verificationStatus: nextStatus, updatedAt: now } : wp,
      ),
      workerVerifications: prev.workerVerifications.map((v) =>
        v.id === verificationId
          ? {
              ...v,
              partnerConfirmed: confirm,
              status: nextStatus,
              rejectionReason: confirm ? undefined : note || "Association could not be confirmed.",
              updatedAt: now,
            }
          : v,
      ),
      auditLogs: [
        makeAuditLog({
          actorId: session.id,
          actorName: session.fullName,
          actorRole: "COMMUNITY_PARTNER",
          action: confirm ? "PARTNER_CONFIRM_WORKER" : "PARTNER_REJECT_WORKER",
          targetType: "WorkerVerification",
          targetId: verificationId,
          detail: `${partner.name} ${confirm ? "confirmed association (sent to Admin review)" : "rejected"} for ${ver.workerName}`,
        }),
        ...prev.auditLogs,
      ],
    }));
    await refreshAuth();
    return { ok: true };
  };

  const adminReviewVerification: WarmShiftStore["adminReviewVerification"] = async (
    verificationId,
    decision,
    note,
  ) => {
    if (!session || session.role !== "ADMIN") return { ok: false, error: "Admin access required." };
    const ver = domainRef.current.workerVerifications.find((v) => v.id === verificationId);
    if (!ver) return { ok: false, error: "Verification application not found." };
    const now = new Date().toISOString();

    const statusMap: Record<typeof decision, WorkerVerificationStatus> = {
      APPROVE: "VERIFIED",
      REJECT: "REJECTED",
      REQUEST_EVIDENCE: "REJECTED",
      SUSPEND: "SUSPENDED",
      REACTIVATE: "VERIFIED",
    };
    const nextStatus = statusMap[decision];
    auth.setWorkerVerificationStatusCache(ver.workerId, nextStatus);

    const source =
      ver.pathway === "EMPLOYER"
        ? ver.targetOrganisationName || "Verified Employer"
        : ver.pathway === "COMMUNITY"
          ? ver.targetPartnerName || "Approved Community Partner"
          : ver.platformLinks?.map((p) => p.platform).join(" / ") || "Gig Platform";

    commit((prev) => {
      const passPatch =
        decision === "APPROVE" || decision === "REACTIVATE"
          ? issuePassAndCreditWorker(
              prev,
              ver.workerId,
              ver.pathway,
              source,
              ver.targetOrganisationId,
              ver.targetOrganisationName,
            )
          : {
              workerProfiles: prev.workerProfiles.map((wp) =>
                wp.userId === ver.workerId ? { ...wp, verificationStatus: nextStatus, updatedAt: now } : wp,
              ),
              workerPasses: prev.workerPasses.map((p) =>
                p.workerId === ver.workerId
                  ? { ...p, status: decision === "SUSPEND" ? ("SUSPENDED" as const) : ("EXPIRED" as const) }
                  : p,
              ),
            };

      return {
        ...prev,
        ...passPatch,
        workerVerifications: prev.workerVerifications.map((v) =>
          v.id === verificationId
            ? {
                ...v,
                status: nextStatus,
                adminReviewNote: note?.trim() || v.adminReviewNote,
                rejectionReason:
                  decision === "REJECT" || decision === "REQUEST_EVIDENCE"
                    ? note?.trim() || "Additional supporting evidence required."
                    : undefined,
                reviewedAt: now,
                reviewedBy: session.fullName,
                updatedAt: now,
              }
            : v,
        ),
        notifications: [
          {
            id: uid("NTF"),
            userId: ver.workerId,
            title: `ShiftProof Update: ${nextStatus}`,
            message:
              decision === "APPROVE" || decision === "REACTIVATE"
                ? "Your ShiftProof verification is approved. Your Worker Pass is active."
                : note?.trim() || `Your verification status is now ${nextStatus}.`,
            read: false,
            createdAt: now,
            link: nextStatus === "VERIFIED" ? "/worker/pass" : "/verification",
          },
          ...prev.notifications,
        ],
        auditLogs: [
          makeAuditLog({
            actorId: session.id,
            actorName: session.fullName,
            actorRole: "ADMIN",
            action: `ADMIN_${decision}_VERIFICATION`,
            targetType: "WorkerVerification",
            targetId: verificationId,
            detail: `${decision} for ${ver.workerName} (${ver.pathway})${note ? ` · ${note}` : ""}`,
          }),
          ...prev.auditLogs,
        ],
        log: appendLog(prev, decision === "APPROVE" || decision === "REACTIVATE" ? "APPROVED" : "REJECTED", "", `${ver.workerName} · ${decision}`),
      };
    });
    await refreshAuth();
    return { ok: true };
  };

  const createWorkShift: WarmShiftStore["createWorkShift"] = (input) => {
    if (!session || session.role !== "SPONSOR") return { ok: false, error: "Sponsor access required." };
    const org = domainRef.current.organisations.find((o) => o.ownerUserId === session.id);
    if (!org || org.approvalStatus !== "APPROVED") return { ok: false, error: "Organisation not approved." };
    if (!input.title.trim() || !input.activationCode.trim()) {
      return { ok: false, error: "Shift title and activation code are required." };
    }
    const shift: WorkShift = {
      id: uid("SHF"),
      organisationId: org.id,
      title: input.title.trim(),
      workCategory: input.workCategory,
      shiftWindow: input.shiftWindow.trim() || "10:00 PM – 06:00 AM",
      activationCode: input.activationCode.trim().toUpperCase(),
      date: input.date || new Date().toISOString().slice(0, 10),
      active: true,
      createdAt: new Date().toISOString(),
    };
    commit((prev) => ({
      ...prev,
      workShifts: [shift, ...prev.workShifts],
      auditLogs: [
        makeAuditLog({
          actorId: session.id,
          actorName: session.fullName,
          actorRole: "SPONSOR",
          action: "CREATE_SHIFT",
          targetType: "WorkShift",
          targetId: shift.id,
          detail: `Created shift ${shift.title} with code ${shift.activationCode}`,
        }),
        ...prev.auditLogs,
      ],
    }));
    return { ok: true };
  };

  const activateShift: WarmShiftStore["activateShift"] = (input) => {
    if (!session || session.role !== "WORKER") return { ok: false, error: "Worker account required." };
    const profile = domainRef.current.workerProfiles.find((p) => p.userId === session.id);
    if (!profile || profile.verificationStatus !== "VERIFIED") {
      return { ok: false, error: "Complete ShiftProof verification before activating a shift." };
    }

    let shiftId: string | undefined;
    if (profile.preferredMethod === "EMPLOYER" && profile.organisationId) {
      const orgShifts = domainRef.current.workShifts.filter(
        (s) => s.active && s.organisationId === profile.organisationId,
      );
      if (orgShifts.length > 0 && input.activationCode?.trim()) {
        const matched = validateShiftActivationCode(orgShifts, profile.organisationId, input.activationCode);
        if (!matched) {
          return { ok: false, error: "Invalid shift activation code for your organisation." };
        }
        shiftId = matched.id;
      } else if (orgShifts.length > 0 && !input.activationCode?.trim()) {
        return { ok: false, error: "Enter the shift activation code issued by your employer." };
      }
    }

    if (profile.preferredMethod === "GIG_PLATFORM" && !input.activityNote?.trim()) {
      return { ok: false, error: "Provide a brief active shift / recent trip note to start your gig shift session." };
    }

    const nowMs = Date.now();
    const newSession: ShiftSession = {
      id: uid("SES"),
      workerId: session.id,
      pathway: profile.preferredMethod,
      organisationId: profile.organisationId || undefined,
      shiftId,
      activationCodeUsed: input.activationCode?.trim().toUpperCase(),
      partnerConfirmedBy: profile.communityPartnerName || undefined,
      activityNote: input.activityNote?.trim(),
      evidenceName: input.evidenceName,
      startedAt: nowMs,
      expiresAt: nowMs + 1000 * 60 * 60 * 10, // 10-hour shift window
      active: true,
      mealsRedeemedThisShift: 0,
    };

    commit((prev) => ({
      ...prev,
      shiftSessions: [
        newSession,
        ...prev.shiftSessions.map((s) => (s.workerId === session.id ? { ...s, active: false } : s)),
      ],
      log: appendLog(prev, "SHIFT", "", `${profile.fullName} started night shift session (${profile.preferredMethod})`),
    }));
    return { ok: true };
  };

  const endShift = () => {
    if (!session) return;
    commit((prev) => ({
      ...prev,
      shiftSessions: prev.shiftSessions.map((s) =>
        s.workerId === session.id && s.active ? { ...s, active: false } : s,
      ),
    }));
  };

  const reserveMeal: WarmShiftStore["reserveMeal"] = (listing) => {
    if (!session || session.role !== "WORKER") {
      return { ok: false, reason: "unverified", message: "Sign in as a verified worker to reserve a meal." };
    }
    const current = domainRef.current;
    const profile = current.workerProfiles.find((p) => p.userId === session.id);
    if (!profile) {
      return { ok: false, reason: "unverified", message: "Worker profile not found." };
    }

    const activeShift = current.shiftSessions.find(
      (s) => s.workerId === session.id && isShiftSessionActive(s),
    );
    const elig = checkMealEligibility({
      worker: profile,
      accountActive: session.accountStatus === "ACTIVE",
      shiftSession: activeShift,
      programmes: current.programmes,
    });
    if (!elig.eligible) {
      return { ok: false, reason: "unverified", message: elig.reason };
    }

    const kitchenObj: Kitchen = {
      id: listing.kitchenId,
      name: listing.kitchenName,
      area: listing.area,
      distance: listing.distance,
      slots: listing.totalSlots,
    };
    const rState = toRuleState(current);
    const out = rules.reserve(
      rState,
      {
        workerId: session.id,
        sponsor: profile.organisationName || profile.communityPartnerName || "WarmShift Community",
        kitchen: kitchenObj,
        token: newToken(current.reservations.map((r) => r.token)),
      },
      stamp(),
    );
    if (!out.result.ok) {
      return {
        ...out.result,
        message:
          out.result.reason === "active"
            ? "You already have an active meal reservation."
            : out.result.reason === "sold-out"
              ? "No meal slots remaining at this kitchen tonight."
              : "Verification required before reserving a meal.",
      };
    }

    const enrichedReservation: Reservation = {
      ...out.result.reservation,
      listingId: listing.id,
      batchId: listing.batchId,
      programmeId: elig.programme?.id,
    };

    const nextReservations = out.state.reservations.map((r) =>
      r.id === enrichedReservation.id ? enrichedReservation : r,
    );

    const updatedCredits = out.state.workers.find((w) => w.id === session.id)?.credits ?? profile.credits;
    const creditDelta = updatedCredits - profile.credits;

    commit((prev) => ({
      ...prev,
      reservations: nextReservations,
      log: out.state.log,
      pool: out.state.pool,
      workerProfiles: prev.workerProfiles.map((wp) =>
        wp.userId === session.id ? { ...wp, credits: updatedCredits } : wp,
      ),
      creditTransactions:
        creditDelta !== 0
          ? [
              {
                id: uid("CTX"),
                workerId: session.id,
                organisationId: profile.organisationId || undefined,
                programmeId: elig.programme?.id,
                delta: creditDelta,
                balanceAfter: updatedCredits,
                reason: `Reserved meal at ${listing.kitchenName} (${enrichedReservation.token})`,
                createdAt: new Date().toISOString(),
              },
              ...prev.creditTransactions,
            ]
          : prev.creditTransactions,
    }));

    return { ok: true, reservation: enrichedReservation };
  };

  const cancelReservation = (reservationId: string) => {
    const current = domainRef.current;
    const rState = toRuleState(current);
    const next = rules.release(rState, reservationId, "CANCELLED", stamp());
    commit((prev) => ({
      ...prev,
      reservations: next.reservations,
      log: next.log,
      pool: next.pool,
      workerProfiles: prev.workerProfiles.map((wp) => {
        const w = next.workers.find((x) => x.id === wp.userId);
        return w ? { ...wp, credits: w.credits } : wp;
      }),
    }));
  };

  const addProgramme: WarmShiftStore["addProgramme"] = (input) => {
    if (!session || session.role !== "SPONSOR") return { ok: false, error: "Sponsor access required." };
    const org = domainRef.current.organisations.find((o) => o.ownerUserId === session.id);
    if (!org || org.approvalStatus !== "APPROVED") {
      return { ok: false, error: "Organisation must be approved before creating programmes." };
    }
    const programme: SponsorProgramme = {
      ...input,
      id: `PRG-${String(420 + domainRef.current.programmes.length).padStart(4, "0")}`,
      organisationId: org.id,
      organisationName: org.name,
      createdAt: new Date().toISOString(),
    };
    commit((prev) => ({
      ...prev,
      programmes: [programme, ...prev.programmes],
      auditLogs: [
        makeAuditLog({
          actorId: session.id,
          actorName: session.fullName,
          actorRole: "SPONSOR",
          action: "CREATE_PROGRAMME",
          targetType: "SponsorProgramme",
          targetId: programme.id,
          detail: `Created programme ${programme.name} (${programme.mealsAllocated} meals @ ₹${programme.capPerMeal})`,
        }),
        ...prev.auditLogs,
      ],
    }));
    return { ok: true };
  };

  const toggleProgramme = (programmeId: string) => {
    commit((prev) => ({
      ...prev,
      programmes: prev.programmes.map((p) => (p.id === programmeId ? { ...p, active: !p.active } : p)),
    }));
  };

  const addToPool = (amount: number) => {
    commit((prev) => ({ ...prev, pool: prev.pool + Math.max(0, amount) }));
  };

  const chipIn = (amount: number) => {
    commit((prev) => ({ ...prev, contributed: prev.contributed + Math.max(0, amount) }));
  };

  const createMealListing: WarmShiftStore["createMealListing"] = (input) => {
    if (!session || session.role !== "RESTAURANT") return { ok: false, error: "Kitchen access required." };
    const kitchen = domainRef.current.kitchenPartners.find((k) => k.ownerUserId === session.id);
    if (!kitchen || kitchen.approvalStatus !== "APPROVED") {
      return { ok: false, error: "Your kitchen must be approved by Admin before publishing meal listings." };
    }
    if (!input.foodSafetyConfirmed) {
      return { ok: false, error: "Confirm food handling and preparation safety before publishing." };
    }
    const now = new Date().toISOString();
    const batchId = `FP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(10 + Math.random() * 89)}`;
    const batch: FoodBatch = {
      id: batchId,
      kitchenId: kitchen.id,
      kitchenName: kitchen.name,
      foodDescription: input.description.trim() || input.title.trim(),
      quantity: input.totalSlots,
      remainingQuantity: input.totalSlots,
      preparedAt: input.preparedAt,
      safeConsumeBy: input.safeConsumeBy,
      dietaryInfo: input.dietaryInfo.trim() || "Freshly prepared",
      allergens: input.allergens.trim() || "None declared",
      handlingRequirements: input.handlingRequirements.trim() || "Keep hot & sealed",
      foodSafetyConfirmed: true,
      channel: "MARKETPLACE",
      status: "ACTIVE",
      createdAt: now,
    };
    const listing: MealListing = {
      id: uid("LST"),
      kitchenId: kitchen.id,
      kitchenName: kitchen.name,
      area: kitchen.area,
      distance: kitchen.distance,
      title: input.title.trim(),
      description: input.description.trim(),
      price: input.price,
      subsidisedPrice: input.subsidisedPrice,
      pickupWindow: input.pickupWindow.trim() || kitchen.operatingHours,
      totalSlots: input.totalSlots,
      batchId,
      listingType: "SPONSORED_MEAL",
      active: true,
      createdAt: now,
    };
    commit((prev) => ({
      ...prev,
      foodBatches: [batch, ...prev.foodBatches],
      mealListings: [listing, ...prev.mealListings],
      auditLogs: [
        makeAuditLog({
          actorId: session.id,
          actorName: session.fullName,
          actorRole: "RESTAURANT",
          action: "CREATE_MEAL_LISTING",
          targetType: "MealListing",
          targetId: listing.id,
          detail: `Published ${listing.title} (${listing.totalSlots} slots) linked to FoodPass ${batchId}`,
        }),
        ...prev.auditLogs,
      ],
    }));
    return { ok: true };
  };

  const scanToken: WarmShiftStore["scanToken"] = (rawToken, explicitKitchenName) => {
    const current = domainRef.current;
    const ownKitchen =
      session?.role === "RESTAURANT"
        ? current.kitchenPartners.find((k) => k.ownerUserId === session.id)
        : undefined;
    const targetKitchenName = explicitKitchenName || ownKitchen?.name || "";
    if (!targetKitchenName) return "unknown";

    const rState = toRuleState(current);
    const out = rules.scan(rState, rawToken, targetKitchenName, stamp());
    if (out.result !== "redeemed") {
      commit((prev) => ({ ...prev, log: out.state.log }));
      return out.result;
    }

    const token = rules.normaliseCode(rawToken);
    const redeemedRes = out.state.reservations.find((r) => r.token === token);
    const newestLedger = out.state.ledger[0];
    const now = new Date().toISOString();

    const settlement: RestaurantSettlement = {
      id: uid("STL"),
      token,
      kitchenId: ownKitchen?.id ?? redeemedRes?.kitchen ?? "k1",
      kitchenName: targetKitchenName,
      meal: newestLedger?.meal ?? "Sponsored Night Meal",
      amount: newestLedger?.amount ?? MEAL_PRICE,
      status: "PENDING",
      createdAt: now,
    };

    const qrRedemption: QRRedemption = {
      id: uid("QRR"),
      reservationId: redeemedRes?.id ?? "",
      token,
      kitchenId: ownKitchen?.id ?? "",
      kitchenName: targetKitchenName,
      workerId: redeemedRes?.workerId ?? "",
      workerName: redeemedRes?.worker ?? "",
      amountPayable: settlement.amount,
      redeemedAt: now,
      redeemedByUserId: session?.id ?? "system",
    };

    commit((prev) => ({
      ...prev,
      reservations: out.state.reservations,
      ledger: out.state.ledger,
      log: out.state.log,
      settlements: [settlement, ...prev.settlements],
      qrRedemptions: [qrRedemption, ...prev.qrRedemptions],
      shiftSessions: prev.shiftSessions.map((s) =>
        s.workerId === redeemedRes?.workerId && s.active
          ? { ...s, mealsRedeemedThisShift: s.mealsRedeemedThisShift + 1 }
          : s,
      ),
    }));
    return "redeemed";
  };

  const settleKitchen = (kitchenName?: string) => {
    const current = domainRef.current;
    const rState = toRuleState(current);
    const next = rules.settle(rState, kitchenName);
    const now = new Date().toISOString();
    commit((prev) => ({
      ...prev,
      ledger: next.ledger,
      settlements: prev.settlements.map((s) =>
        s.status === "PENDING" && (kitchenName === undefined || s.kitchenName === kitchenName)
          ? { ...s, status: "SETTLED", settledAt: now }
          : s,
      ),
      auditLogs: [
        makeAuditLog({
          actorId: session?.id ?? "system",
          actorName: session?.fullName ?? "Settlement",
          actorRole: session?.role ?? "SYSTEM",
          action: "SETTLE_LEDGER",
          targetType: "RestaurantSettlement",
          targetId: kitchenName ?? "ALL",
          detail: `Settled pending kitchen invoices for ${kitchenName ?? "all kitchens"}`,
        }),
        ...prev.auditLogs,
      ],
    }));
  };

  const releaseBatchToMealLoopAction: WarmShiftStore["releaseBatchToMealLoop"] = (batchId, foodSafetyConfirmed) => {
    if (!session || session.role !== "RESTAURANT") return { ok: false, error: "Kitchen access required." };
    const batch = domainRef.current.foodBatches.find((b) => b.id === batchId);
    if (!batch) return { ok: false, error: "Food batch not found." };
    const out = releaseBatchToMealLoop(batch, foodSafetyConfirmed, new Date().toISOString());
    if (!out.ok) return out;

    commit((prev) => ({
      ...prev,
      foodBatches: prev.foodBatches.map((b) => (b.id === batchId ? out.data : b)),
      log: appendLog(prev, "MEALLOOP", batchId, `${batch.kitchenName} released ${batch.remainingQuantity} portions to MealLoop`),
      auditLogs: [
        makeAuditLog({
          actorId: session.id,
          actorName: session.fullName,
          actorRole: "RESTAURANT",
          action: "RELEASE_MEALLOOP_BATCH",
          targetType: "FoodBatch",
          targetId: batchId,
          detail: `Released ${batch.remainingQuantity} portions of ${batch.foodDescription}`,
        }),
        ...prev.auditLogs,
      ],
    }));
    return { ok: true };
  };

  const createSurplusBatch: WarmShiftStore["createSurplusBatch"] = (input) => {
    if (!session || session.role !== "RESTAURANT") return { ok: false, error: "Kitchen access required." };
    const kitchen = domainRef.current.kitchenPartners.find((k) => k.ownerUserId === session.id);
    if (!kitchen || kitchen.approvalStatus !== "APPROVED") {
      return { ok: false, error: "Approved kitchen required to release surplus food." };
    }
    if (!input.foodSafetyConfirmed) {
      return { ok: false, error: "You must explicitly confirm food handling and preparation safety." };
    }
    const now = new Date().toISOString();
    const batchId = `FP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-ML${Math.floor(10 + Math.random() * 89)}`;
    const draft: FoodBatch = {
      id: batchId,
      kitchenId: kitchen.id,
      kitchenName: kitchen.name,
      foodDescription: input.foodDescription.trim(),
      quantity: input.quantity,
      remainingQuantity: input.quantity,
      preparedAt: input.preparedAt,
      safeConsumeBy: input.safeConsumeBy,
      dietaryInfo: input.dietaryInfo.trim() || "Vegetarian",
      allergens: input.allergens.trim() || "None declared",
      handlingRequirements: input.handlingRequirements.trim() || "Keep insulated & sealed",
      foodSafetyConfirmed: true,
      channel: "MEALLOOP_SURPLUS",
      status: "RELEASED",
      createdAt: now,
      releasedAt: now,
    };
    const checked = releaseBatchToMealLoop(draft, input.foodSafetyConfirmed, now);
    if (!checked.ok) return checked;

    commit((prev) => ({
      ...prev,
      foodBatches: [checked.data, ...prev.foodBatches],
      log: appendLog(prev, "MEALLOOP", batchId, `${kitchen.name} released ${input.quantity} surplus portions`),
    }));
    return { ok: true };
  };

  const reserveSurplus: WarmShiftStore["reserveSurplus"] = (batchId, quantity) => {
    if (!session || session.role !== "COMMUNITY_PARTNER") {
      return { ok: false, error: "Community partner access required." };
    }
    const partner = domainRef.current.communityPartners.find((cp) => cp.ownerUserId === session.id);
    if (!partner) return { ok: false, error: "Community partner profile not found." };
    const batch = domainRef.current.foodBatches.find((b) => b.id === batchId);
    if (!batch) return { ok: false, error: "Food batch not found." };

    const out = reserveSurplusForPartner(batch, partner, quantity, new Date().toISOString());
    if (!out.ok) return out;

    commit((prev) => ({
      ...prev,
      foodBatches: prev.foodBatches.map((b) => (b.id === batchId ? out.data.batch : b)),
      donationReservations: [out.data.reservation, ...prev.donationReservations],
      log: appendLog(prev, "MEALLOOP", batchId, `${partner.name} reserved ${quantity} surplus portions`),
    }));
    return { ok: true };
  };

  const confirmSurplusPickup: WarmShiftStore["confirmSurplusPickup"] = (donationReservationId) => {
    if (!session) return { ok: false, error: "Authentication required." };
    const res = domainRef.current.donationReservations.find((r) => r.id === donationReservationId);
    if (!res) return { ok: false, error: "Donation reservation not found." };

    const out = confirmPickupForReservation(res, session.fullName, new Date().toISOString());
    if (!out.ok) return out;

    commit((prev) => ({
      ...prev,
      donationReservations: prev.donationReservations.map((r) =>
        r.id === donationReservationId ? out.data.reservation : r,
      ),
      foodHandoffs: [out.data.handoff, ...prev.foodHandoffs],
      log: appendLog(prev, "MEALLOOP", res.batchId, `Pickup confirmed for ${res.partnerName} (${res.quantityReserved} portions)`),
    }));
    return { ok: true };
  };

  const acknowledgeSurplusReceipt: WarmShiftStore["acknowledgeSurplusReceipt"] = (
    donationReservationId,
    actualQuantityReceived,
    conditionNotes,
  ) => {
    if (!session || session.role !== "COMMUNITY_PARTNER") {
      return { ok: false, error: "Community partner access required." };
    }
    const res = domainRef.current.donationReservations.find((r) => r.id === donationReservationId);
    if (!res) return { ok: false, error: "Donation reservation not found." };
    const now = new Date().toISOString();
    const existingHandoff: FoodHandoff = domainRef.current.foodHandoffs.find(
      (h) => h.donationReservationId === donationReservationId,
    ) ?? {
      id: uid("HND"),
      donationReservationId,
      batchId: res.batchId,
      kitchenId: res.kitchenId,
      kitchenName: res.kitchenName,
      partnerId: res.partnerId,
      partnerName: res.partnerName,
      quantityReserved: res.quantityReserved,
      pickedUpAt: now,
    };

    const out = acknowledgeHandoffReceipt(
      res,
      existingHandoff,
      actualQuantityReceived,
      conditionNotes,
      session.fullName,
      now,
    );
    if (!out.ok) return out;

    const handoffExists = domainRef.current.foodHandoffs.some(
      (h) => h.donationReservationId === donationReservationId,
    );

    commit((prev) => ({
      ...prev,
      donationReservations: prev.donationReservations.map((r) =>
        r.id === donationReservationId ? out.data.reservation : r,
      ),
      foodHandoffs: handoffExists
        ? prev.foodHandoffs.map((h) =>
            h.donationReservationId === donationReservationId ? out.data.handoff : h,
          )
        : [out.data.handoff, ...prev.foodHandoffs],
      foodBatches: prev.foodBatches.map((b) =>
        b.id === res.batchId && b.remainingQuantity === 0 ? { ...b, status: "COLLECTED" } : b,
      ),
      log: appendLog(
        prev,
        "MEALLOOP",
        res.batchId,
        `${res.partnerName} acknowledged ${actualQuantityReceived} portions received`,
      ),
    }));
    return { ok: true };
  };

  const adminReviewOrganisation: WarmShiftStore["adminReviewOrganisation"] = async (orgId, status, reason) => {
    if (!session || session.role !== "ADMIN") return { ok: false, error: "Admin access required." };
    const org = domainRef.current.organisations.find((o) => o.id === orgId);
    if (!org) return { ok: false, error: "Organisation not found." };
    const now = new Date().toISOString();

    await auth.updateUserStatuses(org.ownerUserId, { approvalStatus: status });
    commit((prev) => ({
      ...prev,
      organisations: prev.organisations.map((o) =>
        o.id === orgId ? { ...o, approvalStatus: status, rejectionReason: reason, updatedAt: now } : o,
      ),
      auditLogs: [
        makeAuditLog({
          actorId: session.id,
          actorName: session.fullName,
          actorRole: "ADMIN",
          action: `ADMIN_ORG_${status}`,
          targetType: "Organisation",
          targetId: orgId,
          detail: `${org.name} set to ${status}${reason ? ` · ${reason}` : ""}`,
        }),
        ...prev.auditLogs,
      ],
      log: appendLog(prev, status === "APPROVED" ? "APPROVED" : "REJECTED", "", `${org.name} · ${status}`),
    }));
    await refreshAuth();
    return { ok: true };
  };

  const adminReviewKitchen: WarmShiftStore["adminReviewKitchen"] = async (kitchenId, status, reason) => {
    if (!session || session.role !== "ADMIN") return { ok: false, error: "Admin access required." };
    const kitchen = domainRef.current.kitchenPartners.find((k) => k.id === kitchenId);
    if (!kitchen) return { ok: false, error: "Kitchen not found." };
    const now = new Date().toISOString();

    await auth.updateUserStatuses(kitchen.ownerUserId, { approvalStatus: status });
    commit((prev) => ({
      ...prev,
      kitchenPartners: prev.kitchenPartners.map((k) =>
        k.id === kitchenId ? { ...k, approvalStatus: status, rejectionReason: reason, updatedAt: now } : k,
      ),
      auditLogs: [
        makeAuditLog({
          actorId: session.id,
          actorName: session.fullName,
          actorRole: "ADMIN",
          action: `ADMIN_KITCHEN_${status}`,
          targetType: "KitchenPartner",
          targetId: kitchenId,
          detail: `${kitchen.name} set to ${status}${reason ? ` · ${reason}` : ""}`,
        }),
        ...prev.auditLogs,
      ],
      log: appendLog(prev, status === "APPROVED" ? "APPROVED" : "REJECTED", "", `${kitchen.name} · ${status}`),
    }));
    await refreshAuth();
    return { ok: true };
  };

  const adminReviewCommunityPartner: WarmShiftStore["adminReviewCommunityPartner"] = async (
    partnerId,
    status,
    reason,
  ) => {
    if (!session || session.role !== "ADMIN") return { ok: false, error: "Admin access required." };
    const partner = domainRef.current.communityPartners.find((cp) => cp.id === partnerId);
    if (!partner) return { ok: false, error: "Community partner not found." };
    const now = new Date().toISOString();

    await auth.updateUserStatuses(partner.ownerUserId, { approvalStatus: status });
    commit((prev) => ({
      ...prev,
      communityPartners: prev.communityPartners.map((cp) =>
        cp.id === partnerId ? { ...cp, approvalStatus: status, rejectionReason: reason, updatedAt: now } : cp,
      ),
      auditLogs: [
        makeAuditLog({
          actorId: session.id,
          actorName: session.fullName,
          actorRole: "ADMIN",
          action: `ADMIN_PARTNER_${status}`,
          targetType: "CommunityPartner",
          targetId: partnerId,
          detail: `${partner.name} set to ${status}${reason ? ` · ${reason}` : ""}`,
        }),
        ...prev.auditLogs,
      ],
      log: appendLog(prev, status === "APPROVED" ? "APPROVED" : "REJECTED", "", `${partner.name} · ${status}`),
    }));
    await refreshAuth();
    return { ok: true };
  };

  const adminSetAccountStatus: WarmShiftStore["adminSetAccountStatus"] = async (userId, status) => {
    if (!session || session.role !== "ADMIN") return { ok: false, error: "Admin access required." };
    const updated = await auth.updateUserStatuses(userId, { accountStatus: status });
    if (!updated) return { ok: false, error: "User not found." };
    commit((prev) => ({
      ...prev,
      auditLogs: [
        makeAuditLog({
          actorId: session.id,
          actorName: session.fullName,
          actorRole: "ADMIN",
          action: `SET_ACCOUNT_${status}`,
          targetType: "User",
          targetId: userId,
          detail: `${updated.fullName} (${updated.role}) account status changed to ${status}`,
        }),
        ...prev.auditLogs,
      ],
      log: appendLog(prev, status === "ACTIVE" ? "APPROVED" : "SUSPENDED", "", `${updated.fullName} · ${status}`),
    }));
    await refreshAuth();
    return { ok: true };
  };

  const adminProvisionAccount: WarmShiftStore["adminProvisionAccount"] = async (input) => {
    const res = await auth.createAdminAccount(session, input);
    if (res.ok && session) {
      commit((prev) => ({
        ...prev,
        auditLogs: [
          makeAuditLog({
            actorId: session.id,
            actorName: session.fullName,
            actorRole: "ADMIN",
            action: "PROVISION_ADMIN",
            targetType: "User",
            targetId: res.user.id,
            detail: `Provisioned private admin account for ${res.user.email}`,
          }),
          ...prev.auditLogs,
        ],
      }));
      await refreshAuth();
    }
    return res;
  };

  const resubmitPartnerApplication: WarmShiftStore["resubmitPartnerApplication"] = async (note) => {
    if (!session) return { ok: false, error: "Sign in required." };
    const now = new Date().toISOString();
    await auth.updateUserStatuses(session.id, { approvalStatus: "PENDING_APPROVAL" });
    commit((prev) => ({
      ...prev,
      organisations: prev.organisations.map((o) =>
        o.ownerUserId === session.id
          ? {
              ...o,
              approvalStatus: "PENDING_APPROVAL",
              rejectionReason: undefined,
              supportingDetails: note.trim() ? `${o.supportingDetails} · Update: ${note.trim()}` : o.supportingDetails,
              updatedAt: now,
            }
          : o,
      ),
      kitchenPartners: prev.kitchenPartners.map((k) =>
        k.ownerUserId === session.id
          ? {
              ...k,
              approvalStatus: "PENDING_APPROVAL",
              rejectionReason: undefined,
              supportingInfo: note.trim() ? `${k.supportingInfo} · Update: ${note.trim()}` : k.supportingInfo,
              updatedAt: now,
            }
          : k,
      ),
      communityPartners: prev.communityPartners.map((cp) =>
        cp.ownerUserId === session.id
          ? {
              ...cp,
              approvalStatus: "PENDING_APPROVAL",
              rejectionReason: undefined,
              registrationDetails: note.trim()
                ? `${cp.registrationDetails} · Update: ${note.trim()}`
                : cp.registrationDetails,
              updatedAt: now,
            }
          : cp,
      ),
    }));
    await refreshAuth();
    return { ok: true };
  };

  const markNotificationRead = (id: string) => {
    commit((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  return (
    <WarmShiftContext.Provider
      value={{
        ...domain,
        session,
        authReady,
        kicked,
        users,
        signIn,
        signUpWorker,
        signUpSponsor,
        signUpKitchen,
        signUpCommunityPartner,
        signOut,
        refreshAuth,
        submitVerification,
        addGigPlatform,
        appealVerification,
        sponsorReviewWorker,
        sponsorClaimUnlinkedRequest,
        sponsorAddMember,
        acceptInvitation,
        partnerConfirmWorker,
        adminReviewVerification,
        createWorkShift,
        activateShift,
        endShift,
        reserveMeal,
        cancelReservation,
        addProgramme,
        toggleProgramme,
        addToPool,
        chipIn,
        createMealListing,
        scanToken,
        settleKitchen,
        releaseBatchToMealLoop: releaseBatchToMealLoopAction,
        createSurplusBatch,
        reserveSurplus,
        confirmSurplusPickup,
        acknowledgeSurplusReceipt,
        adminReviewOrganisation,
        adminReviewKitchen,
        adminReviewCommunityPartner,
        adminSetAccountStatus,
        adminProvisionAccount,
        resubmitPartnerApplication,
        markNotificationRead,
      }}
    >
      {children}
    </WarmShiftContext.Provider>
  );
}

export function useWarmShift() {
  const store = useContext(WarmShiftContext);
  if (!store) throw new Error("useWarmShift must be used inside WarmShiftProvider");
  return store;
}

export const EmberProvider = WarmShiftProvider;
export const useEmber = useWarmShift;