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
import reference from './fixtures/chrono-cable-pulleys.json';
import loads from './fixtures/chrono-pulley-load.json';

const zero = [0, 0, 0],
  h = 0.1,
  r = 0.25;
const link = { id: 'hub', mass: 1, inertia: [1, 1, 1] };
const rope = {
  id: 'cable',
  linkA: 'hub',
  linkB: 'hub',
  type: 'rope',
  maxLength: 2 + Math.PI * r,
} as const;
const ball = {
  shape: { type: 'sphere', radius: 0.1 },
  friction: 0,
  restitution: 0,
  density: 1,
} as const;
function body(w: World, l: MultibodyLink, sphere = false) {
  return createMultibodyScene(
    w,
    createMultibody({ gravity: zero, links: [l] }),
    sphere ? new Map([[l.id, [ball]]]) : new Map()
  );
}
function fixed(w: World, origin: number[]) {
  return body(w, { ...link, type: 'fixed', origin });
}
function close(value: readonly number[], expected: readonly number[], digits = 10) {
  expect(value.length).toBe(expected.length);
  value.forEach((x, i) => expect(x).toBeCloseTo(expected[i]!, digits));
}
function hoist(dims: 2 | 3) {
  const input = JSON.parse(
    readFileSync(new URL('../../examples/articulation-pulley-guide.json', import.meta.url), 'utf8')
  );
  const w = createWorld({ ...input.world, dims, gravity: zero.slice(0, dims) });
  const a = createMultibodyScene(w, createMultibody(input.support), new Map());
  const b = createMultibodyScene(w, createMultibody(input.carriage), new Map());
  const g = createMultibodyScene(w, createMultibody(input.load), new Map());
  const j = createMultibodySceneJoint(a, b, {
    ...input.joint,
    guides: [{ ...input.guide, scene: g }],
  });
  return { w, a, b, g, j };
}

it('matches both common tangent pairs from Chrono and the analytical open belt lengths', () => {
  for (const { ra, rb, top, bottom } of reference) {
    const w = createWorld({ dims: 3, gravity: zero });
    const sin = (rb - ra) / 3,
      cos = Math.sqrt(1 - sin ** 2);
    // Split the upper run at x=1.5 m to make both cable ends coincide.
    const join = fixed(w, [1.5, (ra + rb) / (2 * cos), 0]);
    const length = 6 * cos + Math.PI * (ra + rb) + 2 * (rb - ra) * Math.asin(sin);
    const j = createMultibodySceneJoint(join, join, {
      ...rope,
      maxLength: length - 0.1,
      stiffness: 100,
      guides: [
        { point: [0, 0, 0], radius: ra },
        { point: [3, 0, 0], radius: rb },
      ],
    });
    stepMultibodyScenes([join], h, { joints: [j] });
    const state = multibodySceneJointState(j);
    expect(state.coordinate).toBeCloseTo(length, 11);
    expect(state.cable!.tension).toBeCloseTo(10, 10);
    const p = state.cable!.points;
    const left = p[1]!.pulley!,
      right = p[2]!.pulley!;
    close(left.entry, top[0]!, 12);
    close(left.exit, bottom[0]!, 12);
    close(right.entry, bottom[1]!, 12);
    close(right.exit, top[1]!, 12);
    expect(left.angle).toBeCloseTo(Math.PI - 2 * Math.asin(sin), 11);
    expect(right.angle).toBeCloseTo(Math.PI + 2 * Math.asin(sin), 11);
    close(p[1]!.force, [20 * cos, 0, 0]);
    close(p[2]!.force, [-20 * cos, 0, 0]);
    close(left.entryForce, [10 * cos, 10 * sin, 0]);
    close(left.exitForce, [10 * cos, -10 * sin, 0]);
  }
});

it('computes internal tangents with opposite winding or reversed axes', () => {
  const w = createWorld({ dims: 3, gravity: zero });
  const a = fixed(w, [-0.5, 1, 0]),
    b = fixed(w, [2.5, -1, 0]);
  for (const orientation of [{ winding: 'cw' as const }, { axis: [0, 0, -2] }]) {
    const j = createMultibodySceneJoint(a, b, {
      ...rope,
      maxLength: 8,
      guides: [
        { point: [0, 0, 0], radius: 0.5 },
        { point: [2, 0, 0], radius: 0.5, ...orientation },
      ],
    });
    const state = multibodySceneJointState(j);
    expect(state.coordinate).toBeCloseTo(2 + Math.sqrt(3) + (2 * Math.PI) / 3, 11);
    const { points, lengths } = state.cable!;
    close(lengths, [1, Math.sqrt(3), 1]);
    close(points[1]!.pulley!.exit, [0.25, -Math.sqrt(3) / 4, 0]);
    close(points[2]!.pulley!.entry, [1.75, Math.sqrt(3) / 4, 0]);
    for (const i of [1, 2]) expect(points[i]!.pulley!.angle).toBeCloseTo((2 * Math.PI) / 3, 11);
  }
});

it('runs through a moving half wrap with equal tension and accumulates the resolved tangential forces', () => {
  for (const dims of [2, 3] as const)
    for (const substeps of [1, 4]) {
      const { a, b, g, j } = hoist(dims);
      stepMultibodyScenes([b, a, g], h, { joints: [j], continuous: { substeps } });
      const state = multibodySceneJointState(j);
      expect(state.coordinate).toBeCloseTo(2 + Math.PI * r, 11);
      expect(state.rate).toBeCloseTo(0, 11);
      expect(state.cable!.tensionImpulse).toBeCloseTo(1, 11);
      close(state.cable!.lengths, [0.9, 1.1]);
      const centre = state.cable!.points[1]!,
        wheel = centre.pulley!;
      close(wheel.entry, [-r, -0.9, 0]);
      close(wheel.exit, [r, -0.9, 0]);
      expect(wheel.angle).toBeCloseTo(Math.PI, 11);
      expect(wheel.arcLength).toBeCloseTo(Math.PI * r, 11);
      close(wheel.entryForce, [0, 10, 0]);
      close(wheel.exitForce, [0, 10, 0]);
      close(wheel.entryImpulse, [0, 1, 0]);
      close(wheel.exitImpulse, [0, 1, 0]);
      close(centre.force, [0, 20, 0]);
      close(centre.torque, zero);
      close(state.force, [0, -10, 0]);
      expect(b.multibody.velocity[0]).toBeCloseTo(2, 11);
      expect(g.multibody.velocity[0]).toBeCloseTo(1, 11);
    }
});

it('transmits the COM offset moment while preserving free spin about a centred frictionless axle', () => {
  for (const x of [0, 0.25]) {
    const w = createWorld({ dims: 3, gravity: zero });
    const a = fixed(w, [-r, 0, 0]);
    const b = body(w, { ...link, type: 'prismatic', axis: [0, 1, 0], origin: [r, 0, 0], speed: 3 });
    const g = body(w, {
      ...link,
      type: 'revolute',
      origin: [-x, -1, 0],
      inertia: [0.25, 0.25, 0.25],
      speed: x ? 0 : 5,
    });
    const j = createMultibodySceneJoint(a, b, {
      ...rope,
      guides: [{ scene: g, link: 'hub', anchor: [x, 0, 0], radius: r }],
    });
    stepMultibodyScenes([a, g, b], 0.01, { joints: [j] });
    const cable = multibodySceneJointState(j).cable!;
    const impulse = 3 / (1 + (4 * x * x) / 0.25);
    expect(cable.tensionImpulse).toBeCloseTo(impulse, 11);
    close(cable.points[1]!.angularImpulse, [0, 0, 2 * x * impulse]);
    close(cable.points[1]!.torque, [0, 0, (2 * x * impulse) / 0.01]);
    expect(g.multibody.velocity[0]).toBeCloseTo(x ? 3 : 5, 11);
  }
});

it('matches a numerical length derivative for a moving offset hub with changing wrap', () => {
  const w = createWorld({ dims: 3, gravity: zero });
  const a = fixed(w, [-0.7, 1, 0]),
    b = fixed(w, [0.6, 2, 0]);
  const g = body(w, { ...link, type: 'revolute', origin: [-0.2, 0.1, 0], speed: 1 });
  const j = createMultibodySceneJoint(a, b, {
    ...rope,
    guides: [{ scene: g, link: 'hub', anchor: [0.4, -0.1, 0], radius: 0.3 }],
  });
  const value = (q: number) => {
    g.multibody.position[0] = q;
    return multibodySceneJointState(j);
  };
  const q = 0.4,
    d = 1e-5;
  const plus = value(q + d),
    minus = value(q - d);
  expect(
    Math.abs(plus.cable!.points[1]!.pulley!.angle - minus.cable!.points[1]!.pulley!.angle)
  ).toBeGreaterThan(1e-6);
  expect(value(q).rate).toBeCloseTo((plus.coordinate! - minus.coordinate!) / (2 * d), 8);
});

it('routes through orthogonal 3D pulley planes using an intervening point guide', () => {
  const w = createWorld({ dims: 3, gravity: zero });
  const a = fixed(w, [-r, 1, 0]),
    b = fixed(w, [r, 1, 2 * r]);
  const j = createMultibodySceneJoint(a, b, {
    ...rope,
    maxLength: 8,
    guides: [
      { point: zero, radius: r },
      { point: [r, 1, 0] },
      { point: [r, 2, r], radius: r, axis: [1, 0, 0] },
    ],
  });
  const state = multibodySceneJointState(j);
  expect(state.coordinate).toBeCloseTo(4 + 2 * Math.PI * r, 11);
  const arc = state.cable!.points[3]!.pulley!;
  close(arc.entry, [r, 2, 0]);
  close(arc.exit, [r, 2, 2 * r]);
});

it('converges to the measured Chrono guide response with symmetric tangent loads', () => {
  let previous = [Infinity, Infinity, Infinity];
  for (const sample of loads) {
    const w = createWorld({ dims: 3, gravity: zero });
    const a = fixed(w, [-r, 0, 0]),
      b = fixed(w, [r, 0, 0]);
    const g = createMultibodyScene(
      w,
      createMultibody({
        gravity: zero,
        links: [],
        floatingBase: { ...link, mass: 2, position: [0, -1, 0] },
      }),
      new Map()
    );
    const j = createMultibodySceneJoint(a, b, {
      ...rope,
      maxLength: 1.6 + Math.PI * r,
      stiffness: 25,
      damping: 0.75,
      guides: [{ scene: g, link: 'hub', radius: r }],
    });
    for (let i = 0; i < sample.hz / 10; i++)
      stepMultibodyScenes([a, b, g], 1 / sample.hz, { joints: [j] });
    const f = forwardKinematics(g.multibody)[0]!,
      tension = multibodySceneJointState(j).cable!.tension;
    const errors = [
      f.position[1]! - sample.y,
      f.linearVelocity[1]! - sample.vy,
      tension - sample.tension,
    ].map(Math.abs);

    errors.forEach((v, i) => expect(v).toBeLessThan(previous[i]!));
    expect(f.angularVelocity[2]).toBeCloseTo(sample.spin, 12);
    previous = errors;
  }
  const bounds = [0.000145, 0.0033, 0.0122];
  previous.forEach((x, i) => expect(x).toBeLessThan(bounds[i]!));
});

it('rejects invalid radii, axes, clearance and topology at binding', () => {
  const w = createWorld({ dims: 3, gravity: zero });
  const a = fixed(w, [-r, 1, 0]),
    b = fixed(w, [r, 1, 0]);
  const check = (guides: MultibodyCableGuide[]) => () =>
    createMultibodySceneJoint(a, b, { ...rope, guides });
  for (const options of [
    { radius: -1 },
    { radius: 0 },
    { radius: Infinity },
    { radius: 0.1, axis: zero },
    { axis: [0, 0, 1] },
    { winding: 'ccw' as const },
    { radius: r, winding: 'bad' as 'cw' },
  ])
    expect(check([{ point: zero, ...options }])).toThrow();
  expect(check([{ point: [0, 1, 0], radius: r }])).toThrow('clearance');
  expect(check([{ point: [0, 0, 0.1], radius: r }])).toThrow('plane');
  expect(
    check([
      { point: zero, radius: r },
      { point: [0.4, 0, 0], radius: r },
    ])
  ).toThrow('clearance');
  expect(
    check([
      { point: zero, radius: r },
      { point: [1, 0, 0], radius: r, axis: [0, 1, 0] },
    ])
  ).toThrow('parallel axes');
  expect(check([{ point: zero, radius: r }, { point: [0, -1, 0] }, { point: [0, 1, 0] }])).toThrow(
    'crosses another pulley'
  );
  const left = fixed(w, [-1, -r, 0]),
    right = fixed(w, [1, -r, 0]);
  expect(() =>
    createMultibodySceneJoint(left, right, { ...rope, guides: [{ point: zero, radius: r }] })
  ).toThrow('zero or full');
});

it('restores all poses and stored tangent loads after clearance fails on a later continuous slice', () => {
  const { w, a, b, g, j } = hoist(3);
  stepMultibodyScenes([a, g, b], h, { joints: [j] });
  g.multibody.velocity[0] = 10;
  const initial = multibodySceneJointState(j);
  const saved = checksum(w);
  expect(initial.cable!.tension).toBeCloseTo(10, 10);
  expect(() =>
    stepMultibodyScenes([a, b, g], h, { joints: [j], continuous: { substeps: 2 } })
  ).toThrow('clearance');
  expect(checksum(w)).toBe(saved);
  expect(multibodySceneJointState(j)).toEqual(initial);
  expect(g.multibody.time).toBe(h);
});

it('rejects off-plane drift and discontinuous wrap changes even on a slack route', () => {
  for (const outOfPlane of [false, true]) {
    const w = createWorld({ dims: 3, gravity: zero });
    const a = fixed(w, [-1, -r, 0]);
    const b = body(w, {
      ...link,
      type: 'prismatic',
      origin: [1, -r + 0.1, 0],
      axis: outOfPlane ? [0, 0, 1] : [0, 1, 0],
      speed: -2,
    });
    const j = createMultibodySceneJoint(a, b, {
      ...rope,
      maxLength: 20,
      guides: [{ point: zero, radius: r }],
    });
    const initial = multibodySceneJointState(j);
    expect(() => stepMultibodyScenes([a, b], h, { joints: [j] })).toThrow(
      outOfPlane ? 'plane' : 'branch changed'
    );
    expect(multibodySceneJointState(j)).toEqual(initial);
    expect(w.steps).toBe(0);
  }
});

it('lets CCD truncate an invalid trial before checking the accepted pulley positions', () => {
  const w = createWorld({ dims: 3, gravity: zero });
  const a = fixed(w, [-r, 1, 0]);
  const b = body(
    w,
    { ...link, type: 'prismatic', origin: [r, 1, 0], axis: [0, 1, 0], speed: -12 },
    true
  );
  addCollider(w, addBody(w, { type: 'static', position: [r, 0.2, 0] }), ball);
  const j = createMultibodySceneJoint(a, b, {
    ...rope,
    maxLength: 20,
    guides: [{ point: zero, radius: r }],
  });
  expect(() => stepMultibodyScenes([a, b], h, { joints: [j] })).toThrow('clearance');
  const reports = stepMultibodyScenes([a, b], h, { joints: [j], continuous: true });
  expect(reports[0]!.substep!.offset).toBeCloseTo(0.05, 9);
  expect(multibodySceneJointState(j).pointB[1]).toBeCloseTo(0.4, 8);
  expect(b.multibody.velocity[0]).toBeCloseTo(0, 9);
});

it('conserves linear and angular momentum across three floating supports with an eccentric pulley', () => {
  const w = createWorld({ dims: 3, gravity: zero });
  const free = (position: number[], vy: number) =>
    createMultibodyScene(
      w,
      createMultibody({
        gravity: zero,
        links: [],
        floatingBase: { ...link, position, linearVelocity: [0, vy, 0] },
      }),
      new Map()
    );
  const a = free([-r, 1, 0], 1),
    b = free([r, 1, 0], 3),
    g = free([-0.5, 0, 0], 0);
  const j = createMultibodySceneJoint(a, b, {
    ...rope,
    guides: [{ scene: g, link: 'hub', anchor: [0.5, 0, 0], radius: r }],
  });
  stepMultibodyScenes([a, b, g], 0.01, { joints: [j] });
  // J M^-1 J^T = 1 + 1 + 4 + (2*0.5)^2 = 7.
  const cable = multibodySceneJointState(j).cable!;
  expect(cable.tensionImpulse).toBeCloseTo(4 / 7, 11);
  expect(cable.points[1]!.angularImpulse[2]).toBeCloseTo(4 / 7, 11);
  let px = 0,
    py = 0,
    angular = 0;
  for (const s of [a, b, g]) {
    const f = forwardKinematics(s.multibody)[0]!;
    const [x, y] = f.position,
      [vx, vy] = f.linearVelocity;
    px += vx!;
    py += vy!;
    angular += f.angularVelocity[2]! + x! * vy! - y! * vx!;
  }
  close([px, py, angular], [0, 4, 2 * r]);
});

it('checks local axle alignment after rotation into the world plane', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const a = fixed(w, [-1, 0, 0]),
    b = fixed(w, [1, 0, 0]);
  expect(() =>
    createMultibodySceneJoint(a, b, {
      ...rope,
      guides: [{ point: zero, radius: r, axis: [0, 1, 0] }],
    })
  ).toThrow('align with Z');
  const spatial = createWorld({ dims: 3, gravity: zero });
  const g = body(spatial, { ...link, type: 'fixed', rotation: [Math.SQRT1_2, Math.SQRT1_2, 0, 0] });
  const c = fixed(spatial, [-r, 1, 0]),
    d = fixed(spatial, [r, 1, 0]);
  const j = createMultibodySceneJoint(c, d, {
    ...rope,
    guides: [{ scene: g, link: 'hub', radius: r, axis: [0, 1, 0] }],
  });
  close(multibodySceneJointState(j).cable!.points[1]!.pulley!.axis, [0, 0, 1]);
});
