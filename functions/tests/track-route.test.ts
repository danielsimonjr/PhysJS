import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import input from '../../examples/articulated-track-routed.json' with { type: 'json' };
import compact from '../../examples/articulated-track-drive.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyForce,
  applyTrackDrive,
  checksum,
  createArticulatedTrack,
  createTrackDrive,
  createWasmStepper,
  createWorld,
  getArticulatedTrackState,
  getAngularVelocity,
  getJoint,
  getLinearVelocity,
  getMass,
  getPosition,
  measureTrackDrive,
  removeBody,
  restore,
  snapshot,
  step,
  stepTrackDrive,
  worldPoint,
  type NscJointOptions,
  type JointHandle,
  type SolvedContact,
  type TrackRoute,
} from '../src/index';

const wasm = createWasmStepper();
const native = readFileSync(new URL('./fixtures/chrono-track-vehicle.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(',').map(Number));

it('assembles the two distinct M113 single-pin loops and follows initial native free-chassis heave', () => {
  const w = createWorld({ ...input.world, dims: 3 });
  const terrain = addBody(w, { type: 'static', position: input.ground.position });
  addCollider(w, terrain, {
    shape: { type: 'halfSpace', normal: input.ground.normal },
    friction: input.ground.friction,
    density: 1,
  });
  const chassis = addBody(w, { ...input.chassis, type: 'dynamic' });
  const d = createTrackDrive(w, chassis, input.drive);
  expect([d.left.shoes.length, d.right.shoes.length]).toEqual([63, 64]);
  const bodies = [chassis, d.carrier, d.conical!.body];
  for (const [i, t] of [d.left, d.right].entries()) {
    const route = i ? input.drive.routes.right : input.drive.routes.left;
    expect(t.roadWheels).toHaveLength(5);
    expect(t.arms).toHaveLength(5);
    bodies.push(
      ...t.shoes,
      t.sprocket.body,
      t.idler.body,
      t.idlerCarrier!.body,
      ...t.roadWheels.map((a) => a.body),
      ...t.arms!.map((a) => a.body)
    );
    const center = getPosition(w, t.sprocket.body);
    expect(center[0]).toBeCloseTo((i - 0.5) * input.drive.gauge, 12);
    for (const [k, h] of t.shoes.entries()) {
      const a = route.pins[k]!,
        b = route.pins[(k + 1) % route.pins.length]!;
      const p = getPosition(w, h);
      for (let j = 0; j < 2; j++)
        expect(p[1 + j]! - center[1 + j]!).toBeCloseTo((a[j]! + b[j]!) / 2, 11);
    }
    expect(getPosition(w, t.idlerCarrier!.body)[0]! - center[0]!).toBeCloseTo(i ? -0.1 : 0.1, 12);
    expect(getArticulatedTrackState(w, t).maxPinGap).toBeLessThan(1e-12);
  }
  const mass = bodies.reduce((sum, h) => sum + getMass(w, h), 0);
  expect(mass).toBeCloseTo(11342.86, 7);
  expect(bodies).toHaveLength(156);
  const { dt } = input;
  const report = stepTrackDrive(w, d, input.controls[0]!.command, dt, { terrain: [terrain] });
  const first = native.find((r) => r[1] === 1)!;
  expect(1 / dt).toBe(first[0]!);
  expect(report.left.points + report.right.points).toBe(0);
  expect(report.left.center).toBeUndefined();
  const v = getLinearVelocity(w, chassis),
    p = getPosition(w, chassis);
  expect(Math.abs(-v[2]! - first[10]!)).toBeLessThan(0.03);
  expect(Math.abs(v[1]! - first[12]!)).toBeLessThan(0.008);
  expect(Math.abs(p[1]! - input.chassis.position[1]! - first[9]!)).toBeLessThan(0.00002);
  for (const belt of [d.left, d.right])
    expect(getArticulatedTrackState(w, belt).maxPinGap).toBeLessThan(0.0004);
  for (let i = 0; i < 3; i++) {
    const momentum = bodies.reduce(
      (sum, h) => sum + getMass(w, h) * getLinearVelocity(w, h)[i]!,
      0
    );
    expect(momentum).toBeCloseTo(mass * dt * input.world.gravity[i]!, 7);
  }
}, 90000);

// Exact pitch polygon for compact tests. Bottom run travels to the drive in -Z.
const { straightShoes, pitch, teeth, ...rest } = compact.drive.track;
const distance = straightShoes * pitch,
  radius = pitch / (2 * Math.sin(Math.PI / teeth));
const pins: number[][] = [];
for (const sign of [-1, 1]) {
  for (let i = 0; i < straightShoes; i++)
    pins.push([sign * radius, (sign < 0 ? distance : 0) + sign * i * pitch]);
  for (let i = 0; i < teeth / 2; i++) {
    const a = (2 * Math.PI * i) / teeth;
    pins.push([
      sign * radius * Math.cos(a),
      (sign > 0 ? distance : 0) + sign * radius * Math.sin(a),
    ]);
  }
}
const roller = {
  radius: radius * Math.cos(Math.PI / teeth) - 0.02,
  inertia: [0.08, 0.05, 0.05],
  mass: 3,
};
const route: TrackRoute = {
  sprocket: roller,
  idler: { ...roller, center: [0, distance] },
  road: { centers: [], radius: 0.12, inertia: roller.inertia },
  pins,
  shoeInertia: [0.004, 0.014, 0.011],
};
const track = { ...rest, pitch, teeth, center: [0, 0, -distance / 2] };
function rig(left: TrackRoute = route, right: TrackRoute = route) {
  const w = createWorld({ ...compact.world, dims: 3, solver: { iterations: 6 } });
  const chassis = addBody(w, { ...compact.chassis, type: 'dynamic' });
  const ground = addBody(w, { type: 'kinematic-velocity', linearVelocity: [0.5, 0, -0.6] });
  addCollider(w, ground, {
    shape: { type: 'halfSpace', normal: [0, 1, 0] },
    density: 1,
    friction: 0.8,
  });
  const load = addBody(w, { type: 'dynamic', mass: 50, inertia: [5, 5, 5] });
  const d = createTrackDrive(w, chassis, {
    ...compact.drive,
    track,
    routes: { left, right },
  });
  return { w, chassis, ground, d, load };
}

it('sums opposing support impulses and signed moving-ground slip, applies the drawbar reaction once and replays both steppers', () => {
  const { w, chassis, ground, d, load } = rig();
  const before = snapshot(w),
    dt = 0.002;
  const command = { torque: 12, steering: 0.25 };
  const drawbar = { force: [0, 0, -100], point: [0, 0, -0.25], attachment: load };
  const a = stepTrackDrive(w, d, command, dt, { terrain: [ground], drawbar });
  const after = snapshot(w);
  expect(a.drive.rightBrake.modulation).toBe(0.25);
  for (const side of [a.left, a.right]) {
    expect(side.points).toBeGreaterThan(0);
    expect(side.load).toBeGreaterThan(0);
    expect(side.load).toBeCloseTo(side.force[1]!, 10);
    expect(side.slip.longitudinal).toBeGreaterThan(0);
    expect(side.slip.lateral).toBeLessThan(0);
    expect(side.slip.speed).toBeGreaterThan(0.2);
  }
  expect(a.left.center![0]).toBeLessThan(0);
  expect(a.right.center![0]).toBeGreaterThan(0);
  expect(a.left.torque[2]).toBeLessThan(0);
  expect(a.right.torque[2]).toBeGreaterThan(0);
  expect(getLinearVelocity(w, load)[2]).toBeCloseTo((100 * dt) / 50, 11);
  const bodies = [
    chassis,
    load,
    d.carrier,
    ...[d.left, d.right].flatMap((t) => [t.sprocket.body, t.idler.body, ...t.shoes]),
  ];
  for (let i = 0; i < 3; i++) {
    const momentum = bodies.reduce(
      (s, h) => s + getMass(w, h) * (getLinearVelocity(w, h)[i]! - dt * compact.world.gravity[i]!),
      0
    );
    expect(momentum).toBeCloseTo(a.left.impulse[i]! + a.right.impulse[i]!, 9);
  }
  restore(w, before);
  expect(stepTrackDrive(w, d, command, dt, { terrain: [ground], drawbar, advance: wasm })).toEqual(
    a
  );
  expect(snapshot(w)).toEqual(after);
  const second = snapshot(w);
  const stop = stepTrackDrive(w, d, { torque: 0, parkingBrake: true }, dt, { terrain: [ground] });
  restore(w, second);
  const contacts: SolvedContact[] = [];
  applyTrackDrive(w, d, { torque: 0, parkingBrake: true });
  step(w, dt, { postSolve: (r) => contacts.push(r) });
  expect(measureTrackDrive(w, d, [ground], contacts, dt)).toEqual(stop);
}, 30000);

it('solves a free rotated closed chain in a single sweep with no artificial lateral compliance', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 1 } });
  const chassis = addBody(w, { type: 'static', rotation: [0, 0, Math.SQRT1_2, Math.SQRT1_2] });
  const t = createArticulatedTrack(w, chassis, { ...track, route });
  for (const h of [t.idler.body, t.sprocket.body]) removeBody(w, h);
  const centers = t.shoes.map((h) => getPosition(w, h));
  const anchors = t.shoes.map((h) => worldPoint(w, h, [0, 0, -pitch / 2]));
  applyForce(w, t.shoes[3]!, [0, 1000, 0]);
  step(w, 0.001);
  const momentum = t.shoes.reduce((s, h) => s + getMass(w, h) * getLinearVelocity(w, h)[1]!, 0);
  expect(momentum).toBeCloseTo(1, 10);
  for (const [k, h] of t.shoes.entries()) {
    const next = (k + 1) % t.shoes.length;
    // Evaluate lateral pin velocities at the entering poses used for J.
    function lateralSpeed(i: number) {
      const body = t.shoes[i]!,
        omega = getAngularVelocity(w, body),
        center = centers[i]!,
        p = anchors[k]!;
      return (
        getLinearVelocity(w, body)[1]! +
        omega[2]! * (p[0]! - center[0]!) -
        omega[0]! * (p[2]! - center[2]!)
      );
    }
    expect(lateralSpeed(k)).toBeCloseTo(lateralSpeed(next), 9);
    const a = worldPoint(w, h, [0, 0, -pitch / 2]);
    const b = worldPoint(w, t.shoes[next]!, [0, 0, pitch / 2]);
    expect(Math.hypot(...a.map((x, i) => x - b[i]!))).toBeLessThan(1e-6);
  }
}, 30000);

it('rejects clipped, reversed and misplaced paths before publishing either belt or loaded steps', () => {
  const w = createWorld({ dims: 3 });
  const chassis = addBody(w, { type: 'dynamic', mass: 2, inertia: [1, 1, 1] });
  const h = checksum(w);
  const { left, right } = input.drive.routes;
  expect(() =>
    createTrackDrive(w, chassis, {
      ...input.drive,
      routes: { left, right: { ...right, filterWheels: false } },
    })
  ).toThrow('rollers overlap');
  expect(checksum(w)).toBe(h);
  for (const invalid of [
    { ...route, sphericalPin: -1 },
    { ...route, sphericalPin: pins.length },
    { ...route, sphericalPin: 1.5 },
    { ...route, pins: pins.slice(1) },
    { ...route, pins: pins.slice().reverse() },
    { ...route, idler: { ...route.idler, center: [0, 3] } },
    { ...route, idler: { ...route.idler, center: [0, 0.2] } },
    { ...route, sprocket: { ...route.sprocket, phase: NaN } },
    { ...route, road: { ...route.road, inertia: [1, 0, 1] } },
  ]) {
    expect(() =>
      createTrackDrive(w, chassis, {
        ...compact.drive,
        track,
        routes: { left: route, right: invalid },
      })
    ).toThrow();
    expect(checksum(w)).toBe(h);
  }
  for (const conflict of [
    { pinBending: { stiffness: 1, damping: 0 } },
    { pinBushing: { stiffness: 20, damping: 5, tiltStiffness: 10, tiltDamping: 2 } },
  ]) {
    expect(() =>
      createArticulatedTrack(w, chassis, {
        ...track,
        ...conflict,
        route: { ...route, sphericalPin: 0 },
      })
    ).toThrow('sphericalPin');
    expect(checksum(w)).toBe(h);
  }
  const r = rig();
  const s = snapshot(r.w);
  for (const terrain of [[r.chassis], [r.ground, r.ground], [r.d.left.shoes[0]!]]) {
    expect(() => stepTrackDrive(r.w, r.d, { torque: 1 }, 0.002, { terrain })).toThrow();
  }
  expect(() =>
    stepTrackDrive(r.w, r.d, { torque: 10, parkingBrake: true }, 0.002, {
      terrain: [r.ground],
      advance: (...args) => {
        step(...args);
        throw Error('after solve');
      },
    })
  ).toThrow('after solve');
  expect(snapshot(r.w)).toEqual(s);
}, 30000);

it('closes both belts with a ball and a cross, preserving NSC loads and surface moments through replay', () => {
  const { w, d, chassis, ground } = rig(
    { ...route, sphericalPin: 0 },
    { ...route, sphericalPin: pins.length - 1 }
  );
  const joints = new Map<JointHandle, NscJointOptions>();
  for (const [belt, start] of [
    [d.left, 0],
    [d.right, pins.length - 1],
  ] as const) {
    expect(belt.pins).toHaveLength(pins.length);
    for (const [i, h] of belt.pins.entries()) {
      const kind =
        i === start ? 'spherical' : i === (start + 1) % pins.length ? 'universal' : 'hinge';
      expect(getJoint(w, h)?.type).toEqual(kind);
      joints.set(h, kind === 'universal' ? { model: 'direction' } : { model: 'lock' });
    }
    expect(getArticulatedTrackState(w, belt).maxPinGap).toBeLessThan(1e-12);
  }
  const dt = 0.002,
    start = snapshot(w);
  const nscContact = { joints };
  const command = { torque: 12, steering: 0.25 };
  const contacts: SolvedContact[] = [];
  applyTrackDrive(w, d, command);
  step(w, dt, { nscContact, postSolve: (r) => contacts.push(r) });
  const result = measureTrackDrive(w, d, [ground], contacts, dt);
  const end = checksum(w);
  expect(result.left.load).toBeGreaterThan(0);
  expect(result.right.load).toBeGreaterThan(0);
  const selected = contacts.find(
    (p) =>
      p.normalImpulse > 0 &&
      ((p.contact.bodyA === ground && d.left.shoes.includes(p.contact.bodyB)) ||
        (p.contact.bodyB === ground && d.left.shoes.includes(p.contact.bodyA)))
  )!;
  const single = measureTrackDrive(w, d, [ground], [selected], dt).left;
  const shoe = selected.contact.bodyA === ground ? selected.pointB! : selected.pointA!;
  const arm = shoe.map((x, k) => x - getPosition(w, chassis)[k]!);
  for (let k = 0; k < 3; ++k) {
    const a = (k + 1) % 3,
      b = (k + 2) % 3;
    expect(single.center![k]).toBeCloseTo(shoe[k]!, 11);
    expect(single.torque[k]).toBeCloseTo(
      arm[a]! * single.force[b]! - arm[b]! * single.force[a]!,
      9
    );
  }
  restore(w, start);
  const replay = stepTrackDrive(w, d, command, dt, {
    terrain: [ground],
    advance: (view, h, hooks) => wasm(view, h, { ...hooks, nscContact }),
  });
  expect(replay).toEqual(result);
  expect(checksum(w)).toBe(end);
}, 60000);
