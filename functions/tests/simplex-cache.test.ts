import { expect, it } from 'bun:test';
import {
  createSimplexCache,
  shapeDistance,
  timeOfImpact,
  type ShapeDescriptor,
  type ShapeMotion,
  type SimplexCache,
} from '../src/index';
import recorded from './fixtures/box-simplex.json';

function close(actual: readonly number[], expected: readonly number[], tolerance: number) {
  expect(actual).toHaveLength(expected.length);
  for (const [i, x] of actual.entries()) expect(Math.abs(x - expected[i]!)).toBeLessThan(tolerance);
}

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const rotation = (angle: number) => {
    if (dims === 2) return [angle];
    const k = Math.sin(angle / 2) / Math.sqrt(14);
    return [Math.cos(angle / 2), k, 2 * k, 3 * k];
  };
  const rounded = (halfExtents: number[], borderRadius: number): ShapeDescriptor => ({
    type: dims === 2 ? 'roundedRectangle' : 'roundedBox',
    halfExtents,
    borderRadius,
  });
  const a = { shape: rounded(v(0.9, 0.65, 0.75), 0.1) };
  const moving = (i: number): ShapeMotion => ({
    shape: rounded(v(0.35, 0.45, 0.28), 0.06),
    position: v(2.7 - 0.008 * i, 0.018 * i - 0.16 + (i >= 12 ? 1.8 : 0), 0.14 - 0.003 * i),
    rotation: rotation(0.38 + 0.007 * i),
    displacement: v(-2.5, 0),
  });
  const source = dims === 2 ? 'Box2D 3.2.0' : 'Box3D 0.1.0';

  // Each native row contains the pose index, cold and warm GJK iterations,
  // cold and warm simplex sizes, cold and warm distances, the warm normal,
  // witness points A and B, then native TOI state and fraction.
  it('tracks ' + source + ' simplex distances and witnesses across a feature change', () => {
    const cache = createSimplexCache();
    let coldIterations = 0,
      warmIterations = 0,
      verified = 0,
      rejected = 0;
    for (const row of recorded[source]) {
      const b = moving(row[0]!);
      const fresh = createSimplexCache();
      const cold = shapeDistance(a, b, { cache: fresh });
      expect(cold).toEqual(shapeDistance(a, b));
      const warm = shapeDistance(a, b, { cache });
      close(
        [cold.distance, warm.distance, ...warm.normal, ...warm.pointA, ...warm.pointB],
        row.slice(5, -2),
        6e-7
      );
      close(
        [warm.separation, ...warm.normal, ...warm.pointA, ...warm.pointB],
        [cold.separation, ...cold.normal, ...cold.pointA, ...cold.pointB],
        1e-12
      );
      expect(fresh.count).toBe(row[3]!);
      expect(cache.count).toBe(row[4]!);
      expect(cache.stats.geometryChanged).toBe(false);
      expect(cache.stats.evaluations).toBe(1);
      coldIterations += fresh.stats.iterations;
      warmIterations += cache.stats.iterations;
      verified += cache.stats.warmStarts;
      rejected += cache.stats.fallbacks;
      if (row[0] === 12) expect(cache.stats.fallbacks).toBe(1);
    }
    const nativeIterations = [1, 2].map((index) =>
      recorded[source].reduce((sum, row) => sum + row[index]!, 0)
    );
    expect(nativeIterations).toEqual(dims === 2 ? [52, 20] : [62, 7]);
    expect(verified).toBe(14);
    expect(rejected).toBe(1);
    expect(warmIterations).toBeLessThan(coldIterations / 2);
  });

  it('reuses simplex data within and across ' + source + ' translation sweeps', () => {
    const cache = createSimplexCache();
    let fresh = 0,
      warm = 0,
      samples = 0,
      verified = 0;
    for (const row of recorded[source]) {
      const b = moving(row[0]!);
      const baseline = createSimplexCache();
      const cold = timeOfImpact(a, b, { cache: baseline });
      const hit = timeOfImpact(a, b, { cache });
      const ordinary = timeOfImpact(a, b);
      expect(!!hit).toBe(row.at(-2) === 3);
      expect(!!hit).toBe(!!ordinary);
      expect(!!hit).toBe(!!cold);
      if (hit) {
        close(
          [hit.fraction, hit.separation, ...hit.normal],
          [ordinary!.fraction, ordinary!.separation, ...ordinary!.normal],
          1e-11
        );
        // The native sweep stops 5 mm into the surface at 2.5 m per interval.
        expect(Math.abs(hit.fraction + 0.005 / 2.5 - row.at(-1)!)).toBeLessThan(1.2e-7);
      }
      fresh += baseline.stats.iterations;
      warm += cache.stats.iterations;
      samples += cache.stats.evaluations;
      verified += cache.stats.warmStarts;
    }
    expect(samples).toBeGreaterThan(recorded[source].length);
    expect(verified).toBeGreaterThan(recorded[source].length);
    expect(warm).toBeLessThan(fresh);
  });

  it('reprojects ' + dims + 'D witnesses for two rotating shapes and a translating pivot', () => {
    const cache = createSimplexCache();
    const spin = (angle: number) => (dims === 2 ? [angle] : [0, 0, angle]);
    const A = { ...a, angularDisplacement: spin(0.09), displacement: v(0.14, -0.06) };
    const B = { ...moving(1), pivot: v(2.1, 0.2), angularDisplacement: spin(-0.11) };
    for (const targetDistance of [0.04, 0.02, 0]) {
      const expected = timeOfImpact(A, B, { targetDistance })!;
      const hit = timeOfImpact(A, B, { targetDistance, cache })!;
      expect(cache.stats.evaluations).toBeGreaterThan(2);
      expect(cache.stats.warmStarts).toBeGreaterThan(0);
      close(
        [hit.fraction, ...hit.pointA, ...hit.pointB, ...hit.normal],
        [expected.fraction, ...expected.pointA, ...expected.pointB, ...expected.normal],
        1e-10
      );
      expect(Math.abs(hit.separation - targetDistance)).toBeLessThan(1e-8);
      expect(
        timeOfImpact(A, B, { targetDistance, cache, maxFraction: hit.fraction - 1e-4 })
      ).toBeUndefined();
    }
  });

  it(
    'discards stale ' +
      dims +
      'D typed geometry, preserves prior state on error and clears explicitly',
    () => {
      const halfExtents = new Float64Array(v(0.9, 0.65, 0.75));
      const one = { shape: { type: dims === 2 ? 'rectangle' : 'box', halfExtents } } as const;
      const b = moving(0);
      const cache = createSimplexCache();
      expect(cache.count).toBe(0);
      const d = shapeDistance(one, b, { cache });
      const core = shapeDistance(structuredClone(one), structuredClone(b), {
        cache,
        useRadii: false,
      });
      expect(cache.stats.warmStarts).toBe(1);
      expect(core.distance - d.distance).toBeCloseTo(0.06, 12);
      const last = cache.stats,
        count = cache.count;
      expect(Object.isFrozen(cache)).toBe(true);
      expect(Object.isFrozen(last)).toBe(true);
      expect(() => shapeDistance(one, b, { cache: { ...cache } as SimplexCache })).toThrow(/cache/);
      expect(() => timeOfImpact(one, b, { cache, maxFraction: NaN })).toThrow();
      halfExtents[0] = 0;
      expect(() => shapeDistance(one, b, { cache })).toThrow();
      expect(cache.stats).toBe(last);
      expect(cache.count).toBe(count);
      halfExtents[0] = 1.2;
      const updated = shapeDistance(one, b, { cache });
      expect(cache.stats.geometryChanged).toBe(true);
      expect(cache.stats.warmStarts).toBe(0);
      expect(updated.distance).toBeCloseTo(d.distance - 0.3, 12);
      const swapped = shapeDistance(b, one, { cache });
      expect(cache.stats.geometryChanged).toBe(true);
      close(swapped.pointA, updated.pointB, 1e-12);
      close(swapped.pointB, updated.pointA, 1e-12);
      cache.clear();
      expect(cache.stats).toEqual(createSimplexCache().stats);
      expect(cache.count).toBe(0);
      expect(last.warmStarts).toBe(1);
    }
  );

  it('rechecks equal ' + dims + 'D hulls after reversal, reindexing and vertex edits', () => {
    const vertices =
      dims === 2
        ? [
            [-1, -0.65],
            [1, -0.65],
            [1, 0.65],
            [-1, 0.65],
          ]
        : Array.from({ length: 8 }, (_, i) => [
            i & 1 ? 1 : -1,
            i & 2 ? 0.65 : -0.65,
            i & 4 ? 0.7 : -0.7,
          ]);
    const shape: ShapeDescriptor = {
      type: dims === 2 ? 'polygon' : 'convexPolyhedron',
      vertices,
    };
    const A = { shape };
    const B = { ...moving(0), shape };
    const cache = createSimplexCache();
    const original = shapeDistance(A, B, { cache });
    const reversed = shapeDistance(B, A, { cache });
    expect(cache.stats.geometryChanged).toBe(false);
    expect(cache.stats.fallbacks).toBe(1);
    close(
      reversed.normal,
      original.normal.map((x) => -x),
      1e-12
    );
    close(reversed.pointB, original.pointA, 1e-12);
    vertices.push(vertices.shift()!);
    expect(shapeDistance(B, A, { cache }).distance).toBeCloseTo(original.distance, 12);
    expect(cache.stats.geometryChanged).toBe(true);
    expect(cache.stats.warmStarts).toBe(0);
    for (const vertex of vertices) vertex[0] = vertex[0]! * 1.05;
    const edited = shapeDistance(B, A, { cache });
    expect(edited).toEqual(shapeDistance(B, A));
    expect(edited.distance).toBeLessThan(original.distance - 0.09);
    expect(cache.stats.geometryChanged).toBe(true);
    shapeDistance(B, A, { cache });
    expect(cache.stats.warmStarts).toBe(1);
  });

  it('handles ' + dims + 'D overlap, large common translations and analytic fallbacks', () => {
    const cache = createSimplexCache();
    const b = moving(0);
    shapeDistance(a, b, { cache });
    const far = v(2 ** 36, -(2 ** 35), 2 ** 37);
    const left = { ...a, position: far };
    const right = { ...b, position: far.map((n, i) => n + b.position![i]!) };
    const distant = shapeDistance(left, right, { cache });
    expect(cache.stats.warmStarts).toBe(1);
    expect(distant.distance).toBeCloseTo(shapeDistance(left, right).distance, 12);
    const overlap = { ...b, position: v(0.2, 0.05, 0.1) };
    const deep = shapeDistance(a, overlap, { cache });
    expect(deep).toEqual(shapeDistance(a, overlap));
    expect(deep.separation).toBeLessThan(0);
    expect(cache.stats.fallbacks).toBe(1);
    expect(cache.count).toBe(0);
    expect(timeOfImpact(a, overlap, { cache })!.initialOverlap).toBe(true);
    const plane: ShapeDescriptor = {
      type: dims === 2 ? 'halfSpace2d' : 'halfSpace',
      normal: v(1, 0),
    };
    expect(shapeDistance({ shape: plane }, b, { cache })).toEqual(
      shapeDistance({ shape: plane }, b)
    );
    expect(cache.count).toBe(0);
    expect(cache.stats.iterations).toBe(0);
    expect(cache.stats.geometryChanged).toBe(true);
  });
}

it('retains the prior simplex when advancement exhausts its iteration budget', () => {
  const a = { shape: { type: 'rectangle', halfExtents: [0.9, 0.65] } } as const;
  const b = {
    shape: { type: 'rectangle', halfExtents: [0.35, 0.45] },
    position: [2.7, -0.16],
    rotation: [0.38],
  } as const;
  const cache = createSimplexCache();
  const initial = shapeDistance(a, b, { cache });
  const before = cache.stats;
  expect(() =>
    timeOfImpact(a, { ...b, displacement: [-2.5, 0], angularDisplacement: [10000] }, { cache })
  ).toThrow(/converge/);
  expect(cache.stats).toBe(before);
  expect(shapeDistance(a, b, { cache }).distance).toBeCloseTo(initial.distance, 12);
  expect(cache.stats.warmStarts).toBe(1);
});

it('shares a simplex between distance and sweep and resets on a dimension change', () => {
  const cache = createSimplexCache();
  const wall = { shape: { type: 'rectangle', halfExtents: [0.5, 2] } } as const;
  const ball = { shape: { type: 'circle', radius: 0.25 }, position: [2, 0] } as const;
  shapeDistance(wall, ball, { cache });
  const next = { ...ball, position: [1.75, 0.2], displacement: [-2, 0] };
  expect(timeOfImpact(wall, next, { cache, maxFraction: 0 })).toBeUndefined();
  expect(cache.stats.evaluations).toBe(1);
  expect(cache.stats.warmStarts).toBe(1);
  expect(timeOfImpact(wall, next, { cache })?.fraction).toBeCloseTo(0.5, 12);
  expect(cache.stats.warmStarts).toBe(2);
  expect(shapeDistance(wall, next, { cache }).distance).toBeCloseTo(1, 12);
  expect(cache.stats.warmStarts).toBe(1);
  const capsule = { shape: { type: 'capsule', radius: 0.25, halfHeight: 0.4 } } as const;
  const sphere = { shape: { type: 'sphere', radius: 0.5 }, position: [2, 0, 0] } as const;
  expect(shapeDistance(capsule, sphere, { cache })).toEqual(shapeDistance(capsule, sphere));
  expect(cache.count).toBe(0);
  expect(cache.stats).toEqual({
    evaluations: 1,
    iterations: 0,
    warmStarts: 0,
    fallbacks: 0,
    geometryChanged: true,
  });
});
