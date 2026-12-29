import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  createDynamicTree,
  createWorld,
  createWasmStepper,
  checksum,
  findContacts,
  getPosition,
  getRotation,
  removeBody,
  restore,
  setAxisLocks,
  setColliderEnabled,
  setCollisionGroups,
  setPosition,
  setSensor,
  snapshot,
  step,
  stepContinuous,
  type Aabb,
} from '../src/index';
import { sweepAndPrune, treePairs } from '../src/collision/broadphase';

const box = (x: number, y = 0, z = 0, r = 0.5): Aabb => ({
  min: [x - r, y - r, z - r],
  max: [x + r, y + r, z + r],
});

it('balances sorted and coincident inserts, shrinking the hierarchy after deletion', () => {
  for (const stride of [0, 1]) {
    const tree = createDynamicTree();
    for (let i = 0; i < 2048; i++) tree.upsert(i, box(i * stride));
    expect(tree.size).toBe(2048);
    expect(tree.stats().height).toBeLessThan(16);
    expect(tree.stats().maxBalance).toBeLessThanOrEqual(1);
    for (let i = 0; i < 2048; i += 2) tree.remove(i);
    expect(tree.stats().nodes).toBe(2047);
    expect(tree.stats().maxBalance).toBeLessThanOrEqual(1);
    tree.rebuild();
    expect(tree.stats().height).toBe(10);
    for (let i = 1; i < 2048; i += 2) tree.remove(i);
    expect(tree.size).toBe(0);
    expect(tree.remove(7)).toBe(false);
    expect(tree.query(box(0))).toEqual([]);
    expect(tree.stats().nodes).toBe(0);
  }
});

it('matches direct tests under insertion, movement, bit changes, removal and rebuild', () => {
  const tree = createDynamicTree(0.2);
  const direct = new Map<number, { b: Aabb; m: number }>();
  let seed = 87263;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const randomBox = (r: number) => box(rand() * 6, rand() * 6, rand() * 6, r);
  for (let i = 0; i < 2000; i++) {
    const id = Math.floor(rand() * 250);
    if (rand() < 0.25) {
      expect(tree.remove(id)).toBe(direct.delete(id));
    } else {
      const b = randomBox(rand()),
        m = (1 << Math.floor(rand() * 32)) >>> 0;
      direct.set(id, { b, m });
      tree.upsert(id, b, m);
    }
    if (i % 137 === 0) tree.rebuild();
    if (i % 10 !== 0) continue;
    expect(tree.stats().maxBalance).toBeLessThanOrEqual(1);
    const q = randomBox(1.2),
      mask = i % 30 ? 0xffffffff : 0xcccccccc;
    const expected = [...direct]
      .filter(
        ([, { b, m }]) =>
          m & mask && b.min.every((x, k) => x <= q.max[k]! && q.min[k]! <= b.max[k]!)
      )
      .map(([k]) => k)
      .sort((a, b) => a - b);
    expect(tree.query(q, mask)).toEqual(expected);
  }
});

it('tests exact leaf bounds, returns sorted fractions and retains ownership of input coordinates', () => {
  const tree = createDynamicTree(1);
  const source = { min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] } satisfies Aabb;
  expect(tree.upsert(5, source, 2)).toBe(true);
  expect(tree.upsert(5, box(0.5), 0x80000000)).toBe(false);
  tree.upsert(2, box(0.5), 1);
  tree.upsert(9, box(2), 1);
  tree.upsert(11, source, 4);
  source.min[0] = -20;
  expect(tree.query(box(-0.9))).toEqual([11]);
  expect(tree.query(box(0.5), 0x80000000)).toEqual([5]);
  expect(tree.query(box(0.5), 2)).toEqual([]);
  expect(tree.raycast([-1, 0, 0], [2.5, 0, 0])).toEqual([
    { id: 11, fraction: 0.2 },
    { id: 2, fraction: 0.4 },
    { id: 5, fraction: 0.4 },
    { id: 9, fraction: 1 },
  ]);
  expect(tree.cast(box(3), [-4, 0, 0], 1)).toEqual([
    { id: 9, fraction: 0 },
    { id: 2, fraction: 0.375 },
  ]);
  expect(tree.raycast([0.8, 0.5, 0], [0, 0, 0], 1)).toEqual([{ id: 2, fraction: 0 }]);
  expect(tree.raycast([0, 1, 0], [5, 0, 0])).toEqual([]);
  expect(() => tree.upsert(1, box(0, 0, 0, -1))).toThrow();
  expect(() => tree.upsert(2, box(NaN))).toThrow();
  expect(() => tree.query(box(2), -1)).toThrow();
  expect(() => tree.raycast([1, 2], [0, 0, 0])).toThrow();
  expect(() => createDynamicTree(-1)).toThrow();
  expect(tree.size).toBe(4);
});

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number) => [x, y, 0].slice(0, dims);
  it(`keeps ${dims}D candidates identical across two-way masks, sensors, joint filters, disables and restores`, () => {
    const w = createWorld({ dims, solver: { broadphase: 'tree', recycleContacts: true } });
    const items = Array.from({ length: 30 }, (_, i) => {
      const h = addBody(w, {
        type: i % 3 === 0 ? 'dynamic' : 'static',
        position: v((i % 6) * 0.9, Math.floor(i / 6) * 0.9),
      });
      const c = addCollider(w, h, {
        density: 1,
        shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.5 },
      });
      return { h, c };
    });
    addJoint(w, { type: 'filter', bodyA: items[0]!.h, bodyB: items[1]!.h, anchorA: v(0, 0) });
    const initial = snapshot(w);
    const check = () => {
      for (const margin of [0, 0.02, 0.24])
        expect(treePairs(w, margin)).toEqual(sweepAndPrune(w, margin));
    };
    check();
    setSensor(w, items[1]!.c, true);
    setCollisionGroups(w, items[3]!.c, { membership: 0, filter: 1 });
    setColliderEnabled(w, items[5]!.c, false);
    setPosition(w, items[6]!.h, v(-0.01, 0.03));
    removeBody(w, items[20]!.h);
    check();
    restore(w, initial);
    check();
    const saved = snapshot(w);
    const before = findContacts(w);
    expect(before.length).toBeGreaterThan(0);
    for (let i = 0; i < 4; i++) step(w, 1 / 120);
    const digest = checksum(w);
    restore(w, saved);
    expect(findContacts(w)).toEqual(before);
    const wasm = createWasmStepper();
    for (let i = 0; i < 4; i++) wasm(w, 1 / 120);
    expect(checksum(w)).toBe(digest);
  });

  it(`finds the same ${dims}D rotating impact through swept tree bounds`, () => {
    const run = (broadphase: 'sweep' | 'tree') => {
      const w = createWorld({ dims, gravity: v(0, 0), solver: { broadphase } });
      const blade = addBody(w, {
        type: 'dynamic',
        angularVelocity: dims === 2 ? [Math.PI] : [0, 0, Math.PI],
      });
      addCollider(w, blade, {
        density: 1,
        shape:
          dims === 2
            ? { type: 'rectangle', halfExtents: [2, 0.01] }
            : { type: 'box', halfExtents: [2, 0.01, 0.1] },
      });
      setAxisLocks(w, blade, { translation: Array<boolean>(dims).fill(true) });
      for (let i = 0; i < 25; i++) {
        const peg = addBody(w, { type: 'static', position: v(i * 3, 1.5) });
        addCollider(w, peg, {
          density: 1,
          shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.09 },
        });
      }
      const count = stepContinuous(w, 1);
      expect(count).toBe(2);
      return [getPosition(w, blade), getRotation(w, blade)];
    };
    expect(run('tree')).toEqual(run('sweep'));
  });
}

it('rejects unknown broadphase modes', () => {
  expect(() => createWorld({ dims: 2, solver: { broadphase: 'other' as 'tree' } })).toThrow();
});
