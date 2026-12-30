import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  applyForce,
  applyScenarioHydraulic,
  createArticulatedTrack,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getHydraulicMotion,
  getLinearVelocity,
  getMass,
  getTrackBogieState,
  loadScenario,
  removeBody,
  restoreScenario,
  serializeScenario,
  snapshotScenario,
  stepHydraulicActuator,
  stepHydraulicNetwork,
  stepHydraulicWorld,
  stepScenarioHydraulics,
  trackBogieHydraulicAttachment,
  type HydraulicCircuit,
  type HydraulicLink,
} from '../src/index';

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const yaml = read('../../examples/hydraulic-bogies.yaml');
const scenario = loadScenario(yaml, 'yaml').scenario;
const native = read('./fixtures/chrono-hydraulic-links.csv')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
const wasm = createWasmStepper();
const links: HydraulicLink[] = scenario.hydraulicLinks!.map((l) => ({
  ...l,
  driveA: 0,
  driveB: 1,
}));
const options = { supply: 12e6, tank: 1e5 };
const motion = { stroke: 0, speed: 0, command: 0 };
const circuit = (p: number, r = 8e6) => ({
  options,
  motion,
  state: { spool: 0, pressures: [p, r] },
});
const area = (Math.PI * 0.08 ** 2) / 4;
const compliance = area * 0.15 * (1 / 1.5e9 + 1 / 3.15e10) + 3.14e-5 * (1 / 1.5e9 + 1 / 1.5e8);

it('conserves oil and balances dissipation for both flow directions, partial opening and isolation', () => {
  const dt = 0.005;
  for (const difference of [150000, -80000, 4000000, -4500000])
    for (const opening of [0, 0.25, 1]) {
      const source = [circuit(6e6 + difference / 2), circuit(6e6 - difference / 2)];
      const output = stepHydraulicNetwork(source, [{ ...links[0]!, opening }], dt);
      const [a, b] = output.results.map((r) => r.next.pressures[0]!) as [number, number];
      const { flow, pressureDrop, power } = output.links[0]!;
      const coefficient = opening * 0.8 * ((Math.PI * 0.003 ** 2) / 4) * Math.sqrt(2 / 850);
      expect(flow).toBeCloseTo(
        (coefficient * pressureDrop) / Math.sqrt(Math.max(2e5, Math.abs(pressureDrop))),
        14
      );
      expect(power).toBeGreaterThanOrEqual(0);
      expect(pressureDrop).toBe(a - b);
      expect(a + b).toBeCloseTo(12e6, 7);
      expect(output.results[0]!.linkInflows[0]).toBeCloseTo(-flow, 14);
      expect(output.results[1]!.linkInflows[0]).toBeCloseTo(flow, 14);
      if (Math.abs(difference) < 2e5)
        expect(a - b).toBeCloseTo(
          difference / (1 + (2 * dt * coefficient) / Math.sqrt(2e5) / compliance),
          7
        );
      let balance = dt * power;
      for (const [j, r] of output.results.entries()) {
        const p = source[j]!.state.pressures[0]!,
          q = r.next.pressures[0]!;
        expect(r.next.pressures[1]).toBe(8e6);
        expect(q - p).toBeCloseTo(dt * r.pressureRates[0]!, 6);
        balance += 0.5 * compliance * (q * q - p * p + (q - p) ** 2);
        if (opening === 0) expect(r.next).toEqual(source[j]!.state);
      }
      expect(Math.abs(balance)).toBeLessThan(1e-11);
    }
});

it('solves cycles, chamber bypass, pressure relief, directional flow and a third line together', () => {
  const source: HydraulicCircuit[] = [
    { ...circuit(1e7), motion: { ...motion, command: -0.75, speed: 0.023 } },
    {
      options: {
        ...options,
        throttle: { volume: 4.71e-5 },
        relief: { piston: { crackingPressure: 4e6, conductance: 1e-10 } },
      },
      motion: { ...motion, command: 0.6, speed: -0.003 },
      state: { spool: 0.4, pressures: [3e6, 6e6, 5e6] },
    },
    circuit(6e6, 4e6),
  ];
  const hoses: HydraulicLink[] = [
    ...links,
    { ...links[0]!, driveA: 1, driveB: 2 },
    { ...links[0]!, driveA: 2, driveB: 0 },
    { ...links[0]!, diameter: 0.008, driveA: 2, driveB: 2, chamberB: 'rod' },
  ];
  for (const dt of [0.01, 0.1]) {
    const { results, links: reports } = stepHydraulicNetwork(source, hoses, dt);
    expect(results[1]!.reliefFlows[0]).toBeGreaterThan(0);
    expect(reports.every((l) => l.power >= 0)).toBe(true);
    let net = 0,
      work = 0;
    for (const [j, r] of results.entries()) {
      for (const [k, p] of r.next.pressures.entries()) {
        const old = source[j]!.state.pressures[k]!;
        expect(Math.abs(p - old - dt * r.pressureRates[k]!)).toBeLessThan(0.0001);
        const q = r.linkInflows[k] ?? 0;
        net += q;
        work += p * q;
      }
    }
    expect(net).toBeCloseTo(0, 15);
    expect(work).toBeCloseTo(-reports.reduce((n, l) => n + l.power, 0), 9);
    const isolated = stepHydraulicNetwork(source, [], dt);
    for (const [i, c] of source.entries())
      expect(isolated.results[i]!.next).toEqual(
        stepHydraulicActuator(c.options, c.state, c.motion, dt).next
      );
  }
});

it('matches implicit Chrono heave under load reversal and replays linked states from YAML on Wasm', () => {
  expect(native).toHaveLength(108);
  const a = loadScenario(yaml, 'yaml');
  const dt = 0.001;
  const copy = loadScenario(serializeScenario(a.scenario), 'json');
  expect(copy.scenario).toEqual(a.scenario);
  const commands = { L: 0, R: 0 };
  let heat = 0,
    volume = 0,
    replay;
  // The full 36 ms trajectory is in the standalone comparison. Exercise
  // the first reversal here and switch backend across that crossing.
  for (let i = 1; i <= 20; i++) {
    const left = i <= 12;
    applyForce(a.world, a.bodies.get(left ? 'left' : 'right')!, [0, left ? 12000 : 9000, 0]);
    if (i === 18) {
      const mark = snapshotScenario(a);
      replay = restoreScenario(mark);
      expect(() =>
        stepScenarioHydraulics(a, commands, dt, { forceTolerance: 1e-16, maxIterations: 1 })
      ).toThrow();
      expect(snapshotScenario(a)).toEqual(mark);
    } else if (replay) applyForce(replay.world, replay.bodies.get('right')!, [0, 9000, 0]);
    const trial = stepScenarioHydraulics(a, commands, dt);
    if (replay)
      expect(stepScenarioHydraulics(replay, commands, dt, { advance: wasm })).toEqual(trial);
    heat += trial.links.reduce((w, l) => w + l.power * dt, 0);
    volume += trial.links[0]!.flow * dt;
    if (i % 4) continue;
    const row = native.find((r) => r[0] === 1 && r[1] === 1000 && r[2] === i)!;
    for (const [j, r] of [...trial.results.values()].entries()) {
      const k = 3 + j * 5;
      expect(Math.abs(r.stroke - row[k]!)).toBeLessThan(1e-12);
      expect(Math.abs(r.speed - row[k + 1]!)).toBeLessThan(1e-10);
      expect(Math.abs(r.next.pressures[0]! - row[k + 2]!)).toBeLessThan(0.001);
      expect(Math.abs(r.next.pressures[1]! - row[k + 3]!)).toBeLessThan(0.001);
      expect(Math.abs(r.force - row[k + 4]!)).toBeLessThan(1e-5);
    }
    expect(trial.links[0]!.flow).toBeCloseTo(row[13]!, 12);
    expect(trial.links[1]!.flow).toBeCloseTo(row[14]!, 12);
    expect(volume).toBeCloseTo(row[15]!, 14);
    expect(heat).toBeCloseTo(row[18]!, 8);
    expect(Math.sign(trial.links[0]!.flow)).toBe(i < 20 ? 1 : -1);
  }
  expect(snapshotScenario(a)).toEqual(snapshotScenario(replay!));
}, 30000);

it('changes the receiving force with crossed hoses and compares implicit losses with finer RK4 integration', () => {
  const hydraulicLinks = scenario.hydraulicLinks!.map((l, i) => ({
    ...l,
    chamberB: i ? ('piston' as const) : ('rod' as const),
  }));
  const a = loadScenario(serializeScenario({ ...scenario, hydraulicLinks }), 'json');
  let report;
  for (let i = 0; i < 4; i++) {
    applyForce(a.world, a.bodies.get('left')!, [0, 12000, 0]);
    report = stepScenarioHydraulics(a, { L: 0, R: 0 }, 0.001, { advance: wasm });
  }
  const target = native.find((r) => r[0] === 2 && r[1] === 1000 && r[2] === 4)!;
  expect(report!.results.get('R')!.force).toBeCloseTo(target[12]!, 5);
  expect(report!.links[0]!.flow).toBeCloseTo(target[13]!, 12);
  for (const mode of [1, 2]) {
    const heat = (hz: number) =>
      native.find((r) => r[0] === mode && r[1] === hz && r[2] === 36)![18]!;
    expect(Math.abs(heat(128000) - heat(256000))).toBeLessThan(2e-8);
    expect(Math.abs(heat(4000) - heat(256000))).toBeLessThan(
      0.31 * Math.abs(heat(1000) - heat(256000))
    );
  }
});

it('conserves total linear and angular momentum on a free chassis with unequal ram forces', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const frame = addBody(w, { type: 'dynamic', mass: 1400, inertia: [200] });
  const drives = [-0.45, 0.45].map((x, i) => ({
    attachment: {
      bodyA: frame,
      bodyB: addBody(w, { type: 'dynamic', mass: 300, inertia: [10], position: [x, -0.5] }),
      anchorA: [x, 0],
      anchorB: [0, 0],
      referenceLength: 0.5,
    },
    options,
    state: circuit(i ? 5e6 : 9e6).state,
    command: 0,
  }));
  const result = stepHydraulicWorld(w, drives, 0.001, { links });
  expect(result.links[0]!.flow).toBeGreaterThan(0);
  const spin = getAngularVelocity(w, frame)[0]!;
  expect(Math.abs(spin)).toBeGreaterThan(0.001);
  let linear = 1400 * getLinearVelocity(w, frame)[1]!,
    angular = 200 * spin;
  for (const { attachment: a } of drives) {
    const p = 300 * getLinearVelocity(w, a.bodyB)[1]!;
    linear += p;
    angular += a.anchorA[0]! * p;
  }
  expect(linear).toBeCloseTo(0, 10);
  expect(angular).toBeCloseTo(0, 10);
});

it('cross-links two real walking beams and transfers a wheel impulse through the opposite rocker', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 24 } });
  const frame = addBody(w, { type: 'static' });
  const t = createArticulatedTrack(w, frame, {
    center: [0, 0, 0],
    pitch: 0.2,
    teeth: 8,
    straightShoes: 15,
    roadWheels: 4,
    width: 0.36,
    thickness: 0.04,
    shoeMass: 1,
    wheelMass: 300,
    friction: 0.8,
    bogie: {
      mass: 300,
      inertia: [10, 10, 2],
      limits: [-0.22, 0.22],
      suspension: { stiffness: 2e5, damping: 2500, limits: [-0.04, 0.06] },
    },
  });
  for (const shoe of t.shoes) removeBody(w, shoe);
  removeBody(w, t.sprocket.body);
  removeBody(w, t.idler.body);
  const beams = t.bogies!;
  expect(() => trackBogieHydraulicAttachment(w, beams[0]!, 0.02)).toThrow();
  const drives = beams.map((b) => ({
    attachment: trackBogieHydraulicAttachment(w, b, 0.5),
    options,
    state: scenario.hydraulics![0]!.state,
    command: 0,
  }));
  for (const wheel of beams[0]!.wheels) applyForce(w, wheel.body, [0, 6000, 0]);
  const dt = 0.001;
  const report = stepHydraulicWorld(w, drives, dt, { links, advance: wasm });
  expect(report.results[1]!.force).toBeGreaterThan(0);
  expect(report.results[1]!.speed).toBeGreaterThan(0);
  for (const [i, b] of beams.entries()) {
    const s = getTrackBogieState(w, b),
      r = report.results[i]!;
    expect(s.suspension!.travel).toBeCloseTo(r.stroke, 12);
    expect(getHydraulicMotion(w, drives[i]!.attachment).speed).toBeCloseTo(s.suspension!.speed, 10);
    expect(s.angle).toBeCloseTo(0, 9);
    const momentum = [b.body, ...b.wheels.map((u) => u.body)].reduce(
      (p, h) => p + getMass(w, h) * getLinearVelocity(w, h)[1]!,
      0
    );
    expect(momentum).toBeCloseTo(
      dt * ((i === 0 ? 12000 : 0) - r.force - s.suspension!.springForce),
      7
    );
  }
}, 30000);

it('rejects bad circuits, orphan links and half steps without advancing actuators or rigid state', () => {
  const a = loadScenario(yaml, 'yaml');
  const mark = snapshotScenario(a);
  expect(() => applyScenarioHydraulic(a, 'L', 0, 0.001)).toThrow(/linked/);
  expect(snapshotScenario(a)).toEqual(mark);
  let advanced = false;
  const drives = [...a.hydraulics.values()].map((d) => ({ ...d, command: 0 }));
  expect(() =>
    stepHydraulicWorld(a.world, drives, 0.001, {
      links: [{ ...links[0]!, driveB: 3 }],
      advance: () => {
        advanced = true;
      },
    })
  ).toThrow(/unknown hydraulic drive/);
  expect(advanced).toBe(false);
  for (const bad of [
    { driveB: 'missing' },
    { driveB: 'L' },
    { chamberA: 'line' },
    { opening: 1.1 },
    { opening: -1 },
    { transition: 0 },
    { diameter: 0 },
    { density: -1 },
    { discharge: 0 },
    { leak: 1 },
  ]) {
    const data = { ...scenario, hydraulicLinks: [{ ...scenario.hydraulicLinks![0], ...bad }] };
    expect(() => loadScenario(JSON.stringify(data), 'json')).toThrow();
  }
  for (const bad of [{ driveA: 2 }, { driveA: 0.5 }, { opening: NaN }, { diameter: Infinity }]) {
    expect(() =>
      stepHydraulicNetwork([circuit(1), circuit(2)], [{ ...links[0]!, ...bad }], 0.001)
    ).toThrow();
  }
});
