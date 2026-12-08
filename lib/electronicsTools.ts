import { digits } from "./resistor.ts";

// Standard E24 5% resistor mantissas (10..91)
export const E24_MANTISSAS = [
  10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56,
  62, 68, 75, 82, 91,
] as const;

const MULTIPLIER_BY_EXP: Record<number, string> = {
  [-2]: "silver",
  [-1]: "gold",
  0: "black",
  1: "brown",
  2: "red",
  3: "orange",
  4: "yellow",
  5: "green",
  6: "blue",
  7: "purple",
};

export interface StandardResistorMatch {
  ohms: number;
  bands: [string, string, string, string];
}

/**
 * Find nearest (or next-higher "ceil") standard E24 5% resistor value and its 4-band colors.
 */
export function findStandardE24Resistor(
  targetOhms: number,
  mode: "nearest" | "ceil" = "nearest"
): StandardResistorMatch | null {
  if (!Number.isFinite(targetOhms) || targetOhms <= 0) return null;

  // Build candidate list across exponents -2..7 (0.1Ω .. 910MΩ)
  let bestOhms = 0;
  let bestMantissa = 10;
  let bestExp = 0;
  let bestDiff = Infinity;

  for (let exp = -2; exp <= 7; exp++) {
    const mult = Math.pow(10, exp);
    for (const mantissa of E24_MANTISSAS) {
      const val = Number((mantissa * mult).toPrecision(6));
      if (mode === "ceil") {
        if (val >= targetOhms - 1e-9) {
          const diff = val - targetOhms;
          if (diff < bestDiff) {
            bestDiff = diff;
            bestOhms = val;
            bestMantissa = mantissa;
            bestExp = exp;
          }
        }
      } else {
        const diff = Math.abs(val - targetOhms);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestOhms = val;
          bestMantissa = mantissa;
          bestExp = exp;
        }
      }
    }
  }

  if (bestOhms <= 0) return null;

  const d1 = Math.floor(bestMantissa / 10);
  const d2 = bestMantissa % 10;
  const multColor = MULTIPLIER_BY_EXP[bestExp] || "black";

  return {
    ohms: bestOhms,
    bands: [digits[d1], digits[d2], multColor, "gold"],
  };
}

export function recommendResistorWattage(powerWatts: number): string {
  // Recommend at least 2x safety factor
  const safe = powerWatts * 2;
  if (safe <= 0.25) return "1/4 W (0.25W)";
  if (safe <= 0.5) return "1/2 W (0.5W)";
  if (safe <= 1) return "1 W";
  if (safe <= 2) return "2 W";
  if (safe <= 5) return "5 W";
  return `${Math.ceil(safe)} W+ (Power Resistor)`;
}

export function formatCurrent(amps: number): string {
  if (!Number.isFinite(amps)) return "—";
  if (Math.abs(amps) < 0.001) return `${+(amps * 1_000_000).toFixed(2)} µA`;
  if (Math.abs(amps) < 1) return `${+(amps * 1_000).toFixed(2)} mA`;
  return `${+amps.toFixed(3)} A`;
}

export function formatPower(watts: number): string {
  if (!Number.isFinite(watts)) return "—";
  if (Math.abs(watts) < 0.001) return `${+(watts * 1_000_000).toFixed(2)} µW`;
  if (Math.abs(watts) < 1) return `${+(watts * 1_000).toFixed(2)} mW`;
  return `${+watts.toFixed(3)} W`;
}

export function formatVoltage(volts: number): string {
  if (!Number.isFinite(volts)) return "—";
  if (Math.abs(volts) > 0 && Math.abs(volts) < 1) {
    return `${+(volts * 1_000).toFixed(2)} mV`;
  }
  return `${+volts.toFixed(3)} V`;
}

export interface OhmsLawResult {
  v: number;
  i: number;
  r: number;
  p: number;
  recommendedWatt: string;
  formulas: string[];
}

export function solveOhmsLaw(input: {
  v?: number | null;
  i?: number | null;
  r?: number | null;
  p?: number | null;
}): OhmsLawResult | null {
  const hasV = input.v != null && Number.isFinite(input.v) && input.v > 0;
  const hasI = input.i != null && Number.isFinite(input.i) && input.i > 0;
  const hasR = input.r != null && Number.isFinite(input.r) && input.r > 0;
  const hasP = input.p != null && Number.isFinite(input.p) && input.p > 0;

  let v = 0;
  let i = 0;
  let r = 0;
  let p = 0;
  const formulas: string[] = [];

  if (hasV && hasI) {
    v = input.v!;
    i = input.i!;
    r = v / i;
    p = v * i;
    formulas.push("R = V / I", "P = V × I");
  } else if (hasV && hasR) {
    v = input.v!;
    r = input.r!;
    i = v / r;
    p = (v * v) / r;
    formulas.push("I = V / R", "P = V² / R");
  } else if (hasV && hasP) {
    v = input.v!;
    p = input.p!;
    i = p / v;
    r = (v * v) / p;
    formulas.push("I = P / V", "R = V² / P");
  } else if (hasI && hasR) {
    i = input.i!;
    r = input.r!;
    v = i * r;
    p = i * i * r;
    formulas.push("V = I × R", "P = I² × R");
  } else if (hasI && hasP) {
    i = input.i!;
    p = input.p!;
    v = p / i;
    r = p / (i * i);
    formulas.push("V = P / I", "R = P / I²");
  } else if (hasR && hasP) {
    r = input.r!;
    p = input.p!;
    v = Math.sqrt(p * r);
    i = Math.sqrt(p / r);
    formulas.push("V = √(P × R)", "I = √(P / R)");
  } else {
    return null;
  }

  return {
    v,
    i,
    r,
    p,
    recommendedWatt: recommendResistorWattage(p),
    formulas,
  };
}

export interface SeriesParallelResult {
  seriesOhms: number;
  parallelOhms: number;
  seriesE24: StandardResistorMatch | null;
  parallelE24: StandardResistorMatch | null;
}

export function calcSeriesParallel(
  resistorsOhms: number[]
): SeriesParallelResult | null {
  const valid = resistorsOhms.filter((r) => Number.isFinite(r) && r > 0);
  if (valid.length === 0) return null;

  const seriesOhms = valid.reduce((sum, r) => sum + r, 0);
  const reciprocalSum = valid.reduce((sum, r) => sum + 1 / r, 0);
  const parallelOhms = 1 / reciprocalSum;

  return {
    seriesOhms,
    parallelOhms,
    seriesE24: findStandardE24Resistor(seriesOhms, "nearest"),
    parallelE24: findStandardE24Resistor(parallelOhms, "nearest"),
  };
}

export interface LedResistorResult {
  valid: boolean;
  error?: string;
  exactOhms: number;
  standardE24: StandardResistorMatch | null;
  actualCurrentMa: number;
  resistorPowerW: number;
  totalLedPowerW: number;
  recommendedWatt: string;
}

export function calcLedResistor(params: {
  supplyV: number;
  ledVf: number;
  ledCurrentMa: number;
  ledCount: number;
}): LedResistorResult {
  const { supplyV, ledVf, ledCurrentMa, ledCount } = params;
  const totalVf = ledVf * ledCount;

  if (
    !Number.isFinite(supplyV) ||
    !Number.isFinite(ledVf) ||
    !Number.isFinite(ledCurrentMa) ||
    !Number.isFinite(ledCount) ||
    supplyV <= 0 ||
    ledVf <= 0 ||
    ledCurrentMa <= 0 ||
    ledCount < 1
  ) {
    return {
      valid: false,
      error: "กรุณากรอกค่าที่มากกว่า 0",
      exactOhms: 0,
      standardE24: null,
      actualCurrentMa: 0,
      resistorPowerW: 0,
      totalLedPowerW: 0,
      recommendedWatt: "1/4 W (0.25W)",
    };
  }

  const vDrop = supplyV - totalVf;
  if (vDrop <= 0) {
    return {
      valid: false,
      error: `แรงดันแหล่งจ่าย (${supplyV}V) ไม่เพียงพอสำหรับ LED ${ledCount} ดวง (ต้องการมากกว่า ${+totalVf.toFixed(2)}V)`,
      exactOhms: 0,
      standardE24: null,
      actualCurrentMa: 0,
      resistorPowerW: 0,
      totalLedPowerW: 0,
      recommendedWatt: "1/4 W (0.25W)",
    };
  }

  const currentA = ledCurrentMa / 1000;
  const exactOhms = vDrop / currentA;
  const standardE24 = findStandardE24Resistor(exactOhms, "ceil");
  const actualR = standardE24 ? standardE24.ohms : exactOhms;
  const actualCurrentA = vDrop / actualR;
  const resistorPowerW = vDrop * actualCurrentA;
  const totalLedPowerW = totalVf * actualCurrentA;

  return {
    valid: true,
    exactOhms,
    standardE24,
    actualCurrentMa: actualCurrentA * 1000,
    resistorPowerW,
    totalLedPowerW,
    recommendedWatt: recommendResistorWattage(resistorPowerW),
  };
}

export interface VoltageDividerResult {
  vout: number;
  ratioPercent: number;
  currentA: number;
  powerR1W: number;
  powerR2W: number;
  totalPowerW: number;
}

export function calcVoltageDivider(params: {
  vin: number;
  r1: number;
  r2: number;
}): VoltageDividerResult | null {
  const { vin, r1, r2 } = params;
  if (
    !Number.isFinite(vin) ||
    !Number.isFinite(r1) ||
    !Number.isFinite(r2) ||
    vin <= 0 ||
    r1 <= 0 ||
    r2 <= 0
  ) {
    return null;
  }

  const totalR = r1 + r2;
  const currentA = vin / totalR;
  const vout = vin * (r2 / totalR);
  const vr1 = vin - vout;

  return {
    vout,
    ratioPercent: (r2 / totalR) * 100,
    currentA,
    powerR1W: vr1 * currentA,
    powerR2W: vout * currentA,
    totalPowerW: vin * currentA,
  };
}
