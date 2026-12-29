import { expect, it } from 'bun:test';
import input from '../../examples/articulation-stack.json' with { type: 'json' };
import measured from './fixtures/chrono-press.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  checksum,
  createWorld,
  createMultibody,
  createMultibodyScene,
  drainEvents,
  getPosition,
  isSleeping,
  sleepBody,
  removeBody,
  removeCollider,
  restore,
  setBodyEnabled,
  setColliderEnabled,
  setColliderShape,
  setSensor,
  setSolverGroups,
  setColliderMaterial,
  setPosition,
  snapshot,
  step,
  stepMultibodyScene,
  stepMultibodyScenes,
  worldCounters,
  type World,
  type MultibodyLink,
} from '../src/index';

const gravity = [0, -10, 0],
  zero = [0, 0, 0],
  dt = 1 / 120;
const ball = { ...input.ball, shape: { type: 'sphere', radius: 0.5 } } as const;
const disk = { ...ball, shape: { type: 'circle', radius: 0.5 } } as const;
const slide: MultibodyLink = {
  type: 'prismatic',
  id: 'press',
  axis: [0, 1, 0],
  mass: 1,
  inertia: [1, 1, 1],
  origin: [0, 0.5, 0],
};
function floor(w: World) {
  const ground = addBody(w, { type: 'static', position: [0, -1, 0] });
  return addCollider(w, ground, {
    ...input.ground,
    shape: { type: 'box', halfExtents: [2, 1, 2] },
  });
}
function slider(w: World, patch: Partial<MultibodyLink> = {}) {
  const m = createMultibody({ gravity, links: [{ ...slide, ...patch }] });
  return createMultibodyScene(w, m, new Map([['press', [ball]]]));
}

it('carries loads across reordered mechanisms and rescales cached impulses with dt', () => {
  const w = createWorld({ dims: 3, gravity });
  floor(w);
  const scenes = [1, 2, 3].map((mass) => slider(w, { mass, origin: [0, mass - 0.5, 0] }));
  const first = stepMultibodyScenes(scenes, dt, { iterations: 160 });
  expect(first.map((p) => p.persisted)).toEqual([false, false, false]);
  const next = stepMultibodyScenes(scenes.reverse(), 2 * dt, { iterations: 1 });
  expect(next.map((p) => p.persisted)).toEqual([true, true, true]);
  for (const [i, p] of next.entries()) expect(p.normalForce).toBeCloseTo([60, 50, 30][i]!, 6);
  for (const scene of scenes) expect(scene.multibody.velocity[0]).toBeCloseTo(0, 8);
});

it('drops self-contact seeds after filtering and measures incoming speeds before seeding', () => {
  const w = createWorld({ dims: 3, gravity: zero, solver: { frictionModel: 'compression' } });
  const links = [0, 1, 2].map((i) => ({
    ...slide,
    id: String(i),
    axis: [1, 0, 0],
    origin: [i, 0, 0],
    speed: i ? 0 : 2,
  }));
  const scene = createMultibodyScene(
    w,
    createMultibody({ gravity: zero, links }),
    new Map(links.map((l) => [l.id, [{ ...ball, hitSpeedThreshold: 1 }]]))
  );
  addCollider(w, addBody(w, { type: 'static', position: [3, 0, 0] }), ball);
  const first = stepMultibodyScene(scene, dt, { iterations: 160 });
  for (const p of first) expect(p.normalImpulse).toBeCloseTo(2, 8);
  drainEvents(w);
  for (const h of w.colliders.byHandle.keys()) setColliderMaterial(w, h, { restitution: 1 });
  const second = stepMultibodyScene(scene, dt, { iterations: 160 });
  expect(second.map((p) => p.persisted)).toEqual([true, true, true]);
  for (const p of second) expect(p.normalImpulse).toBeCloseTo(0, 8);
  expect(drainEvents(w).filter((e) => e.type === 'hit')).toHaveLength(0);
  stepMultibodyScene(scene, dt, { selfCollision: 'none' });
  expect(worldCounters(w).cachedPoints).toBe(1);
  const active = stepMultibodyScene(scene, dt);
  expect(active.filter((p) => p.linkA && p.linkB).map((p) => p.persisted)).toEqual([false, false]);
});

it('transports static friction through a tangent-frame switch and enforces the new friction cap', () => {
  const w = createWorld({ dims: 3, gravity: zero });
  const support = addBody(w, { type: 'static' });
  const surface = addCollider(w, support, { ...ball, friction: 1 });
  const m = createMultibody({
    gravity: zero,
    links: [],
    floatingBase: { id: 'press', mass: 1, inertia: [1, 1, 1] },
  });
  const scene = createMultibodyScene(w, m, new Map([['press', [{ ...ball, friction: 1 }]]]));
  function run(x: number, z: number, iterations: number) {
    const y = Math.sqrt(1 - x * x - z * z);
    setPosition(w, support, [-x, -y, -z]);
    // A 10 N load into the support and 2 N tangent load applied at the contact.
    const u = Math.hypot(x, y);
    const efforts = [
      -10 * x + (2 * y) / u,
      -10 * y - (2 * x) / u,
      -10 * z,
      (-z * x) / u,
      (-z * y) / u,
      u,
    ];
    return stepMultibodyScene(scene, 0.001, { iterations, efforts })[0]!;
  }
  const first = run(0, 1e-4, 60);
  expect(first.impulse[0]).toBeCloseTo(-0.002, 9);
  const changed = run(1e-4, 0, 1);
  expect(changed.persisted).toBe(true);
  expect(changed.impulse[0]).toBeCloseTo(-0.002 + 1e-6, 8);
  expect(changed.impulse[2]).toBeCloseTo(0, 8);
  setColliderMaterial(w, surface, { friction: 0 });
  const slip = run(1e-4, 0, 1);
  expect(Math.hypot(...slip.impulse)).toBeCloseTo(slip.normalImpulse, 12);
});

it('releases saved impulses when a travel stop can carry the old load', () => {
  const w = createWorld({ dims: 3, gravity });
  floor(w);
  const scene = slider(w, { limits: [-1, 0] });
  const load = (effort: number) =>
    stepMultibodyScene(scene, dt, { efforts: [effort], iterations: 1 })[0]!;
  expect(load(0).normalForce).toBeCloseTo(10, 7);
  const lighter = load(9);
  expect(lighter.persisted).toBe(true);
  expect(lighter.normalForce).toBeCloseTo(1, 7);
  expect(load(10).normalForce).toBeCloseTo(0, 7);
  expect(scene.multibody.limitImpulse[0]).toBeCloseTo(0, 8);
});

it('does not wake a sleeping support with the previous impact impulse', () => {
  const w = createWorld({ dims: 3, gravity: zero });
  const support = addBody(w, {
    type: 'dynamic',
    position: [0, -0.5, 0],
    mass: 1,
    inertia: [1, 1, 1],
  });
  addCollider(w, support, ball);
  const scene = slider(w, { speed: -2 });
  const first = stepMultibodyScene(scene, dt)[0]!;
  expect(first.normalImpulse).toBeGreaterThan(1);
  scene.multibody.velocity[0] = 0;
  sleepBody(w, support);
  const [rest] = stepMultibodyScene(scene, dt, { efforts: [10] });
  expect(rest!.persisted).toBe(false);
  expect(rest!.normalImpulse).toBe(0);
  expect(isSleeping(w, support)).toBe(true);
  expect(worldCounters(w).cachedPoints).toBe(0);
});

it('isolates ordinary proxy motion from the link cache in both directions', () => {
  const w = createWorld({ dims: 3, gravity: zero });
  const body = addBody(w, { type: 'dynamic', position: [0, -0.5, 0], mass: 1, inertia: [1, 1, 1] });
  addCollider(w, body, ball);
  const scene = slider(w);
  stepMultibodyScene(scene, dt);
  expect(stepMultibodyScene(scene, dt)[0]!.persisted).toBe(true);
  const ordinary: boolean[] = [];
  for (let i = 0; i < 2; i++)
    step(w, dt, {
      postSolve: (p) => {
        ordinary.push(p.persisted);
      },
    });
  expect(ordinary).toEqual([false, true]);
  expect(stepMultibodyScene(scene, dt)[0]!.persisted).toBe(false);
});

it('invalidates changed bindings and removes only the affected pair on lifecycle edits', () => {
  const w = createWorld({
    dims: 3,
    gravity,
    solver: { broadphase: 'tree', recycleContacts: true },
  });
  const ground = floor(w);
  const a = slider(w),
    b = slider(w, { origin: [1.5, 0.5, 0] });
  const body = a.bodies.get('press')!;
  const collider = [...w.colliders.byHandle].find(([, c]) => c.body === body)![0];
  const advance = () => stepMultibodyScenes([a, b], dt).map((p) => p.persisted);
  expect(advance()).toEqual([false, false]);
  expect(advance()).toEqual([true, true]);
  for (const edit of [
    () => {
      setBodyEnabled(w, body, false);
      setBodyEnabled(w, body, true);
    },
    () => {
      setSensor(w, collider, true);
      setSensor(w, collider, false);
    },
    () => {
      setColliderEnabled(w, collider, false);
      setColliderEnabled(w, collider, true);
    },
    () => {
      setSolverGroups(w, collider, { membership: 1, filter: 0 });
      setSolverGroups(w, collider, { membership: 1, filter: 1 });
    },
    () => setColliderShape(w, collider, ball.shape),
  ]) {
    edit();
    expect(worldCounters(w).cachedPoints).toBe(1);
    expect(advance()).toEqual([false, true]);
  }
  removeBody(w, body);
  expect(worldCounters(w).cachedPoints).toBe(1);
  removeCollider(w, ground);
  expect(worldCounters(w).cachedPoints).toBe(0);
});

it('replays the cached manifold one-to-one and rolls back late publication failure', () => {
  const w = createWorld({ dims: 2, gravity: [0, -10], solver: { recycleContacts: true } });
  const platform = addBody(w, {
    type: 'kinematic-velocity',
    position: [0, -1],
    linearVelocity: [20, 0],
  });
  addCollider(w, platform, { shape: { type: 'rectangle', halfExtents: [3, 1] }, density: 1 });
  const m = createMultibody({
    gravity,
    links: [],
    floatingBase: {
      id: 'box',
      mass: 1,
      inertia: [1, 1, 1],
      position: [0, 0.01, 0],
      linearVelocity: [20, 0, 0],
    },
  });
  const scene = createMultibodyScene(
    w,
    m,
    new Map([['box', [{ shape: { type: 'rectangle', halfExtents: [0.01, 0.01] }, density: 1 }]]])
  );
  const bad = createMultibodyScene(
    w,
    createMultibody({
      gravity: zero,
      links: [{ ...slide, origin: [4, 0, 0], axis: [0, 0, 1], speed: 1 }],
    }),
    new Map([['press', [disk]]])
  );
  const advance = () => stepMultibodyScene(scene, 0.01, { iterations: 2 });
  expect(advance().map((p) => p.persisted)).toEqual([false, false]);
  const saved = snapshot(w),
    position = m.position.slice(),
    velocity = m.velocity.slice(),
    time = m.time;
  const reload = () => {
    restore(w, saved);
    m.position.set(position);
    m.velocity.set(velocity);
    m.time = time;
  };
  const next = advance(),
    result = checksum(w);
  expect(next.map((p) => p.persisted)).toEqual([true, true]);
  reload();
  const before = checksum(w);
  expect(() => stepMultibodyScenes([scene, bad], 0.01, { coupleRigidBodies: true })).toThrow(/XY/);
  expect(checksum(w)).toBe(before);
  expect(advance()).toEqual(next);
  expect(checksum(w)).toBe(result);
  reload();
  const pair = [...w.solver.cache.values()][0]!;
  pair.pop();
  expect(advance().filter((p) => p.persisted)).toHaveLength(1);
  reload();
  m.position[0] = 0; // World position matches the previous points, platform anchor does not.
  expect(advance().filter((p) => p.persisted)).toHaveLength(0);
});

it('converges toward the static solution alongside the independent Chrono PSOR stack', () => {
  const drift = new Map<number, number>();
  const coldReference = new Map<number, number>();
  const first = new Map<number, number>();
  for (const r of measured.rows) {
    const { warmStart, iterations } = r;
    const w = createWorld({
      ...input.world,
      dims: 3,
      solver: { ...input.world.solver, warmStart, broadphase: 'tree' },
    });
    floor(w);
    const bodies = input.bodies.map((d) => {
      const b = addBody(w, { ...d, type: 'dynamic' });
      addCollider(w, b, ball);
      return b;
    });
    const scene = slider(w, { mass: 3, origin: [0, 2.5, 0], inertia: [0.3, 0.3, 0.3] });
    let peak = 0;
    const force: number[] = [];
    for (let i = 1; i <= 120; i++) {
      const [p] = stepMultibodyScene(scene, measured.dt, { coupleRigidBodies: true, iterations });
      if (measured.sampleSteps.includes(i)) {
        expect(p!.persisted).toBe(warmStart && i > 1);
        force.push(p!.normalForce);
      }
      peak = Math.max(
        peak,
        Math.abs(scene.multibody.position[0]!),
        ...bodies.map((b, j) => Math.abs(getPosition(w, b)[1]! - j - 0.5))
      );
      drainEvents(w);
    }
    expect(worldCounters(w).cachedPoints).toBe(warmStart ? 3 : 0);
    expect(Math.abs(force[2]! - r.sliderForces[2]!)).toBeLessThan(0.055);
    // The first solve has no previous impulses. Only later responses
    // depend on warm starting, with different transients across solvers.
    expect(Math.abs(force[0]! - r.sliderForces[0]!)).toBeLessThan(17);
    expect(Math.abs(force[1]! - r.sliderForces[1]!)).toBeLessThan(19);
    if (!warmStart) {
      first.set(iterations, force[0]!);
      drift.set(iterations, peak);
      coldReference.set(iterations, r.drift);
    } else {
      expect(force[0]!).toBe(first.get(iterations)!);
      expect(peak).toBeLessThan(drift.get(iterations)! / 10);
      expect(r.drift).toBeLessThan(coldReference.get(iterations)!);
      expect(peak).toBeLessThan(r.drift);
    }
  }
}, 30000);
