import {
  DISH,
  MEAL_PRICE,
  type Funding,
  type LedgerRow,
  type LogEvent,
  type LogType,
  type Reservation,
  type Worker,
  type WorkerStatus,
} from "@/data";

/** How long a reservation is held before it expires. */
export const HOLD_SECONDS = 90;
/** What a worker pays for a subsidised meal. */
export const SUBSIDISED_PRICE = 50;
/** What one community pool meal costs the pool. */
export const POOL_MEAL_COST = 50;

export type State = {
  workers: Worker[];
  reservations: Reservation[];
  ledger: LedgerRow[];
  log: LogEvent[];
  pool: number;
};

/** The moment an action happens: epoch ms plus display strings. */
export type Stamp = { now: number; time: string; clock: string; date: string };

export type Inventory = { available: number; reserved: number; redeemed: number };

export type ReserveResult =
  | { ok: true; reservation: Reservation }
  | { ok: false; reason: "unverified" | "active" | "sold-out" };

export type ScanResult = "redeemed" | "already" | "expired" | "cancelled" | "unknown";

export const normaliseCode = (raw: string) => raw.trim().toUpperCase();

/** Slot counters for one kitchen. No counter ever goes below 0. */
export function inventory(reservations: readonly Reservation[], kitchen: string, slots: number): Inventory {
  const here = reservations.filter((r) => r.kitchen === kitchen);
  const reserved = Math.min(slots, here.filter((r) => r.status === "RESERVED").length);
  const redeemed = Math.min(slots - reserved, here.filter((r) => r.status === "REDEEMED").length);
  return { available: Math.max(0, slots - reserved - redeemed), reserved, redeemed };
}

/**
 * Who pays for a worker's next meal. A meal is only free when a sponsor credit
 * or the community pool funds it.
 */
export function fundingFor(
  worker: Pick<Worker, "status" | "credits">,
  pool: number,
): { funding: Funding; workerPays: number } {
  if (worker.status !== "VERIFIED") return { funding: "PAID", workerPays: MEAL_PRICE };
  if (worker.credits > 0) return { funding: "SPONSORED", workerPays: 0 };
  if (pool >= POOL_MEAL_COST) return { funding: "COMMUNITY", workerPays: 0 };
  return { funding: "SUBSIDISED", workerPays: SUBSIDISED_PRICE };
}

/** What the kitchen is owed for a redeemed meal. */
export function payableFor(funding: Funding): number {
  if (funding === "COMMUNITY") return POOL_MEAL_COST;
  if (funding === "SUBSIDISED") return MEAL_PRICE - SUBSIDISED_PRICE;
  return MEAL_PRICE;
}

export const payable = (ledger: readonly LedgerRow[]) =>
  ledger.filter((l) => l.status === "PENDING").reduce((sum, l) => sum + l.amount, 0);

export const addLog = (log: LogEvent[], type: LogType, token: string, time: string, detail: string): LogEvent[] => [
  { id: `EV-${log.length + 1}`, type, token, time, detail },
  ...log,
];

export function reserve(
  state: State,
  input: { workerId: string; sponsor: string; kitchen: { name: string; slots: number }; token: string },
  stamp: Stamp,
): { state: State; result: ReserveResult } {
  const worker = state.workers.find((w) => w.id === input.workerId);
  if (!worker || worker.status !== "VERIFIED") return { state, result: { ok: false, reason: "unverified" } };
  if (state.reservations.some((r) => r.workerId === worker.id && r.status === "RESERVED"))
    return { state, result: { ok: false, reason: "active" } };
  if (inventory(state.reservations, input.kitchen.name, input.kitchen.slots).available <= 0)
    return { state, result: { ok: false, reason: "sold-out" } };

  const { funding } = fundingFor(worker, state.pool);
  const reservation: Reservation = {
    id: `RSV-${String(state.reservations.length + 1).padStart(4, "0")}`,
    token: input.token,
    workerId: worker.id,
    worker: worker.name,
    sponsor: input.sponsor,
    kitchen: input.kitchen.name,
    funding,
    status: "RESERVED",
    date: stamp.date,
    expiresAt: stamp.now + HOLD_SECONDS * 1000,
    redeemedTime: null,
  };
  return {
    state: {
      ...state,
      workers: state.workers.map((w) =>
        w.id === worker.id && funding === "SPONSORED" ? { ...w, credits: w.credits - 1 } : w,
      ),
      pool: funding === "COMMUNITY" ? state.pool - POOL_MEAL_COST : state.pool,
      reservations: [...state.reservations, reservation],
      log: addLog(state.log, "RESERVED", reservation.token, stamp.time, `${worker.name} · ${reservation.kitchen} · ${funding}`),
    },
    result: { ok: true, reservation },
  };
}

/** Ends a RESERVED reservation without a meal and gives back what paid for it. */
export function release(state: State, id: string, to: "EXPIRED" | "CANCELLED", stamp: Stamp): State {
  const r = state.reservations.find((x) => x.id === id);
  if (!r || r.status !== "RESERVED") return state;
  let log = state.log;
  if (to === "EXPIRED") log = addLog(log, "EXPIRED", r.token, stamp.time, `${r.worker} · ${r.kitchen}`);
  const restored =
    r.funding === "SPONSORED"
      ? `Credit restored to ${r.worker}`
      : r.funding === "COMMUNITY"
        ? `₹${POOL_MEAL_COST} returned to the community pool`
        : "Slot released, nothing was charged";
  log = addLog(log, "RESTORED", r.token, stamp.time, to === "CANCELLED" ? `Cancelled · ${restored}` : restored);
  return {
    ...state,
    reservations: state.reservations.map((x) => (x.id === id ? { ...x, status: to } : x)),
    workers: state.workers.map((w) =>
      w.id === r.workerId && r.funding === "SPONSORED" ? { ...w, credits: w.credits + 1 } : w,
    ),
    pool: r.funding === "COMMUNITY" ? state.pool + POOL_MEAL_COST : state.pool,
    log,
  };
}

/** Expires every reservation whose hold has run out. Returns the same state when none has. */
export function expireDue(state: State, stamp: Stamp): State {
  return state.reservations
    .filter((r) => r.status === "RESERVED" && r.expiresAt !== null && r.expiresAt <= stamp.now)
    .reduce((s, r) => release(s, r.id, "EXPIRED", stamp), state);
}

/** A kitchen scan redeems only a valid, unexpired, RESERVED token of that kitchen. */
export function scan(state: State, raw: string, kitchen: string, stamp: Stamp): { state: State; result: ScanResult } {
  const token = normaliseCode(raw);
  const reject = (s: State, result: ScanResult, detail: string) => ({
    state: { ...s, log: addLog(s.log, "REJECTED", token, stamp.time, detail) },
    result,
  });
  const r = state.reservations.find((x) => x.token === token && x.kitchen === kitchen);
  if (!r) return reject(state, "unknown", `Code not recognised at ${kitchen}`);
  if (r.status === "REDEEMED") return reject(state, "already", `Already redeemed · ${r.worker}`);
  if (r.status === "CANCELLED") return reject(state, "cancelled", `Reservation cancelled · ${r.worker}`);
  if (r.status === "EXPIRED") return reject(state, "expired", `Token expired · ${r.worker}`);
  if (r.expiresAt !== null && stamp.now >= r.expiresAt)
    return reject(release(state, r.id, "EXPIRED", stamp), "expired", `Token expired · ${r.worker}`);

  const amount = payableFor(r.funding);
  return {
    state: {
      ...state,
      reservations: state.reservations.map((x) =>
        x.id === r.id ? { ...x, status: "REDEEMED", redeemedTime: stamp.clock } : x,
      ),
      ledger: [{ token, kitchen, meal: DISH, amount, status: "PENDING" }, ...state.ledger],
      log: addLog(state.log, "REDEEMED", token, stamp.time, `${r.worker} · ${kitchen} · ₹${amount}`),
    },
    result: "redeemed",
  };
}

/** Settles every PENDING row, or only one kitchen's when a kitchen is named. */
export const settle = (state: State, kitchen?: string): State => ({
  ...state,
  ledger: state.ledger.map((l) =>
    l.status === "PENDING" && (kitchen === undefined || l.kitchen === kitchen) ? { ...l, status: "SETTLED" } : l,
  ),
});

export const setWorkerStatus = (state: State, id: string, status: WorkerStatus): State => ({
  ...state,
  workers: state.workers.map((w) => (w.id === id ? { ...w, status } : w)),
});

export const addToPool = (state: State, amount: number): State => ({ ...state, pool: state.pool + Math.max(0, amount) });
