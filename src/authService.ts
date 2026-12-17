/*
 * MOCK. Replace with AWS Cognito.
 *
 * The only auth integration point in Ember. Accounts and the session are kept in
 * browser storage with plain-text passwords, which is for demos only and is not
 * secure. Every function is async so a real provider can be swapped in behind
 * the same signatures.
 */
import { MEALS_PER_MONTH, seedAccounts, type Account, type AccountStatus, type Role } from "@/data";
import { isDisabled, normaliseIdentifier, type PublicAccount, type Session } from "@/lib/access";

const ACCOUNTS_KEY = "ember.accounts.v1";
const SESSION_KEY = "ember.session.v1";
/** The one code the mock accepts. */
export const MOCK_OTP = "123456";

const DELAY = import.meta.env.MODE === "test" ? 0 : 450;
const wait = () => new Promise<void>((resolve) => setTimeout(resolve, DELAY));

export type AuthError = "invalid" | "disabled" | "unconfirmed" | "exists" | "not-found" | "otp";
export type AuthResult<T = object> = ({ ok: true } & T) | { ok: false; error: AuthError };

export type RegisterInput = {
  role: Exclude<Role, "ADMIN">;
  name: string;
  org: string;
  mobile: string;
  email: string;
  password: string;
  detail: string;
};

const hasStorage = () => typeof window !== "undefined";

function readAccounts(): Account[] {
  if (!hasStorage()) return seedAccounts;
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (raw) return JSON.parse(raw) as Account[];
  } catch {
    // Unreadable storage falls back to the sample accounts.
  }
  writeAccounts(seedAccounts);
  return seedAccounts;
}

function writeAccounts(accounts: Account[]) {
  if (hasStorage()) window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

const find = (accounts: Account[], identifier: string) => {
  const id = normaliseIdentifier(identifier);
  if (!id) return undefined;
  return accounts.find((a) => a.mobile === id || (a.email !== "" && a.email.toLowerCase() === id));
};

const toSession = (a: Account): Session => ({ id: a.id, role: a.role, status: a.status, name: a.name, org: a.org });

function writeSession(id: string, remember: boolean) {
  if (!hasStorage()) return;
  clearSession();
  (remember ? window.localStorage : window.sessionStorage).setItem(SESSION_KEY, id);
}

function clearSession() {
  if (!hasStorage()) return;
  window.localStorage.removeItem(SESSION_KEY);
  window.sessionStorage.removeItem(SESSION_KEY);
}

/** Creates an unconfirmed PENDING account and "sends" the code. */
export async function register(input: RegisterInput): Promise<AuthResult<{ identifier: string }>> {
  await wait();
  const accounts = readAccounts();
  const mobile = normaliseIdentifier(input.mobile);
  const email = input.email.trim().toLowerCase();
  const clash = accounts.find((a) => a.mobile === mobile || (email !== "" && a.email.toLowerCase() === email));
  if (clash?.confirmed) return { ok: false, error: "exists" };
  const prefix = { WORKER: "w", SPONSOR: "s", RESTAURANT: "k" }[input.role];
  const account: Account = {
    id: `${prefix}-${Date.now().toString(36)}`,
    role: input.role,
    status: "PENDING",
    name: input.name.trim(),
    org: input.org.trim(),
    mobile,
    email,
    password: input.password,
    detail: input.detail,
    post: "",
    credits: input.role === "WORKER" ? MEALS_PER_MONTH : 0,
    confirmed: false,
  };
  writeAccounts([...accounts.filter((a) => a.id !== clash?.id), account]);
  return { ok: true, identifier: mobile };
}

/** Checks the code. For registration it also confirms the account and signs it in. */
export async function verifyOtp(
  identifier: string,
  code: string,
  purpose: "register" | "reset" = "register",
): Promise<AuthResult<{ session: Session | null }>> {
  await wait();
  const accounts = readAccounts();
  const account = find(accounts, identifier);
  if (!account) return { ok: false, error: "not-found" };
  if (code !== MOCK_OTP) return { ok: false, error: "otp" };
  if (purpose === "reset") return { ok: true, session: null };
  const confirmed = { ...account, confirmed: true };
  writeAccounts(accounts.map((a) => (a.id === account.id ? confirmed : a)));
  writeSession(account.id, true);
  return { ok: true, session: toSession(confirmed) };
}

/** Signs in. The role and status come back from the account. */
export async function login(
  identifier: string,
  password: string,
  remember = true,
): Promise<AuthResult<{ session: Session }>> {
  await wait();
  const account = find(readAccounts(), identifier);
  if (!account || account.password !== password) return { ok: false, error: "invalid" };
  if (!account.confirmed) return { ok: false, error: "unconfirmed" };
  if (isDisabled(account.status)) return { ok: false, error: "disabled" };
  writeSession(account.id, remember);
  return { ok: true, session: toSession(account) };
}

export async function logout(): Promise<void> {
  clearSession();
}

/** The signed-in account, re-read so its status is always current. */
export async function getSession(): Promise<Session | null> {
  if (!hasStorage()) return null;
  const id = window.localStorage.getItem(SESSION_KEY) ?? window.sessionStorage.getItem(SESSION_KEY);
  if (!id) return null;
  const account = readAccounts().find((a) => a.id === id);
  if (!account) {
    clearSession();
    return null;
  }
  return toSession(account);
}

/** "Sends" a reset code to an existing account. */
export async function forgotPassword(identifier: string): Promise<AuthResult> {
  await wait();
  const account = find(readAccounts(), identifier);
  return account?.confirmed ? { ok: true } : { ok: false, error: "not-found" };
}

export async function resetPassword(identifier: string, code: string, password: string): Promise<AuthResult> {
  await wait();
  const accounts = readAccounts();
  const account = find(accounts, identifier);
  if (!account) return { ok: false, error: "not-found" };
  if (code !== MOCK_OTP) return { ok: false, error: "otp" };
  writeAccounts(accounts.map((a) => (a.id === account.id ? { ...a, password } : a)));
  return { ok: true };
}

/** "Sends" the code again. */
export async function resendOtp(): Promise<void> {
  await wait();
}

/** Every account, without passwords. */
export async function listAccounts(): Promise<PublicAccount[]> {
  return readAccounts().map(({ password: _password, ...rest }) => rest);
}

export async function setAccountStatus(id: string, status: AccountStatus): Promise<void> {
  writeAccounts(readAccounts().map((a) => (a.id === id ? { ...a, status } : a)));
}
