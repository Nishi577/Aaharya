import { describe, expect, it } from "vitest";

import { DISH } from "@/data";
import type { Worker } from "@/data";
import {
  HOLD_SECONDS,
  expireDue,
  fundingFor,
  inventory,
  payable,
  release,
  reserve,
  scan,
  settle,
  type Stamp,
  type State,
} from "@/lib/reservations";

const K = { name: "Annapurna Tiffin Kitchen", slots: 10 };
const at = (now: number): Stamp => ({ now, time: "10:00:00 PM", clock: "10:00 PM", date: "17 Dec 2026" });
const worker = (id: string, over: Partial<Worker> = {}): Worker => ({
  id,
  name: `Worker ${id}`,
  org: "Lotus Heights Society",
  post: "Main gate",
  status: "VERIFIED",
  credits: 18,
  ...over,
});
const base = (workers: Worker[] = [worker("a"), worker("b")], pool = 3000): State => ({
  workers,
  reservations: [],
  ledger: [],
  log: [],
  pool,
});
const book = (state: State, workerId: string, token: string, now = 0, kitchen = K) => {
  const out = reserve(state, { workerId, sponsor: "Lotus Heights Society", kitchen, token }, at(now));
  if (!out.result.ok) throw new Error(`reserve failed: ${out.result.reason}`);
  return { state: out.state, reservation: out.result.reservation };
};
const credits = (s: State, id: string) => s.workers.find((w) => w.id === id)?.credits;

describe("reservation lifecycle", () => {
  it("reserving creates a RESERVED reservation, uses a credit and takes a slot", () => {
    const { state, reservation } = book(base(), "a", "EM-AAAA-0001");
    expect(reservation.status).toBe("RESERVED");
    expect(reservation.expiresAt).toBe(HOLD_SECONDS * 1000);
    expect(HOLD_SECONDS).toBe(90);
    expect(credits(state, "a")).toBe(17);
    expect(inventory(state.reservations, K.name, K.slots)).toEqual({ available: 9, reserved: 1, redeemed: 0 });
    expect(state.log[0]?.type).toBe("RESERVED");
  });

  it("allows only one active reservation per worker", () => {
    const { state } = book(base(), "a", "EM-AAAA-0001");
    const again = reserve(state, { workerId: "a", sponsor: "S", kitchen: K, token: "EM-AAAA-0002" }, at(1));
    expect(again.result).toEqual({ ok: false, reason: "active" });
    expect(credits(again.state, "a")).toBe(17);
  });

  it("expires when the 90 seconds run out, restoring the credit and the slot", () => {
    const { state } = book(base(), "a", "EM-AAAA-0001");
    expect(expireDue(state, at(89_999))).toBe(state);
    const after = expireDue(state, at(90_000));
    expect(after.reservations[0]?.status).toBe("EXPIRED");
    expect(credits(after, "a")).toBe(18);
    expect(inventory(after.reservations, K.name, K.slots)).toEqual({ available: 10, reserved: 0, redeemed: 0 });
    expect(after.log.map((l) => l.type).slice(0, 2)).toEqual(["RESTORED", "EXPIRED"]);
  });

  it("cancelling restores the credit and the slot, once", () => {
    const { state, reservation } = book(base(), "a", "EM-AAAA-0001");
    const once = release(state, reservation.id, "CANCELLED", at(5));
    const twice = release(once, reservation.id, "CANCELLED", at(6));
    expect(twice).toBe(once);
    expect(credits(once, "a")).toBe(18);
    expect(inventory(once.reservations, K.name, K.slots).available).toBe(10);
  });

  it("refuses to reserve when no slot is available", () => {
    const one = { name: "Saki Naka Bhojanalaya", slots: 1 };
    const { state } = book(base(), "a", "EM-AAAA-0001", 0, one);
    const out = reserve(state, { workerId: "b", sponsor: "S", kitchen: one, token: "EM-AAAA-0002" }, at(1));
    expect(out.result).toEqual({ ok: false, reason: "sold-out" });
    expect(inventory(state.reservations, one.name, one.slots)).toEqual({ available: 0, reserved: 1, redeemed: 0 });
  });

  it("refuses a worker who is not VERIFIED", () => {
    for (const status of ["PENDING", "SUSPENDED", "INACTIVE"] as const) {
      const out = reserve(
        base([worker("a", { status })]),
        { workerId: "a", sponsor: "S", kitchen: K, token: "EM-AAAA-0001" },
        at(0),
      );
      expect(out.result).toEqual({ ok: false, reason: "unverified" });
    }
  });
});

describe("kitchen scan", () => {
  it("redeems a valid RESERVED token and moves the slot from reserved to redeemed", () => {
    const { state } = book(base(), "a", "EM-AAAA-0001");
    const out = scan(state, " em-aaaa-0001 ", K.name, at(30_000));
    expect(out.result).toBe("redeemed");
    expect(inventory(out.state.reservations, K.name, K.slots)).toEqual({ available: 9, reserved: 0, redeemed: 1 });
    expect(credits(out.state, "a")).toBe(17);
  });

  it("rejects a reused token as already redeemed", () => {
    const { state } = book(base(), "a", "EM-AAAA-0001");
    const first = scan(state, "EM-AAAA-0001", K.name, at(1_000));
    const second = scan(first.state, "EM-AAAA-0001", K.name, at(2_000));
    expect(second.result).toBe("already");
    expect(second.state.ledger).toHaveLength(1);
    expect(second.state.log[0]?.type).toBe("REJECTED");
  });

  it("rejects an expired token and restores the credit", () => {
    const { state } = book(base(), "a", "EM-AAAA-0001");
    const out = scan(state, "EM-AAAA-0001", K.name, at(90_000));
    expect(out.result).toBe("expired");
    expect(out.state.ledger).toHaveLength(0);
    expect(credits(out.state, "a")).toBe(18);
  });

  it("does not recognise an unknown token or one from another kitchen", () => {
    const { state } = book(base(), "a", "EM-AAAA-0001");
    expect(scan(state, "EM-0000-0000", K.name, at(1)).result).toBe("unknown");
    expect(scan(state, "EM-AAAA-0001", "Powai Lake Canteen", at(1)).result).toBe("unknown");
  });
});

describe("funding", () => {
  it("uses a sponsor credit when there is one", () => {
    expect(fundingFor({ status: "VERIFIED", credits: 1 }, 0)).toEqual({ funding: "SPONSORED", workerPays: 0 });
  });

  it("falls back to the community pool at 0 credits, else subsidised at ₹50", () => {
    expect(fundingFor({ status: "VERIFIED", credits: 0 }, 50)).toEqual({ funding: "COMMUNITY", workerPays: 0 });
    expect(fundingFor({ status: "VERIFIED", credits: 0 }, 49)).toEqual({ funding: "SUBSIDISED", workerPays: 50 });
  });

  it("is never free without funding", () => {
    expect(fundingFor({ status: "PENDING", credits: 30 }, 3000).workerPays).toBeGreaterThan(0);
    expect(fundingFor({ status: "PENDING", credits: 30 }, 3000).funding).toBe("PAID");
  });

  it("a community meal draws ₹50 from the pool and returns it when the hold expires", () => {
    const { state } = book(base([worker("a", { credits: 0 })], 3000), "a", "EM-AAAA-0001");
    expect(state.reservations[0]?.funding).toBe("COMMUNITY");
    expect(state.pool).toBe(2950);
    expect(expireDue(state, at(90_000)).pool).toBe(3000);
  });
});

describe("settlement ledger", () => {
  it("adds a PENDING row only when a meal is redeemed", () => {
    const { state, reservation } = book(base(), "a", "EM-AAAA-0001");
    expect(state.ledger).toHaveLength(0);
    expect(release(state, reservation.id, "CANCELLED", at(1)).ledger).toHaveLength(0);
    const out = scan(state, "EM-AAAA-0001", K.name, at(1));
    expect(out.state.ledger).toEqual([
      { token: "EM-AAAA-0001", kitchen: K.name, meal: DISH, amount: 120, status: "PENDING" },
    ]);
  });

  it("payable sums PENDING rows, and settlement flips them to SETTLED", () => {
    let s = book(base(), "a", "EM-AAAA-0001").state;
    s = book(s, "b", "EM-AAAA-0002").state;
    s = scan(s, "EM-AAAA-0001", K.name, at(1)).state;
    s = scan(s, "EM-AAAA-0002", K.name, at(2)).state;
    expect(payable(s.ledger)).toBe(240);
    const settled = settle(s);
    expect(settled.ledger.every((l) => l.status === "SETTLED")).toBe(true);
    expect(payable(settled.ledger)).toBe(0);
  });

  it("settling one kitchen leaves other kitchens' rows PENDING", () => {
    const other = { name: "Powai Lake Canteen", slots: 8 };
    let s = book(base(), "a", "EM-AAAA-0001").state;
    s = book(s, "b", "EM-AAAA-0002", 0, other).state;
    s = scan(s, "EM-AAAA-0001", K.name, at(1)).state;
    s = scan(s, "EM-AAAA-0002", other.name, at(2)).state;
    const settled = settle(s, K.name);
    expect(payable(settled.ledger.filter((l) => l.kitchen === K.name))).toBe(0);
    expect(payable(settled.ledger.filter((l) => l.kitchen === other.name))).toBe(120);
  });
});
