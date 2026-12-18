import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ChefHat,
  Clock,
  CookingPot,
  HandCoins,
  HeartHandshake,
  QrCode,
  Recycle,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import { useEffect } from "react";

import { btnAmber, btnPrimary, btnSecondary, Card, WarmShiftLogo } from "@/components/warmshift";
import {
  HERO_HEADLINE,
  MEAL_PRICE,
  partnerKitchens,
  rupees,
  sponsorWall,
  TAGLINE,
} from "@/data";
import { destinationFor } from "@/lib/access";
import { useWarmShift } from "@/store";

const description =
  "Aaharya connects night-shift workers with affordable meals through sponsored meal credits, local kitchens and verified community food partners.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aaharya — A little warmth for those who keep the city running." },
      { name: "description", content: description },
      { property: "og:title", content: "Aaharya — A little warmth for those who keep the city running." },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
    ],
  }),
  component: LandingPage,
});

const wrap = "mx-auto w-full max-w-[1240px] px-6 sm:px-10";

const howItWorks = [
  {
    icon: ShieldCheck,
    title: "ShiftProof verification",
    body: "Night-shift workers verify their role via their employer/society, gig delivery platform, or an approved community partner.",
  },
  {
    icon: HandCoins,
    title: "Sponsored ShiftPass credits",
    body: "Employers, housing societies and hospitals fund monthly meal credits with clear shift windows and per-meal caps.",
  },
  {
    icon: QrCode,
    title: "One-time QR redemption",
    body: "Workers reserve a hot meal nearby and present their unique QR pass at the counter. Each pass redeems exactly once.",
  },
  {
    icon: Recycle,
    title: "Weekly settlement & MealLoop",
    body: "Kitchens earn ₹120 per redeemed meal via transparent settlements, while unclaimed safe food reaches community partners.",
  },
];

const participants = [
  {
    icon: Users,
    role: "Night-Shift Workers",
    title: "Verified Meal Access",
    body: "Security guards, delivery riders, hospital support staff, housekeeping and warehouse teams get dignified access to hot night meals.",
    cta: "Join as Worker",
  },
  {
    icon: Building2,
    role: "Organisations & Sponsors",
    title: "Accountable Benefits",
    body: "Societies, hospitals, malls and staffing agencies manage rosters, shift codes, meal caps and real-time redemption reports.",
    cta: "Register Organisation",
  },
  {
    icon: ChefHat,
    role: "Restaurant & Kitchen Partners",
    title: "Guaranteed Late-Hour Revenue",
    body: "Local tiffin kitchens and restaurants publish late-evening meal slots, scan QR passes and receive tracked weekly payouts.",
    cta: "Partner as Kitchen",
  },
  {
    icon: HeartHandshake,
    role: "Community Food Partners",
    title: "Traceable Food Redistribution",
    body: "Approved NGOs and community kitchens confirm informal workers and collect safe unclaimed FoodPass batches via MealLoop.",
    cta: "Join as Food Partner",
  },
];

const shiftProofPathways = [
  {
    icon: Building2,
    tag: "Pathway 01",
    title: "Employer & Society Verification",
    body: "For security guards, hospital staff, housekeeping, mall and warehouse employees. Search your society or employer and get approved directly by their administrator.",
  },
  {
    icon: Smartphone,
    tag: "Pathway 02",
    title: "Gig Platform Verification",
    body: "For Swiggy, Zomato, Blinkit, Zepto and other delivery partners. Submit platform ID and redacted shift evidence through our prototype verification flow.",
  },
  {
    icon: HeartHandshake,
    tag: "Pathway 03",
    title: "Community Verification",
    body: "For independent waste collectors, street vendors and informal night workers. Approved NGOs and community groups confirm your work association.",
  },
];

function LandingPage() {
  const { session, authReady, reservations, kitchenPartners, organisations, foodHandoffs, foodBatches } = useWarmShift();
  const navigate = useNavigate();

  // Redirect authenticated users visiting `/` directly to their role-specific dashboard.
  useEffect(() => {
    if (authReady && session) {
      void navigate({ to: destinationFor(session), replace: true });
    }
  }, [authReady, session, navigate]);

  const verifiedMealsServed = 1420 + reservations.filter((r) => r.status === "REDEEMED").length;
  const approvedKitchens = kitchenPartners.filter((k) => k.approvalStatus === "APPROVED").length;
  const approvedSponsors = organisations.filter((o) => o.approvalStatus === "APPROVED").length;
  const redistributedPortions =
    312 +
    foodHandoffs.reduce((acc, h) => acc + (h.actualQuantityReceived ?? h.quantityReserved), 0) +
    foodBatches.filter((b) => b.channel === "MEALLOOP_SURPLUS").reduce((acc, b) => acc + b.quantity, 0);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0E1A30]/95 text-white backdrop-blur">
        <div className={`${wrap} flex items-center justify-between gap-6 py-4`}>
          <div className="flex items-center gap-10">
            <WarmShiftLogo onDark />
            <nav className="hidden items-center gap-7 text-sm font-medium md:flex" aria-label="Primary sections">
              <a href="#problem" className="text-white/75 transition-colors hover:text-accent">Why Aaharya</a>
              <a href="#how" className="text-white/75 transition-colors hover:text-accent">How it works</a>
              <a href="#shiftproof" className="text-white/75 transition-colors hover:text-accent">ShiftProof</a>
              <a href="#kitchens" className="text-white/75 transition-colors hover:text-accent">Kitchens</a>
              <a href="#mealloop" className="text-white/75 transition-colors hover:text-accent">MealLoop</a>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/auth/login"
              className="inline-flex items-center justify-center rounded-lg border border-white/25 bg-white/5 px-4 py-2 text-sm font-medium text-white transition-all hover:border-white/50 hover:bg-white/15"
            >
              Log In
            </Link>
            <Link
              to="/auth/signup"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-[#0E1A30] transition-all hover:-translate-y-0.5 hover:bg-amber-400"
            >
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* 1. Upgraded Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#0A1324] via-[#101F3B] to-[#162B4D] text-white">
          {/* Expanded, deeper & brighter warm amber-orange ambient glow on the left */}
          <div
            aria-hidden="true"
            className="animate-ambient pointer-events-none absolute -top-32 -left-32 h-[640px] w-[68%] rounded-full bg-[radial-gradient(circle_at_30%_40%,rgba(255,128,24,0.42),rgba(226,133,36,0.22)_45%,transparent_72%)] blur-[72px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 h-full w-[58%] bg-gradient-to-r from-[#E28524]/18 via-[#D96B1B]/10 to-transparent"
          />
          <div
            aria-hidden="true"
            className="animate-ambient pointer-events-none absolute -right-24 bottom-0 h-[380px] w-[380px] rounded-full bg-emerald-500/15 blur-[120px]"
          />

          <div className={`${wrap} relative z-10 grid grid-cols-1 items-center gap-12 py-14 lg:grid-cols-12 lg:py-20`}>
            <div className="animate-fade-up lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3.5 py-1.5 text-xs font-medium tracking-wide text-amber-200">
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                <span>AAHARYA · WINTER NIGHT-SHIFT MEAL NETWORK</span>
              </div>

              <h1 className="mt-6 text-4xl leading-[1.05] font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
                {HERO_HEADLINE}
              </h1>

              <p className="mt-5 font-serif text-xl text-amber-300 sm:text-2xl">
                {TAGLINE}
              </p>

              <p className="mt-4 max-w-[540px] text-base leading-relaxed text-slate-200/90 sm:text-lg">
                Sponsored meal credits, local FSSAI kitchens, and verified community food partners working together so no night-shift worker skips a hot dinner.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/auth/signup"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3.5 text-sm font-semibold text-[#0E1A30] shadow-lg shadow-amber-900/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-400"
                >
                  Find Meals <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/auth/signup"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white/45 hover:bg-white/15"
                >
                  Become a Partner
                </Link>
              </div>

              {/* Compact trust strip */}
              <div className="mt-9 grid grid-cols-1 gap-3 border-t border-white/15 pt-6 text-xs text-slate-200 sm:grid-cols-3 sm:text-sm">
                <div className="flex items-center gap-2">
                  <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>ShiftProof Verified</span>
                </div>
                <div className="flex items-center gap-2">
                  <QrCode className="h-4 w-4 shrink-0 text-accent" />
                  <span>Single-Use QR Pass</span>
                </div>
                <div className="flex items-center gap-2">
                  <CookingPot className="h-4 w-4 shrink-0 text-amber-300" />
                  <span>FSSAI Partner Kitchens</span>
                </div>
              </div>
            </div>

            {/* Right visual composition with framed photo + floating UI cards */}
            <div className="animate-fade-up relative lg:col-span-6">
              <div className="relative mx-auto max-w-[540px]">
                {/* Main photo frame */}
                <div className="overflow-hidden rounded-3xl border border-white/20 bg-white/5 shadow-2xl shadow-black/40">
                  <img
                    src="/images/hero-night-meal.jpg"
                    alt="Night-shift worker enjoying a hot tiffin meal at a warmly lit partner kitchen"
                    className="h-[360px] w-full object-cover sm:h-[430px]"
                  />
                  <div className="border-t border-white/15 bg-[#0E1A30]/90 px-5 py-4 backdrop-blur">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="label-mono text-amber-300">Tonight&apos;s Hot Thali · 9:00 PM – 2:00 AM</p>
                        <p className="mt-1 text-xs text-slate-200 sm:text-sm">
                          Dal, steamed rice, 2 rotis &amp; sabzi — ₹0 with ShiftPass
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 px-3 py-1 font-mono text-xs font-semibold text-emerald-300">
                        OPEN NOW
                      </span>
                    </div>
                  </div>
                </div>

                {/* Floating Meal Pass / QR Redemption Card */}
                <div className="animate-float-slow mt-4 rounded-2xl border border-white/20 bg-[#FAF5EC] p-4 text-[#1E242B] shadow-xl sm:absolute sm:-bottom-6 sm:-left-6 sm:mt-0 sm:w-[270px]">
                  <div className="flex items-center justify-between border-b border-[#E4DBCC] pb-2.5">
                    <span className="font-mono text-[11px] font-semibold tracking-wider text-[#12233F] uppercase">
                      Aaharya ShiftPass
                    </span>
                    <span className="rounded-full bg-[#2E6F4E] px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                      VERIFIED
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#5B636E]">Sponsored Credit</p>
                      <p className="font-serif text-lg font-semibold text-[#12233F]">Lotus Heights CHS</p>
                      <p className="mt-0.5 font-mono text-xs font-medium text-[#E28524]">Token AH-7F3A-91C2</p>
                    </div>
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#12233F] text-white">
                      <QrCode className="h-6 w-6 text-amber-300" />
                    </div>
                  </div>
                </div>

                {/* Floating Live Kitchen Pill */}
                <div className="mt-3 hidden items-center gap-2.5 rounded-xl border border-white/20 bg-[#12233F]/95 px-4 py-2.5 text-xs text-white shadow-lg backdrop-blur sm:absolute sm:top-5 sm:-right-5 sm:mt-0 sm:flex">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <div>
                    <p className="font-semibold">Annapurna Tiffin Kitchen</p>
                    <p className="text-slate-300">10 hot meals available · 0.8 km</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. The Problem Faced by Night-Shift Workers */}
        <section id="problem" className={`${wrap} scroll-mt-20 py-16 lg:py-20`}>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="label-mono text-accent">Why Aaharya</p>
              <h2 className="mt-3 text-3xl font-semibold text-primary sm:text-4xl">
                Cities run all night. Affordable warm meals rarely do.
              </h2>
            </div>
            <div className="space-y-4 text-base leading-relaxed text-muted-foreground lg:col-span-7">
              <p>
                Every night across our cities, security guards, delivery riders, hospital ward staff, housekeeping teams, and warehouse crews keep essential services running through cold winter hours.
              </p>
              <p>
                By 10:30 PM, affordable home-style kitchens close. Workers are left choosing between expensive app deliveries, cold packed snacks, or skipping dinner altogether. Aaharya bridges that gap with dignity—treating night meals as structured workplace support, never charity.
              </p>
            </div>
          </div>
        </section>

        {/* 3. How Aaharya Works */}
        <section id="how" className="scroll-mt-20 border-y border-border bg-card">
          <div className={`${wrap} py-16 lg:py-20`}>
            <p className="label-mono text-accent">Four Pillars</p>
            <h2 className="mt-2 text-3xl font-semibold text-primary sm:text-4xl">How Aaharya works</h2>
            <ol className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {howItWorks.map(({ icon: Icon, title, body }, i) => (
                <li key={title} className="rounded-xl border border-border bg-background p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-accent">0{i + 1}</span>
                    <Icon className="h-6 w-6 text-primary" strokeWidth={1.75} />
                  </div>
                  <h3 className="mt-5 text-xl font-semibold text-primary">{title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 4. The Four Ecosystem Participants */}
        <section className={`${wrap} py-16 lg:py-20`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="label-mono text-accent">Connected Ecosystem</p>
              <h2 className="mt-2 text-3xl font-semibold text-primary sm:text-4xl">
                Built for every participant in the night meal network
              </h2>
            </div>
            <Link to="/auth/signup" className={btnSecondary}>
              Choose your role to join <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {participants.map(({ icon: Icon, role, title, body, cta }) => (
              <Card key={role} className="flex flex-col p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <p className="label-mono mt-4 text-muted-foreground">{role}</p>
                <h3 className="mt-1.5 text-xl font-semibold text-primary">{title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
                <div className="mt-auto pt-5">
                  <Link to="/auth/signup" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-accent">
                    {cta} <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* 5. ShiftProof and its Three Verification Pathways */}
        <section id="shiftproof" className="scroll-mt-20 bg-primary text-primary-foreground">
          <div className={`${wrap} py-16 lg:py-20`}>
            <div className="max-w-[700px]">
              <p className="label-mono text-accent">ShiftProof · Fair &amp; Verified Access</p>
              <h2 className="mt-2 text-3xl font-semibold text-white sm:text-4xl">
                Three verified pathways—because not every night worker has a corporate ID card
              </h2>
              <p className="mt-3 text-base text-primary-foreground/80">
                Anyone can register an account, while ShiftProof links workers to their society, gig platform, or community partner and checks active shift eligibility at mealtime.
              </p>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {shiftProofPathways.map(({ icon: Icon, tag, title, body }) => (
                <div key={title} className="rounded-xl border border-white/15 bg-white/5 p-6">
                  <div className="flex items-center justify-between">
                    <span className="label-mono text-accent">{tag}</span>
                    <Icon className="h-5 w-5 text-accent" />
                  </div>
                  <h3 className="mt-4 text-2xl font-semibold text-white">{title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-primary-foreground/80">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Organisation Meal Sponsorship */}
        <section id="sponsors" className={`${wrap} scroll-mt-20 py-16 lg:py-20`}>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="label-mono text-accent">ShiftPass Sponsorship</p>
              <h2 className="mt-2 text-3xl font-semibold text-primary sm:text-4xl">
                Every sponsor knows exactly where its funds go
              </h2>
              <p className="mt-4 text-base text-muted-foreground">
                Housing societies, hospitals, malls, factories and staffing agencies approve their workforce, set shift redemption hours, per-meal limits, and programme expiries. Unused or expired holds automatically restore credits.
              </p>
              <div className="mt-6">
                <Link to="/auth/signup" className={btnPrimary}>Sponsor a Workforce Programme</Link>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {sponsorWall.map((s) => (
                <Card key={s.name} className="p-6">
                  <p className="label-mono text-success">Verified Sponsor</p>
                  <h3 className="mt-2 text-xl font-semibold text-primary">{s.name}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{s.detail}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Kitchen Partnership */}
        <section id="kitchens" className="scroll-mt-20 border-y border-border bg-card">
          <div className={`${wrap} grid grid-cols-1 items-center gap-10 py-16 lg:grid-cols-12 lg:py-20`}>
            <div className="lg:col-span-6">
              <img
                src="/images/kitchen-cooking.jpg"
                alt="Partner kitchen preparing freshly cooked evening meals"
                className="h-[360px] w-full rounded-2xl border border-border object-cover"
              />
            </div>
            <div className="lg:col-span-6">
              <p className="label-mono text-accent">Partner Kitchens</p>
              <h2 className="mt-2 text-3xl font-semibold text-primary sm:text-4xl">
                Steady late-night orders with recorded payouts
              </h2>
              <p className="mt-3 text-base text-muted-foreground">
                FSSAI-licensed restaurants, cafés and tiffin kitchens reserve meal slots each night, scan single-use QR passes at pickup, and receive {rupees(MEAL_PRICE)} per redeemed sponsored meal on weekly settlement ledgers.
              </p>
              <ul className="mt-6 divide-y divide-border border-y border-border">
                {partnerKitchens.map((k) => (
                  <li key={k.name} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <span className="font-semibold text-primary">{k.name}</span>
                    <span className="text-muted-foreground">{k.area} · {k.note}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <Link to="/auth/signup" className={btnSecondary}>Apply as Kitchen Partner</Link>
              </div>
            </div>
          </div>
        </section>

        {/* 8. MealLoop Redistribution */}
        <section id="mealloop" className={`${wrap} scroll-mt-20 py-16 lg:py-20`}>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="label-mono text-success">MealLoop &amp; FoodPass Traceability</p>
              <h2 className="mt-2 text-3xl font-semibold text-primary sm:text-4xl">
                Surplus food goes to approved community partners, never to waste
              </h2>
              <p className="mt-4 text-base text-muted-foreground">
                When kitchen slots remain unclaimed near closing time, kitchens explicitly verify food handling safety, preparation timestamps, allergens, and declared use-by deadlines under a traceable FoodPass Batch ID.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
                <Card className="p-4">
                  <Clock className="h-4 w-4 text-accent" />
                  <p className="mt-2 font-semibold text-primary">Explicit Use-By Deadlines</p>
                  <p className="mt-1 text-xs text-muted-foreground">Never auto-extended or auto-approved.</p>
                </Card>
                <Card className="p-4">
                  <BadgeCheck className="h-4 w-4 text-success" />
                  <p className="mt-2 font-semibold text-primary">Two-Sided Handover Log</p>
                  <p className="mt-1 text-xs text-muted-foreground">Batch ID, pickup confirmation &amp; received quantity.</p>
                </Card>
              </div>
            </div>
            <div className="lg:col-span-6">
              <img
                src="/images/community-mealloop.jpg"
                alt="Warm packed meal boxes handed to a community food partner volunteer"
                className="h-[360px] w-full rounded-2xl border border-border object-cover"
              />
            </div>
          </div>
        </section>

        {/* 9. Genuine Application Impact Statistics */}
        <section className="border-y border-border bg-primary text-primary-foreground">
          <div className={`${wrap} py-14`}>
            <p className="label-mono text-accent">Live Network Metrics</p>
            <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              <div className="border-l-2 border-accent pl-5">
                <p className="figure-num text-5xl text-white">{verifiedMealsServed.toLocaleString("en-IN")}</p>
                <p className="mt-2 text-sm text-primary-foreground/80">warm night-shift meals served</p>
              </div>
              <div className="border-l-2 border-accent pl-5">
                <p className="figure-num text-5xl text-white">{approvedKitchens}</p>
                <p className="mt-2 text-sm text-primary-foreground/80">FSSAI-approved partner kitchens</p>
              </div>
              <div className="border-l-2 border-accent pl-5">
                <p className="figure-num text-5xl text-white">{approvedSponsors}</p>
                <p className="mt-2 text-sm text-primary-foreground/80">verified sponsor organisations</p>
              </div>
              <div className="border-l-2 border-accent pl-5">
                <p className="figure-num text-5xl text-white">{redistributedPortions}</p>
                <p className="mt-2 text-sm text-primary-foreground/80">MealLoop portions tracked via FoodPass</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 10. Footer */}
      <footer className="bg-background">
        <div className={`${wrap} grid grid-cols-1 gap-10 py-12 md:grid-cols-12`}>
          <div className="md:col-span-5">
            <WarmShiftLogo />
            <p className="mt-3 max-w-[360px] text-sm text-muted-foreground">{TAGLINE}</p>
            <p className="mt-4 font-mono text-xs text-muted-foreground">Aaharya Winter Meal Access Network</p>
          </div>
          <div className="grid grid-cols-2 gap-6 text-sm sm:grid-cols-3 md:col-span-7">
            <div className="space-y-2">
              <p className="label-mono text-primary">Platform</p>
              <a href="#problem" className="block text-muted-foreground hover:text-primary">About</a>
              <a href="#shiftproof" className="block text-muted-foreground hover:text-primary">Verification</a>
              <a href="#mealloop" className="block text-muted-foreground hover:text-primary">Safety &amp; FoodPass</a>
            </div>
            <div className="space-y-2">
              <p className="label-mono text-primary">Partnerships</p>
              <Link to="/auth/signup" className="block text-muted-foreground hover:text-primary">Partnerships</Link>
              <a href="#sponsors" className="block text-muted-foreground hover:text-primary">Sponsor a Shift</a>
              <a href="#kitchens" className="block text-muted-foreground hover:text-primary">Partner Kitchens</a>
            </div>
            <div className="space-y-2">
              <p className="label-mono text-primary">Trust &amp; Access</p>
              <a href="#how" className="block text-muted-foreground hover:text-primary">Privacy</a>
              <Link to="/auth/login" className="block text-muted-foreground hover:text-primary">Log In</Link>
              <Link to="/auth/forgot-password" className="block text-muted-foreground hover:text-primary">Password Recovery</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
