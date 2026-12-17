// All Ember sample data lives in this one file.

export type PassStatus = "ACTIVE" | "REDEEMED" | "RESERVED" | "EXPIRED";
export type ReservationStatus = "RESERVED" | "REDEEMED" | "EXPIRED" | "CANCELLED";
export type Funding = "SPONSORED" | "COMMUNITY" | "SUBSIDISED" | "PAID";
export type WorkerStatus = "PENDING" | "VERIFIED" | "SUSPENDED" | "INACTIVE";
export type AccountStatus = WorkerStatus;
export type Role = "WORKER" | "SPONSOR" | "RESTAURANT" | "ADMIN";
export type LogType =
  | "RESERVED"
  | "REDEEMED"
  | "EXPIRED"
  | "REJECTED"
  | "RESTORED"
  | "LOGIN"
  | "REGISTER"
  | "APPROVED"
  | "SUSPENDED";

/** A sign-in account. The role lives here and is never chosen at login. */
export type Account = {
  id: string;
  role: Role;
  status: AccountStatus;
  name: string;
  /** Workers: the sponsor that verifies them. Others: their own organisation. */
  org: string;
  mobile: string;
  email: string;
  password: string;
  /** One line shown to whoever approves the account. */
  detail: string;
  /** Workers only. */
  post: string;
  credits: number;
  /** False until the registration code has been entered. */
  confirmed: boolean;
};

export type Worker = { id: string; name: string; org: string; post: string; status: WorkerStatus; credits: number };

export type Reservation = {
  id: string;
  token: string;
  workerId: string;
  worker: string;
  sponsor: string;
  kitchen: string;
  funding: Funding;
  status: ReservationStatus;
  date: string;
  /** Epoch ms when the hold runs out; null for slots held until pickup closes. */
  expiresAt: number | null;
  redeemedTime: string | null;
};

export type LedgerRow = { token: string; kitchen: string; meal: string; amount: number; status: "PENDING" | "SETTLED" };
export type LogEvent = { id: string; type: LogType; token: string; time: string; detail: string };

export const TAGLINE = "A warm meal for every night shift.";

export const sponsor = {
  name: "Lotus Heights Society",
  group: "Night Security",
  location: "Andheri West, Mumbai",
};

export const PASS_CODE = "EM-7F3A-91C2";
export const MEAL_PRICE = 120;
export const MEALS_PER_MONTH = 30;
export const INITIAL_MEALS_LEFT = 18;

export const landingStats = [
  { value: "1,284", label: "night meals served this winter" },
  { value: "37", label: "partner kitchens" },
  { value: "12", label: "sponsors" },
];

export const sponsorWall = [
  { name: "Lotus Heights Society", detail: "Andheri West · 30 meals a month" },
  { name: "St. Mary's Hospital", detail: "Bandra West · 120 meals a month" },
  { name: "Phoenix Mall Security", detail: "Lower Parel · 90 meals a month" },
  { name: "Powai Heights CHS", detail: "Powai · 45 meals a month" },
];

export const DISH = "Dal, rice, 2 rotis, sabzi";
export const PICKUP = "9:00 to 11:30 PM";

export type Kitchen = {
  id: string;
  name: string;
  area: string;
  distance: string;
  /** Meal slots this kitchen holds tonight. */
  slots: number;
};

export const kitchens: Kitchen[] = [
  { id: "k1", name: "Annapurna Tiffin Kitchen", area: "Andheri West", distance: "0.8 km", slots: 10 },
  { id: "k2", name: "Powai Lake Canteen", area: "Powai", distance: "2.4 km", slots: 8 },
  { id: "k3", name: "Hill Road Rasoi", area: "Bandra West", distance: "5.1 km", slots: 6 },
  { id: "k4", name: "Saki Naka Bhojanalaya", area: "Andheri East", distance: "1.9 km", slots: 1 },
];

/** Sample password for every sample account. Demo only. */
export const DEMO_PASSWORD = "ember123";

const account = (
  a: Pick<Account, "id" | "role" | "status" | "name" | "org" | "mobile"> & Partial<Account>,
): Account => ({
  email: "",
  password: DEMO_PASSWORD,
  detail: "",
  post: "",
  credits: 0,
  confirmed: true,
  ...a,
});

const LOTUS = "Lotus Heights Society";

/** Sample accounts the mock sign-in service starts with. */
export const seedAccounts: Account[] = [
  account({ id: "w-ramesh", role: "WORKER", status: "VERIFIED", name: "Ramesh Yadav", org: LOTUS, mobile: "9820011207", detail: "Employee ID LH-NS-07", post: "Main gate", credits: INITIAL_MEALS_LEFT }),
  account({ id: "w-rahul", role: "WORKER", status: "PENDING", name: "Rahul Pawar", org: LOTUS, mobile: "9820011203", detail: "Employee ID LH-NS-03", post: "B Wing lobby", credits: 30 }),
  account({ id: "w-suresh", role: "WORKER", status: "SUSPENDED", name: "Suresh Kamble", org: LOTUS, mobile: "9820011211", detail: "Employee ID LH-NS-11", post: "Basement parking", credits: 9 }),
  account({ id: "w-imran", role: "WORKER", status: "INACTIVE", name: "Imran Shaikh", org: LOTUS, mobile: "9820011212", detail: "Employee ID LH-NS-12", post: "Rear gate", credits: 0 }),
  account({ id: "s-lotus", role: "SPONSOR", status: "VERIFIED", name: LOTUS, org: LOTUS, mobile: "9820044100", email: "admin@lotusheights.in", detail: "Housing society · Meera Nair" }),
  account({ id: "s-oberoi", role: "SPONSOR", status: "PENDING", name: "Oberoi Garden Estates CHS", org: "Oberoi Garden Estates CHS", mobile: "9820044217", email: "office@oberoigardens.in", detail: "Housing society · Anil Deshmukh" }),
  account({ id: "k-annapurna", role: "RESTAURANT", status: "VERIFIED", name: "Annapurna Tiffin Kitchen", org: "Annapurna Tiffin Kitchen", mobile: "9820077431", email: "kitchen@annapurnatiffin.in", detail: "Andheri West · FSSAI 11522998000431" }),
  account({ id: "k-marol", role: "RESTAURANT", status: "PENDING", name: "Marol Naka Rasoi", org: "Marol Naka Rasoi", mobile: "9820077768", email: "", detail: "Andheri East · FSSAI 11523011000768" }),
  account({ id: "a-admin", role: "ADMIN", status: "VERIFIED", name: "Ember Admin", org: "Ember", mobile: "9820000001", email: "admin@ember.in", detail: "Operations" }),
];

/** One-click fills on the login page. Demo only. */
export const demoLogins = [
  { label: "Worker Rahul", note: "PENDING", identifier: "9820011203" },
  { label: "Worker Ramesh", note: "VERIFIED", identifier: "9820011207" },
  { label: "Sponsor Lotus Heights", note: "SPONSOR", identifier: "admin@lotusheights.in" },
  { label: "Kitchen Andheri Tiffin", note: "RESTAURANT", identifier: "kitchen@annapurnatiffin.in" },
  { label: "Admin", note: "ADMIN", identifier: "admin@ember.in" },
];

export const sponsorTypes = ["Housing society", "Hospital", "Mall or office", "Other"];

export const initialWorkers: Worker[] = seedAccounts
  .filter((a) => a.role === "WORKER")
  .map((a) => ({ id: a.id, name: a.name, org: a.org, post: a.post, status: a.status, credits: a.credits }));

export const COMMUNITY_POOL_START = 3000;

const seed = (
  n: number,
  token: string,
  worker: string,
  sponsorName: string,
  kitchen: string,
  status: ReservationStatus,
  redeemedTime: string | null = null,
): Reservation => ({
  id: `RSV-${String(n).padStart(4, "0")}`,
  token,
  workerId: `other-${worker.slice(-2)}`,
  worker,
  sponsor: sponsorName,
  kitchen,
  funding: "SPONSORED",
  status,
  date: "17 Dec 2026",
  expiresAt: null,
  redeemedTime,
});

/** Reservations already made tonight by workers of other sponsors. */
export const seedReservations: Reservation[] = [
  seed(1, "EM-5E60-B2D7", "Worker 14", "Powai Heights CHS", "Annapurna Tiffin Kitchen", "REDEEMED", "09:44 PM"),
  seed(2, "EM-63DA-18F4", "Worker 21", "St. Mary's Hospital", "Annapurna Tiffin Kitchen", "REDEEMED", "09:52 PM"),
  seed(3, "EM-0F92-E6A1", "Worker 09", "St. Mary's Hospital", "Annapurna Tiffin Kitchen", "RESERVED"),
  seed(4, "EM-D7B3-52C8", "Worker 16", "St. Mary's Hospital", "Annapurna Tiffin Kitchen", "RESERVED"),
  seed(5, "EM-18AE-9D06", "Worker 05", "Phoenix Mall Security", "Annapurna Tiffin Kitchen", "RESERVED"),
  seed(6, "EM-A417-0C9B", "Worker 02", "Powai Heights CHS", "Annapurna Tiffin Kitchen", "EXPIRED"),
  seed(7, "EM-C205-3F7E", "Worker 18", "Phoenix Mall Security", "Saki Naka Bhojanalaya", "RESERVED"),
];

export const seedLedger: LedgerRow[] = [
  { token: "EM-63DA-18F4", kitchen: "Annapurna Tiffin Kitchen", meal: DISH, amount: MEAL_PRICE, status: "PENDING" },
  { token: "EM-5E60-B2D7", kitchen: "Annapurna Tiffin Kitchen", meal: DISH, amount: MEAL_PRICE, status: "PENDING" },
];

/** Newest first. */
export const seedLog: LogEvent[] = [
  { id: "EV-9", type: "RESERVED", token: "EM-C205-3F7E", time: "10:03:27 PM", detail: "Worker 18 · Saki Naka Bhojanalaya · SPONSORED" },
  { id: "EV-8", type: "RESTORED", token: "EM-A417-0C9B", time: "09:58:41 PM", detail: "Credit restored to Worker 02" },
  { id: "EV-7", type: "EXPIRED", token: "EM-A417-0C9B", time: "09:58:41 PM", detail: "Worker 02 · Annapurna Tiffin Kitchen" },
  { id: "EV-6", type: "RESERVED", token: "EM-A417-0C9B", time: "09:57:11 PM", detail: "Worker 02 · Annapurna Tiffin Kitchen · SPONSORED" },
  { id: "EV-5", type: "RESERVED", token: "EM-18AE-9D06", time: "09:55:36 PM", detail: "Worker 05 · Annapurna Tiffin Kitchen · SPONSORED" },
  { id: "EV-4", type: "REDEEMED", token: "EM-63DA-18F4", time: "09:52:18 PM", detail: "Worker 21 · Annapurna Tiffin Kitchen · ₹120" },
  { id: "EV-3", type: "RESERVED", token: "EM-D7B3-52C8", time: "09:49:02 PM", detail: "Worker 16 · Annapurna Tiffin Kitchen · SPONSORED" },
  { id: "EV-2", type: "RESERVED", token: "EM-0F92-E6A1", time: "09:46:55 PM", detail: "Worker 09 · Annapurna Tiffin Kitchen · SPONSORED" },
  { id: "EV-1", type: "REDEEMED", token: "EM-5E60-B2D7", time: "09:44:30 PM", detail: "Worker 14 · Annapurna Tiffin Kitchen · ₹120" },
];

export type HistoryRow = { date: string; kitchen: string; code: string; status: string };

export const workerHistory: HistoryRow[] = [
  { date: "16 Dec 2026", kitchen: "Annapurna Tiffin Kitchen", code: "EM-41C7-A0D2", status: "REDEEMED" },
  { date: "15 Dec 2026", kitchen: "Annapurna Tiffin Kitchen", code: "EM-8E13-6B59", status: "REDEEMED" },
  { date: "14 Dec 2026", kitchen: "Powai Lake Canteen", code: "EM-F02A-37C4", status: "REDEEMED" },
  { date: "13 Dec 2026", kitchen: "Hill Road Rasoi", code: "EM-7D95-E18B", status: "EXPIRED" },
  { date: "12 Dec 2026", kitchen: "Annapurna Tiffin Kitchen", code: "EM-3A6F-90CE", status: "REDEEMED" },
];

export type RedemptionRow = { kitchen: string; date: string; time: string; worker: string };

export const sponsorRedemptions: RedemptionRow[] = [
  { kitchen: "Annapurna Tiffin Kitchen", date: "16 Dec 2026", time: "10:12 PM", worker: "Ramesh Yadav" },
  { kitchen: "Annapurna Tiffin Kitchen", date: "16 Dec 2026", time: "09:48 PM", worker: "Suresh Kamble" },
  { kitchen: "Powai Lake Canteen", date: "15 Dec 2026", time: "10:40 PM", worker: "Imran Shaikh" },
  { kitchen: "Annapurna Tiffin Kitchen", date: "15 Dec 2026", time: "09:31 PM", worker: "Ramesh Yadav" },
  { kitchen: "Powai Lake Canteen", date: "14 Dec 2026", time: "11:05 PM", worker: "Ramesh Yadav" },
  { kitchen: "Hill Road Rasoi", date: "13 Dec 2026", time: "10:22 PM", worker: "Suresh Kamble" },
  { kitchen: "Annapurna Tiffin Kitchen", date: "12 Dec 2026", time: "09:55 PM", worker: "Ramesh Yadav" },
];

export const sponsorStats = { bought: 30, redeemed: 18, budgetTotal: 3600 };

export const weeklyRedemptions = [
  { week: "16 Nov", meals: 2 },
  { week: "23 Nov", meals: 3 },
  { week: "30 Nov", meals: 4 },
  { week: "7 Dec", meals: 4 },
  { week: "14 Dec", meals: 5 },
];

export const RESIDENTS_CONTRIBUTED = 1450;
export const CHIP_IN_AMOUNTS = [20, 50, 100];

export type Programme = {
  id: string;
  group: string;
  shift: string;
  meals: number;
  cap: number;
};

export const initialProgrammes: Programme[] = [
  { id: "PRG-0412", group: "Night Security", shift: "10 PM to 6 AM", meals: 30, cap: 120 },
];

export const thankYouNotes = [
  "Thank you for the hot meal tonight.",
  "The food was fresh and filling. Thank you.",
  "Thank you from the night shift at the main gate.",
];

export const kitchenProfile = {
  name: "Annapurna Tiffin Kitchen",
  area: "Andheri West",
  unclaimed: 3,
  communityKitchen: "Asha Community Kitchen",
};

export const partnerKitchens = [
  { name: "Annapurna Tiffin Kitchen", area: "Andheri West", note: "Serving since October" },
  { name: "Powai Lake Canteen", area: "Powai", note: "Serving since November" },
  { name: "Hill Road Rasoi", area: "Bandra West", note: "Serving since November" },
];

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
