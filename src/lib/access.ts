import type {
  AccountStatus,
  ApprovalStatus,
  ContactStatus,
  Role,
  WorkerVerificationStatus,
} from "@/types/warmshift";

export type Session = {
  id: string;
  role: Role;
  accountStatus: AccountStatus;
  contactStatus: ContactStatus;
  approvalStatus: ApprovalStatus;
  workerVerificationStatus?: WorkerVerificationStatus | undefined;
  fullName: string;
  orgName: string;
  email: string;
  expiresAt: number;
};

export const DASHBOARD: Record<Role, string> = {
  WORKER: "/worker/dashboard",
  SPONSOR: "/sponsor/dashboard",
  RESTAURANT: "/kitchen/dashboard",
  COMMUNITY_PARTNER: "/community/dashboard",
  ADMIN: "/admin/dashboard",
};

export type AppPath =
  | "/auth/login"
  | "/auth/signup"
  | "/auth/forgot-password"
  | "/onboarding"
  | "/verification"
  | "/worker/dashboard"
  | "/worker/meals"
  | "/worker/pass"
  | "/worker/history"
  | "/sponsor/dashboard"
  | "/sponsor/workers"
  | "/sponsor/programmes"
  | "/sponsor/reports"
  | "/kitchen/dashboard"
  | "/kitchen/listings"
  | "/kitchen/redemptions"
  | "/kitchen/earnings"
  | "/community/dashboard"
  | "/community/collections"
  | "/admin/dashboard"
  | "/admin/verifications"
  | "/admin/organisations"
  | "/admin/partners"
  | "/admin/transactions"
  | "/admin/reports";

export const isDisabled = (status: AccountStatus) => status === "SUSPENDED" || status === "DISABLED";

export function isSessionExpired(session: Pick<Session, "expiresAt"> | null, now = Date.now()): boolean {
  if (!session) return true;
  return session.expiresAt <= now;
}

/** Where a signed-in user belongs right now based on actual stored role and status. */
export function destinationFor(session: Session | null, now = Date.now()): AppPath {
  if (!session || isDisabled(session.accountStatus) || isSessionExpired(session, now)) {
    return "/auth/login";
  }
  if (session.role === "ADMIN") {
    return "/admin/dashboard";
  }
  if (session.role === "WORKER") {
    return "/worker/dashboard";
  }
  if (session.approvalStatus !== "APPROVED") {
    return "/verification";
  }
  return DASHBOARD[session.role] as AppPath;
}

export type GuardOptions = {
  /** Operational dashboards for partners can opt out of approval check; workers always access their dashboard. */
  requireVerifiedOrApproved?: boolean | undefined;
  allowUnverifiedContact?: boolean | undefined;
  now?: number | undefined;
};

/** Route guard: protects all role dashboards and workflow pages against direct URL access. */
export function guard(
  session: Session | null,
  allowed: Role | readonly Role[],
  options: GuardOptions = {},
): { allow: true } | { allow: false; to: AppPath } {
  const now = options.now ?? Date.now();
  const allowedRoles = Array.isArray(allowed) ? allowed : [allowed];

  if (!session || isDisabled(session.accountStatus) || isSessionExpired(session, now)) {
    return { allow: false, to: "/auth/login" };
  }

  if (!allowedRoles.includes(session.role)) {
    return { allow: false, to: destinationFor(session, now) };
  }

  const requireApproved = options.requireVerifiedOrApproved ?? true;
  if (requireApproved) {
    if (
      (session.role === "SPONSOR" || session.role === "RESTAURANT" || session.role === "COMMUNITY_PARTNER") &&
      session.approvalStatus !== "APPROVED"
    ) {
      return { allow: false, to: "/verification" };
    }
  }

  return { allow: true };
}

export function verifierFor(role: Role, orgName?: string): string {
  if (role === "WORKER") return orgName || "ShiftProof Review";
  return "Aaharya Admin";
}

/** Lower-cased email, or a 10-digit Indian mobile without spaces or +91. */
export function normaliseIdentifier(raw: string): string {
  const v = raw.trim().toLowerCase();
  if (v.includes("@")) return v;
  const digits = v.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
}

export const validMobile = (v: string) => /^[6-9]\d{9}$/.test(normaliseIdentifier(v));
export const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const validFssai = (v: string) => /^\d{14}$/.test(v.trim());

export type PasswordValidation = {
  valid: boolean;
  checks: {
    minLength: boolean;
    hasLetter: boolean;
    hasNumber: boolean;
  };
  message: string;
};

export function validatePassword(password: string): PasswordValidation {
  const minLength = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const valid = minLength && hasLetter && hasNumber;
  let message = "";
  if (!minLength) message = "Password must be at least 8 characters.";
  else if (!hasLetter) message = "Password must include at least one letter.";
  else if (!hasNumber) message = "Password must include at least one number.";
  return { valid, checks: { minLength, hasLetter, hasNumber }, message };
}

export const validPassword = (v: string) => validatePassword(v).valid;

export const WORKER_CATEGORIES = [
  "Security Guard",
  "Delivery Partner",
  "Hospital Support Staff",
  "Housekeeping Employee",
  "Warehouse Worker",
  "Mall / Facility Staff",
  "Factory Worker",
  "Independent Waste Collector",
  "Street Vendor",
  "Other Night-Shift Worker",
] as const;

export const ORGANISATION_CATEGORIES = [
  "Apartment Association",
  "Hospital",
  "Company",
  "Mall",
  "Hotel",
  "Factory",
  "Security Agency",
  "Contract Staffing Agency",
  "Other",
] as const;

export const KITCHEN_CATEGORIES = [
  "Tiffin / Community Kitchen",
  "Local Restaurant",
  "Café / Bakery",
  "Cloud Kitchen",
  "Canteen",
] as const;

export const ACCEPTED_FOOD_CATEGORIES = [
  "Cooked Hot Meals",
  "Staple Grains & Dal",
  "Rotis & Breads",
  "Packaged Meals",
  "Dry Rations",
] as const;

export const GIG_PLATFORMS = ["Swiggy", "Zomato", "Blinkit", "Zepto", "Other"] as const;