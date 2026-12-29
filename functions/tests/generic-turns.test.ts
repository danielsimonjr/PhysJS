import { expect, it } from 'bun:test';
import {
  quaternionFromAxisAngle as turn,
  quaternionMultiply as product,
} from '@danielsimonjr/mathts-functions';
import {
  addBody,
  addJoint,
  checksum,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getJoint,
  getJointAxisCoordinate,
  getJointReaction,
  isSleeping,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setBodyEnabled,
  setJointAxisLimits,
  setJointAxisMotor,
  setJointLockedAxes,
  setKinematicTarget,
  setRotation,
  sleepBody,
  snapshotScenario,
  step,
  type JointAxisMotor,
  type JointDescriptor,
} from '../src/index';
import measurements from './fixtures/rapier-turns.json';

const dt = 1 / 120,
  x = [1, 0, 0],
  y = [0, 1, 0],
  z = [0, 0, 1],
  origin = [0, 0, 0];
function rotor(dims: 2 | 3) {
  const anchorA = origin.slice(0, dims);
  const world = createWorld({ dims, gravity: anchorA, solver: { sleeping: false } });
  const bodyA = addBody(world, { type: 'static' });
  const bodyB = addBody(world, {
    type: 'dynamic',
    mass: 2,
    inertia: dims === 2 ? [0.25] : [0.2, 0.2, 0.2],
  });
  const axis = dims === 2 ? ('AngZ' as const) : ('AngX' as const);
  const desc = {
    type: 'generic' as const,
    bodyA,
    bodyB,
    anchorA,
    continuousAxis: axis,
    lockedAxes: dims === 2 ? 3 : 55,
    ...(dims === 3 && { axis: [0.6, 0.8, 0] }),
  };
  return { world, desc, axis };
}

// Independent Rapier 0.21.0 force-driven runs. See GENERIC_JOINTS.md.
for (const { dims, mode, rows } of measurements) {
  if (dims !== 2 && dims !== 3) throw new Error('unexpected dims');
  it(`compares a ${dims}D continuous ${mode} trial with measured Rapier rotations`, () => {
    const { world, desc, axis } = rotor(dims);
    const target = 4 * Math.PI + 0.5,
      upper = 2 * Math.PI + 0.25;
    const drive = (speed: number) => ({ speed, damping: 20, maxEffort: 4.5 });
    const motor: JointAxisMotor =
      mode === 'target' ? { target, stiffness: 10, damping: 4, maxEffort: 4.5 } : drive(7.25);
    const h = addJoint(world, {
      ...desc,
      axisControls: {
        [axis]: { motor, ...(mode === 'limit' && { limits: [-2 * Math.PI, upper] }) },
      },
    });
    let frame = 0;
    for (const row of rows) {
      while (frame < row[0]!) {
        ++frame;
        if (mode === 'velocity' && frame === 211) setJointAxisMotor(world, h, axis, drive(-8.5));
        step(world, dt);
      }
      const { position, speed } = getJointAxisCoordinate(world, h, axis);
      if (mode === 'velocity') {
        expect(Math.abs(position - row[1]!)).toBeLessThan(dims === 2 ? 0.01468 : 0.00413);
        expect(Math.abs(speed - row[2]!)).toBeLessThan(7.6e-6);
      } else if (mode === 'target') {
        // Rapier's principal-coordinate drive never reached a steady
        // multi-turn target. PhysJS measures the absolute turn count.
        expect(row[1]!).toBeGreaterThan(60);
        expect(Math.abs(position - target)).toBeLessThan(0.00017);
        expect(Math.abs(speed)).toBeLessThan(0.00052);
      } else {
        expect(row[1]!).toBeGreaterThan(31);
        expect(position).toBeCloseTo(upper, 11);
        expect(speed).toBeCloseTo(0, 10);
      }
    }
  });
}

for (const dims of [2, 3] as const) {
  it(`keeps ${dims}D turns without motors and recovers a distant edited stop and lock`, () => {
    const { world, desc, axis } = rotor(dims);
    const h = addJoint(world, desc);
    const read = () => getJointAxisCoordinate(world, h, axis).position;
    const run = (n: number) => {
      for (let i = 0; i < n; i++) step(world, dt);
    };
    setJointAxisMotor(world, h, axis, { speed: 15, maxEffort: 500 });
    run(120);
    setJointAxisMotor(world, h, axis);
    expect(getJoint(world, h)!.axisControls).toBeUndefined();
    run(60);
    expect(read()).toBeCloseTo(22.5, 10);
    // Equal stops impose a bilateral position. A lone upper stop
    // would let the free rotor coast toward the lower one.
    setJointAxisLimits(world, h, axis, [8, 8]);
    run(1);
    expect(read()).toBeCloseTo(22.5 - Math.PI / 2, 10);
    run(63);
    expect(read()).toBeCloseTo(8, 9);
    setJointAxisLimits(world, h, axis, [-10, 8]);
    setJointAxisMotor(world, h, axis, { speed: -12, maxEffort: 500 });
    run(200);
    expect(read()).toBeCloseTo(-10, 9);
    setJointAxisLimits(world, h, axis);
    setJointAxisMotor(world, h, axis);
    setJointLockedAxes(world, h, dims === 2 ? 35 : 63);
    run(64);
    expect(read()).toBeCloseTo(0, 9);
  });

  it(`validates ${dims}D axis selection and live edits without waking a sleeper`, () => {
    const { world, desc, axis } = rotor(dims);
    const h = addJoint(world, desc);
    sleepBody(world, desc.bodyB);
    const before = checksum(world);
    for (const patch of [
      { continuousAxis: 'LinX' },
      { continuousAxis: null },
      { continuousAxis: true },
      { continuousAxis: 'z' },
      { axisControls: { [axis]: { limits: [5, -5] } } },
      { type: 'fixed', continuousAxis: axis },
      ...(dims === 2
        ? [{ continuousAxis: 'AngX' }]
        : [{ axisControls: { AngY: { limits: [-4, 4] } } }]),
    ])
      expect(() => addJoint(world, { ...desc, ...patch } as JointDescriptor)).toThrow();
    expect(() =>
      setJointAxisMotor(world, h, axis, { target: Infinity, stiffness: 2, maxEffort: 1 })
    ).toThrow();
    expect(() => setJointAxisLimits(world, h, axis, [-Infinity, 100])).toThrow();
    expect(checksum(world)).toBe(before);
    expect(isSleeping(world, desc.bodyB)).toBe(true);
  });
}

it('tracks a moving parent and separates transverse swing from continuous relative twist', () => {
  const world = createWorld({ dims: 3, gravity: origin });
  const bodyA = addBody(world, { type: 'kinematic-position' });
  const bodyB = addBody(world, { type: 'kinematic-position', rotation: turn(y, 0.3) });
  const j = addJoint(world, {
    type: 'generic',
    bodyA,
    bodyB,
    anchorA: origin,
    continuousAxis: 'AngZ',
  });
  for (let i = 1; i <= 32; i++) {
    const parent = turn(y, i * 0.21);
    const twist = turn(z, i * 0.8);
    const swing = turn([0.6, 0.8, 0], 0.9);
    const child = product(parent, product(swing, product(twist, turn(y, 0.3))));
    setKinematicTarget(world, bodyA, origin, parent);
    setKinematicTarget(
      world,
      bodyB,
      origin,
      child.map((a) => (i % 2 ? a : -a))
    );
    step(world, dt);
    const old = checksum(world);
    expect(getJointAxisCoordinate(world, j, 'AngX').position).toBeCloseTo(0.54, 10);
    expect(getJointAxisCoordinate(world, j, 'AngY').position).toBeCloseTo(0.72, 10);
    expect(getJointAxisCoordinate(world, j, 'AngZ').position).toBeCloseTo(i * 0.8, 10);
    expect(checksum(world)).toBe(old);
  }
});

it('matches derivatives in a twisting skew frame with both bodies moving', () => {
  const world = createWorld({ dims: 3, gravity: origin });
  const bodyA = addBody(world, { type: 'dynamic', angularVelocity: [0.42, 0.35, -1.1] });
  const bodyB = addBody(world, { type: 'dynamic', angularVelocity: [-0.74, 0.7, 0.21] });
  const j = addJoint(world, {
    type: 'generic',
    bodyA,
    bodyB,
    anchorA: origin,
    axis: [1, 2, -1],
    continuousAxis: 'AngY',
  });
  const sample = (time: number) => {
    for (const [body, q] of [
      [bodyA, turn(x, 0.6)],
      [bodyB, product(turn(y, 2.6), turn(z, -1.1))],
    ] as const) {
      const w = Array.from(getAngularVelocity(world, body));
      const mag = Math.hypot(...w);
      setRotation(
        world,
        body,
        product(
          turn(
            w.map((a) => a / mag),
            mag * time
          ),
          q
        )
      );
    }
    return (['AngX', 'AngY', 'AngZ'] as const).map((a) => getJointAxisCoordinate(world, j, a));
  };
  const h = 1e-6,
    lo = sample(-h),
    hi = sample(h);
  for (const [i, coordinate] of sample(0).entries())
    expect(coordinate.speed).toBeCloseTo((hi[i]!.position - lo[i]!.position) / (2 * h), 7);
});

it('holds twist at the opposing-axis singularity, then resumes the same turn and capped drive', () => {
  const { world, desc } = rotor(3);
  const { bodyA, bodyB, anchorA } = desc;
  const j = addJoint(world, { type: 'spherical', bodyA, bodyB, anchorA, continuousAxis: 'AngZ' });
  for (let i = 1; i <= 15; i++) {
    setRotation(world, bodyB, turn(z, 0.5 * i));
    step(world, dt);
  }
  const read = () => getJointAxisCoordinate(world, j, 'AngZ');
  setJointAxisMotor(world, j, 'AngZ', { speed: 40, maxEffort: 2 });
  setJointAxisLimits(world, j, 'AngZ', [-10, 7]);
  for (const sign of [-1, 1]) {
    setRotation(world, bodyB, [0, sign, 0, 0]);
    step(world, dt);
    expect(read().position).toBeCloseTo(7.5, 10);
    expect(read().speed).toBe(0);
    expect(getJointReaction(world, j).torque).toEqual(origin);
  }
  setJointAxisLimits(world, j, 'AngZ');
  setRotation(world, bodyB, product(turn(x, Math.PI / 2), turn(z, 7.7)));
  expect(read().position).toBeCloseTo(7.7, 10);
  step(world, dt);
  const torque = getJointReaction(world, j, 'motor').torque;
  expect(torque[1]!).toBeCloseTo(-Math.SQRT2, 9);
  expect(torque[2]!).toBeCloseTo(Math.SQRT2, 9);
  expect(Math.hypot(...torque)).toBeCloseTo(2, 10);
});

it('suspends winding while disabled and restores a named multi-turn servo on both steppers', () => {
  const scene = loadScenario(
    JSON.stringify({
      version: 1,
      world: { dims: 2, gravity: [0, 0], solver: { sleeping: false } },
      assets: [
        { id: 'a', body: { type: 'static' } },
        { id: 'b', body: { type: 'dynamic', mass: 1, inertia: [1] } },
      ],
      instances: [
        { id: 'a', asset: 'a' },
        { id: 'b', asset: 'b' },
      ],
      joints: [
        {
          id: 'shaft',
          type: 'generic',
          bodyA: 'a',
          bodyB: 'b',
          anchorA: [0, 0],
          lockedAxes: 3,
          continuousAxis: 'AngZ',
          axisControls: { AngZ: { motor: { speed: 10, maxEffort: 2000 } } },
        },
      ],
    })
  );
  const a = loadScenario(serializeScenario(scene.scenario, 'yaml'), 'yaml');
  const j = a.joints.get('shaft')!;
  const b = getJoint(a.world, j)!.bodyB;
  for (let i = 0; i < 120; i++) step(a.world, dt);
  setBodyEnabled(a.world, b, false);
  setRotation(a.world, b, [11]);
  step(a.world, dt);
  expect(getJoint(a.world, j)!.unwrappedAngle).toBeCloseTo(10, 10);
  setBodyEnabled(a.world, b, true);
  setJointAxisMotor(a.world, j, 'AngZ', {
    target: -8,
    stiffness: 144,
    damping: 24,
    maxEffort: 400,
  });
  const copy = restoreScenario(snapshotScenario(a));
  const wasm = createWasmStepper({ simd: 'required' });
  for (let i = 0; i < 300; i++) {
    step(a.world, dt);
    wasm(copy.world, dt);
  }
  expect(checksum(copy.world)).toBe(checksum(a.world));
  expect(getJointAxisCoordinate(a.world, j, 'AngZ').position).toBeCloseTo(-8, 6);
});
