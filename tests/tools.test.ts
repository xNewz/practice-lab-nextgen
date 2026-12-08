import test from "node:test";
import assert from "node:assert/strict";
import {
  solveOhmsLaw,
  calcSeriesParallel,
  calcLedResistor,
  calcVoltageDivider,
  findStandardE24Resistor,
} from "../lib/electronicsTools.ts";
import {
  generatePromptPayPayload,
  crc16CcittFalse,
  formatPromptPayDisplay,
} from "../lib/promptpay.ts";

test("Ohm's Law solves all 6 input pairs accurately", () => {
  // Reference: V=12V, I=0.5A, R=24Ω, P=6W
  const pairs = [
    solveOhmsLaw({ v: 12, i: 0.5 }),
    solveOhmsLaw({ v: 12, r: 24 }),
    solveOhmsLaw({ v: 12, p: 6 }),
    solveOhmsLaw({ i: 0.5, r: 24 }),
    solveOhmsLaw({ i: 0.5, p: 6 }),
    solveOhmsLaw({ r: 24, p: 6 }),
  ];

  for (const res of pairs) {
    assert.ok(res);
    assert.ok(Math.abs(res.v - 12) < 1e-6);
    assert.ok(Math.abs(res.i - 0.5) < 1e-6);
    assert.ok(Math.abs(res.r - 24) < 1e-6);
    assert.ok(Math.abs(res.p - 6) < 1e-6);
  }
});

test("Series & Parallel resistors compute exact totals", () => {
  const res = calcSeriesParallel([1000, 1000]);
  assert.ok(res);
  assert.equal(res.seriesOhms, 2000);
  assert.equal(res.parallelOhms, 500);
  assert.equal(res.seriesE24?.ohms, 2000);
  assert.equal(res.parallelE24?.ohms, 510);
});

test("LED series resistor picks next-higher safe E24 resistor and color bands", () => {
  // 9V supply, 2V red LED, 20mA => exact (9-2)/0.02 = 350Ω => next E24 = 360Ω (orange, blue, brown, gold)
  const res = calcLedResistor({
    supplyV: 9,
    ledVf: 2.0,
    ledCurrentMa: 20,
    ledCount: 1,
  });
  assert.equal(res.valid, true);
  assert.equal(res.exactOhms, 350);
  assert.equal(res.standardE24?.ohms, 360);
  assert.deepEqual(res.standardE24?.bands, ["orange", "blue", "brown", "gold"]);

  // Insufficient voltage MUST return valid=false
  const bad = calcLedResistor({
    supplyV: 3.3,
    ledVf: 2.0,
    ledCurrentMa: 20,
    ledCount: 2,
  });
  assert.equal(bad.valid, false);
});

test("Voltage Divider computes Vout, ratio, current, and power", () => {
  const res = calcVoltageDivider({ vin: 12, r1: 10000, r2: 10000 });
  assert.ok(res);
  assert.equal(res.vout, 6);
  assert.equal(res.ratioPercent, 50);
  assert.ok(Math.abs(res.currentA - 0.0006) < 1e-9);
});

test("E24 matcher produces accurate 4-band colors", () => {
  const m = findStandardE24Resistor(4700, "nearest");
  assert.ok(m);
  assert.equal(m.ohms, 4700);
  assert.deepEqual(m.bands, ["yellow", "purple", "red", "gold"]);
});

test("PromptPay EMVCo QR payload generates valid tags and CRC-16 checksum", () => {
  const payload = generatePromptPayPayload("081-234-5678", 59);
  assert.ok(payload, "Payload should be generated for 10-digit Thai mobile");
  assert.ok(payload.startsWith("000201010212"), "Dynamic QR header expected");
  assert.ok(payload.includes("A00000067701011101130066812345678"), "Mobile TLV expected");
  assert.ok(payload.includes("5802TH5303764540559.00"), "THB + 59.00 amount expected");
  const withoutCrc = payload.slice(0, -4);
  const actualCrc = payload.slice(-4);
  assert.equal(actualCrc, crc16CcittFalse(withoutCrc));

  const staticPayload = generatePromptPayPayload("0812345678");
  assert.ok(staticPayload?.startsWith("000201010211"), "Static QR header expected");
  assert.equal(formatPromptPayDisplay("0812345678"), "081-234-5678");
  assert.equal(generatePromptPayPayload("invalid"), null);
});
