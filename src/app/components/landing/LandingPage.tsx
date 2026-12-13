import { useEffect, useState } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SurveySheet } from "./SurveySheet";
import { CaptureCalculator } from "./CaptureCalculator";
import { SignalWeights } from "./SignalWeights";
import { PortalPreview } from "./PortalPreview";

const STAGES = [
  {
    name: "Detect",
    body: "Large commercial and industrial footprints around each metro come in from OpenStreetMap, with roof area and cooling-tower presence estimated and a confidence value attached.",
    fields: ["area_in_feet", "cooling_tower_presence", "confidence"],
  },
  {
    name: "Enrich",
    body: "Each building joins its city's utility rates and stormwater fees, local policy signals, and its parent company's water and LEED commitments.",
    fields: ["utility_rate_kgal", "stormwater_fee_annual", "net_zero_water_goal"],
  },
  {
    name: "Score",
    body: "Seven weighted signals produce the viability score. Capture, savings and payback come from the same formulas you used above.",
    fields: ["viability_score", "tax_credit_potential_30pct"],
  },
  {
    name: "Brief",
    body: "A self-hosted language model writes a short investment analysis for each target, grounded only in that building's own fields.",
    fields: ["investment_analysis"],
  },
];

function Pipeline() {
  return (
    <section className="border-b border-[#1A1A1A]/10">
      <div className="wrap py-24 lg:py-32">
        <h2 className="h2 max-w-[18ch]">From footprint to pitch.</h2>
        <ol className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 border-t border-[#1A1A1A]">
          {STAGES.map((stage, i) => (
            <li
              key={stage.name}
              className="group relative pt-8 pb-10 sm:pr-8 lg:px-6 lg:first:pl-0 border-b lg:border-b-0 lg:border-l lg:first:border-l-0 border-[#1A1A1A]/12"
            >
              <span
                className="absolute -top-[5px] left-0 lg:-translate-x-1/2 lg:group-first:translate-x-0 size-[9px] bg-[#1A1A1A]"
                aria-hidden
              />
              <h3 className="!text-[22px] !font-medium tracking-[-0.01em]">
                <span className="sr-only">Step {i + 1}: </span>
                {stage.name}
              </h3>
              <p className="mt-3 text-[15px] leading-7 text-[#3D3D3D] max-w-[38ch]">{stage.body}</p>
              <ul className="mt-5 flex flex-wrap gap-1.5">
                {stage.fields.map((f) => (
                  <li key={f} className="num text-[11px] px-2 py-1 bg-white border border-[#1A1A1A]/12 text-[#3D3D3D]">
                    {f}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Close({ onEnter }: { onEnter: () => void }) {
  return (
    <footer className="bg-[#1A1A1A] text-[#F4F4F4]">
      <div className="wrap pt-28 pb-24 lg:pt-36 lg:pb-32">
        <h2 className="display max-w-[16ch]">The next pitch is already up on a roof.</h2>
        <p className="mt-7 text-[17px] leading-7 text-[#F4F4F4]/70 max-w-[44ch]">
          Sign in to open the live map, the filters and the ranked shortlist.
        </p>
        <button type="button" onClick={onEnter} className="btn btn-invert mt-10">
          Enter the portal <ArrowRight size={16} className="arrow" aria-hidden />
        </button>
      </div>
      <div className="border-t border-[#F4F4F4]/15">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-7">
          <span className="num text-[13px] font-semibold tracking-[0.14em]">NEXDROP</span>
          <span className="text-[13px] text-[#F4F4F4]/65">Built at HackSMU 2026</span>
          <span className="num text-[13px] font-semibold tracking-[0.15em] text-[#F4F4F4]/65">GRUNDFOS</span>
        </div>
      </div>
    </footer>
  );
}
import "./landing.css";

function useEnterPortal() {
  const { isAuthenticated, loginWithRedirect } = useAuth0();
  const navigate = useNavigate();
  return () => (isAuthenticated ? navigate("/") : loginWithRedirect());
}

function Header({ onEnter }: { onEnter: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="nd-header" data-scrolled={scrolled}>
      <div className="wrap flex h-16 items-center justify-between gap-6">
        <a href="#top" className="num text-[15px] font-semibold tracking-[0.14em]">
          NEXDROP
        </a>
        <nav aria-label="Sections" className="hidden md:flex items-center gap-8 text-[14px] text-[#3D3D3D]">
          <a className="link !no-underline hover:!underline" href="#arithmetic">
            The arithmetic
          </a>
          <a className="link !no-underline hover:!underline" href="#signals">
            Scoring
          </a>
          <a className="link !no-underline hover:!underline" href="#portal">
            The portal
          </a>
        </nav>
        <button type="button" onClick={onEnter} className="btn btn-solid !py-2.5 !px-4 !text-[11px]">
          Enter portal
        </button>
      </div>
    </header>
  );
}

function Hero({ onEnter }: { onEnter: () => void }) {
  return (
    <section id="top" className="border-b border-[#1A1A1A]/10">
      <div className="grid lg:grid-cols-12 lg:h-[calc(100svh-4rem)] lg:min-h-[640px] lg:max-h-[1000px]">
        <div className="lg:col-span-5 flex flex-col justify-center px-[var(--gutter)] py-16 lg:py-12 lg:pl-[max(var(--gutter),calc((100vw-var(--max))/2+var(--gutter)))]">
          <h1 className="display rise" style={{ "--d": "80ms" } as React.CSSProperties}>
            Find the roofs worth catching the rain.
          </h1>
          <p className="lede mt-7 rise" style={{ "--d": "180ms" } as React.CSSProperties}>
            NexDrop surveys large commercial buildings across Dallas, Fort Worth and Austin, scores every roof for
            rainwater capture, and ranks them so your team knows exactly where to pitch next.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 rise" style={{ "--d": "280ms" } as React.CSSProperties}>
            <button type="button" onClick={onEnter} className="btn btn-solid">
              Enter the portal <ArrowRight size={16} className="arrow" aria-hidden />
            </button>
            <a href="#arithmetic" className="link text-[15px] font-medium">
              See the math
            </a>
          </div>
        </div>
        <div className="lg:col-span-7 border-t lg:border-t-0 lg:border-l border-[#1A1A1A]/10">
          <SurveySheet />
        </div>
      </div>
    </section>
  );
}

export function LandingPage() {
  const enter = useEnterPortal();
  return (
    <div className="nd">
      <Header onEnter={enter} />
      <main>
        <Hero onEnter={enter} />
        <CaptureCalculator />
        <SignalWeights />
        <PortalPreview onEnter={enter} />
        <Pipeline />
      </main>
      <Close onEnter={enter} />
    </div>
  );
}
