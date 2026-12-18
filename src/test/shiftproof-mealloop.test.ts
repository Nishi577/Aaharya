import { describe, expect, it } from "vitest";

import {
  acknowledgeHandoffReceipt,
  confirmPickupForReservation,
  releaseBatchToMealLoop,
  reserveSurplusForPartner,
} from "@/lib/mealloop";
import {
  canEmployerVerify,
  canPartnerConfirm,
  checkMealEligibility,
  createWorkerPass,
  initialStatusForPathway,
  validateShiftActivationCode,
} from "@/lib/shiftproof";
import type {
  CommunityPartner,
  FoodBatch,
  Organisation,
  ShiftSession,
  SponsorProgramme,
  WorkShift,
  WorkerProfile,
} from "@/types/warmshift";

describe("ShiftProof verification & shift eligibility", () => {
  it("maps initial verification statuses accurately by pathway", () => {
    expect(initialStatusForPathway("EMPLOYER")).toBe("PENDING_EMPLOYER_APPROVAL");
    expect(initialStatusForPathway("COMMUNITY")).toBe("PENDING_PARTNER_APPROVAL");
    expect(initialStatusForPathway("GIG_PLATFORM")).toBe("PENDING_ADMIN_REVIEW");
  });

  it("allows employer admins to verify only approved org workers belonging to their org", () => {
    const orgA: Pick<Organisation, "id" | "approvalStatus"> = { id: "org-a", approvalStatus: "APPROVED" };
    const orgPending: Pick<Organisation, "id" | "approvalStatus"> = { id: "org-p", approvalStatus: "PENDING_APPROVAL" };

    expect(
      canEmployerVerify(orgA, {
        pathway: "EMPLOYER",
        targetOrganisationId: "org-a",
        status: "PENDING_EMPLOYER_APPROVAL",
      }),
    ).toBe(true);

    expect(
      canEmployerVerify(orgA, {
        pathway: "EMPLOYER",
        targetOrganisationId: "org-other",
        status: "PENDING_EMPLOYER_APPROVAL",
      }),
    ).toBe(false);

    expect(
      canEmployerVerify(orgPending, {
        pathway: "EMPLOYER",
        targetOrganisationId: "org-p",
        status: "PENDING_EMPLOYER_APPROVAL",
      }),
    ).toBe(false);
  });

  it("enforces community partner confirmation ownership and approval", () => {
    expect(
      canPartnerConfirm("cp-1", true, {
        pathway: "COMMUNITY",
        targetPartnerId: "cp-1",
        status: "PENDING_PARTNER_APPROVAL",
      }),
    ).toBe(true);
    expect(
      canPartnerConfirm("cp-1", false, {
        pathway: "COMMUNITY",
        targetPartnerId: "cp-1",
        status: "PENDING_PARTNER_APPROVAL",
      }),
    ).toBe(false);
  });

  it("enforces active shift session and sponsor programme rules before meal redemption", () => {
    const worker: Pick<WorkerProfile, "userId" | "workCategory" | "verificationStatus" | "organisationId" | "credits"> = {
      userId: "w-1",
      workCategory: "Security Guard",
      verificationStatus: "VERIFIED",
      organisationId: "org-1",
      credits: 10,
    };

    const activeShift: ShiftSession = {
      id: "ses-1",
      workerId: "w-1",
      pathway: "EMPLOYER",
      organisationId: "org-1",
      startedAt: new Date("2026-12-18T20:00:00").getTime(),
      expiresAt: new Date("2026-12-19T06:00:00").getTime(),
      active: true,
      mealsRedeemedThisShift: 0,
    };

    const programme: SponsorProgramme = {
      id: "PRG-1",
      organisationId: "org-1",
      organisationName: "Lotus Heights",
      name: "Night Security",
      group: "Security",
      eligibleCategories: ["Security Guard"],
      allowedHoursStart: "20:00",
      allowedHoursEnd: "06:00",
      maxMealsPerShift: 1,
      eligibleWorkerIds: [],
      expiryDate: "2027-03-31",
      mealsAllocated: 30,
      capPerMeal: 120,
      active: true,
      createdAt: "2026-12-01",
    };

    // Missing active shift -> blocked
    const noShift = checkMealEligibility({
      worker,
      accountActive: true,
      shiftSession: undefined,
      programmes: [programme],
      now: new Date("2026-12-18T22:00:00"),
    });
    expect(noShift.eligible).toBe(false);

    // Valid shift inside allowed hours -> eligible
    const ok = checkMealEligibility({
      worker,
      accountActive: true,
      shiftSession: activeShift,
      programmes: [programme],
      now: new Date("2026-12-18T22:00:00"),
    });
    expect(ok.eligible).toBe(true);

    // Exceeded shift meal cap -> blocked
    const overCap = checkMealEligibility({
      worker,
      accountActive: true,
      shiftSession: { ...activeShift, mealsRedeemedThisShift: 1 },
      programmes: [programme],
      now: new Date("2026-12-18T22:00:00"),
    });
    expect(overCap.eligible).toBe(false);

    // Outside allowed hours -> blocked
    const daytime = checkMealEligibility({
      worker,
      accountActive: true,
      shiftSession: activeShift,
      programmes: [programme],
      now: new Date("2026-12-18T14:00:00"),
    });
    expect(daytime.eligible).toBe(false);
  });

  it("validates shift activation codes and issues unique WorkerPass credentials", () => {
    const shifts: WorkShift[] = [
      {
        id: "shf-1",
        organisationId: "org-1",
        title: "Night Gate",
        workCategory: "Security Guard",
        shiftWindow: "22:00 - 06:00",
        activationCode: "LOTUS-N1",
        date: "2026-12-18",
        active: true,
        createdAt: "2026-12-18",
      },
    ];
    expect(validateShiftActivationCode(shifts, "org-1", "lotus-n1")?.id).toBe("shf-1");
    expect(validateShiftActivationCode(shifts, "org-1", "WRONG")).toBeUndefined();

    const pass = createWorkerPass({
      workerId: "w-1",
      workerCode: "WS-WRK-1042",
      workerName: "Ramesh Yadav",
      verificationMethod: "EMPLOYER",
      verificationSource: "Lotus Heights Society",
      workCategory: "Security Guard",
      nowIso: "2026-12-18T20:00:00Z",
    });
    expect(pass.uniqueWorkerId).toBe("WS-WRK-1042");
    expect(pass.qrCredential).toMatch(/^WS-/);
    expect(pass.status).toBe("ACTIVE");
  });
});

describe("MealLoop and FoodPass traceability", () => {
  const batch: FoodBatch = {
    id: "FP-TEST-01",
    kitchenId: "k1",
    kitchenName: "Annapurna Tiffin Kitchen",
    foodDescription: "Dal, Rice & 20 Rotis",
    quantity: 10,
    remainingQuantity: 10,
    preparedAt: "2026-12-18T20:00:00Z",
    safeConsumeBy: "2026-12-19T02:00:00Z",
    dietaryInfo: "Vegetarian",
    allergens: "Wheat",
    handlingRequirements: "Keep hot and sealed",
    foodSafetyConfirmed: false,
    channel: "MARKETPLACE",
    status: "ACTIVE",
    createdAt: "2026-12-18T20:00:00Z",
  };

  const approvedPartner: CommunityPartner = {
    id: "cp-1",
    ownerUserId: "u-cp",
    name: "Asha Community Kitchen",
    registrationDetails: "Trust 100",
    contactPerson: "Sunita",
    email: "asha@example.com",
    mobile: "9820088101",
    address: "Versova",
    operatingRegion: "Andheri West",
    receivingCapacity: 50,
    acceptedCategories: ["Cooked Hot Meals"],
    approvalStatus: "APPROVED",
    createdAt: "2026-10-01",
    updatedAt: "2026-10-01",
  };

  it("requires explicit safety declaration and rejects expired batches", () => {
    const unchecked = releaseBatchToMealLoop(batch, false, "2026-12-18T23:00:00Z", Date.parse("2026-12-18T23:00:00Z"));
    expect(unchecked.ok).toBe(false);

    const expired = releaseBatchToMealLoop(batch, true, "2026-12-19T03:00:00Z", Date.parse("2026-12-19T03:00:00Z"));
    expect(expired.ok).toBe(false);

    const released = releaseBatchToMealLoop(batch, true, "2026-12-18T23:00:00Z", Date.parse("2026-12-18T23:00:00Z"));
    expect(released.ok && released.data.status).toBe("RELEASED");
    expect(released.ok && released.data.channel).toBe("MEALLOOP_SURPLUS");
  });

  it("completes reserve -> confirm pickup -> acknowledge actual quantity received", () => {
    const released = releaseBatchToMealLoop(batch, true, "2026-12-18T23:00:00Z", Date.parse("2026-12-18T23:00:00Z"));
    if (!released.ok) throw new Error("expected release");

    const unapproved = reserveSurplusForPartner(
      released.data,
      { ...approvedPartner, approvalStatus: "PENDING_APPROVAL" },
      6,
      "2026-12-18T23:10:00Z",
      Date.parse("2026-12-18T23:10:00Z"),
    );
    expect(unapproved.ok).toBe(false);

    const reserved = reserveSurplusForPartner(
      released.data,
      approvedPartner,
      6,
      "2026-12-18T23:10:00Z",
      Date.parse("2026-12-18T23:10:00Z"),
    );
    expect(reserved.ok).toBe(true);
    if (!reserved.ok) return;
    expect(reserved.data.batch.remainingQuantity).toBe(4);

    const pickup = confirmPickupForReservation(reserved.data.reservation, "Kavita", "2026-12-18T23:30:00Z");
    expect(pickup.ok).toBe(true);
    if (!pickup.ok) return;

    const ack = acknowledgeHandoffReceipt(
      pickup.data.reservation,
      pickup.data.handoff,
      5,
      "5 trays received intact, 1 spilled",
      "Sunita",
      "2026-12-18T23:45:00Z",
    );
    expect(ack.ok).toBe(true);
    if (!ack.ok) return;
    expect(ack.data.reservation.status).toBe("COMPLETED");
    expect(ack.data.handoff.actualQuantityReceived).toBe(5);
  });
});
