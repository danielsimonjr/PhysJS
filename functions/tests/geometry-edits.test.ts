import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  addTriangleMesh,
  applyAngularImpulse,
  chain2d,
  checksum,
  createQueryIndex,
  createWasmStepper,
  createWorld,
  drainEvents,
  findContacts,
  getAngularVelocity,
  getCollider,
  getMass,
  getPosition,
  heightfield,
  isSleeping,
  pointQuery,
  raycast,
  removeCollider,
  restore,
  setColliderEnabled,
  setColliderMaterial,
  setColliderShape,
  setColliderShapes,
  setSensor,
  setTerrainGeometry,
  setTriangleMeshVertices,
  shapeCast,
  sleepBody,
  snapshot,
  step,
  stepContinuous,
  triangleMesh,
  type ColliderHandle,
  type ColliderShapeEdit,
  type World,
} from '../src/index';

const circle = (radius: number) => ({ type: 'circle', radius }) as const;
const ball = (radius: number) => ({ type: 'sphere', radius }) as const;
const floor = (radius: number) =>
  ({ type: 'roundedRectangle', halfExtents: [1, radius - 0.25], borderRadius: 0.25 }) as const;

function pair(w: World, x = 0) {
  const base = addBody(w, { type: 'static', position: [x, 0] });
  const h = addCollider(w, base, { shape: circle(1), density: 1 });
  const body = addBody(w, { type: 'dynamic', position: [x, 1.5] });
  const dynamic = addCollider(w, body, { shape: circle(0.5), density: 2 });
  return { h, body, dynamic, key: h + ':' + dynamic };
}

describe('atomic collider geometry', () => {
  it('retains ownership, material and normalized planar pose, and recomputes inertia', () => {
    const w = createWorld({ dims: 2 });
    const b = addBody(w, { type: 'dynamic' });
    const h = addCollider(w, b, {
      shape: circle(0.5),
      density: 3,
      friction: 0.2,
      restitution: 0.4,
      rollingFriction: 0.1,
      spinningFriction: 0.01,
      rotation: [Math.PI / 2],
      offset: [0, 0],
      surfaceVelocity: [3, -4],
      combine: { friction: 'max' },
      collisionGroups: { membership: 5, filter: 9 },
      solverGroups: { membership: 1, filter: 4 },
    });
    const old = getCollider(w, h)!;
    const he = new Float64Array([1, 2]);
    setColliderShape(w, h, { type: 'rectangle', halfExtents: he });
    he.fill(0);
    expect(w.colliders.next).toBe(2);
    const current = getCollider(w, h)!;
    expect(current).toEqual({
      ...old,
      shape: { type: 'rectangle', halfExtents: [1, 2] },
      mass: 24,
      inertia: [Infinity, Infinity, 40],
    });
    expect(old.shape).toEqual(circle(0.5));
    expect(getMass(w, b)).toBe(24);
    applyAngularImpulse(w, b, [40]);
    expect(getAngularVelocity(w, b)[0]).toBeCloseTo(1, 10);
    expect(raycast(w, [4, 0], [-1, 0])!.distance).toBeCloseTo(2, 10);
  });

  it('balances an entire compound and rolls back all bodies on an invalid edit', () => {
    const w = createWorld({ dims: 3 });
    const a = addBody(w, { type: 'dynamic' });
    const first = addCollider(w, a, { shape: ball(0.25), density: 1 });
    const b = addBody(w, { type: 'dynamic' });
    const halves = addColliders(
      w,
      b,
      [-1, 1].map((x) => ({ shape: ball(0.5), density: 2, offset: [x, 0, 0] }))
    );
    sleepBody(w, a);
    sleepBody(w, b);
    const before = snapshot(w);
    const edits = halves.map((handle, i) => ({
      handle,
      shape: ball(0.75),
      offset: [i === 0 ? -2 : 2, 0, 0],
    }));
    expect(() => setColliderShapes(w, [{ handle: first, shape: ball(1) }, edits[0]!])).toThrow(
      /centre/
    );
    expect(snapshot(w)).toEqual(before);
    setColliderShapes(w, [{ handle: first, shape: ball(1) }, ...edits]);
    expect(getMass(w, a)).toBeCloseTo((4 * Math.PI) / 3, 10);
    const total = (4 * 4 * Math.PI * 0.75 ** 3) / 3;
    expect(getMass(w, b)).toBeCloseTo(total, 10);
    applyAngularImpulse(w, b, [0, total * (4 + 0.4 * 0.75 ** 2), 0]);
    expect(getAngularVelocity(w, b)[1]).toBeCloseTo(1, 9);
    expect(isSleeping(w, a)).toBe(false);
    expect(isSleeping(w, b)).toBe(false);
    expect(halves.map((h) => getCollider(w, h)!.body)).toEqual([b, b]);
  });

  it('validates the new principal axes and drops obsolete products of inertia', () => {
    const w = createWorld({ dims: 3 });
    const b = addBody(w, { type: 'dynamic' });
    const h = addCollider(w, b, { shape: ball(1), density: 1 });
    const shape = { type: 'box', halfExtents: [1, 2, 3] } as const;
    const rotation = [Math.cos(0.3), 0, 0, Math.sin(0.3)];
    const before = checksum(w);
    expect(() => setColliderShapes(w, [{ handle: h, shape, rotation }])).toThrow(/principal/);
    expect(checksum(w)).toBe(before);
    setColliderShapes(w, [{ handle: h, shape, rotation, contributesMass: false }]);
    expect(getCollider(w, h)!.crossInertia).toBeDefined();
    expect(getMass(w, b)).toBe(Infinity);
    setColliderShapes(w, [{ handle: h, shape, rotation: [1, 0, 0, 0], contributesMass: true }]);
    expect(getCollider(w, h)!.crossInertia).toBeUndefined();
    expect(getMass(w, b)).toBe(48);
  });

  it('preserves explicit mass and disabled status through surface and solid replacements', () => {
    const w = createWorld({ dims: 2 });
    const b = addBody(w, { type: 'dynamic', mass: 7, inertia: [5] });
    const segment = {
      type: 'segment2d',
      vertices: [
        [-2, 0],
        [2, 0],
      ],
    } as const;
    const h = addCollider(w, b, { shape: segment, density: 1, enabled: false });
    setColliderShape(w, h, circle(2));
    expect(getMass(w, b)).toBe(7);
    expect(pointQuery(w, [0, 0])).toEqual([]);
    setColliderShapes(w, [{ handle: h, shape: circle(1), contributesMass: true }]);
    expect(getMass(w, b)).toBeCloseTo(Math.PI, 10);
    setColliderEnabled(w, h, true);
    expect(pointQuery(w, [0, 0])).toEqual([h]);
    setColliderShape(w, h, segment);
    expect(getMass(w, b)).toBe(Infinity);
    expect(getCollider(w, h)!.contributesMass).toBe(false);
  });

  it('rejects malformed, stale, repeated and incompatible entries without waking or clearing caches', () => {
    const w = createWorld({
      dims: 2,
      gravity: [0, 0],
      solver: { recycleContacts: true, broadphase: 'tree' },
    });
    const { h, body, dynamic } = pair(w);
    const dead = addCollider(w, body, { shape: circle(0.1), density: 1 });
    removeCollider(w, dead);
    step(w, 0.01);
    sleepBody(w, body);
    const before = snapshot(w);
    const old = getCollider(w, h);
    for (const bad of [
      { handle: h, shape: circle(2) },
      { handle: dead, shape: circle(1) },
      { handle: dynamic, shape: circle(-0.2) },
      { handle: dynamic, shape: circle(1e-240) },
      { handle: dynamic, shape: circle(1e100) },
      { handle: dynamic, shape: ball(1) },
      { handle: dynamic, shape: circle(1), body: 123 },
      { handle: dynamic, shape: circle(1), rotation: [1, 2, 3, 4] },
      { handle: dynamic, shape: circle(1), offset: [1, 0] },
      { handle: dynamic, shape: circle(1), ghostBefore: [0, 1] },
    ] as ColliderShapeEdit[]) {
      expect(() => setColliderShapes(w, [{ handle: h, shape: circle(2) }, bad])).toThrow();
      expect(snapshot(w)).toEqual(before);
      expect(getCollider(w, h)).toBe(old);
    }
  });
});

for (const broadphase of ['sweep', 'tree'] as const)
  for (const advance of [step, createWasmStepper()]) {
    it(
      'evicts only stale geometry and impulses, retaining event history for ' +
        broadphase +
        ' ' +
        advance.name,
      () => {
        const w = createWorld({
          dims: 2,
          gravity: [0, 0],
          solver: { broadphase, recycleContacts: true },
        });
        const a = pair(w),
          b = pair(w, 8);
        advance(w, 0.01);
        drainEvents(w);
        const before = snapshot(w);
        expect(w.solver.cache.size).toBe(2);
        expect(w.solver.manifolds!.size).toBe(2);
        const run = () => {
          setColliderShape(w, a.h, floor(1));
          expect([...w.solver.cache.keys()]).toEqual([b.key]);
          expect([...w.solver.manifolds!.keys()]).toEqual([b.key]);
          expect(w.solver.touching.size).toBe(2);
          const points: boolean[] = [];
          advance(w, 0.01, {
            postSolve: (p) => points.push(p.persisted),
            profile: (report) => {
              expect(report.recycledManifolds).toBe(1);
              expect(report.persistedPoints).toBe(1);
            },
          });
          expect(points).toEqual([false, true]);
          expect(drainEvents(w)).toEqual([]);
          setColliderShape(w, a.h, circle(0.5));
          expect(findContacts(w)).toHaveLength(1);
          advance(w, 0.01);
          expect(drainEvents(w).map((e) => e.type)).toEqual(['contactEnd']);
          return checksum(w);
        };
        const after = run();
        restore(w, before);
        expect(run()).toBe(after);
      }
    );
  }

it('wakes old support pairs, and sleepers newly touched by a stationary shape', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0], solver: { broadphase: 'tree' } });
  const { h, body } = pair(w);
  const sleepers = [
    [2.2, 0],
    [2.3, 2.3],
    [-2.2, 0],
    [0, -2.2],
  ].map((position, i) => {
    const b = addBody(w, { type: 'dynamic', position });
    addCollider(w, b, {
      shape: circle(0.25),
      density: 1,
      ...(i === 2 && { solverGroups: { membership: 0, filter: 0 } }),
      sensor: i === 3,
    });
    return b;
  });
  step(w, 0.01);
  for (const b of [body, ...sleepers]) sleepBody(w, b);
  drainEvents(w);
  setColliderShape(w, h, circle(0.1));
  expect(isSleeping(w, body)).toBe(false);
  setColliderShape(w, h, circle(2.1));
  expect(sleepers.map((b) => isSleeping(w, b))).toEqual([false, true, true, true]);
  expect(drainEvents(w).map((e) => e.type)).toEqual(['wake', 'wake']);
});

it('produces sensor transitions without waking a sleeper and preserves a captured index', () => {
  const w = createWorld({
    dims: 2,
    gravity: [0, 0],
    solver: { recycleContacts: true, broadphase: 'tree' },
  });
  const { body, h } = pair(w);
  setSensor(w, h, true);
  step(w, 0.01);
  sleepBody(w, body);
  drainEvents(w);
  const index = createQueryIndex(w);
  setColliderShape(w, h, circle(0.25));
  expect(pointQuery(w, [0.8, 0])).toEqual([]);
  expect(index.pointQuery([0.8, 0])).toEqual([h]);
  index.refresh();
  expect(index.pointQuery([0.8, 0])).toEqual([]);
  step(w, 0.01);
  expect(drainEvents(w).map((e) => e.type)).toEqual(['sensorEnd']);
  setColliderShape(w, h, circle(1.25));
  step(w, 0.01);
  expect(drainEvents(w).map((e) => e.type)).toEqual(['sensorBegin']);
  expect(isSleeping(w, body)).toBe(true);
});

const vertices = (height: number) => [
  [0, 0, 0],
  [1, 0, 0],
  [1, height, 1],
  [0, 0, 1],
];
const triangles = [0, 2, 1, 0, 3, 2];
describe('editable terrain', () => {
  it('updates shared vertices in body coordinates, preserves per-face properties and replays after restore', () => {
    const w = createWorld({ dims: 3, solver: { broadphase: 'tree', recycleContacts: true } });
    const ground = addBody(w, { type: 'static', position: [2, 1, 0] });
    const indices = new Uint32Array(triangles);
    const mesh = addTriangleMesh(w, ground, vertices(0), indices, { friction: 0.35 });
    const [a, b] = mesh.handles as readonly [ColliderHandle, ColliderHandle];
    indices.fill(0);
    expect(mesh.indices).toEqual(triangles);
    expect(Object.isFrozen(mesh.indices)).toBe(true);
    setColliderMaterial(w, a, { friction: 0.75 });
    setSensor(w, b, true);
    const before = snapshot(w);
    const run = () => {
      const input = vertices(2);
      setTriangleMeshVertices(w, mesh, input);
      input[2]![1] = 99;
      const left = raycast(w, [2.75, 5, 0.25], [0, -1, 0])!;
      const right = raycast(w, [2.25, 5, 0.75], [0, -1, 0])!;
      expect([left.collider, right.collider]).toEqual([a, b]);
      expect(left.distance).toBeCloseTo(3.5, 10);
      expect(right.distance).toBeCloseTo(3.5, 10);
      expect(getCollider(w, a)!.friction).toBe(0.75);
      expect(getCollider(w, b)!.friction).toBe(0.35);
      expect(getCollider(w, b)!.sensor).toBe(true);
      expect(w.colliders.next).toBe(3);
      return checksum(w);
    };
    const after = run();
    restore(w, before);
    expect(raycast(w, [2.75, 5, 0.25], [0, -1, 0])!.distance).toBeCloseTo(4, 10);
    expect(run()).toBe(after);
  });
  it('rejects topology changes, missing faces, wrong owners and degenerate triangles atomically', () => {
    const w = createWorld({ dims: 3 });
    const base = addBody(w, { type: 'static' }),
      other = addBody(w, { type: 'static' });
    const mesh = addTriangleMesh(w, base, vertices(0), triangles);
    const h = addCollider(w, other, triangleMesh(vertices(0), [0, 2, 1])[0]!);
    const before = snapshot(w);
    expect(() => setTriangleMeshVertices(w, mesh, vertices(0).slice(0, 3))).toThrow(/count/);
    const bad = vertices(2);
    bad[3] = [0, 0, 0];
    expect(() => setTriangleMeshVertices(w, mesh, bad)).toThrow(/non-collinear/);
    expect(() => setTriangleMeshVertices(w, { ...mesh, body: other }, vertices(1))).toThrow(
      /original body/
    );
    expect(() =>
      setTerrainGeometry(w, [mesh.handles[0]!, h], triangleMesh(vertices(1), triangles))
    ).toThrow(/one body/);
    expect(snapshot(w)).toEqual(before);
    removeCollider(w, mesh.handles[1]!);
    const removed = snapshot(w);
    expect(() => setTriangleMeshVertices(w, mesh, vertices(1))).toThrow(/live/);
    expect(snapshot(w)).toEqual(removed);
  });
  it('rebuilds one-sided chain turns without reusing an old ghost angle', () => {
    const w = createWorld({ dims: 2, gravity: [0, 0], solver: { broadphase: 'tree' } });
    const base = addBody(w, { type: 'static' });
    const chain = (y: number) =>
      chain2d(
        [
          [2, 0],
          [0, y],
          [-2, 0],
        ],
        { oneSided: true }
      );
    const handles = addColliders(w, base, chain(0));
    const first = handles[0]!;
    expect(getCollider(w, first)!.nextTurn).toBe(0);
    expect(() => setColliderShape(w, first, getCollider(w, first)!.shape)).toThrow(/ghost/);
    setTerrainGeometry(w, handles, chain(1));
    expect(getCollider(w, first)!.nextTurn).toBeCloseTo(2 * Math.atan(0.5), 9);
    expect(raycast(w, [1, 3], [0, -1])!.distance).toBeCloseTo(2.5, 9);
    expect(raycast(w, [1, -2], [0, 1])).toBeUndefined();
    expect(() =>
      setTerrainGeometry(
        w,
        handles,
        chain2d([
          [0, 0],
          [1, 1],
        ])
      )
    ).toThrow(/per handle/);
  });
  it('uses new heightfield bounds for shape casts and continuous collision detection', () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree' } });
    const ground = addBody(w, { type: 'static' });
    const grid = (y: number) =>
      heightfield(
        [
          [y, y],
          [y, y],
        ],
        { spacing: [2, 2] }
      );
    const handles = addColliders(w, ground, grid(0));
    const body = addBody(w, {
      type: 'dynamic',
      position: [0.5, 6, 1.5],
      linearVelocity: [0, -1000, 0],
    });
    addCollider(w, body, { shape: ball(0.25), density: 1 });
    expect(findContacts(w)).toEqual([]);
    setTerrainGeometry(w, handles, grid(2));
    const hit = shapeCast(w, ball(0.25), [0.5, 6, 1.5], [0, -10, 0], { excludeBody: body })!;
    expect(hit.distance).toBeCloseTo(3.75, 7);
    expect(stepContinuous(w, 0.01)).toBeGreaterThan(1);
    expect(getPosition(w, body)[1]).toBeCloseTo(2.25, 6);
  });
});

it('evicts warm impulses on sibling shapes when an edit changes their shared mass', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0], solver: { recycleContacts: true } });
  const { body, key } = pair(w);
  const extra = addCollider(w, body, { shape: circle(0.1), density: 1, enabled: false });
  step(w, 0.01);
  expect(w.solver.cache.has(key)).toBe(true);
  setColliderShape(w, extra, circle(0.15));
  expect(w.solver.cache.has(key)).toBe(false);
  expect(w.solver.manifolds!.has(key)).toBe(true);
  step(w, 0.01, {
    profile: (report) => {
      expect(report.recycledManifolds).toBe(1);
      expect(report.persistedPoints).toBe(0);
    },
  });
});
