import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  checksum,
  createMultibody,
  createMultibodyScene,
  createMultibodySceneJoint,
  createWorld,
  forwardKinematics,
  multibodySceneJointState,
  stepMultibodyScenes,
  type MultibodyLink,
  type World,
} from '../src/index';
import samples from './fixtures/chrono-transmission.json';

const gravity = [0, 0, 0],
  h = 1 / 240;
const link = { id: 'shaft', mass: 1, inertia: [1, 1, 1] };
const endpoints = { id: 'drive', linkA: 'shaft', linkB: 'shaft' };
const gear = { ...endpoints, type: 'gear', ratio: 2 } as const;
const pulley = { ...endpoints, type: 'pulley', radiusA: 0.5, radiusB: 1 } as const;
const rope = { ...endpoints, type: 'rope', maxLength: 1, stiffness: 100, damping: 3 } as const;
const disk = {
  shape: { type: 'sphere', radius: 0.1 },
  friction: 0,
  restitution: 1,
  density: 1,
} as const;
function scene(w: World, l: MultibodyLink, tip = false) {
  return createMultibodyScene(
    w,
    createMultibody({ gravity, links: [l] }),
    tip ? new Map([['shaft', [{ ...disk, offset: [0, 1, 0] }]]]) : new Map()
  );
}
function shaft(w: World, x: number, mass: number, I: number, speed: number, mounted: boolean) {
  const common = { ...link, mass, inertia: [I, I, I] };
  return mounted
    ? scene(w, { ...common, type: 'revolute', origin: [x, 0, 0], speed })
    : createMultibodyScene(
        w,
        createMultibody({
          gravity,
          links: [],
          floatingBase: { ...common, position: [x, 0, 0], angularVelocity: [0, 0, speed] },
        }),
        new Map()
      );
}
function cord(x: number, speed: number, maxLength = 1) {
  const w = createWorld({ dims: 3, gravity });
  const a = scene(w, { ...link, type: 'fixed' });
  const b = scene(w, {
    ...link,
    type: 'prismatic',
    axis: [1, 0, 0],
    origin: [x, 0, 0],
    mass: 2,
    speed,
  });
  const j = createMultibodySceneJoint(a, b, { ...rope, maxLength });
  return { w, a, b, j };
}

for (const dims of [2, 3] as const) {
  it(
    'matches the ' +
      dims +
      'D mounted and free Chrono transmission captures with independent trees',
    () => {
      for (const r of samples) {
        const mounted = r.mount === 'fixed';
        const w = createWorld({ dims, gravity: gravity.slice(0, dims) });
        const a = shaft(w, 0, 2, 3, 5, mounted),
          b = shaft(w, 3, 4, 1, 0, mounted);
        const j = createMultibodySceneJoint(
          a,
          b,
          r.type === 'gear' ? { ...gear, ratio: r.ratio } : { ...pulley, radiusA: r.ratio }
        );
        const initial = multibodySceneJointState(j).transmission!;
        expect(Math.abs(initial.slip)).toBeGreaterThan(0);
        if (r.type === 'gear') expect(initial.pointA).toEqual(initial.pointB);
        else expect(Math.hypot(...initial.pointA)).toBeCloseTo(r.ratio, 9);
        for (let k = 0; k < (mounted ? 60 : 1); k++) {
          stepMultibodyScenes([b, a], h, { joints: [j] });
          if (k === 0) {
            const state = multibodySceneJointState(j);
            const output = forwardKinematics(b.multibody)[0]!;
            expect(state.torque[2]).toBeCloseTo(output.angularVelocity[2]! / h, 7);
            expect(state.angularImpulse[2]).toBeCloseTo(output.angularVelocity[2]!, 8);
            if (!mounted)
              for (let i = 0; i < dims; i++)
                expect(state.force[i]).toBeCloseTo((4 * output.linearVelocity[i]!) / h, 7);
          }
        }
        const A = forwardKinematics(a.multibody)[0]!,
          B = forwardKinematics(b.multibody)[0]!;
        expect(A.angularVelocity[2]).toBeCloseTo(r.omegaA, 8);
        expect(B.angularVelocity[2]).toBeCloseTo(r.omegaB, 8);
        expect(A.linearVelocity[0]).toBeCloseTo(r.vx, 8);
        expect(A.linearVelocity[1]).toBeCloseTo(r.vy, 8);
        if (mounted) expect(multibodySceneJointState(j).transmission!.slip).toBeCloseTo(0, 10);
        else
          for (let k = 0; k < 3; k++)
            expect(2 * A.linearVelocity[k]! + 4 * B.linearVelocity[k]!).toBeCloseTo(0, 9);
      }
    }
  );
}

it('computes the contact effective inertia through both shafts on the first sweep', () => {
  const w = createWorld({ dims: 3, gravity });
  const a = scene(w, { ...link, type: 'revolute', speed: 5, inertia: [3, 3, 3] }, true);
  const b = shaft(w, 3, 4, 1, -10, true);
  const j = createMultibodySceneJoint(a, b, gear);
  addCollider(w, addBody(w, { type: 'static', position: [-0.2, 1, 0] }), disk);
  const [p] = stepMultibodyScenes([a, b], h, { joints: [j], iterations: 1 });
  // At one metre the contact sees I_a + ratio² I_b = 7 kg m².
  expect(p!.normalImpulse).toBeCloseTo(70, 7);
  expect(a.multibody.velocity[0]).toBeCloseTo(-5, 8);
  expect(b.multibody.velocity[0]).toBeCloseTo(10, 8);
  expect(multibodySceneJointState(j).angularImpulse[2]).toBeCloseTo(20, 7);
});

it('resolves a gear against a remote travel stop and shares the reaction across continuous slices', () => {
  const w = createWorld({ dims: 3, gravity });
  const a = shaft(w, 0, 2, 3, 5, true);
  const b = scene(w, { ...link, type: 'revolute', origin: [3, 0, 0], limits: [0, 1] });
  const j = createMultibodySceneJoint(a, b, gear);
  stepMultibodyScenes([a, b], h, { joints: [j], continuous: { substeps: 3 } });
  expect(a.multibody.velocity[0]).toBeCloseTo(0, 9);
  expect(b.multibody.velocity[0]).toBeCloseTo(0, 9);
  expect(b.multibody.limitImpulse[0]).toBeCloseTo(7.5, 8);
  const state = multibodySceneJointState(j);
  expect(state.angularImpulse[2]).toBeCloseTo(-7.5, 8);
  expect(state.torque[2]).toBeCloseTo(-7.5 / h, 7);
});

it('rejects invalid pitch geometry and releases a misaligned transmission until the shafts realign', () => {
  const w = createWorld({ dims: 3, gravity });
  const a = shaft(w, 0, 2, 3, 5, false),
    b = shaft(w, 3, 4, 1, 0, false);
  const initial = checksum(w);
  for (const params of [
    { ...gear, ratio: -1 },
    { ...gear, radiusA: 1 },
    { ...gear, axis: [1, 0, 0] },
    { ...gear, axis: [0, 0, 0] },
    { ...gear, stabilization: 0.1 },
    { ...pulley, radiusB: 0 },
    { ...pulley, radiusB: 4 },
    { ...pulley, ratio: 1 },
  ])
    expect(() => createMultibodySceneJoint(a, b, params)).toThrow();
  expect(checksum(w)).toBe(initial);
  const j = createMultibodySceneJoint(a, b, gear);
  b.multibody.position[2] = 0.01;
  expect(multibodySceneJointState(j).transmission).toBeUndefined();
  stepMultibodyScenes([a, b], h, { joints: [j] });
  expect(b.multibody.velocity[5]).toBe(0);
  expect(multibodySceneJointState(j).torque).toEqual([0, 0, 0]);
  b.multibody.position[2] = 0;
  stepMultibodyScenes([a, b], h, { joints: [j] });
  expect(b.multibody.velocity[5]).toBeCloseTo(-120 / 37, 9);
});

it('engages a rope only after slack take-up, never pushes and records tension independently of motors', () => {
  for (const [x, u, maxLength, trial] of [
    [0.8, 0.5, 1, 0],
    [0.8, 3, 1, 13],
    [1.2, -4, 1, 0],
    [1.2, 0, 1, 20],
    [0.2, 0, 0, 20],
  ] as const) {
    const { a, b, j } = cord(x, u, maxLength);
    stepMultibodyScenes([a, b], 0.1, { joints: [j] });
    const tension = trial / (1 + (13 * 0.1) / 2);
    const state = multibodySceneJointState(j);
    expect(b.multibody.velocity[0]).toBeCloseTo(u - (0.1 * tension) / 2, 9);
    expect(state.limitImpulse).toBeCloseTo(-0.1 * tension, 9);
    expect(state.force[0]).toBeCloseTo(-tension, 9);
    expect(state.driveEffort).toBe(0);
  }
});

it('converges to the independent Chrono 10 ChLinkTSDA sample along the taut interval', () => {
  let previous = Infinity;
  for (const [hz, x, v] of [
    [120, 1.150496852508976, -0.8581626079852087],
    [240, 1.1524255443515579, -0.8555371987755824],
    [480, 1.1533842973588146, -0.8543211487181487],
    [960, 1.1538623672855088, -0.8537370292567742],
  ] as const) {
    const { a, b, j } = cord(1.2, 0);
    for (let i = 0; i < hz / 10; i++) stepMultibodyScenes([a, b], 1 / hz, { joints: [j] });
    const state = multibodySceneJointState(j);
    const dx = Math.abs(state.coordinate! - x),
      dv = Math.abs(state.rate! - v);
    expect(dx + dv).toBeLessThan(previous * 0.55);
    previous = dx + dv;
    if (hz === 960) {
      expect(dx).toBeLessThan(0.00025);
      expect(dv).toBeLessThan(0.004);
    }
  }
});

it('accepts the original rope length spelling and rejects invalid or conflicting spring settings', () => {
  const { a, b } = cord(1.2, 0);
  for (const d of [
    { ...rope, length: 1 },
    { ...rope, stiffness: 0 },
    { ...rope, damping: -1 },
    { ...gear, stiffness: 1 },
    { ...endpoints, type: 'rope' as const, length: 1, damping: 2 },
  ])
    expect(() => createMultibodySceneJoint(a, b, d)).toThrow();
  const j = createMultibodySceneJoint(a, b, {
    ...endpoints,
    type: 'rope',
    length: 1,
    stiffness: 100,
  });
  stepMultibodyScenes([a, b], 0.1, { joints: [j] });
  expect(multibodySceneJointState(j).force[0]).toBeCloseTo(-20 / 1.5, 9);
});

it('responds to a contact through the rope compliance during the first solve', () => {
  const w = createWorld({ dims: 3, gravity });
  const a = scene(w, { ...link, type: 'fixed' });
  const b = scene(
    w,
    { ...link, type: 'prismatic', axis: [1, 0, 0], origin: [1, 0, 0], mass: 2 },
    true
  );
  const striker = scene(
    w,
    { ...link, type: 'prismatic', axis: [1, 0, 0], origin: [0.8, 0, 0], speed: 2 },
    true
  );
  const j = createMultibodySceneJoint(a, b, rope);
  const [p] = stepMultibodyScenes([a, b, striker], 0.1, { joints: [j], iterations: 1 });
  const reflected = 2 + 0.1 * (3 + 0.1 * 100);
  const impulse = 4 / (1 + 1 / reflected);
  expect(p!.normalImpulse).toBeCloseTo(impulse, 7);
  expect(striker.multibody.velocity[0]).toBeCloseTo(2 - impulse, 7);
  expect(b.multibody.velocity[0]).toBeCloseTo(impulse / reflected, 7);
  expect(multibodySceneJointState(j).limitImpulse).toBeCloseTo((-1.3 * impulse) / reflected, 7);
});

it('captures a common world shaft along Y in different initial link frames', () => {
  const w = createWorld({ dims: 3, gravity });
  const hinge: MultibodyLink = { ...link, type: 'hinge', axis: [0, 1, 0] };
  const a = scene(w, {
    ...hinge,
    inertia: [3, 3, 3],
    rotation: [Math.SQRT1_2, Math.SQRT1_2, 0, 0],
    speed: 5,
  });
  const b = scene(w, { ...hinge, origin: [3, 0, 0], rotation: [0, 0, 0, 1] });
  const j = createMultibodySceneJoint(a, b, { ...pulley, axis: [0, 1, 0] });
  stepMultibodyScenes([a, b], h, { joints: [j] });
  const s = multibodySceneJointState(j);
  expect(s.transmission!.slip).toBeCloseTo(0, 9);
  expect(s.angularImpulse[1]).toBeCloseTo(30 / 13, 9);
  expect(b.multibody.velocity[0]).toBeCloseTo(30 / 13, 9);
  const planar = createWorld({ dims: 2, gravity: [0, 0] });
  const x = shaft(planar, 0, 2, 3, 5, true),
    y = shaft(planar, 3, 4, 1, 0, true);
  expect(() => createMultibodySceneJoint(x, y, { ...gear, axis: [0, 0, 1] })).toThrow(/planar/);
});

it('reflects both downstream inertias through the three-shaft example', () => {
  const input = JSON.parse(
    readFileSync(new URL('../../examples/articulation-transmission.json', import.meta.url), 'utf8')
  );
  const w = createWorld(input.world);
  const a = createMultibodyScene(w, createMultibody(input.a), new Map());
  const b = createMultibodyScene(w, createMultibody(input.b), new Map());
  const c = createMultibodyScene(w, createMultibody(input.c), new Map());
  const belt = createMultibodySceneJoint(a, b, input.belt);
  const teeth = createMultibodySceneJoint(b, c, input.gear);
  stepMultibodyScenes([a, b, c], input.dt, { joints: [belt, teeth] });
  expect(a.multibody.velocity[0]).toBeCloseTo(20 / 7, 9);
  expect(b.multibody.velocity[0]).toBeCloseTo(10 / 7, 9);
  expect(c.multibody.velocity[0]).toBeCloseTo(-20 / 7, 9);
  expect(multibodySceneJointState(belt).angularImpulse[2]).toBeCloseTo(90 / 7, 9);
  expect(multibodySceneJointState(teeth).angularImpulse[2]).toBeCloseTo(-40 / 7, 9);
  for (const joint of [belt, teeth])
    expect(multibodySceneJointState(joint).transmission!.slip).toBeCloseTo(0, 10);
});
