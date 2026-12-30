import { expect, it } from 'bun:test';
import edgeMeasurements from './fixtures/box3d-edges.json';
import {
  createWorld,
  addBody,
  addCollider,
  setAxisLocks,
  addTriangleMesh,
  box3DContactHooks,
  step,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  checksum,
  snapshot,
  restore,
  createWasmStepper,
  createParallelStepper,
  runPhysicsJob,
  type SolverWorker,
  setTriangleMeshVertices,
  setSurfaceVelocity,
  type BodyHandle,
  type SolvedContact,
  type ColliderHandle,
} from '../src/index';
import { readFileSync } from 'node:fs';

const rows = readFileSync(new URL('./fixtures/box3d-stacks.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((l) => l.split(',').map(Number));

function make(scene: number) {
  const world = createWorld({
    dims: 3,
    gravity: [0, scene === 0 ? 0 : -10, 0],
    solver: { sleeping: false, warmStart: true, contactRecycleDistance: 0.05 },
  });
  const angle = scene === 1 || scene === 2 ? -0.175 : 0;
  const rotation = [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)];
  const rotate = (x: number, y: number) => [
    x * Math.cos(angle) - y * Math.sin(angle),
    x * Math.sin(angle) + y * Math.cos(angle),
    0,
  ];
  const speed = scene === 2 ? 0.75 : scene === 5 ? 0.5 : 0;
  const surface = { friction: scene === 1 ? 0 : 0.6, restitution: 0 };
  const meshes: (readonly ColliderHandle[])[] = [];
  if (scene !== 0) {
    const base = addBody(world, {
      type: [2, 4, 5].includes(scene) ? 'kinematic-velocity' : 'static',
      rotation,
      linearVelocity: rotate(speed, 0),
      angularVelocity: [0, scene === 4 ? 0.4 : 0, 0],
      position: [0, scene === 5 ? -0.2 : 0, 0],
    });
    if (scene === 5)
      addCollider(world, base, {
        ...surface,
        density: 1000,
        shape: { type: 'box', halfExtents: [3, 0.2, 1.5] },
      });
    else {
      const vertices: number[][] = [],
        indices: number[] = [];
      for (let j = 0; j <= 4; j++)
        for (let i = 0; i <= 8; i++) {
          const v = vertices.length;
          vertices.push([0.75 * (i - 4), 0, 0.75 * (j - 2)]);
          if (i && j) indices.push(v - 10, v - 1, v - 9, v - 9, v - 1, v);
        }
      meshes.push(addTriangleMesh(world, base, vertices, indices, surface).handles);
    }
  }
  const bodies: BodyHandle[] = [];
  for (let i = 0; i < [2, 1, 1, 3, 2, 3][scene]!; i++) {
    const impact = scene === 0 && i === 1;
    const body = addBody(world, {
      type: 'dynamic',
      mass: 1,
      rotation,
      position: rotate(
        scene === 4 ? 0.6 : angle ? -1.1 : 0,
        (scene === 0 || scene === 5 ? 0.2 : 0.205) + 0.4 * i
      ),
      linearVelocity: impact
        ? [2, -3, -1]
        : angle
          ? rotate(speed + (scene === 1 ? 4 : 2.2), 0)
          : [0, 0, 0],
      angularVelocity: [0, impact ? 7 : 0, 0],
    });
    addCollider(world, body, {
      ...surface,
      density: 1000,
      shape: { type: 'box', halfExtents: [0.4, 0.2, 0.325] },
    });
    if (scene === 1) setAxisLocks(world, body, { rotation: true });
    bodies.push(body);
  }
  return { world, meshes, bodies };
}

const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];
const error = (observed: readonly number[], ref: readonly number[], start: number) =>
  Math.max(...observed.map((value, k) => Math.abs(value - ref[start + k]!)));

// Scene, steps, largest component differences for x, v, omega, and scalar normal load.
// All measurements are from Box3D 0.1.0 with one 10 ms substep.
const limits = [
  ['two dynamic hulls, oblique impact and spin', 1, 2e-8, 0.000022, 0.00023, 0.005],
  ['frictionless slide down a triangulated incline', 40, 0.0000012, 0.000007, 1e-12, 0.00006],
  ['incline translating downhill', 40, 0.001, 0.0055, 0.067, 1.6],
  ['three hulls on a tessellated floor', 100, 0.003, 0.04, 0.08, 7.2],
  ['two hulls on a rotating mesh', 100, 0.019, 0.044, 0.2, 6.8],
  ['three hulls on a moving box', 100, 0.005, 0.05, 0.32, 12.4],
] as const;
for (const [scene, [name, steps, position, speed, spin, load]] of limits.entries()) {
  it(
    'Box3D live contacts match native samples for ' + name,
    () => {
      const samples = rows.filter((r) => r[0] === scene);
      let digest: string | undefined;
      for (const [run, advance] of steppers.entries()) {
        const { world: w, meshes, bodies } = make(scene);
        const hooks = box3DContactHooks(w, { meshes });
        expect(samples).toHaveLength(steps * bodies.length);
        for (let t = 1; t <= steps; t++) {
          if (run && t === steps / 2) restore(w, snapshot(w));
          const reports: SolvedContact[] = [];
          advance(w, 0.01, { ...hooks, postSolve: (p) => reports.push(p) });
          for (const [i, b] of bodies.entries()) {
            const points = reports.filter((p) => p.contact.bodyA === b || p.contact.bodyB === b);
            const row = samples[(t - 1) * bodies.length + i]!;
            expect(row.slice(1, 3)).toEqual([t, i]);
            expect(error(getPosition(w, b), row, 3)).toBeLessThan(position);
            expect(error(getLinearVelocity(w, b), row, 6)).toBeLessThan(speed);
            expect(error(getAngularVelocity(w, b), row, 9)).toBeLessThan(spin);
            expect(points).toHaveLength(row[13]!);
            const matched = points.filter((p) => p.persisted).length;
            expect(Math.abs(matched - row[14]!)).toBeLessThanOrEqual([0, 2, 2, 0, 3, 0][scene]!);
            expect(
              Math.abs(points.reduce((n, p) => n + p.normalImpulse, 0) - row[15]!)
            ).toBeLessThan(load);
            if (scene === 0) {
              const twist = points.reduce((sum, p) => sum + (p.angularImpulse?.[1] ?? 0), 0);
              expect(Math.abs(Math.abs(twist) - row[16]!)).toBeLessThan(0.0001);
            }
          }
        }
        digest ??= checksum(w);
        expect(checksum(w)).toBe(digest);
      }
    },
    90000
  );
}

it('keeps the unconnected triangle setting explicit on the inclined floor', () => {
  const { world, meshes, bodies } = make(1);
  const hooks = box3DContactHooks(world, { meshes, identifyEdges: false });
  for (let i = 0; i < 40; i++) step(world, 0.01, hooks);
  // Both unconnected controls snag a diagonal and leave the original line.
  // Exact witness selection and the size of the deflection differ.
  expect(rows.at(-1)![8]!).toBeLessThan(-2);
  expect(getLinearVelocity(world, bodies[0]!)[2]!).toBeLessThan(-0.5);
}, 30000);

it('keeps physical borders after filtering and terrain edits', () => {
  for (const action of ['smooth', 'filter', 'fold', 'raw']) {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const floor = addBody(w, { type: 'static' });
    const vertices = [
      [-1, 0, -1],
      [-1, 0, 1],
      [1, 0, -1],
      [1, 0, 1],
    ];
    const mesh = addTriangleMesh(w, floor, vertices, [0, 1, 2, 2, 1, 3]);
    const body = addBody(w, { type: 'dynamic', mass: 1, position: [0.04, 0.285, 0.04] });
    addCollider(w, body, { shape: { type: 'sphere', radius: 0.3 }, density: 1 });
    const hooks = box3DContactHooks(w, { meshes: [mesh.handles], identifyEdges: action !== 'raw' });
    if (action === 'fold') {
      vertices[3] = [1, -0.3, 1];
      setTriangleMeshVertices(w, mesh, vertices);
    }
    const sources: ColliderHandle[] = [];
    step(w, 0.01, {
      ...hooks,
      preSolve: (m) => (action === 'filter' && m.colliderA === mesh.handles[1] ? false : undefined),
      postSolve: (p) => sources.push(p.contact.colliderA),
    });
    expect(sources.includes(mesh.handles[0]!)).toBe(action !== 'smooth');
    // When both sphere witnesses reach the same exposed ridge, Box3D
    // gives it one owner. The independent folded-quad sample uses these vertices.
    if (action === 'fold') {
      const row = edgeMeasurements.samples.find((s) => s[0] === 17)!;
      expect(row[3]).toBe(1);
      expect(sources).toEqual([mesh.handles[row[26]!]!]);
      expect(Math.abs(getPosition(w, body)[1]! - row[5]!)).toBeLessThan(1e-7);
    } else expect(sources.includes(mesh.handles[1]!)).toBe(action !== 'filter');
  }
});

it('rejects malformed groups and unsupported settings before any step', () => {
  const { world, meshes } = make(2);
  const a = meshes[0]![0]!;
  const second = addBody(world, { type: 'static' });
  const b = addTriangleMesh(
    world,
    second,
    [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
    ],
    [0, 1, 2]
  ).handles[0]!;
  const box = [...world.colliders.byHandle.keys()].at(-2)!;
  const before = checksum(world);
  for (const invalid of [[[]], [[a], [a]], [[a, b]], [[a, box]], [[99999 as ColliderHandle]]]) {
    expect(() => box3DContactHooks(world, { meshes: invalid })).toThrow();
  }
  expect(() => box3DContactHooks(world, { hertz: -1 })).toThrow();
  expect(() => box3DContactHooks(world, { maxSpeed: NaN })).toThrow();
  expect(() => box3DContactHooks(world, { identifyEdges: 0 as never })).toThrow();
  expect(() => box3DContactHooks(createWorld({ dims: 2 }))).toThrow();
  expect(() =>
    box3DContactHooks(createWorld({ dims: 3, solver: { frictionModel: 'cone' } }))
  ).toThrow();
  expect(checksum(world)).toBe(before);
});

for (const movingSupports of [false, true])
  it(`solves moving patches across structured-clone collision and island jobs (movingSupports=${movingSupports})`, async () => {
    const { world, meshes } = make(4);
    const independent = addBody(world, { type: 'dynamic', mass: 1, position: [-1, 0.205, 0] });
    addCollider(world, independent, {
      density: 1000,
      shape: { type: 'box', halfExtents: [0.4, 0.2, 0.325] },
    });
    const expected = structuredClone(world);
    const hooks = box3DContactHooks(world, { meshes, movingSupports });
    function worker(): SolverWorker {
      const listeners = new Set<(event: { data: unknown }) => void>();
      return {
        postMessage(job) {
          const data = structuredClone(runPhysicsJob(structuredClone(job)));
          for (const fn of listeners) fn({ data });
        },
        addEventListener(_kind, fn) {
          listeners.add(fn);
        },
        removeEventListener(_kind, fn) {
          listeners.delete(fn);
        },
      };
    }
    const advance = createParallelStepper([worker(), worker()], { minPairs: 1 });
    for (let i = 0; i < 5; i++) {
      step(expected, 0.01, hooks);
      const report = await advance(world, 0.01, hooks);
      expect(report.jobs).toBeGreaterThan(0);
      expect(report.collisionJobs).toBeGreaterThan(0);
      expect(checksum(world)).toBe(checksum(expected));
    }
  }, 30000);

it('weights per-triangle surface motion by retained corners in either collider order', () => {
  for (const reversed of [false, true]) {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(w, {
      type: 'dynamic',
      mass: 1,
      position: [-0.15, 0.205, 0],
      linearVelocity: [0, -2, 0],
    });
    const slab = () =>
      addCollider(w, body, {
        density: 1,
        friction: 1,
        shape: { type: 'box', halfExtents: [0.4, 0.2, 0.325] },
      });
    if (reversed) slab();
    const ground = addBody(w, { type: 'static' });
    const mesh = addTriangleMesh(
      w,
      ground,
      [
        [-1, 0, -1],
        [-1, 0, 1],
        [1, 0, -1],
        [1, 0, 1],
      ],
      [0, 1, 2, 2, 1, 3],
      { friction: 1 }
    );
    if (!reversed) slab();
    setAxisLocks(w, body, { rotation: true });
    setSurfaceVelocity(w, mesh.handles[0]!, [0.2, 0, 0]);
    setSurfaceVelocity(w, mesh.handles[1]!, [0.6, 0, 0]);
    const hooks = box3DContactHooks(w, { meshes: [mesh.handles] });
    const owners: ColliderHandle[] = [];
    step(w, 0.01, {
      ...hooks,
      postSolve: (p) => owners.push(reversed ? p.contact.colliderB : p.contact.colliderA),
    });
    expect(owners).toHaveLength(4);
    expect(owners.filter((x) => x === mesh.handles[0])).toHaveLength(3);
    expect(getLinearVelocity(w, body)[0]!).toBeCloseTo((3 * 0.2 + 0.6) / 4, 9);
  }
});
