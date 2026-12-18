import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ChefHat,
  Eye,
  EyeOff,
  HeartHandshake,
  QrCode,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { btnAmber, btnSecondary, Card, WarmShiftLogo } from "@/components/warmshift";
import {
  ACCEPTED_FOOD_CATEGORIES,
  KITCHEN_CATEGORIES,
  ORGANISATION_CATEGORIES,
  WORKER_CATEGORIES,
  destinationFor,
  validatePassword,
} from "@/lib/access";
import { cn } from "@/lib/utils";
import { useWarmShift } from "@/store";
import type { Role, VerificationPathway } from "@/types/warmshift";

export const Route = createFileRoute("/auth/signup")({
  head: () => ({
    meta: [{ title: "Sign Up — Aaharya" }],
  }),
  component: SignupPage,
});

type PublicRole = Exclude<Role, "ADMIN">;

const accountOptions: {
  role: PublicRole;
  title: string;
  subtitle: string;
  description: string;
  icon: typeof UserCheck;
}[] = [
  {
    role: "WORKER",
    title: "Worker",
    subtitle: "Night-shift worker account",
    description:
      "Security guards, delivery partners, hospital staff, housekeeping, warehouse and informal night workers.",
    icon: UserCheck,
  },
  {
    role: "SPONSOR",
    title: "Organisation / Sponsor",
    subtitle: "Fund & verify your workforce",
    description:
      "Apartment associations, hospitals, companies, malls, hotels, factories and security or staffing agencies.",
    icon: Building2,
  },
  {
    role: "RESTAURANT",
    title: "Restaurant / Kitchen Partner",
    subtitle: "Serve warm night meals",
    description:
      "FSSAI-licensed restaurants, tiffin kitchens, cafés, bakeries and cloud kitchens serving late hours.",
    icon: ChefHat,
  },
  {
    role: "COMMUNITY_PARTNER",
    title: "Community Food Partner",
    subtitle: "MealLoop & community verification",
    description:
      "Approved NGOs, community kitchens and food-distribution trusts handling surplus batches and informal workers.",
    icon: HeartHandshake,
  },
];

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm text-foreground focus-visible:border-primary";

function PasswordChecklist({ password }: { password: string }) {
  const { checks } = validatePassword(password);
  const items = [
    { ok: checks.minLength, label: "At least 8 characters" },
    { ok: checks.hasLetter, label: "Contains a letter (A–Z)" },
    { ok: checks.hasNumber, label: "Contains a number (0–9)" },
  ];
  return (
    <ul className="mt-2 grid grid-cols-1 gap-1 text-xs sm:grid-cols-3">
      {items.map((item) => (
        <li key={item.label} className={item.ok ? "text-success font-medium" : "text-muted-foreground"}>
          {item.ok ? "✓" : "○"} {item.label}
        </li>
      ))}
    </ul>
  );
}

function SignupPage() {
  const navigate = useNavigate();
  const { signUpWorker, signUpSponsor, signUpKitchen, signUpCommunityPartner } = useWarmShift();

  const [step, setStep] = useState<"role" | "form">("role");
  const [selectedRole, setSelectedRole] = useState<PublicRole>("WORKER");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Shared credentials
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Worker fields
  const [fullName, setFullName] = useState("");
  const [workCategory, setWorkCategory] = useState<string>(WORKER_CATEGORIES[0]);
  const [preferredMethod, setPreferredMethod] = useState<VerificationPathway>("EMPLOYER");

  // Sponsor fields
  const [orgName, setOrgName] = useState("");
  const [orgCategory, setOrgCategory] = useState<string>(ORGANISATION_CATEGORIES[0]);
  const [isStaffingAgency, setIsStaffingAgency] = useState(false);
  const [contactPerson, setContactPerson] = useState("");
  const [address, setAddress] = useState("");
  const [location, setLocation] = useState("");
  const [supportingDetails, setSupportingDetails] = useState("");
  const [documentName, setDocumentName] = useState("");

  // Kitchen fields
  const [restaurantName, setRestaurantName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [kitchenCategory, setKitchenCategory] = useState<string>(KITCHEN_CATEGORIES[0]);
  const [area, setArea] = useState("");
  const [operatingHours, setOperatingHours] = useState("19:00 – 02:00");
  const [fssaiNumber, setFssaiNumber] = useState("");
  const [slotsPerNight, setSlotsPerNight] = useState("10");
  const [supportingInfo, setSupportingInfo] = useState("");

  // Community Partner fields
  const [registrationDetails, setRegistrationDetails] = useState("");
  const [operatingRegion, setOperatingRegion] = useState("");
  const [receivingCapacity, setReceivingCapacity] = useState("40");
  const [acceptedCategories, setAcceptedCategories] = useState<string[]>(["Cooked Hot Meals"]);

  const toggleCategory = (cat: string) => {
    setAcceptedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const submitForm = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      let res;
      if (selectedRole === "WORKER") {
        res = await signUpWorker({
          fullName,
          email,
          mobile,
          password,
          confirmPassword,
          workCategory,
          preferredMethod,
        });
      } else if (selectedRole === "SPONSOR") {
        res = await signUpSponsor({
          orgName,
          orgCategory,
          isStaffingAgency: isStaffingAgency || orgCategory.includes("Agency"),
          contactPerson,
          email,
          mobile,
          address,
          location,
          supportingDetails,
          documentName: documentName || undefined,
          password,
          confirmPassword,
        });
      } else if (selectedRole === "RESTAURANT") {
        res = await signUpKitchen({
          restaurantName,
          ownerName,
          email,
          mobile,
          category: kitchenCategory,
          address,
          area,
          operatingHours,
          fssaiNumber,
          supportingInfo,
          slotsPerNight: Number(slotsPerNight) || 10,
          password,
          confirmPassword,
        });
      } else {
        res = await signUpCommunityPartner({
          orgName,
          registrationDetails,
          contactPerson,
          email,
          mobile,
          address,
          operatingRegion,
          receivingCapacity: Number(receivingCapacity) || 25,
          acceptedCategories,
          supportingDocName: documentName || undefined,
          password,
          confirmPassword,
        });
      }

      if (!res.ok) {
        setError(res.message);
        return;
      }

      if (selectedRole === "WORKER") {
        await navigate({ to: "/verification", replace: true });
      } else {
        await navigate({ to: destinationFor(res.session), replace: true });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-12">
      {/* Left editorial photo & mission panel */}
      <aside className="relative hidden overflow-hidden bg-[#0E1A30] text-white lg:sticky lg:top-0 lg:col-span-4 lg:flex lg:h-screen lg:flex-col lg:justify-between lg:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-[440px] w-[440px] rounded-full bg-[radial-gradient(circle,rgba(255,128,24,0.38),rgba(226,133,36,0.14)_55%,transparent_75%)] blur-[60px]"
        />
        <div className="relative z-10">
          <WarmShiftLogo onDark />
        </div>

        <div className="relative z-10 my-auto space-y-6">
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/5 shadow-2xl">
            <img
              src="/images/kitchen-cooking.jpg"
              alt="Aaharya partner kitchen preparing warm night meals"
              className="h-[220px] w-full object-cover"
            />
            <div className="border-t border-white/10 bg-[#0A1324]/90 p-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>JOIN THE NETWORK</span>
              </div>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-white">
                Warm meals, verified dignity.
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                A little warmth for those who keep the city running.
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs text-slate-200 sm:text-sm">
            <div className="flex items-center gap-2.5">
              <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Link directly to your society, employer, or gig platform</span>
            </div>
            <div className="flex items-center gap-2.5">
              <QrCode className="h-4 w-4 shrink-0 text-accent" />
              <span>Instant role-specific onboarding with zero OTP friction</span>
            </div>
          </div>
        </div>

        <p className="relative z-10 font-mono text-xs text-slate-400">
          Aaharya Winter Meal Access Network
        </p>
      </aside>

      {/* Right registration column */}
      <div className="flex min-h-screen flex-col lg:col-span-8">
        <header className="border-b border-border bg-card lg:border-none lg:bg-transparent">
          <div className="mx-auto flex w-full max-w-[880px] items-center justify-between px-6 py-5">
            <div className="lg:hidden">
              <WarmShiftLogo />
            </div>
            <div className="ml-auto flex items-center gap-4 text-sm">
              <span className="hidden text-muted-foreground sm:inline">Already have an account?</span>
              <Link to="/auth/login" className={btnSecondary}>Log In</Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[880px] flex-1 px-6 py-6 sm:py-10">
        {/* Progress indicator */}
        <div className="mb-8 flex items-center gap-3 text-xs font-medium">
          <span className={cn("rounded-full px-3 py-1", step === "role" ? "bg-primary text-white" : "bg-success/15 text-success")}>
            1. Account Type
          </span>
          <span className="text-muted-foreground">→</span>
          <span className={cn("rounded-full px-3 py-1", step === "form" ? "bg-primary text-white" : "bg-secondary text-muted-foreground")}>
            2. Registration Details
          </span>
        </div>

        {step === "role" ? (
          <div>
            <p className="label-mono text-accent">Create Aaharya Account</p>
            <h1 className="mt-2 text-3xl font-semibold text-primary sm:text-4xl">
              How would you like to join Aaharya?
            </h1>
            <p className="mt-2 text-muted-foreground">
              Select the role that matches how you participate in the night-shift meal network.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {accountOptions.map(({ role, title, subtitle, description, icon: Icon }) => {
                const active = selectedRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setSelectedRole(role)}
                    className={cn(
                      "cursor-pointer rounded-xl border p-6 text-left transition-all",
                      active
                        ? "border-2 border-primary bg-card ring-2 ring-accent/30"
                        : "border-border bg-card hover:border-primary/50",
                    )}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className={cn("inline-flex h-11 w-11 items-center justify-center rounded-lg", active ? "bg-primary text-white" : "bg-secondary text-primary")}>
                        <Icon className="h-5 w-5" />
                      </div>
                      {active ? (
                        <CheckCircle2 className="h-5 w-5 text-accent" />
                      ) : null}
                    </div>
                    <p className="label-mono mt-4 text-muted-foreground">{subtitle}</p>
                    <h2 className="mt-1 text-xl font-semibold text-primary">{title}</h2>
                    <p className="mt-2 text-sm text-muted-foreground">{description}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                Administrative accounts are provisioned privately by operations and cannot be created via public signup.
              </p>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStep("form");
                }}
                className={btnAmber}
              >
                Continue as {accountOptions.find((o) => o.role === selectedRole)?.title}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : null}

        {step === "form" ? (
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
              <div>
                <p className="label-mono text-accent">
                  {accountOptions.find((o) => o.role === selectedRole)?.title} Registration
                </p>
                <h1 className="mt-1 text-2xl font-semibold text-primary sm:text-3xl">
                  Enter your registration details
                </h1>
              </div>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStep("role");
                }}
                className={btnSecondary}
              >
                <ArrowLeft className="h-4 w-4" /> Change role
              </button>
            </div>

            <form onSubmit={submitForm} className="mt-6 space-y-5">
              {selectedRole === "WORKER" ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium sm:col-span-2">
                    Full Name
                    <input
                      className={inputCls}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full legal name"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Work Category
                    <select
                      className={inputCls}
                      value={workCategory}
                      onChange={(e) => setWorkCategory(e.target.value)}
                    >
                      {WORKER_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium">
                    Preferred ShiftProof Verification Method
                    <select
                      className={inputCls}
                      value={preferredMethod}
                      onChange={(e) => setPreferredMethod(e.target.value as VerificationPathway)}
                    >
                      <option value="EMPLOYER">Employer / Staffing Agency Verification</option>
                      <option value="GIG_PLATFORM">Gig / Delivery Platform Verification</option>
                      <option value="COMMUNITY">Community Partner / NGO Verification</option>
                    </select>
                  </label>
                </div>
              ) : null}

              {selectedRole === "SPONSOR" ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium">
                    Organisation Name
                    <input
                      className={inputCls}
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="e.g., Sunrise Heights Society or Apex Security"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Organisation Category
                    <select
                      className={inputCls}
                      value={orgCategory}
                      onChange={(e) => setOrgCategory(e.target.value)}
                    >
                      {ORGANISATION_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium">
                    Contact Person Name
                    <input
                      className={inputCls}
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      placeholder="Authorised administrator name"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    City / Area Location
                    <input
                      className={inputCls}
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g., Andheri West, Mumbai"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium sm:col-span-2">
                    Registered Street Address
                    <input
                      className={inputCls}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Full organisation address"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium sm:col-span-2">
                    Supporting Organisation Details (Registration / PSARA / Trust Info)
                    <textarea
                      className={inputCls}
                      rows={2}
                      value={supportingDetails}
                      onChange={(e) => setSupportingDetails(e.target.value)}
                      placeholder="Society registration number, hospital trust ID, or contract agency licence"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium sm:col-span-2">
                    Verification Document Upload (Optional filename / attachment)
                    <input
                      type="file"
                      className={inputCls}
                      onChange={(e) => setDocumentName(e.target.files?.[0]?.name ?? "")}
                    />
                  </label>
                  <label className="flex items-center gap-2.5 text-sm sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={isStaffingAgency}
                      onChange={(e) => setIsStaffingAgency(e.target.checked)}
                      className="h-4 w-4 accent-primary"
                    />
                    <span>This organisation is a contract staffing or security agency managing deployed workers.</span>
                  </label>
                </div>
              ) : null}

              {selectedRole === "RESTAURANT" ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium">
                    Restaurant / Kitchen Name
                    <input
                      className={inputCls}
                      value={restaurantName}
                      onChange={(e) => setRestaurantName(e.target.value)}
                      placeholder="e.g., Bandra Night Kitchen"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Owner / Manager Name
                    <input
                      className={inputCls}
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="Primary kitchen contact"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Kitchen Category
                    <select
                      className={inputCls}
                      value={kitchenCategory}
                      onChange={(e) => setKitchenCategory(e.target.value)}
                    >
                      {KITCHEN_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium">
                    14-Digit FSSAI Licence Number
                    <input
                      className={`${inputCls} font-mono`}
                      value={fssaiNumber}
                      onChange={(e) => setFssaiNumber(e.target.value)}
                      placeholder="11523011000768"
                      maxLength={14}
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Neighbourhood / Area
                    <input
                      className={inputCls}
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="e.g., Dadar West"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Night Operating Hours
                    <input
                      className={inputCls}
                      value={operatingHours}
                      onChange={(e) => setOperatingHours(e.target.value)}
                      placeholder="19:00 – 02:00"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium sm:col-span-2">
                    Full Kitchen Address
                    <input
                      className={inputCls}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Shop number, street, city & pincode"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Planned Meal Slots Per Night
                    <input
                      className={inputCls}
                      type="number"
                      min={1}
                      value={slotsPerNight}
                      onChange={(e) => setSlotsPerNight(e.target.value)}
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Supporting Info
                    <input
                      className={inputCls}
                      value={supportingInfo}
                      onChange={(e) => setSupportingInfo(e.target.value)}
                      placeholder="Takeaway counter notes / hygiene details"
                    />
                  </label>
                </div>
              ) : null}

              {selectedRole === "COMMUNITY_PARTNER" ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium">
                    Organisation / NGO Name
                    <input
                      className={inputCls}
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="e.g., Seva Night Shelter Trust"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Contact Person
                    <input
                      className={inputCls}
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      placeholder="Coordinator name"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium sm:col-span-2">
                    Trust / NGO Registration Details
                    <input
                      className={inputCls}
                      value={registrationDetails}
                      onChange={(e) => setRegistrationDetails(e.target.value)}
                      placeholder="Charitable Trust / Society / Section 8 Registration Number"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Operating Region
                    <input
                      className={inputCls}
                      value={operatingRegion}
                      onChange={(e) => setOperatingRegion(e.target.value)}
                      placeholder="e.g., Western Suburbs, Mumbai"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Food Receiving Capacity (portions/night)
                    <input
                      className={inputCls}
                      type="number"
                      min={5}
                      value={receivingCapacity}
                      onChange={(e) => setReceivingCapacity(e.target.value)}
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium sm:col-span-2">
                    Full Distribution Address
                    <input
                      className={inputCls}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Shelter / community kitchen address"
                      required
                    />
                  </label>
                  <div className="sm:col-span-2">
                    <p className="text-sm font-medium">Categories of Food Accepted</p>
                    <div className="mt-2 flex flex-wrap gap-3">
                      {ACCEPTED_FOOD_CATEGORIES.map((cat) => (
                        <label
                          key={cat}
                          className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs"
                        >
                          <input
                            type="checkbox"
                            checked={acceptedCategories.includes(cat)}
                            onChange={() => toggleCategory(cat)}
                            className="accent-primary"
                          />
                          <span>{cat}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <label className="block text-sm font-medium sm:col-span-2">
                    Supporting Document (Trust Deed / Registration Certificate)
                    <input
                      type="file"
                      className={inputCls}
                      onChange={(e) => setDocumentName(e.target.files?.[0]?.name ?? "")}
                    />
                  </label>
                </div>
              ) : null}

              {/* Common account credentials */}
              <div className="border-t border-border pt-5">
                <h2 className="text-lg font-semibold text-primary">Account Credentials</h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium">
                    Registered Email Address
                    <input
                      type="email"
                      className={inputCls}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Mobile Number (10 digits)
                    <input
                      type="tel"
                      className={inputCls}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="98XXXXXXXX"
                      autoComplete="tel"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Password
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        className={`${inputCls} pr-10`}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="new-password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute top-1/2 right-3 -translate-y-1/2 pt-1.5 text-muted-foreground hover:text-primary"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </label>
                  <label className="block text-sm font-medium">
                    Confirm Password
                    <div className="relative">
                      <input
                        type={showConfirm ? "text" : "password"}
                        className={`${inputCls} pr-10`}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((s) => !s)}
                        aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                        className="absolute top-1/2 right-3 -translate-y-1/2 pt-1.5 text-muted-foreground hover:text-primary"
                      >
                        {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </label>
                </div>
                <PasswordChecklist password={password} />
              </div>

              {selectedRole !== "WORKER" ? (
                <div className="rounded-lg border border-success/40 bg-success/10 p-4 text-sm text-foreground">
                  <strong>Instant Hackathon Onboarding:</strong> Your{" "}
                  {selectedRole === "SPONSOR"
                    ? "organisation"
                    : selectedRole === "RESTAURANT"
                      ? "kitchen"
                      : "community food partner"}{" "}
                  dashboard will open immediately after registration so you can manage workers, meals, or MealLoop collections.
                </div>
              ) : null}

              {error ? (
                <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
                  {error}
                </p>
              ) : null}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="submit" disabled={loading} className={btnAmber}>
                  {loading ? "Creating account…" : "Create account & continue"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          </Card>
        ) : null}
        </main>
      </div>
    </div>
  );
}
