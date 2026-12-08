import test from "node:test";
import assert from "node:assert/strict";
import {
  digits,
  multipliers,
  tolerances,
  calculate4Band,
  calculate5Band,
  formatValue,
  parseTextAnswer,
  isResistorAnswerCorrect,
  isReverseBandAnswerCorrect,
  generateResistorChoices,
} from "../lib/resistor.ts";
import {
  multimeterRanges,
  formatMultimeterValue,
  parseMultimeterAnswer,
  isMultimeterAnswerCorrect,
  generateMultimeterQuestion,
  generateMultimeterChoices,
} from "../lib/multimeter.ts";

test("Exhaustive 4-Band Resistor: all 1,620 combinations round-trip 100%", () => {
  let total = 0;
  // First band cannot be black (digits[0])
  for (let i = 1; i < digits.length; i++) {
    for (let j = 0; j < digits.length; j++) {
      for (let m = 0; m < multipliers.length; m++) {
        for (let t = 0; t < tolerances.length; t++) {
          const res = calculate4Band(
            digits[i],
            digits[j],
            multipliers[m],
            tolerances[t]
          );
          total++;

          // 1. Formatted answer (e.g. "27 MΩ", "890 kΩ", "0.3 Ω")
          assert.equal(
            isResistorAnswerCorrect(res.formatted, res.resistance),
            true,
            `Failed formatted "${res.formatted}" for resistance=${res.resistance}`
          );

          // 2. Shorthand without Ω and space (e.g. "27M", "890k", "0.3")
          const shorthand = res.formatted.replace(/\s*Ω$/, "").replace(/\s+/g, "");
          assert.equal(
            isResistorAnswerCorrect(shorthand, res.resistance),
            true,
            `Failed shorthand "${shorthand}" for resistance=${res.resistance}`
          );

          // 3. Lowercase shorthand (e.g. "27m", "890k")
          assert.equal(
            isResistorAnswerCorrect(shorthand.toLowerCase(), res.resistance),
            true,
            `Failed lowercase "${shorthand.toLowerCase()}" for resistance=${res.resistance}`
          );

          // 4. With tolerance suffix (e.g. "27 MΩ ±5%")
          const withTol = `${res.formatted} ±${res.tolerance}%`;
          assert.equal(
            isResistorAnswerCorrect(withTol, res.resistance),
            true,
            `Failed with tolerance "${withTol}" for resistance=${res.resistance}`
          );

          // 5. Raw numeric ohms (e.g. "27000000", "0.3")
          const rawOhms = String(Number(res.resistance.toPrecision(12)));
          assert.equal(
            isResistorAnswerCorrect(rawOhms, res.resistance),
            true,
            `Failed raw ohms "${rawOhms}" for resistance=${res.resistance}`
          );
        }
      }
    }
  }
  assert.equal(
    total,
    (digits.length - 1) * digits.length * multipliers.length * tolerances.length
  );
});

test("Exhaustive 5-Band Resistor: all 16,200 combinations round-trip 100%", () => {
  let total = 0;
  for (let i = 1; i < digits.length; i++) {
    for (let j = 0; j < digits.length; j++) {
      for (let k = 0; k < digits.length; k++) {
        for (let m = 0; m < multipliers.length; m++) {
          for (let t = 0; t < tolerances.length; t++) {
            const res = calculate5Band(
              digits[i],
              digits[j],
              digits[k],
              multipliers[m],
              tolerances[t]
            );
            total++;

            // 1. Formatted answer (e.g. "1.23 GΩ", "475 kΩ", "1.25 Ω")
            assert.equal(
              isResistorAnswerCorrect(res.formatted, res.resistance),
              true,
              `Failed 5-band formatted "${res.formatted}" for resistance=${res.resistance}`
            );

            // 2. Shorthand without Ω and space
            const shorthand = res.formatted
              .replace(/\s*Ω$/, "")
              .replace(/\s+/g, "");
            assert.equal(
              isResistorAnswerCorrect(shorthand, res.resistance),
              true,
              `Failed 5-band shorthand "${shorthand}" for resistance=${res.resistance}`
            );
          }
        }
      }
    }
  }
  assert.equal(
    total,
    (digits.length - 1) *
      digits.length *
      digits.length *
      multipliers.length *
      tolerances.length
  );
});

test("Resistor unit & notation variants (M, k, G, ohm, โอห์ม, commas, IEC 4k7)", () => {
  const validCases: [string, number][] = [
    ["27M", 27_000_000],
    ["27m", 27_000_000],
    ["27 MΩ", 27_000_000],
    ["27 Mohm", 27_000_000],
    ["27 Mohms", 27_000_000],
    ["27M โอห์ม", 27_000_000],
    ["27,000,000", 27_000_000],
    ["27,000,000 Ω", 27_000_000],
    ["47M", 47_000_000],
    ["98M", 98_000_000],
    ["890k", 890_000],
    ["890 kΩ", 890_000],
    ["890kohm", 890_000],
    ["4.7k", 4_700],
    ["4k7", 4_700],
    ["4K7", 4_700],
    ["2M2", 2_200_000],
    ["4R7", 4.7],
    ["0.3", 0.3],
    ["0.3 Ω", 0.3],
    ["0.3 ohm", 0.3],
    ["0.3 โอห์ม", 0.3],
    [".3", 0.3],
    ["1.5G", 1_500_000_000],
    ["1.5 GΩ", 1_500_000_000],
    ["10 kΩ ±5%", 10_000],
    ["10k +/- 10%", 10_000],
  ];

  for (const [input, expected] of validCases) {
    assert.equal(
      isResistorAnswerCorrect(input, expected),
      true,
      `Expected "${input}" to match ${expected} (parsed=${parseTextAnswer(input)})`
    );
  }
});

test("Resistor wrong answers, wrong units, and invalid strings MUST be rejected", () => {
  const invalidCases: [string, number][] = [
    ["", 1_000],
    ["   ", 1_000],
    ["ข้าม", 1_000],
    ["หมดเวลา", 1_000],
    ["abc", 1_000],
    ["27", 27_000_000],
    ["27k", 27_000_000],
    ["27G", 27_000_000],
    ["8.7M", 890_000],
    ["0.03", 0.3],
    ["3", 0.3],
    ["-100", 100],
    ["102", 100], // > 1% off
    ["98", 100], // > 1% off
    ["4.7x", 4_700],
    ["1..5k", 1_500],
    ["k", 1_000],
    ["M", 1_000_000],
  ];

  for (const [input, expected] of invalidCases) {
    assert.equal(
      isResistorAnswerCorrect(input, expected),
      false,
      `Expected "${input}" to be REJECTED for ${expected} (parsed=${parseTextAnswer(input)})`
    );
  }
});

test("Exhaustive Multimeter: all 12 ranges & every valid scale tick round-trip 100%", () => {
  const ohmTicks = [
    0, 1, 2, 3, 4, 5, 10, 15, 20, 30, 50, 100, 200, 500, 1000, 2000,
  ];

  for (const range of multimeterRanges) {
    let values: number[] = [];
    if (range.type === "OHM") {
      values = ohmTicks.map((t) => t * range.maxScale);
    } else if (range.maxScale === 2.5) {
      values = Array.from({ length: 51 }, (_, i) => Math.round(i * 0.05 * 100) / 100);
    } else if (range.maxScale === 10) {
      values = Array.from({ length: 51 }, (_, i) => Math.round(i * 0.2 * 10) / 10);
    } else if (range.maxScale === 25) {
      values = Array.from({ length: 51 }, (_, i) => Math.round(i * 0.5 * 10) / 10);
    } else if (range.maxScale === 50) {
      values = Array.from({ length: 51 }, (_, i) => i);
    } else if (range.maxScale === 250) {
      values = Array.from({ length: 51 }, (_, i) => i * 5);
    }

    for (const val of values) {
      const formatted = formatMultimeterValue(val, range.type);
      assert.equal(
        isMultimeterAnswerCorrect(formatted, val, range.type),
        true,
        `Failed multimeter formatted "${formatted}" for ${range.name} val=${val}`
      );

      // Raw numeric input without unit
      assert.equal(
        isMultimeterAnswerCorrect(String(val), val, range.type),
        true,
        `Failed multimeter raw "${val}" for ${range.name}`
      );
    }
  }
});

test("Multimeter unit variants & strict rejections", () => {
  // Valid variants
  assert.equal(isMultimeterAnswerCorrect("2M", 2_000_000, "OHM"), true);
  assert.equal(isMultimeterAnswerCorrect("2MΩ", 2_000_000, "OHM"), true);
  assert.equal(isMultimeterAnswerCorrect("2 Mohm", 2_000_000, "OHM"), true);
  assert.equal(isMultimeterAnswerCorrect("1.5k", 1_500, "OHM"), true);
  assert.equal(isMultimeterAnswerCorrect("50V", 50, "DCV"), true);
  assert.equal(isMultimeterAnswerCorrect("50 volts", 50, "ACV"), true);
  assert.equal(isMultimeterAnswerCorrect("50 โวลต์", 50, "DCV"), true);
  assert.equal(isMultimeterAnswerCorrect("25mA", 25, "DCmA"), true);
  assert.equal(isMultimeterAnswerCorrect("25 m", 25, "DCmA"), true);
  assert.equal(isMultimeterAnswerCorrect("25 มิลลิแอมป์", 25, "DCmA"), true);

  // Must reject wrong answers
  assert.equal(isMultimeterAnswerCorrect("2k", 2_000_000, "OHM"), false);
  assert.equal(isMultimeterAnswerCorrect("2", 2_000_000, "OHM"), false);
  assert.equal(isMultimeterAnswerCorrect("51V", 50, "DCV"), false);
  assert.equal(isMultimeterAnswerCorrect("", 50, "DCV"), false);
  assert.equal(parseMultimeterAnswer("abc", "OHM"), null);
});

test("Generated multiple-choice & random questions grade 100% accurately", () => {
  // 200 random multimeter questions across ALL, V, I, R modes
  for (const mode of ["ALL", "V", "I", "R"]) {
    for (let n = 0; n < 50; n++) {
      const q = generateMultimeterQuestion(mode);
      assert.equal(
        isMultimeterAnswerCorrect(q.formatted, q.value, q.range.type),
        true,
        `Random multimeter failed: ${q.formatted} (${q.value})`
      );
      const choices = generateMultimeterChoices(q.formatted, q.range.type, mode);
      assert.ok(
        choices.includes(q.formatted),
        `Choices must include correct answer ${q.formatted}`
      );
    }
  }

  // Resistor choice generation always includes the exact formatted answer and grades true
  const sample4 = calculate4Band("red", "purple", "blue", "gold"); // 27 MΩ
  const choices4 = generateResistorChoices(sample4.formatted, 4);
  assert.ok(choices4.includes(sample4.formatted));
  assert.equal(isResistorAnswerCorrect(sample4.formatted, sample4.resistance), true);
  assert.equal(isResistorAnswerCorrect(formatValue(sample4.resistance), sample4.resistance), true);

  const sample5 = calculate5Band("brown", "red", "orange", "orange", "gold"); // 123 kΩ
  const choices5 = generateResistorChoices(sample5.formatted, 5);
  assert.ok(choices5.includes(sample5.formatted));
  assert.equal(isResistorAnswerCorrect(sample5.formatted, sample5.resistance), true);
});

test("Reverse Color-Code Grading: exhaustive 4-band (1,620) & 5-band (16,200) + strict rejections", () => {
  // Exhaustive 4-band reverse check
  for (let i = 1; i < digits.length; i++) {
    for (let j = 0; j < digits.length; j++) {
      for (let m = 0; m < multipliers.length; m++) {
        for (let t = 0; t < tolerances.length; t++) {
          const bands = [digits[i], digits[j], multipliers[m], tolerances[t]];
          const res = calculate4Band(
            digits[i],
            digits[j],
            multipliers[m],
            tolerances[t]
          );
          assert.equal(
            isReverseBandAnswerCorrect(
              bands.join(","),
              res.resistance,
              res.tolerance,
              4
            ),
            true,
            `Reverse 4-band failed for ${bands.join(",")}`
          );
        }
      }
    }
  }

  // Exhaustive 5-band reverse check
  for (let i = 1; i < digits.length; i++) {
    for (let j = 0; j < digits.length; j++) {
      for (let k = 0; k < digits.length; k++) {
        for (let m = 0; m < multipliers.length; m++) {
          for (let t = 0; t < tolerances.length; t++) {
            const bands = [
              digits[i],
              digits[j],
              digits[k],
              multipliers[m],
              tolerances[t],
            ];
            const res = calculate5Band(
              digits[i],
              digits[j],
              digits[k],
              multipliers[m],
              tolerances[t]
            );
            assert.equal(
              isReverseBandAnswerCorrect(
                bands,
                res.resistance,
                res.tolerance,
                5
              ),
              true,
              `Reverse 5-band failed for ${bands.join(",")}`
            );
          }
        }
      }
    }
  }

  // Specific example: 4.7 kΩ ±5% => yellow,purple,red,gold
  assert.equal(
    isReverseBandAnswerCorrect("yellow,purple,red,gold", 4700, 5, 4),
    true
  );
  // Wrong tolerance (silver ±10% instead of gold ±5%) MUST be rejected
  assert.equal(
    isReverseBandAnswerCorrect("yellow,purple,red,silver", 4700, 5, 4),
    false
  );
  // Wrong multiplier (orange instead of red => 47k instead of 4.7k) MUST be rejected
  assert.equal(
    isReverseBandAnswerCorrect("yellow,purple,orange,gold", 4700, 5, 4),
    false
  );
  // Incomplete or empty MUST be rejected
  assert.equal(isReverseBandAnswerCorrect("yellow,purple,red", 4700, 5, 4), false);
  assert.equal(isReverseBandAnswerCorrect("", 4700, 5, 4), false);
  assert.equal(isReverseBandAnswerCorrect("ข้าม", 4700, 5, 4), false);
  // Black as first digit MUST be rejected
  assert.equal(isReverseBandAnswerCorrect("black,brown,red,gold", 100, 5, 4), false);
});

test("Pedagogical Distractor Generation: plausible misconceptions for Resistor & Multimeter", () => {
  // 4-band resistor: White-Black-Brown-Gold = 900 Ω
  const res4 = calculate4Band("white", "black", "brown", "gold");
  const choices4 = generateResistorChoices(
    res4.formatted,
    4,
    ["white", "black", "brown", "gold"],
    () => 0.25
  );
  assert.equal(choices4.length, 4);
  assert.equal(new Set(choices4).size, 4);
  assert.ok(choices4.includes(res4.formatted));
  // At least one distractor must be a power-of-10 multiplier error (9 kΩ or 90 Ω or 90 kΩ or 9 Ω)
  const multErrors = new Set(["9 kΩ", "90 Ω", "90 kΩ", "9 Ω"]);
  assert.ok(
    choices4.some((c) => multErrors.has(c)),
    `Expected at least one multiplier-shift distractor in ${JSON.stringify(choices4)}`
  );
  // Deterministic with same RNG
  const choices4Repeat = generateResistorChoices(
    res4.formatted,
    4,
    ["white", "black", "brown", "gold"],
    () => 0.25
  );
  assert.deepEqual(choices4, choices4Repeat);

  // 5-band resistor: Yellow-Purple-Black-Brown-Gold = 4.7 kΩ
  const res5 = calculate5Band("yellow", "purple", "black", "brown", "gold");
  const choices5 = generateResistorChoices(
    res5.formatted,
    5,
    ["yellow", "purple", "black", "brown", "gold"],
    () => 0.4
  );
  assert.equal(choices5.length, 4);
  assert.equal(new Set(choices5).size, 4);
  assert.ok(choices5.includes(res5.formatted));

  // Multimeter DCV 10V at 4.2 V -> should produce 4 unique plausible choices (wrong scale + adjacent ticks)
  const dcvRange = multimeterRanges.find((r) => r.type === "DCV" && r.maxScale === 10)!;
  const dcvQ = {
    range: dcvRange,
    pointerValue: 4.2,
    value: 4.2,
    formatted: formatMultimeterValue(4.2, "DCV"),
  };
  const dcvChoices = generateMultimeterChoices(
    dcvQ.formatted,
    "DCV",
    "V",
    dcvQ,
    () => 0.3
  );
  assert.equal(dcvChoices.length, 4);
  assert.equal(new Set(dcvChoices).size, 4);
  assert.ok(dcvChoices.includes(dcvQ.formatted));

  // Multimeter OHM ×10 at pointer 20 -> 200Ω
  const ohmRange = multimeterRanges.find((r) => r.type === "OHM" && r.maxScale === 10)!;
  const ohmQ = {
    range: ohmRange,
    pointerValue: 20,
    value: 200,
    formatted: formatMultimeterValue(200, "OHM"),
  };
  const ohmChoices = generateMultimeterChoices(
    ohmQ.formatted,
    "OHM",
    "R",
    ohmQ,
    () => 0.3
  );
  assert.equal(ohmChoices.length, 4);
  assert.equal(new Set(ohmChoices).size, 4);
  assert.ok(ohmChoices.includes(ohmQ.formatted));
  const ohmMultErrors = new Set(["20Ω", "2kΩ", "20kΩ"]);
  assert.ok(
    ohmChoices.some((c) => ohmMultErrors.has(c)),
    `Expected at least one OHM multiplier distractor in ${JSON.stringify(ohmChoices)}`
  );
});
