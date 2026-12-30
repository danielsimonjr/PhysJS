import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  applyTorque,
  createWasmStepper,
  hydraulicHoseProperties,
  loadScenario,
  restoreScenario,
  serializeScenario,
  snapshotScenario,
  stepHydraulicNetwork,
  stepScenarioHydraulics,
  type HydraulicCircuit,
  type HydraulicRailState,
  type HydraulicMachineMotion,
  type HydraulicHoseOptions,
} from '../src/index';

const read = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8');
const yaml = read('../../examples/hydraulic-hose.yaml');
const records = read('./fixtures/chrono-hydraulic-hose.csv')
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(',').map(Number));
const hose = {
  length: 8,
  diameter: 0.02,
  sections: 8,
  density: 1000,
  bulk: 1e9,
  inletVolume: 0.0004,
  viscosity: 0.15,
};
const options = { supply: 2e7, tank: 5e6, volume: 0.0008, bulk: 1e9, hose };
const dt = 1 / 8000,
  U = 4e-6;
const wasm = createWasmStepper();
const drive = (port: 'inlet' | 'rail', speed: number, leakage = 0): HydraulicMachineMotion => ({
  port,
  speed,
  options: { displacement: U, leakage },
});

it('balances staggered fluid momentum, volume at each node and total energy across valve and flow reversals', () => {
  for (const sections of [1, 2, 7, 32]) {
    const line = { ...hose, sections };
    const spec = {
      ...options,
      hose: line,
      spoolIntegration: 'average' as const,
      relief: { crackingPressure: 5e5, conductance: 3e-10 },
    };
    const { compliance, inletCompliance, inertance, resistance } = hydraulicHoseProperties(line);
    const outletCompliance = options.volume / options.bulk + 0.5 * compliance;
    let state: HydraulicRailState = {
      spool: 0.9,
      pressure: 5e6,
      hose: { pressures: Array(sections).fill(5e6), flows: Array(sections).fill(0) },
    };
    let energy = 0;
    for (let i = 0; i < 9; i++) {
      const h = i === 3 ? 0.004 : dt;
      const machines = [
        drive('inlet', i < 4 ? 160 : -120, 1.5e-11),
        drive('rail', i < 6 ? 110 : -90, 1e-11),
      ];
      const r = stepHydraulicNetwork(
        [],
        [],
        h,
        { options: spec, state, command: i < 3 ? 1 : -1 },
        machines
      ).rail!;
      const old = state.hose!,
        next = r.next.hose!,
        report = r.hose!;
      const { pressures: p, flows: q } = next;
      if (i === 3) {
        expect(r.pumpFlow).toBeGreaterThan(0);
        expect(r.drainFlow).toBeGreaterThan(0);
      }
      for (let j = 0; j < sections; j++) {
        const left = j === 0 ? r.flow + report.inletMachineFlow : q[j - 1]!;
        const c = j === 0 ? inletCompliance : compliance;
        expect((c * (p[j]! - old.pressures[j]!)) / h).toBeCloseTo(left - q[j]!, 13);
        const momentum = (inertance * (q[j]! - old.flows[j]!)) / h + resistance * q[j]!;
        expect(Math.abs(momentum - p[j]! + (p[j + 1] ?? r.next.pressure))).toBeLessThan(1e-5);
      }
      expect(outletCompliance * r.pressureRate).toBeCloseTo(
        report.outletFlow + report.railMachineFlow - r.reliefFlow,
        13
      );
      const power =
        r.pumpPower +
        r.machines!.reduce((total, m) => total + m.hydraulicPower, 0) -
        r.valvePower -
        r.reliefPower -
        report.lossPower;
      expect(
        Math.abs(h * power - (report.storedEnergy - energy) - report.numericalLoss)
      ).toBeLessThan(1e-9);
      expect(report.lossPower).toBeGreaterThanOrEqual(0);
      expect(report.numericalLoss).toBeGreaterThanOrEqual(0);
      state = r.next;
      energy = report.storedEnergy;
    }
  }
});

it('maintains the signed laminar head drop and compensating pump work at steady flow', () => {
  const { resistance, inertance, impedance, transitTime, waveSpeed } =
    hydraulicHoseProperties(hose);
  expect(waveSpeed).toBe(1000);
  expect(transitTime).toBe(0.008);
  expect((inertance / transitTime) * hose.sections).toBeCloseTo(impedance, 4);
  for (const speed of [-100, 100]) {
    const Q = speed * U;
    const pressures = Array.from({ length: 8 }, (_, i) => 5e6 + (8 - i) * resistance * Q);
    const state = { spool: 0, pressure: 5e6, hose: { pressures, flows: Array(8).fill(Q) } };
    const r = stepHydraulicNetwork([], [], dt, { options, state, command: 0 }, [
      drive('inlet', speed),
      drive('rail', -speed),
    ]).rail!;
    expect(r.hose!.lossPower).toBeCloseTo(8 * resistance * Q * Q, 10);
    expect(r.hose!.numericalLoss).toBeLessThan(1e-25);
    expect(r.hose!.inletFlow).toBeCloseTo(Q, 14);
    expect(r.hose!.outletFlow).toBeCloseTo(Q, 14);
  }
});

it('converges to twice the incident pressure at the closed end and reverses the returning flow', () => {
  const error: number[] = [];
  for (const n of [16, 32]) {
    const line = { ...hose, sections: n, viscosity: 0, inletVolume: 0 };
    const { impedance, transitTime } = hydraulicHoseProperties(line);
    const shape = (i: number) =>
      i / n > 0.5 ? 0 : 1e5 * Math.cos(2 * Math.PI * (i / n - 0.25)) ** 4;
    let state: HydraulicRailState = {
      spool: 0,
      pressure: 5e6,
      hose: {
        pressures: Array.from({ length: n }, (_, i) => 5e6 + shape(i)),
        flows: Array.from({ length: n }, (_, i) => shape(i + 0.5) / impedance),
      },
    };
    let peak = 0,
      arrival = 0;
    const spec = { ...options, hose: line, volume: 1e-12 };
    for (let j = 1; j <= 1.25 * n * n; j++) {
      state = stepHydraulicNetwork([], [], transitTime / (n * n), {
        options: spec,
        state,
        command: 0,
      }).rail!.next;
      if (state.pressure - 5e6 > peak) {
        peak = state.pressure - 5e6;
        arrival = (transitTime * j) / (n * n);
      }
    }
    expect(Math.abs(arrival - 0.006)).toBeLessThan(0.0003);
    expect(state.hose!.flows[n / 2]! * impedance).toBeLessThan(-4e4);
    error.push(Math.abs(2e5 - peak));
  }
  expect(error[1]!).toBeLessThan(0.3 * error[0]!);
}, 30000);

it('recovers the native Chrono fluid chain at three resolutions, with rotary inertias eliminated analytically', () => {
  expect(records).toHaveLength(153);
  // Eliminate each free speed with J(w'-w) = dt (T - D P').
  // It contributes prescribed displacement at the unloaded speed and
  // the additional conductance D² dt / J at its own port.
  let seen = 0;
  for (const [mode, hz] of [
    [0, 8000],
    [1, 8000],
    [1, 16000],
  ] as const)
    for (const sections of [4, 8, 16]) {
      const refs = records.filter((r) => r[0] === mode && r[1] === sections && r[2] === hz);
      const spec = { ...options, hose: { ...hose, sections, viscosity: mode ? 0.15 : 0 } };
      let state: HydraulicRailState = { spool: 0, pressure: 5e6 };
      let a = 100,
        b = 0;
      const k = hz / 1000;
      for (let i = 0; i < 32 * k; i++) {
        const freeA = a + (i < 4 * k ? 12 : i < 20 * k ? -48 : 30) / (0.003 * hz),
          freeB = b + (i < 16 * k ? -3 : 5) / (0.005 * hz);
        const machines = [
          drive('inlet', freeA, (U * U) / (0.003 * hz)),
          drive('rail', -freeB, (U * U) / (0.005 * hz)),
        ];
        const r = stepHydraulicNetwork(
          [],
          [],
          1 / hz,
          { options: spec, state, command: 0 },
          machines
        ).rail!;
        state = r.next;
        const m = r.hose!;
        a = freeA - (U * (m.inletPressure - 5e6)) / (0.003 * hz);
        b = freeB + (U * (state.pressure - 5e6)) / (0.005 * hz);
        const ref = refs.find((r) => r[3] === i + 1);
        if (!ref) continue;
        ++seen;
        const actual = [
          a,
          b,
          m.inletPressure,
          state.hose!.pressures[sections / 2]!,
          state.pressure,
          m.inletFlow,
          m.outletFlow,
          -U * (m.inletPressure - 5e6),
          U * (state.pressure - 5e6),
          m.storedEnergy,
          m.lossPower,
        ];
        const bound = [1e-6, 1e-6, 0.1, 0.1, 0.1, 1e-11, 1e-11, 1e-6, 1e-6, 1e-6, 1e-5];
        actual.forEach((x, j) => expect(Math.abs(x - ref[j + 4]!)).toBeLessThan(bound[j]!));
      }
    }
  expect(seen).toBe(153);
}, 30000);

it('couples both physical shafts across a travelling wave and replays a live checkpoint on Wasm', () => {
  const source = loadScenario(yaml, 'yaml');
  const s = loadScenario(serializeScenario(source.scenario));
  expect(s.scenario).toEqual(source.scenario);
  expect(s.hydraulicRail!.state.hose!.flows).toEqual(Array(8).fill(0));
  let replay;
  for (let i = 0; i < 32; i++) {
    if (i === 16) replay = restoreScenario(snapshotScenario(s));
    for (const target of replay ? [s, replay] : [s]) {
      applyTorque(target.world, target.bodies.get('input')!, [12]);
      applyTorque(target.world, target.bodies.get('output')!, [-3]);
    }
    const report = stepScenarioHydraulics(s, {}, dt, { railCommand: 0 });
    if (replay)
      expect(stepScenarioHydraulics(replay, {}, dt, { railCommand: 0, advance: wasm })).toEqual(
        report
      );
    const sample = records.find((r) => r[0] === 1 && r[1] === 8 && r[2] === 8000 && r[3] === i + 1);
    if (!sample) continue;
    const a = report.machines!.get('pump')!,
      b = report.machines!.get('motor')!;
    expect(Math.abs(sample[6]! - 5e6 - a.pressureDrop)).toBeLessThan(0.01);
    expect(Math.abs(sample[8]! - 5e6 - b.pressureDrop)).toBeLessThan(0.01);
    expect(Math.abs(sample[11]! - a.appliedTorque)).toBeLessThan(1e-7);
    expect(Math.abs(sample[12]! - b.appliedTorque)).toBeLessThan(1e-7);
  }
  expect(snapshotScenario(replay!)).toEqual(snapshotScenario(s));
  expect(source.scenario.hydraulicRail!.state.hose).toBeUndefined();
}, 30000);

it('delivers the downstream pressure to a cylinder and relief valve during a large implicit step', () => {
  const cylinder: HydraulicCircuit = {
    options: { supply: 2e7, tank: 5e6 },
    state: { pressures: [5e6, 5e6], spool: 0.8 },
    motion: { speed: 0, command: 0.8, stroke: 0 },
  };
  const spec = { ...options, relief: { crackingPressure: 1e6, conductance: 1e-10 } };
  const state = { pressure: 7e6, spool: 1 };
  const { rail: r, results } = stepHydraulicNetwork([cylinder], [], 0.001, {
    options: spec,
    state,
    command: 1,
  });
  const p = results[0]!.next.pressures[0]!;
  const drop = r!.next.pressure - p;
  const flow = (0.0004 * 0.8 * drop) / Math.sqrt(3.5e6 * Math.max(Math.abs(drop), 2e5));
  expect(r!.hose!.inletPressure).toBeGreaterThan(r!.next.pressure);
  expect(r!.demand).toBeCloseTo(flow, 14);
  expect(r!.reliefFlow).toBeGreaterThan(0);
  const c = 0.5 * hydraulicHoseProperties(hose).compliance + 0.0008 / 1e9;
  expect(c * r!.pressureRate).toBeCloseTo(r!.hose!.outletFlow - r!.demand - r!.reliefFlow, 14);
});

it('checks line geometry, ports, state dimensions and checkpoint completeness before publishing a step', () => {
  for (const bad of [
    { length: 0 },
    { diameter: 0 },
    { bulk: 0 },
    { sections: 0 },
    { sections: 0.5 },
    { sections: 65537 },
    { density: -1 },
    { viscosity: -0.01 },
    { inletVolume: -0.01 },
    { typo: 1 },
  ])
    expect(() => hydraulicHoseProperties({ ...hose, ...bad } as HydraulicHoseOptions)).toThrow();
  const s = loadScenario(yaml, 'yaml');
  const auth = s.scenario.hydraulicMachines![0]!;
  expect(() =>
    loadScenario(JSON.stringify({ ...s.scenario, hydraulicMachines: [{ ...auth, port: 'left' }] }))
  ).toThrow(/port/);
  const rail = s.hydraulicRail!;
  const before = rail.state;
  rail.state = { pressure: 5e6, spool: 0 };
  expect(() => snapshotScenario(s)).toThrow(/hose/);
  rail.state = before;
  const mark = snapshotScenario(s);
  expect(() =>
    stepScenarioHydraulics(s, {}, dt, { railCommand: 0, maxIterations: 1, torqueTolerance: 1e-20 })
  ).toThrow();
  expect(snapshotScenario(s)).toEqual(mark);
  for (const bad of [
    { pressures: [1] },
    { flows: Array(8).fill(Infinity) },
    { flows: Array(9).fill(0) },
  ]) {
    const state = { ...before, hose: { ...before.hose!, ...bad } };
    expect(() => stepHydraulicNetwork([], [], dt, { options, state, command: 0 })).toThrow();
  }
});
