import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import {
  addCollider,
  box3DContactHooks,
  checksum,
  createWasmStepper,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  restore,
  setBodyContactRecycling,
  setColliderContactSkin,
  setColliderShape,
  setContactRecycleDistance,
  setPosition,
  setRotation,
  snapshot,
  step,
  type SolvedContact,
} from '../src/index';
import { makeSolids } from './fixtures/box3d-solids';
import { makeSpatial } from './fixtures/box3d-substeps';

const [version, ...lines] = readFileSync(
  new URL('./fixtures/box3d-solids.txt', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n');
const samples = lines.map((row) => row.split(' ').map(Number));
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];
const cases = [
  ['sliding past the warm-start radius', 32, 1],
  ['tilting box', 32, 4],
  ['spinning box', 40, 1],
  ['translating box', 32, 4],
  ['free box against a wider free box', 12, 4],
  ['sphere on a tilting box', 32, 4],
  ['horizontal capsule on a turntable', 32, 1],
  ['sphere on a tilting capsule', 32, 4],
  ['sphere rolling off a sphere', 20, 1],
  ['per-body recycling disabled', 12, 4],
  ['world distance off and back on', 16, 4],
  ['ten-degree turn bound', 36, 4],
  ['capsules losing one axial contact', 24, 4],
] as const;

for (const [id, [name, frames, substeps]] of cases.entries()) {
  it(
    'transports Box3D 0.1.0 contact anchors for ' + name,
    () => {
      const rows = samples.filter((r) => r[0] === id);
      expect(version).toBe('Box3D 0.1.0');
      expect(rows).toHaveLength(frames);
      let expected: string | undefined;
      for (const [i, advance] of steppers.entries()) {
        const { world: w, rider, support } = makeSolids(id);
        const hooks = box3DContactHooks(w, { recycleSolids: true, substeps });
        for (const [index, row] of rows.entries()) {
          const t = index + 1;
          expect(row.slice(1, 3)).toEqual([substeps, t]);
          if (i && t === 1 + frames / 2) restore(w, snapshot(w));
          if (id === 10 && (t === 6 || t === 11)) setContactRecycleDistance(w, t === 6 ? 0 : 0.05);
          const reports: SolvedContact[] = [];
          advance(w, 0.01, { ...hooks, postSolve: (p) => reports.push(p) });
          const count = row[4]!;
          expect(reports).toHaveLength(count * substeps);
          expect(reports.every((p) => !!p.recycled === !!row[3])).toBe(true);
          const end = reports.slice(-count);
          expect(end.filter((p) => p.persisted)).toHaveLength(row[5]!);
          const m = end[0]!.contact;
          expect(m.bodyA).toBe(support);
          expect(m.bodyB).toBe(rider);
          const load = end.reduce((sum, p) => sum + p.normalImpulse, 0);
          const gap = -m.points.reduce((sum, p) => sum + p.depth, 0) / count;
          const cache = [...w.solver.cache.values()].flat();
          expect(cache).toHaveLength(count);
          const meanArm = (side: 'A' | 'B') => {
            const arms = cache.map((c) =>
              quaternionRotate([...c.meshAnchor![`rotation${side}`]], [...c[`local${side}`]!])
            );
            return [0, 1, 2].map((k) => arms.reduce((sum, a) => sum + a[k]!, 0) / count);
          };
          // The probe swaps Box3D's body order for the free pair. All
          // recorded directions and moments use support, rider order.
          expect(row[6]).toBe(id === 4 ? 1 : 0);
          for (const [values, start, tolerance] of [
            [getPosition(w, rider), 7, 6e-7],
            [getLinearVelocity(w, rider), 10, 2.5e-5],
            [getAngularVelocity(w, rider), 13, id === 6 ? 0.001 : 5e-5],
            [m.normal, 16, 2e-6],
            [meanArm('A'), 19, 1e-5],
            [meanArm('B'), 22, 1e-5],
            [[gap], 25, 3e-7],
            [[load], 26, 2.5e-5],
          ] as const)
            for (const [j, x] of values.entries())
              expect(Math.abs(x - row[start + j]!)).toBeLessThan(tolerance);
          if (id === 4) {
            const a = getLinearVelocity(w, support),
              b = getLinearVelocity(w, rider);
            for (const [k, p] of [0.1875, -1.5, 0].entries())
              expect(24 * a[k]! + 1.5 * b[k]!).toBeCloseTo(p, 11);
          }
        }
        expected ??= checksum(w);
        expect(checksum(w)).toBe(expected);
      }
    },
    120000
  );
}

it('keeps solid patch history opt-in and accepts older caches without anchors', () => {
  const { world: w } = makeSolids(1);
  const legacy = structuredClone(w);
  const before = checksum(w);
  expect(() => box3DContactHooks(w, { recycleSolids: 1 as never })).toThrow(/boolean/);
  expect(checksum(w)).toBe(before);
  for (let i = 0; i < 3; i++) {
    step(w, 0.01, box3DContactHooks(w));
    step(legacy, 0.01, box3DContactHooks(legacy, { recycleSolids: false }));
  }
  expect(checksum(w)).toBe(checksum(legacy));
  expect([...w.solver.cache.values()].flat().some((c) => !!c.meshAnchor)).toBe(false);
  restore(w, snapshot(w));
  for (const reuse of [false, true]) {
    const reports: SolvedContact[] = [];
    step(w, 0.01, {
      ...box3DContactHooks(w, { recycleSolids: true }),
      postSolve: (p) => reports.push(p),
    });
    expect(reports).toHaveLength(4);
    expect(reports.every((p) => !!p.recycled === reuse)).toBe(true);
  }
});

it('reclips after a live shape, margin, permission, pose or collision filter change', () => {
  const { world: w, handle, rider, support } = makeSolids(2);
  const hooks = box3DContactHooks(w, { recycleSolids: true });
  function advance(reuse: boolean) {
    const reports: SolvedContact[] = [];
    step(w, 0.01, { ...hooks, postSolve: (p) => reports.push(p) });
    expect(reports).toHaveLength(4);
    expect(reports.every((p) => !!p.recycled === reuse)).toBe(true);
  }
  advance(false);
  advance(true);
  setBodyContactRecycling(w, support, false);
  advance(false);
  setBodyContactRecycling(w, support, true);
  advance(true);
  setColliderShape(w, handle, { type: 'box', halfExtents: [0.33, 0.125, 0.25] });
  advance(false);
  advance(true);
  setColliderContactSkin(w, handle, 0.001);
  advance(false);
  setPosition(w, rider, [0.4, 0.126, 0]);
  advance(false);
  advance(true);
  step(w, 0.01, { ...hooks, preSolve: () => false });
  expect(w.solver.cache.size).toBe(0);
  advance(false);
});

it('bounds rotations by all attached geometry, including offset child shapes', () => {
  for (const child of [false, true]) {
    const { world: w, rider } = makeSolids(2);
    if (child)
      addCollider(w, rider, {
        shape: { type: 'sphere', radius: 0.02 },
        offset: [10, 0, 0],
        sensor: true,
        density: 1,
        contributesMass: false,
      });
    const hooks = box3DContactHooks(w, { recycleSolids: true });
    step(w, 0.01, hooks);
    setRotation(w, rider, [Math.cos(0.006), 0, Math.sin(0.006), 0]);
    const points: SolvedContact[] = [];
    step(w, 0.01, { ...hooks, postSolve: (p) => points.push(p) });
    expect(points).toHaveLength(4);
    expect(points.every((p) => !!p.recycled === !child)).toBe(true);
  }
});

it('rejects a fresh separated round pair even with a positive recycling distance', () => {
  for (const substeps of [1, 4])
    for (const scene of [11, 15]) {
      const { world: w } = makeSpatial(scene);
      const points: SolvedContact[] = [];
      step(w, 0.01, {
        ...box3DContactHooks(w, { substeps, recycleSolids: true }),
        postSolve: (p) => points.push(p),
      });
      expect(points).toHaveLength(0);
    }
});

it('retains both contact layers on the native stacked turntable trace', () => {
  const { world: w, meshes, bodies } = makeSpatial(4);
  const hooks = box3DContactHooks(w, {
    meshes,
    substeps: 4,
    oneSided: true,
    movingSupports: true,
    recycleSolids: true,
  });
  const rows = readFileSync(new URL('./fixtures/box3d-substeps.txt', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(' ').map(Number))
    .filter((row) => row[0] === 4);
  expect(rows).toHaveLength(200);
  let held = 0;
  for (let i = 0; i < 100; i++) {
    const pairs = new Set<string>();
    step(w, 0.01, {
      ...hooks,
      postSolve: (p) => {
        if (p.recycled) pairs.add(p.contact.bodyA + ':' + p.contact.bodyB);
      },
    });
    held += pairs.size;
    expect(pairs.size).toBe(rows[2 * i]![4]!);
    for (const [j, body] of bodies.entries()) {
      const row = rows[2 * i + j]!;
      for (const [values, start, limit] of [
        [getPosition(w, body), 5, 0.00057],
        [getLinearVelocity(w, body), 8, 0.0071],
        [getAngularVelocity(w, body), 11, 0.014],
      ] as const)
        for (const [k, x] of values.entries())
          expect(Math.abs(x - row[start + k]!)).toBeLessThan(limit);
    }
  }
  expect(held).toBe(194);
}, 120000);

it('leaves the inter-frame cache empty with warm starts disabled', () => {
  for (const substeps of [1, 4]) {
    const { world: w } = makeSolids(2, false);
    const reports: SolvedContact[] = [];
    const hooks = {
      ...box3DContactHooks(w, { recycleSolids: true, substeps }),
      postSolve: (p: SolvedContact) => reports.push(p),
    };
    for (let i = 0; i < 3; i++) {
      step(w, 0.01, hooks);
      expect(w.solver.cache.size).toBe(0);
    }
    expect(reports).toHaveLength(12 * substeps);
    expect(reports.some((p) => p.recycled || p.persisted)).toBe(false);
  }
});
