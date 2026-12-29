import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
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
  type MultibodyCableGuide,
  type MultibodyLink,
  type World,
} from '../src/index';
import samples from './fixtures/chrono-guided-cable.json';

const gravity = [0, 0, 0],
  inertia = [1, 1, 1];
const mount = { id: 'pin', mass: 1, inertia };
const rope = { id: 'cord', type: 'rope', linkA: 'pin', linkB: 'pin', maxLength: 2 } as const;
const sphere = {
  shape: { type: 'sphere', radius: 0.1 },
  density: 1,
  friction: 0,
  restitution: 0,
} as const;
function body(w: World, link: MultibodyLink, collision = false) {
  return createMultibodyScene(
    w,
    createMultibody({ gravity, links: [link] }),
    collision ? new Map([[link.id, [sphere]]]) : new Map()
  );
}
function fixed(w: World, x = 0) {
  return body(w, { ...mount, type: 'fixed', origin: [x, 0, 0] });
}
function hoist(
  options: { length?: number; elastic?: boolean; block?: 'limit' | 'wall' | 'impact' } = {}
) {
  const w = createWorld({ dims: 3, gravity });
  const a = fixed(w);
  const b = body(
    w,
    { ...mount, type: 'prismatic', axis: [1, 0, 0], origin: [1, 0, 0], speed: 3 },
    options.block === 'impact'
  );
  const g = body(
    w,
    {
      ...mount,
      type: 'prismatic',
      axis: [0, 1, 0],
      origin: [0, -1, 0],
      mass: 2,
      ...(options.block === 'limit' && { limits: [-1, 0] }),
    },
    options.block === 'wall'
  );
  if (options.block === 'wall' || options.block === 'impact') {
    addCollider(
      w,
      addBody(w, {
        type: 'static',
        position: options.block === 'wall' ? [0, -0.8, 0] : [1.5, 0, 0],
      }),
      sphere
    );
  }
  const j = createMultibodySceneJoint(a, b, {
    ...rope,
    maxLength: options.length ?? 3,
    guides: [{ scene: g, link: 'pin' }, { point: [0, 0, 0] }],
    ...(options.elastic && { stiffness: 100, damping: 3 }),
  });
  return { w, a, b, g, j };
}
function close(actual: readonly number[], expected: readonly number[], digits = 10) {
  expect(actual.length).toBe(expected.length);
  actual.forEach((x, i) => expect(x).toBeCloseTo(expected[i]!, digits));
}

it('uses one tension for the example hoist and returns endpoint, moving and fixed guide reactions', () => {
  const file = readFileSync(
    new URL('../../examples/articulation-cable.json', import.meta.url),
    'utf8'
  );
  const input = JSON.parse(file);
  const w = createWorld(input.world);
  const a = createMultibodyScene(w, createMultibody(input.fixed), new Map());
  const b = createMultibodyScene(w, createMultibody(input.carriage), new Map());
  const g = createMultibodyScene(w, createMultibody(input.load), new Map());
  const j = createMultibodySceneJoint(a, b, {
    ...input.rope,
    guides: [{ scene: g, link: 'hook' }, { point: [0, 0, 0] }],
  });
  expect(multibodySceneJointState(j).rate).toBe(3);
  stepMultibodyScenes([g, b, a], input.dt, { joints: [j] });
  // J = [1,-2] for carriage and load. J M^-1 J^T = 1+4/2 = 3 kg^-1.
  const state = multibodySceneJointState(j);
  expect(state.coordinate).toBeCloseTo(3, 12);
  expect(state.rate).toBeCloseTo(0, 12);
  expect(state.limitImpulse).toBeCloseTo(-1, 12);
  expect(state.cable!.tension).toBeCloseTo(10, 12);
  close(state.cable!.lengths, [0.9, 0.9, 1.2]);
  close(state.force, [-10, 0, 0]);
  const points = state.cable!.points;
  close(points[0]!.force, [0, -10, 0]);
  close(points[1]!.force, [0, 20, 0]);
  close(points[2]!.force, [10, -10, 0]);
  expect(points[3]!.force).toEqual(state.force);
  expect(g.multibody.velocity[0]).toBeCloseTo(1, 12);
  expect(b.multibody.velocity[0]).toBeCloseTo(2, 12);
});

it('takes up total slack once across all spans and releases a hard or elastic cable on shortening', () => {
  for (const elastic of [false, true]) {
    const { a, b, g, j } = hoist({ length: 3.2, elastic });
    expect(multibodySceneJointState(j).cable!.slack).toBeCloseTo(0.2, 12);
    stepMultibodyScenes([a, b, g], 0.1, { joints: [j] });
    const result = multibodySceneJointState(j);
    // 1 m/s beyond available slack. C = 1 / [dt (c + dt k)].
    const impulse = 1 / (3 + (elastic ? 1 / 1.3 : 0));
    expect(result.cable!.tensionImpulse).toBeCloseTo(impulse, 12);
    expect(result.cable!.slack).toBeCloseTo(0, 12);
    expect(result.coordinate).toBeCloseTo(3.3 - 0.3 * impulse, 12);
    expect(g.multibody.velocity[0]).toBeCloseTo(impulse, 12);
    b.multibody.velocity[0] = -1;
    stepMultibodyScenes([g, a, b], 0.1, { joints: [j] });
    const slack = multibodySceneJointState(j).cable!;
    expect(slack.tension).toBe(0);
    expect(slack.slack).toBeGreaterThan(0);
    for (const p of slack.points) close(p.force, gravity);
  }
});

for (const dims of [2, 3] as const) {
  it(
    'matches the symmetric Chrono two-spring trajectory in ' +
      dims +
      'D and converges with refinement',
    () => {
      let previous = [Infinity, Infinity, Infinity, Infinity];
      for (const sample of samples) {
        const w = createWorld({ dims, gravity: gravity.slice(0, dims) });
        const a = fixed(w, -1),
          b = fixed(w, 1);
        const g = body(w, {
          ...mount,
          type: 'prismatic',
          axis: [0, 1, 0],
          origin: [0, -1, 0],
          mass: 2,
        });
        const j = createMultibodySceneJoint(a, b, {
          ...rope,
          maxLength: 2.4,
          stiffness: 100,
          damping: 3,
          guides: [{ scene: g, link: 'pin' }],
        });
        let impulse = 0;
        for (let i = 0; i < sample.hz / 10; i++) {
          stepMultibodyScenes([a, g, b], 1 / sample.hz, { joints: [j] });
          impulse += multibodySceneJointState(j).cable!.tensionImpulse;
        }
        const { position, linearVelocity } = forwardKinematics(g.multibody)[0]!,
          y = position[1]!,
          vy = linearVelocity[1]!,
          tension = multibodySceneJointState(j).cable!.tension;
        const errors = [
          y - sample.y,
          vy - sample.vy,
          tension - sample.tension,
          impulse - sample.impulse,
        ].map(Math.abs);
        errors.forEach((error, i) => expect(error).toBeLessThan(previous[i]!));
        previous = errors;
      }
      const bounds = [0.00073, 0.0147, 0.136, 0.0056];
      previous.forEach((x, i) => expect(x).toBeLessThan(bounds[i]!));
    }
  );
}

it('feeds contact and unilateral stops through a moving guide in the same solve', () => {
  for (const block of ['limit', 'wall'] as const) {
    const { a, b, g, j } = hoist({ block });
    const contacts = stepMultibodyScenes([g, b, a], 0.1, { joints: [j], iterations: 1 });
    expect(b.multibody.velocity[0]).toBeCloseTo(0, 9);
    expect(g.multibody.velocity[0]).toBeCloseTo(0, 9);
    const result = multibodySceneJointState(j).cable!;
    expect(result.tensionImpulse).toBeCloseTo(3, 9);
    close(result.points[1]!.impulse, [0, 6, 0], 8);
    if (block === 'limit') expect(g.multibody.limitImpulse[0]).toBeCloseTo(-6, 8);
    else expect(contacts[0]!.normalImpulse).toBeCloseTo(6, 8);
  }
});

it('balances linear and angular momentum for a free three-tree route and an offset rotating guide', () => {
  const w = createWorld({ dims: 3, gravity });
  const free = (position: number[], linearVelocity = gravity) =>
    createMultibodyScene(
      w,
      createMultibody({ gravity, links: [], floatingBase: { ...mount, position, linearVelocity } }),
      new Map()
    );
  const a = free([0, 0, 0], [-3, 0, 0]),
    g = free([1, -0.5, 0]),
    b = free([1, 0, 1]);
  const j = createMultibodySceneJoint(a, b, {
    ...rope,
    guides: [{ scene: g, link: 'pin', anchor: [0, 0.5, 0] }],
  });
  const start = multibodySceneJointState(j);
  expect(start.rate).toBeCloseTo(3, 12);
  stepMultibodyScenes([g, b, a], 0.01, { joints: [j] });
  // Two unit segments on X then Z, unit masses and unit inertia.
  // Mobility = 1 + 2 + 1 for translation and 0.25 + 0.25 for rotation.
  const cable = multibodySceneJointState(j).cable!;
  const tension = 3 / 4.5;
  expect(cable.tensionImpulse).toBeCloseTo(tension, 12);
  close(cable.points[1]!.impulse, [-tension, 0, tension]);
  close(cable.points[1]!.angularImpulse, [tension / 2, 0, tension / 2]);
  close(cable.points[1]!.torque, [tension * 50, 0, tension * 50]);
  const linear = [0, 0, 0],
    angular = [0, 0, 0];
  for (const s of [a, b, g]) {
    const {
      position: p,
      linearVelocity: v,
      angularVelocity: spin,
    } = forwardKinematics(s.multibody)[0]!;
    for (let i = 0; i < 3; i++) {
      const k = (i + 1) % 3,
        l = (i + 2) % 3;
      linear[i]! += v[i]!;
      angular[i]! += spin[i]! + p[k]! * v[l]! - p[l]! * v[k]!;
    }
  }
  close(linear, [-3, 0, 0]);
  close(angular, [0, 0, 0]);
});

it('adds repeated link gradients, including both ends on a single moving link', () => {
  const w = createWorld({ dims: 3, gravity });
  const a = body(w, {
    ...mount,
    type: 'prismatic',
    axis: [0, 1, 0],
    origin: [0, -1, 0],
    speed: -2,
  });
  const j = createMultibodySceneJoint(a, a, { ...rope, guides: [{ point: [0, 0, 0] }] });
  stepMultibodyScenes([a], 0.1, { joints: [j] });
  expect(a.multibody.velocity[0]).toBeCloseTo(0, 12);
  const cable = multibodySceneJointState(j).cable!;
  expect(cable.tensionImpulse).toBeCloseTo(1, 12);
  close(cable.points[1]!.impulse, [0, -2, 0]);
  // An intermediate point on the same link may appear more than once.
  a.multibody.velocity[0] = -2;
  const base = fixed(w);
  const loop = createMultibodySceneJoint(base, base, {
    ...rope,
    maxLength: 4,
    guides: [{ scene: a, link: 'pin' }, { point: [0, 0, 0] }, { scene: a, link: 'pin' }],
  });
  stepMultibodyScenes([a, base], 0.1, { joints: [loop] });
  expect(a.multibody.velocity[0]).toBeCloseTo(0, 12);
  const repeated = multibodySceneJointState(loop).cable!;
  expect(repeated.tensionImpulse).toBeCloseTo(0.5, 12);
  for (const i of [1, 3]) close(repeated.points[i]!.impulse, [0, 1, 0]);
});

it('gives collinear pass-through guides zero load, including stationary coincident points', () => {
  const w = createWorld({ dims: 3, gravity });
  const a = fixed(w),
    b = body(w, { ...mount, type: 'prismatic', axis: [1, 0, 0], origin: [2, 0, 0], speed: 1 });
  const g = body(w, {
    ...mount,
    type: 'prismatic',
    axis: [1, 0, 0],
    origin: [1, 0, 0],
    speed: 0.5,
  });
  const j = createMultibodySceneJoint(a, b, {
    ...rope,
    guides: [{ point: [0, 0, 0] }, { scene: g, link: 'pin' }],
  });
  stepMultibodyScenes([a, b, g], 0.1, { joints: [j] });
  const cable = multibodySceneJointState(j).cable!;
  expect(cable.tension).toBeCloseTo(10, 12);
  expect(g.multibody.velocity[0]).toBeCloseTo(0.5, 12);
  close(cable.points[2]!.impulse, [0, 0, 0]);
  close(cable.lengths, [0, 1.05, 0.95]);
});

it('aggregates accepted cable impulses through CCD and restores the previous state on a late rejection', () => {
  const { w, a, b, g, j } = hoist({ block: 'impact' });
  // First step leaves an existing, nonzero reaction to restore.
  stepMultibodyScenes([a, b, g], 0.01, { joints: [j] });
  b.multibody.velocity[0] = 3;
  g.multibody.velocity[0] = 0;
  const before = multibodySceneJointState(j);
  const initial = checksum(w);
  expect(() =>
    stepMultibodyScenes([a, g, b], 0.2, {
      joints: [j],
      continuous: { substeps: 2, maxSubsteps: 2 },
    })
  ).toThrow('CCD substep budget');
  expect(checksum(w)).toBe(initial);
  expect(multibodySceneJointState(j)).toEqual(before);
  const reports = stepMultibodyScenes([b, g, a], 0.2, { joints: [j], continuous: true });
  expect(reports[0]!.substep!.offset).toBeCloseTo(0.14, 8);
  expect(b.multibody.velocity[0]).toBeCloseTo(0, 8);
  expect(g.multibody.velocity[0]).toBeCloseTo(1, 8);
  const result = multibodySceneJointState(j);
  expect(result.limitImpulse).toBeCloseTo(-1, 8);
  expect(result.cable!.slack).toBeGreaterThan(0.1);
  expect(result.cable!.tensionImpulse).toBeCloseTo(1, 8);
  expect(result.cable!.tension).toBeCloseTo(5, 8);
  close(result.cable!.points[1]!.force, [0, 10, 0], 8);
  close(result.cable!.points[1]!.impulse, [0, 2, 0], 8);
});

it('checks guide ownership, inputs and active participants before mutating state', () => {
  const { w, a, b, g, j } = hoist();
  const other = fixed(createWorld({ dims: 3, gravity }));
  const initial = checksum(w);
  for (const guides of [
    [],
    [{ scene: g, link: 'absent' }],
    [{ scene: other, link: 'pin' }],
    [{ point: [1, 2] }],
    [{ point: [1, Infinity, 2] }],
    [{ scene: g, link: 'pin', anchor: [1, NaN, 2] }],
    [{ scene: g, link: 'pin', point: [0, 0, 0] }],
    [{}],
  ]) {
    expect(() =>
      createMultibodySceneJoint(a, b, { ...rope, guides: guides as MultibodyCableGuide[] })
    ).toThrow();
  }
  expect(() =>
    createMultibodySceneJoint(a, b, {
      id: 'v',
      linkA: 'pin',
      linkB: 'pin',
      type: 'point',
      guides: [{ point: gravity }],
    })
  ).toThrow();
  expect(() => stepMultibodyScenes([b, a], 0.1, { joints: [j] })).toThrow('missing cable guide');
  expect(checksum(w)).toBe(initial);
  const centre = [0, 0, 0];
  const stable = createMultibodySceneJoint(a, b, { ...rope, guides: [{ point: centre }] });
  centre[1] = 5;
  expect(multibodySceneJointState(stable).coordinate).toBeCloseTo(1, 12);
  const copied = multibodySceneJointState(stable).cable!;
  copied.points[1]!.position[0] = 3;
  copied.points[1]!.force[1] = 8;
  const live = multibodySceneJointState(stable).cable!;
  expect(live.points[1]!.position[0]).toBe(0);
  expect(live.points[1]!.force[1]).toBe(0);
});

it('propagates an offset child guide through its rotating parent', () => {
  const w = createWorld({ dims: 3, gravity });
  const a = fixed(w),
    b = body(w, { ...mount, type: 'prismatic', axis: [1, 0, 0], origin: [1, 0, 0], speed: 3 });
  const g = createMultibodyScene(
    w,
    createMultibody({
      gravity,
      links: [
        { ...mount, type: 'revolute', origin: [-0.5, -1, 0], inertia: [0.25, 0.25, 0.25] },
        {
          ...mount,
          id: 'guide',
          type: 'fixed',
          parent: 'pin',
          origin: [0.25, 0, 0],
          inertia: [0.6875, 0.6875, 0.6875],
        },
      ],
    }),
    new Map()
  );
  const j = createMultibodySceneJoint(a, b, {
    ...rope,
    maxLength: 3,
    guides: [{ scene: g, link: 'guide', anchor: [0.25, 0, 0] }, { point: gravity }],
  });
  stepMultibodyScenes([a, b, g], 0.01, { joints: [j] });
  // The parent sees I = 0.25 + 0.6875 + 0.25² = 1 and a guide
  // moment arm of 0.5 m. The COM readback uses the child's 0.25 m arm.
  const cable = multibodySceneJointState(j).cable!;
  expect(cable.tensionImpulse).toBeCloseTo(1.5, 10);
  expect(g.multibody.velocity[0]).toBeCloseTo(1.5, 10);
  close(cable.points[1]!.angularImpulse, [0, 0, 0.75]);
  close(cable.points[1]!.impulse, [0, 3, 0]);
});

it('filters a return cable endpoint pair on one mechanism without disabling guide contacts', () => {
  for (const collideConnected of [false, true]) {
    const w = createWorld({ dims: 3, gravity });
    const model = createMultibody({
      gravity,
      links: [
        { ...mount, type: 'prismatic', axis: [1, 0, 0], speed: 1 },
        { ...mount, id: 'other', type: 'prismatic', axis: [1, 0, 0], origin: [0.2, 0, 0] },
      ],
    });
    const s = createMultibodyScene(
      w,
      model,
      new Map([
        ['pin', [sphere]],
        ['other', [sphere]],
      ])
    );
    const j = createMultibodySceneJoint(s, s, {
      ...rope,
      linkB: 'other',
      maxLength: 8,
      guides: [{ point: [0, 2, 0] }],
      collideConnected,
    });
    const reports = stepMultibodyScenes([{ ...s, selfCollision: 'all' }], 0.01, { joints: [j] });
    expect(reports.length).toBe(collideConnected ? 1 : 0);
    expect(model.velocity[0]).toBeCloseTo(collideConnected ? 0.5 : 1, 8);
  }
});
