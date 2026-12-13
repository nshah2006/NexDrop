// Deterministic, synthetic industrial-district plan used as illustration.
// Nothing here is real parcel data.

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Parcel extends Rect {
  id: number;
  sqft: number;
  viability: number;
  confidence: number;
  industry: string;
  coolingTower: boolean;
  label: string;
}

export interface SurveyPlan {
  width: number;
  height: number;
  streets: Rect[];
  lots: Rect[];
  highway: { points: string; center: [number, number, number, number] };
  parcels: Parcel[];
}

/** Square feet represented by one plan unit². */
const SQFT_PER_UNIT = 16;
const STREET = 16;
const SETBACK = 8;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const INDUSTRIES: { name: string; tower: number }[] = [
  { name: "Distribution Center", tower: 0.15 },
  { name: "Cold Storage", tower: 0.8 },
  { name: "Manufacturing Plant", tower: 0.7 },
  { name: "Data Center", tower: 0.95 },
  { name: "Fulfillment Center", tower: 0.2 },
  { name: "Food Processing", tower: 0.75 },
];

export function generatePlan(seed = 11, width = 1000, height = 760): SurveyPlan {
  const rand = mulberry32(seed);
  const between = (min: number, max: number) => min + rand() * (max - min);

  const xs = [-between(40, 110)];
  while (xs[xs.length - 1] < width) xs.push(xs[xs.length - 1] + between(200, 290));
  const ys = [-between(30, 90)];
  while (ys[ys.length - 1] < height) ys.push(ys[ys.length - 1] + between(170, 240));

  const streets: Rect[] = [
    ...xs.map((x) => ({ x: x - STREET / 2, y: -20, w: STREET, h: height + 40 })),
    ...ys.map((y) => ({ x: -20, y: y - STREET / 2, w: width + 40, h: STREET })),
  ];

  // A freeway slicing the grid on a shallow diagonal.
  const hx1 = -60;
  const hy1 = height * 0.83;
  const hx2 = width + 60;
  const hy2 = height * 0.6;
  const band = 30;
  const len = Math.hypot(hx2 - hx1, hy2 - hy1);
  const nx = (-(hy2 - hy1) / len) * (band / 2);
  const ny = ((hx2 - hx1) / len) * (band / 2);
  const highwayPoints = [
    [hx1 + nx, hy1 + ny],
    [hx2 + nx, hy2 + ny],
    [hx2 - nx, hy2 - ny],
    [hx1 - nx, hy1 - ny],
  ]
    .map((p) => p.join(","))
    .join(" ");

  const signedDistance = (px: number, py: number) =>
    ((hy2 - hy1) * px - (hx2 - hx1) * py + hx2 * hy1 - hy2 * hx1) / len;

  const crossesHighway = (r: Rect) => {
    const corners = [
      signedDistance(r.x, r.y),
      signedDistance(r.x + r.w, r.y),
      signedDistance(r.x, r.y + r.h),
      signedDistance(r.x + r.w, r.y + r.h),
    ];
    const allPositive = corners.every((d) => d > band / 2 + 10);
    const allNegative = corners.every((d) => d < -(band / 2 + 10));
    return !(allPositive || allNegative);
  };

  const parcels: Parcel[] = [];
  const lots: Rect[] = [];

  const addBuilding = (r: Rect) => {
    if (r.w < 18 || r.h < 18 || crossesHighway(r)) return;
    const sqft = Math.round(r.w * r.h * SQFT_PER_UNIT);
    const sizeFactor = Math.min(1, sqft / 280_000);
    const viability = Math.max(18, Math.min(99, Math.round(38 + 58 * sizeFactor + between(-10, 8))));
    const industry = INDUSTRIES[Math.floor(rand() * INDUSTRIES.length)];
    parcels.push({
      ...r,
      id: parcels.length + 1,
      sqft,
      viability,
      confidence: Math.round(between(72, 97)),
      industry: industry.name,
      coolingTower: rand() < industry.tower,
      label: `Parcel ${String(parcels.length + 1).padStart(2, "0")}`,
    });
  };

  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < ys.length - 1; j++) {
      const bx = xs[i] + STREET / 2 + SETBACK;
      const by = ys[j] + STREET / 2 + SETBACK;
      const bw = xs[i + 1] - xs[i] - STREET - SETBACK * 2;
      const bh = ys[j + 1] - ys[j] - STREET - SETBACK * 2;
      const roll = rand();

      if (roll < 0.5) {
        // One big-box roof with a parking field beside it.
        const w = bw * between(0.72, 0.92);
        const h = bh * between(0.55, 0.74);
        const top = rand() < 0.5;
        const x = bx + (bw - w) * rand();
        const y = top ? by : by + bh - h;
        addBuilding({ x, y, w, h });
        const lot = { x: bx, y: top ? y + h + 10 : by, w: bw, h: bh - h - 10 };
        if (lot.h > 24 && !crossesHighway(lot)) lots.push(lot);
      } else if (roll < 0.78) {
        // Two mid-size roofs split across the block.
        const vertical = bw > bh;
        const split = between(0.42, 0.58);
        const gap = 14;
        if (vertical) {
          const w1 = (bw - gap) * split;
          addBuilding({ x: bx, y: by + bh * between(0, 0.12), w: w1, h: bh * between(0.7, 0.88) });
          addBuilding({ x: bx + w1 + gap, y: by, w: bw - w1 - gap, h: bh * between(0.6, 0.9) });
        } else {
          const h1 = (bh - gap) * split;
          addBuilding({ x: bx, y: by, w: bw * between(0.7, 0.95), h: h1 });
          addBuilding({ x: bx + bw * between(0, 0.2), y: by + h1 + gap, w: bw * between(0.6, 0.8), h: bh - h1 - gap });
        }
      } else {
        // A cluster of small roofs.
        const cols = 2 + Math.floor(rand() * 2);
        const rows = 2;
        const cw = bw / cols;
        const rh = bh / rows;
        for (let c = 0; c < cols; c++) {
          for (let r = 0; r < rows; r++) {
            if (rand() < 0.2) continue;
            const w = cw * between(0.5, 0.8);
            const h = rh * between(0.45, 0.75);
            addBuilding({ x: bx + c * cw + (cw - w) * rand(), y: by + r * rh + (rh - h) * rand(), w, h });
          }
        }
      }
    }
  }

  return {
    width,
    height,
    streets,
    lots,
    highway: { points: highwayPoints, center: [hx1, hy1, hx2, hy2] },
    parcels,
  };
}

/** The roofs worth pitching: high viability, sorted like the portal does. */
export const shortlist = (plan: SurveyPlan, limit: number): Parcel[] =>
  plan.parcels
    .filter((p) => {
      // Keep to the band that stays visible under `slice` cropping and clear of overlays.
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2;
      return (
        p.viability >= 90 &&
        cx > plan.width * 0.22 &&
        cx < plan.width * 0.8 &&
        cy > plan.height * 0.16 &&
        cy < plan.height * 0.72
      );
    })
    .sort((a, b) => b.viability - a.viability || b.confidence - a.confidence)
    .slice(0, limit);
