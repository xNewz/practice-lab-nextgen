import { SeededRandom } from "./seededRandom";
import { 
  digits, 
  multipliers, 
  tolerances, 
  calculate4Band, 
  calculate5Band,
  generateResistorChoices,
} from "./resistor";
import { 
  multimeterRanges, 
  formatMultimeterValue, 
  generateMultimeterChoices,
  MultimeterQuestion 
} from "./multimeter";

// Deterministic pedagogical distractor generator for resistors
export function generateSeededResistorChoices(
  correctFormatted: string, 
  bands: 4 | 5, 
  rng: SeededRandom,
  colors?: string[]
): string[] {
  return generateResistorChoices(correctFormatted, bands, colors, () => rng.next());
}

// Deterministic question generator for multimeter
export function generateSeededMultimeterQuestion(rng: SeededRandom, mode: string = "ALL"): MultimeterQuestion {
  let allowedRanges = multimeterRanges;
  if (mode === "V") {
    allowedRanges = multimeterRanges.filter(r => r.type === "DCV" || r.type === "ACV");
  } else if (mode === "I") {
    allowedRanges = multimeterRanges.filter(r => r.type === "DCmA");
  } else if (mode === "R") {
    allowedRanges = multimeterRanges.filter(r => r.type === "OHM");
  }

  const range = rng.choose(allowedRanges);
  let value = 0;
  let pointerValue = 0;

  if (range.type === "OHM") {
    // Analog multimeter ohm scales usually go right to left (0 to infinity).
    const ohmTicks = [0, 1, 2, 3, 4, 5, 10, 15, 20, 30, 50, 100, 200, 500, 1000, 2000];
    pointerValue = rng.choose(ohmTicks);
    value = pointerValue * range.maxScale;
  } else {
    // DCV / ACV / DCmA
    if (range.maxScale === 2.5) {
      pointerValue = rng.nextInt(0, 50) * 0.05;
      pointerValue = Math.round(pointerValue * 100) / 100;
    } else if (range.maxScale === 10) {
      pointerValue = rng.nextInt(0, 50) * 0.2;
      pointerValue = Math.round(pointerValue * 10) / 10;
    } else if (range.maxScale === 25) {
      pointerValue = rng.nextInt(0, 50) * 0.5;
      pointerValue = Math.round(pointerValue * 10) / 10;
    } else if (range.maxScale === 50) {
      pointerValue = rng.nextInt(0, 50);
    } else if (range.maxScale === 250) {
      pointerValue = rng.nextInt(0, 50) * 5;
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

export function generateSeededMultimeterChoices(
  correctFormatted: string, 
  correctRangeType: "DCV" | "ACV" | "OHM" | "DCmA", 
  rng: SeededRandom,
  mode: string = "ALL",
  question?: MultimeterQuestion
): string[] {
  return generateMultimeterChoices(
    correctFormatted,
    correctRangeType,
    mode,
    question,
    () => rng.next()
  );
}

export function generateSeededQuestions(
  studentId: string,
  assignmentId: string,
  assignmentType: string,
  questionCount: number,
  questionMode: string,
  bandType: string,
  multimeterMode: string = "ALL"
) {
  const seed = `${studentId}-${assignmentId}`;
  const rng = new SeededRandom(seed);
  const list: any[] = [];

  if (assignmentType === "MULTIMETER") {
    for (let i = 0; i < questionCount; i++) {
      const q = generateSeededMultimeterQuestion(rng, multimeterMode);
      const choices = questionMode === "CHOICE" 
        ? generateSeededMultimeterChoices(q.formatted, q.range.type as "DCV" | "ACV" | "OHM" | "DCmA", rng, multimeterMode, q) 
        : undefined;
      list.push({
        formatted: q.formatted,
        multimeterData: q,
        choices,
      });
    }
    return list;
  }

  const bands = parseInt(bandType, 10) as 4 | 5;

  for (let i = 0; i < questionCount; i++) {
    if (bands === 4) {
      const first = rng.choose(digits.slice(1));
      const second = rng.choose(digits);
      const mult = rng.choose(multipliers);
      const tol = rng.choose(tolerances);
      const res = calculate4Band(first, second, mult, tol);
      const colors = [first, second, mult, tol];
      const choices = questionMode === "CHOICE" 
        ? generateSeededResistorChoices(res.formatted, 4, rng, colors) 
        : undefined;
      list.push({
        bands: 4,
        colors,
        resistance: res.resistance,
        formatted: res.formatted,
        tolerance: res.tolerance,
        choices,
      });
    } else {
      const first = rng.choose(digits.slice(1));
      const second = rng.choose(digits);
      const third = rng.choose(digits);
      const mult = rng.choose(multipliers);
      const tol = rng.choose(tolerances);
      const res = calculate5Band(first, second, third, mult, tol);
      const colors = [first, second, third, mult, tol];
      const choices = questionMode === "CHOICE" 
        ? generateSeededResistorChoices(res.formatted, 5, rng, colors) 
        : undefined;
      list.push({
        bands: 5,
        colors,
        resistance: res.resistance,
        formatted: res.formatted,
        tolerance: res.tolerance,
        choices,
      });
    }
  }
  return list;
}
