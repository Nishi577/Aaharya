import { createFileRoute } from "@tanstack/react-router";
import { Plus, Recycle } from "lucide-react";
import { useState, type FormEvent } from "react";

import { RequireRole } from "@/components/require-role";
import { kitchenNav } from "@/components/role-navs";
import { btnAmber, btnPrimary, Card, Chip, DashboardShell, tdCls, thCls } from "@/components/warmshift";
import { MEAL_PRICE, rupees } from "@/data";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/kitchen/listings")({
  head: () => ({ meta: [{ title: "Listings & MealLoop — Aaharya" }] }),
  component: () => (
    <RequireRole allowed="RESTAURANT">
      <KitchenListingsPage />
    </RequireRole>
  ),
});

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm focus-visible:border-primary";

function KitchenListingsPage() {
  const {
    session,
    kitchenPartners,
    mealListings,
    foodBatches,
    donationReservations,
    createMealListing,
    createSurplusBatch,
    releaseBatchToMealLoop,
    confirmSurplusPickup,
  } = useWarmShift();

  // New meal listing state
  const [title, setTitle] = useState("Hot Winter Dinner Box");
  const [description, setDescription] = useState("Dal tadka, steamed rice, 2 rotis & sabzi");
  const [totalSlots, setTotalSlots] = useState("10");
  const [pickupWindow, setPickupWindow] = useState("9:00 PM – 2:00 AM");
  const [preparedAt, setPreparedAt] = useState("2026-12-18T20:00");
  const [safeConsumeBy, setSafeConsumeBy] = useState("2026-12-19T02:00");
  const [dietaryInfo, setDietaryInfo] = useState("Vegetarian · Freshly cooked");
  const [allergens, setAllergens] = useState("Wheat (Gluten)");
  const [handlingRequirements, setHandlingRequirements] = useState("Keep hot above 60°C in sealed boxes");
  const [foodSafetyConfirmed, setFoodSafetyConfirmed] = useState(false);

  // Surplus batch state
  const [surplusDesc, setSurplusDesc] = useState("");
  const [surplusQty, setSurplusQty] = useState("8");
  const [surplusPreparedAt, setSurplusPreparedAt] = useState("2026-12-18T21:00");
  const [surplusSafeBy, setSurplusSafeBy] = useState("2026-12-19T02:00");
  const [surplusAllergens, setSurplusAllergens] = useState("Wheat (Gluten)");
  const [surplusHandling, setSurplusHandling] = useState("Keep hot & sealed during transport");
  const [surplusSafeCheck, setSurplusSafeCheck] = useState(false);

  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  if (!session) return null;
  const kitchen = kitchenPartners.find((k) => k.ownerUserId === session.id);
  const kitchenName = kitchen?.name ?? session.orgName;
  const myListings = mealListings.filter((l) => l.kitchenName === kitchenName);
  const myBatches = foodBatches.filter((b) => b.kitchenName === kitchenName);
  const myDonations = donationReservations.filter((d) => d.kitchenName === kitchenName);

  const handleCreateListing = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMsg("");
    const res = createMealListing({
      title,
      description,
      price: MEAL_PRICE,
      subsidisedPrice: 50,
      pickupWindow,
      totalSlots: Math.max(1, Number(totalSlots) || 10),
      preparedAt: new Date(preparedAt).toISOString(),
      safeConsumeBy: new Date(safeConsumeBy).toISOString(),
      dietaryInfo,
      allergens,
      handlingRequirements,
      foodSafetyConfirmed,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setMsg("Published new meal listing with linked FoodPass batch.");
    setFoodSafetyConfirmed(false);
  };

  const handleCreateSurplus = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMsg("");
    const res = createSurplusBatch({
      foodDescription: surplusDesc,
      quantity: Math.max(1, Number(surplusQty) || 5),
      preparedAt: new Date(surplusPreparedAt).toISOString(),
      safeConsumeBy: new Date(surplusSafeBy).toISOString(),
      dietaryInfo: "Fresh unclaimed evening surplus",
      allergens: surplusAllergens,
      handlingRequirements: surplusHandling,
      foodSafetyConfirmed: surplusSafeCheck,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setMsg("Released unclaimed surplus FoodPass batch to approved Community Partners via MealLoop.");
    setSurplusDesc("");
    setSurplusSafeCheck(false);
  };

  const handleReleaseExisting = (batchId: string) => {
    setError("");
    setMsg("");
    const res = releaseBatchToMealLoop(batchId, true);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setMsg(`Batch ${batchId} released to MealLoop for approved community partners.`);
  };

  return (
    <DashboardShell roleLabel="Approved Kitchen" orgName={kitchenName} items={kitchenNav}>
      <p className="label-mono text-accent">Meal Inventory, FoodPass &amp; MealLoop</p>
      <h1 className="mt-1 text-3xl font-semibold text-primary">Meal Listings &amp; Surplus Redistribution</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Paid meal listings and MealLoop surplus donations are strictly separated and tracked via FoodPass Batch IDs.
      </p>

      {msg ? <p role="status" className="mt-4 rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-medium text-success">{msg}</p> : null}
      {error ? <p role="alert" className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{error}</p> : null}

      <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Publish Paid / Sponsored Meal Listing */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold text-primary">Publish Night Meal Listing</h2>
          <form onSubmit={handleCreateListing} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium sm:col-span-2">
              Meal Title
              <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} required />
            </label>
            <label className="block text-xs font-medium sm:col-span-2">
              Food Description
              <input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} required />
            </label>
            <label className="block text-xs font-medium">
              Meal Slots Tonight
              <input type="number" min={1} className={inputCls} value={totalSlots} onChange={(e) => setTotalSlots(e.target.value)} required />
            </label>
            <label className="block text-xs font-medium">
              Pickup Window
              <input className={inputCls} value={pickupWindow} onChange={(e) => setPickupWindow(e.target.value)} required />
            </label>
            <label className="block text-xs font-medium">
              Preparation Time
              <input type="datetime-local" className={inputCls} value={preparedAt} onChange={(e) => setPreparedAt(e.target.value)} required />
            </label>
            <label className="block text-xs font-medium">
              Declared Safe-Consumption Deadline
              <input type="datetime-local" className={inputCls} value={safeConsumeBy} onChange={(e) => setSafeConsumeBy(e.target.value)} required />
            </label>
            <label className="block text-xs font-medium">
              Dietary Info
              <input className={inputCls} value={dietaryInfo} onChange={(e) => setDietaryInfo(e.target.value)} />
            </label>
            <label className="block text-xs font-medium">
              Allergens
              <input className={inputCls} value={allergens} onChange={(e) => setAllergens(e.target.value)} />
            </label>
            <label className="block text-xs font-medium sm:col-span-2">
              Handling Requirements
              <input className={inputCls} value={handlingRequirements} onChange={(e) => setHandlingRequirements(e.target.value)} />
            </label>
            <label className="flex items-start gap-2.5 text-xs sm:col-span-2">
              <input
                type="checkbox"
                checked={foodSafetyConfirmed}
                onChange={(e) => setFoodSafetyConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-primary"
              />
              <span>I confirm this FoodPass batch is freshly prepared, sealed, and declared within safe consumption hours.</span>
            </label>
            <div className="sm:col-span-2 pt-2">
              <button type="submit" className={btnPrimary}><Plus className="h-4 w-4" /> Publish Listing</button>
            </div>
          </form>
        </Card>

        {/* MealLoop Surplus Release */}
        <Card className="p-6">
          <div className="flex items-center gap-2 text-success">
            <Recycle className="h-5 w-5" />
            <h2 className="text-xl font-semibold text-primary">MealLoop · Release Unclaimed Surplus</h2>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Donations are separated from paid transactions. Deadlines are never auto-extended.
          </p>
          <form onSubmit={handleCreateSurplus} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium sm:col-span-2">
              Surplus Food Description
              <input
                className={inputCls}
                value={surplusDesc}
                onChange={(e) => setSurplusDesc(e.target.value)}
                placeholder="e.g., 12 unclaimed evening rotis & dal trays"
                required
              />
            </label>
            <label className="block text-xs font-medium">
              Portions Available
              <input type="number" min={1} className={inputCls} value={surplusQty} onChange={(e) => setSurplusQty(e.target.value)} required />
            </label>
            <label className="block text-xs font-medium">
              Allergens
              <input className={inputCls} value={surplusAllergens} onChange={(e) => setSurplusAllergens(e.target.value)} />
            </label>
            <label className="block text-xs font-medium">
              Preparation Time
              <input type="datetime-local" className={inputCls} value={surplusPreparedAt} onChange={(e) => setSurplusPreparedAt(e.target.value)} required />
            </label>
            <label className="block text-xs font-medium">
              Declared Safe-Use Deadline
              <input type="datetime-local" className={inputCls} value={surplusSafeBy} onChange={(e) => setSurplusSafeBy(e.target.value)} required />
            </label>
            <label className="block text-xs font-medium sm:col-span-2">
              Handling Requirements
              <input className={inputCls} value={surplusHandling} onChange={(e) => setSurplusHandling(e.target.value)} required />
            </label>
            <label className="flex items-start gap-2.5 text-xs sm:col-span-2">
              <input
                type="checkbox"
                checked={surplusSafeCheck}
                onChange={(e) => setSurplusSafeCheck(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-primary"
              />
              <span>I explicitly declare this food was hygienically stored and is safe before the stated deadline.</span>
            </label>
            <div className="sm:col-span-2 pt-2">
              <button type="submit" className={btnAmber}><Recycle className="h-4 w-4" /> Release to MealLoop Partners</button>
            </div>
          </form>
        </Card>
      </div>

      {/* FoodPass Batches & Active Listings */}
      <h2 className="mt-9 text-xl font-semibold text-primary">FoodPass Batch Traceability ({myBatches.length})</h2>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Batch ID</th>
              <th className={thCls}>Food &amp; Allergens</th>
              <th className={thCls}>Qty</th>
              <th className={thCls}>Use-By Deadline</th>
              <th className={thCls}>Channel &amp; Status</th>
              <th className={thCls}>Action</th>
            </tr>
          </thead>
          <tbody>
            {myBatches.map((b) => (
              <tr key={b.id}>
                <td className={`${tdCls} font-mono text-xs font-semibold text-primary`}>{b.id}</td>
                <td className={tdCls}>
                  <p className="font-medium">{b.foodDescription}</p>
                  <p className="text-xs text-muted-foreground">{b.dietaryInfo} · Allergens: {b.allergens}</p>
                </td>
                <td className={`${tdCls} font-mono`}>{b.remainingQuantity}/{b.quantity}</td>
                <td className={`${tdCls} font-mono text-xs`}>{new Date(b.safeConsumeBy).toLocaleString("en-IN")}</td>
                <td className={tdCls}>
                  <div className="flex flex-wrap gap-1.5">
                    <Chip status={b.channel} />
                    <Chip status={b.status} />
                  </div>
                </td>
                <td className={tdCls}>
                  {b.channel === "MARKETPLACE" && b.remainingQuantity > 0 ? (
                    <button
                      type="button"
                      onClick={() => handleReleaseExisting(b.id)}
                      className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:border-primary"
                    >
                      Release Surplus to MealLoop
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* MealLoop Community Pickup Confirmations */}
      {myDonations.length > 0 ? (
        <>
          <h2 className="mt-9 text-xl font-semibold text-primary">Community Partner Surplus Pickups</h2>
          <Card className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={thCls}>Donation ID</th>
                  <th className={thCls}>Partner</th>
                  <th className={thCls}>Batch &amp; Qty</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Handover</th>
                </tr>
              </thead>
              <tbody>
                {myDonations.map((d) => (
                  <tr key={d.id}>
                    <td className={`${tdCls} font-mono text-xs`}>{d.id}</td>
                    <td className={tdCls}>{d.partnerName}</td>
                    <td className={tdCls}>{d.batchId} · {d.quantityReserved} portions</td>
                    <td className={tdCls}><Chip status={d.status} /></td>
                    <td className={tdCls}>
                      {d.status === "RESERVED" ? (
                        <button type="button" onClick={() => confirmSurplusPickup(d.id)} className={btnPrimary}>
                          Confirm Pickup Handover
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      ) : null}

      <h2 className="mt-9 text-xl font-semibold text-primary">Active Meal Listings ({myListings.length})</h2>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thCls}>Title</th>
              <th className={thCls}>Price</th>
              <th className={thCls}>Slots</th>
              <th className={thCls}>FoodPass Batch</th>
              <th className={thCls}>Pickup Window</th>
            </tr>
          </thead>
          <tbody>
            {myListings.map((l) => (
              <tr key={l.id}>
                <td className={tdCls}>
                  <p className="font-semibold text-primary">{l.title}</p>
                  <p className="text-xs text-muted-foreground">{l.description}</p>
                </td>
                <td className={`${tdCls} font-mono`}>{rupees(l.price)}</td>
                <td className={`${tdCls} font-mono`}>{l.totalSlots}</td>
                <td className={`${tdCls} font-mono text-xs`}>{l.batchId}</td>
                <td className={tdCls}>{l.pickupWindow}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </DashboardShell>
  );
}
