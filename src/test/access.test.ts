import { beforeEach, describe, expect, it } from "vitest";

import * as auth from "@/authService";
import { DEMO_PASSWORD } from "@/data";
import { destinationFor, guard, validFssai, validMobile, verifierFor, workersFromAccounts } from "@/lib/access";

describe("where each account goes", () => {
  it("sends each role to its own dashboard after login", () => {
    expect(destinationFor({ role: "WORKER", status: "VERIFIED" })).toBe("/worker");
    expect(destinationFor({ role: "SPONSOR", status: "VERIFIED" })).toBe("/sponsor");
    expect(destinationFor({ role: "RESTAURANT", status: "VERIFIED" })).toBe("/kitchen");
    expect(destinationFor({ role: "ADMIN", status: "VERIFIED" })).toBe("/admin");
  });

  it("sends a PENDING account to the waiting screen and a disabled one back to login", () => {
    expect(destinationFor({ role: "WORKER", status: "PENDING" })).toBe("/pending");
    expect(destinationFor({ role: "WORKER", status: "SUSPENDED" })).toBe("/login");
    expect(destinationFor({ role: "SPONSOR", status: "INACTIVE" })).toBe("/login");
  });

  it("guards a page: no session to /login, wrong role to that user's own dashboard", () => {
    expect(guard(null, "ADMIN")).toEqual({ allow: false, to: "/login" });
    expect(guard({ role: "WORKER", status: "VERIFIED" }, "ADMIN")).toEqual({ allow: false, to: "/worker" });
    expect(guard({ role: "RESTAURANT", status: "VERIFIED" }, "SPONSOR")).toEqual({ allow: false, to: "/kitchen" });
    expect(guard({ role: "WORKER", status: "PENDING" }, "WORKER")).toEqual({ allow: false, to: "/pending" });
    expect(guard({ role: "ADMIN", status: "VERIFIED" }, "ADMIN")).toEqual({ allow: true });
  });

  it("workers are verified by their sponsor, sponsors and kitchens by Admin", () => {
    expect(verifierFor({ role: "WORKER", org: "Lotus Heights Society" })).toBe("Lotus Heights Society");
    expect(verifierFor({ role: "SPONSOR", org: "Lotus Heights Society" })).toBe("Ember Admin");
    expect(verifierFor({ role: "RESTAURANT", org: "Marol Naka Rasoi" })).toBe("Ember Admin");
  });

  it("validates mobile and FSSAI numbers", () => {
    expect(validMobile("+91 98200 11207")).toBe(true);
    expect(validMobile("12345")).toBe(false);
    expect(validFssai("11522998000431")).toBe(true);
    expect(validFssai("1152299800043")).toBe(false);
  });
});

describe("mock auth service", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("login returns the role stored on the account", async () => {
    const out = await auth.login("admin@lotusheights.in", DEMO_PASSWORD);
    expect(out.ok && out.session.role).toBe("SPONSOR");
    expect((await auth.getSession())?.id).toBe("s-lotus");
    await auth.logout();
    expect(await auth.getSession()).toBeNull();
  });

  it("refuses a wrong password and a suspended or inactive account", async () => {
    expect(await auth.login("9820011207", "wrong-password")).toEqual({ ok: false, error: "invalid" });
    expect(await auth.login("9820011211", DEMO_PASSWORD)).toEqual({ ok: false, error: "disabled" });
    expect(await auth.login("9820011212", DEMO_PASSWORD)).toEqual({ ok: false, error: "disabled" });
    expect(await auth.getSession()).toBeNull();
  });

  it("registers a PENDING account that needs the code 123456", async () => {
    const reg = await auth.register({
      role: "WORKER",
      name: "Sunil More",
      org: "Lotus Heights Society",
      mobile: "98200 55501",
      email: "",
      password: "nightshift1",
      detail: "Employee ID LH-NS-20",
    });
    expect(reg).toEqual({ ok: true, identifier: "9820055501" });
    expect(await auth.login("9820055501", "nightshift1")).toEqual({ ok: false, error: "unconfirmed" });
    expect(await auth.verifyOtp("9820055501", "000000")).toEqual({ ok: false, error: "otp" });
    const ok = await auth.verifyOtp("9820055501", "123456");
    expect(ok.ok && ok.session?.status).toBe("PENDING");
    expect(ok.ok && ok.session?.role).toBe("WORKER");
  });

  it("a status change shows on the next session read and in the workers list", async () => {
    await auth.login("9820011207", DEMO_PASSWORD);
    await auth.setAccountStatus("w-ramesh", "SUSPENDED");
    expect((await auth.getSession())?.status).toBe("SUSPENDED");
    const workers = workersFromAccounts(await auth.listAccounts(), [
      { id: "w-ramesh", name: "Ramesh Yadav", org: "Lotus Heights Society", post: "Main gate", status: "VERIFIED", credits: 5 },
    ]);
    expect(workers.find((w) => w.id === "w-ramesh")).toMatchObject({ status: "SUSPENDED", credits: 5 });
  });

  it("resets a password only with the right code", async () => {
    expect(await auth.forgotPassword("nobody@example.com")).toEqual({ ok: false, error: "not-found" });
    expect(await auth.forgotPassword("admin@ember.in")).toEqual({ ok: true });
    expect(await auth.resetPassword("admin@ember.in", "111111", "newpassword1")).toEqual({ ok: false, error: "otp" });
    expect(await auth.resetPassword("admin@ember.in", "123456", "newpassword1")).toEqual({ ok: true });
    expect((await auth.login("admin@ember.in", "newpassword1")).ok).toBe(true);
  });
});
