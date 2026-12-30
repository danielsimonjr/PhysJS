import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import doc from '../../examples/vehicle-turn-pitman.json' with { type: 'json' };
import shafts from '../../examples/vehicle-chrono-fiala-turn.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyVehicle,
  checksum,
  createVehicle,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getCollider,
  getLinearVelocity,
  getPosition,
  getVehicleState,
  getVehicleSteeringState,
  loadScenario,
  restoreScenario,
  sampleTireSinglePoint,
  serializeScenario,
  setBodyEnabled,
  snapshotScenario,
  step,
  type LoadedScenario,
  type VehicleOptions,
} from '../src/index';

const options = doc.controllers[0]!.options as unknown as VehicleOptions;
const probe = { center: [0, 0.3, 0], axle: [1, 0, 0], radius: 0.32 };
function data(name: string) {
  return readFileSync(new URL('./fixtures/chrono-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
}
function road(kind: number) {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const body = addBody(w, { type: 'static' });
  const plane = (x: number, y: number, z: number) =>
    addCollider(w, body, {
      shape: { type: 'halfSpace', normal: [-y, 1, -x] },
      offset: [0, z, 0],
      density: 1,
      friction: 0.75,
    });
  if (kind === 1) plane(0.12, -0.17, 0);
  else if (kind === 2) {
    plane(0.25, 0.07, -0.003);
    plane(-0.07, 0.16, -0.002);
  } else plane(0, 0, 0);
  if (kind === 3 || kind === 4)
    addCollider(w, body, {
      shape: { type: 'box', halfExtents: [0.5, 0.0175, 0.5] },
      offset: kind === 3 ? [0, 0.0175, 0.5] : [0.522, 0.0175, 0],
      density: 1,
      friction: 0.42,
    });
  return { w, body };
}
// Native X, Y and Z correspond to PhysJS forward Z, lateral X and up Y.
function native(v: readonly number[]) {
  return [v[2]!, v[0]!, v[1]!];
}
function car(s: LoadedScenario) {
  const c = s.controllers.get('rig');
  if (c?.type !== 'wheeled') throw Error('missing car');
  return c.vehicle;
}

type Vector = readonly number[];
const dot = (a: Vector, b: Vector) => a.reduce((s, x, i) => s + x * b[i]!, 0);
const cross = (a: Vector, b: Vector) => [
  a[1]! * b[2]! - a[2]! * b[1]!,
  a[2]! * b[0]! - a[0]! * b[2]!,
  a[0]! * b[1]! - a[1]! * b[0]!,
];
const sum = (a: Vector, b: Vector, weight = 1) => a.map((x, i) => x + weight * b[i]!);

it('matches all 180 ChTire single-point decisions, depths, support points and surface coefficients', () => {
  const worlds = [0, 1, 2, 3, 4].map(road);
  const rows = data('single-point');
  expect(rows).toHaveLength(180);
  let active = 0;
  for (const r of rows) {
    const { w } = worlds[r[0]!]!,
      t = r[1]!,
      g = r[2]!;
    const axle = [Math.cos(t) * Math.cos(g), Math.sin(g), -Math.sin(t) * Math.cos(g)];
    const p = sampleTireSinglePoint(w, { ...probe, center: [0, r[4]!, r[3]!], axle });
    expect(!!p).toBe(!!r[5]);
    if (!p) continue;
    active++;
    expect(r[6]).toBe(2);
    expect(p.depth).toBeCloseTo(r[7]!, 13);
    expect(Math.fround(getCollider(w, p.hit.collider)!.friction)).toBe(r[8]!);
    native(p.hit.point).forEach((x, k) => expect(x).toBeCloseTo(r[k + 9]!, 13));
    native(p.foot.point)
      .slice(0, 2)
      .forEach((x, k) => expect(x).toBeCloseTo(r[k + 18]!, 13));
    // Native frames may contract at nonzero camber. Keep unit normals for
    // material and force application in the public query.
    expect(Math.hypot(...p.forward)).toBeCloseTo(1, 13);
    expect(Math.hypot(...p.lateral)).toBeCloseTo(1, 13);
    expect(dot(p.forward, p.hit.normal)).toBeCloseTo(0, 13);
    expect(dot(p.forward, axle)).toBeCloseTo(0, 13);
    expect(Math.sin(p.camber)).toBeCloseTo(dot(axle, p.hit.normal), 13);
  }
  expect(active).toBe(120);
});

it('projects the full hub moment, reacts it on a moving road and balances a massless spring', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const support = addBody(w, {
    type: 'dynamic',
    mass: 500,
    inertia: [500, 500, 500],
    position: [0, -0.05, 0],
    linearVelocity: [-0.2, 0, 0.12],
  });
  addCollider(w, support, {
    contributesMass: false,
    density: 1,
    friction: 0.75,
    shape: { type: 'box', halfExtents: [0.4, 0.05, 0.4] },
  });
  const body = addBody(w, {
    type: 'dynamic',
    mass: 1200,
    inertia: [1100, 1100, 1100],
    position: [0.8, 0.66, -1.3],
    linearVelocity: [0.3, 0, 4],
  });
  const { suspension: _, ...rigid } = options;
  const v = createVehicle(w, body, { ...rigid, camber: [0.23, 0, 0, 0] });
  const initial = getVehicleState(v).wheelSpeeds[0]!;
  const dt = 0.001;
  const report = applyVehicle(w, v, { gear: 1, steering: 0.22, throttle: 1, brake: 0 }, dt);
  expect(report.wheels.filter((x) => x.contact)).toHaveLength(1);
  const a = report.wheels[0]!,
    p = a.singlePoint!,
    c = a.contact!,
    t = a.tire!;
  expect(c.normalLoad).toBeCloseTo(30000 * c.compression, 8);
  expect(c.normalLoad).toBeCloseTo(200000 * p.depth, 8);
  const axis = p.lateral.map(
    (x, i) => x * Math.cos(p.camber) + p.hit.normal[i]! * Math.sin(p.camber)
  );
  const couple = sum([0, 0, 0], p.hit.normal, t.aligningMoment);
  const m = sum(cross(sum(p.hit.point, p.center, -1), c.force), couple);
  const torque = dot(axis, m);
  expect(a.spindle!.moment).toEqual(m);
  expect(a.spindle!.axleTorque).toBeCloseTo(torque, 10);
  expect(Math.abs(torque + t.effectiveRadius! * t.longitudinalForce)).toBeGreaterThan(0.1);
  expect((0.92 * (a.angularSpeed! - initial)) / dt).toBeCloseTo(100 + torque, 8);
  const supportMoment = sum(cross(sum(p.hit.point, getPosition(w, support), -1), c.force), couple);
  step(w, dt);
  getAngularVelocity(w, support).forEach((x, i) =>
    expect((-500 * x) / dt).toBeCloseTo(supportMoment[i]!, 8)
  );
  getLinearVelocity(w, support).forEach((x, i) =>
    expect((500 * ([-0.2, 0, 0.12][i]! - x)) / dt).toBeCloseTo(c.force[i]!, 8)
  );
});

const dt = 0.002;
const tick = (s: LoadedScenario, i: number, advance: typeof step, brake = 0) => {
  const v = car(s);
  const control = {
    gear: 1,
    steering: (0.045 * Math.sin((2 * Math.PI * i * dt) / 0.24)) / v.rack!.travel,
    throttle: 1 - brake,
    brake,
  };
  const report = applyVehicle(s.world, v, control, dt);
  advance(s.world, dt);
  return report;
};
it('matches the first 10 ms of powered Pitman and MacPherson motion on four loaded Fiala tires', () => {
  const a = loadScenario(JSON.stringify(doc), 'json');
  const rows = data('pitman-turn');
  for (let i = 0; i < 5; i++) {
    const report = tick(a, i, step);
    if (i !== 0 && i !== 4) continue;
    const v = car(a),
      rack = getVehicleSteeringState(a.world, v);
    for (const j of [0, 1]) {
      const r = rows.shift()!;
      expect(r.slice(0, 3)).toEqual([500, i + 1, j]);
      expect(Math.abs(getPosition(a.world, v.chassis)[2]! - r[5]!)).toBeLessThan(2e-6);
      expect(Math.abs(rack.position - r[24]!)).toBeLessThan(2e-6);
      for (const k of [0, 1]) {
        const wheel = report.wheels[2 * k + j]!,
          a0 = 27 + 8 * k;
        expect(wheel.driveTorque).toBe(100);
        expect(Math.abs(wheel.angularSpeed! - r[a0]!)).toBeLessThan(0.01);
        expect(Math.abs(wheel.singlePoint!.depth - r[a0 + 1]!)).toBeLessThan(2e-5);
        const force = wheel.contact!.force;
        expect(Math.hypot(...sum(force, r.slice(a0 + 2, a0 + 5), -1))).toBeLessThan(15);
        expect(Math.hypot(...sum(wheel.spindle!.moment, r.slice(a0 + 5, a0 + 8), -1))).toBeLessThan(
          5
        );
      }
    }
  }
  expect(rows).toHaveLength(0);
}, 30000);

it('replays yaw, spin and brake reactions from YAML with the Wasm stepper', () => {
  const base = loadScenario(JSON.stringify(doc), 'json');
  const a = loadScenario(serializeScenario(base.scenario, 'yaml'), 'yaml');
  tick(a, 0, step);
  const b = restoreScenario(snapshotScenario(a));
  const braking = tick(a, 1, step, 1);
  expect(braking.wheels[0]!.brakeTorque).toBe(-120);
  expect(Math.abs(braking.wheels[0]!.roadSteeringTorque!)).toBeGreaterThan(1);
  expect(tick(b, 1, createWasmStepper(), 1)).toEqual(braking);
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
}, 30000);

it('rejects incompatible spindle settings before assembly, skips tangency, filtered terrain and singular poses', () => {
  const { w, body } = road(0);
  const chassis = addBody(w, { type: 'dynamic', mass: 1000, inertia: [1, 1, 1] });
  const sensor = addBody(w, { type: 'static', position: [0, 0.04, 0] });
  addCollider(w, sensor, {
    density: 1,
    sensor: true,
    shape: { type: 'box', halfExtents: [0.1, 0.01, 0.1] },
  });
  const before = checksum(w);
  expect(sampleTireSinglePoint(w, probe)!.hit.body).toBe(body);
  expect(sampleTireSinglePoint(w, { ...probe, center: [0, 0.32, 0] })).toBeUndefined();
  expect(sampleTireSinglePoint(w, { ...probe, center: [0, -0.1, 0] })).toBeUndefined();
  expect(sampleTireSinglePoint(w, probe, { excludeBody: body })).toBeUndefined();
  expect(() => sampleTireSinglePoint(w, { ...probe, axle: [0, 1, 0] })).toThrow();
  expect(() => sampleTireSinglePoint(w, { ...probe, radius: Infinity })).toThrow();
  for (const change of [
    { tireContact: 'ray' },
    { tireContact: 'envelope', treadStrips: 3 },
    { tireIntegration: 'implicit' },
    { spindleTorque: 'contact' },
  ]) {
    expect(() => createVehicle(w, chassis, { ...options, ...change } as VehicleOptions)).toThrow();
  }
  expect(checksum(w)).toBe(before);
  setBodyEnabled(w, body, false);
  expect(sampleTireSinglePoint(w, probe)).toBeUndefined();
});

it('passes projected road torques to the shaft drive for each explicit disc and leaves the rolling-radius default intact', () => {
  const controller = shafts.controllers[0]!;
  for (const tireContact of ['singlePoint', 'envelope', 'fourPoint']) {
    const evaluate = (project: boolean) => {
      const options = {
        ...controller.options,
        tireContact,
        camber: [-0.11, 0.1, -0.08, 0.07],
        ...(project && { spindleTorque: 'contactMoment' }),
      };
      const a = loadScenario(
        JSON.stringify({ ...shafts, controllers: [{ ...controller, id: 'rig', options }] }),
        'json'
      );
      return applyVehicle(
        a.world,
        car(a),
        { gear: 'auto', throttle: 1, brake: 0, steering: 0.15 },
        0.001
      );
    };
    const a = evaluate(true),
      b = evaluate(false);
    expect(a.shaftDrive!.roadTorques).toEqual(a.wheels.map((x) => x.spindle!.axleTorque));
    expect(b.shaftDrive!.roadTorques).toEqual(
      b.wheels.map((x) => x.rollingTorque! - x.tire!.effectiveRadius! * x.tire!.longitudinalForce)
    );
    expect(a.shaftDrive!.roadTorques).not.toEqual(b.shaftDrive!.roadTorques);
    expect(a.wheels.map((x) => x.tire)).toEqual(b.wheels.map((x) => x.tire));
  }
});

it('takes grade from the initial shoulder, applies the load on the projected road and releases over a void', () => {
  const { w, body } = road(0);
  const edge = addBody(w, { type: 'static', position: [0.16, 0.0175, 0] });
  addCollider(w, edge, {
    density: 1,
    friction: 0.42,
    shape: { type: 'box', halfExtents: [0.1, 0.0175, 0.1] },
  });
  const tilt = 0.2,
    s = Math.sin(tilt),
    c = Math.cos(tilt);
  const disc = { ...probe, axle: [c, s, 0] };
  const patch = sampleTireSinglePoint(w, disc)!;
  expect(patch.foot.body).toBe(edge);
  expect(patch.hit.body).toBe(body);
  const gap = (0.3 - 0.035) * c + 0.32 * s * s;
  expect(patch.depth).toBeCloseTo(0.32 * c - gap, 13);
  expect(patch.hit.point[0]).toBeCloseTo(s * gap, 13);
  expect(sampleTireSinglePoint(w, disc, { excludeBody: body })).toBeUndefined();
});
