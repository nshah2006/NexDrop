import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { generatePlan, shortlist, type Parcel, type SurveyPlan } from "./survey";
import { annualCaptureGallons, formatInt } from "./model";
import { useAnimatedNumber } from "./hooks";

/** Illustrative annual rainfall applied to every demo roof. */
const DEMO_RAINFALL_IN = 36;
const SCAN_INTERVAL_MS = 4200;
const USER_PAUSE_MS = 9000;

interface Drop {
  x: number;
  y: number;
  len: number;
  speed: number;
  targetY: number;
}
interface Splash {
  x: number;
  y: number;
  t: number;
  hit: boolean;
}

const WIND = 0.22;

function useRain(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  plan: SurveyPlan,
  selectedRef: React.MutableRefObject<Parcel | null>,
  active: boolean
) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let scale = 1;
    let ox = 0;
    let oy = 0;
    let drops: Drop[] = [];
    const splashes: Splash[] = [];
    let visible = true;
    let frame = 0;
    let last = performance.now();

    const spawn = (d: Partial<Drop>, initial: boolean): Drop => {
      const len = 9 + Math.random() * 14;
      return {
        len,
        speed: 0.75 + Math.random() * 0.45, // px per ms
        x: Math.random() * (width + height * WIND) - height * WIND,
        y: initial ? Math.random() * height : -len - Math.random() * height * 0.3,
        targetY: height * (0.04 + Math.random() * 0.96),
        ...d,
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scale = Math.max(width / plan.width, height / plan.height);
      ox = (width - plan.width * scale) / 2;
      oy = (height - plan.height * scale) / 2;
      const count = Math.max(60, Math.min(200, Math.round((width * height) / 7000)));
      drops = Array.from({ length: count }, () => spawn({}, true));
    };

    const insideSelected = (x: number, y: number) => {
      const p = selectedRef.current;
      if (!p) return false;
      const px = (x - ox) / scale;
      const py = (y - oy) / scale;
      return px >= p.x && px <= p.x + p.w && py >= p.y && py <= p.y + p.h;
    };

    const draw = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;
      ctx.clearRect(0, 0, width, height);

      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(26,26,26,0.2)";
      ctx.beginPath();
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        d.y += d.speed * dt;
        d.x += d.speed * dt * WIND;
        if (d.y >= d.targetY) {
          splashes.push({ x: d.x, y: d.targetY, t: 0, hit: insideSelected(d.x, d.targetY) });
          drops[i] = spawn({}, false);
          continue;
        }
        ctx.moveTo(d.x - d.len * WIND, d.y - d.len);
        ctx.lineTo(d.x, d.y);
      }
      ctx.stroke();

      for (let i = splashes.length - 1; i >= 0; i--) {
        const s = splashes[i];
        s.t += dt;
        const life = s.hit ? 650 : 480;
        const p = s.t / life;
        if (p >= 1) {
          splashes.splice(i, 1);
          continue;
        }
        const eased = 1 - Math.pow(1 - p, 3);
        const r = 1 + (s.hit ? 9 : 6) * eased;
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, r, r * 0.8, 0, 0, Math.PI * 2);
        ctx.strokeStyle = s.hit ? `rgba(46,125,50,${0.85 * (1 - p)})` : `rgba(26,26,26,${0.3 * (1 - p)})`;
        ctx.lineWidth = s.hit ? 1.25 : 1;
        ctx.stroke();
      }

      if (visible) frame = requestAnimationFrame(draw);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      const wasVisible = visible;
      visible = entry.isIntersecting;
      if (visible && !wasVisible) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    });
    io.observe(canvas);
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
    };
  }, [canvasRef, plan, selectedRef, active]);
}

function Readout({ parcel }: { parcel: Parcel | null }) {
  const [swapping, setSwapping] = useState(false);
  const lastId = useRef<number | null>(null);

  useEffect(() => {
    if (!parcel || lastId.current === parcel.id) return;
    const first = lastId.current === null;
    lastId.current = parcel.id;
    if (first) return;
    setSwapping(true);
    const t = setTimeout(() => setSwapping(false), 140);
    return () => clearTimeout(t);
  }, [parcel]);

  const capture = useAnimatedNumber(parcel ? annualCaptureGallons(parcel.sqft, DEMO_RAINFALL_IN) : 0);
  const roof = useAnimatedNumber(parcel?.sqft ?? 0);
  const score = useAnimatedNumber(parcel?.viability ?? 0);

  return (
    <div
      className="bg-white border border-[#1A1A1A]/15 shadow-[0_8px_24px_-12px_rgba(26,26,26,0.25)]"
      aria-live="polite"
    >
      <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#1A1A1A]/10">
        <span className="label text-[#6B6B6B]">Scanning roofs</span>
        <span className="flex items-center gap-2 label text-[#2E7D32]">
          <span className="inline-block size-2 rounded-full bg-[#4CAF50]" aria-hidden />
          Match
        </span>
      </div>
      <div className="nd-readout-body px-5 py-4" data-swapping={swapping}>
        <div className="text-[15px] font-medium leading-snug">
          {parcel ? `${parcel.label} · ${parcel.industry}` : "Locating candidates…"}
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
          <div>
            <dt className="label !text-[10px] text-[#6B6B6B]">Roof_area</dt>
            <dd className="num text-[17px] font-semibold mt-0.5">
              {parcel ? formatInt(roof) : "—"}
              <span className="text-[11px] font-normal text-[#6B6B6B]"> sq ft</span>
            </dd>
          </div>
          <div>
            <dt className="label !text-[10px] text-[#6B6B6B]">Viability_score</dt>
            <dd className="num text-[17px] font-semibold mt-0.5">
              {parcel ? Math.round(score) : "—"}
              <span className="text-[11px] font-normal text-[#6B6B6B]">/100</span>
            </dd>
          </div>
          <div className="col-span-2 pt-3 border-t border-[#1A1A1A]/10">
            <dt className="label !text-[10px] text-[#6B6B6B]">Capture_est · {DEMO_RAINFALL_IN}" rain/yr</dt>
            <dd className="num text-[26px] font-semibold mt-0.5 text-[#1B5E20] leading-tight">
              {parcel ? formatInt(capture) : "—"}
              <span className="text-[12px] font-normal text-[#2E7D32]"> gal / yr</span>
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

export function SurveySheet() {
  const plan = useMemo(() => generatePlan(67), []);
  const candidates = useMemo(() => shortlist(plan, 6), [plan]);
  const candidateIds = useMemo(() => new Set(candidates.map((c) => c.id)), [candidates]);
  const reduce = useReducedMotion();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [rainOn, setRainOn] = useState(false);
  const pausedUntil = useRef(0);
  const selectedRef = useRef<Parcel | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const selected = useMemo(() => plan.parcels.find((p) => p.id === selectedId) ?? null, [plan, selectedId]);
  selectedRef.current = selected;

  // The authored moment: plan draws in left to right, rain arrives, the scanner locks onto a roof.
  useEffect(() => {
    if (reduce) {
      setSelectedId(candidates[0]?.id ?? null);
      return;
    }
    const rain = setTimeout(() => setRainOn(true), 1100);
    const lock = setTimeout(() => setSelectedId((id) => id ?? candidates[0]?.id ?? null), 1900);
    return () => {
      clearTimeout(rain);
      clearTimeout(lock);
    };
  }, [reduce, candidates]);

  const started = selectedId !== null;
  useEffect(() => {
    if (reduce || !started || candidates.length < 2) return;
    const timer = setInterval(() => {
      if (Date.now() < pausedUntil.current || document.hidden) return;
      setSelectedId((id) => {
        const i = candidates.findIndex((c) => c.id === id);
        return candidates[(i + 1) % candidates.length].id;
      });
    }, SCAN_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [reduce, started, candidates]);

  useRain(canvasRef, plan, selectedRef, rainOn && !reduce);

  const pick = useCallback((id: number) => {
    pausedUntil.current = Date.now() + USER_PAUSE_MS;
    setSelectedId(id);
  }, []);

  const cx = selected ? selected.x + selected.w / 2 : 0;
  const cy = selected ? selected.y + selected.h / 2 : 0;
  const [hx1, hy1, hx2, hy2] = plan.highway.center;

  return (
    <div className="relative h-full flex flex-col">
      <div className="nd-sheet relative h-[85vw] max-h-[560px] lg:h-auto lg:max-h-none lg:flex-1 overflow-hidden">
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox={`0 0 ${plan.width} ${plan.height}`}
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label="Illustrative plan of an industrial district. Rain falls across the roofs while NexDrop highlights the highest-scoring buildings."
        >
          <defs>
            <pattern id="nd-grid" width="50" height="50" patternUnits="userSpaceOnUse">
              <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#1A1A1A" strokeOpacity="0.06" strokeWidth="1" />
            </pattern>
            <pattern id="nd-stalls" width="9" height="40" patternUnits="userSpaceOnUse">
              <path d="M 0 0 L 0 15 M 0 25 L 0 40" stroke="#1A1A1A" strokeOpacity="0.14" strokeWidth="1" />
            </pattern>
          </defs>

          <rect width={plan.width} height={plan.height} fill="url(#nd-grid)" />
          {plan.streets.map((s, i) => (
            <rect key={`s${i}`} x={s.x} y={s.y} width={s.w} height={s.h} fill="var(--street)" />
          ))}
          <polygon points={plan.highway.points} fill="#E2E2E2" />
          <line
            x1={hx1}
            y1={hy1}
            x2={hx2}
            y2={hy2}
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeDasharray="14 12"
          />
          {plan.lots.map((l, i) => (
            <rect key={`l${i}`} x={l.x} y={l.y} width={l.w} height={l.h} fill="url(#nd-stalls)" />
          ))}

          {plan.parcels.map((p) => {
            const isCandidate = candidateIds.has(p.id);
            return (
              <rect
                key={p.id}
                className="roof draw"
                x={p.x}
                y={p.y}
                width={p.w}
                height={p.h}
                pathLength={1}
                data-candidate={isCandidate}
                data-selected={p.id === selectedId}
                style={{ "--d": `${Math.round(120 + Math.max(0, p.x) * 0.85)}ms` } as React.CSSProperties}
                onClick={isCandidate ? () => pick(p.id) : undefined}
              />
            );
          })}

          <g
            className="crosshair"
            style={{ transform: `translate(${cx}px, ${cy}px)`, opacity: selected ? 1 : 0 }}
            pointerEvents="none"
          >
            <line x1={-2000} y1={0} x2={2000} y2={0} stroke="#2E7D32" strokeOpacity="0.45" strokeDasharray="4 5" />
            <line x1={0} y1={-2000} x2={0} y2={2000} stroke="#2E7D32" strokeOpacity="0.45" strokeDasharray="4 5" />
          </g>

          {plan.parcels.map((p) => {
            const isSelected = p.id === selectedId;
            const color = p.viability >= 90 ? "#4CAF50" : "#F44336";
            return (
              <circle
                key={`m${p.id}`}
                className="marker"
                cx={p.x + p.w / 2}
                cy={p.y + p.h / 2}
                r={isSelected ? 7 : 5}
                fill={isSelected ? "#FFFFFF" : color}
                stroke={isSelected ? color : "#FFFFFF"}
                strokeWidth={2}
                style={{ "--d": `${Math.round(900 + Math.max(0, p.x) * 0.5)}ms` } as React.CSSProperties}
                pointerEvents="none"
              />
            );
          })}
        </svg>

        <canvas ref={canvasRef} className="rain absolute inset-0 h-full w-full pointer-events-none" data-on={rainOn} />

        {/* Candidate hit targets for keyboard users */}
        <div className="sr-only">
          {candidates.map((c) => (
            <button key={c.id} type="button" onClick={() => pick(c.id)}>
              Inspect {c.label}, {c.industry}
            </button>
          ))}
        </div>

        <div className="absolute top-4 left-4 bg-white/90 border border-[#1A1A1A]/15 px-3 py-2">
          <span className="label !text-[10px] text-[#6B6B6B]">Illustrative survey · synthetic parcels</span>
        </div>

        <div className="absolute top-4 right-4 hidden sm:flex items-end gap-4 bg-white/90 border border-[#1A1A1A]/15 px-3 py-2">
          <div className="flex flex-col items-start gap-1">
            <div className="flex h-1.5 w-20 border border-[#1A1A1A]" aria-hidden>
              <span className="w-1/2 bg-[#1A1A1A]" />
            </div>
            <span className="label !text-[9px] text-[#6B6B6B]">0 — 500 ft</span>
          </div>
          <svg width="14" height="22" viewBox="0 0 14 22" aria-label="North">
            <path d="M7 1 L13 16 L7 12 L1 16 Z" fill="#1A1A1A" />
            <text x="7" y="22" textAnchor="middle" fontSize="7" fontFamily="IBM Plex Mono" fill="#1A1A1A">
              N
            </text>
          </svg>
        </div>

        <div className="absolute bottom-4 right-4 hidden sm:flex items-center gap-4 bg-white/90 border border-[#1A1A1A]/15 px-3 py-2">
          <span className="flex items-center gap-2 label !text-[10px]">
            <span className="size-2.5 rounded-full bg-[#4CAF50] ring-2 ring-white" aria-hidden /> Viability ≥ 90
          </span>
          <span className="flex items-center gap-2 label !text-[10px]">
            <span className="size-2.5 rounded-full bg-[#F44336] ring-2 ring-white" aria-hidden /> Below 90
          </span>
        </div>

        <div className="hidden lg:block absolute left-6 bottom-6 w-[320px]">
          <Readout parcel={selected} />
        </div>
      </div>
      <div className="lg:hidden border-t border-[#1A1A1A]/10">
        <Readout parcel={selected} />
      </div>
    </div>
  );
}
