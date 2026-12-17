import type { Account, AccountStatus, Role, Worker } from "@/data";

/** Who is signed in. The role comes from the account, never from the login form. */
export type Session = { id: string; role: Role; status: AccountStatus; name: string; org: string };
export type PublicAccount = Omit<Account, "password">;

export const DASHBOARD = {
  WORKER: "/worker",
  SPONSOR: "/sponsor",
  RESTAURANT: "/kitchen",
  ADMIN: "/admin",
} as const;

export type AppPath = (typeof DASHBOARD)[Role] | "/login" | "/pending";

export const isDisabled = (status: AccountStatus) => status === "SUSPENDED" || status === "INACTIVE";

/** Where a person belongs right now. */
export function destinationFor(session: Pick<Session, "role" | "status"> | null): AppPath {
  if (!session || isDisabled(session.status)) return "/login";
  if (session.status === "PENDING") return "/pending";
  return DASHBOARD[session.role];
}

/** Route guard: no session goes to /login, the wrong role goes to that user's own dashboard. */
export function guard(
  session: Pick<Session, "role" | "status"> | null,
  allowed: Role,
): { allow: true } | { allow: false; to: AppPath } {
  const home = destinationFor(session);
  if (session && session.status === "VERIFIED" && session.role === allowed) return { allow: true };
  return { allow: false, to: home };
}

/** Workers are verified by their sponsor; sponsors and kitchens by Admin. */
export const verifierFor = (session: Pick<Session, "role" | "org">) =>
  session.role === "WORKER" ? session.org : "Ember Admin";

/** Lower-cased email, or a 10-digit mobile without spaces or +91. */
export function normaliseIdentifier(raw: string) {
  const v = raw.trim().toLowerCase();
  if (v.includes("@")) return v;
  const digits = v.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
}

export const validMobile = (v: string) => /^[6-9]\d{9}$/.test(normaliseIdentifier(v));
export const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const validFssai = (v: string) => /^\d{14}$/.test(v.trim());
export const validPassword = (v: string) => v.length >= 8;

/** The store's workers mirror the worker accounts; meal credits already in play are kept. */
export function workersFromAccounts(accounts: readonly PublicAccount[], current: readonly Worker[]): Worker[] {
  return accounts
    .filter((a) => a.role === "WORKER" && a.confirmed)
    .map((a) => ({
      id: a.id,
      name: a.name,
      org: a.org,
      post: a.post || "Not assigned",
      status: a.status,
      credits: current.find((w) => w.id === a.id)?.credits ?? a.credits,
    }));
}
