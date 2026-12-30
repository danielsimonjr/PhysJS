import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import doc from '../../examples/vehicle-tread.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyVehicle,
  checksum,
  createVehicle,
  createWorld,
  createWasmStepper,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  getVehicleState,
  getVehicleSteeringState,
  setAxisLocks,
  loadScenario,
  restoreScenario,
  sampleTireEnvelope,
  sampleTireTread,
  serializeScenario,
  setBodyEnabled,
  setLinearVelocity,
  setPosition,
  setVehicleState,
  snapshotScenario,
  step,
  type VehicleOptions,
  type VehicleWheel,
  type LoadedScenario,
} from '../src/index';

const options = doc.controllers[0]!.options as unknown as VehicleOptions;
const coast = { gear: 0, steering: 0, brake: 0, throttle: 0 },
  dt = 0.001;
const sample = { center: [0, 0.33, 0], axle: [1, 0, 0], radius: 0.32, width: 0.2, strips: 5 };
const wasm = createWasmStepper();
function samples(set: string) {
  return readFileSync(new URL('./fixtures/chrono-tread' + set + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((s) => s.split(',').map(Number));
}
function car(s: LoadedScenario) {
  const c = s.controllers.get('controller');
  if (c?.type !== 'wheeled') throw Error('missing vehicle');
  return c.vehicle;
}
// Native force and hub moment axes (forward, lateral, up) are PhysJS Z, X, Y.
function wrench(wheel: VehicleWheel) {
  const t = wheel.tread!,
    f = wheel.contact?.force ?? [0, 0, 0],
    m = t.moment;
  return [t.strips.length, t.meanDepth, f[2]!, f[0]!, f[1]!, m[2]!, m[0]!, m[1]!, t.axleTorque];
}
function surface(kind: number) {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const ground = addBody(w, { type: 'static' });
  if (kind === 2) {
    for (const side of [-1, 1])
      addCollider(w, ground, {
        density: 1,
        shape: { type: 'box', halfExtents: [0.25, 0.1, 0.5] },
        offset: [-0.017 + side * 0.25, -0.1, 0],
        friction: side < 0 ? 0.28 : 0.75,
      });
  } else {
    addCollider(w, ground, {
      density: 1,
      friction: 0.75,
      shape: { type: 'halfSpace', normal: [0, 1, 0] },
    });
    if (kind === 1)
      addCollider(w, ground, {
        density: 1,
        friction: 0.75,
        shape: { type: 'box', halfExtents: [0.25, 0.0225, 0.5] },
        offset: [0.289, 0.0225, 0],
      });
  }
  return { w, ground };
}

it('samples off-centre shoulder contact, respects filters and mirrors the lateral index', () => {
  const { w, ground } = surface(1);
  const sensor = addBody(w, { type: 'static' });
  addCollider(w, sensor, {
    density: 1,
    sensor: true,
    shape: { type: 'box', halfExtents: [0.5, 0.2, 0.5] },
  });
  const before = checksum(w);
  expect(
    sampleTireEnvelope(w, { center: sample.center, axle: sample.axle, radius: 0.32 })
  ).toBeUndefined();
  const hits = sampleTireTread(w, sample);
  expect(hits.map((p) => p.index)).toEqual([3, 4]);
  expect(hits[0]!.offset).toBeCloseTo(0.04, 12);
  expect(hits[1]!.envelope.center[0]).toBeCloseTo(0.08, 12);
  expect(sampleTireTread(w, { ...sample, axle: [-7, 0, 0] }).map((p) => p.index)).toEqual([0, 1]);
  expect(sampleTireTread(w, sample, { excludeBody: ground })).toEqual([]);
  expect(checksum(w)).toBe(before);
  setBodyEnabled(w, ground, false);
  expect(sampleTireTread(w, sample)).toEqual([]);
}, 30000);

it('matches native banks of loaded TMeasy elements on shoulders and split friction with upright and inclined spindles', () => {
  const rows = samples('');
  expect(rows).toHaveLength(90);
  const cases = rows.filter(
    (r) => r[0] === 5 && ((r[1] === 1 && r[3] === 0.33) || (r[1] === 2 && r[3] === 0.303))
  );
  expect(cases).toHaveLength(6);
  for (const r of cases) {
    const kind = r[1]!,
      angle = r[2]!,
      h = r[3]!;
    const { w } = surface(kind);
    const body = addBody(w, {
      type: 'dynamic',
      mass: 1200,
      inertia: [800, 1500, 600],
      position: [-0.8, h + 0.4, -1.3],
      linearVelocity: [0.3, 0, 10],
    });
    const v = createVehicle(w, body, {
      ...options,
      camber: [angle, angle, angle, angle],
      stiffness: 30000,
      suspension: { unsprungMass: 40, inertia: [2, 1.5, 1.2], initialLength: 0.4 },
    });
    setVehicleState(v, { ...getVehicleState(v), wheelSpeeds: [35, 35, 35, 35] });
    const a = applyVehicle(w, v, coast, dt).wheels[1]!;
    wrench(a).forEach((value, k) => expect(value).toBeCloseTo(r[k + 4]!, k === 1 ? 11 : 6));
    expect((1.2 * (a.angularSpeed! - 35)) / dt).toBeCloseTo(a.tread!.axleTorque, 8);
    if (kind === 2)
      expect(new Set(a.tread!.strips.map((p) => p.friction))).toEqual(new Set([0.28, 0.75]));
  }
}, 30000);

it('replays the loaded crest of a one-shoulder cleat in a YAML scenario on Wasm, including an exact checkpoint', () => {
  const rows = samples('-drive');
  expect(rows).toHaveLength(95);
  const start = rows.find((r) => r[0] === 5 && r[1] === 60)!;
  const end = rows.find((r) => r[0] === 5 && r[1] === 70)!;
  const base = loadScenario(JSON.stringify(doc), 'json');
  const scene = loadScenario(serializeScenario(base.scenario, 'yaml'), 'yaml');
  const v = car(scene);
  setPosition(scene.world, v.chassis, [0, start[3]! + 0.4, start[2]!]);
  setLinearVelocity(scene.world, v.chassis, [0, start[5]!, start[4]!]);
  setVehicleState(v, { ...getVehicleState(v), wheelSpeeds: Array(4).fill(start[6]) });
  function tick(s: LoadedScenario) {
    const a = applyVehicle(s.world, car(s), coast, dt).wheels[1]!;
    wasm(s.world, dt);
    return a;
  }
  for (let i = 1; i < 10; i++) tick(scene);
  const backup = restoreScenario(snapshotScenario(scene));
  const a = tick(scene);
  expect(tick(backup)).toEqual(a);
  expect(checksum(backup.world)).toEqual(checksum(scene.world));
  expect(getVehicleState(car(backup))).toEqual(getVehicleState(v));
  const p = getPosition(scene.world, v.chassis),
    speed = getLinearVelocity(scene.world, v.chassis);
  const actual = [p[2]!, p[1]! - 0.4, speed[2]!, speed[1]!, a.angularSpeed!, ...wrench(a)];
  actual.forEach((value, k) =>
    expect(Math.abs(value - end[k + 2]!)).toBeLessThan(
      k < 4 ? 1e-6 : k === 4 ? 1e-4 : k === 6 ? 1e-7 : 0.02
    )
  );
}, 60000);

it('shares one suspension lift, keeps independent tread histories and conserves total momentum over counter-moving belts', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const plates = [-1, 1].map((side) => {
    const body = addBody(w, {
      type: 'dynamic',
      mass: 500,
      inertia: [20, 20, 20],
      position: [side * 0.055, -0.1, 0],
    });
    addCollider(w, body, {
      density: 1,
      contributesMass: false,
      shape: { type: 'box', halfExtents: [0.05, 0.1, 0.45] },
      friction: side < 0 ? 0.35 : 0.75,
      surfaceVelocity: [0, 0, side * 0.45],
    });
    return body;
  });
  const body = addBody(w, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 1500, 600],
    position: [-0.8, 0.63, -1.3],
  });
  const v = createVehicle(w, body, { ...options, treadStrips: 4, stiffness: 30000 });
  const a = applyVehicle(w, v, coast, dt).wheels[1]!,
    strips = a.tread!.strips;
  expect(strips).toHaveLength(4);
  expect(a.contact!.normalLoad).toBeCloseTo(30000 * a.contact!.compression, 8);
  for (const s of strips) expect(s.envelope.center[1]).toBeCloseTo(a.tread!.center[1]!, 12);
  expect(strips[0]!.force[2]).toBeLessThan(0);
  expect(strips[3]!.force[2]).toBeGreaterThan(0);
  const b = getVehicleState(v).bristles!;
  expect(b).toHaveLength(32);
  expect(b[8]).toBeGreaterThan(0);
  expect(b[14]).toBeLessThan(0);
  step(w, dt);
  const vel = getLinearVelocity(w, body),
    omega = getAngularVelocity(w, body);
  let yaw = 1500 * omega[1]! + 1200 * (-1.3 * vel[0]! + 0.8 * vel[2]!);
  let spin = 800 * omega[0]! + 1200 * (0.63 * vel[2]! + 1.3 * vel[1]!) + 1.2 * a.angularSpeed!;
  for (const [i, plate] of plates.entries()) {
    const u = getLinearVelocity(w, plate),
      r = getAngularVelocity(w, plate);
    const side = i ? 1 : -1;
    yaw += 20 * r[1]! - side * 0.055 * 500 * u[2]!;
    spin += 20 * r[0]! - 0.1 * 500 * u[2]!;
    for (const k of [1, 2])
      expect((-500 * u[k]!) / dt).toBeCloseTo(
        strips[2 * i]!.force[k]! + strips[2 * i + 1]!.force[k]!,
        8
      );
  }
  expect(yaw).toBeCloseTo(0, 10);
  expect(spin).toBeCloseTo(0, 10);
  setBodyEnabled(w, plates[0]!, false);
  applyVehicle(w, v, coast, dt);
  expect(getVehicleState(v).bristles!.slice(8, 12)).toEqual([0, 0, 0, 0]);
}, 30000);

it('reflects the split-friction road torque into a physical steering rack', () => {
  const { w } = surface(2);
  const body = addBody(w, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 1500, 600],
    position: [-0.8, 0.703, -1.3],
  });
  setAxisLocks(w, body, { translation: [true, true, true], rotation: true });
  const v = createVehicle(w, body, {
    ...options,
    stiffness: 30000,
    suspension: {
      unsprungMass: 40,
      inertia: [2, 1.5, 1.2],
      initialLength: 0.4,
      limits: [0.1, 0.5],
      steering: {
        span: 0.8,
        mount: [0, -0.15],
        arm: [-0.055, 0, -0.15],
        mass: 8,
        inertia: [0.1, 0.45, 0.45],
        pinionRadius: 0.02,
        stiffness: 36000,
        damping: 2300,
        maxForce: 5000,
      },
    },
  });
  setVehicleState(v, { ...getVehicleState(v), wheelSpeeds: [0, 1, 0, 0] });
  const wheel = applyVehicle(w, v, coast, dt).wheels[1]!;
  // Straight wheel with no scrub offset. Positive traction at +X gives negative yaw.
  const torque = -wheel.tread!.strips.reduce((sum, s) => sum + s.offset * s.force[2]!, 0);
  expect(torque).toBeLessThan(-1);
  expect(wheel.roadSteeringTorque).toBeCloseTo(torque, 10);
  step(w, dt);
  const rack = getVehicleSteeringState(w, v);
  expect(rack.speed).toBeGreaterThan(0);
  expect(rack.right.speed).toBeLessThan(0);
}, 30000);

it('rejects invalid samples, incompatible integration and incorrectly sized checkpoints atomically', () => {
  const { w } = surface(0);
  const body = addBody(w, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 1500, 600],
    position: [0, 0.706, 0],
  });
  for (const strips of [0, 1.5, 65, Infinity]) {
    expect(() => sampleTireTread(w, { ...sample, strips })).toThrow();
    expect(() => createVehicle(w, body, { ...options, treadStrips: strips })).toThrow();
  }
  expect(() => sampleTireTread(w, { ...sample, width: 0 })).toThrow();
  expect(() => createVehicle(w, body, { ...options, tireIntegration: 'implicit' })).toThrow();
  expect(() => createVehicle(w, body, { ...options, tireContact: 'ray' })).toThrow();
  const v = createVehicle(w, body, options);
  const before = getVehicleState(v);
  expect(() =>
    setVehicleState(v, { ...before, wheelSpeeds: [1, 2, 3, 4], bristles: Array(8).fill(0) })
  ).toThrow();
  expect(getVehicleState(v)).toEqual(before);
  const large = { ...before, wheelSpeeds: [1, 2, 3, Number.MAX_VALUE] };
  setVehicleState(v, large);
  const crc = checksum(w);
  expect(() => applyVehicle(w, v, coast, dt)).toThrow();
  expect(checksum(w)).toEqual(crc);
  expect(getVehicleState(v)).toEqual(large);
});
