import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  applyForce,
  applyScenarioHydraulic,
  createWasmStepper,
  loadScenario,
  restoreScenario,
  serializeScenario,
  snapshotScenario,
  stepHydraulicNetwork,
  stepHydraulicWorld,
  stepScenarioHydraulics,
  type HydraulicCircuit,
  type HydraulicRailDrive,
  type HydraulicRailReport,
} from '../src/index';

const read = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8');
const example = read('../../examples/hydraulic-rail.json');
const rows = read('./fixtures/chrono-hydraulic-rail.csv')
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(',').map(Number));
const wasm = createWasmStepper();
const source = { supply: 12e6, tank: 1e5 };
const config = { volume: 4e-4, bulk: 2.5e8, frequency: 55, ratedFlow: 6e-4 };
const C = config.volume / config.bulk;
const dt = 0.001;
function circuit(command = 0, spool = 0): HydraulicCircuit {
  return {
    options: source,
    state: { spool, pressures: [6468750, 8e6] },
    motion: { command, stroke: 0, speed: 0 },
  };
}
function rail(command: number, spool = 0, pressure = 8e6): HydraulicRailDrive {
  return { options: config, state: { spool, pressure }, command };
}

function balance(before: number, r: HydraulicRailReport, h: number) {
  const p = r.next.pressure - source.tank,
    q = before - source.tank;
  expect(Math.abs(r.pressureRate * h - (p - q))).toBeLessThan(1e-5);
  expect(r.demand).toBeCloseTo(
    r.demandFlows.reduce((x, y) => x + y, 0),
    14
  );
  expect(r.reliefPower).toBeGreaterThanOrEqual(0);
  expect(r.valvePower).toBeGreaterThanOrEqual(0);
  const stored = 0.5 * C * (p * p - q * q),
    discretization = 0.5 * C * (p - q) ** 2;
  const work = h * (r.pumpPower - r.deliveryPower - r.valvePower - r.reliefPower);
  expect(Math.abs(work - stored - discretization)).toBeLessThan(1e-9);
}

it('balances signed inlet and drain flow, pressure storage, deadband and reverse pump work', () => {
  for (const command of [-2, -0.4, 0.5, 2]) {
    const head = command < 0 ? source.tank : source.supply;
    for (const dp of [-1e5, 1e5]) {
      const drive = rail(command, 0, head + dp);
      const { rail: r, links } = stepHydraulicNetwork([circuit()], [], dt, drive);
      const s = Math.max(-1, Math.min(1, command)) * (1 - 1 / (1 + dt * 2 * Math.PI * 55));
      const conductance = (config.ratedFlow * Math.abs(s)) / Math.sqrt(3.5e6 * 2e5);
      expect(links).toEqual([]);
      expect(r!.next.spool).toBeCloseTo(s, 13);
      expect(r!.next.pressure).toBeCloseTo(head + dp / (1 + (conductance * dt) / C), 7);
      expect(r!.flow).toBeCloseTo(conductance * (head - r!.next.pressure), 14);
      expect(r!.demand).toBeCloseTo(0, 14);
      if (command < 0) expect(r!.pumpPower).toBeCloseTo(0, 11);
      if (command > 0 && dp > 0) expect(r!.pumpPower).toBeLessThan(0);
      balance(head + dp, r!, dt);
    }
  }
  const d = rail(0.2);
  const r = stepHydraulicNetwork([circuit()], [], dt, {
    ...d,
    options: { ...config, deadZone: 0.1, spoolIntegration: 'exact' },
  }).rail!;
  expect(r.next.spool).toBeCloseTo(0.2 * (1 - Math.exp(-dt * 2 * Math.PI * 55)), 14);
  expect(r.next.pressure).toBe(d.state.pressure);
  expect(r.flow).toBeCloseTo(0, 14);
});

it('integrates pump and drain exposure on opposite sides of a spool reversal with deadband', () => {
  const dead = 0.2;
  const end = 2,
    h = end / (2 * Math.PI * 55);
  const high = Math.log(2 / (1 + dead)),
    low = Math.log(2 / (1 - dead));
  // x(t) = 2 exp(-t) - 1 in time constants. Integrate the positive gate
  // until x=dead, and the negative gate from x=-dead to the end.
  const first = (2 * (1 - Math.exp(-high)) - high) / end;
  const last = (end - low + 2 * (Math.exp(-end) - Math.exp(-low))) / end;
  const conductance = config.ratedFlow / Math.sqrt(3.5e6 * 2e5);
  const supply = 2.5e5,
    tank = 1e5;
  for (const sign of [1, -1]) {
    const start = rail(-sign, sign, 1.5e5);
    const result = stepHydraulicNetwork([{ ...circuit(), options: { supply, tank } }], [], h, {
      ...start,
      options: { ...config, deadZone: dead, spoolIntegration: 'average' },
    }).rail!;
    const pump = (sign > 0 ? first : last) * conductance;
    const drain = (sign > 0 ? last : first) * conductance;
    const p =
      (C * start.state.pressure + h * (supply * pump + tank * drain)) / (C + h * (pump + drain));
    expect(result.next.spool).toBeCloseTo(sign * (2 * Math.exp(-end) - 1), 13);
    expect(result.next.pressure).toBeCloseTo(p, 7);
    expect(result.pumpFlow).toBeGreaterThan(0);
    expect(result.drainFlow).toBeGreaterThan(0);
    expect(result.pumpFlow).toBeCloseTo(pump * (supply - p), 14);
    expect(result.drainFlow).toBeCloseTo(drain * (p - tank), 14);
    balance(start.state.pressure, result, h);
  }
});

it('matches the native RK4 spool at both reversals even on millisecond steps', () => {
  let state = rail(0).state;
  for (let ms = 0; ms < 48; ms++) {
    const command = ms < 12 ? 0.85 : ms < 20 ? 0 : ms < 28 ? -0.6 : ms < 44 ? 1 : 0;
    state = stepHydraulicNetwork([circuit()], [], dt, {
      state,
      command,
      options: { ...config, spoolIntegration: 'average' },
    }).rail!.next;
    if ((ms + 1) % 4 === 0) {
      const ref = rows.find((r) => r[0] === 0 && r[1] === 256000 && r[2] === ms + 1)!;
      expect(Math.abs(state.spool - ref[3]!)).toBeLessThan(1e-12);
    }
  }
});

it('shares a single pressure between both supply ports, includes regeneration and avoids double counting cross-link flows', () => {
  const right = circuit(-0.75, -0.8);
  const left: HydraulicCircuit = {
    ...circuit(0.5, 0.5),
    options: { ...source, throttle: { volume: 4.71e-5 } },
    state: { spool: 0.5, pressures: [1e7, 6e6, 7e6] },
  };
  const drive = rail(0);
  const target = stepHydraulicNetwork(
    [left, right],
    [
      {
        driveA: 0,
        chamberA: 'piston',
        driveB: 1,
        chamberB: 'rod',
        diameter: 0.002,
      },
    ],
    dt,
    drive
  );
  const r = target.rail!,
    a = target.results[0]!,
    b = target.results[1]!;
  expect(target.links).toHaveLength(1);
  expect(r.demandFlows[0]!).toBeLessThan(0);
  expect(r.demandFlows[0]!).toBeCloseTo(a.flows[0]!, 14);
  expect(r.demandFlows[1]!).toBeCloseTo(-b.flows[1]!, 14);
  expect(r.next.pressure).toBeGreaterThan(8e6);
  expect(r.flow).toBeCloseTo(0, 14);
  expect(a.linkInflows).toEqual([-target.links[0]!.flow, 0]);
  expect(b.linkInflows).toEqual([0, target.links[0]!.flow]);
  for (const [j, output] of target.results.entries()) {
    const p = [left, right][j]!.state.pressures;
    for (const [k, v] of output.next.pressures.entries())
      expect(Math.abs(v - p[k]! - dt * output.pressureRates[k]!)).toBeLessThan(0.00001);
  }
  balance(8e6, r, dt);
});

it('tracks a native valve reversal with two loaded struts and relief, replaying a YAML checkpoint on Wasm', () => {
  const input = loadScenario(example);
  const s = loadScenario(serializeScenario(input.scenario, 'yaml'), 'yaml');
  expect(s.scenario).toEqual(input.scenario);
  let replay,
    heat = 0;
  for (let i = 0; i < 28; i++) {
    const commands = { L: i < 12 ? 0.75 : -0.55, R: i < 8 ? 0 : i < 24 ? 0.8 : -0.65 };
    const railCommand = i < 12 ? 0.85 : i < 20 ? 0 : -0.6;
    const initial = s.hydraulicRail!.state.pressure;
    if (i === 24) replay = restoreScenario(snapshotScenario(s));
    const out = stepScenarioHydraulics(s, commands, dt, { railCommand });
    if (replay)
      expect(stepScenarioHydraulics(replay, commands, dt, { railCommand, advance: wasm })).toEqual(
        out
      );
    const supply = out.rail!;
    balance(initial, supply, dt);
    heat += dt * (supply.valvePower + supply.reliefPower);
    expect(s.hydraulicRail!.state).toEqual(supply.next);
    if ((i + 1) % 4) continue;
    const r = rows.find((x) => x[0] === 2 && x[1] === 1000 && x[2] === i + 1)!;
    expect(supply.next.spool).toBeCloseTo(r[3]!, 9);
    expect(Math.abs(supply.next.pressure - r[4]!)).toBeLessThan(0.001);
    expect(supply.flow).toBeCloseTo(r[5]!, 12);
    expect(supply.demand).toBeCloseTo(r[6]!, 12);
    expect(supply.reliefFlow).toBeCloseTo(r[7]!, 12);
    expect(heat).toBeCloseTo(r[12]!, 7);
    for (const [j, b] of [...out.results.values()].entries()) {
      const k = 13 + j * 6;
      expect(Math.abs(b.stroke - r[k]!)).toBeLessThan(1e-12);
      expect(Math.abs(b.speed - r[k + 1]!)).toBeLessThan(1e-10);
      expect(b.next.spool).toBeCloseTo(r[k + 2]!, 9);
      expect(Math.abs(b.next.pressures[0]! - r[k + 3]!)).toBeLessThan(0.001);
      expect(Math.abs(b.next.pressures[1]! - r[k + 4]!)).toBeLessThan(0.001);
      expect(Math.abs(b.force - r[k + 5]!)).toBeLessThan(1e-5);
    }
    if (i === 7) expect(supply.reliefFlow).toBeGreaterThan(0);
    if (i === 27) {
      expect(supply.flow).toBeLessThan(0);
      expect(supply.demand).toBeLessThan(0);
      expect(supply.reliefFlow).toBe(0);
    }
  }
  expect(snapshotScenario(s)).toEqual(snapshotScenario(replay!));
  expect(s.scenario.hydraulicRail!.state).toEqual(input.hydraulicRail!.state);
}, 30000);

it('checks oil volume closure and convergence of the independent Chrono pressure rail controls', () => {
  expect(rows).toHaveLength(144);
  for (const r of rows) {
    const delta = C * (r[4]! - 8e6);
    expect(Math.abs(delta - r[8]! + r[9]! + r[10]!)).toBeLessThan(1e-13);
    expect(r[11]!).toBeGreaterThanOrEqual(0);
  }
  for (const mode of [0, 1, 2]) {
    const heat = (hz: number) =>
      rows.find((r) => r[0] === mode && r[1] === hz && r[2] === 48)![12]!;
    expect(Math.abs(heat(128000) - heat(256000))).toBeLessThan(4e-6);
    expect(Math.abs(heat(4000) - heat(256000))).toBeLessThan(
      0.31 * Math.abs(heat(1000) - heat(256000))
    );
  }
});

it('validates the source, command and rail state and rolls back the full mechanical and fluid trial', () => {
  const scene = loadScenario(example);
  const before = scene.hydraulicRail!;
  const commands = { L: 0.65, R: 0.35 };
  applyForce(scene.world, scene.bodies.get('left')!, [0, 1200, 0]);
  const mark = snapshotScenario(scene);
  expect(() => applyScenarioHydraulic(scene, 'R', 0.25, dt)).toThrow(/rail/);
  expect(() => stepScenarioHydraulics(scene, commands, dt)).toThrow(/rail/);
  expect(() => stepScenarioHydraulics(scene, commands, dt, { railCommand: NaN })).toThrow(/rail/);
  expect(() =>
    stepScenarioHydraulics(scene, commands, dt, {
      railCommand: 1,
      maxIterations: 1,
      forceTolerance: 1e-16,
    })
  ).toThrow();
  expect(snapshotScenario(scene)).toEqual(mark);
  const old = before.state;
  before.state = { ...old, spool: 2 };
  expect(() => snapshotScenario(scene)).toThrow(/spool/);
  before.state = old;
  const drives = [...scene.hydraulics.values()].map((d) => ({ ...d, command: 1 }));
  const bad = { ...drives[0]!, options: { ...source, supply: 9e6 } };
  expect(() => stepHydraulicWorld(scene.world, [bad, drives[1]!], dt, { rail: rail(0.5) })).toThrow(
    /share/
  );
  expect(snapshotScenario(scene)).toEqual(mark);
  for (const invalid of [
    { ...before, options: { ...config, volume: 0 } },
    { ...before, options: { ...config, bulk: -1 } },
    { ...before, options: { ...config, frequency: 0 } },
    { ...before, options: { ...config, spoolIntegration: 'unknown' } },
    { ...before, options: { ...config, deadZone: 1 } },
    { ...before, options: { ...config, leak: 0.1 } },
    { ...before, state: { spool: 1.1, pressure: 1 } },
    { ...before, state: { spool: 0 } },
  ])
    expect(() =>
      loadScenario(JSON.stringify({ ...scene.scenario, hydraulicRail: invalid }))
    ).toThrow();
  const { hydraulicRail: _, ...without } = scene.scenario;
  const legacy = loadScenario(serializeScenario(without));
  expect(() => stepScenarioHydraulics(legacy, commands, dt, { railCommand: 0 })).toThrow(/rail/);
  expect(restoreScenario(snapshotScenario(legacy)).hydraulicRail).toBeUndefined();
  expect(() =>
    loadScenario(JSON.stringify({ ...scene.scenario, hydraulics: [], hydraulicLinks: [] }))
  ).toThrow(/cylinder/);
});
