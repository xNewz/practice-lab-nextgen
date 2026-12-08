export type MultimeterRange = {
  type: "DCV" | "ACV" | "OHM" | "DCmA";
  name: string;
  maxScale: number; // multiplier for OHM, max voltage for DCV/ACV/DCmA
};

export const multimeterRanges: MultimeterRange[] = [
  { type: "DCV", name: "DCV 10", maxScale: 10 },
  { type: "DCV", name: "DCV 50", maxScale: 50 },
  { type: "DCV", name: "DCV 250", maxScale: 250 },
  { type: "ACV", name: "ACV 10", maxScale: 10 },
  { type: "ACV", name: "ACV 50", maxScale: 50 },
  { type: "ACV", name: "ACV 250", maxScale: 250 },
  { type: "DCmA", name: "DCmA 2.5", maxScale: 2.5 },
  { type: "DCmA", name: "DCmA 25", maxScale: 25 },
  { type: "DCmA", name: "DCmA 250", maxScale: 250 },
  { type: "OHM", name: "Ω x1", maxScale: 1 },
  { type: "OHM", name: "Ω x10", maxScale: 10 },
  { type: "OHM", name: "Ω x1k", maxScale: 1000 },
];

export interface MultimeterQuestion {
  range: MultimeterRange;
  pointerValue: number;
  value: number;
  formatted: string;
}

export function formatMultimeterValue(value: number, type: string): string {
  if (type === "OHM") {
    if (value >= 1000000) return `${value / 1000000}MΩ`;
    if (value >= 1000) return `${value / 1000}kΩ`;
    return `${value}Ω`;
  } else if (type === "DCmA") {
    return `${value}mA`;
  }
  return `${value}V`;
}

export function generateMultimeterQuestion(mode: string = "ALL"): MultimeterQuestion {
  let allowedRanges = multimeterRanges;
  if (mode === "V") {
    allowedRanges = multimeterRanges.filter(r => r.type === "DCV" || r.type === "ACV");
  } else if (mode === "I") {
    allowedRanges = multimeterRanges.filter(r => r.type === "DCmA");
  } else if (mode === "R") {
    allowedRanges = multimeterRanges.filter(r => r.type === "OHM");
  }
  
  const range = allowedRanges[Math.floor(Math.random() * allowedRanges.length)];
  let value = 0;
  let pointerValue = 0;

  if (range.type === "OHM") {
    // Analog multimeter ohm scales usually go right to left (0 to infinity).
    // Common markings: 0, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1k, 2k
    const ohmTicks = [0, 1, 2, 3, 4, 5, 10, 15, 20, 30, 50, 100, 200, 500, 1000, 2000];
    pointerValue = ohmTicks[Math.floor(Math.random() * ohmTicks.length)];
    value = pointerValue * range.maxScale;
  } else {
    // DCV / ACV / DCmA
    if (range.maxScale === 2.5) {
      // 0 to 2.5 step 0.05
      pointerValue = Math.floor(Math.random() * 51) * 0.05;
      pointerValue = Math.round(pointerValue * 100) / 100;
    } else if (range.maxScale === 10) {
      // 0 to 10 step 0.2
      pointerValue = Math.floor(Math.random() * 51) * 0.2;
      pointerValue = Math.round(pointerValue * 10) / 10;
    } else if (range.maxScale === 25) {
      // 0 to 25 step 0.5
      pointerValue = Math.floor(Math.random() * 51) * 0.5;
      pointerValue = Math.round(pointerValue * 10) / 10;
    } else if (range.maxScale === 50) {
      // 0 to 50 step 1
      pointerValue = Math.floor(Math.random() * 51);
    } else if (range.maxScale === 250) {
      // 0 to 250 step 5
      pointerValue = Math.floor(Math.random() * 51) * 5;
    }
    value = pointerValue;
  }

  return {
    range,
    pointerValue,
    value,
    formatted: formatMultimeterValue(value, range.type),
  };
}

export function parseMultimeterAnswer(
  input: string,
  type: "DCV" | "ACV" | "OHM" | "DCmA"
): number | null {
  const clean = input
    .trim()
    .toLowerCase()
    .replace(/[\s,]+/g, "")
    .replace(
      /(?:ohms?|โอห์ม|volts?|โวลต์|มิลลิแอมป์|แอมป์|ma|[Ωωva])+$/g,
      ""
    );

  if (!clean) return null;

  const match = clean.match(/^([0-9]*\.?[0-9]+)(k|m|g)?$/);
  if (!match) return null;

  const num = parseFloat(match[1]);
  if (isNaN(num)) return null;

  const unit = match[2];
  if (type === "OHM") {
    if (unit === "k") return num * 1_000;
    if (unit === "m") return num * 1_000_000;
    if (unit === "g") return num * 1_000_000_000;
  } else if (type === "DCmA") {
    // In DCmA ranges, values are already in mA; trailing "m" without "a" should not multiply by 1,000,000
    if (unit === "k") return num * 1_000;
    return num;
  } else {
    if (unit === "k") return num * 1_000;
    if (unit === "m") return num * 1_000_000;
  }
  return num;
}

export function isMultimeterAnswerCorrect(
  userAnswer: string,
  expectedValue: number,
  type: "DCV" | "ACV" | "OHM" | "DCmA"
): boolean {
  const parsed = parseMultimeterAnswer(userAnswer, type);
  if (parsed === null || !Number.isFinite(parsed)) return false;
  const diff = Math.abs(parsed - expectedValue);
  return diff <= 0.001;
}

export function generateMultimeterChoices(correctFormatted: string, correctRangeType: "DCV" | "ACV" | "OHM" | "DCmA", mode: string = "ALL"): string[] {
  const set = new Set<string>([correctFormatted]);
  let attempts = 0;
  while (set.size < 4 && attempts < 100) {
    attempts++;
    const q = generateMultimeterQuestion(mode);
    if (q.range.type === correctRangeType) {
      set.add(q.formatted);
    }
  }
  return Array.from(set).sort(() => Math.random() - 0.5);
}

/** Calibrated pixel-accurate dial geometry for public/multimeter_bg.jpg (600x335). */
export const MULTIMETER_DIAL_GEOMETRY = {
  pivotLeftPct: 50.92,
  pivotBottomPct: -32.54,
  needleHeightPct: 124,
  minAngleDeg: -40.35,
  maxAngleDeg: 38.46,
  cOhm: 20,
} as const;

export function computeMultimeterNeedleAngle(
  range: Pick<MultimeterRange, "type" | "maxScale">,
  pointerValue: number
): number {
  const { minAngleDeg, maxAngleDeg, cOhm } = MULTIMETER_DIAL_GEOMETRY;
  const rawPct =
    range.type === "OHM"
      ? 1 - pointerValue / (pointerValue + cOhm)
      : pointerValue / range.maxScale;
  const pct = Math.max(0, Math.min(1, rawPct));
  return Number((minAngleDeg + pct * (maxAngleDeg - minAngleDeg)).toFixed(2));
}
