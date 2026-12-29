import { expect, it } from 'bun:test';
import input from '../../examples/articulated-track-soil.json' with { type: 'json' };
import {
  addBody,
  applyForce,
  applyArticulatedTrackSoil,
  checksum,
  createArticulatedTrack,
  createSoil,
  createWorld,
  getArticulatedTrackState,
  getJoint,
  getLinearVelocity,
  getMass,
  getPosition,
  getTrackSuspensionState,
  removeBody,
  restore,
  setBodyEnabled,
  setJointMotor,
  setTrackPreload,
  snapshot,
  step,
  type TrackSuspension,
} from '../src/index';

const { track: options, dt } = input;
const gravity = [0, 0, 0];
function near(a: ArrayLike<number>, b: ArrayLike<number>, digits = 9) {
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) expect(a[i]!).toBeCloseTo(b[i]!, digits);
}

function unloaded(mount: TrackSuspension) {
  const world = createWorld({ dims: 3, gravity, solver: { iterations: 25 } });
  const chassis = addBody(world, { type: 'static' });
  const track = createArticulatedTrack(world, chassis, {
    ...options,
    roadSuspension: mount,
    idlerTensioner: mount,
  });
  for (const body of track.shoes) removeBody(world, body);
  return { world, idler: track.idler, road: track.roadWheels[0]!, sprocket: track.sprocket };
}

it('mounts each roller on a separate moving chassis axis and preserves the bottom tangent', () => {
  const w = createWorld({ dims: 3, gravity });
  const chassis = addBody(w, {
    type: 'dynamic',
    mass: 20,
    inertia: [5, 6, 4],
    rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
    angularVelocity: [1, 2, 3],
    linearVelocity: [4, 5, 6],
  });
  const track = createArticulatedTrack(w, chassis, { ...options, roadWheels: 2, straightShoes: 8 });
  const first = track.roadWheels[0]!,
    last = track.roadWheels[1]!;
  expect(getJoint(w, track.sprocket.axle)?.type).toBe('hinge');
  near(getJoint(w, track.idler.axle)!.localAxisA, [0, 0, 1]);
  near(getJoint(w, first.axle)!.localAxisA, [0, -1, 0]);
  near(getJoint(w, first.axle)!.axle!.b, [1, 0, 0]);
  const drop = -options.roadSuspension.limits[0]! / 2;
  near(getPosition(w, first.body), [drop, 0, -track.wheelbase / 6]);
  expect(first.radius + drop + options.thickness / 2).toBeCloseTo(track.pitchRadius, 12);
  for (const wheel of [track.idler, first, last]) {
    const state = getTrackSuspensionState(w, wheel);
    near([state.travel, state.speed, state.spinSpeed], [0, 0, 0]);
    expect(getMass(w, wheel.body)).toBeCloseTo(options.wheelMass, 10);
  }
  setTrackPreload(w, first, 20);
  near(
    [first, last, track.idler].map((wheel) => getTrackSuspensionState(w, wheel).preload),
    [20, 90, 70]
  );
});

it('matches the implicit spring solution and converges toward the isolated Chrono idler stroke', () => {
  // Chrono 10 ChLinkTSDA + ChLinkLockPrismatic. No shoes, gravity or contact.
  const reference = [
    [120, 0.0175593183474535, 0.02668511211637814],
    [240, 0.01630743517210309, 0.02686241067694961],
    [480, 0.015702217143198305, 0.026911336451300172],
  ] as const;
  const m = 3,
    k = 3000,
    c = 60,
    preload = 60;
  const exact = 0.02 * (1 - Math.exp(-1) * (Math.cos(3) + Math.sin(3) / 3));
  let peakError = Infinity,
    error = Infinity;
  for (const [hz, mid, end] of reference) {
    const { world, idler } = unloaded({ stiffness: k, damping: c, preload, limits: [-0.02, 0.04] });
    let x = 0,
      v = 0,
      diff = 0;
    const h = 1 / hz;
    for (let i = 1; i <= hz / 10; i++) {
      v = (m * v + h * (preload - k * x)) / (m + c * h + k * h * h);
      x += h * v;
      step(world, h);
      const s = getTrackSuspensionState(world, idler);
      near([s.travel, s.speed, s.springForce, s.stopForce], [x, v, preload - k * x - c * v, 0], 8);
      if (i === hz / 20) diff = Math.abs(s.travel - mid);
      if (i === hz / 10) diff = Math.max(diff, Math.abs(s.travel - end));
    }
    expect(diff).toBeLessThan(0.65 * peakError);
    expect(Math.abs(exact - x)).toBeLessThan(0.65 * error);
    peakError = diff;
    error = Math.abs(exact - x);
  }
  expect(peakError).toBeLessThan(0.00077);
  expect(error).toBeLessThan(0.00076);
}, 15000);

it('reports independent spring and stop forces, adjusts preload and replays from a snapshot', () => {
  const { world, road, idler, sprocket } = unloaded({
    stiffness: 1000,
    damping: 20,
    preload: 90,
    limits: [-0.002, 0.002],
  });
  const run = () => {
    applyForce(world, road.body, [0, 180, 0]);
    step(world, 0.01);
    const a = getTrackSuspensionState(world, idler),
      b = getTrackSuspensionState(world, road);
    // Reaching the stop at 0.2 m/s requires a 60 N net load on a 3 kg wheel.
    near([a.travel, a.speed, a.springForce, a.stopForce], [0.002, 0.2, 84, -24], 7);
    near(a.force, [0, 0, 60], 7);
    near([b.travel, b.speed, b.springForce, b.stopForce], [-0.002, -0.2, 96, 24], 7);
    near(b.force, [0, -120, 0], 7);
    setTrackPreload(world, idler, 120);
    step(world, 0.01);
    // The first reaction also absorbs the incoming m v / h = 60 N.
    expect(getTrackSuspensionState(world, idler).stopForce).toBeCloseTo(-178, 7);
    step(world, 0.01);
    const held = getTrackSuspensionState(world, idler);
    near([held.travel, held.speed, held.springForce, held.stopForce], [0.002, 0, 118, -118], 7);
    return checksum(world);
  };
  const saved = snapshot(world),
    final = run();
  restore(world, saved);
  expect(getTrackSuspensionState(world, idler).preload).toBe(90);
  expect(run()).toBe(final);
  for (const value of [-1, Infinity, NaN])
    expect(() => setTrackPreload(world, idler, value)).toThrow();
  expect(() => setTrackPreload(world, sprocket, 100)).toThrow();
  expect(checksum(world)).toBe(final);
}, 15000);

it('applies opposite roll moments for two physical belts on one grid and rejects duplicate loads', () => {
  const w = createWorld({ ...input.world, dims: 3 });
  const chassis = addBody(w, { ...input.chassis, type: 'dynamic' });
  const tracks = [-0.32, 0.32].map((x) =>
    createArticulatedTrack(w, chassis, { ...options, center: [x, 0, 0] })
  );
  const soil = createSoil({ ...input.soil, columns: 36, origin: [-0.72, 0, -1] });
  const before = checksum(w);
  expect(() => applyArticulatedTrackSoil(w, soil, [tracks[0]!, tracks[0]!], dt)).toThrow(
    /duplicate/
  );
  expect(() => applyArticulatedTrackSoil(w, soil, tracks, -dt)).toThrow();
  expect(soil.time).toBe(0);
  expect(soil.active.size).toBe(0);
  expect(checksum(w)).toBe(before);
  const reports = applyArticulatedTrackSoil(w, soil, tracks, dt);
  expect(soil.time).toBe(dt);
  expect(reports).toHaveLength(2);
  for (const [i, r] of reports.entries()) {
    near(r.force, [0, 450, 0]);
    near(r.torque, [0, 0, (i === 0 ? -1 : 1) * 0.32 * 450]);
    expect(r.area).toBeCloseTo(0.36, 10);
    expect(r.shoes.map((s) => s.normalForce > 0)).toEqual(tracks[i]!.shoes.map((_, k) => k < 5));
    for (const c of r.shoes.slice(0, 5))
      near([c.normalForce, c.sinkage, c.pressure], [90, 0.005, 1250]);
  }
}, 15000);

it('rejects the entire shoe batch if a later track has a paused chassis', () => {
  const w = createWorld({ ...input.world, dims: 3 });
  const tracks = [-0.32, 0.32].map((x) => {
    const chassis = addBody(w, { ...input.chassis, type: 'dynamic' });
    return createArticulatedTrack(w, chassis, { ...options, center: [x, 0, 0] });
  });
  const soil = createSoil({ ...input.soil, columns: 36, origin: [-0.72, 0, -1] });
  const last = tracks[1]!;
  setBodyEnabled(w, last.chassis, false);
  const before = checksum(w),
    terrain = structuredClone(soil);
  expect(() => applyArticulatedTrackSoil(w, soil, tracks, dt)).toThrow('disabled vehicle chassis');
  expect(checksum(w)).toBe(before);
  expect(soil).toEqual(terrain);
  setBodyEnabled(w, last.chassis, true);
  // Each shoe still uses ordinary collider filtering independently of its chassis.
  setBodyEnabled(w, last.shoes[0]!, false);
  const reports = applyArticulatedTrackSoil(w, soil, tracks, dt);
  near(
    reports.map((r) => r.area),
    [0.36, 0.288]
  );
  expect(reports[1]!.shoes[0]!.normalForce).toBe(0);
});

it('balances shoe soil impulses against whole-vehicle momentum during suspension and pin motion', () => {
  const world = createWorld({ ...input.world, dims: 3 });
  const chassis = addBody(world, { ...input.chassis, type: 'dynamic' });
  const t = createArticulatedTrack(world, chassis, options);
  const soil = createSoil(input.soil);
  const bodies = [chassis, t.sprocket.body, t.idler.body, t.roadWheels[0]!.body, ...t.shoes];
  const mass = bodies.reduce((m, b) => m + getMass(world, b), 0);
  const impulse = [0, 0, 0];
  let gap = 0;
  setJointMotor(world, t.sprocket.axle, input.speed, input.maxTorque);
  for (let i = 0; i < input.steps; i++) {
    const [r] = applyArticulatedTrackSoil(world, soil, [t], dt);
    for (let k = 0; k < 3; k++) impulse[k]! += dt * r!.force[k]!;
    step(world, dt);
    const state = getArticulatedTrackState(world, t);
    gap = Math.max(gap, state.maxPinGap);
    expect(soil.time).toBe(world.time);
    for (const wheel of [t.idler, t.roadWheels[0]!]) {
      const s = getTrackSuspensionState(world, wheel);
      expect(Math.abs(s.stopForce)).toBeLessThan(1e-7);
    }
  }
  const expected = impulse.map((j, k) => j + mass * world.gravity[k]! * world.time);
  const actual = impulse.map((_, k) =>
    bodies.reduce((sum, b) => sum + getMass(world, b) * getLinearVelocity(world, b)[k]!, 0)
  );
  near(actual, expected, 8);
  expect(impulse[1]! / world.time).toBeGreaterThan(350);
  expect(impulse[2]! / world.time).toBeGreaterThan(100);
  expect(gap).toBeLessThan(0.001);
  expect(Math.max(...soil.rut)).toBeGreaterThan(0.01);
  expect(getPosition(world, chassis)[2]).toBeGreaterThan(0.01);
  const road = getTrackSuspensionState(world, t.roadWheels[0]!);
  const idler = getTrackSuspensionState(world, t.idler);
  expect(road.travel).toBeLessThan(-0.005);
  expect(idler.travel).toBeLessThan(-0.005);
  for (const s of [road, idler]) {
    expect(s.springForce).toBeGreaterThan(150);
    expect(s.spinSpeed).toBeGreaterThan(0.5);
  }
}, 60000);

it('rejects invalid mounts and inadequate stroke clearance before creating any bodies', () => {
  const world = createWorld({ dims: 3, gravity });
  const chassis = addBody(world, { type: 'static' });
  const before = checksum(world);
  const m = options.roadSuspension;
  for (const edit of [
    { roadWheels: 0 },
    { roadSuspension: { ...m, limits: [-0.6, 0.1] } },
    { roadSuspension: { ...m, limits: [0, 0] } },
    { roadSuspension: { ...m, stiffness: 0 } },
    { roadSuspension: { ...m, damping: -1 } },
    { idlerTensioner: { ...m, limits: [-0.01, -0.005] } },
    { idlerTensioner: { ...m, limits: [-0.1, 0.01] } },
    { idlerTensioner: { ...m, preload: -1 } },
  ]) {
    expect(() => createArticulatedTrack(world, chassis, { ...options, ...edit })).toThrow();
    expect(checksum(world)).toBe(before);
  }
});
