import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import * as auth from "@/authService";
import type { AuthResult } from "@/authService";
import {
  COMMUNITY_POOL_START,
  RESIDENTS_CONTRIBUTED,
  initialProgrammes,
  initialWorkers,
  seedLedger,
  seedLog,
  seedReservations,
  type AccountStatus,
  type Kitchen,
  type LogType,
  type Programme,
  type WorkerStatus,
} from "@/data";
import { isDisabled, workersFromAccounts, type PublicAccount, type Session } from "@/lib/access";
import * as rules from "@/lib/reservations";
import type { ReserveResult, ScanResult, Stamp, State } from "@/lib/reservations";

type Store = State & {
  /** Who is signed in; null when nobody is. Only meaningful once authReady is true. */
  session: Session | null;
  authReady: boolean;
  /** True when a suspended or inactive account was just signed out. */
  kicked: boolean;
  accounts: PublicAccount[];
  signIn: (identifier: string, password: string, remember: boolean) => Promise<AuthResult<{ session: Session }>>;
  /** Finishes registration with the code and signs the new account in. */
  confirmRegistration: (identifier: string, code: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  /** Re-reads the accounts and the session from the auth service. */
  refreshAuth: () => Promise<Session | null>;
  setAccountStatus: (id: string, status: AccountStatus, event: LogType) => Promise<void>;
  /** The worker the worker page is showing. */
  currentWorkerId: string;
  // setCurrentWorker: (id: string) => void;
  /** Reserve a meal for the current worker. */
  reserve: (kitchen: Kitchen) => ReserveResult;
  /** Cancel a reservation and give the credit back. */
  cancel: (reservationId: string) => void;
  /** Kitchen scan of a token. */
  scan: (rawToken: string, kitchen: string) => ScanResult;
  setWorkerStatus: (workerId: string, status: WorkerStatus) => void;
  /** Settle every kitchen, or one kitchen when named. */
  settle: (kitchen?: string) => void;
  addToPool: (amount: number) => void;
  programmes: Programme[];
  contributed: number;
  addProgramme: (p: Omit<Programme, "id">) => void;
  chipIn: (amount: number) => void;
};

const EmberContext = createContext<Store | null>(null);

const initialState: State = {
  workers: initialWorkers,
  reservations: seedReservations,
  ledger: seedLedger,
  log: seedLog,
  pool: COMMUNITY_POOL_START,
};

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
};

const part = () =>
  Math.floor(Math.random() * 0x10000)
    .toString(16)
    .toUpperCase()
    .padStart(4, "0");

function newToken(taken: readonly string[]) {
  let token = `EM-${part()}-${part()}`;
  while (taken.includes(token)) token = `EM-${part()}-${part()}`;
  return token;
}

const statusEvent: Record<AccountStatus, LogType> = {
  VERIFIED: "APPROVED",
  SUSPENDED: "SUSPENDED",
  INACTIVE: "REJECTED",
  PENDING: "REGISTER",
};

export function EmberProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initialState);
  const ref = useRef(state);
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [kicked, setKicked] = useState(false);
  const currentWorkerId = session?.role === "WORKER" ? session.id : "";
  const [accounts, setAccounts] = useState<PublicAccount[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>(initialProgrammes);
  const [contributed, setContributed] = useState(RESIDENTS_CONTRIBUTED);

  const commit = (next: State) => {
    if (next === ref.current) return;
    ref.current = next;
    setState(next);
  };

  const logEvent = (type: LogType, detail: string) =>
    commit({ ...ref.current, log: rules.addLog(ref.current.log, type, "", stamp().time, detail) });

  /** Pulls accounts from the auth service and mirrors the worker accounts into the store. */
  const loadAccounts = async () => {
    const list = await auth.listAccounts();
    setAccounts(list);
    commit({ ...ref.current, workers: workersFromAccounts(list, ref.current.workers) });
    return list;
  };

  const refreshAuth = async (): Promise<Session | null> => {
    await loadAccounts();
    const current = await auth.getSession();
    if (current && isDisabled(current.status)) {
      await auth.logout();
      setSession(null);
      setKicked(true);
      return null;
    }
    setSession(current);
    return current;
  };

  useEffect(() => {
    void refreshAuth().finally(() => setAuthReady(true));
    // Runs once: reads the browser-stored session after the page has loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Holds run out even when the pass is not on screen.
  useEffect(() => {
    const t = window.setInterval(() => {
      const next = rules.expireDue(ref.current, stamp());
      if (next !== ref.current) {
        ref.current = next;
        setState(next);
      }
    }, 500);
    return () => window.clearInterval(t);
  }, []);

  const signIn: Store["signIn"] = async (identifier, password, remember) => {
    const out = await auth.login(identifier, password, remember);
    if (out.ok) {
      await loadAccounts();
      setSession(out.session);
      setKicked(false);
      logEvent("LOGIN", `${out.session.name} · ${out.session.role}`);
    }
    return out;
  };

  const confirmRegistration: Store["confirmRegistration"] = async (identifier, code) => {
    const out = await auth.verifyOtp(identifier, code, "register");
    if (!out.ok) return out;
    await loadAccounts();
    setSession(out.session);
    setKicked(false);
    if (out.session) logEvent("REGISTER", `${out.session.name} · ${out.session.role}`);
    return { ok: true };
  };

  const signOut = async () => {
    await auth.logout();
    setSession(null);
  };

  const setAccountStatus: Store["setAccountStatus"] = async (id, status, event) => {
    await auth.setAccountStatus(id, status);
    const list = await loadAccounts();
    const changed = list.find((a) => a.id === id);
    if (changed) logEvent(event, `${changed.name} · ${changed.role} · now ${status}`);
  };

  const reserve = (kitchen: Kitchen): ReserveResult => {
    const worker = ref.current.workers.find((w) => w.id === currentWorkerId);
    const out = rules.reserve(
      ref.current,
      {
        workerId: worker?.id ?? "",
        sponsor: worker?.org ?? "",
        kitchen,
        token: newToken(ref.current.reservations.map((r) => r.token)),
      },
      stamp(),
    );
    commit(out.state);
    return out.result;
  };

  const scan = (rawToken: string, kitchen: string): ScanResult => {
    const out = rules.scan(ref.current, rawToken, kitchen, stamp());
    commit(out.state);
    return out.result;
  };

  const addProgramme = (p: Omit<Programme, "id">) =>
    setProgrammes((prev) => [...prev, { ...p, id: `PRG-${String(413 + prev.length - 1).padStart(4, "0")}` }]);

  return (
    <EmberContext.Provider
      value={{
        ...state,
        session,
        authReady,
        kicked,
        accounts,
        currentWorkerId,
        signIn,
        confirmRegistration,
        signOut,
        refreshAuth,
        setAccountStatus,
        reserve,
        cancel: (id) => commit(rules.release(ref.current, id, "CANCELLED", stamp())),
        scan,
        setWorkerStatus: (id, status) => void setAccountStatus(id, status, statusEvent[status]),
        settle: (kitchen) => commit(rules.settle(ref.current, kitchen)),
        addToPool: (amount) => commit(rules.addToPool(ref.current, amount)),
        programmes,
        contributed,
        addProgramme,
        chipIn: (amount) => setContributed((n) => n + amount),
      }}
    >
      {children}
    </EmberContext.Provider>
  );
}

export function useEmber() {
  const store = useContext(EmberContext);
  if (!store) throw new Error("useEmber must be used inside EmberProvider");
  return store;
}
