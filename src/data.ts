import type {
  AuditLog,
  CommunityPartner,
  CreditTransaction,
  DonationReservation,
  FoodBatch,
  FoodHandoff,
  Funding,
  KitchenPartner,
  LogEvent,
  LogType,
  MealListing,
  NotificationItem,
  Organisation,
  OrganisationMember,
  ReservationStatus,
  RestaurantSettlement,
  SponsorProgramme,
  WorkShift,
  WorkerInvitation,
  WorkerPass,
  WorkerProfile,
  WorkerVerification,
  VerificationEvidence,
  ShiftSession,
} from "@/types/warmshift";

export type { Funding, LogEvent, LogType, ReservationStatus };
export type PassStatus = "ACTIVE" | "REDEEMED" | "RESERVED" | "EXPIRED";
export type WorkerStatus = "PENDING" | "VERIFIED" | "SUSPENDED" | "INACTIVE";
export type AccountStatus = WorkerStatus;

export type Worker = {
  id: string;
  name: string;
  org: string;
  post: string;
  status: WorkerStatus;
  credits: number;
};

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
  expiresAt: number | null;
  redeemedTime: string | null;
  listingId?: string | undefined;
  batchId?: string | undefined;
  programmeId?: string | undefined;
  workerPays?: number | undefined;
};

export type LedgerRow = {
  token: string;
  kitchen: string;
  meal: string;
  amount: number;
  status: "PENDING" | "SETTLED";
};

export const BRAND_NAME = "Aaharya";
export const TAGLINE = "A little warmth for those who keep the city running.";
export const HERO_HEADLINE = "Long shifts deserve warm meals.";
export const HERO_DESCRIPTION = "A little warmth for those who keep our cities running after dark.";

export const sponsor = {
  name: "Lotus Heights Society",
  group: "Night Security",
  location: "Andheri West, Mumbai",
};

export const PASS_CODE = "WS-7F3A-91C2";
export const MEAL_PRICE = 120;
export const MEALS_PER_MONTH = 30;
export const INITIAL_MEALS_LEFT = 18;
export const COMMUNITY_POOL_START = 3600;
export const RESIDENTS_CONTRIBUTED = 1450;
export const CHIP_IN_AMOUNTS = [20, 50, 100];

export const DISH = "Dal, steamed rice, 2 rotis & seasonal sabzi";
export const PICKUP = "9:00 PM to 2:00 AM";

export const landingStats = [
  { value: "1,420", label: "warm night-shift meals served this winter" },
  { value: "37", label: "FSSAI-verified partner kitchens" },
  { value: "14", label: "sponsoring organisations & agencies" },
  { value: "312", label: "surplus portions redistributed via MealLoop" },
];

export const sponsorWall = [
  { name: "Lotus Heights Society", detail: "Andheri West · Security & Housekeeping · 30 meals/month" },
  { name: "St. Mary's Hospital", detail: "Bandra West · Hospital Support Staff · 120 meals/month" },
  { name: "Phoenix Mall Security", detail: "Lower Parel · Night Guard Agency · 90 meals/month" },
  { name: "Powai Heights CHS", detail: "Powai · Facility & Sanitation · 45 meals/month" },
];

export type Kitchen = {
  id: string;
  name: string;
  area: string;
  distance: string;
  slots: number;
};

export const kitchens: Kitchen[] = [
  { id: "k1", name: "Annapurna Tiffin Kitchen", area: "Andheri West", distance: "0.8 km", slots: 10 },
  { id: "k2", name: "Powai Lake Canteen", area: "Powai", distance: "2.4 km", slots: 8 },
  { id: "k3", name: "Hill Road Rasoi", area: "Bandra West", distance: "5.1 km", slots: 6 },
  { id: "k4", name: "Saki Naka Bhojanalaya", area: "Andheri East", distance: "1.9 km", slots: 4 },
];

export const partnerKitchens = [
  { name: "Annapurna Tiffin Kitchen", area: "Andheri West", note: "Tiffin kitchen · Open till 2:00 AM" },
  { name: "Powai Lake Canteen", area: "Powai", note: "Canteen · Open till 1:30 AM" },
  { name: "Hill Road Rasoi", area: "Bandra West", note: "Local restaurant · Open till 2:30 AM" },
  { name: "Saki Naka Bhojanalaya", area: "Andheri East", note: "Cloud kitchen · Open till 3:00 AM" },
];

export const kitchenProfile = {
  name: "Annapurna Tiffin Kitchen",
  area: "Andheri West",
  unclaimed: 4,
  communityKitchen: "Asha Community Kitchen",
};

export const seedOrganisations: Organisation[] = [
  {
    id: "org-lotus",
    ownerUserId: "u-sponsor-lotus",
    name: "Lotus Heights Society",
    category: "Apartment Association",
    isStaffingAgency: false,
    contactPerson: "Meera Nair",
    email: "welfare@lotusheights.example",
    mobile: "9820044100",
    address: "Lokhandwala Complex, Andheri West, Mumbai 400053",
    location: "Andheri West, Mumbai",
    supportingDetails: "Registered Co-operative Housing Society · Reg MH/AND/4912",
    documentName: "society-registration.pdf",
    approvalStatus: "APPROVED",
    createdAt: "2026-10-15T10:00:00.000Z",
    updatedAt: "2026-10-16T09:00:00.000Z",
  },
  {
    id: "org-stmarys",
    ownerUserId: "u-sponsor-stmarys",
    name: "St. Mary's Hospital",
    category: "Hospital",
    isStaffingAgency: false,
    contactPerson: "Dr. Arvind Kulkarni",
    email: "ops@stmaryshospital.example",
    mobile: "9820044101",
    address: "Hill Road, Bandra West, Mumbai 400050",
    location: "Bandra West, Mumbai",
    supportingDetails: "24x7 Care Facility · Night ward support & sanitation sponsorship",
    documentName: "hospital-trust-certificate.pdf",
    approvalStatus: "APPROVED",
    createdAt: "2026-10-20T10:00:00.000Z",
    updatedAt: "2026-10-21T09:00:00.000Z",
  },
  {
    id: "org-phoenix",
    ownerUserId: "u-sponsor-phoenix",
    name: "Phoenix Mall Security",
    category: "Security Agency",
    isStaffingAgency: true,
    contactPerson: "Vikram Rathod",
    email: "dispatch@phoenixsecurity.example",
    mobile: "9820044102",
    address: "Senapati Bapat Marg, Lower Parel, Mumbai 400013",
    location: "Lower Parel, Mumbai",
    supportingDetails: "PSARA Licensed Security & Contract Staffing Agency",
    documentName: "psara-licence.pdf",
    approvalStatus: "APPROVED",
    createdAt: "2026-11-01T10:00:00.000Z",
    updatedAt: "2026-11-02T09:00:00.000Z",
  },
];

export const seedKitchenPartners: KitchenPartner[] = [
  {
    id: "k1",
    ownerUserId: "u-kitchen-annapurna",
    name: "Annapurna Tiffin Kitchen",
    ownerName: "Kavita Joshi",
    category: "Tiffin / Community Kitchen",
    email: "kitchen@annapurnatiffin.example",
    mobile: "9820077431",
    address: "14 Veera Desai Road, Andheri West, Mumbai 400053",
    area: "Andheri West",
    distance: "0.8 km",
    operatingHours: "19:00 – 02:00",
    fssaiNumber: "11522998000431",
    supportingInfo: "Hot packed tiffin counter near Lokhandwala junction",
    slotsPerNight: 10,
    approvalStatus: "APPROVED",
    createdAt: "2026-10-12T10:00:00.000Z",
    updatedAt: "2026-10-13T10:00:00.000Z",
  },
  {
    id: "k2",
    ownerUserId: "u-kitchen-powai",
    name: "Powai Lake Canteen",
    ownerName: "Harish Shetty",
    category: "Canteen",
    email: "orders@powailakecanteen.example",
    mobile: "9820077432",
    address: "Adi Shankaracharya Marg, Powai, Mumbai 400076",
    area: "Powai",
    distance: "2.4 km",
    operatingHours: "18:30 – 01:30",
    fssaiNumber: "11522998000512",
    supportingInfo: "24-hour industrial zone canteen",
    slotsPerNight: 8,
    approvalStatus: "APPROVED",
    createdAt: "2026-11-02T10:00:00.000Z",
    updatedAt: "2026-11-03T10:00:00.000Z",
  },
  {
    id: "k3",
    ownerUserId: "u-kitchen-hillroad",
    name: "Hill Road Rasoi",
    ownerName: "Farhan Merchant",
    category: "Local Restaurant",
    email: "hello@hillroadrasoi.example",
    mobile: "9820077433",
    address: "28 Hill Road, Bandra West, Mumbai 400050",
    area: "Bandra West",
    distance: "5.1 km",
    operatingHours: "19:30 – 02:30",
    fssaiNumber: "11522998000689",
    supportingInfo: "Dedicated night-shift takeaway window",
    slotsPerNight: 6,
    approvalStatus: "APPROVED",
    createdAt: "2026-11-05T10:00:00.000Z",
    updatedAt: "2026-11-06T10:00:00.000Z",
  },
  {
    id: "k4",
    ownerUserId: "u-kitchen-sakinaka",
    name: "Saki Naka Bhojanalaya",
    ownerName: "Mahesh Tiwari",
    category: "Cloud Kitchen",
    email: "desk@sakinakabhojanalaya.example",
    mobile: "9820077434",
    address: "Andheri-Kurla Road, Saki Naka, Mumbai 400072",
    area: "Andheri East",
    distance: "1.9 km",
    operatingHours: "20:00 – 03:00",
    fssaiNumber: "11522998000744",
    supportingInfo: "Serves warehouse and airport cargo night shifts",
    slotsPerNight: 4,
    approvalStatus: "APPROVED",
    createdAt: "2026-11-10T10:00:00.000Z",
    updatedAt: "2026-11-11T10:00:00.000Z",
  },
];

export const seedCommunityPartners: CommunityPartner[] = [
  {
    id: "cp-asha",
    ownerUserId: "u-cp-asha",
    name: "Asha Community Kitchen",
    registrationDetails: "Public Charitable Trust · E-29481 (Mumbai)",
    contactPerson: "Sunita Deshpande",
    email: "connect@ashakitchen.example",
    mobile: "9820088101",
    address: "J.P. Road, Versova, Andheri West, Mumbai 400061",
    operatingRegion: "Andheri West & Versova",
    receivingCapacity: 60,
    acceptedCategories: ["Cooked Hot Meals", "Rotis & Breads", "Packaged Meals"],
    supportingDocName: "80g-trust-deed.pdf",
    approvalStatus: "APPROVED",
    createdAt: "2026-10-18T10:00:00.000Z",
    updatedAt: "2026-10-19T10:00:00.000Z",
  },
  {
    id: "cp-rotibank",
    ownerUserId: "u-cp-rotibank",
    name: "Mumbai Night Relief Collective",
    registrationDetails: "Section 8 Non-Profit · U85300MH2022NPL",
    contactPerson: "Rohan Mehta",
    email: "dispatch@nightrelief.example",
    mobile: "9820088102",
    address: "Dadar East, Mumbai 400014",
    operatingRegion: "Central & Western Suburbs",
    receivingCapacity: 120,
    acceptedCategories: ["Cooked Hot Meals", "Packaged Meals", "Dry Rations"],
    supportingDocName: "section8-incorporation.pdf",
    approvalStatus: "APPROVED",
    createdAt: "2026-10-25T10:00:00.000Z",
    updatedAt: "2026-10-26T10:00:00.000Z",
  },
];

export const seedFoodBatches: FoodBatch[] = [
  {
    id: "FP-20261218-01",
    kitchenId: "k1",
    kitchenName: "Annapurna Tiffin Kitchen",
    foodDescription: "Dal Tadka, Steamed Rice, 2 Whole-Wheat Rotis & Aloo Gobhi",
    quantity: 10,
    remainingQuantity: 10,
    preparedAt: "2026-12-18T20:15:00+05:30",
    safeConsumeBy: "2026-12-19T02:30:00+05:30",
    dietaryInfo: "Vegetarian · Freshly cooked",
    allergens: "Wheat (Gluten)",
    handlingRequirements: "Keep insulated above 60°C in sealed food-grade boxes",
    foodSafetyConfirmed: true,
    channel: "MARKETPLACE",
    status: "ACTIVE",
    createdAt: "2026-12-18T20:15:00+05:30",
  },
  {
    id: "FP-20261218-02",
    kitchenId: "k2",
    kitchenName: "Powai Lake Canteen",
    foodDescription: "Rajma Chawal Bowl, 2 Phulkas & Onion Salad",
    quantity: 8,
    remainingQuantity: 8,
    preparedAt: "2026-12-18T20:30:00+05:30",
    safeConsumeBy: "2026-12-19T02:00:00+05:30",
    dietaryInfo: "Vegetarian · High protein",
    allergens: "Wheat (Gluten)",
    handlingRequirements: "Serve hot within 5 hours of preparation",
    foodSafetyConfirmed: true,
    channel: "MARKETPLACE",
    status: "ACTIVE",
    createdAt: "2026-12-18T20:30:00+05:30",
  },
  {
    id: "FP-20261218-03",
    kitchenId: "k3",
    kitchenName: "Hill Road Rasoi",
    foodDescription: "Moong Dal Khichdi, Kadhi & Roasted Papad",
    quantity: 6,
    remainingQuantity: 6,
    preparedAt: "2026-12-18T21:00:00+05:30",
    safeConsumeBy: "2026-12-19T03:00:00+05:30",
    dietaryInfo: "Vegetarian · Light night meal",
    allergens: "Dairy (Curd in Kadhi)",
    handlingRequirements: "Store covered in thermal carrier",
    foodSafetyConfirmed: true,
    channel: "MARKETPLACE",
    status: "ACTIVE",
    createdAt: "2026-12-18T21:00:00+05:30",
  },
  {
    id: "FP-20261218-04",
    kitchenId: "k4",
    kitchenName: "Saki Naka Bhojanalaya",
    foodDescription: "Chana Masala, Jeera Rice & 3 Rotis",
    quantity: 4,
    remainingQuantity: 4,
    preparedAt: "2026-12-18T20:45:00+05:30",
    safeConsumeBy: "2026-12-19T03:00:00+05:30",
    dietaryInfo: "Vegetarian · Dairy-free",
    allergens: "Wheat (Gluten)",
    handlingRequirements: "Keep sealed until counter handover",
    foodSafetyConfirmed: true,
    channel: "MARKETPLACE",
    status: "ACTIVE",
    createdAt: "2026-12-18T20:45:00+05:30",
  },
  {
    id: "FP-20261218-ML01",
    kitchenId: "k1",
    kitchenName: "Annapurna Tiffin Kitchen",
    foodDescription: "Unclaimed Evening Tiffin Trays — Dal Fry, Jeera Rice & 24 Rotis",
    quantity: 12,
    remainingQuantity: 12,
    preparedAt: "2026-12-18T21:30:00+05:30",
    safeConsumeBy: "2026-12-19T01:30:00+05:30",
    dietaryInfo: "Vegetarian · Prepared 9:30 PM",
    allergens: "Wheat (Gluten)",
    handlingRequirements: "Collect in insulated crates; consume before 1:30 AM",
    foodSafetyConfirmed: true,
    channel: "MEALLOOP_SURPLUS",
    status: "RELEASED",
    createdAt: "2026-12-18T21:30:00+05:30",
    releasedAt: "2026-12-18T23:00:00+05:30",
  },
];

export const seedMealListings: MealListing[] = [
  {
    id: "LST-01",
    kitchenId: "k1",
    kitchenName: "Annapurna Tiffin Kitchen",
    area: "Andheri West",
    distance: "0.8 km",
    title: "Hot Winter Dinner Tiffin",
    description: "Dal, steamed rice, 2 rotis & seasonal sabzi",
    price: 120,
    subsidisedPrice: 50,
    pickupWindow: "9:00 PM – 2:00 AM",
    totalSlots: 10,
    batchId: "FP-20261218-01",
    listingType: "SPONSORED_MEAL",
    active: true,
    createdAt: "2026-12-18T18:00:00+05:30",
  },
  {
    id: "LST-02",
    kitchenId: "k2",
    kitchenName: "Powai Lake Canteen",
    area: "Powai",
    distance: "2.4 km",
    title: "Night-Shift Rajma Thali",
    description: "Rajma chawal bowl, 2 phulkas & salad",
    price: 120,
    subsidisedPrice: 50,
    pickupWindow: "8:30 PM – 1:30 AM",
    totalSlots: 8,
    batchId: "FP-20261218-02",
    listingType: "SPONSORED_MEAL",
    active: true,
    createdAt: "2026-12-18T18:00:00+05:30",
  },
  {
    id: "LST-03",
    kitchenId: "k3",
    kitchenName: "Hill Road Rasoi",
    area: "Bandra West",
    distance: "5.1 km",
    title: "Warm Khichdi & Kadhi Box",
    description: "Moong dal khichdi, spiced kadhi & papad",
    price: 120,
    subsidisedPrice: 50,
    pickupWindow: "9:30 PM – 2:30 AM",
    totalSlots: 6,
    batchId: "FP-20261218-03",
    listingType: "SPONSORED_MEAL",
    active: true,
    createdAt: "2026-12-18T18:00:00+05:30",
  },
  {
    id: "LST-04",
    kitchenId: "k4",
    kitchenName: "Saki Naka Bhojanalaya",
    area: "Andheri East",
    distance: "1.9 km",
    title: "Chana Masala & Roti Pack",
    description: "Chana masala, jeera rice & 3 rotis",
    price: 120,
    subsidisedPrice: 50,
    pickupWindow: "9:00 PM – 3:00 AM",
    totalSlots: 4,
    batchId: "FP-20261218-04",
    listingType: "SPONSORED_MEAL",
    active: true,
    createdAt: "2026-12-18T18:00:00+05:30",
  },
];

export const seedProgrammes: SponsorProgramme[] = [
  {
    id: "PRG-0412",
    organisationId: "org-lotus",
    organisationName: "Lotus Heights Society",
    name: "Night Security & Gate Staff Winter Meals",
    group: "Night Security",
    eligibleCategories: ["Security Guard", "Housekeeping Employee"],
    allowedHoursStart: "20:00",
    allowedHoursEnd: "06:00",
    maxMealsPerShift: 1,
    eligibleWorkerIds: [],
    expiryDate: "2027-03-31",
    mealsAllocated: 30,
    capPerMeal: 120,
    active: true,
    createdAt: "2026-11-01T10:00:00.000Z",
  },
  {
    id: "PRG-0419",
    organisationId: "org-stmarys",
    organisationName: "St. Mary's Hospital",
    name: "Night Ward Support & Sanitation Programme",
    group: "Hospital Night Shift",
    eligibleCategories: ["Hospital Support Staff", "Housekeeping Employee", "Security Guard"],
    allowedHoursStart: "21:00",
    allowedHoursEnd: "06:00",
    maxMealsPerShift: 1,
    eligibleWorkerIds: [],
    expiryDate: "2027-03-31",
    mealsAllocated: 120,
    capPerMeal: 120,
    active: true,
    createdAt: "2026-11-05T10:00:00.000Z",
  },
];

export const seedWorkShifts: WorkShift[] = [
  {
    id: "SHF-LOTUS-N1",
    organisationId: "org-lotus",
    title: "Gate & Perimeter Night Shift",
    workCategory: "Security Guard",
    shiftWindow: "10:00 PM – 06:00 AM",
    activationCode: "LOTUS-NIGHT",
    date: "2026-12-18",
    active: true,
    createdAt: "2026-12-18T18:00:00+05:30",
  },
  {
    id: "SHF-STMARY-N1",
    organisationId: "org-stmarys",
    title: "Emergency & Ward Night Duty",
    workCategory: "Hospital Support Staff",
    shiftWindow: "09:00 PM – 07:00 AM",
    activationCode: "STMARY-CARE",
    date: "2026-12-18",
    active: true,
    createdAt: "2026-12-18T18:00:00+05:30",
  },
  {
    id: "SHF-PHOENIX-N1",
    organisationId: "org-phoenix",
    title: "Night Patrol Detail",
    workCategory: "Security Guard",
    shiftWindow: "10:00 PM – 06:00 AM",
    activationCode: "PHX-PATROL",
    date: "2026-12-18",
    active: true,
    createdAt: "2026-12-18T18:00:00+05:30",
  },
];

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

export const initialWorkers: Worker[] = [];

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
  workerId: `seed-worker-${n}`,
  worker,
  sponsor: sponsorName,
  kitchen,
  funding: "SPONSORED",
  status,
  date: "18 Dec 2026",
  expiresAt: null,
  redeemedTime,
});

export const seedReservations: Reservation[] = [
  seed(1, "WS-5E60-B2D7", "Night Guard 14", "Powai Heights CHS", "Annapurna Tiffin Kitchen", "REDEEMED", "09:44 PM"),
  seed(2, "WS-63DA-18F4", "Ward Assistant 21", "St. Mary's Hospital", "Annapurna Tiffin Kitchen", "REDEEMED", "09:52 PM"),
  seed(3, "WS-0F92-E6A1", "Ward Assistant 09", "St. Mary's Hospital", "Annapurna Tiffin Kitchen", "RESERVED"),
  seed(4, "WS-D7B3-52C8", "Security Guard 05", "Phoenix Mall Security", "Saki Naka Bhojanalaya", "RESERVED"),
];

export const seedLedger: LedgerRow[] = [
  { token: "WS-63DA-18F4", kitchen: "Annapurna Tiffin Kitchen", meal: DISH, amount: MEAL_PRICE, status: "PENDING" },
  { token: "WS-5E60-B2D7", kitchen: "Annapurna Tiffin Kitchen", meal: DISH, amount: MEAL_PRICE, status: "PENDING" },
];

export const seedSettlements: RestaurantSettlement[] = [
  {
    id: "STL-101",
    token: "WS-63DA-18F4",
    kitchenId: "k1",
    kitchenName: "Annapurna Tiffin Kitchen",
    meal: DISH,
    amount: MEAL_PRICE,
    status: "PENDING",
    createdAt: "2026-12-18T21:52:00+05:30",
  },
  {
    id: "STL-102",
    token: "WS-5E60-B2D7",
    kitchenId: "k1",
    kitchenName: "Annapurna Tiffin Kitchen",
    meal: DISH,
    amount: MEAL_PRICE,
    status: "PENDING",
    createdAt: "2026-12-18T21:44:00+05:30",
  },
];

export const seedLog: LogEvent[] = [
  { id: "EV-4", type: "MEALLOOP", token: "FP-20261218-ML01", time: "11:00:00 PM", detail: "Annapurna Tiffin Kitchen released 12 unclaimed portions to MealLoop" },
  { id: "EV-3", type: "REDEEMED", token: "WS-63DA-18F4", time: "09:52:18 PM", detail: "Ward Assistant 21 · Annapurna Tiffin Kitchen · ₹120" },
  { id: "EV-2", type: "RESERVED", token: "WS-0F92-E6A1", time: "09:46:55 PM", detail: "Ward Assistant 09 · Annapurna Tiffin Kitchen · SPONSORED" },
  { id: "EV-1", type: "REDEEMED", token: "WS-5E60-B2D7", time: "09:44:30 PM", detail: "Night Guard 14 · Annapurna Tiffin Kitchen · ₹120" },
];

export type HistoryRow = { date: string; kitchen: string; code: string; status: string };

export const workerHistory: HistoryRow[] = [];

export type RedemptionRow = { kitchen: string; date: string; time: string; worker: string };

export const sponsorRedemptions: RedemptionRow[] = [
  { kitchen: "Annapurna Tiffin Kitchen", date: "17 Dec 2026", time: "10:12 PM", worker: "Night Guard A" },
  { kitchen: "Powai Lake Canteen", date: "16 Dec 2026", time: "10:40 PM", worker: "Housekeeping B" },
];

export const sponsorStats = { bought: 30, redeemed: 12, budgetTotal: 3600 };

export const weeklyRedemptions = [
  { week: "16 Nov", meals: 4 },
  { week: "23 Nov", meals: 6 },
  { week: "30 Nov", meals: 7 },
  { week: "7 Dec", meals: 8 },
  { week: "14 Dec", meals: 10 },
];

export const thankYouNotes = [
  "Thank you for the hot meal tonight.",
  "The food was fresh and filling during a cold shift.",
  "Grateful for the warm dinner from the night shift team.",
];

export const seedEmptyDomain = {
  workerProfiles: [] as WorkerProfile[],
  workerVerifications: [] as WorkerVerification[],
  verificationEvidence: [] as VerificationEvidence[],
  organisationMembers: [] as OrganisationMember[],
  workerInvitations: [] as WorkerInvitation[],
  workShifts: seedWorkShifts,
  shiftSessions: [] as ShiftSession[],
  workerPasses: [] as WorkerPass[],
  programmes: seedProgrammes,
  creditTransactions: [] as CreditTransaction[],
  organisations: seedOrganisations,
  kitchenPartners: seedKitchenPartners,
  communityPartners: seedCommunityPartners,
  mealListings: seedMealListings,
  foodBatches: seedFoodBatches,
  settlements: seedSettlements,
  donationReservations: [] as DonationReservation[],
  foodHandoffs: [] as FoodHandoff[],
  notifications: [] as NotificationItem[],
  auditLogs: [] as AuditLog[],
};

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
