import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  replayBoxRecording,
  restore,
  setAxisLocks,
  setLinearVelocity,
  snapshot,
  step,
  type SolvedContact,
  type World,
} from '../src/index';
import native from './fixtures/mesh-retention.json';

const load = (name: string) =>
  readFileSync(new URL('./fixtures/mesh-' + name + '.b3rec', import.meta.url));
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];
const error = (a: readonly number[], b: readonly number[]) =>
  Math.max(...a.map((x, k) => Math.abs(x - b[k]!)));

// A native mesh has two triangles, in creation order. PhysJS reports impulses
// on B, Box3D reports impulses on the solid even when it was created first.
function contact(world: World, p: SolvedContact) {
  const { colliderA, colliderB, bodyA, bodyB } = p.contact;
  const left = world.colliders.byHandle.get(colliderA)!.shape.type === 'triangle';
  const ground = left ? bodyA : bodyB;
  const parts = [...world.colliders.byHandle].filter(([, c]) => c.body === ground);
  const index = parts.findIndex(([h]) => h === (left ? colliderA : colliderB));
  return { index, sign: left ? 1 : -1, body: left ? bodyB : bodyA };
}

it('solves one Box3D mesh footprint per impact with central sliding and twist friction', () => {
  for (const advance of steppers) {
    const reports: SolvedContact[] = [];
    const { world } = replayBoxRecording(load('retention'), {
      useContactDefaults: true,
      advance(w, dt, hooks) {
        return advance(w, dt, { ...hooks, postSolve: (p) => reports.push(p) });
      },
    });
    expect(reports).toHaveLength(48);
    for (const [i, row] of native.retention.entries()) {
      const points = reports.filter((p) => Math.round(p.position[0]! / 8) === i);
      expect(points).toHaveLength(4);
      const { body, sign } = contact(world, points[0]!);
      expect(error(getLinearVelocity(world, body), row.slice(3, 6))).toBeLessThan(2e-7);
      expect(error(getAngularVelocity(world, body), row.slice(6, 9))).toBeLessThan(4e-7);
      expect(error(getPosition(world, body), row.slice(-3))).toBeLessThan(2e-6);
      let torque = 0;
      const start = Math.fround(8 * i + [-1.2, -0.5, 0, 0.5][i % 4]!);
      for (const p of points) {
        const [x, y, z] = p.position;
        const { index } = contact(world, p);
        const k = [18, 25, 32, 39].find(
          (j) =>
            row[j] === index && error([x! - start, y! - 0.2, z!], row.slice(j + 1, j + 4)) < 2e-7
        );
        expect(k).toBeDefined();
        expect(p.persisted).toBe(false);
        expect(Math.abs(p.normalImpulse - row[k! + 5]!)).toBeLessThan(7e-5);
        // One equal share of the central friction impulse per reported point.
        expect(Math.abs(4 * sign * p.impulse[0]! - row[14]!)).toBeLessThan(8e-5);
        expect(Math.abs(4 * sign * p.impulse[2]! - row[16]!)).toBeLessThan(8e-5);
        torque += sign * (p.angularImpulse?.[1] ?? 0);
      }
      expect(Math.abs(torque - row[17]!)).toBeLessThan(8e-5);
    }
  }
});

// Forty 10 ms steps under gravity. Each row holds frame, lane, v, w,
// position, persisted count and number of points on triangle zero.
for (const mode of ['fresh', 'drift'] as const)
  it(
    'preserves sliding hull corners through seam crossings and snapshot restart (' + mode + ')',
    () => {
      const fresh = mode === 'fresh';
      let expected: string | undefined;
      for (const [run, advance] of steppers.entries()) {
        let t = 0;
        let persisted = 0;
        let ownershipDifferences = 0;
        const replay = replayBoxRecording(load(mode), {
          useContactDefaults: true,
          advance(w, dt, hooks) {
            if (t === 20 && run !== 0) restore(w, snapshot(w));
            const reports: SolvedContact[] = [];
            advance(w, dt, { ...hooks, postSolve: (p) => reports.push(p) });
            expect(reports).toHaveLength(12);
            for (let i = 0; i < 3; i++) {
              const row = native[mode][3 * t + i]!;
              const points = reports.filter((p) => Math.round(p.position[0]! / 8) === i);
              expect(points).toHaveLength(4);
              const matched = points.filter((p) => p.persisted).length;
              const count = points.filter((p) => contact(w, p).index === 0).length;
              persisted += matched;
              // Native pose recycling can delay the material transition at
              // the diagonal until a later step. The fresh run has no delay.
              if (count !== row[12]) ownershipDifferences++;
              expect(Math.abs(matched - row[11]!)).toBeLessThanOrEqual(fresh ? 0 : 1);
              expect(Math.abs(count - row[12]!)).toBeLessThanOrEqual(fresh ? 0 : 1);
              const { body } = contact(w, points[0]!);
              expect(error(getLinearVelocity(w, body), row.slice(2, 5))).toBeLessThan(
                fresh ? 0.0001 : 0.0037
              );
              expect(error(getAngularVelocity(w, body), row.slice(5, 8))).toBeLessThan(
                fresh ? 0.00016 : 0.02
              );
              expect(error(getPosition(w, body), row.slice(8, 11))).toBeLessThan(
                fresh ? 0.000012 : 0.0002
              );
            }
            // Warm entries and reports stay grouped by the source triangle
            // even when its anchors were interleaved during the normal solve.
            for (const [key, cached] of w.solver.cache) {
              const group = reports.filter(
                ({ contact: c }) => key === c.colliderA + ':' + c.colliderB
              );
              expect(group).toHaveLength(cached.length);
              expect(group[0]!.contact.points).toHaveLength(cached.length);
              for (const [j, point] of group.entries()) {
                expect(point.position).toEqual(cached[j]!.position);
                expect(point.normalImpulse).toBe(cached[j]!.normal);
                expect(point.position).toEqual(group[0]!.contact.points[j]!.position);
              }
            }
            t++;
          },
        });
        expect(t).toBe(40);
        expect(persisted).toBe(462);
        expect(ownershipDifferences).toBeLessThanOrEqual(fresh ? 0 : 5);
        expected ??= checksum(replay.world);
        expect(checksum(replay.world)).toBe(expected);
      }
    },
    30000
  );

it('keeps ordinary triangle rows without Box3D tuning and projects locked tangent directions', () => {
  const bytes = load('retention');
  let count = 0;
  replayBoxRecording(bytes, {
    advance(w, dt, hooks) {
      return step(w, dt, {
        ...hooks,
        postSolve() {
          count++;
        },
      });
    },
  });
  expect(count).toBe(78);
  const { world, bodies } = replayBoxRecording(bytes, {
    useContactDefaults: true,
    advance(w, dt, hooks) {
      const hulls = [...w.colliders.byHandle.values()].filter(
        (c) => c.shape.type === 'convexPolyhedron'
      );
      for (const { body } of hulls) {
        setAxisLocks(w, body, { translation: [true, false, false], rotation: true });
        setLinearVelocity(w, body, [0, -2, 4]);
      }
      return step(w, dt, hooks);
    },
  });
  const b = [...bodies.values()][1]!;
  expect(error(getLinearVelocity(world, b), [0, 0, 3])).toBeLessThan(1e-7);
});
