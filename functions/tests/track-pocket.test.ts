import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import cfg from '../../examples/articulated-track-routed.json' with { type: 'json' };
import patch from '../../examples/articulated-track-pockets.json' with { type: 'json' };
import rig from '../../examples/articulated-track-drive.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  stepContinuous,
  applyTrackDrive,
  createArticulatedTrack,
  createTrackDrive,
  createWasmStepper,
  createWorld,
  createParallelStepper,
  runPhysicsJob,
  type SolverWorker,
  findContacts,
  getAngularVelocity,
  getCollider,
  setColliderShapes,
  setColliderEnabled,
  setColliderMaterial,
  getLinearVelocity,
  getMass,
  getTrackDriveState,
  removeBody,
  restore,
  setAngularVelocity,
  setPosition,
  setRotation,
  snapshot,
  step,
  type SolvedContact,
} from '../src/index';

function trace(name: string) {
  return readFileSync(new URL('./fixtures/chrono-track-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
}
const contacts = trace('pockets'),
  brakes = trace('braking');
const wasm = createWasmStepper();
const route = {
  ...cfg.drive.routes.left,
  sprocket: { ...cfg.drive.routes.left.sprocket, ...patch.sprocket },
};
const track = { ...cfg.drive.track, center: [0, 0, 0], route };
function gearRig() {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const chassis = addBody(w, { type: 'static' });
  const t = createArticulatedTrack(w, chassis, track);
  const shoe = t.shoes[0]!;
  for (const h of [
    ...t.shoes.slice(1),
    t.idler.body,
    t.idlerCarrier!.body,
    ...t.roadWheels.map((r) => r.body),
    ...t.arms!.map((r) => r.body),
  ])
    removeBody(w, h);
  function place(pose: number[]) {
    const a = pose[4]!;
    setPosition(w, shoe, [-pose[2]!, pose[3]!, -pose[1]!]);
    setRotation(w, shoe, [Math.cos(a / 2), -Math.sin(a / 2), 0, 0]);
  }
  return { w, t, shoe, place };
}

it('reconstructs native circular flanks and both shoe rollers at the two disk planes, including separated and truncated arcs', async () => {
  const { w, t, shoe, place } = gearRig();
  const poses = new Set(contacts.map((r) => r[0]!));
  expect(poses.size).toBe(20);
  for (const id of poses) {
    const expected = contacts.filter((r) => r[0] === id && r.length > 5);
    place(contacts.find((r) => r[0] === id)!);
    const rows = findContacts(w, { margin: 0.01 });
    const convert = (v: readonly number[]) => [-v[2]!, -v[0]!, v[1]!];
    expect(rows.length).toBe(expected.length);
    for (const m of rows) {
      expect(m.bodyA).toBe(t.sprocket.body);
      expect(m.bodyB).toBe(shoe);
      expect(m.points.length).toBe(1);
      const q = m.points[0]!,
        n = convert(m.normal),
        p = convert(q.position);
      const values = [
        ...p.map((v, j) => v + 0.5 * n[j]! * q.depth),
        ...p.map((v, j) => v - 0.5 * n[j]! * q.depth),
        ...n,
        -q.depth,
      ];
      const index = expected.findIndex((r) =>
        values.every((x, k) => Math.abs(x - r[k + 5]!) < 1e-11)
      );
      expect(index).toBeGreaterThanOrEqual(0);
      expected.splice(index, 1);
    }
  }
  place(contacts.find((r) => r[0] === 267)!);
  const before = snapshot(w);
  const pair = findContacts(w)[0]!;
  for (const h of [pair.colliderA, pair.colliderB]) {
    const c = getCollider(w, h)!;
    expect(c.trackPocket || c.trackShoe?.roller).toBeTruthy();
    const shape = c.shape;
    if (shape.type !== 'cylinder') throw new Error('expected a cylinder');
    const other = h === pair.colliderA ? pair.colliderB : pair.colliderA;
    expect(() =>
      setColliderShapes(w, [
        { handle: other, shape: getCollider(w, other)!.shape, offset: [0.04, 0, 0] },
        { handle: h, shape: { ...shape, radius: shape.radius * 2 } },
      ])
    ).toThrow(/rebuild the track/);
    expect(snapshot(w)).toEqual(before);
    setColliderShapes(w, [{ handle: h, shape: { ...c.shape }, offset: [0.003, 0, 0] }]);
    setColliderMaterial(w, h, { friction: 0.24 });
    setColliderEnabled(w, h, false);
    setColliderEnabled(w, h, true);
    const saved = snapshot(w);
    removeBody(w, c.body);
    restore(w, saved);
    const r = getCollider(w, h)!;
    expect(r.trackPocket).toEqual(c.trackPocket);
    expect(r.trackShoe).toEqual(c.trackShoe);
    expect(r.offset).toEqual([0.003, 0, 0]);
    expect(r.friction).toBe(0.24);
    restore(w, before);
  }
  const impulses: SolvedContact[] = [];
  step(w, 0.002, { postSolve: (r) => impulses.push(r) });
  expect(impulses.some((r) => r.normalImpulse > 0)).toBeTrue();
  const after = snapshot(w);
  for (const [k, speed] of getLinearVelocity(w, shoe).entries()) {
    expect(speed * getMass(w, shoe)).toBeCloseTo(
      impulses.reduce((s, r) => s + r.impulse[k]!, 0),
      9
    );
  }
  expect(Math.abs(getAngularVelocity(w, t.sprocket.body)[0]!)).toBeGreaterThan(0);
  restore(w, before);
  wasm(w, 0.002);
  expect(snapshot(w)).toEqual(after);
  // Serialize the actual narrowphase input and reconstruct the same contacts in the worker API.
  restore(w, before);
  function worker(): SolverWorker {
    const listeners = new Set<(e: { data: unknown }) => void>();
    return {
      postMessage(job) {
        const data = runPhysicsJob(structuredClone(job));
        for (const receive of listeners) receive({ data });
      },
      addEventListener(_type, receive) {
        listeners.add(receive);
      },
      removeEventListener(_type, receive) {
        listeners.delete(receive);
      },
    };
  }
  const run = createParallelStepper([worker(), worker()], { minPairs: 0 });
  const result = await run(w, 0.002);
  expect(result.collisionJobs).toBeGreaterThan(0);
  expect(snapshot(w)).toEqual(after);

  // At z=75 mm the rear roller just protrudes beyond the actual box (73.92 mm).
  // Do not hit the cylinder proxy before the ordinary static target.
  restore(w, before);
  removeBody(w, t.sprocket.body);
  place([0, 0, 0, 0, 0]);
  const bullet = addBody(w, {
    type: 'dynamic',
    mass: 1,
    inertia: [1, 1, 1],
    position: [0, 0, 0.075],
    linearVelocity: [0, -1, 0],
  });
  const shape = { type: 'sphere' as const, radius: 0.00035 };
  addCollider(w, bullet, { shape, density: 1, contributesMass: false });
  expect(findContacts(w)).toHaveLength(0);
  setPosition(w, bullet, [0, 0.025, 0.075]);
  const target = addBody(w, { type: 'static', position: [0, -0.025, 0.075] });
  addCollider(w, target, { shape, density: 1 });
  const hits = new Set<number>();
  stepContinuous(w, 0.055, {
    preContinuous(c) {
      hits.add(c.bodyA === bullet ? c.bodyB : c.bodyA);
      return true;
    },
  });
  expect([...hits]).toEqual([target]);
  expect(Math.abs(getLinearVelocity(w, bullet)[1]!)).toBeLessThan(0.01);
}, 60000);

function stand(thermal = false) {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 8 } });
  const chassis = addBody(w, { type: 'kinematic-velocity' });
  const d = createTrackDrive(w, chassis, {
    ...rig.drive,
    brakeTorque: 10000,
    ...(thermal && { brakeThermal: { heatCapacity: 1 } }),
  });
  for (const t of [d.left, d.right]) for (const h of [...t.shoes, t.idler.body]) removeBody(w, h);
  return { w, d, chassis };
}

it('uses the entering relative shaft speed to recover native simple brake torque on both sides of reversals', () => {
  const { w, d, chassis } = stand();
  expect(brakes).toHaveLength(24);
  for (const r of brakes) {
    const right = r[1] === 1;
    setAngularVelocity(w, chassis, [-r[2]!, 0, 0]);
    setAngularVelocity(w, (right ? d.right : d.left).sprocket.body, [-r[3]!, 0, 0]);
    applyTrackDrive(w, d, {
      torque: 0,
      brakeModel: 'sampled',
      ...(right ? { rightBrake: r[4]! } : { leftBrake: r[4]! }),
    });
    const saved = r[0] === 380 ? snapshot(w) : undefined;
    (right ? wasm : step)(w, 0.002);
    const s = getTrackDriveState(w, d);
    const brake = right ? s.rightBrake : s.leftBrake;
    expect(brake.sampledBrake).toBeTrue();
    expect(-brake.torques[0]!).toBeCloseTo(r[5]!, 8);
    expect(Math.abs(-brake.torques[0]! - r[6]!)).toBeLessThan(8);
    expect((right ? s.leftBrake : s.rightBrake).torques[0]).toBeCloseTo(0, 12);
    if (saved) {
      const after = snapshot(w);
      restore(w, saved);
      (right ? step : wasm)(w, 0.002);
      expect(snapshot(w)).toEqual(after);
    }
  }
  applyTrackDrive(w, d, { torque: 0, brakeModel: 'sampled', parkingBrake: true });
  step(w, 0.002);
  expect(getTrackDriveState(w, d).rightBrake.sampledBrake).toBeUndefined();
}, 30000);

it('applies zero sampled service torque at rest and preserves ordinary holding brakes and thermal packs', () => {
  const { w, d } = stand();
  const base = snapshot(w);
  applyTrackDrive(w, d, { torque: 1, brake: 1, brakeModel: 'sampled' });
  step(w, 0.002);
  expect(getTrackDriveState(w, d).rightBrake.torques[0]).toBeCloseTo(0, 12);
  expect(getTrackDriveState(w, d).right.speed).toBeGreaterThan(0);
  restore(w, base);
  applyTrackDrive(w, d, { torque: 1, brake: 1 });
  step(w, 0.002);
  expect(getTrackDriveState(w, d).rightBrake.torques[0]).toBeLessThan(0);
  const hot = stand(true);
  const before = snapshot(hot.w);
  expect(() =>
    applyTrackDrive(hot.w, hot.d, { torque: 4, brakeModel: 'sampled', brake: 1 })
  ).toThrow();
  expect(snapshot(hot.w)).toEqual(before);
}, 30000);

it('rejects infeasible and malformed sprocket profiles before assembly', () => {
  const w = createWorld({ dims: 3 });
  const chassis = addBody(w, { type: 'static' });
  const before = snapshot(w);
  for (const invalid of [
    { radius: 0.097 },
    { radius: 0.03 },
    { orbit: 0.25 },
    { separation: 0.4 },
    { front: -0.06 },
    { front: 0.073, rear: -0.073 },
    { rear: -0.1 },
    { rollerRadius: NaN },
    { friction: -1 },
  ]) {
    const sprocket = { ...route.sprocket, pockets: { ...route.sprocket.pockets, ...invalid } };
    expect(() =>
      createArticulatedTrack(w, chassis, { ...track, route: { ...route, sprocket } })
    ).toThrow();
    expect(snapshot(w)).toEqual(before);
  }
});
