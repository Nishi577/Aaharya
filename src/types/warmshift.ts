export type Role = "WORKER" | "SPONSOR" | "RESTAURANT" | "COMMUNITY_PARTNER" | "ADMIN";

export type AccountStatus = "ACTIVE" | "SUSPENDED" | "DISABLED";

export type ContactStatus = "UNVERIFIED" | "VERIFIED";

export type ApprovalStatus =
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "NEEDS_EVIDENCE"
  | "SUSPENDED";

export type WorkerVerificationStatus =
  | "NOT_SUBMITTED"
  | "PENDING_EMPLOYER_APPROVAL"
  | "PENDING_PARTNER_APPROVAL"
  | "PENDING_ADMIN_REVIEW"
  | "VERIFIED"
  | "REJECTED"
  | "EXPIRED"
  | "SUSPENDED";

export type VerificationPathway = "EMPLOYER" | "GIG_PLATFORM" | "COMMUNITY";

export type GigPlatformName = "Swiggy" | "Zomato" | "Blinkit" | "Zepto" | "Other";

export type PassStatus = "ACTIVE" | "REDEEMED" | "RESERVED" | "EXPIRED";
export type ReservationStatus = "RESERVED" | "REDEEMED" | "EXPIRED" | "CANCELLED";
export type Funding = "SPONSORED" | "COMMUNITY" | "SUBSIDISED" | "PAID";

export type LogType =
  | "RESERVED"
  | "REDEEMED"
  | "EXPIRED"
  | "REJECTED"
  | "RESTORED"
  | "LOGIN"
  | "LOGOUT"
  | "REGISTER"
  | "APPROVED"
  | "SUSPENDED"
  | "SHIFT"
  | "MEALLOOP"
  | "ADMIN";

export type User = {
  id: string;
  role: Role;
  accountStatus: AccountStatus;
  contactStatus: ContactStatus;
  /** Used for SPONSOR, RESTAURANT, COMMUNITY_PARTNER; ADMIN/WORKER default to APPROVED/NOT_APPLICABLE semantics. */
  approvalStatus: ApprovalStatus;
  fullName: string;
  email: string;
  mobile: string;
  password: string;
  orgName: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
};

export type PublicUser = Omit<User, "password">;

export type GigPlatformLink = {
  id: string;
  platform: GigPlatformName;
  platformWorkerId: string;
  registeredMobile: string;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  addedAt: string;
};

export type WorkerProfile = {
  userId: string;
  workerCode: string;
  fullName: string;
  workCategory: string;
  designation?: string | undefined;
  shiftTiming?: string | undefined;
  preferredMethod: VerificationPathway;
  post: string;
  employeeId: string;
  organisationId: string;
  organisationName: string;
  communityPartnerId: string;
  communityPartnerName: string;
  linkedPlatforms: GigPlatformLink[];
  verificationStatus: WorkerVerificationStatus;
  credits: number;
  monthlyAllocation: number;
  updatedAt: string;
};

export type WorkerVerification = {
  id: string;
  workerId: string;
  workerName: string;
  workerEmail: string;
  workerMobile: string;
  workCategory: string;
  designation?: string | undefined;
  requestedShift?: string | undefined;
  pathway: VerificationPathway;
  targetOrganisationId?: string | undefined;
  targetOrganisationName?: string | undefined;
  unlinkedOrganisation?: boolean | undefined;
  employeeId?: string | undefined;
  staffingAgencyName?: string | undefined;
  targetPartnerId?: string | undefined;
  targetPartnerName?: string | undefined;
  platformLinks?: GigPlatformLink[] | undefined;
  summaryNote: string;
  status: WorkerVerificationStatus;
  employerConfirmed: boolean;
  partnerConfirmed: boolean;
  adminReviewNote?: string | undefined;
  rejectionReason?: string | undefined;
  submittedAt: string;
  updatedAt: string;
  reviewedAt?: string | undefined;
  reviewedBy?: string | undefined;
};

export type VerificationEvidence = {
  id: string;
  verificationId: string;
  workerId: string;
  label: string;
  fileName: string;
  mimeType: string;
  dataUrl: string;
  note: string;
  uploadedAt: string;
};

export type Organisation = {
  id: string;
  ownerUserId: string;
  name: string;
  category: string;
  isStaffingAgency: boolean;
  contactPerson: string;
  email: string;
  mobile: string;
  address: string;
  location: string;
  supportingDetails: string;
  documentName?: string | undefined;
  approvalStatus: ApprovalStatus;
  rejectionReason?: string | undefined;
  createdAt: string;
  updatedAt: string;
};

export type OrganisationMember = {
  id: string;
  organisationId: string;
  workerId?: string | undefined;
  workerName: string;
  workerEmail: string;
  workerMobile: string;
  employeeId: string;
  workCategory: string;
  designation?: string | undefined;
  shiftTiming?: string | undefined;
  post: string;
  status: "ACTIVE" | "PENDING" | "SUSPENDED" | "INVITED";
  addedBy: string;
  addedAt: string;
};

export type WorkerInvitation = {
  id: string;
  organisationId: string;
  organisationName: string;
  workerName: string;
  workerEmail: string;
  workerMobile: string;
  employeeId: string;
  workCategory: string;
  designation: string;
  shiftTiming: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  invitedBy: string;
  invitedAt: string;
};

export type WorkShift = {
  id: string;
  organisationId: string;
  title: string;
  workCategory: string;
  shiftWindow: string;
  activationCode: string;
  date: string;
  active: boolean;
  createdAt: string;
};

export type ShiftSession = {
  id: string;
  workerId: string;
  pathway: VerificationPathway;
  organisationId?: string | undefined;
  shiftId?: string | undefined;
  activationCodeUsed?: string | undefined;
  partnerConfirmedBy?: string | undefined;
  activityNote?: string | undefined;
  evidenceName?: string | undefined;
  startedAt: number;
  expiresAt: number;
  active: boolean;
  mealsRedeemedThisShift: number;
};

export type WorkerPass = {
  id: string;
  workerId: string;
  uniqueWorkerId: string;
  workerName: string;
  verificationMethod: VerificationPathway;
  verificationSource: string;
  workCategory: string;
  qrCredential: string;
  issuedAt: string;
  status: "ACTIVE" | "SUSPENDED" | "EXPIRED";
};

export type SponsorProgramme = {
  id: string;
  organisationId: string;
  organisationName: string;
  name: string;
  group: string;
  eligibleCategories: string[];
  allowedHoursStart: string;
  allowedHoursEnd: string;
  maxMealsPerShift: number;
  eligibleWorkerIds: string[];
  expiryDate: string;
  mealsAllocated: number;
  capPerMeal: number;
  active: boolean;
  createdAt: string;
};

export type CreditTransaction = {
  id: string;
  workerId: string;
  organisationId?: string | undefined;
  programmeId?: string | undefined;
  delta: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
};

export type KitchenPartner = {
  id: string;
  ownerUserId: string;
  name: string;
  ownerName: string;
  category: string;
  email: string;
  mobile: string;
  address: string;
  area: string;
  distance: string;
  operatingHours: string;
  fssaiNumber: string;
  supportingInfo: string;
  slotsPerNight: number;
  approvalStatus: ApprovalStatus;
  rejectionReason?: string | undefined;
  createdAt: string;
  updatedAt: string;
};

export type MealListing = {
  id: string;
  kitchenId: string;
  kitchenName: string;
  area: string;
  distance: string;
  title: string;
  description: string;
  price: number;
  subsidisedPrice: number;
  pickupWindow: string;
  totalSlots: number;
  batchId: string;
  listingType: "SPONSORED_MEAL" | "DISCOUNTED_SURPLUS";
  active: boolean;
  createdAt: string;
};

export type FoodBatch = {
  id: string;
  kitchenId: string;
  kitchenName: string;
  foodDescription: string;
  quantity: number;
  remainingQuantity: number;
  preparedAt: string;
  safeConsumeBy: string;
  dietaryInfo: string;
  allergens: string;
  handlingRequirements: string;
  foodSafetyConfirmed: boolean;
  channel: "MARKETPLACE" | "MEALLOOP_SURPLUS";
  status: "ACTIVE" | "RELEASED" | "RESERVED" | "COLLECTED" | "EXPIRED";
  createdAt: string;
  releasedAt?: string;
};

export type MealReservation = {
  id: string;
  token: string;
  workerId: string;
  workerName: string;
  sponsorId: string;
  sponsorName: string;
  programmeId?: string;
  kitchenId: string;
  kitchenName: string;
  listingId?: string;
  batchId?: string;
  funding: Funding;
  workerPays: number;
  status: ReservationStatus;
  date: string;
  expiresAt: number | null;
  redeemedTime: string | null;
  createdAt: string;
};

export type QRRedemption = {
  id: string;
  reservationId: string;
  token: string;
  kitchenId: string;
  kitchenName: string;
  workerId: string;
  workerName: string;
  amountPayable: number;
  redeemedAt: string;
  redeemedByUserId: string;
};

export type RestaurantSettlement = {
  id: string;
  token: string;
  kitchenId: string;
  kitchenName: string;
  meal: string;
  amount: number;
  status: "PENDING" | "SETTLED";
  createdAt: string;
  settledAt?: string;
};

export type CommunityPartner = {
  id: string;
  ownerUserId: string;
  name: string;
  registrationDetails: string;
  contactPerson: string;
  email: string;
  mobile: string;
  address: string;
  operatingRegion: string;
  receivingCapacity: number;
  acceptedCategories: string[];
  supportingDocName?: string | undefined;
  approvalStatus: ApprovalStatus;
  rejectionReason?: string | undefined;
  createdAt: string;
  updatedAt: string;
};

export type DonationReservation = {
  id: string;
  batchId: string;
  kitchenId: string;
  kitchenName: string;
  partnerId: string;
  partnerName: string;
  quantityReserved: number;
  status: "RESERVED" | "PICKUP_CONFIRMED" | "COMPLETED" | "CANCELLED";
  reservedAt: string;
};

export type FoodHandoff = {
  id: string;
  donationReservationId: string;
  batchId: string;
  kitchenId: string;
  kitchenName: string;
  partnerId: string;
  partnerName: string;
  quantityReserved: number;
  actualQuantityReceived?: number;
  conditionNotes?: string;
  pickedUpAt?: string;
  acknowledgedAt?: string;
  handedOverBy?: string;
  receivedBy?: string;
};

export type NotificationItem = {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  link?: string;
};

export type AuditLog = {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: Role | "SYSTEM";
  action: string;
  targetType: string;
  targetId: string;
  detail: string;
  timestamp: string;
};

export type LogEvent = {
  id: string;
  type: LogType;
  token: string;
  time: string;
  detail: string;
};
