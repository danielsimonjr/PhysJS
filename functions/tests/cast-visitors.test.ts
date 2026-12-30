import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  checksum,
  createQueryIndex,
  createWasmStepper,
  createWorld,
  overlap,
  pointQuery,
  queryAabb,
  raycast,
  raycastAll,
  restore,
  setBodyEnabled,
  shapeCast,
  shapeCastAll,
  snapshot,
  step,
  visitAabb,
  visitOverlaps,
  visitPointHits,
  visitRayHits,
  visitShapeHits,
  type OverlapVisitor,
  type RayCastHit,
  type ShapeCastHit,
  type ShapeDescriptor,
} from '../src/index';

const trace = readFileSync(new URL('./fixtures/box-cast-hits.txt', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(' ').map(Number));

const overlapTrace = readFileSync(
  new URL('./fixtures/box-overlap-hits.txt', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(' ').map(Number));

type Hit = RayCastHit | ShapeCastHit;
const byTime = (a: Hit, b: Hit) => a.fraction - b.fraction || a.collider - b.collider;

for (const dims of [2, 3] as const) {
  const v = (x: number, y = 0, z = 0) => [x, y, z].slice(0, dims);
  const ball = (radius: number): ShapeDescriptor => ({
    type: dims === 2 ? 'circle' : 'sphere',
    radius,
  });
  const capsule: ShapeDescriptor = {
    type: dims === 2 ? 'capsule2d' : 'capsule',
    radius: 0.25,
    halfHeight: 0.25,
  };
  const origin = v(0),
    move = v(12);

  function targets() {
    const world = createWorld({ dims });
    const positions = [
      v(8, 0.36, 0.15),
      v(3, -0.2, -0.1),
      v(5, 0.1, -0.05),
      v(10, -0.4, 0.1),
      v(0.2),
    ];
    const handles = positions.map((position, i) =>
      addCollider(world, addBody(world, { type: 'static', position }), {
        shape: ball(0.5),
        density: 1,
        collisionGroups: { membership: i % 2 ? 2 : 1, filter: 0xffffffff },
      })
    );
    return { world, handles };
  }

  it(`streams native Box${dims}D point, shape and bounds overlaps until stopped`, () => {
    const { world, handles } = targets();
    const index = createQueryIndex(world);
    const top = v(8.75, 0.5, 0.5),
      bottom = v(2.1, -0.5, -0.5);
    const probe = ball(3.25);
    const rod = { ...capsule, halfHeight: 4.5, radius: 0.3 };
    const q = dims === 2 ? [Math.PI / 2] : [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
    const mask = { groups: { membership: 1, filter: 2 } };
    const all = [
      pointQuery(world, v(5)),
      overlap(world, probe, v(6)),
      queryAabb(world, bottom, top),
      overlap(world, rod, v(5), q, mask),
    ];
    const live = [
      (fn: OverlapVisitor) => visitPointHits(world, v(5), fn),
      (fn: OverlapVisitor) => visitOverlaps(world, probe, v(6), fn),
      (fn: OverlapVisitor) => visitAabb(world, bottom, top, fn),
      (fn: OverlapVisitor) => visitOverlaps(world, rod, v(5), fn, q, mask),
    ];
    const captured = [
      (fn: OverlapVisitor) => index.visitPointHits(v(5), fn),
      (fn: OverlapVisitor) => index.visitOverlaps(probe, v(6), fn),
      (fn: OverlapVisitor) => index.visitAabb(bottom, top, fn),
      (fn: OverlapVisitor) => index.visitOverlaps(rod, v(5), fn, q, mask),
    ];
    for (const [kind, hits] of all.entries()) {
      const rows = overlapTrace.filter((r) => r[0] === dims && r[1] === kind);
      expect(hits.map((h) => handles.indexOf(h))).toEqual(
        rows
          .filter((r) => !r[2])
          .map((r) => r[4]!)
          .sort()
      );
      expect(rows.filter((r) => r[2])).toHaveLength(1);
      for (const visit of [live[kind]!, captured[kind]!]) {
        const seen: number[] = [];
        expect(
          visit((h, body) => {
            seen.push(h);
            expect(world.colliders.byHandle.get(h)!.body).toBe(body);
            return true;
          })
        ).toEqual({ visited: hits.length, stopped: false });
        expect(seen).toEqual(hits);
        expect(visit(() => false)).toEqual({ visited: 1, stopped: true });
      }
    }
    let tested = 0;
    visitOverlaps(world, ball(20), origin, () => false, undefined, {
      predicate: () => {
        tested++;
        return true;
      },
    });
    expect(tested).toBe(1);
    expect(index.visitPointHits(v(99), () => false)).toEqual({ visited: 0, stopped: false });
    expect(() => index.visitAabb(top, bottom, () => false)).toThrow(RangeError);
    expect(() => index.visitOverlaps(probe, v(6), () => 0 as never)).toThrow(TypeError);
    expect(() => index.visitPointHits(v(99), null as never)).toThrow(TypeError);
  });

  it(`matches native Box${dims}D rays, ball and capsule casts with filters and clipping`, () => {
    const { world, handles } = targets();
    const index = createQueryIndex(world);
    const before = checksum(world);
    let positive = 0,
      initial = 0;
    for (let path = 0; path < 4; path++) {
      const start = path === 1 ? v(12) : path === 2 ? v(0, 0.45) : origin;
      const travel = path === 1 ? v(-12) : path === 2 ? v(12, -0.9) : move;
      const span = Math.hypot(...travel);
      const options = { groups: { membership: 1, filter: path === 3 ? 2 : 3 }, linearSlop: 0.005 };
      for (let kind = 0; kind < 3; kind++) {
        const shape = kind === 1 ? ball(0.25) : capsule;
        const samples = (action: number) =>
          trace.filter((r) => r[0] === dims && r[1] === path && r[2] === kind && r[3] === action);
        const visit = (fn: (hit: Hit) => number, capture = false) => {
          if (kind === 0)
            return capture
              ? index.visitRayHits(start, travel, fn, options)
              : visitRayHits(world, start, travel, fn, options);
          return capture
            ? index.visitShapeHits(shape, start, travel, fn, options)
            : visitShapeHits(world, shape, start, travel, fn, options);
        };
        const all: Hit[] = [];
        const stats = visit((hit) => {
          all.push(hit);
          return 1;
        });
        expect(stats).toEqual({
          visited: all.length,
          accepted: all.length,
          stopped: false,
          maxFraction: 1,
        });
        const captured: Hit[] = [];
        expect(
          visit((hit) => {
            captured.push(hit);
            return 1;
          }, true)
        ).toEqual(stats);
        expect(captured).toEqual(all);
        // Native traversal is unspecified. Compare sorted target IDs and witnesses.
        all.sort(byTime);
        const reference = samples(0).sort((a, b) => a[6]! - b[6]!);
        expect(all.map((hit) => handles.indexOf(hit.collider))).toEqual(
          reference.map((r) => r[5]!)
        );
        for (const [i, hit] of all.entries()) {
          const r = reference[i]!;
          expect(Math.abs(hit.fraction - r[6]!)).toBeLessThan(1e-7);
          if (r[6] === 0) {
            initial++;
            expect(hit.fraction).toBe(0);
            expect(r.slice(10)).toEqual([0, 0, 0]);
            expect(Math.hypot(...hit.normal)).toBeCloseTo(1, 9);
            continue;
          }
          positive++;
          for (const [j, component] of [...hit.point, ...hit.normal].entries())
            expect(Math.abs(component - r[j + 7]!)).toBeLessThan(6e-7);
        }
        const skip = { ...options, skipInitial: true };
        if (kind === 0) {
          expect(all.map(({ fraction: _, ...hit }) => hit)).toEqual(
            raycastAll(world, start, travel, span, options)
          );
          const [closest] = samples(4);
          const hit = raycast(world, start, travel, span, skip)!;
          expect(hit.collider).toBe(handles[closest![5]!]!);
          expect(Math.abs(hit.distance / span - closest![6]!)).toBeLessThan(1e-7);
          expect(index.raycast(start, travel, span, skip)).toEqual(hit);
        } else {
          const swept = shapeCastAll(world, shape, start, travel, options);
          expect(all).toEqual(swept);
          expect(index.shapeCastAll(shape, start, travel, skip)).toEqual(
            swept.filter((h) => h.fraction > 0)
          );
          expect(shapeCast(world, shape, start, travel, skip)).toEqual(
            swept.find((h) => h.fraction > 0)
          );
        }

        // Ignore target 1 and initial overlaps, clipping to the nearest remaining hit.
        const selected = samples(1)
          .filter((r) => r[5] !== 1 && r[6] !== 0)
          .at(-1)!;
        const accepted: Hit[] = [];
        const nearest = visit((hit) => {
          if (hit.collider === handles[1]! || !hit.fraction) return -1;
          accepted.push(hit);
          return hit.fraction;
        });
        expect(accepted.at(-1)!.collider).toBe(handles[selected[5]!]!);
        expect(nearest.accepted).toBe(accepted.length);
        expect(Math.abs(nearest.maxFraction - selected[6]!)).toBeLessThan(1e-7);
        expect(samples(2)).toHaveLength(1);
        expect(visit(() => 0)).toEqual({ visited: 1, accepted: 1, stopped: true, maxFraction: 0 });

        // A far target may have triggered the first callback before the bound changed.
        const clipped: number[] = [];
        const short = visit((hit) => {
          if (hit.fraction <= 0.36) clipped.push(handles.indexOf(hit.collider));
          else expect(clipped).toHaveLength(0);
          return 0.36;
        }, true);
        expect(short.maxFraction).toBe(0.36);
        expect(clipped.sort()).toEqual(
          samples(3)
            .filter((r) => r[6]! <= 0.36)
            .map((r) => r[5]!)
            .sort()
        );
      }
    }
    expect([positive, initial]).toEqual([44, 6]);
    expect(checksum(world)).toEqual(before);
  });

  it(`preserves ties, ignores, early exits and non-expanding clips in ${dims}D`, () => {
    const world = createWorld({ dims });
    const handles = [6, 3, 3, 8, 0].map((x) =>
      addCollider(world, addBody(world, { type: 'static', position: v(x) }), {
        shape: ball(0.5),
        density: 1,
      })
    );
    const probe = ball(0.25);
    const index = createQueryIndex(world);
    const skip = { skipInitial: true };
    const hits = index.shapeCastAll(probe, origin, move, skip);
    expect(hits.map((hit) => hit.collider)).toEqual([
      handles[1]!,
      handles[2]!,
      handles[0]!,
      handles[3]!,
    ]);
    expect(index.shapeCast(probe, origin, move, skip)).toEqual(hits[0]);
    expect(index.shapeCast(probe, origin, move)?.initialOverlap).toBe(true);
    expect(index.raycastAll(origin, move, 12, { ...skip, solid: false })[0]?.distance).toBe(0.5);
    for (const visit of [
      (cb: (hit: Hit) => number) => index.visitRayHits(origin, move, cb, skip),
      (cb: (hit: Hit) => number) => index.visitShapeHits(probe, origin, move, cb, skip),
    ]) {
      const seen: Hit[] = [];
      const stats = visit((hit) => {
        seen.push(hit);
        return seen.length === 1 ? hit.fraction : seen.length === 2 ? -1 : 1;
      });
      expect(seen.map((hit) => hit.collider)).toEqual(handles.slice(0, 3));
      expect(stats).toEqual({
        visited: 3,
        accepted: 2,
        stopped: false,
        maxFraction: seen[0]!.fraction,
      });
      expect(visit((hit) => hit.fraction).visited).toBe(3);
    }
    let calls = 0;
    const filter = {
      predicate: () => {
        calls++;
        return true;
      },
    };
    visitRayHits(world, origin, move, () => 0, filter);
    visitShapeHits(world, probe, origin, move, () => 0, filter);
    expect(calls).toBe(2);
  });

  it(`clips curved ${dims}D sweeps by time through reversals and a pure pivot turn`, () => {
    const world = createWorld({ dims });
    const probe = ball(0.25);
    const handles = [2, 1, 3].map((x) =>
      addCollider(world, addBody(world, { type: 'static', position: v(x) }), {
        shape: probe,
        density: 1,
      })
    );
    const index = createQueryIndex(world);
    const curve = { tangents: { linear: [v(16), v(-16)] as const } };
    const all = shapeCastAll(world, probe, origin, origin, curve);
    expect(all.map((h) => h.collider)).toEqual([handles[1]!, handles[0]!, handles[2]!]);
    expect(index.shapeCastAll(probe, origin, origin, curve)).toEqual(all);
    for (const [i, h] of all.entries()) {
      expect(h.fraction).toBeCloseTo((1 - Math.sqrt(1 - (i + 0.5) / 4)) / 2, 7);
      expect(h.distance).toBeCloseTo(i + 0.5, 7);
    }
    const stats = index.visitShapeHits(probe, origin, origin, (h) => h.fraction, curve);
    expect(stats.visited).toBe(2);
    expect(stats.maxFraction).toBeCloseTo(all[0]!.fraction, 7);

    const spin = { angularDisplacement: dims === 2 ? [-Math.PI / 2] : [0, 0, -Math.PI / 2] };
    const rod = { ...capsule, halfHeight: 4 };
    const rotating = index.shapeCastAll(rod, origin, origin, spin);
    expect(rotating.map((h) => h.collider)).toEqual([handles[1]!, handles[0]!, handles[2]!]);
    for (const [i, h] of rotating.entries()) {
      expect(h.fraction).toBeCloseTo((Math.acos(0.5 / (i + 1)) * 2) / Math.PI, 7);
      expect(h.distance).toBe(0);
    }
    expect(index.visitShapeHits(rod, origin, origin, (h) => h.fraction, spin).visited).toBe(2);
  });

  it(`uses captured ${dims}D poses until refresh through steps, disables and restarts`, () => {
    const world = createWorld({ dims, gravity: origin });
    const moving = addBody(world, { type: 'dynamic', position: v(4), linearVelocity: v(2) });
    addCollider(world, moving, { shape: ball(0.5), density: 1 });
    addCollider(world, addBody(world, { type: 'static', position: v(8) }), {
      shape: ball(0.5),
      density: 1,
      sensor: true,
    });
    const plane: ShapeDescriptor = {
      type: dims === 2 ? 'halfSpace2d' : 'halfSpace',
      normal: v(-1),
    };
    addCollider(world, addBody(world, { type: 'static', position: v(10) }), {
      shape: plane,
      density: 1,
    });
    const capture = createQueryIndex(world);
    const probe = ball(0.25),
      filter = { excludeSensors: true };
    const read = () => capture.shapeCastAll(probe, origin, move, filter);
    const initial = snapshot(world);
    const results = [];
    for (const advance of [step, createWasmStepper()]) {
      restore(world, initial);
      capture.refresh();
      const start = read();
      expect(start.map((h) => h.distance)).toEqual([3.25, 9.75]);
      advance(world, 0.125);
      expect(read()).toEqual(start);
      capture.refresh();
      const after = read();
      expect(after).toEqual(shapeCastAll(world, probe, origin, move, filter));
      expect(after[0]!.distance).toBeCloseTo(3.5, 7);
      setBodyEnabled(world, moving, false);
      expect(read()).toEqual(after);
      capture.refresh();
      expect(read()).toEqual([after[1]!]);
      expect(capture.visitRayHits(origin, move, () => 1, filter).visited).toBe(1);
      expect(capture.visitShapeHits(probe, origin, move, () => 1).visited).toBe(2);
      results.push(after);
    }
    expect(results[0]).toEqual(results[1]);
  });
}

it('checks callback contracts, skipInitial, zero and extreme ray segments', () => {
  const w = createWorld({ dims: 2 });
  const start = [0, 0],
    travel = [4, 0];
  const shape = { type: 'circle', radius: 0.5 } as const;
  const empty = createQueryIndex(w);
  expect(() => empty.visitRayHits(start, travel, null as never)).toThrow(TypeError);
  expect(() => empty.visitShapeHits(shape, start, travel, undefined as never)).toThrow(TypeError);
  expect(() => empty.visitRayHits(start, start, () => 1)).toThrow(RangeError);
  const invalid = { skipInitial: 1 as never };
  expect(() => empty.raycast(start, travel, 4, invalid)).toThrow(TypeError);
  expect(() => empty.shapeCastAll(shape, start, travel, invalid)).toThrow(TypeError);
  addCollider(w, addBody(w, { type: 'static', position: [2, 0] }), { shape, density: 1 });
  empty.refresh();
  for (const bad of [-2, -0.5, 1.01, Infinity, NaN, undefined as never]) {
    expect(() => visitRayHits(w, start, travel, () => bad)).toThrow(RangeError);
    expect(() => empty.visitShapeHits(shape, start, travel, () => bad)).toThrow(RangeError);
  }
  const segment = [1e200, 0];
  const stats = empty.visitRayHits(start, segment, (h) => h.fraction);
  expect(stats).toEqual(visitRayHits(w, start, segment, (h) => h.fraction));
  expect(stats.maxFraction * segment[0]!).toBeCloseTo(1.5, 12);
});
