import { useId, useState } from "react";
import {
  annualCaptureGallons,
  annualSavingsUsd,
  formatInt,
  GALLONS_PER_SQFT_INCH,
  OLYMPIC_POOL_GALLONS,
  RUNOFF_COEFFICIENT,
} from "./model";
import { useAnimatedNumber } from "./hooks";

interface SliderProps {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
}

function Slider({ label, hint, value, min, max, step, display, onChange }: SliderProps) {
  const id = useId();
  const fill = `${((value - min) / (max - min)) * 100}%`;
  return (
    <div className="py-6 border-t border-[#1A1A1A]/12 first:border-t-0">
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="!text-[15px] !font-medium">
          {label}
        </label>
        <output htmlFor={id} className="num text-[18px] font-semibold">
          {display}
        </output>
      </div>
      {hint && <p className="mt-1 text-[13px] leading-5 text-[#6B6B6B]">{hint}</p>}
      <input
        id={id}
        type="range"
        className="nd-range mt-3"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ "--fill": fill } as React.CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <div className="flex justify-between num text-[11px] text-[#6B6B6B]">
        <span>{formatInt(min)}</span>
        <span>{formatInt(max)}</span>
      </div>
    </div>
  );
}

const POOL_CELLS = 25;

export function CaptureCalculator() {
  const [roof, setRoof] = useState(250_000);
  const [rain, setRain] = useState(36);
  const [rate, setRate] = useState(10);

  const gallons = annualCaptureGallons(roof, rain);
  const savings = annualSavingsUsd(gallons, rate);
  const pools = gallons / OLYMPIC_POOL_GALLONS;

  const shownGallons = useAnimatedNumber(gallons, 450);
  const shownSavings = useAnimatedNumber(savings, 450);

  return (
    <section id="arithmetic" className="scroll-mt-16 border-b border-[#1A1A1A]/10">
      <div className="wrap grid gap-14 lg:grid-cols-12 py-24 lg:py-32">
        <div className="lg:col-span-5">
          <h2 className="h2">Rain on a roof is measurable.</h2>
          <p className="lede mt-6">
            This is the capture model NexDrop runs on every building in the pipeline. Move the inputs to see what one
            roof is worth.
          </p>

          <div className="mt-10">
            <Slider
              label="Roof area"
              value={roof}
              min={20_000}
              max={500_000}
              step={5_000}
              display={`${formatInt(roof)} sq ft`}
              onChange={setRoof}
            />
            <Slider
              label="Annual rainfall"
              value={rain}
              min={10}
              max={60}
              step={0.5}
              display={`${rain.toFixed(1)} in`}
              onChange={setRain}
            />
            <Slider
              label="Water + wastewater rate"
              hint="An example rate per 1,000 gallons. Check the local utility for a real one."
              value={rate}
              min={2}
              max={25}
              step={0.25}
              display={`$${rate.toFixed(2)}`}
              onChange={setRate}
            />
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#1A1A1A]/15 self-start">
          <div className="px-6 sm:px-10 pt-8 pb-7 border-b border-[#1A1A1A]/10">
            <p className="num text-[13px] sm:text-[15px] leading-7 text-[#3D3D3D] break-words">
              {formatInt(roof)} sq ft × {rain.toFixed(1)} in × {RUNOFF_COEFFICIENT} runoff × {GALLONS_PER_SQFT_INCH} gal
            </p>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
              <span className="num text-[clamp(2.5rem,6vw,4.75rem)] font-semibold leading-none tracking-[-0.03em]">
                {formatInt(shownGallons)}
              </span>
              <span className="num text-[15px] text-[#6B6B6B]">gallons a year</span>
            </p>
          </div>

          <div className="px-6 sm:px-10 py-8 border-b border-[#1A1A1A]/10">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[15px] font-medium">
                About <span className="num">{pools.toFixed(1)}</span> Olympic pools
              </span>
              <span className="num text-[11px] text-[#6B6B6B]">1 cell = 660,000 gal</span>
            </div>
            <div className="mt-5 grid grid-cols-5 gap-2" aria-hidden>
              {Array.from({ length: POOL_CELLS }, (_, i) => {
                const fill = Math.max(0, Math.min(1, pools - i));
                return (
                  <div key={i} className="nd-pool">
                    <span style={{ transform: `scaleX(${fill})` }} />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="px-6 sm:px-10 py-8 bg-[#E8F5E9]">
            <p className="text-[17px] leading-7 text-[#1B5E20]">
              <span className="num text-[28px] font-semibold align-[-2px]">${formatInt(shownSavings)}</span> a year in
              avoided water and wastewater charges, if every gallon finds a use on site.
            </p>
            <p className="mt-3 text-[13px] leading-6 text-[#2E7D32]">
              The pipeline caps savings at each building's reuse demand and computes payback as system cost divided by
              annual savings. Runoff of 0.85 allows for first flush, evaporation and loss. One inch of rain on one
              square foot is 0.623 gallons.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
