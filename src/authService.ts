import {
  normaliseIdentifier,
  validEmail,
  validFssai,
  validMobile,
  validatePassword,
  type Session,
} from "@/lib/access";
import type {
  AccountStatus,
  ApprovalStatus,
  ContactStatus,
  PublicUser,
  Role,
  User,
  VerificationPathway,
  WorkerVerificationStatus,
} from "@/types/warmshift";

const USERS_KEY = "aaharya.users.v1";
const SESSION_KEY = "aaharya.session.v1";
const DEV_RESET_CODES_KEY = "aaharya.dev_reset_codes.v1";
const WORKER_STATUS_CACHE_KEY = "aaharya.worker_statuses.v1";

const DELAY = import.meta.env.MODE === "test" ? 0 : 250;
const wait = () => new Promise<void>((resolve) => setTimeout(resolve, DELAY));

const REMEMBER_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const SESSION_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours

export type AuthErrorCode =
  | "invalid-credentials"
  | "account-suspended"
  | "account-disabled"
  | "duplicate-email"
  | "duplicate-mobile"
  | "validation"
  | "not-found"
  | "invalid-code"
  | "unauthorized";

export type AuthResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; error: AuthErrorCode; message: string };

type StoredSessionToken = {
  userId: string;
  expiresAt: number;
};

const hasStorage = () => typeof window !== "undefined";

/**
 * Private administrative bootstrap record (not exposed in public UI or signup).
 * In Phase 2 this file is swapped to AWS Cognito user pools + groups.
 */
const PRIVATE_ADMIN_SEED: User = {
  id: "u-admin-root",
  role: "ADMIN",
  accountStatus: "ACTIVE",
  contactStatus: "VERIFIED",
  approvalStatus: "APPROVED",
  fullName: "Aaharya Operations Admin",
  email: "ops-admin@aaharya.internal",
  mobile: "9000000001",
  password: "Aaharya#Admin2026",
  orgName: "Aaharya Trust & Safety",
  createdAt: "2026-10-01T09:00:00.000Z",
  updatedAt: "2026-10-01T09:00:00.000Z",
};

function createInitialUsers(): User[] {
  return [PRIVATE_ADMIN_SEED];
}

function readUsers(): User[] {
  if (!hasStorage()) return createInitialUsers();
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as User[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fall back to clean initial user set
  }
  const initial = createInitialUsers();
  writeUsers(initial);
  return initial;
}

function writeUsers(users: User[]) {
  if (hasStorage()) {
    window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }
}

function readCodeMap(key: string): Record<string, { code: string; expiresAt: number }> {
  if (!hasStorage()) return {};
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, { code: string; expiresAt: number }>) : {};
  } catch {
    return {};
  }
}

function writeCodeMap(key: string, map: Record<string, { code: string; expiresAt: number }>) {
  if (hasStorage()) {
    window.localStorage.setItem(key, JSON.stringify(map));
  }
}

export function getWorkerVerificationStatusMap(): Record<string, WorkerVerificationStatus> {
  if (!hasStorage()) return {};
  try {
    const raw = window.localStorage.getItem(WORKER_STATUS_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, WorkerVerificationStatus>) : {};
  } catch {
    return {};
  }
}

export function setWorkerVerificationStatusCache(userId: string, status: WorkerVerificationStatus) {
  if (!hasStorage()) return;
  const map = getWorkerVerificationStatusMap();
  map[userId] = status;
  window.localStorage.setItem(WORKER_STATUS_CACHE_KEY, JSON.stringify(map));
}

function generateSixDigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function issueDevCode(storageKey: string, email: string): string {
  const cleanEmail = email.trim().toLowerCase();
  const code = generateSixDigitCode();
  const map = readCodeMap(storageKey);
  map[cleanEmail] = { code, expiresAt: Date.now() + 1000 * 60 * 15 };
  writeCodeMap(storageKey, map);
  return code;
}

function readDevCode(storageKey: string, email: string): string | null {
  const cleanEmail = email.trim().toLowerCase();
  const map = readCodeMap(storageKey);
  const entry = map[cleanEmail];
  if (!entry || entry.expiresAt <= Date.now()) return null;
  return entry.code;
}

function consumeDevCode(storageKey: string, email: string, code: string): boolean {
  const cleanEmail = email.trim().toLowerCase();
  const map = readCodeMap(storageKey);
  const entry = map[cleanEmail];
  if (!entry || entry.expiresAt <= Date.now()) return false;
  if (entry.code !== code.trim()) return false;
  delete map[cleanEmail];
  writeCodeMap(storageKey, map);
  return true;
}

function toPublicUser(u: User): PublicUser {
  const { password: _pw, ...rest } = u;
  return rest;
}

function toSession(u: User, expiresAt: number): Session {
  const workerStatusMap = getWorkerVerificationStatusMap();
  return {
    id: u.id,
    role: u.role,
    accountStatus: u.accountStatus,
    contactStatus: u.contactStatus,
    approvalStatus: u.approvalStatus,
    workerVerificationStatus:
      u.role === "WORKER" ? (workerStatusMap[u.id] ?? "NOT_SUBMITTED") : undefined,
    fullName: u.fullName,
    orgName: u.orgName,
    email: u.email,
    expiresAt,
  };
}

function writeSessionToken(userId: string, remember: boolean): number {
  const expiresAt = Date.now() + (remember ? REMEMBER_TTL_MS : SESSION_TTL_MS);
  if (!hasStorage()) return expiresAt;
  clearSessionStorage();
  const payload: StoredSessionToken = { userId, expiresAt };
  (remember ? window.localStorage : window.sessionStorage).setItem(SESSION_KEY, JSON.stringify(payload));
  return expiresAt;
}

function readSessionToken(): StoredSessionToken | null {
  if (!hasStorage()) return null;
  const raw = window.localStorage.getItem(SESSION_KEY) ?? window.sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredSessionToken;
    if (!parsed.userId || !parsed.expiresAt || parsed.expiresAt <= Date.now()) {
      clearSessionStorage();
      return null;
    }
    return parsed;
  } catch {
    clearSessionStorage();
    return null;
  }
}

function clearSessionStorage() {
  if (!hasStorage()) return;
  window.localStorage.removeItem(SESSION_KEY);
  window.sessionStorage.removeItem(SESSION_KEY);
}

function checkDuplicates(users: User[], email: string, mobile: string): AuthResult<never> | null {
  const cleanEmail = email.trim().toLowerCase();
  const cleanMobile = normaliseIdentifier(mobile);
  if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return { ok: false, error: "duplicate-email", message: "An account with this email address already exists." };
  }
  if (users.some((u) => u.mobile === cleanMobile)) {
    return { ok: false, error: "duplicate-mobile", message: "An account with this mobile number already exists." };
  }
  return null;
}

function validateCommonCredentials(
  email: string,
  mobile: string,
  password: string,
  confirmPassword: string,
): string | null {
  if (!validEmail(email)) return "Enter a valid email address.";
  if (!validMobile(mobile)) return "Enter a valid 10-digit Indian mobile number.";
  const pw = validatePassword(password);
  if (!pw.valid) return pw.message;
  if (password !== confirmPassword) return "Passwords do not match.";
  return null;
}

export type WorkerSignupInput = {
  fullName: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
  workCategory: string;
  preferredMethod: VerificationPathway;
};

export type SponsorSignupInput = {
  orgName: string;
  orgCategory: string;
  isStaffingAgency: boolean;
  contactPerson: string;
  email: string;
  mobile: string;
  address: string;
  location: string;
  supportingDetails: string;
  documentName?: string | undefined;
  password: string;
  confirmPassword: string;
};

export type KitchenSignupInput = {
  restaurantName: string;
  ownerName: string;
  email: string;
  mobile: string;
  category: string;
  address: string;
  area: string;
  operatingHours: string;
  fssaiNumber: string;
  supportingInfo: string;
  slotsPerNight: number;
  password: string;
  confirmPassword: string;
};

export type CommunityPartnerSignupInput = {
  orgName: string;
  registrationDetails: string;
  contactPerson: string;
  email: string;
  mobile: string;
  address: string;
  operatingRegion: string;
  receivingCapacity: number;
  acceptedCategories: string[];
  supportingDocName?: string | undefined;
  password: string;
  confirmPassword: string;
};

export type RegisterOutcome = {
  user: PublicUser;
  session: Session;
};

export async function registerWorker(input: WorkerSignupInput): Promise<AuthResult<RegisterOutcome>> {
  await wait();
  if (!input.fullName.trim()) {
    return { ok: false, error: "validation", message: "Full name is required." };
  }
  if (!input.workCategory.trim()) {
    return { ok: false, error: "validation", message: "Select your work category." };
  }
  const credError = validateCommonCredentials(input.email, input.mobile, input.password, input.confirmPassword);
  if (credError) return { ok: false, error: "validation", message: credError };

  const users = readUsers();
  const dup = checkDuplicates(users, input.email, input.mobile);
  if (dup) return dup;

  const now = new Date().toISOString();
  const user: User = {
    id: `u-wrk-${Date.now().toString(36)}`,
    role: "WORKER",
    accountStatus: "ACTIVE",
    contactStatus: "VERIFIED",
    approvalStatus: "APPROVED",
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    mobile: normaliseIdentifier(input.mobile),
    password: input.password,
    orgName: "Independent",
    createdAt: now,
    updatedAt: now,
  };
  writeUsers([...users, user]);
  setWorkerVerificationStatusCache(user.id, "NOT_SUBMITTED");
  const expiresAt = writeSessionToken(user.id, true);
  return { ok: true, user: toPublicUser(user), session: toSession(user, expiresAt) };
}

export async function registerSponsor(input: SponsorSignupInput): Promise<AuthResult<RegisterOutcome>> {
  await wait();
  if (!input.orgName.trim() || !input.contactPerson.trim()) {
    return { ok: false, error: "validation", message: "Organisation name and contact person are required." };
  }
  if (!input.address.trim() || !input.location.trim()) {
    return { ok: false, error: "validation", message: "Address and city/area location are required." };
  }
  const credError = validateCommonCredentials(input.email, input.mobile, input.password, input.confirmPassword);
  if (credError) return { ok: false, error: "validation", message: credError };

  const users = readUsers();
  const dup = checkDuplicates(users, input.email, input.mobile);
  if (dup) return dup;

  const now = new Date().toISOString();
  const user: User = {
    id: `u-spn-${Date.now().toString(36)}`,
    role: "SPONSOR",
    accountStatus: "ACTIVE",
    contactStatus: "VERIFIED",
    approvalStatus: "APPROVED",
    fullName: input.contactPerson.trim(),
    email: input.email.trim().toLowerCase(),
    mobile: normaliseIdentifier(input.mobile),
    password: input.password,
    orgName: input.orgName.trim(),
    createdAt: now,
    updatedAt: now,
  };
  writeUsers([...users, user]);
  const expiresAt = writeSessionToken(user.id, true);
  return { ok: true, user: toPublicUser(user), session: toSession(user, expiresAt) };
}

export async function registerKitchen(input: KitchenSignupInput): Promise<AuthResult<RegisterOutcome>> {
  await wait();
  if (!input.restaurantName.trim() || !input.ownerName.trim()) {
    return { ok: false, error: "validation", message: "Restaurant name and owner/manager name are required." };
  }
  if (!validFssai(input.fssaiNumber)) {
    return { ok: false, error: "validation", message: "Enter a valid 14-digit FSSAI licence number." };
  }
  if (!input.address.trim() || !input.area.trim() || !input.operatingHours.trim()) {
    return { ok: false, error: "validation", message: "Address, area, and operating hours are required." };
  }
  const credError = validateCommonCredentials(input.email, input.mobile, input.password, input.confirmPassword);
  if (credError) return { ok: false, error: "validation", message: credError };

  const users = readUsers();
  const dup = checkDuplicates(users, input.email, input.mobile);
  if (dup) return dup;

  const now = new Date().toISOString();
  const user: User = {
    id: `u-kit-${Date.now().toString(36)}`,
    role: "RESTAURANT",
    accountStatus: "ACTIVE",
    contactStatus: "VERIFIED",
    approvalStatus: "APPROVED",
    fullName: input.ownerName.trim(),
    email: input.email.trim().toLowerCase(),
    mobile: normaliseIdentifier(input.mobile),
    password: input.password,
    orgName: input.restaurantName.trim(),
    createdAt: now,
    updatedAt: now,
  };
  writeUsers([...users, user]);
  const expiresAt = writeSessionToken(user.id, true);
  return { ok: true, user: toPublicUser(user), session: toSession(user, expiresAt) };
}

export async function registerCommunityPartner(
  input: CommunityPartnerSignupInput,
): Promise<AuthResult<RegisterOutcome>> {
  await wait();
  if (!input.orgName.trim() || !input.contactPerson.trim() || !input.registrationDetails.trim()) {
    return { ok: false, error: "validation", message: "Organisation name, registration details, and contact person are required." };
  }
  if (!input.address.trim() || !input.operatingRegion.trim()) {
    return { ok: false, error: "validation", message: "Address and operating region are required." };
  }
  if (input.acceptedCategories.length === 0) {
    return { ok: false, error: "validation", message: "Select at least one accepted food category." };
  }
  const credError = validateCommonCredentials(input.email, input.mobile, input.password, input.confirmPassword);
  if (credError) return { ok: false, error: "validation", message: credError };

  const users = readUsers();
  const dup = checkDuplicates(users, input.email, input.mobile);
  if (dup) return dup;

  const now = new Date().toISOString();
  const user: User = {
    id: `u-cp-${Date.now().toString(36)}`,
    role: "COMMUNITY_PARTNER",
    accountStatus: "ACTIVE",
    contactStatus: "VERIFIED",
    approvalStatus: "APPROVED",
    fullName: input.contactPerson.trim(),
    email: input.email.trim().toLowerCase(),
    mobile: normaliseIdentifier(input.mobile),
    password: input.password,
    orgName: input.orgName.trim(),
    createdAt: now,
    updatedAt: now,
  };
  writeUsers([...users, user]);
  const expiresAt = writeSessionToken(user.id, true);
  return { ok: true, user: toPublicUser(user), session: toSession(user, expiresAt) };
}

export async function login(
  emailInput: string,
  password: string,
  remember = true,
): Promise<AuthResult<{ session: Session }>> {
  await wait();
  const cleanEmail = emailInput.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { ok: false, error: "validation", message: "Enter your registered email and password." };
  }
  const users = readUsers();
  const user = users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!user || user.password !== password) {
    return { ok: false, error: "invalid-credentials", message: "Invalid email address or password." };
  }
  if (user.accountStatus === "SUSPENDED") {
    return {
      ok: false,
      error: "account-suspended",
      message: "This account has been suspended. Contact Aaharya operations for review.",
    };
  }
  if (user.accountStatus === "DISABLED") {
    return {
      ok: false,
      error: "account-disabled",
      message: "This account is disabled and cannot sign in.",
    };
  }

  const updated: User = { ...user, lastLoginAt: new Date().toISOString() };
  writeUsers(users.map((u) => (u.id === user.id ? updated : u)));
  const expiresAt = writeSessionToken(updated.id, remember);
  return { ok: true, session: toSession(updated, expiresAt) };
}

export async function logout(): Promise<void> {
  clearSessionStorage();
}

export async function getSession(): Promise<Session | null> {
  const token = readSessionToken();
  if (!token) return null;
  const user = readUsers().find((u) => u.id === token.userId);
  if (!user) {
    clearSessionStorage();
    return null;
  }
  return toSession(user, token.expiresAt);
}

export async function requestPasswordReset(
  emailInput: string,
): Promise<AuthResult<{ devResetCode: string; email: string }>> {
  await wait();
  const cleanEmail = emailInput.trim().toLowerCase();
  if (!validEmail(cleanEmail)) {
    return { ok: false, error: "validation", message: "Enter a valid registered email address." };
  }
  const user = readUsers().find((u) => u.email.toLowerCase() === cleanEmail);
  if (!user) {
    return { ok: false, error: "not-found", message: "No account found with that email address." };
  }
  const devResetCode = issueDevCode(DEV_RESET_CODES_KEY, user.email);
  return { ok: true, devResetCode, email: user.email };
}

export async function resetPassword(
  emailInput: string,
  code: string,
  newPassword: string,
  confirmPassword: string,
): Promise<AuthResult> {
  await wait();
  const pw = validatePassword(newPassword);
  if (!pw.valid) return { ok: false, error: "validation", message: pw.message };
  if (newPassword !== confirmPassword) {
    return { ok: false, error: "validation", message: "Passwords do not match." };
  }
  const cleanEmail = emailInput.trim().toLowerCase();
  const users = readUsers();
  const user = users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!user) return { ok: false, error: "not-found", message: "Account not found." };
  if (!consumeDevCode(DEV_RESET_CODES_KEY, user.email, code)) {
    return { ok: false, error: "invalid-code", message: "Invalid or expired reset code." };
  }
  const updated: User = { ...user, password: newPassword, updatedAt: new Date().toISOString() };
  writeUsers(users.map((u) => (u.id === user.id ? updated : u)));
  return { ok: true };
}

/** Private administrative setup: only an authenticated ADMIN can provision another ADMIN account. */
export async function createAdminAccount(
  actorSession: Session | null,
  input: { fullName: string; email: string; mobile: string; password: string; confirmPassword: string },
): Promise<AuthResult<{ user: PublicUser }>> {
  await wait();
  if (!actorSession || actorSession.role !== "ADMIN" || actorSession.accountStatus !== "ACTIVE") {
    return { ok: false, error: "unauthorized", message: "Only active Aaharya Admins can provision admin accounts." };
  }
  if (!input.fullName.trim()) {
    return { ok: false, error: "validation", message: "Full name is required." };
  }
  const credError = validateCommonCredentials(input.email, input.mobile, input.password, input.confirmPassword);
  if (credError) return { ok: false, error: "validation", message: credError };

  const users = readUsers();
  const dup = checkDuplicates(users, input.email, input.mobile);
  if (dup) return dup;

  const now = new Date().toISOString();
  const admin: User = {
    id: `u-admin-${Date.now().toString(36)}`,
    role: "ADMIN",
    accountStatus: "ACTIVE",
    contactStatus: "VERIFIED",
    approvalStatus: "APPROVED",
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    mobile: normaliseIdentifier(input.mobile),
    password: input.password,
    orgName: "Aaharya Operations",
    createdAt: now,
    updatedAt: now,
  };
  writeUsers([...users, admin]);
  return { ok: true, user: toPublicUser(admin) };
}

export async function listUsers(): Promise<PublicUser[]> {
  return readUsers().map(toPublicUser);
}

export async function updateUserStatuses(
  userId: string,
  patch: Partial<Pick<User, "accountStatus" | "contactStatus" | "approvalStatus" | "orgName">>,
): Promise<PublicUser | null> {
  const users = readUsers();
  let updatedUser: User | null = null;
  const next = users.map((u) => {
    if (u.id !== userId) return u;
    updatedUser = { ...u, ...patch, updatedAt: new Date().toISOString() };
    return updatedUser;
  });
  if (updatedUser) writeUsers(next);
  return updatedUser ? toPublicUser(updatedUser) : null;
}

export function getPrivateRoleCheck(): Role[] {
  return ["WORKER", "SPONSOR", "RESTAURANT", "COMMUNITY_PARTNER", "ADMIN"];
}

export type { AccountStatus, ApprovalStatus, ContactStatus };