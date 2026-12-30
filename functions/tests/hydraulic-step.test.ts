import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  applyForce,
  checksum,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getHydraulicMotion,
  getLinearVelocity,
  getPosition,
  hydraulicResponse,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setBodyEnabled,
  setKinematicTarget,
  snapshotScenario,
  step,
  stepHydraulicActuator,
  stepHydraulicWorld,
  stepScenarioHydraulics,
  type HydraulicOptions,
  type HydraulicReliefValve,
} from '../src/index';
import offset from './fixtures/chrono-hydraulic-offset.json';
import native from './fixtures/chrono-hydraulic-coupled.json';
import vent from './fixtures/chrono-hydraulic-vent.json';

const yaml = readFileSync(new URL('../../examples/hydraulic-relief.yaml', import.meta.url), 'utf8');
const pump = { supply: 12e6, tank: 1e5 };
const wasm = createWasmStepper();
const state = { spool: 0, pressures: [3.3e6, 4.4e6] };
const command = (i: number, hz: number) => (i < hz / 100 ? 0.75 : i < (3 * hz) / 200 ? 0 : -0.5);

for (const ports of [2, 3]) {
  it(
    'matches a ChHydraulicActuator' + ports + ' on a 1000 kg carriage through closure and reversal',
    () => {
      const scene = loadScenario(yaml, 'yaml').scenario;
      const drive = scene.hydraulics![0]!;
      const source = serializeScenario({
        ...scene,
        hydraulics: [
          {
            ...drive,
            options: { ...pump, ...(ports === 3 && { throttle: { volume: 4.71e-5 } }) },
            state: ports === 2 ? state : { ...state, pressures: [...state.pressures, 0] },
          },
        ],
      });
      for (const hz of [1000, 2000, 4000])
        for (const advance of [step, wasm]) {
          const s = loadScenario(source, 'json');
          const body = s.bodies.get('carriage')!;
          let steps = 0;
          for (const row of native.filter((r) => r.hz === hz && r.ports === ports)) {
            let sample;
            while (steps < (hz * row.ms) / 1000) {
              const out = stepScenarioHydraulics(s, { ram: command(steps++, hz) }, 1 / hz, {
                advance,
              });
              expect(out.residual).toBeLessThanOrEqual(1e-7);
              expect(out.iterations).toBeLessThanOrEqual(2);
              sample = out.results.get('ram')!;
            }
            expect(s.world.steps).toBe(steps);
            expect(Math.abs(getPosition(s.world, body)[0]! - row.position)).toBeLessThan(1e-12);
            expect(Math.abs(getLinearVelocity(s.world, body)[0]! - row.speed)).toBeLessThan(2e-10);
            expect(Math.abs(sample!.force - row.force)).toBeLessThan(2e-5);
            expect(Math.abs(sample!.next.spool - row.spool)).toBeLessThan(2e-10);
            for (const [j, p] of sample!.next.pressures.entries())
              expect(Math.abs(p - row.pressures[j]!)).toBeLessThan(0.004);
          }
        }
    },
    30000
  );
}

it('converges to RK4 integration of the Chrono circuit with a separate pressure relief law', () => {
  const target = vent.at(-1)!;
  expect(Math.abs(target.heat - vent.at(-2)!.heat)).toBeLessThan(2e-7);
  let previous = [Infinity, Infinity, Infinity, Infinity, Infinity];
  for (const hz of [1000, 2000, 4000, 8000]) {
    const s = loadScenario(yaml, 'yaml');
    let heat = 0,
      piston = 0,
      rod = 0,
      final;
    for (let i = 0; i < (3 * hz) / 100; i++) {
      const { results } = stepScenarioHydraulics(s, { ram: command(i, hz) }, 1 / hz);
      final = results.get('ram')!;
      heat += final.reliefPower / hz;
      piston += final.reliefFlows[0]! / hz;
      rod += final.reliefFlows[1]! / hz;
    }
    const errors = [
      heat - target.heat,
      piston - target.discharge[0]!,
      rod - target.discharge[1]!,
      final!.stroke - target.stroke,
      final!.speed - target.speed,
    ].map(Math.abs);
    errors.forEach((e, k) => expect(e).toBeLessThan(0.6 * previous[k]!));
    previous = errors;
  }
  expect(previous[0]!).toBeLessThan(0.285);
  expect(previous[3]!).toBeLessThan(7e-7);
}, 30000);

it('opens each relief above the tank differential and solves the active branch implicitly', () => {
  const piston = { crackingPressure: 4.9e6, conductance: 2.5e-10 };
  const options = { ...pump, relief: { piston } };
  const motion = { stroke: 0, speed: 0, command: 0 };
  const initial = { spool: 0, pressures: [6e6, 6e6] };
  const response = hydraulicResponse(options, initial, motion);
  expect(response.reliefFlows).toEqual([0.00025, 0]);
  expect(response.reliefPower).toBeCloseTo(1475, 10);
  const A = (Math.PI * 0.08 ** 2) / 4;
  const compliance = A * 0.15 * (1 / 1.5e9 + 1 / 3.15e10) + 3.14e-5 * (1 / 1.5e9 + 1 / 1.5e8);
  for (const dt of [0.001, 1, 10]) {
    const { next } = stepHydraulicActuator(options, initial, motion, dt);
    const expected = 5e6 + 1e6 / (1 + (dt * piston.conductance) / compliance);
    expect(next.pressures[0]).toBeCloseTo(expected, 7);
    expect(next.pressures[1]).toBe(initial.pressures[1]);
  }
  for (const p of [-1e5, 4.9e6, 5e6]) {
    const init = { spool: 0, pressures: [p, p] };
    expect(stepHydraulicActuator(options, init, motion, 2).next).toEqual(init);
  }
  // Initially shut, forced open within the step by a directional port.
  for (const spool of [-1, 1]) {
    const o = { ...pump, relief: { piston, rod: piston }, throttle: { volume: 4.71e-5 } };
    const init = { spool, pressures: [4.9e6, 4.9e6, 0] },
      drive = { ...motion, command: spool },
      dt = 0.01;
    const { next } = stepHydraulicActuator(o, init, drive, dt);
    const end = hydraulicResponse(o, next, drive);
    expect(end.reliefFlows[spool > 0 ? 0 : 1]).toBeGreaterThan(0);
    expect(end.reliefFlows[spool > 0 ? 1 : 0]).toBe(0);
    next.pressures.forEach((p, i) =>
      expect(Math.abs(p - init.pressures[i]! - dt * end.pressureRates[i]!)).toBeLessThan(0.0001)
    );
  }
});

it('balances impulse and discrete energy for two stiff cylinders sharing a 2D carriage', () => {
  const dt = 0.01,
    mass = 10,
    load = 500,
    v0 = 0.1;
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const bodyA = addBody(w, { type: 'static' });
  const bodyB = addBody(w, {
    type: 'dynamic',
    mass,
    inertia: [1],
    position: [0.5, 0],
    linearVelocity: [v0, 0],
  });
  applyForce(w, bodyB, [load, 0]);
  const attachment = { bodyA, bodyB, anchorA: [0, 0], anchorB: [0, 0], referenceLength: 0.5 };
  const damping = 1e5,
    area = (Math.PI * 0.08 ** 2) / 4;
  const drives = [6e6, 7e6].map((p) => ({
    attachment,
    options: {
      ...pump,
      rod: 0,
      damping,
      relief: { piston: { crackingPressure: 4.9e6, conductance: 1e-10 } },
    },
    state: { spool: 0, pressures: [p, 3e6] },
    command: 0,
  }));
  const { results, residual } = stepHydraulicWorld(w, drives, dt);
  const v = getLinearVelocity(w, bodyB)[0]!;
  expect(residual).toBeLessThan(1e-7);
  expect(Math.abs(v)).toBeLessThan(v0);
  expect(results[0]!.speed).toBe(results[1]!.speed);
  expect(results[0]!.force).not.toBe(results[1]!.force);
  expect(mass * (v - v0)).toBeCloseTo(dt * (load + results[0]!.force + results[1]!.force), 7);
  // End-compliance metric for the backward Euler increment. Stored energy
  // uses the same compliance on both sides of this single step.
  let balance = 0.5 * mass * (v * v - v0 * v0 + (v - v0) ** 2) - dt * load * v;
  for (const [i, r] of results.entries()) {
    balance += dt * (damping * v * v + r.reliefPower);
    for (const [j, p] of r.next.pressures.entries()) {
      const volume = area * (0.15 + (j === 0 ? 1 : -1) * r.stroke),
        hose = j === 0 ? 3.14e-5 : 7.85e-5;
      const c = volume * (1 / 1.5e9 + 1 / 3.15e10) + hose * (1 / 1.5e9 + 1 / 1.5e8);
      const p0 = drives[i]!.state.pressures[j]!;
      balance += 0.5 * c * ((p - pump.tank) ** 2 - (p0 - pump.tank) ** 2 + (p - p0) ** 2);
    }
  }
  expect(Math.abs(balance)).toBeLessThan(1e-8);
  expect(w.steps).toBe(1);
});

function offsetPair(dims: 2 | 3) {
  const vec = (x: number, y: number) => [x, y, 0].slice(0, dims);
  const w = createWorld({ dims, gravity: vec(0, 0) });
  const make = (x: number, mass: number) =>
    addBody(w, {
      type: 'dynamic',
      mass,
      inertia: dims === 2 ? [100] : [100, 100, 100],
      position: vec(x, 0),
    });
  const bodyA = make(0, 1000),
    bodyB = make(0.5, 2000);
  const attachment = {
    bodyA,
    bodyB,
    anchorA: vec(0, 0.2),
    anchorB: vec(0, -0.1),
    referenceLength: Math.hypot(0.5, 0.3),
  };
  return { w, bodyA, bodyB, attachment };
}

it('converges to Chrono measurements for two free bodies with rotating offset pins', () => {
  for (const dims of [2, 3] as const) {
    let priorError = Infinity;
    for (const hz of [1000, 2000, 4000]) {
      const { w, bodyA, bodyB, attachment } = offsetPair(dims);
      const drive = { attachment, state, options: pump, command: 0.75 };
      let frames = 0,
        error = 0;
      for (const row of offset.filter((r) => r.hz === hz)) {
        let sample;
        while (frames < (hz * row.ms) / 1000) {
          drive.command = command(frames++, hz);
          sample = stepHydraulicWorld(w, [drive], 1 / hz, { advance: dims === 2 ? step : wasm })
            .results[0]!;
          drive.state = sample.next;
        }
        for (const [i, body] of [bodyA, bodyB].entries()) {
          getPosition(w, body)
            .slice(0, 2)
            .forEach((x, k) => expect(Math.abs(x - row.positions[2 * i + k]!)).toBeLessThan(5e-9));
          expect(Math.abs(getAngularVelocity(w, body).at(-1)! - row.spins[i]!)).toBeLessThan(8e-7);
        }
        drive.state.pressures.forEach((p, i) =>
          expect(Math.abs(p - row.pressures[i]!)).toBeLessThan(3.5)
        );
        error = Math.max(error, Math.abs(sample!.force - row.force));
      }
      expect(error).toBeLessThan(0.04);
      expect(error).toBeLessThan(0.7 * priorError);
      priorError = error;
    }
  }
}, 30000);

for (const dims of [2, 3] as const)
  it('preserves off-centre pin reactions and angular momentum in ' + dims + 'D', () => {
    const { w, bodyA, bodyB, attachment } = offsetPair(dims);
    const dt = 0.001;
    const drive = {
      attachment,
      state: { ...state, pressures: [6e6, 2e6] },
      options: pump,
      command: 1,
    };
    const result = stepHydraulicWorld(w, [drive], dt, { advance: wasm }).results[0]!;
    const a = getLinearVelocity(w, bodyA),
      b = getLinearVelocity(w, bodyB);
    for (let k = 0; k < dims; k++) {
      expect(1000 * a[k]! + 2000 * b[k]!).toBeCloseTo(0, 11);
      expect(2000 * b[k]!).toBeCloseTo(dt * result.forceOnB[k]!, 10);
    }
    const spin = (body: typeof bodyA) => getAngularVelocity(w, body).at(-1)!;
    expect(100 * (spin(bodyA) + spin(bodyB)) + 0.5 * 2000 * b[1]!).toBeCloseTo(0, 9);
    const end = getHydraulicMotion(w, attachment);
    expect(result.terminalSpeed).toBe(end.speed);
    expect(result.speed * dt).toBeCloseTo(end.stroke, 12);
    expect(result.next.spool).toBeGreaterThan(0);
  });

it('resolves a blocked ram against an ordinary rigid contact once', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const bodyA = addBody(w, { type: 'static' }),
    bodyB = addBody(w, { type: 'dynamic', position: [0.5, 0] }),
    stop = addBody(w, { type: 'static', position: [1, 0] });
  const shape = { type: 'circle' as const, radius: 0.25 };
  addCollider(w, bodyB, { shape, density: 1000 });
  addCollider(w, stop, { shape, density: 1 });
  const attachment = { bodyA, bodyB, anchorA: [0, 0], anchorB: [0, 0], referenceLength: 0.5 };
  const driven = { ...state, pressures: [7e6, 2e6] };
  const out = stepHydraulicWorld(
    w,
    [{ attachment, state: driven, options: pump, command: 0 }],
    0.001
  );
  expect(out.results[0]!.force).toBeGreaterThan(20000);
  expect(out.results[0]!.speed).toBeCloseTo(0, 10);
  expect(out.results[0]!.next.pressures[0]).toBeCloseTo(7e6, 6);
  expect(w.events.filter((e) => e.type === 'contactBegin')).toHaveLength(1);
  expect(w.steps).toBe(1);
});

it('uses actual prescribed pin travel and preserves the target after an infeasible stroke', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const bodyA = addBody(w, { type: 'static' }),
    bodyB = addBody(w, { type: 'kinematic-position', position: [0.5, 0] });
  const attachment = { bodyA, bodyB, anchorA: [0, 0], anchorB: [0, 0], referenceLength: 0.5 };
  const drive = { attachment, options: pump, state, command: 0 };
  setKinematicTarget(w, bodyB, [0.8, 0]);
  const before = checksum(w);
  expect(() => stepHydraulicWorld(w, [drive], 0.01)).toThrow(/travel/);
  expect(checksum(w)).toBe(before);
  expect(w.targets!.has(bodyB)).toBe(true);
  // An end pose with the original separation can hide full compression.
  setKinematicTarget(w, bodyB, [-0.5, 0]);
  expect(() => stepHydraulicWorld(w, [drive], 0.01)).toThrow(/travel/);
  setKinematicTarget(w, bodyB, [0.5001, 0]);
  const { results } = stepHydraulicWorld(w, [drive], 0.01);
  expect(results[0]!.speed).toBeCloseTo(0.01, 12);
  expect(results[0]!.terminalSpeed).toBe(0);
  expect(results[0]!.next.pressures[0]!).toBeLessThan(state.pressures[0]!);
  expect(w.targets?.size ?? 0).toBe(0);
});

it('restores named relief valves across formats, backend switches and rejected steps', () => {
  const s = loadScenario(yaml, 'yaml'),
    b = s.bodies.get('carriage')!;
  applyForce(s.world, b, [375, 0, 0]);
  const snapshot = snapshotScenario(s);
  const calls = () =>
    stepScenarioHydraulics(s, { ram: 0.75 }, 0.001, { maxIterations: 1, forceTolerance: 1e-14 });
  expect(calls).toThrow(/iteration/);
  expect(() => stepScenarioHydraulics(s, {}, 0.001)).toThrow(/missing/);
  expect(() => stepScenarioHydraulics(s, { ram: 0, other: 0.2 }, 0.001)).toThrow();
  expect(() => stepScenarioHydraulics(s, { ram: NaN }, 0.001)).toThrow();
  expect(() => stepScenarioHydraulics(s, { ram: 0 }, 0.001, { advance: () => {} })).toThrow(
    /synchronous/
  );
  expect(snapshotScenario(s)).toEqual(snapshot);
  for (let i = 0; i < 9; i++) stepScenarioHydraulics(s, { ram: 0.75 }, 0.001);
  const t = restoreScenario(snapshotScenario(s));
  expect(t.hydraulics.get('ram')!.options.relief).toEqual(s.hydraulics.get('ram')!.options.relief);
  expect(loadScenario(serializeScenario(t.scenario), 'json').scenario).toEqual(s.scenario);
  for (let i = 9; i < 30; i++) {
    const commands = { ram: command(i, 1000) };
    expect(stepScenarioHydraulics(s, commands, 0.001)).toEqual(
      stepScenarioHydraulics(t, commands, 0.001, { advance: wasm })
    );
  }
  expect(snapshotScenario(s)).toEqual(snapshotScenario(t));
  setBodyEnabled(s.world, b, false);
  expect(() => stepScenarioHydraulics(s, { ram: 0 }, 0.001)).toThrow(/disabled/);
}, 15000);

it('rejects invalid pressure relief and solver configurations', () => {
  const motion = { stroke: 0, speed: 0, command: 0 };
  const valve: HydraulicReliefValve = { crackingPressure: 2e6, conductance: 1e-10 };
  for (const relief of [
    {},
    { piston: { ...valve, conductance: 0 } },
    { rod: { ...valve, crackingPressure: -1 } },
    { piston: { ...valve, conductance: Infinity } },
  ]) {
    const settings: HydraulicOptions = { ...pump, relief };
    expect(() => hydraulicResponse(settings, state, motion)).toThrow(/relief/);
  }
  const s = loadScenario(yaml, 'yaml');
  for (const opts of [
    { maxIterations: 0 },
    { forceTolerance: NaN },
    { forceTolerance: 0 },
    { maxIterations: 2.5 },
  ])
    expect(() => stepScenarioHydraulics(s, { ram: 0 }, 0.01, opts)).toThrow();
  expect(() => stepHydraulicWorld(s.world, [], 0.01)).toThrow();
});
