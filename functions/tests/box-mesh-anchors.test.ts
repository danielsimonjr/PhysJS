import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  setBodyContactRecycling,
  snapshot,
  step,
  type ColliderHandle,
  type SolvedContact,
} from '../src/index';
import { tangents } from '../src/dynamics/solver';
import native from './fixtures/mesh-anchor.json';

const load = (name: string) =>
  readFileSync(new URL('./fixtures/mesh-anchor-' + name + '.b3rec', import.meta.url));
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];
const error = (a: readonly number[], b: readonly number[]) =>
  Math.max(...a.map((x, k) => Math.abs(x - b[k]!)));

// Mixed ground shapes are (1) a hull then three meshes in one compound,
// (2) a height field whose first cell is absent, (3) a flat mesh and (4)
// a two-slope trough. The first hull straddles the first two mesh children.
function mixedPart(
  parts: readonly (readonly ColliderHandle[])[],
  lane: number,
  row: number[],
  triangle: number
) {
  const left = [12, 19, 26, 33].some((k) => row[k]! < 0);
  if (lane === 0) return parts[0]![(left ? 1 : 3) + triangle]!;
  if (lane === 1) return parts[0]![0]!;
  if (lane === 2) return parts[0]![5 + triangle]!;
  return parts[lane - 2]![lane === 3 ? triangle - 2 : triangle]!;
}

it('restores native Box3D child, triangle and manifold assignments with their full impulses', () => {
  for (const mode of ['fresh', 'recycled', 'mixed'] as const) {
    const { world: w, shapeParts } = decodeBoxSnapshot(load(mode));
    const parts = [...shapeParts.values()];
    const mixed = mode === 'mixed';
    expect(w.solver.cache.size).toBe(mixed ? 10 : 6);
    const entries = [...w.solver.cache.values()].flat();
    expect(entries).toHaveLength(mixed ? 29 : 12);
    const visited = new Set();
    for (const row of native[mode].initial) {
      const lane = row[0]!;
      const solid = parts[mixed ? 4 + lane : 2 * lane + (1 - (lane % 2))]![0]!;
      const force = [0, 0, 0],
        rolling = [0, 0, 0],
        spin = [0, 0, 0];
      const count = (row.length - 11) / 7;
      for (let i = 0; i < count; i++) {
        // One native point, starting with its triangle index and world-axis
        // vector relative to the moving centre of mass.
        const at = 11 + 7 * i;
        const tri = row[at]!;
        const floor = mixed
          ? mixedPart(parts, lane, row, tri)
          : parts[2 * lane + (lane % 2)]![tri]!;
        const sign = floor < solid ? 1 : -1;
        const cache = w.solver.cache.get(
          [Math.min(floor, solid), Math.max(floor, solid)].join(':')
        )!;
        const p = tri === -1 ? cache[i]! : cache.find((entry) => entry.meshAnchor?.index === i)!;
        expect(p).toBeDefined();
        visited.add(p);
        expect(Math.abs(p.normal - row[at + 5]!)).toBeLessThan(1e-6);
        expect(
          error(
            p.direction!.map((x) => sign * x),
            row.slice(1, 4)
          )
        ).toBeLessThan(1e-7);
        const local = sign === 1 ? p.localB! : p.localA!;
        const rotation = sign === 1 ? p.meshAnchor?.rotationB : p.meshAnchor?.rotationA;
        const arm = rotation ? quaternionRotate([...rotation], [...local]) : local;
        expect(error(arm, row.slice(at + 1, at + 4))).toBeLessThan(1e-7);
        if (tri !== -1) expect(p.meshAnchor?.count).toBe(count);
        const [u, v] = tangents(p.direction!);
        for (let j = 0; j < 3; j++) {
          force[j] = force[j]! + sign * (p.tangent[0] * u[j]! + p.tangent[1] * v[j]!);
          rolling[j] = rolling[j]! + sign * (p.angular?.radius?.[j] ?? 0);
          spin[j] = spin[j]! + sign * (p.angular?.spinning?.[j] ?? 0);
        }
      }
      expect(error(force, row.slice(4, 7))).toBeLessThan(1e-5);
      expect(error(rolling, row.slice(8, 11))).toBeLessThan(1e-6);
      expect(
        error(
          spin,
          row.slice(1, 4).map((x) => x * row[7]!)
        )
      ).toBeLessThan(1e-6);
    }
    expect(visited.size).toBe(entries.length);
  }
});

for (const mode of ['fresh', 'recycled'] as const)
  it(
    'resumes the Box3D seam crossing from frame 15 with ' + mode + ' contact geometry',
    () => {
      const bytes = load(mode);
      const image = decodeBoxSnapshot(bytes);
      const bodies = [...image.bodies.values()];
      const parts = [...image.shapeParts.values()];
      let expected: string | undefined;
      for (const [run, advance] of steppers.entries()) {
        let t = 0,
          persisted = 0;
        const replay = replayBoxRecording(bytes, {
          useContactDefaults: true,
          advance(w, dt, hooks) {
            if (t === 10 && run !== 0) restore(w, snapshot(w));
            const reports: SolvedContact[] = [];
            advance(w, dt, {
              ...hooks,
              postSolve(p) {
                reports.push(p);
              },
            });
            for (let lane = 0; lane < 3; lane++) {
              const body = bodies[2 * lane + 1 - (lane % 2)]!;
              const floor = parts[2 * lane + (lane % 2)]![0]!;
              const row = native[mode].states[3 * t + lane]!;
              const group = reports.filter(
                ({ contact: c }) => c.bodyA === body || c.bodyB === body
              );
              const matched = group.filter((p) => p.persisted).length;
              expect(group).toHaveLength(row[11]!);
              expect(matched).toBe(row[12]!);
              expect(
                group.filter(({ contact: c }) => c.colliderA === floor || c.colliderB === floor)
              ).toHaveLength(row[13]!);
              persisted += matched;
              expect(error(getLinearVelocity(w, body), row.slice(2, 5))).toBeLessThan(0.00009);
              expect(error(getAngularVelocity(w, body), row.slice(5, 8))).toBeLessThan(0.00003);
              expect(error(getPosition(w, body), row.slice(8, 11))).toBeLessThan(0.00001);
            }
            t++;
          },
        });
        expect(t).toBe(25);
        expect(persisted).toBe(295);
        expected ??= checksum(replay.world);
        expect(checksum(replay.world)).toBe(expected);
        seekFrame(replay.world, replay.history, 0);
        expect(checksum(replay.world)).toBe(checksum(image.world));
      }
    },
    30000
  );

it('retains the mixed fixture loads across opposite slopes, adjoining children and terrain holes', () => {
  const bytes = load('mixed');
  for (const advance of steppers) {
    const replay = replayBoxRecording(bytes, { advance, useContactDefaults: true });
    const bodies = [...replay.bodies.values()].slice(4);
    for (const row of native.mixed.states) {
      const lane = row[1]!,
        body = bodies[lane]!;
      seekFrame(replay.world, replay.history, row[0]!);
      expect(error(getPosition(replay.world, body), row.slice(8, 11))).toBeLessThan(0.00007);
      expect(error(getLinearVelocity(replay.world, body), row.slice(2, 5))).toBeLessThan(
        lane === 5 ? 0.000003 : lane === 4 ? 0.02 : 0.0035
      );
      expect(error(getAngularVelocity(replay.world, body), row.slice(5, 8))).toBeLessThan(0.042);
    }
  }
});

it('honors disabled warm starts and per-body recycling, missing anchor metadata and a filtered owner', () => {
  const cold = load('mixed');
  cold[148]! &= ~2;
  const image = decodeBoxSnapshot(cold);
  expect(image.world.solver.cache.size).toBe(0);
  expect(image.world.solver.touching.size).toBe(6);
  for (const mode of ['disabled', 'legacy', 'filtered'] as const) {
    const bytes = load('recycled');
    const scene = decodeBoxSnapshot(bytes);
    const body = [...scene.bodies.values()][2]!;
    const first = [...scene.shapeParts.values()][3]![0]!;
    if (mode === 'legacy') {
      for (const [key, rows] of scene.world.solver.cache)
        scene.world.solver.cache.set(
          key,
          rows.map(({ meshAnchor: _, ...rest }) => rest)
        );
      restore(scene.world, snapshot(scene.world));
    }
    if (mode === 'disabled') setBodyContactRecycling(scene.world, body, false);
    let kept = 0;
    const replay = replayBoxCommands(bytes, scene.world, {
      ...scene,
      useContactDefaults: true,
      advance(w, dt, hooks) {
        const initial = w.steps === 0;
        return step(w, dt, {
          ...hooks,
          filter(c) {
            return (
              (hooks?.filter?.(c) ?? true) &&
              (mode !== 'filtered' || (c.colliderA !== first && c.colliderB !== first))
            );
          },
          postSolve({ contact: c }) {
            if (initial && (c.colliderA === first || c.colliderB === first)) kept++;
          },
        });
      },
    });
    // Reusing native geometry would have retained three corners here.
    expect(kept).toBe(mode === 'filtered' ? 0 : 2);
    expect(getPosition(replay.world, body).every(Number.isFinite)).toBe(true);
  }
}, 30000);

it('rejects bad Box3D child and triangle bindings, hole indices and damaged secondary manifolds', () => {
  // Measured offsets in this single-precision 64-bit B3RC 2.2 capture.
  const changed = (offset: number, value: number, float = false) => {
    const bytes = load('mixed');
    if (float) bytes.writeFloatLE(value, offset);
    else bytes.writeInt32LE(value, offset);
    return () => decodeBoxSnapshot(bytes);
  };
  expect(changed(7121 + 44, 30)).toThrow('contact child');
  expect(changed(7121 + 44, 0)).toThrow('mesh contact');
  expect(changed(9165 + 268, 0)).toThrow('contact triangle');
  expect(changed(9165 + 268 + 56, -1)).toThrow('contact triangle');
  expect(changed(10229 + 268 + 268 + 112, 4)).toThrow('contact triangle');
  expect(changed(10229 + 220 + 268 + 264, 5)).toThrow('contact manifold');
  expect(changed(8633 + 220 + 32, -1, true)).toThrow('contact impulse');
  for (const field of [24, 28, 236, 240, 252])
    expect(changed(8633 + 220 + field, NaN, true)).toThrow(RangeError);
});
