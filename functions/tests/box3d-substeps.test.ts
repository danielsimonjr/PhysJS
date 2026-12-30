import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  applyForce,
  box3DContactHooks,
  checksum,
  createWasmStepper,
  createWorld,
  drainEvents,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  getRotation,
  restore,
  setBodySolverOptions,
  setColliderEventThresholds,
  setKinematicTarget,
  snapshot,
  step,
  type SolvedContact,
} from '../src/index';
import { makeSpatial } from './fixtures/box3d-substeps';
import { makeStack } from './fixtures/box3d-stacks';

const [version, ...lines] = readFileSync(
  new URL('./fixtures/box3d-substeps.txt', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n');
const native = lines.map((s) => s.split(' ').map(Number));
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];

// Frame count and limits on absolute position, speed, spin, final-pass normal
// impulse and persisted point count errors, over all sampled bodies.
const cases = [
  ['oblique hull impact', 1, 2e-8, 1e-6, 3e-6, 1e-10, 0],
  ['inclined mesh', 20, 5e-6, 4e-6, 1e-12, 5e-5, 2],
  ['moving inclined mesh', 30, 3e-5, 0.0002, 0.009, 0.22, 2],
  ['three hull stack', 40, 0.00017, 0.008, 0.014, 0.55, 0],
  ['two hulls on a rotating mesh', 100, 0.00056, 0.0063, 0.012, 1.31, 3],
  ['three hulls on a moving support', 40, 0.00074, 0.01, 0.014, 1.81, 0],
  ['sphere in rotating trough', 40, 2e-7, 0.00004, 1e-12, 3e-6, 0],
  ['sphere on tilting sheet', 50, 3e-7, 1e-6, 1e-12, 2e-9, 0],
  ['capsule in rotating trough', 40, 7e-7, 4e-6, 1e-12, 2e-9, 0],
  ['sphere against free spinning plate', 12, 4e-8, 3e-7, 5e-9, 1e-9, 0],
  ['delayed bounce on a tilting sheet', 1, 2e-8, 2e-6, 1e-12, 3e-7, 0],
  ['sphere gap', 1, 2e-8, 1e-12, 1e-12, 1e-12, 0],
  ['two hulls at triple platform spin', 40, 0.00039, 0.0031, 0.009, 0.2, 3],
  ['cold start on tilting sheet', 40, 7e-8, 3e-7, 1e-12, 2e-9, 1],
  ['free asymmetric spin', 50, 1e-12, 1e-12, 0.00013, 1e-12, 0],
  ['capsule against sphere with a gap', 1, 2e-8, 1e-12, 1e-12, 1e-12, 0],
  ['touching spheres', 1, 1e-8, 3e-7, 1e-12, 1e-8, 0],
] as const;

for (const [id, [name, frames, x, v, omega, load, persistence]] of cases.entries())
  it(
    'advances one contact frame with Box3D 0.1.0 substeps for ' + name,
    () => {
      expect(version).toBe('Box3D 0.1.0');
      const samples = native.filter((r) => r[0] === id);
      const substeps = id === 12 ? 8 : id === 13 ? 2 : 4;
      let digest: string | undefined;
      for (const [run, advance] of steppers.entries()) {
        const { world: w, meshes, bodies } = makeSpatial(id);
        expect(samples).toHaveLength(frames * bodies.length);
        const hooks = box3DContactHooks(w, {
          substeps,
          meshes,
          movingSupports: true,
          oneSided: true,
        });
        for (let t = 1; t <= frames; t++) {
          if (run && t === frames / 2 + 1) restore(w, snapshot(w));
          const reports: SolvedContact[] = [];
          advance(w, 0.01, { ...hooks, postSolve: (p) => reports.push(p) });
          expect(w.steps).toBe(t);
          expect(w.time).toBeCloseTo(t * 0.01, 11);
          expect(w.solver.box2D).toBeUndefined();
          if (id === 13) expect(w.solver.cache.size).toBe(0);
          for (const [i, b] of bodies.entries()) {
            const row = samples[(t - 1) * bodies.length + i]!;
            expect(row.slice(1, 4)).toEqual([substeps, t, i]);
            for (const [values, start, limit] of [
              [getPosition(w, b), 5, x],
              [getLinearVelocity(w, b), 8, v],
              [getAngularVelocity(w, b), 11, omega],
            ] as const) {
              for (const [k, value] of values.entries())
                expect(Math.abs(value - row[start + k]!)).toBeLessThan(limit);
            }
            const all = reports.filter((p) => p.contact.bodyA === b || p.contact.bodyB === b);
            const count = row[15]!;
            expect(all).toHaveLength(count * substeps);
            if (!count) continue;
            const points = all.slice(-count);
            expect(
              points.every((p) => p.substep!.offset === (substeps - 1) * (0.01 / substeps))
            ).toBe(true);
            expect(
              Math.abs(points.filter((p) => p.persisted).length - row[16]!)
            ).toBeLessThanOrEqual(persistence);
            const total = points.reduce((sum, p) => sum + p.normalImpulse, 0);
            expect(Math.abs(total - row[17]!)).toBeLessThan(load);
            if (id >= 6 && id <= 9) expect(points.some((p) => p.recycled)).toBe(!!row[4]);
          }
        }
        digest ??= checksum(w);
        expect(checksum(w)).toBe(digest);
      }
    },
    120000
  );

it('measures the speculative branch difference at a submicrometre initial hull gap', () => {
  const { world: w, bodies } = makeStack(0);
  step(w, 0.01, box3DContactHooks(w, { substeps: 4, movingSupports: true }));
  const velocity = getLinearVelocity(w, bodies[0]!);
  const reference = native[0]!.slice(8, 11);
  const error = Math.max(...velocity.map((x, k) => Math.abs(x - reference[k]!)));
  expect(error).toBeGreaterThan(0.055);
  expect(error).toBeLessThan(0.056);
});

it('runs detection and pre-solve once, then publishes all impulses in one outer event', () => {
  const { world: w, meshes } = makeSpatial(10);
  for (const h of w.colliders.byHandle.keys())
    setColliderEventThresholds(w, h, { hitSpeedThreshold: 0, contactForceThreshold: 0 });
  const points: SolvedContact[] = [];
  let filters = 0,
    pre = 0,
    profiles = 0;
  step(w, 0.01, {
    ...box3DContactHooks(w, { meshes, substeps: 4, movingSupports: true }),
    filter() {
      filters++;
      return true;
    },
    preSolve() {
      pre++;
      return {};
    },
    postSolve(p) {
      expect(w.steps).toBe(1);
      points.push(p);
    },
    profile(p) {
      expect(p.manifolds).toBe(filters);
      expect(p.solvedPoints).toBe(4);
      profiles++;
    },
  });
  expect(pre).toBe(filters);
  expect(profiles).toBe(1);
  expect(points.map((p) => p.substep!.offset)).toEqual([0, 0.0025, 0.005, 0.0075]);
  const total = points.reduce((sum, p) => sum + p.normalImpulse, 0);
  const events = drainEvents(w);
  const forces = events.filter((p) => p.type === 'contactForce');
  const hits = events.filter((p) => p.type === 'hit');
  expect(forces).toHaveLength(1);
  expect(hits).toHaveLength(1);
  expect(forces[0]!.totalForceMagnitude).toBeCloseTo(total / 0.01, 11);
  expect(hits[0]!.normalImpulse).toBeCloseTo(total, 11);
});

it('interpolates position targets, reapplies loads and limits one turn per frame', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const support = addBody(w, { type: 'kinematic-position' });
  const body = addBody(w, {
    type: 'dynamic',
    mass: 2,
    inertia: [1, 1, 1],
    angularVelocity: [0, 1000, 0],
  });
  applyForce(w, body, [10, 0, 0]);
  setKinematicTarget(w, support, [1, 2, 3], [1, 0, 0, 0]);
  step(w, 0.01, box3DContactHooks(w, { substeps: 4 }));
  expect(getPosition(w, support)).toEqual([1, 2, 3]);
  expect(getLinearVelocity(w, body)[0]).toBeCloseTo(0.05, 12);
  expect(getPosition(w, body)[0]).toBeCloseTo(0.0003125, 12);
  expect(getAngularVelocity(w, body)[1]).toBeCloseTo(Math.PI / 0.04, 10);
  expect(getRotation(w, body)[0]).toBeCloseTo(Math.cos(4 * Math.atan(Math.PI / 32)), 12);
});

it('retains existing one-pass behavior and fails before publishing any invalid frame', () => {
  const { world: w, bodies, meshes } = makeSpatial(4);
  const other = structuredClone(w);
  for (const substeps of [0, -1, 0.5, Infinity, NaN])
    expect(() => box3DContactHooks(w, { substeps })).toThrow();
  step(w, 0.01, box3DContactHooks(w, { meshes, movingSupports: true }));
  step(other, 0.01, box3DContactHooks(other, { meshes, movingSupports: true, substeps: 1 }));
  expect(checksum(w)).toBe(checksum(other));
  const hooks = box3DContactHooks(w, { meshes, substeps: 4 });
  const before = checksum(w);
  expect(() => step(w, Number.MIN_VALUE, hooks)).toThrow();
  expect(() =>
    step(w, 0.01, {
      ...hooks,
      preSolve() {
        throw new Error('failure');
      },
    })
  ).toThrow('failure');
  expect(checksum(w)).toBe(before);
  setBodySolverOptions(w, bodies[0]!, { additionalPgsIterations: 1 });
  const edited = checksum(w);
  expect(() => step(w, 0.01, hooks)).toThrow(/common/);
  expect(checksum(w)).toBe(edited);
});

it('uses the initial target speed for the hit event and final restitution', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const floor = addBody(w, { type: 'kinematic-position' });
  const ball = addBody(w, { type: 'dynamic', mass: 1, position: [0, 0.5, 0] });
  for (const h of [floor, ball])
    addCollider(w, h, {
      density: 1,
      shape: { type: 'sphere', radius: 0.25 },
      friction: 0,
      restitution: 0.5,
      hitSpeedThreshold: 1,
    });
  setKinematicTarget(w, floor, [0, 0.02, 0]);
  step(w, 0.01, box3DContactHooks(w, { substeps: 4 }));
  const hits = drainEvents(w).filter((e) => e.type === 'hit');
  expect(hits).toHaveLength(1);
  expect(hits[0]!.approachSpeed).toBeCloseTo(2, 10);
  expect(getLinearVelocity(w, ball)[1]).toBeCloseTo(3, 10);
});
