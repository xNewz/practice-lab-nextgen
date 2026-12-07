import type { MultimeterRange } from "@/lib/multimeter";

export type ComponentType = "power" | "resistor" | "led" | "switch";
export type LedColor = "red" | "amber" | "green" | "blue";
export type Orientation = "horizontal" | "vertical";

export interface PlacedComponent {
  id: string;
  type: ComponentType;
  /** Breadboard hole ID for pin A (e.g. "T-5-a", "TR+-3") */
  pinA: string;
  /** Breadboard hole ID for pin B */
  pinB: string;
  orientation: Orientation;
  /** Voltage in Volts for type === "power" */
  voltage?: number;
  /** Resistance in Ohms for type === "resistor" */
  resistance?: number;
  /** LED color for type === "led" */
  ledColor?: LedColor;
  /** Switch closed state for type === "switch" */
  isClosed?: boolean;
}

export interface JumperWire {
  id: string;
  from: string;
  to: string;
  color: string;
}

export interface LedEvalState {
  currentMa: number;
  brightness: number; // 0..1
  isBurnt: boolean;
  forwardVoltage: number;
}

export interface CircuitSolveResult {
  /** Node voltage in Volts per conductive net ID (ground = 0) */
  netVoltages: Record<string, number>;
  /** Total source current in mA */
  totalCurrentMa: number;
  /** Per-component current in mA (positive = pinA -> pinB) */
  componentCurrentsMa: Record<string, number>;
  /** LED visual/health status */
  ledStates: Record<string, LedEvalState>;
  /** Equivalent resistance (Ohms) between probeRed and probeBlack in OHM mode, or null if open/OL */
  measuredResistanceOhm: number | null;
  /** Direct multimeter reading + pointerValue ready for MultimeterPreview */
  meterReading: {
    pointerValue: number;
    actualValue: number;
    formatted: string;
    isOverload: boolean;
    warningText?: string;
  };
  /** Short circuit / safety notice if detected */
  shortCircuitAlert: string | null;
  /** Mapping holeId -> netId for UI probe/voltage inspection */
  holeToNetMap: (holeId: string) => string;
}

const LED_VF: Record<LedColor, number> = {
  red: 2.0,
  amber: 2.05,
  green: 2.2,
  blue: 3.0,
};

/**
 * Returns the physical internal breadboard bus ID for a given hole ID.
 * Holes sharing a bus are electrically connected inside the breadboard.
 */
export function getBreadboardBus(holeId: string): string {
  // Power rails: "TR+-5" or "TR--5" or "BR+-5" or "BR--5"
  if (holeId.startsWith("TR+-")) return "BUS-TR+";
  if (holeId.startsWith("TR--")) return "BUS-TR-";
  if (holeId.startsWith("BR+-")) return "BUS-BR+";
  if (holeId.startsWith("BR--")) return "BUS-BR-";

  // Terminal strips: "T-{col}-{row}" (a..e) or "B-{col}-{row}" (f..j)
  const parts = holeId.split("-");
  if (parts.length === 3 && (parts[0] === "T" || parts[0] === "B")) {
    return `BUS-${parts[0]}-${parts[1]}`;
  }
  return `BUS-${holeId}`;
}

class UnionFind {
  private parent = new Map<string, string>();

  find(x: string): string {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
      return x;
    }
    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let cur = x;
    while (cur !== root) {
      const next = this.parent.get(cur)!;
      this.parent.set(cur, root);
      cur = next;
    }
    return root;
  }

  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

/**
 * Solves linear system Ax = b via Gaussian elimination with partial pivoting.
 */
function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > maxVal) {
        maxVal = Math.abs(M[r][col]);
        pivotRow = r;
      }
    }
    if (maxVal < 1e-12) return null;
    if (pivotRow !== col) {
      [M[col], M[pivotRow]] = [M[pivotRow], M[col]];
    }

    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n];
    for (let c = r + 1; c < n; c++) {
      sum -= M[r][c] * x[c];
    }
    x[r] = sum / M[r][r];
  }
  return x;
}

/**
 * Computes electrical nets after merging breadboard buses, jumper wires, and closed switches.
 */
function buildNetMapper(
  components: PlacedComponent[],
  wires: JumperWire[]
): (holeId: string) => string {
  const uf = new UnionFind();

  for (const w of wires) {
    uf.union(getBreadboardBus(w.from), getBreadboardBus(w.to));
  }
  for (const comp of components) {
    if (comp.type === "switch" && comp.isClosed) {
      uf.union(getBreadboardBus(comp.pinA), getBreadboardBus(comp.pinB));
    }
  }

  return (holeId: string) => uf.find(getBreadboardBus(holeId));
}

/**
 * Runs Modified Nodal Analysis (MNA) for DC voltage/current and passive OHM probing.
 */
export function solveCircuit(
  components: PlacedComponent[],
  wires: JumperWire[],
  options: {
    isSimulating: boolean;
    meterRange: MultimeterRange;
    probeRedHole: string | null;
    probeBlackHole: string | null;
  }
): CircuitSolveResult {
  const holeToNetMap = buildNetMapper(components, wires);

  const powers = components.filter((c) => c.type === "power");
  const resistors = components.filter((c) => c.type === "resistor");
  const leds = components.filter((c) => c.type === "led");

  // Collect all active nets
  const allNets = new Set<string>();
  for (const c of components) {
    allNets.add(holeToNetMap(c.pinA));
    allNets.add(holeToNetMap(c.pinB));
  }
  for (const w of wires) {
    allNets.add(holeToNetMap(w.from));
    allNets.add(holeToNetMap(w.to));
  }
  if (options.probeRedHole) allNets.add(holeToNetMap(options.probeRedHole));
  if (options.probeBlackHole) allNets.add(holeToNetMap(options.probeBlackHole));

  const netVoltages: Record<string, number> = {};
  const componentCurrentsMa: Record<string, number> = {};
  const ledStates: Record<string, LedEvalState> = {};
  let shortCircuitAlert: string | null = null;
  let totalCurrentMa = 0;

  // Check for direct short across any power supply
  if (options.isSimulating) {
    for (const p of powers) {
      if (holeToNetMap(p.pinA) === holeToNetMap(p.pinB)) {
        shortCircuitAlert =
          "ตรวจพบการลัดวงจร (Short Circuit)! ขั้วบวก (+) และขั้วลบ (−) ของแหล่งจ่ายไฟต่อถึงกันโดยตรง";
      }
    }
  }

  // Ground reference: first power source negative pin (pinB), or first net
  const groundNet =
    powers.length > 0
      ? holeToNetMap(powers[0].pinB)
      : Array.from(allNets)[0] || "GND";

  const unknownNets = Array.from(allNets).filter((n) => n !== groundNet);
  const netIndex = new Map<string, number>();
  unknownNets.forEach((n, idx) => netIndex.set(n, idx));

  // Solve active DC circuit if simulation is ON and there's at least one power source & no hard short
  if (options.isSimulating && powers.length > 0 && !shortCircuitAlert) {
    // Iterative solve for piecewise-linear LED states (up to 6 iterations)
    const ledConducting = new Map<string, boolean>();
    for (const led of leds) ledConducting.set(led.id, false);

    let lastSolution: number[] | null = null;

    for (let iter = 0; iter < 6; iter++) {
      const N = unknownNets.length;
      const M_sources = powers.length;
      const size = N + M_sources;

      const A: number[][] = Array.from({ length: size }, () =>
        new Array(size).fill(0)
      );
      const b: number[] = new Array(size).fill(0);

      // Add tiny bleed conductance to ground so floating islands stay non-singular
      for (let i = 0; i < N; i++) {
        A[i][i] += 1e-9;
      }

      const stampResistor = (netA: string, netB: string, rOhms: number) => {
        if (netA === netB) return;
        const g = 1 / Math.max(0.01, rOhms);
        const ia = netIndex.get(netA);
        const ib = netIndex.get(netB);
        if (ia !== undefined) A[ia][ia] += g;
        if (ib !== undefined) A[ib][ib] += g;
        if (ia !== undefined && ib !== undefined) {
          A[ia][ib] -= g;
          A[ib][ia] -= g;
        }
      };

      const stampCurrentSource = (netFrom: string, netTo: string, amps: number) => {
        const iFrom = netIndex.get(netFrom);
        const iTo = netIndex.get(netTo);
        if (iFrom !== undefined) b[iFrom] -= amps;
        if (iTo !== undefined) b[iTo] += amps;
      };

      for (const res of resistors) {
        stampResistor(
          holeToNetMap(res.pinA),
          holeToNetMap(res.pinB),
          res.resistance ?? 1000
        );
      }

      for (const led of leds) {
        const nA = holeToNetMap(led.pinA); // Anode
        const nB = holeToNetMap(led.pinB); // Cathode
        if (ledConducting.get(led.id)) {
          // Conducting: Vf series with dynamic Rf = 15Ω
          const vf = LED_VF[led.ledColor || "red"];
          const rf = 15;
          stampResistor(nA, nB, rf);
          // Norton equivalent of Vf opposing A->B: current source from A->B of -Vf/Rf
          stampCurrentSource(nB, nA, vf / rf);
        } else {
          // Off / reverse leak: high impedance 10MΩ
          stampResistor(nA, nB, 10_000_000);
        }
      }

      // Voltage sources (pinA = +, pinB = -)
      powers.forEach((p, idx) => {
        const row = N + idx;
        const nPos = holeToNetMap(p.pinA);
        const nNeg = holeToNetMap(p.pinB);
        const iPos = netIndex.get(nPos);
        const iNeg = netIndex.get(nNeg);

        if (iPos !== undefined) {
          A[iPos][row] += 1;
          A[row][iPos] += 1;
        }
        if (iNeg !== undefined) {
          A[iNeg][row] -= 1;
          A[row][iNeg] -= 1;
        }
        b[row] = p.voltage ?? 9;
      });

      const sol = solveLinearSystem(A, b);
      if (!sol) break;
      lastSolution = sol;

      // Update LED conducting state based on nodal voltages
      let changed = false;
      for (const led of leds) {
        const nA = holeToNetMap(led.pinA);
        const nB = holeToNetMap(led.pinB);
        const vA = nA === groundNet ? 0 : sol[netIndex.get(nA)!];
        const vB = nB === groundNet ? 0 : sol[netIndex.get(nB)!];
        const vf = LED_VF[led.ledColor || "red"];
        const shouldConduct = vA - vB > vf - 0.02;
        if (shouldConduct !== Boolean(ledConducting.get(led.id))) {
          ledConducting.set(led.id, shouldConduct);
          changed = true;
        }
      }

      if (!changed) break;
    }

    if (lastSolution) {
      netVoltages[groundNet] = 0;
      unknownNets.forEach((n, idx) => {
        netVoltages[n] = lastSolution![idx];
      });

      const N = unknownNets.length;
      powers.forEach((p, idx) => {
        // MNA branch current I_vsrc leaves positive terminal when negative in standard stamp
        const iMa = -lastSolution![N + idx] * 1000;
        componentCurrentsMa[p.id] = iMa;
        if (iMa > 0) totalCurrentMa += iMa;
      });

      for (const res of resistors) {
        const vA = netVoltages[holeToNetMap(res.pinA)] ?? 0;
        const vB = netVoltages[holeToNetMap(res.pinB)] ?? 0;
        const r = Math.max(0.01, res.resistance ?? 1000);
        componentCurrentsMa[res.id] = ((vA - vB) / r) * 1000;
      }

      for (const led of leds) {
        const vA = netVoltages[holeToNetMap(led.pinA)] ?? 0;
        const vB = netVoltages[holeToNetMap(led.pinB)] ?? 0;
        const vf = LED_VF[led.ledColor || "red"];
        const dv = vA - vB;
        let currentMa = 0;
        if (dv > vf) {
          currentMa = ((dv - vf) / 15) * 1000;
        }
        componentCurrentsMa[led.id] = currentMa;
        const isBurnt = currentMa > 30;
        const brightness =
          currentMa <= 0.2 ? 0 : Math.min(1, Math.max(0.12, currentMa / 20));
        ledStates[led.id] = {
          currentMa,
          brightness: isBurnt ? 0 : brightness,
          isBurnt,
          forwardVoltage: vf,
        };
      }
    }
  } else {
    for (const n of allNets) netVoltages[n] = 0;
    for (const led of leds) {
      ledStates[led.id] = {
        currentMa: 0,
        brightness: 0,
        isBurnt: false,
        forwardVoltage: LED_VF[led.ledColor || "red"],
      };
    }
  }

  // Passive equivalent resistance solver for OHM mode (1A / 1V test between probed nets)
  let measuredResistanceOhm: number | null = null;
  if (
    options.meterRange.type === "OHM" &&
    options.probeRedHole &&
    options.probeBlackHole
  ) {
    const netRed = holeToNetMap(options.probeRedHole);
    const netBlack = holeToNetMap(options.probeBlackHole);

    if (netRed === netBlack) {
      measuredResistanceOhm = 0;
    } else if (resistors.length > 0) {
      const ohmUnknowns = Array.from(allNets).filter((n) => n !== netBlack);
      const ohmIndex = new Map<string, number>();
      ohmUnknowns.forEach((n, idx) => ohmIndex.set(n, idx));
      const nSize = ohmUnknowns.length;

      if (ohmIndex.has(netRed)) {
        const A: number[][] = Array.from({ length: nSize }, () =>
          new Array(nSize).fill(0)
        );
        const b: number[] = new Array(nSize).fill(0);
        for (let i = 0; i < nSize; i++) A[i][i] += 1e-12;

        for (const res of resistors) {
          const nA = holeToNetMap(res.pinA);
          const nB = holeToNetMap(res.pinB);
          if (nA === nB) continue;
          const g = 1 / Math.max(0.01, res.resistance ?? 1000);
          const ia = ohmIndex.get(nA);
          const ib = ohmIndex.get(nB);
          if (ia !== undefined) A[ia][ia] += g;
          if (ib !== undefined) A[ib][ib] += g;
          if (ia !== undefined && ib !== undefined) {
            A[ia][ib] -= g;
            A[ib][ia] -= g;
          }
        }

        // Inject 1A into netRed relative to netBlack
        b[ohmIndex.get(netRed)!] = 1;
        const sol = solveLinearSystem(A, b);
        if (sol) {
          const vRed = sol[ohmIndex.get(netRed)!];
          if (vRed > 0 && vRed < 1e8) {
            measuredResistanceOhm = vRed;
          }
        }
      }
    }
  }

  // Format reading for selected Multimeter range
  const { meterRange, probeRedHole, probeBlackHole, isSimulating } = options;
  let pointerValue = meterRange.type === "OHM" ? 1e9 : 0;
  let actualValue = 0;
  let formatted = meterRange.type === "OHM" ? "∞" : "0";
  let isOverload = false;
  let warningText: string | undefined;

  if (!probeRedHole || !probeBlackHole) {
    warningText = "กรุณานำสายวัดสีแดง (+) และสีดำ (−) แตะจุดวัดบน Breadboard";
  } else if (meterRange.type === "OHM") {
    if (isSimulating && powers.length > 0) {
      warningText =
        "คำเตือน: ควรปิดแหล่งจ่ายไฟ (Simulate OFF) ก่อนวัดค่าความต้านทาน (Ω) เหมือนการใช้งานจริง";
    }
    if (measuredResistanceOhm === null) {
      pointerValue = 1e9;
      actualValue = Infinity;
      formatted = "∞ (Open)";
    } else {
      actualValue = measuredResistanceOhm;
      pointerValue = measuredResistanceOhm / meterRange.maxScale;
      if (actualValue >= 1_000_000) {
        formatted = `${Number((actualValue / 1_000_000).toFixed(2))} MΩ`;
      } else if (actualValue >= 1_000) {
        formatted = `${Number((actualValue / 1_000).toFixed(2))} kΩ`;
      } else {
        formatted = `${Number(actualValue.toFixed(1))} Ω`;
      }
    }
  } else if (meterRange.type === "DCV" || meterRange.type === "ACV") {
    const netRed = holeToNetMap(probeRedHole);
    const netBlack = holeToNetMap(probeBlackHole);
    const diff = (netVoltages[netRed] ?? 0) - (netVoltages[netBlack] ?? 0);
    actualValue = Math.max(0, diff);
    if (diff < -0.05) {
      warningText = "ขั้วสายวัดกลับด้าน (เข็มตีกลับ) ลองสลับสายวัดแดง (+) และดำ (−)";
    }
    if (actualValue > meterRange.maxScale) {
      isOverload = true;
      pointerValue = meterRange.maxScale;
      warningText = `แรงดันเกินย่านวัด ${meterRange.name} ลองปรับย่านวัดให้สูงขึ้น`;
    } else {
      pointerValue = actualValue;
    }
    formatted = `${Number(diff.toFixed(2))} V`;
  } else if (meterRange.type === "DCmA") {
    // Show total circuit current or current through component touching red probe
    const netRed = holeToNetMap(probeRedHole);
    let branchMa = 0;
    for (const c of components) {
      if (
        (c.type === "resistor" || c.type === "led") &&
        (holeToNetMap(c.pinA) === netRed || holeToNetMap(c.pinB) === netRed)
      ) {
        branchMa = Math.max(branchMa, Math.abs(componentCurrentsMa[c.id] ?? 0));
      }
    }
    actualValue = branchMa > 0 ? branchMa : totalCurrentMa;
    if (actualValue > meterRange.maxScale) {
      isOverload = true;
      pointerValue = meterRange.maxScale;
      warningText = `กระแสเกินย่านวัด ${meterRange.name}`;
    } else {
      pointerValue = actualValue;
    }
    formatted = `${Number(actualValue.toFixed(2))} mA`;
  }

  return {
    netVoltages,
    totalCurrentMa,
    componentCurrentsMa,
    ledStates,
    measuredResistanceOhm,
    meterReading: {
      pointerValue,
      actualValue,
      formatted,
      isOverload,
      warningText,
    },
    shortCircuitAlert,
    holeToNetMap,
  };
}
