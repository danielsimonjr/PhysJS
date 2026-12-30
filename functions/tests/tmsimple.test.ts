import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  applyVehicle,
  createWasmStepper,
  estimateTMsimpleTire,
  evaluateTire,
  getLinearVelocity,
  getPosition,
  getVehicleState,
  loadScenario,
  restoreScenario,
  serializeScenario,
  snapshotScenario,
  step,
  stepTMsimpleTire,
  tmsimpleNormalForce,
  type LoadedScenario,
  type TMsimpleModel,
  type TMsimpleCurve,
} from '../src/index';

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const samples = (name: string) =>
  read('./fixtures/chrono-' + name + '.csv')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
const source = read('../../examples/vehicle-tmsimple.json');
const tire: TMsimpleModel = JSON.parse(source).controllers[0].options.tire;
const dt = 0.001;

function check(data: number[], expected: number[]) {
  expect(data).toHaveLength(expected.length);
  data.forEach((x, i) => expect(x).toBeCloseTo(expected[i]!, 7));
}

it('matches native TMsimple loads, combined slip, moments and tread memory through reversal and cambered startup', () => {
  let memory: readonly number[] = [0, 0];
  const count = [0, 0, 0];
  for (const r of samples('tmsimple')) {
    const mode = r[0]!;
    count[mode]!++;
    const model = {
      ...tire,
      width: 0.2,
      bottoming: { radius: 0.21, stiffness: 1e6 },
      ...(mode === 2 && { startup: { begin: 0.1, end: 0.25 } }),
    };
    const deflection = r[7]!,
      normalLoad = tmsimpleNormalForce(model, 0.32, deflection);
    // The native contact frame includes the disc tilt. Use projected speeds.
    const b = stepTMsimpleTire(
      model,
      {
        radius: 0.32,
        normalLoad,
        friction: r[4]!,
        camber: r[5]!,
        time: r[6]!,
        deflection,
        longitudinalSpeed: r[19]!,
        lateralSpeed: r[20]!,
        angularSpeed: r[3]!,
      },
      mode === 1 ? memory : [0, 0],
      dt
    );
    check(
      [
        normalLoad,
        b.effectiveRadius!,
        b.slipRatio,
        b.slipAngle,
        b.longitudinalForce,
        b.lateralForce,
        b.overturningMoment!,
        b.rollingTorque,
        b.aligningMoment,
        ...b.next,
      ],
      r.slice(8, 19)
    );
    if (mode === 1) memory = b.next;
  }
  expect(count).toEqual([36, 32, 15]);
});

it('reconstructs native passenger and truck parameters and combined forces at three inflation pressures', () => {
  const flat = (c: TMsimpleCurve) => [...c.stiffness, ...c.peakForce, ...c.slidingForce];
  const rows = samples('tmsimple-estimates');
  expect(rows.length).toBe(6);
  for (const r of rows) {
    const {
      radius,
      tire: m,
      tireDamping,
    } = estimateTMsimpleTire({
      category: r[0] ? 'truck' : 'passenger',
      ratedLoad: r[1]!,
      mass: r[2]!,
      width: r[3]!,
      aspectRatio: r[4]!,
      rimDiameter: r[5]!,
      pressureRatio: r[7]! / r[6]!,
      dampingRatio: r[8]!,
    });
    check(
      [
        radius,
        m.nominalLoad,
        m.maxLoad,
        m.referenceFriction,
        m.radialStiffness,
        tireDamping,
        m.bottoming!.radius,
        m.bottoming!.stiffness,
        m.rollingResistance!,
        ...flat(m.longitudinal),
        ...flat(m.lateral),
      ],
      r.slice(9, 30)
    );
    const deflection = r[30]!,
      normalLoad = tmsimpleNormalForce(m, radius, deflection);
    const f = evaluateTire(m, {
      radius,
      normalLoad,
      deflection,
      friction: 0.7,
      longitudinalSpeed: 12,
      lateralSpeed: 0.9,
      angularSpeed: r[31]!,
    });
    check([normalLoad, f.longitudinalForce, f.lateralForce], r.slice(32));
  }
});

it('reaches the analytical peak, initial slope and full sliding force and handles true zero grip', () => {
  const effective = 0.32 - 0.02 / 3;
  const input = {
    radius: 0.32,
    normalLoad: 4000,
    deflection: 0.02,
    friction: 0.8,
    longitudinalSpeed: 12,
    lateralSpeed: 0,
    angularSpeed: 12 / effective,
  };
  const scale = Math.fround(0.8) / 0.8;
  const force = (s: number) =>
    evaluateTire(tire, { ...input, longitudinalSpeed: 12 - s * 12.01 }).longitudinalForce / scale;
  const phase = Math.PI - Math.asin(3000 / 4000);
  const peak = ((-4000 * phase) / 80000) * Math.log1p(-Math.PI / (2 * phase));
  expect(force(peak)).toBeCloseTo(4000, 9);
  expect(force(-peak)).toBeCloseTo(-4000, 9);
  expect(force(-10)).toBeCloseTo(-3000, 9);
  expect(force(1e-7) / 1e-7).toBeCloseTo(80000, 0);
  expect(force(0)).toBeCloseTo(0, 9);
  for (const cleared of [{ normalLoad: 0 }, { friction: 0 }]) {
    const b = stepTMsimpleTire(tire, { ...input, ...cleared }, [0.01, 0.02], dt);
    expect(b.next).toEqual([0, 0]);
    expect(b.longitudinalForce).toBe(0);
    expect(b.lateralForce).toBe(0);
  }
  const m = { ...tire, bottoming: { radius: 0.21, stiffness: 1e6 } };
  expect(tmsimpleNormalForce(m, 0.32, 0.12)).toBeCloseTo(34000, 9);
});

const vehicle = (s: LoadedScenario, id = 'road') => {
  const c = s.controllers.get(id);
  if (c?.type !== 'wheeled') throw Error('missing vehicle');
  return c.vehicle;
};

it('balances implicit wheel torque, advance and slip at the accepted speed', () => {
  const doc = JSON.parse(source);
  const options = doc.controllers[0].options;
  delete options.shaftDrive;
  delete options.tireIntegration;
  delete options.frictionRule;
  const scene = loadScenario(JSON.stringify(doc), 'json');
  const v = vehicle(scene);
  const start = getVehicleState(v).wheelSpeeds[0]!;
  const { wheels } = applyVehicle(
    scene.world,
    v,
    { throttle: 0, brake: 0, gear: 0, steering: 0 },
    dt
  );
  step(scene.world, dt);
  const speed = getLinearVelocity(scene.world, v.chassis)[2]!;
  const { bristles } = getVehicleState(v);
  expect(speed).toBeLessThan(6.4);
  for (const [i, wheel] of wheels.entries()) {
    const angularSpeed = wheel.angularSpeed!;
    const accepted = stepTMsimpleTire(
      tire,
      {
        normalLoad: 3000,
        radius: 0.32,
        friction: 0.8,
        longitudinalSpeed: speed,
        lateralSpeed: 0,
        angularSpeed,
      },
      [0, 0],
      dt
    );
    expect(wheel.tire!.longitudinalForce).toBeCloseTo(accepted.longitudinalForce, 5);
    expect(bristles![2 * i]!).toBeCloseTo(accepted.next[0], 12);
    expect((1.2 * (angularSpeed - start)) / dt).toBeCloseTo(
      accepted.rollingTorque - 0.315 * accepted.longitudinalForce,
      5
    );
  }
  const before = 600 * 6.4 ** 2 + 4 * 0.6 * start ** 2;
  expect(
    600 * speed ** 2 + 0.6 * wheels.reduce((sum, w) => sum + w.angularSpeed! ** 2, 0)
  ).toBeLessThan(before);
});

it('runs the native launch and loaded shift across JSON, YAML, checkpoint and TS/Wasm handoff', () => {
  const original = loadScenario(source, 'json');
  let s = loadScenario(serializeScenario(original.scenario, 'yaml'), 'yaml');
  const wasm = createWasmStepper();
  const rows = new Map(samples('vehicle-tmsimple').map((r) => [r[0]!, r]));
  const phases = ['neutral', 'engaged', 'releasing', 'selecting', 'synchronizing', 'engaging'];
  for (let i = 1; i <= 210; i++) {
    if (i === 180) s = restoreScenario(snapshotScenario(s));
    const v = vehicle(s);
    const t = applyVehicle(s.world, v, { gear: 'auto', throttle: 1, brake: 0, steering: 0 }, dt);
    (i < 180 ? step : wasm)(s.world, dt);
    const r = rows.get(i);
    if (!r) continue;
    const d = t.shaftDrive!,
      b = d.gearbox;
    check(
      [
        i,
        b.gear,
        phases.indexOf(b.phase),
        getPosition(s.world, v.chassis)[2]!,
        getLinearVelocity(s.world, v.chassis)[2]!,
        t.wheels.reduce((sum, w) => sum + w.contact!.force[2]!, 0),
        d.engine.relativeSpeed,
        ...b.speeds.slice(0, 2),
        b.torques[0]!,
        d.rear!.torques[1]!,
        d.housingTorque,
        ...t.wheels.map((w) => w.angularSpeed!),
        ...d.roadTorques,
      ],
      r
    );
    rows.delete(i);
  }
  expect(rows.size).toBe(0);
}, 30000);

it('restores strip memory on a steered suspended wheel straddling soil and pavement', () => {
  const doc = JSON.parse(read('../../examples/vehicle-mixed.json'));
  doc.instances[0].position[2] = 0;
  doc.controllers[0].options.tire = { ...tire, width: 0.195 };
  const s = loadScenario(JSON.stringify(doc), 'json');
  const run = (scene: LoadedScenario) =>
    applyVehicle(
      scene.world,
      vehicle(scene, 'controller'),
      { gear: 'auto', throttle: 0.8, brake: 0, steering: 0.04 },
      dt,
      scene.soils.get('bed')!.soil
    );
  for (const w of run(s).wheels.slice(0, 2)) {
    expect(w.soil!.area).toBeGreaterThan(0);
    expect(w.contact!.normalLoad).toBeGreaterThan(500);
    expect(w.tread!.strips.length).toBeGreaterThan(1);
  }
  step(s.world, dt);
  const copy = restoreScenario(snapshotScenario(s));
  expect(run(copy)).toEqual(run(s));
  expect(snapshotScenario(copy)).toEqual(snapshotScenario(s));
});

it('rejects malformed parameters, nonphysical extrapolation, rim interference and other tire model controls', () => {
  const options = {
    category: 'passenger' as const,
    ratedLoad: 6200,
    width: 0.205,
    mass: 11,
    aspectRatio: 0.7,
    rimDiameter: 0.4064,
  };
  expect(estimateTMsimpleTire(options)).toEqual(
    estimateTMsimpleTire({ ...options, dampingRatio: 0.5, pressureRatio: 1 })
  );
  for (const patch of [
    { width: 0.01 },
    { ratedLoad: Infinity },
    { pressureRatio: 0 },
    { mass: -1 },
    { dampingRatio: -1 },
    { unknown: 1 },
  ])
    expect(() => estimateTMsimpleTire({ ...options, ...patch })).toThrow();
  const x = tire.longitudinal;
  for (const patch of [
    { trail: {} },
    { longitudinal: { ...x, peakSlip: [0.1, 0.2] } },
    { longitudinal: { ...x, slidingForce: [2000, 7300] } },
    { longitudinal: { ...x, stiffness: [1] } },
    { bottoming: { radius: 0.32, stiffness: 1e6 } },
  ]) {
    const doc = JSON.parse(source);
    doc.controllers[0].options.tire = { ...tire, ...patch };
    expect(() => loadScenario(JSON.stringify(doc), 'json')).toThrow();
  }
});
