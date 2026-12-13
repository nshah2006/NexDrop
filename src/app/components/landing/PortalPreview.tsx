import { useMemo, useState } from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import { generatePlan } from "./survey";
import { annualCaptureGallons, formatInt } from "./model";

interface SampleBuilding {
  id: string;
  name: string;
  industry: string;
  city: "Dallas" | "Fort Worth" | "Austin";
  roofArea: number;
  coolingTower: boolean;
  viability: number;
  confidence: number;
  rainfall: number;
  waterRate: number;
  taxCredit: number;
  esg: string | null;
}

// Synthetic records for the preview only. None of these are real buildings.
const SAMPLES: SampleBuilding[] = [
  {
    id: "p31",
    name: "Parcel 31 · Cold Storage",
    industry: "Food & Cold Chain",
    city: "Fort Worth",
    roofArea: 412_000,
    coolingTower: true,
    viability: 97,
    confidence: 93,
    rainfall: 36.4,
    waterRate: 9.86,
    taxCredit: 186_000,
    esg: "Net-zero water target across the portfolio; LEED Gold on newer sites.",
  },
  {
    id: "p08",
    name: "Parcel 08 · Data Center",
    industry: "Data Center",
    city: "Dallas",
    roofArea: 268_000,
    coolingTower: true,
    viability: 94,
    confidence: 90,
    rainfall: 37.1,
    waterRate: 11.2,
    taxCredit: 142_000,
    esg: "Water-positive pledge; LEED Platinum design standard.",
  },
  {
    id: "p22",
    name: "Parcel 22 · Fulfillment Center",
    industry: "Logistics",
    city: "Austin",
    roofArea: 355_000,
    coolingTower: false,
    viability: 91,
    confidence: 84,
    rainfall: 34.2,
    waterRate: 10.45,
    taxCredit: 158_000,
    esg: "Publishes water use in annual sustainability report; LEED Silver.",
  },
  {
    id: "p17",
    name: "Parcel 17 · Manufacturing Plant",
    industry: "Manufacturing",
    city: "Dallas",
    roofArea: 198_000,
    coolingTower: true,
    viability: 86,
    confidence: 88,
    rainfall: 37.1,
    waterRate: 9.12,
    taxCredit: 96_000,
    esg: "No public water goal on record.",
  },
  {
    id: "p40",
    name: "Parcel 40 · Distribution Center",
    industry: "Logistics",
    city: "Fort Worth",
    roofArea: 88_000,
    coolingTower: false,
    viability: 71,
    confidence: 79,
    rainfall: 36.4,
    waterRate: 8.75,
    taxCredit: 41_000,
    esg: null,
  },
];

const CITIES = ["All", "Austin", "Dallas", "Fort Worth"] as const;

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: string }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <span className="relative">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="block size-4 border border-[#1A1A1A] peer-checked:bg-[#1A1A1A] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#1A1A1A] transition-colors" />
        <svg
          className="absolute top-[3px] left-[3px] size-2.5 text-[#F4F4F4] opacity-0 peer-checked:opacity-100 pointer-events-none"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
        >
          <polyline points="2,6 5,9 10,3" />
        </svg>
      </span>
      <span className="text-[12px]">{children}</span>
    </label>
  );
}

function MiniMap({
  buildings,
  selectedId,
  onSelect,
}: {
  buildings: SampleBuilding[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const plan = useMemo(() => generatePlan(9, 900, 760), []);
  // Pin each sample onto one of the larger roofs near the middle of the plan.
  const anchors = useMemo(() => {
    const pool = plan.parcels
      .filter((p) => p.x > 140 && p.x + p.w < 760 && p.y > 90 && p.y + p.h < 670 && p.w * p.h > 5000)
      .sort((a, b) => b.w * b.h - a.w * a.h);
    const map = new Map<string, (typeof pool)[number]>();
    SAMPLES.forEach((s, i) => pool[i] && map.set(s.id, pool[i]));
    return map;
  }, [plan]);

  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox={`0 0 ${plan.width} ${plan.height}`}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Map of the sample buildings"
    >
      <rect width={plan.width} height={plan.height} fill="#FFFFFF" />
      {plan.streets.map((s, i) => (
        <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} fill="#ECECEC" />
      ))}
      <polygon points={plan.highway.points} fill="#E2E2E2" />
      {plan.parcels.map((p) => {
        const sample = SAMPLES.find((s) => anchors.get(s.id)?.id === p.id);
        const selected = sample && sample.id === selectedId;
        return (
          <rect
            key={p.id}
            x={p.x}
            y={p.y}
            width={p.w}
            height={p.h}
            fill={selected ? "rgba(76,175,80,0.3)" : "#F4F4F4"}
            stroke={selected ? "#4CAF50" : "#1A1A1A"}
            strokeOpacity={selected ? 1 : 0.55}
            strokeWidth={selected ? 3 : 1}
            style={{ transition: "fill 300ms ease, stroke 300ms ease" }}
          />
        );
      })}
      {buildings.map((b) => {
        const p = anchors.get(b.id);
        if (!p) return null;
        const color = b.viability >= 90 ? "#4CAF50" : "#F44336";
        const selected = b.id === selectedId;
        return (
          <circle
            key={b.id}
            cx={p.x + p.w / 2}
            cy={p.y + p.h / 2}
            r={selected ? 9 : 7}
            fill={selected ? "#FFFFFF" : color}
            stroke={selected ? color : "#FFFFFF"}
            strokeWidth={2.5}
            className="cursor-pointer"
            onClick={() => onSelect(b.id)}
          >
            <title>{b.name}</title>
          </circle>
        );
      })}
    </svg>
  );
}

function DetailPanel({ b }: { b: SampleBuilding }) {
  const gallons = annualCaptureGallons(b.roofArea, b.rainfall);
  return (
    <div key={b.id} className="nd-swap h-full flex flex-col">
      <div className="p-5 border-b border-[#1A1A1A]/10">
        <h3 className="!text-[16px] !leading-snug">{b.name}</h3>
        <p className="text-[12px] text-[#6B6B6B]">Synthetic record · {b.city}, TX</p>
        <div className="mt-3 pt-3 flex items-center justify-between border-t border-[#1A1A1A]/10">
          <span className="label !text-[10px] text-[#6B6B6B]">Confidence_score</span>
          <span className="num text-[18px] font-semibold">{b.confidence}%</span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto nd-scroll p-5 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 border border-[#1A1A1A]/10">
            <div className="flex justify-between label !text-[9px] text-[#6B6B6B]">
              Annual_rainfall <ChevronRight size={12} aria-hidden />
            </div>
            <div className="num text-[20px] font-semibold mt-1">{b.rainfall.toFixed(1)}"</div>
          </div>
          <div className="p-3 border border-[#1A1A1A]/10">
            <div className="flex justify-between label !text-[9px] text-[#6B6B6B]">
              Roof_area <ChevronRight size={12} aria-hidden />
            </div>
            <div className="num text-[20px] font-semibold mt-1">
              {Math.round(b.roofArea / 1000)}K <span className="text-[11px] font-normal text-[#6B6B6B]">sq ft</span>
            </div>
          </div>
        </div>
        <div className="p-3 border border-[#1A1A1A]/10 space-y-1.5">
          <div className="label !text-[9px] text-[#6B6B6B]">Utility_rates</div>
          <div className="flex justify-between text-[12px]">
            <span>Water</span>
            <span className="num font-medium">${b.waterRate.toFixed(2)}/1,000 gal</span>
          </div>
          <div className="flex justify-between text-[12px]">
            <span>Tax credit potential</span>
            <span className="num font-medium text-[#4A5D00]">${formatInt(b.taxCredit)}</span>
          </div>
        </div>
        <div className="p-3 border border-[#1A1A1A] bg-[#F4F4F4] space-y-1.5">
          <div className="label !text-[9px]">Data_widget</div>
          {[
            ["Industry", b.industry],
            ["Cooling tower", String(b.coolingTower)],
            ["ESG / LEED", b.esg ?? "null"],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 text-[12px]">
              <span className="text-[#6B6B6B] shrink-0">{k}</span>
              <span className="num font-medium text-right min-w-0 max-w-[68%]">
                {v}
              </span>
            </div>
          ))}
        </div>
        <div className="p-3 border border-[#1A1A1A] bg-[#E8F5E9]">
          <div className="flex items-center justify-between label !text-[9px] text-[#2E7D32]">
            <span>AI_investment_analysis</span>
            <span className="bg-[#2E7D32] text-white px-1.5 py-0.5 !tracking-[0.08em]">
              {b.viability >= 90 ? "HIGH" : "MEDIUM"}
            </span>
          </div>
          <p className="mt-2 text-[12px] leading-[1.6] text-[#1B5E20]">
            {formatInt(b.roofArea)} sq ft of roof at {b.rainfall.toFixed(1)}" a year captures an estimated{" "}
            {formatInt(gallons)} gallons.{" "}
            {b.coolingTower
              ? "A detected cooling tower gives that water a steady use on site."
              : "With no cooling tower detected, reuse depends on irrigation and process demand."}
          </p>
          <div className="mt-2 flex items-center gap-1.5 num text-[10px] text-[#2E7D32]">
            <Sparkles size={11} aria-hidden /> Generated analysis · sample
          </div>
        </div>
      </div>
    </div>
  );
}

export function PortalPreview({ onEnter }: { onEnter: () => void }) {
  const [city, setCity] = useState<(typeof CITIES)[number]>("All");
  const [bigRoofs, setBigRoofs] = useState(false);
  const [tower, setTower] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(SAMPLES[0].id);

  const list = SAMPLES.filter((b) => city === "All" || b.city === city)
    .filter((b) => !bigRoofs || b.roofArea >= 100_000)
    .filter((b) => !tower || b.coolingTower)
    .sort((a, b) => b.viability - a.viability || b.confidence - a.confidence);

  const selected = list.find((b) => b.id === selectedId) ?? list[0] ?? null;

  return (
    <section id="portal" className="scroll-mt-16 border-b border-[#1A1A1A]/10">
      <div className="wrap py-24 lg:py-32">
        <div className="grid gap-6 lg:grid-cols-12 items-end">
          <h2 className="h2 lg:col-span-6">Then it hands you the shortlist.</h2>
          <p className="lede lg:col-span-5 lg:col-start-8">
            Filter by region, roof size and cooling-tower detection. Open any building to see the inputs behind its
            score and a generated investment brief. Try it below.
          </p>
        </div>

        <div className="mt-14 flex items-center justify-between">
          <span className="label !text-[10px] text-[#6B6B6B]">Portal preview · synthetic sample data</span>
          <button type="button" onClick={onEnter} className="link num text-[12px] tracking-[0.08em]">
            OPEN THE REAL ONE →
          </button>
        </div>

        <div className="mt-3 border border-[#1A1A1A]/20 bg-white shadow-[0_24px_60px_-30px_rgba(26,26,26,0.35)] grid grid-cols-[minmax(0,1fr)] md:grid-cols-[260px_minmax(0,1fr)] lg:grid-cols-[270px_minmax(0,1fr)_340px] lg:h-[640px]">
          {/* Sidebar */}
          <div className="flex flex-col border-b md:border-b-0 md:border-r border-[#1A1A1A]/10 min-h-0">
            <div className="p-4 space-y-4 border-b border-[#1A1A1A]/10">
              <div>
                <label htmlFor="nd-region" className="block label !text-[10px] mb-1.5">
                  Region
                </label>
                <div className="relative">
                  <select
                    id="nd-region"
                    value={city}
                    onChange={(e) => setCity(e.target.value as (typeof CITIES)[number])}
                    className="w-full appearance-none bg-white border border-[#1A1A1A] py-1.5 pl-2.5 pr-8 rounded-none num text-[11px] tracking-[0.08em] cursor-pointer"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c === "All" ? "ALL CITIES" : c.toUpperCase()}
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 border-l border-[#1A1A1A]">
                    <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="square" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <span className="block label !text-[10px]">Filters</span>
                <Check checked={bigRoofs} onChange={setBigRoofs}>
                  Roof Area &gt; 100,000 sq ft
                </Check>
                <Check checked={tower} onChange={setTower}>
                  Cooling Tower Detected
                </Check>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto nd-scroll p-3 space-y-2 max-h-[340px] lg:max-h-none">
              {list.length === 0 ? (
                <div className="text-center py-10 px-4">
                  <div className="label !text-[10px] text-[#6B6B6B]">No_results_found</div>
                  <p className="mt-1 text-[12px] text-[#6B6B6B]">No buildings match the selected filters</p>
                </div>
              ) : (
                list.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedId(b.id)}
                    aria-pressed={selected?.id === b.id}
                    className={`w-full text-left p-3 border transition-colors ${
                      selected?.id === b.id
                        ? "border-[#1A1A1A] bg-[#F4F4F4]"
                        : "border-[#1A1A1A]/10 bg-white hover:border-[#1A1A1A]/30"
                    }`}
                  >
                    <div className="text-[13px] font-medium">{b.name}</div>
                    <div className="num text-[10px] tracking-[0.05em] text-[#2E7D32] font-medium mt-0.5">
                      {b.industry.toUpperCase()}
                    </div>
                    <div className="mt-2 pt-2 flex items-center justify-between border-t border-[#1A1A1A]/10">
                      <span className="num text-[9px] tracking-[0.05em] text-[#6B6B6B]">VIABILITY_SCORE</span>
                      <span className="num text-[14px] font-semibold">{b.viability}/100</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Map */}
          <div className="relative hidden md:block md:min-h-[440px] lg:min-h-0 overflow-hidden">
            <MiniMap buildings={list} selectedId={selected?.id ?? null} onSelect={setSelectedId} />
            <div className="absolute bottom-3 right-3 bg-white border border-[#1A1A1A]/20 px-2.5 py-1.5 num text-[10px] tracking-[0.1em] font-medium">
              {city.toUpperCase()}
            </div>
          </div>

          {/* Detail panel */}
          <div className="md:col-span-2 lg:col-span-1 border-t lg:border-t-0 lg:border-l border-[#1A1A1A]/10 min-h-0 lg:h-full">
            {selected ? (
              <DetailPanel b={selected} />
            ) : (
              <div className="h-full grid place-items-center p-8 text-center text-[12px] text-[#6B6B6B]">
                Adjust the filters to bring buildings back into view.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
