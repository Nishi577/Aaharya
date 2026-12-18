import { beforeEach, describe, expect, it } from "vitest";

import * as auth from "@/authService";
import { destinationFor, guard, validFssai, validMobile, validatePassword, type Session } from "@/lib/access";

const makeSession = (over: Partial<Session> = {}): Session => ({
  id: "u-1",
  role: "WORKER",
  accountStatus: "ACTIVE",
  contactStatus: "VERIFIED",
  approvalStatus: "APPROVED",
  workerVerificationStatus: "VERIFIED",
  fullName: "Test User",
  orgName: "Test Org",
  email: "test@example.com",
  expiresAt: Date.now() + 60_000,
  ...over,
});

describe("Aaharya RBAC and route protection", () => {
  it("routes each role to its own dashboard", () => {
    expect(destinationFor(makeSession({ role: "WORKER" }))).toBe("/worker/dashboard");
    expect(destinationFor(makeSession({ role: "WORKER", workerVerificationStatus: "NOT_SUBMITTED" }))).toBe("/worker/dashboard");
    expect(destinationFor(makeSession({ role: "WORKER", workerVerificationStatus: "PENDING_EMPLOYER_APPROVAL" }))).toBe("/worker/dashboard");
    expect(destinationFor(makeSession({ role: "SPONSOR" }))).toBe("/sponsor/dashboard");
    expect(destinationFor(makeSession({ role: "RESTAURANT" }))).toBe("/kitchen/dashboard");
    expect(destinationFor(makeSession({ role: "COMMUNITY_PARTNER" }))).toBe("/community/dashboard");
    expect(destinationFor(makeSession({ role: "ADMIN" }))).toBe("/admin/dashboard");
  });

  it("sends missing, suspended, disabled, or expired sessions to /auth/login", () => {
    expect(destinationFor(null)).toBe("/auth/login");
    expect(destinationFor(makeSession({ accountStatus: "SUSPENDED" }))).toBe("/auth/login");
    expect(destinationFor(makeSession({ accountStatus: "DISABLED" }))).toBe("/auth/login");
    expect(destinationFor(makeSession({ expiresAt: Date.now() - 1 }))).toBe("/auth/login");
  });

  it("blocks cross-role access while allowing pending workers to view their dashboard", () => {
    expect(guard(null, "ADMIN")).toEqual({ allow: false, to: "/auth/login" });
    expect(guard(makeSession({ role: "WORKER" }), "ADMIN")).toEqual({ allow: false, to: "/worker/dashboard" });
    expect(guard(makeSession({ role: "RESTAURANT" }), "SPONSOR")).toEqual({ allow: false, to: "/kitchen/dashboard" });
    expect(guard(makeSession({ role: "WORKER", workerVerificationStatus: "PENDING_EMPLOYER_APPROVAL" }), "WORKER")).toEqual({
      allow: true,
    });
    expect(guard(makeSession({ role: "SPONSOR", approvalStatus: "PENDING_APPROVAL" }), "SPONSOR")).toEqual({
      allow: false,
      to: "/verification",
    });
    expect(guard(makeSession({ role: "ADMIN" }), "ADMIN")).toEqual({ allow: true });
  });

  it("validates mobile numbers, FSSAI licences, and password rules", () => {
    expect(validMobile("+91 98200 11207")).toBe(true);
    expect(validMobile("12345")).toBe(false);
    expect(validFssai("11522998000431")).toBe(true);
    expect(validFssai("1152299800043")).toBe(false);
    expect(validatePassword("short1").valid).toBe(false);
    expect(validatePassword("onlyletters").valid).toBe(false);
    expect(validatePassword("Aaharya1").valid).toBe(true);
  });
});

describe("Aaharya authentication service (no OTP)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("registers a worker directly without OTP and keeps ShiftProof status as NOT_SUBMITTED", async () => {
    const reg = await auth.registerWorker({
      fullName: "Sunil More",
      email: "sunil@example.com",
      mobile: "98200 55501",
      password: "Password1",
      confirmPassword: "Password1",
      workCategory: "Security Guard",
      preferredMethod: "EMPLOYER",
    });
    expect(reg.ok).toBe(true);
    if (!reg.ok) return;

    expect(reg.session.role).toBe("WORKER");
    expect(reg.session.contactStatus).toBe("VERIFIED");
    expect(reg.session.workerVerificationStatus).toBe("NOT_SUBMITTED");

    const dup = await auth.registerWorker({
      fullName: "Sunil Clone",
      email: "sunil@example.com",
      mobile: "9820055599",
      password: "Password1",
      confirmPassword: "Password1",
      workCategory: "Security Guard",
      preferredMethod: "EMPLOYER",
    });
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.error).toBe("duplicate-email");
  });

  it("onboards new sponsors, kitchens, and community partners immediately for hackathon workflow", async () => {
    const sp = await auth.registerSponsor({
      orgName: "Green Valley Society",
      orgCategory: "Apartment Association",
      isStaffingAgency: false,
      contactPerson: "Anita Rao",
      email: "anita@greenvalley.example",
      mobile: "9820012345",
      address: "12 MG Road",
      location: "Powai",
      supportingDetails: "Society reg 1234",
      password: "Password1",
      confirmPassword: "Password1",
    });
    expect(sp.ok && sp.session.approvalStatus).toBe("APPROVED");

    const kt = await auth.registerKitchen({
      restaurantName: "Night Tiffin Hub",
      ownerName: "Rajesh Shah",
      email: "rajesh@tiffin.example",
      mobile: "9820012346",
      category: "Cloud Kitchen",
      address: "44 Link Road",
      area: "Andheri West",
      operatingHours: "19:00 - 02:00",
      fssaiNumber: "11522998000999",
      supportingInfo: "Hot meals",
      slotsPerNight: 10,
      password: "Password1",
      confirmPassword: "Password1",
    });
    expect(kt.ok && kt.session.approvalStatus).toBe("APPROVED");

    const cp = await auth.registerCommunityPartner({
      orgName: "Seva Trust",
      registrationDetails: "Trust 7781",
      contactPerson: "Meena Verma",
      email: "meena@seva.example",
      mobile: "9820012347",
      address: "Dadar West",
      operatingRegion: "Central Mumbai",
      receivingCapacity: 50,
      acceptedCategories: ["Cooked Hot Meals"],
      password: "Password1",
      confirmPassword: "Password1",
    });
    expect(cp.ok && cp.session.approvalStatus).toBe("APPROVED");
  });

  it("authenticates registered credentials, clears session on logout, and resets passwords", async () => {
    await auth.registerWorker({
      fullName: "Kiran Patil",
      email: "kiran@example.com",
      mobile: "9820055502",
      password: "Password1",
      confirmPassword: "Password1",
      workCategory: "Delivery Partner",
      preferredMethod: "GIG_PLATFORM",
    });
    await auth.logout();
    expect(await auth.getSession()).toBeNull();

    const bad = await auth.login("kiran@example.com", "WrongPass1");
    expect(bad.ok).toBe(false);

    const good = await auth.login("kiran@example.com", "Password1", true);
    expect(good.ok && good.session.role).toBe("WORKER");
    expect((await auth.getSession())?.email).toBe("kiran@example.com");

    const resetReq = await auth.requestPasswordReset("kiran@example.com");
    expect(resetReq.ok).toBe(true);
    if (!resetReq.ok) return;

    const resetDone = await auth.resetPassword("kiran@example.com", resetReq.devResetCode, "NewPass123", "NewPass123");
    expect(resetDone.ok).toBe(true);
    await auth.logout();

    const loginNew = await auth.login("kiran@example.com", "NewPass123");
    expect(loginNew.ok).toBe(true);
  });

  it("prevents non-admins from provisioning admin accounts", async () => {
    const res = await auth.createAdminAccount(makeSession({ role: "WORKER" }), {
      fullName: "Rogue Admin",
      email: "rogue@example.com",
      mobile: "9820099999",
      password: "Password1",
      confirmPassword: "Password1",
    });
    expect(res.ok).toBe(false);
  });
});
