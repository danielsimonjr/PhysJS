import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  applyHydraulicActuator,
  applyScenarioHydraulic,
  checksum,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  loadScenario,
  serializeScenario,
  snapshotScenario,
  restoreScenario,
  setBodyEnabled,
  setLinearVelocity,
  step,
  hydraulicResponse,
  stepHydraulicActuator,
  type HydraulicState,
} from '../src/index';
import measured from './fixtures/chrono-hydraulic-motion.json';
import native from './fixtures/chrono-hydraulic.json';
const pump = { supply: 12e6, tank: 1e5 };
function near(x: number, y: number) {
  expect(Math.abs(x - y)).toBeLessThan(1e-11 * Math.max(Math.abs(y), 1e-5));
}
for (const count of [2, 3]) {
  it('matches Chrono 10 forces, spool, valve flows and ' + count + ' pressure rates', () => {
    const options = { ...pump, ...(count === 3 && { throttle: { volume: 4.71e-5 } }) };
    for (const row of native.filter((r) => r.ports === count)) {
      const { spool, pressures, command, stroke, speed } = row;
      const out = hydraulicResponse(options, { spool, pressures }, { command, stroke, speed });
      near(out.force, row.force);
      near(out.spoolRate, row.spoolRate);
      row.valveFlows.forEach((q, i) => near(out.flows[i]!, q));
      row.pressureRates.forEach((rate, i) => near(out.pressureRates[i]!, rate));
    }
  });
}

const still = { stroke: 0, speed: 0, command: 0.75 };
const initial = { spool: 0, pressures: [3.3e6, 4.4e6] };
it('converges to independent RK4 integration of the two Chrono actuators', () => {
  for (const third of [false, true]) {
    const options = {
      ...pump,
      spoolIntegration: 'exact' as const,
      ...(third && { throttle: { volume: 4.71e-5 } }),
    };
    let forceError = Infinity,
      pressureError = Infinity;
    for (const hz of [1000, 4000, 16000, 64000]) {
      let state = third ? { spool: 0, pressures: [...initial.pressures, 0] } : initial;
      for (let i = 0; i < hz / 100; i++)
        state = stepHydraulicActuator(options, state, still, 1 / hz).next;
      near(state.spool, 0.66682404122684);
      const target = [6624490.758374321, 2649511.128508284, 6697858.904717434];
      const force = Math.abs(hydraulicResponse(options, state, still).force - 22529.55532380355);
      const pressure = Math.max(...state.pressures.map((p, i) => Math.abs(p - target[i]!)));
      expect(force).toBeLessThan(0.3 * forceError);
      expect(pressure).toBeLessThan(0.3 * pressureError);
      forceError = force;
      pressureError = pressure;
    }
    expect(pressureError).toBeLessThan(2800);
    expect(forceError).toBeLessThan(20);
  }
});

it('balances implicit chamber flows through both valve directions and at a closed spool', () => {
  for (const value of [-1, -0.2, 0, 0.4, 1])
    for (const dt of [1e-5, 0.005, 1]) {
      const motion = { stroke: 0.02, speed: 0, command: value };
      const state = { spool: value, pressures: [12.05e6, 99000, 4000] };
      const options = { ...pump, throttle: { volume: 4.71e-5 } };
      const { next } = stepHydraulicActuator(options, state, motion, dt);
      const { pressureRates } = hydraulicResponse(options, next, motion);
      next.pressures.forEach((p, i) =>
        expect(Math.abs(p - state.pressures[i]! - dt * pressureRates[i]!)).toBeLessThan(0.001)
      );
      if (value === 0) expect(next.pressures.slice(0, 2)).toEqual(state.pressures.slice(0, 2));
    }
});
const wasm = createWasmStepper();
for (const dims of [2, 3] as const)
  it('applies opposed off-axis piston loads in ' + dims + 'D without changing momentum', () => {
    const vec = (x: number, y: number) => [x, y, 0].slice(0, dims);
    const w = createWorld({ dims, gravity: vec(0, 0) });
    const body = (x: number) =>
      addBody(w, {
        type: 'dynamic',
        position: vec(x, 0),
        mass: 2,
        inertia: dims === 2 ? [3] : [3, 3, 3],
      });
    const bodyA = body(0),
      bodyB = body(0.5);
    const pins = { bodyA, bodyB, anchorA: vec(0, 0.2), anchorB: vec(0, 0.2), referenceLength: 0.5 };
    const dt = 1e-5;
    const { force } = applyHydraulicActuator(w, pins, pump, initial, 0, dt);
    wasm(w, dt);
    for (const [h, direction] of [
      [bodyA, -1],
      [bodyB, 1],
    ] as const) {
      near(getLinearVelocity(w, h)[0]!, (direction * force * dt) / 2);
      near(getAngularVelocity(w, h).at(-1)!, (-0.2 * direction * force * dt) / 3);
    }
    const speed = 2 * force * dt * (1 / 2 + 0.2 ** 2 / 3);
    expect(applyHydraulicActuator(w, pins, pump, initial, 0, dt).speed).toBeCloseTo(speed, 7);
    setBodyEnabled(w, bodyA, false);
    const old = checksum(w);
    expect(() => applyHydraulicActuator(w, pins, pump, initial, 0, dt)).toThrow(/disabled/);
    expect(checksum(w)).toBe(old);
  });
it('recovers closed-chamber pressure after an equal extension and return', () => {
  const options = { ...pump, cavitation: { vaporPressure: 2000, airFraction: 0 } };
  const state = { spool: 0, pressures: [1e7, 1e7] };
  const dt = 0.001;
  const speed = 0.1;
  const startLength = 0.5;
  const applyAt = (length: number, velocity: number, current: HydraulicState) => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const bodyA = addBody(world, { type: 'static', position: [0, 0] });
    const bodyB = addBody(world, { type: 'dynamic', position: [length, 0], mass: 1, inertia: [1] });
    setLinearVelocity(world, bodyB, [velocity, 0]);
    const attachment = {
      bodyA,
      bodyB,
      anchorA: [0, 0],
      anchorB: [0, 0],
      referenceLength: startLength,
    };
    return applyHydraulicActuator(world, attachment, options, current, 0, dt);
  };
  const extension = applyAt(startLength, speed, state);
  expect(extension.force).toBe(
    hydraulicResponse(options, state, { stroke: 0, speed, command: 0 }).force
  );
  const contraction = applyAt(startLength + dt * speed, -speed, extension.next);
  for (const pressure of contraction.next.pressures)
    expect(Math.abs(pressure - 1e7)).toBeLessThan(0.001);
});

const yaml = readFileSync(new URL('../../examples/hydraulic-ram.yaml', import.meta.url), 'utf8');
it('retains named hydraulic state through JSON, YAML, and checkpoint restart', () => {
  const document = loadScenario(yaml, 'yaml').scenario;
  const a = loadScenario(serializeScenario(document), 'json');
  const dt = 0.0001;
  for (let i = 0; i < 180; i++) {
    applyScenarioHydraulic(a, 'ram', 0.75, dt);
    step(a.world, dt);
  }
  const x = getPosition(a.world, a.bodies.get('carriage')!)[0]!;
  expect(x).toBeGreaterThan(0.5001);
  const b = restoreScenario(snapshotScenario(a));
  for (let i = 0; i < 220; i++) {
    const command = i < 100 ? 0 : -1;
    expect(applyScenarioHydraulic(a, 'ram', command, dt)).toEqual(
      applyScenarioHydraulic(b, 'ram', command, dt)
    );
    step(a.world, dt);
    wasm(b.world, dt);
  }
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
  expect(a.scenario.hydraulics![0]!.state.spool).toBe(0);
  expect(a.hydraulics.get('ram')!.state.spool).toBeLessThan(-0.8);
  expect(() => applyScenarioHydraulic(a, 'missing', 1, dt)).toThrow();
  expect(() =>
    loadScenario(
      yaml.replace('bodyB: carriage\n    anchorA: [0, 0]', 'bodyB: wall\n    anchorA: [0, 0]'),
      'yaml'
    )
  ).toThrow();
  a.hydraulics.get('ram')!.state = { ...initial, spool: 2 };
  expect(() => snapshotScenario(a)).toThrow();
}, 30000);
it('rejects invalid cylinder, hose, valve and chamber data before advancing', () => {
  for (const variation of [
    { supply: pump.tank },
    { rod: 0.08 },
    { damping: -1 },
    { frequency: 0 },
    { deadZone: 1 },
    { cushion: [0.15, 0, 0] },
    { bulk: [1, 2] },
    { hoses: [0, -1] },
    { lengths: [0, 0] },
    { throttle: { volume: 0 } },
    { ratedPressure: Infinity },
    { transition: NaN },
  ]) {
    expect(() => hydraulicResponse({ ...pump, ...variation }, initial, still)).toThrow();
  }
  for (const stroke of [-0.15, 0.15, Infinity])
    expect(() => hydraulicResponse(pump, initial, { ...still, stroke })).toThrow();
  expect(() => stepHydraulicActuator(pump, initial, still, 0)).toThrow();
  expect(() => stepHydraulicActuator(pump, initial, still, NaN)).toThrow();
});

it('reproduces fully implicit Chrono system pressure and force trajectories', () => {
  for (const row of measured) {
    const third = row.pressures.length === 3;
    const options = { ...pump, ...(third && { throttle: { volume: 4.71e-5 } }) };
    let state = third ? { spool: 0, pressures: [...initial.pressures, 0] } : initial;
    for (let i = 0; i < row.hz / 100; i++)
      state = stepHydraulicActuator(options, state, still, 1 / row.hz).next;
    const error = state.pressures.map((p, i) => Math.abs(p - row.pressures[i]!));
    const difference = Math.abs(hydraulicResponse(options, state, still).force - row.force);

    expect(Math.abs(state.spool - row.spool)).toBeLessThan(1e-8);
    expect(difference).toBeLessThan(0.001);
    expect(Math.max(...error)).toBeLessThan(0.1);
  }
});
