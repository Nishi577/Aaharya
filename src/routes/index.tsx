import { createFileRoute, Link } from "@tanstack/react-router";
import { CookingPot, HandCoins, IndianRupee, QrCode } from "lucide-react";
import { useState } from "react";

import { btnPrimary, btnSecondary, Logo, MealPassTicket } from "@/components/ember";
import {
  CHIP_IN_AMOUNTS,
  landingStats,
  partnerKitchens,
  PASS_CODE,
  rupees,
  sponsor,
  sponsorWall,
  TAGLINE,
} from "@/data";
import { useEmber } from "@/store";

const description =
  "Societies, hospitals and malls sponsor meal passes for their night-shift guards, housekeeping and sanitation staff. One QR, redeemed at a partner kitchen nearby.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ember — A warm meal for every night shift" },
      { name: "description", content: description },
      { property: "og:title", content: "Ember — A warm meal for every night shift" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const steps = [
  {
    icon: HandCoins,
    title: "Sponsor buys credits",
    body: "A society, hospital or mall buys meal credits for its night staff and sets a monthly cap.",
  },
  {
    icon: CookingPot,
    title: "Kitchen reserves meals",
    body: "A partner kitchen nearby holds that many hot meals for pickup between 9:00 and 11:30 PM.",
  },
  {
    icon: QrCode,
    title: "Worker shows QR",
    body: "The worker shows one QR pass at the counter. Each pass can be redeemed exactly once.",
  },
  {
    icon: IndianRupee,
    title: "Kitchen gets paid",
    body: "Every redemption is logged and the kitchen is paid per meal at the end of the week.",
  },
];

const wrap = "mx-auto w-full max-w-[1240px] px-10";

function Landing() {
  const { chipIn } = useEmber();
  const [thanks, setThanks] = useState<number | null>(null);

  return (
    <div>
      <header className="border-b border-border">
        <div className={`${wrap} flex items-center justify-between gap-8 py-5`}>
          <div className="flex items-center gap-12">
            <Logo />
            <nav className="flex items-center gap-8" aria-label="Sections">
              <a href="#how" className="hover:text-primary">How it works</a>
              <a href="#sponsors" className="hover:text-primary">Sponsors</a>
              <a href="#kitchens" className="hover:text-primary">Kitchens</a>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/worker" className={btnSecondary}>Open worker app</Link>
            <Link to="/sponsor" className={btnSecondary}>Sponsor login</Link>
            <Link to="/kitchen" className={btnPrimary}>Kitchen login</Link>
          </div>
        </div>
      </header>

      <main>
        <section className={`${wrap} grid grid-cols-12 items-center gap-8 py-24`}>
          <div className="col-span-7">
            <p className="label-mono text-muted-foreground">Sponsored meal passes · Mumbai</p>
            <h1 className="mt-6 max-w-[620px] text-[5.25rem] leading-[1.02]">{TAGLINE}</h1>
            <p className="mt-8 max-w-[540px] text-xl text-muted-foreground">
              Societies, hospitals and malls sponsor dinner for the guards, housekeeping and sanitation
              staff who work through the night. One QR pass, a partner kitchen nearby.
            </p>
            <div className="mt-10 flex gap-3">
              <Link to="/sponsor" className={btnPrimary}>Sponsor a programme</Link>
              <Link to="/kitchen" className={btnSecondary}>Become a partner kitchen</Link>
            </div>
          </div>
          <div className="col-span-5">
            <MealPassTicket
              code={PASS_CODE}
              status="ACTIVE"
              holder={`${sponsor.name}, ${sponsor.group}`}
              note={<p>Valid tonight, 9:00 to 11:30 PM, at any partner kitchen.</p>}
            />
            <p className="label-mono mt-4 text-muted-foreground">One pass. One meal. Redeemed once.</p>
          </div>
        </section>

        <section className="bg-primary text-primary-foreground">
          <div className={`${wrap} grid grid-cols-12 gap-8 py-14`}>
            {landingStats.map((s) => (
              <div key={s.label} className="col-span-4 border-l border-primary-foreground/25 pl-6">
                <p className="figure-num text-7xl">{s.value}</p>
                <p className="mt-3 text-lg text-primary-foreground/85">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className={`${wrap} scroll-mt-8 py-24`}>
          <h2 className="text-5xl">How Ember works</h2>
          <ol className="mt-12 grid grid-cols-4 gap-8">
            {steps.map(({ icon: Icon, title, body }, i) => (
              <li key={title} className="border-t border-foreground pt-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-muted-foreground">0{i + 1}</span>
                  <Icon className="h-7 w-7 text-primary" strokeWidth={1.5} />
                </div>
                <h3 className="mt-6 text-2xl">{title}</h3>
                <p className="mt-3 text-muted-foreground">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="sponsors" className="scroll-mt-8 border-y border-border">
          <div className={`${wrap} grid grid-cols-12 gap-8 py-20`}>
            <div className="col-span-4">
              <h2 className="text-4xl">Meals made possible by</h2>
              <p className="mt-4 max-w-[320px] text-muted-foreground">
                Each sponsor funds dinner for the people who keep their premises safe and clean after dark.
              </p>
            </div>
            <ul className="col-span-8 grid grid-cols-2 gap-4">
              {sponsorWall.map((s) => (
                <li key={s.name} className="rounded-lg border border-border bg-card p-6">
                  <p className="font-serif text-2xl font-semibold">{s.name}</p>
                  <p className="mt-2 text-muted-foreground">{s.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="kitchens" className={`${wrap} grid scroll-mt-8 grid-cols-12 gap-8 py-20`}>
          <div className="col-span-4">
            <h2 className="text-4xl">Partner kitchens</h2>
            <p className="mt-4 max-w-[320px] text-muted-foreground">
              Small kitchens reserve sponsored meals each evening and are paid ₹120 for every pass they redeem.
            </p>
            <Link to="/kitchen" className={`${btnSecondary} mt-6`}>Become a partner kitchen</Link>
          </div>
          <ul className="col-span-8">
            {partnerKitchens.map((k) => (
              <li
                key={k.name}
                className="grid grid-cols-[minmax(0,1fr)_180px_200px] items-baseline gap-6 border-t border-border py-5 last:border-b"
              >
                <span className="font-serif text-2xl font-semibold">{k.name}</span>
                <span>{k.area}</span>
                <span className="text-muted-foreground">{k.note}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-y border-border bg-card">
          <div className={`${wrap} grid grid-cols-12 items-center gap-8 py-16`}>
            <div className="col-span-6">
              <h2 className="text-4xl">Chip in</h2>
              <p className="mt-3 max-w-[460px] text-muted-foreground">
                Residents and visitors can add to a programme. ₹120 covers one full dinner for a worker on
                the night shift.
              </p>
            </div>
            <div className="col-span-6">
              <div className="flex gap-3">
                {CHIP_IN_AMOUNTS.map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => {
                      chipIn(amount);
                      setThanks(amount);
                    }}
                    className={`${thanks === amount ? btnPrimary : btnSecondary} min-w-[112px] font-mono text-lg`}
                  >
                    {rupees(amount)}
                  </button>
                ))}
              </div>
              <p role="status" className="mt-4 min-h-[1.6em] font-medium text-success">
                {thanks !== null
                  ? `Thank you. ${rupees(thanks)} has been added to the ${sponsor.name} programme.`
                  : ""}
              </p>
            </div>
          </div>
        </section>

        <section className={`${wrap} py-16`}>
          <p className="max-w-[760px] border-l-2 border-accent pl-6 font-serif text-2xl leading-snug font-semibold">
            Workers see &lsquo;Your meal pass from {sponsor.name}&rsquo;, never the word charity.
          </p>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className={`${wrap} flex items-center justify-between gap-8 py-10`}>
          <div>
            <Logo />
            <p className="mt-3 text-muted-foreground">{TAGLINE}</p>
          </div>
          <nav className="flex gap-8 text-muted-foreground" aria-label="Footer">
            <Link to="/worker" className="hover:text-primary">Worker app</Link>
            <Link to="/sponsor" className="hover:text-primary">Sponsors</Link>
            <Link to="/kitchen" className="hover:text-primary">Kitchens</Link>
          </nav>
          <p className="font-mono text-sm text-muted-foreground">Mumbai · Winter 2026</p>
        </div>
      </footer>
    </div>
  );
}
