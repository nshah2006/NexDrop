import { useState } from "react";
import { SIGNALS } from "./model";

export function SignalWeights() {
  const [active, setActive] = useState(SIGNALS[0].key);

  return (
    <section id="signals" className="scroll-mt-16 bg-white border-b border-[#1A1A1A]/10">
      <div className="wrap py-24 lg:py-32">
        <div className="grid gap-6 lg:grid-cols-12 items-end">
          <h2 className="h2 lg:col-span-6">Seven signals. One score you can audit.</h2>
          <p className="lede lg:col-span-5 lg:col-start-8">
            Viability weighs what a roof can catch against what the water is worth to its owner. The weights are fixed
            in code, so every rank traces back to its inputs.
          </p>
        </div>

        <div
          className="mt-16 flex h-24 sm:h-28 border border-[#1A1A1A]"
          role="group"
          aria-label="Viability score weights"
        >
          {SIGNALS.map((s, i) => (
            <button
              key={s.key}
              type="button"
              className="nd-seg relative flex flex-col justify-between p-2 sm:p-3 text-left min-w-0 border-[#1A1A1A]/25"
              style={{ flexGrow: s.weight, flexBasis: 0, borderLeftWidth: i === 0 ? 0 : 1 }}
              data-active={active === s.key}
              aria-pressed={active === s.key}
              onMouseEnter={() => setActive(s.key)}
              onFocus={() => setActive(s.key)}
              onClick={() => setActive(s.key)}
            >
              <span className="num text-[15px] sm:text-[22px] font-semibold leading-none">{s.weight}%</span>
              <span className="hidden sm:block text-[12px] leading-tight truncate">{s.label}</span>
            </button>
          ))}
        </div>

        <dl className="mt-10 grid md:grid-cols-2 border-t border-[#1A1A1A]/12">
          {SIGNALS.map((s) => (
            <div
              key={s.key}
              className="nd-sig-row grid grid-cols-[4rem_1fr] gap-4 px-3 py-5 border-b border-[#1A1A1A]/12 md:odd:border-r"
              data-active={active === s.key}
              onMouseEnter={() => setActive(s.key)}
            >
              <span className="num text-[15px] font-semibold pt-0.5">{s.weight}%</span>
              <div>
                <dt className="text-[16px] font-medium">{s.label}</dt>
                <dd className="mt-1 text-[14px] leading-6 text-[#3D3D3D] max-w-[44ch]">{s.feeds}</dd>
              </div>
            </div>
          ))}
          <div className="grid grid-cols-[4rem_1fr] gap-4 px-3 py-5 border-b border-[#1A1A1A]/12">
            <span className="num text-[15px] font-semibold pt-0.5 text-[#6B6B6B]">=</span>
            <p className="text-[14px] leading-6 text-[#3D3D3D] max-w-[44ch]">
              In the portal, buildings rank by viability score first, then by confidence in the detection behind it.
            </p>
          </div>
        </dl>
      </div>
    </section>
  );
}
