import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  checksum,
  createParallelStepper,
  createQueryIndex,
  createScenario,
  createWasmStepper,
  createWorld,
  decomposeMesh,
  decomposePolygon,
  findContacts,
  getLinearVelocity,
  getPosition,
  loadScenario,
  overlap,
  principalCompound,
  removeCollider,
  restoreScenario,
  runPhysicsJob,
  serializeScenario,
  setColliderEnabled,
  setColliderShapes,
  setLinearVelocity,
  setPosition,
  setSensor,
  shapeCast,
  snapshotScenario,
  step,
  stepContinuous,
  type ColliderDescriptor,
  type ShapeDescriptor,
  type SolverWorker,
} from '../src/index';
import native from './fixtures/rapier-compound.json';

const wasm = createWasmStepper();
const L = [
  [0, 0],
  [3, 0],
  [3, 1],
  [1, 1],
  [1, 3],
  [0, 3],
];
function prism() {
  const verts = [...L.map((p) => [...p, 0]), ...L.map((p) => [...p, 1])];
  const triangles = [
    [0, 1, 2],
    [0, 2, 3],
    [0, 3, 5],
    [3, 4, 5],
  ];
  const caps = triangles.flatMap(([a, b, c]) => [c!, b!, a!, a! + 6, b! + 6, c! + 6]);
  const sides = L.flatMap((_, i) => {
    const j = (i + 1) % 6;
    return [i, j, j + 6, i, j + 6, i + 6];
  });
  return { verts, indices: [...caps, ...sides] };
}
for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const ball: ShapeDescriptor = { type: dims === 2 ? 'circle' : 'sphere', radius: 0.25 };
  const block: ShapeDescriptor = {
    type: dims === 2 ? 'rectangle' : 'box',
    halfExtents: v(2, 1, 2),
  };
  const part = (x: number, y = -1): ColliderDescriptor => ({
    shape: block,
    offset: v(x, y),
    density: 1,
    friction: 0,
    fixInternalEdges: true,
  });
  for (const shape of [ball, { ...block, halfExtents: v(0.25, 0.25, 0.25) }])
    it(
      'checks frictionless ' + dims + 'D ' + shape.type + ' motion across an internal face',
      () => {
        const ref = native.find(
          (r) => r.dims === dims && r.mode === 1 && r.shape === (shape === ball ? 'ball' : 'cube')
        )!;
        const results = [step, wasm].map((advance) => {
          const w = createWorld({ dims, gravity: v(0, -10), solver: { recycleContacts: true } });
          const floor = addBody(w, { type: 'static' });
          addColliders(w, floor, [part(-2), part(2)]);
          const moving = addBody(w, {
            type: 'dynamic',
            position: v(-1.25, 0.25),
            linearVelocity: v(2, 0),
          });
          addCollider(w, moving, { shape, density: 1, friction: 0 });
          let min = Infinity;
          for (let i = 0; i < 60; i++) {
            advance(w, 1 / 60);
            min = Math.min(min, getPosition(w, moving)[1]!);
            expect(getLinearVelocity(w, moving)[0]).toBeCloseTo(2, 6);
          }
          if (shape === ball) {
            expect(getPosition(w, moving)[0]).toBeCloseTo(ref.x, 5);
            expect(getLinearVelocity(w, moving)[0]).toBeCloseTo(ref.vx, 7);
            expect(Math.abs(min - ref.minY)).toBeLessThan(0.0001);
          } else {
            // Both native box runs snagged. Check the analytic trajectory separately.
            expect(ref.vx).toBeLessThan(1);
            expect(getPosition(w, moving)[0]).toBeCloseTo(0.75, 6);
          }
          return checksum(w);
        });
        expect(results[1]).toBe(results[0]);
      }
    );

  it('sends fresh ' + dims + 'D patches to parallel narrowphase after edits', async () => {
    const w = createWorld({ dims });
    const floor = addBody(w, { type: 'static' });
    const [a] = addColliders(w, floor, [part(-2), part(2)]);
    for (const x of [-0.05, -1.5, 0.9]) {
      addCollider(w, addBody(w, { type: 'dynamic', position: v(x, 0.23) }), {
        shape: ball,
        density: 1,
      });
    }
    const serial = structuredClone(w);
    const parallel = createParallelStepper([worker(), worker()], { minPairs: 1 });
    for (const enabled of [true, false, true]) {
      for (const world of [w, serial]) setColliderEnabled(world, a!, enabled);
      step(serial, 0.01);
      const report = await parallel(w, 0.01);
      expect(report.collisionJobs).toBe(2);
      expect(checksum(w)).toEqual(checksum(serial));
    }
  });
  it('tracks ' + dims + 'D sliding exclusions, sensors, moving support and geometry edits', () => {
    const w = createWorld({
      dims,
      gravity: v(0, 0),
      solver: { broadphase: 'tree', recycleContacts: true },
    });
    const floor = addBody(w, { type: 'static' });
    const handles = addColliders(w, floor, [part(-2), part(2)]);
    const a = handles[0]!,
      b = handles[1]!;
    const mover = addBody(w, { type: 'dynamic', position: v(-0.05, 0.23) });
    addCollider(w, mover, { shape: ball, density: 1 });
    const args = [ball, v(-0.4, 0.23), v(0.8, 0)] as const;
    const opts = { slide: true, excludeBody: mover };
    const index = createQueryIndex(w);
    expect(findContacts(w)).toHaveLength(1);
    expect(overlap(w, ball, v(-0.05, 0.23), undefined, opts)).toHaveLength(2);
    expect(index.shapeCast(...args, opts)).toBeUndefined();
    expect(shapeCast(w, ...args, { ...opts, excludeCollider: a })?.collider).toBe(b);
    expect(index.shapeCast(...args, { ...opts, predicate: (h) => h !== a })?.collider).toBe(b);
    setColliderEnabled(w, a, false);
    expect(shapeCast(w, ...args, opts)?.collider).toBe(b);
    expect(index.shapeCast(...args, opts)).toBeUndefined();
    index.refresh();
    expect(index.shapeCast(...args, opts)?.collider).toBe(b);
    setColliderEnabled(w, a, true);
    setSensor(w, a, true);
    expect(findContacts(w)).toHaveLength(2);
    setSensor(w, a, false);
    expect(findContacts(w)).toHaveLength(1);
    setColliderShapes(w, [{ handle: a, shape: block, offset: v(-3, -1) }]);
    expect(findContacts(w)[0]!.normal[0]).toBeLessThan(-0.1);
    setColliderShapes(w, [{ handle: a, shape: block, offset: v(-2, -1) }]);
    expect(findContacts(w)[0]!.normal[1]).toBeCloseTo(1, 8);
    setPosition(w, mover, v(-0.4, 0.23));
    setLinearVelocity(w, mover, v(80, 0));
    expect(stepContinuous(w, 0.01)).toBe(1);
    removeCollider(w, a);
    expect(shapeCast(w, ...args, opts)?.collider).toBe(b);
  });

  it(
    'retains exposed edges on a partially covered ' + dims + 'D face and replays the decomposition',
    () => {
      const { verts, indices } = prism();
      const parts =
        dims === 2
          ? decomposePolygon(L, { fixInternalEdges: true })
          : decomposeMesh(verts, indices, { fixInternalEdges: true });
      expect(parts.every((c) => c.fixInternalEdges)).toBe(true);
      const scene = createScenario({
        version: 1,
        world: { dims },
        assets: [{ id: 'piece', body: { type: 'static' }, colliders: parts }],
        instances: [{ id: 'ground', asset: 'piece' }],
      });
      for (const format of ['json', 'yaml'] as const) {
        const copy = restoreScenario(
          snapshotScenario(loadScenario(serializeScenario(scene.scenario, format), format))
        );
        const w = copy.world;
        const moving = addBody(w, { type: 'dynamic', position: v(0.95, -0.23, 0.5) });
        addCollider(w, moving, { shape: ball, density: 1 });
        expect(findContacts(w)).toHaveLength(1);
        expect(findContacts(w)[0]!.normal[1]).toBeCloseTo(-1, 7);
        setPosition(w, moving, v(1.2, 1.7, 0.5));
        expect(findContacts(w)).toHaveLength(1);
        expect(findContacts(w)[0]!.normal[0]).toBeCloseTo(1, 7);
      }
    }
  );
  it(
    'retains corner-only contact in ' +
      dims +
      'D when no positive-length or positive-area cut exists',
    () => {
      const w = createWorld({ dims });
      const base = addBody(w, { type: 'static' });
      addColliders(w, base, [part(-2), part(2, 1)]);
      addCollider(w, addBody(w, { type: 'dynamic', position: v(-0.05, 0.23) }), {
        shape: ball,
        density: 1,
      });
      expect(findContacts(w)).toHaveLength(2);
    }
  );
  it('checks oblique polygon and hull cuts in a rotated ' + dims + 'D principal frame', () => {
    // A parallelogram split along a slanted cut from (-1,-2) to (0,0).
    // Centre each piece explicitly to preserve the original tilted outline.
    const panel = (x: number): ColliderDescriptor => {
      const p = [
        [-1.5, -1],
        [0.5, -1],
        [1.5, 1],
        [-0.5, 1],
      ];
      return {
        density: 1,
        fixInternalEdges: true,
        offset: v(x, -1),
        shape:
          dims === 2
            ? { type: 'polygon', vertices: p }
            : {
                type: 'convexPolyhedron',
                vertices: [...p.map((r) => [...r, -1]), ...p.map((r) => [...r, 1])],
              },
      };
    };
    const w = createWorld({ dims });
    const c = principalCompound(w, [panel(-1.5), panel(0.5)]);
    const floor = addBody(w, { type: 'dynamic', position: c.position, rotation: c.rotation });
    addColliders(w, floor, c.colliders);
    const moving = addBody(w, { type: 'dynamic', position: v(-0.05, 0.23) });
    addCollider(w, moving, { shape: ball, density: 1 });
    expect(findContacts(w)).toHaveLength(1);
    expect(findContacts(w)[0]!.normal[1]).toBeCloseTo(1, 7);
    setPosition(w, moving, v(0.05, 0.23));
    expect(findContacts(w)).toHaveLength(1);
    expect(findContacts(w)[0]!.normal[1]).toBeCloseTo(1, 7);
  });
}
it('rejects internal edge filtering on curved shapes before changing the body', () => {
  const world = createWorld({ dims: 2 });
  const body = addBody(world, { type: 'static' });
  const before = checksum(world);
  expect(() =>
    addCollider(world, body, {
      shape: { type: 'circle', radius: 2 },
      density: 1,
      fixInternalEdges: true,
    })
  ).toThrow(/fixInternalEdges/);
  expect(() => decomposePolygon(L, { fixInternalEdges: 'yes' as unknown as boolean })).toThrow(
    /boolean/
  );
  expect(checksum(world)).toBe(before);
});

function worker(): SolverWorker {
  const listeners = new Set<(e: { data: unknown }) => void>();
  return {
    postMessage(job) {
      const data = runPhysicsJob(structuredClone(job));
      for (const fn of listeners) fn({ data });
    },
    addEventListener(_, fn) {
      listeners.add(fn);
    },
    removeEventListener(_, fn) {
      listeners.delete(fn);
    },
  };
}
