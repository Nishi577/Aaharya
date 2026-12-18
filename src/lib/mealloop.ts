import type {
  CommunityPartner,
  DonationReservation,
  FoodBatch,
  FoodHandoff,
} from "@/types/warmshift";

export type MealLoopResult<T> = { ok: true; data: T } | { ok: false; error: string };

export function isBatchPastDeadline(batch: Pick<FoodBatch, "safeConsumeBy">, nowMs = Date.now()): boolean {
  const deadlineMs = Date.parse(batch.safeConsumeBy);
  if (Number.isNaN(deadlineMs)) return false;
  return deadlineMs <= nowMs;
}

/**
 * Releases an eligible kitchen food batch to MealLoop redistribution.
 * Never automatically classifies food as safe or extends its declared deadline.
 */
export function releaseBatchToMealLoop(
  batch: FoodBatch,
  foodSafetyConfirmed: boolean,
  nowIso: string,
  nowMs = Date.now(),
): MealLoopResult<FoodBatch> {
  if (!foodSafetyConfirmed) {
    return { ok: false, error: "You must explicitly confirm food handling and preparation safety." };
  }
  if (batch.remainingQuantity <= 0) {
    return { ok: false, error: "No remaining quantity available to release." };
  }
  if (isBatchPastDeadline(batch, nowMs)) {
    return { ok: false, error: "Batch has passed its declared safe-consumption deadline and cannot be released." };
  }
  return {
    ok: true,
    data: {
      ...batch,
      foodSafetyConfirmed: true,
      channel: "MEALLOOP_SURPLUS",
      status: "RELEASED",
      releasedAt: nowIso,
    },
  };
}

export function reserveSurplusForPartner(
  batch: FoodBatch,
  partner: CommunityPartner,
  quantity: number,
  nowIso: string,
  nowMs = Date.now(),
): MealLoopResult<{ batch: FoodBatch; reservation: DonationReservation }> {
  if (partner.approvalStatus !== "APPROVED") {
    return { ok: false, error: "Only approved community partners can reserve surplus food." };
  }
  if (batch.channel !== "MEALLOOP_SURPLUS" || batch.status !== "RELEASED") {
    return { ok: false, error: "This batch is not currently available for community redistribution." };
  }
  if (isBatchPastDeadline(batch, nowMs)) {
    return { ok: false, error: "Safe-consumption deadline has passed for this batch." };
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > batch.remainingQuantity) {
    return { ok: false, error: `Select between 1 and ${batch.remainingQuantity} portions.` };
  }

  const remaining = batch.remainingQuantity - quantity;
  const updatedBatch: FoodBatch = {
    ...batch,
    remainingQuantity: remaining,
    status: remaining === 0 ? "RESERVED" : "RELEASED",
  };

  const reservation: DonationReservation = {
    id: `DON-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 6)}`.toUpperCase(),
    batchId: batch.id,
    kitchenId: batch.kitchenId,
    kitchenName: batch.kitchenName,
    partnerId: partner.id,
    partnerName: partner.name,
    quantityReserved: quantity,
    status: "RESERVED",
    reservedAt: nowIso,
  };

  return { ok: true, data: { batch: updatedBatch, reservation } };
}

export function confirmPickupForReservation(
  reservation: DonationReservation,
  handedOverBy: string,
  nowIso: string,
): MealLoopResult<{ reservation: DonationReservation; handoff: FoodHandoff }> {
  if (reservation.status !== "RESERVED") {
    return { ok: false, error: "Only reserved pickups can be confirmed." };
  }
  const updatedReservation: DonationReservation = {
    ...reservation,
    status: "PICKUP_CONFIRMED",
  };
  const handoff: FoodHandoff = {
    id: `HND-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 6)}`.toUpperCase(),
    donationReservationId: reservation.id,
    batchId: reservation.batchId,
    kitchenId: reservation.kitchenId,
    kitchenName: reservation.kitchenName,
    partnerId: reservation.partnerId,
    partnerName: reservation.partnerName,
    quantityReserved: reservation.quantityReserved,
    pickedUpAt: nowIso,
    handedOverBy,
  };
  return { ok: true, data: { reservation: updatedReservation, handoff } };
}

export function acknowledgeHandoffReceipt(
  reservation: DonationReservation,
  handoff: FoodHandoff,
  actualQuantityReceived: number,
  conditionNotes: string,
  receivedBy: string,
  nowIso: string,
): MealLoopResult<{ reservation: DonationReservation; handoff: FoodHandoff }> {
  if (reservation.status !== "PICKUP_CONFIRMED" && reservation.status !== "RESERVED") {
    return { ok: false, error: "This donation reservation cannot be acknowledged." };
  }
  if (!Number.isInteger(actualQuantityReceived) || actualQuantityReceived < 0) {
    return { ok: false, error: "Enter a valid non-negative integer for received portions." };
  }
  const updatedReservation: DonationReservation = {
    ...reservation,
    status: "COMPLETED",
  };
  const updatedHandoff: FoodHandoff = {
    ...handoff,
    actualQuantityReceived,
    conditionNotes: conditionNotes.trim(),
    pickedUpAt: handoff.pickedUpAt ?? nowIso,
    acknowledgedAt: nowIso,
    receivedBy,
  };
  return { ok: true, data: { reservation: updatedReservation, handoff: updatedHandoff } };
}
