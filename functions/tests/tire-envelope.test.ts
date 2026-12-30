import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import scene from '../../examples/vehicle-envelope.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyVehicle,
  checksum,
  createVehicle,
  createWasmStepper,
  createWorld,
  evaluateTire,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  getVehicleState,
  loadScenario,
  restoreScenario,
  sampleTireEnvelope,
  serializeScenario,
  setBodyEnabled,
  setAxisLocks,
  setLinearVelocity,
  setPosition,
  snapshotScenario,
  step,
  stepTMeasyTire,
  tmeasyNormalForce,
  type LoadedScenario,
  type TMeasyModel,
  type VehicleOptions,
} from '../src/index';

const options = scene.controllers[0]!.options as unknown as VehicleOptions;
const model = options.tire as TMeasyModel;
const wasm = createWasmStepper();
const coast = { throttle: 0, brake: 0, steering: 0, gear: 0 };
const dt = 0.001;
function samples(set: string) {
  return readFileSync(new URL('./fixtures/chrono-tmeasy-' + set + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
}
function car(s: LoadedScenario) {
  const c = s.controllers.get('controller');
  if (c?.type !== 'wheeled') throw Error('missing controller');
  return c.vehicle;
}
function road(kind: number) {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const body = addBody(world, { type: 'static' });
  const normal = kind === 1 ? [0, 1, -0.125] : kind === 2 ? [-0.18, 1, 0] : [0, 1, 0];
  addCollider(world, body, { shape: { type: 'halfSpace', normal }, density: 1 });
  if (kind === 3 || kind === 4) {
    const h = kind === 3 ? 0.045 : 0.06;
    addCollider(world, body, {
      shape: { type: 'box', halfExtents: [1, h / 2, kind === 3 ? 0.5 : 0.035] },
      density: 1,
      offset: [0, h / 2, kind === 3 ? 0.5 : 0],
    });
  }
  return world;
}

it('matches Chrono 10 ENVELOPE contact frames, compression and six force and moment components across five roads', () => {
  const rows = samples('camber');
  expect(rows).toHaveLength(104);
  const worlds = [0, 1, 2, 3, 4].map(road);
  let count = 0;
  for (const row of rows) {
    const angle = row[3]!;
    // Native X, Y, Z (forward, lateral, up) correspond to PhysJS Z, X, Y.
    const wheel = sampleTireEnvelope(worlds[row[0]!]!, {
      center: [0, row[2]!, row[1]!],
      axle: [Math.cos(angle), Math.sin(angle), 0],
      radius: 0.32,
    });
    expect(!!wheel).toBe(!!row[5]);
    if (!wheel) continue;
    count++;
    const {
      depth,
      camber,
      hit: { point: p, normal: n },
      forward: f,
      lateral: l,
    } = wheel;
    const tire = {
      ...model,
      radialQuadratic: row[4]!,
      bottoming: { radius: 0.21, stiffness: 1e6 },
    };
    const speed = (axis: readonly number[]) => 10 * axis[2]! + 0.3 * axis[0]!;
    const normalLoad = tmeasyNormalForce(tire, 0.32, depth);
    const t = stepTMeasyTire(
      tire,
      {
        radius: 0.32,
        deflection: depth,
        camber,
        normalLoad,
        friction: 0.75,
        longitudinalSpeed: speed(f),
        lateralSpeed: speed(l),
        angularSpeed: 35,
      },
      [0, 0],
      dt
    );
    const actual = [
      depth,
      p[2],
      p[0],
      p[1],
      n[2],
      n[0],
      n[1],
      f[2]!,
      f[0]!,
      f[1]!,
      camber,
      t.effectiveRadius!,
      t.longitudinalForce,
      t.lateralForce,
      normalLoad,
      t.overturningMoment!,
      t.rollingTorque,
      t.aligningMoment,
    ];
    actual.forEach((value, i) =>
      expect(Math.abs(value - row[i + 6]!)).toBeLessThan(i < 12 ? 1e-12 : i < 15 ? 1e-7 : 1e-9)
    );
  }
  expect(count).toBe(100);
});

it('converges to the cambered native straight-line acceleration, coast and braking trajectory', () => {
  const rows = samples('envelope-traction');
  expect(rows).toHaveLength(18);
  const fine = rows.filter((r) => r[0] === 128000);
  expect(fine).toHaveLength(6);
  let previous = new Array<number>(5).fill(Infinity);
  for (const hz of [1000, 2000, 4000, 8000]) {
    const s = loadScenario(JSON.stringify(scene), 'json'),
      vehicle = car(s),
      w = s.world;
    const advance = hz === 1000 || hz === 4000 ? step : wasm;
    const errors = new Array<number>(5).fill(0);
    for (let i = 0; i < (3 * hz) / 50; i++) {
      const drive = i < hz / 50 ? 1 : 0;
      const { wheels } = applyVehicle(
        w,
        vehicle,
        { gear: drive, throttle: drive, brake: i >= (2 * hz) / 50 ? 1 : 0, steering: 0 },
        1 / hz
      );
      advance(w, 1 / hz);
      if ((i + 1) % (hz / 100)) continue;
      const row = fine.find((r) => r[1] === ((i + 1) * 1000) / hz)!;
      const wheel = wheels[0]!;
      expect(wheel.envelope!.center[1]).toBeCloseTo(0.305, 12);
      expect(wheel.tire!.deflection).toBeCloseTo(row[7]!, 12);
      expect(wheel.contact!.normalLoad).toBeCloseTo(row[8]!, 8);
      expect(wheel.tire!.overturningMoment).toBeCloseTo(row[9]!, 10);
      const actual = [
        getPosition(w, vehicle.chassis)[2]!,
        getLinearVelocity(w, vehicle.chassis)[2]!,
        wheel.angularSpeed!,
        wheel.angle!,
        wheel.tire!.longitudinalForce,
      ];
      actual.forEach((value, k) => {
        errors[k] = Math.max(errors[k]!, Math.abs(value - row[k + 2]!));
      });
    }
    errors.forEach((e, i) => expect(e).toBeLessThan(0.55 * previous[i]!));
    previous = errors;
  }
  [3.1e-6, 1.2e-5, 0.00095, 9e-6, 1.57].forEach((limit, i) =>
    expect(previous[i]).toBeLessThan(limit)
  );
}, 30000);

it('tracks the bounce, release and landing of a Chrono quarter car traversing a 60 mm cleat', () => {
  const rows = samples('cleat');
  expect(rows).toHaveLength(43);
  // Approach the direct spindle mount of the reference from finite compliance.
  for (const stiffness of [1e10, 1e12]) {
    const advance = stiffness === 1e10 ? step : wasm;
    const w = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
    const ground = addBody(w, { type: 'static' });
    addCollider(w, ground, { density: 1, shape: { type: 'halfSpace', normal: [0, 1, 0] } });
    // Identical cleats at both axles. Only vertical dynamics are free.
    for (const z of [-1.3, 1.3])
      addCollider(w, ground, {
        density: 1,
        shape: { type: 'box', halfExtents: [2, 0.03, 0.035] },
        offset: [0, 0.03, z],
      });
    const body = addBody(w, {
      type: 'dynamic',
      mass: 1200,
      inertia: [800, 1500, 600],
      position: [0, 0.706, -0.3103],
      linearVelocity: [0, 0, 4],
    });
    setAxisLocks(w, body, { rotation: true });
    const v = createVehicle(w, body, {
      ...options,
      tire: { ...model, radialQuadratic: 8e5, rollingResistance: 0 },
      friction: 0,
      damping: 1500,
      stiffness,
    });
    const transitions: number[] = [];
    let active = true;
    for (let ms = 1; ms <= 400; ms++) {
      const wheel = applyVehicle(w, v, coast, dt).wheels[0]!;
      advance(w, dt);
      if (active !== !!wheel.contact) transitions.push(ms);
      active = !!wheel.contact;
      const row = rows.find((r) => r[0] === ms);
      if (!row) continue;
      const p = getPosition(w, body),
        vel = getLinearVelocity(w, body);
      const ratio = 1e12 / stiffness;
      expect(p[2]).toBeCloseTo(row[1]!, 11);
      expect(Math.abs(p[1]! - options.restLength - row[2]!)).toBeLessThan(2e-8 * ratio);
      expect(Math.abs(vel[1]! - row[3]!)).toBeLessThan(3e-7 * ratio);
      expect(active).toBe(!!row[4]);
      expect(Math.abs((wheel.envelope?.depth ?? 0) - row[5]!)).toBeLessThan(2e-8 * ratio);
      expect(Math.abs((wheel.contact?.normalLoad ?? 0) - row[6]!)).toBeLessThan(0.004 * ratio);
      expect(Math.abs((wheel.tire?.overturningMoment ?? 0) - row[7]!)).toBeLessThan(1e-5 * ratio);
    }
    expect(transitions).toEqual([121, 242, 392]);
  }
}, 30000);

it('restarts named envelope controllers with nonlinear tires and tread memory across JSON, YAML and TS/WASM', () => {
  const doc = structuredClone(scene);
  Object.assign(doc.controllers[0]!.options.tire, {
    radialQuadratic: 800000,
    bottoming: { radius: 0.21, stiffness: 1e6 },
  });
  const a = loadScenario(JSON.stringify(doc), 'json');
  const b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  const drive = { ...coast, gear: 1, throttle: 0.6, steering: 0.3 };
  for (const s of [a, b]) {
    const carBody = car(s).chassis;
    setLinearVelocity(s.world, carBody, [0, 0, 0.2]);
    applyVehicle(s.world, car(s), drive, dt);
    step(s.world, dt);
  }
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
  expect(Math.abs(getVehicleState(car(a)).bristles![0]!)).toBeGreaterThan(0);
  const c = restoreScenario(snapshotScenario(b));
  for (let i = 0; i < 12; i++) {
    const input = i < 6 ? drive : coast;
    expect(applyVehicle(a.world, car(a), input, dt)).toEqual(
      applyVehicle(c.world, car(c), input, dt)
    );
    step(a.world, dt);
    wasm(c.world, dt);
  }
  expect(snapshotScenario(a)).toEqual(snapshotScenario(c));
  setPosition(a.world, car(a).chassis, [0, 5, 0]);
  const free = applyVehicle(a.world, car(a), coast, dt);
  expect(free.wheels.every((w) => !w.contact && !w.envelope)).toBe(true);
  expect(getVehicleState(car(a)).bristles).toEqual(Array(8).fill(0));
});

it('resolves a lip before a centre ray touches and balances the nonlinear springs until the travel stop', () => {
  const w = road(3);
  const body = addBody(w, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 1500, 600],
    position: [0, 0.73, -1.42],
  });
  const ray = createVehicle(w, body, { ...options, tireContact: 'ray' });
  expect(applyVehicle(w, ray, coast, dt).wheels.every((w) => !w.contact)).toBe(true);
  const tire = { ...model, radialQuadratic: 800000, bottoming: { radius: 0.21, stiffness: 1e6 } };
  const v = createVehicle(w, body, { ...options, tire });
  const { wheels } = applyVehicle(w, v, coast, dt);
  const front = wheels[0]!;
  expect(front.contact!.normalLoad).toBeGreaterThan(0);
  expect(front.contact!.normalLoad).toBeCloseTo(options.stiffness * front.contact!.compression, 7);
  expect(front.contact!.normalLoad).toBeCloseTo(
    tmeasyNormalForce(tire, 0.32, front.envelope!.depth),
    8
  );
  expect(wheels[2]!.contact).toBeUndefined();
  setPosition(w, body, [0, 0.18, -1.42]);
  const stopped = applyVehicle(w, v, coast, dt).wheels[2]!;
  expect(stopped.contact!.compression).toBeCloseTo(options.restLength, 12);
  expect(stopped.tire!.deflection).toBeGreaterThan(0.11);
  expect(stopped.contact!.normalLoad).toBeGreaterThan(options.stiffness * options.restLength);
});

it('transfers the overturning couple and offset support forces to a dynamic road for both contact methods', () => {
  for (const tireContact of ['ray', 'envelope'] as const) {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const road = addBody(w, {
      type: 'dynamic',
      mass: 5000,
      inertia: [5000, 5000, 5000],
      position: [0, -0.1, 0],
    });
    addCollider(w, road, {
      shape: { type: 'box', halfExtents: [5, 0.1, 5] },
      contributesMass: false,
      density: 1,
    });
    const body = addBody(w, {
      type: 'dynamic',
      mass: 1200,
      inertia: [800, 1500, 600],
      position: [0, 0.62, 0],
    });
    const v = createVehicle(w, body, { ...options, tireContact });
    const { wheels } = applyVehicle(w, v, coast, dt);
    const wheel = wheels[0]!;
    expect(wheel.tire!.camber).toBeCloseTo(0.1, 12);
    expect(wheel.tire!.lateralForce).toBeCloseTo(0, 12);
    const mx = -(0.1 * 0.2 ** 2 * 200000) / 12;
    const offset =
      tireContact === 'envelope'
        ? -(0.32 - wheel.envelope!.depth) * Math.sin(0.1) * Math.cos(0.1)
        : 0;
    expect(wheel.contact!.hit.point[0]).toBeCloseTo(-0.8 + offset, 12);
    const torque = 4 * (mx + offset * wheel.contact!.normalLoad);
    step(w, dt);
    expect((getAngularVelocity(w, body)[2]! * 600) / dt).toBeCloseTo(torque, 8);
    expect((getAngularVelocity(w, road)[2]! * 5000) / dt).toBeCloseTo(-torque, 8);
    expect(
      getLinearVelocity(w, body)[1]! * 1200 + getLinearVelocity(w, road)[1]! * 5000
    ).toBeCloseTo(0, 10);
  }
});

it('shares a wheel load across a gap between moving supports and filters sensors and disabled roads', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const supports = [0.8, 1.8].map((z) => {
    const body = addBody(w, {
      type: 'dynamic',
      mass: 5000,
      inertia: [5000, 5000, 5000],
      position: [0, -0.1, z],
    });
    addCollider(w, body, {
      shape: { type: 'box', halfExtents: [2, 0.1, 0.495] },
      contributesMass: false,
      density: 1,
      surfaceVelocity: [0, 0, 1],
    });
    return body;
  });
  const trigger = addBody(w, { type: 'static' });
  addCollider(w, trigger, {
    shape: { type: 'box', halfExtents: [2, 0.1, 2] },
    sensor: true,
    density: 1,
  });
  const body = addBody(w, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 1500, 600],
    position: [0, 0.62, 0],
  });
  const v = createVehicle(w, body, options);
  const sample = { center: [0, 0.3, 1.3], axle: [1, 0, 0], radius: 0.32 };
  const before = checksum(w);
  expect(sampleTireEnvelope(w, sample, { types: ['static'] })).toBeUndefined();
  expect(sampleTireEnvelope(w, sample, { excludeBody: supports[0]! })!.supports).toHaveLength(1);
  expect(checksum(w)).toBe(before);
  const { wheels } = applyVehicle(w, v, coast, dt);
  const wheel = wheels[0]!;
  expect(wheel.tire!.longitudinalForce).toBeGreaterThan(0);
  expect(wheel.envelope!.supports).toHaveLength(2);
  for (const support of wheel.envelope!.supports) expect(support.weight).toBeCloseTo(0.5, 12);
  expect(wheels[2]!.contact).toBeUndefined();
  step(w, dt);
  for (const road of supports) {
    const velocity = getLinearVelocity(w, road);
    for (const k of [1, 2])
      expect((5000 * velocity[k]!) / dt).toBeCloseTo(-wheel.contact!.force[k]!, 8);
    setBodyEnabled(w, road, false);
  }
  expect(sampleTireEnvelope(w, sample)).toBeUndefined();
});

it('measures bank angle in a rotated collider frame and ignores tangency', () => {
  const w = createWorld({ dims: 3 });
  const a = 0.15,
    s = Math.sin(a),
    c = Math.cos(a);
  const ground = addBody(w, {
    type: 'static',
    position: [s, -c, 0],
    rotation: [Math.cos(a / 2), 0, 0, Math.sin(a / 2)],
  });
  addCollider(w, ground, { shape: { type: 'box', halfExtents: [4, 1, 4] }, density: 1 });
  const sample = { center: [0, 0.3, 0], axle: [2, 0, 0], radius: 0.32 };
  const wheel = sampleTireEnvelope(w, sample)!;
  expect(wheel.camber).toBeCloseTo(-a, 12);
  expect(wheel.hit.normal[0]).toBeCloseTo(-s, 12);
  expect(wheel.hit.normal[1]).toBeCloseTo(c, 12);
  expect(sampleTireEnvelope(w, { ...sample, center: [0, 0.32, 0] })).toBeUndefined();
});

it('inverts the nonlinear normal law including bottoming, accepts a geometric depth independently and rejects invalid tires atomically', () => {
  const tire = { ...model, radialQuadratic: 800000, bottoming: { radius: 0.21, stiffness: 1e6 } };
  const normalLoad = tmeasyNormalForce(tire, 0.32, 0.12);
  expect(normalLoad).toBeCloseTo(200000 * 0.12 + 800000 * 0.12 ** 2 + 1e6 * 0.01, 9);
  const input = {
    radius: 0.32,
    normalLoad,
    friction: 0.8,
    longitudinalSpeed: 10,
    lateralSpeed: 0,
    angularSpeed: 30,
    camber: -0.1,
  };
  const f = evaluateTire(tire, input);
  expect(f.deflection).toBeCloseTo(0.12, 12);
  expect(f.overturningMoment).toBeCloseTo((0.1 * 0.2 ** 2 * (200000 + 1600000 * 0.12)) / 12, 10);
  expect(evaluateTire(tire, { ...input, deflection: 0.04 }).effectiveRadius).toBeCloseTo(
    0.32 - 0.04 / 3,
    12
  );
  expect(evaluateTire(tire, { ...input, normalLoad: 0 }).overturningMoment).toBe(0);
  for (const invalid of [
    { width: 0 },
    { width: undefined },
    { radialQuadratic: -1 },
    { bottoming: { radius: 0.32, stiffness: 1 } },
  ]) {
    expect(() => evaluateTire({ ...tire, ...invalid } as TMeasyModel, input)).toThrow();
  }
  for (const invalid of [
    { camber: Math.PI / 2 },
    { camber: NaN },
    { deflection: -1 },
    { deflection: 0.4 },
  ]) {
    expect(() => evaluateTire(tire, { ...input, ...invalid })).toThrow();
  }
  const w = road(0);
  const body = addBody(w, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 1500, 600],
    position: [0, 0.62, 0],
  });
  for (const invalid of [
    { camber: [0, 0] },
    { camber: [0, 0, 0, Math.PI / 2] },
    { tireContact: 'unknown' },
    { tire: { ...model, width: undefined } },
    { tire: undefined },
  ]) {
    expect(() => createVehicle(w, body, { ...options, ...invalid } as VehicleOptions)).toThrow();
  }
  const sample = { center: [0, 0.3, 0], axle: [1, 0, 0], radius: 0.32 };
  for (const invalid of [
    { center: [0, 0] },
    { axle: [0, 0, 0] },
    { axle: [0, 1, 0] },
    { radius: 0 },
  ]) {
    expect(() => sampleTireEnvelope(w, { ...sample, ...invalid })).toThrow();
  }
  expect(() => sampleTireEnvelope(createWorld({ dims: 2 }), sample)).toThrow();
  const v = createVehicle(w, body, { ...options, tire: { ...model, width: Number.MAX_VALUE } });
  const state = getVehicleState(v),
    before = checksum(w);
  expect(() => applyVehicle(w, v, coast, dt)).toThrow(/overflow/);
  expect(getVehicleState(v)).toEqual(state);
  expect(checksum(w)).toBe(before);
});
