import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  castShapePair,
  createSimplexCache,
  timeOfImpact,
  type TranslatingShape,
  type PairCastOptions,
} from '../src/index';

const samples = readFileSync(new URL('./fixtures/rapier-casts.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));

it('matches velocity casts, initial penetration policy and two local frames in Rapier 2D and 3D', () => {
  let count = 0,
    atStart = 0,
    stationary = 0,
    point = 0,
    normal = 0,
    clock = 0;
  expect(samples.length).toBe(576);
  for (const row of samples) {
    const [dims, kind, gap, speed, limit, skin, stop, reported, seconds] = row as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const flat = dims === 2;
    const v = (x: number, y: number, z: number) => [x, y, z].slice(0, dims);
    const rot = (angle: number) =>
      flat ? [angle] : [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)];
    const t = kind === 0 ? 0 : 0.35;
    const cs = Math.cos(t),
      sn = Math.sin(t);
    const m = 0.5 + (kind === 2 ? 0.375 : 0.75) + gap;
    const a: TranslatingShape = {
      shape: { type: flat ? 'circle' : 'sphere', radius: 0.5 },
      position: v(0.25, -0.375, 0.125),
      rotation: rot(-0.47),
      velocity: v(0.25 + cs * speed, -0.5 + sn * speed, 0.125),
    };
    const b: TranslatingShape = {
      shape:
        kind === 0
          ? { type: flat ? 'circle' : 'sphere', radius: 0.75 }
          : kind === 1
            ? { type: flat ? 'rectangle' : 'box', halfExtents: v(0.75, 0.75, 0.75) }
            : { type: flat ? 'capsule2d' : 'capsule', halfHeight: 0.75, radius: 0.375 },
      position: v(0.25 + m * cs, -0.375 + m * sn, 0.125),
      rotation: rot(kind === 0 ? 0.6 : 0.35),
      velocity: v(0.25, -0.5, 0.125),
    };
    const options = { maxTimeOfImpact: limit, targetDistance: skin, stopAtPenetration: !!stop };
    const hit = castShapePair(a, b, { ...options, convention: 'rapier' });
    expect(!!hit).toBe(!!reported);
    const physical = castShapePair(a, b, options);
    const expected = gap <= skin ? !!stop || speed > 0 : speed > 0 && (gap - skin) / speed <= limit;
    expect(!!physical).toBe(expected);
    if (physical) {
      expect(physical.timeOfImpact).toBeCloseTo(gap <= skin ? 0 : (gap - skin) / speed, 10);
      expect(Math.hypot(...physical.localNormalA)).toBeCloseTo(1, 12);
      expect(Math.hypot(...physical.localNormalB)).toBeCloseTo(1, 12);
    }
    if (!hit) {
      if (physical) {
        expect(speed).toBe(0);
        expect(kind).not.toBe(0);
        stationary++;
      }
      continue;
    }
    count++;
    if (!hit.timeOfImpact) atStart++;
    const err = (a: number[], i: number) => Math.max(...a.map((v, j) => Math.abs(v - row[i + j]!)));
    clock = Math.max(clock, Math.abs(seconds - hit.timeOfImpact));
    point = Math.max(point, err(hit.localPointA, 9), err(hit.localPointB, 12));
    normal = Math.max(normal, err(hit.localNormalA, 15), err(hit.localNormalB, 18));
  }
  expect({ count, atStart, stationary }).toEqual({ count: 216, atStart: 120, stationary: 24 });
  expect(clock).toBeLessThan(0.000137);
  expect(point).toBeLessThan(0.00879);
  expect(normal).toBeLessThan(0.000366);
});

const ball = { type: 'circle' as const, radius: 0.5 };
it('reports independent world translation and unrounded local points when the world shift is large', () => {
  const far = 2 ** 53;
  const a = { shape: ball, position: [far, 0], velocity: [4, 0] };
  const b = { shape: ball, position: [far + 8, 0], velocity: [2, 0] };
  const options = { maxTimeOfImpact: 3.5, cache: createSimplexCache() };
  const hit = castShapePair(a, b, options)!;
  expect(hit.timeOfImpact).toBe(3.5);
  expect(hit.localPointA[0]).toBe(0.5);
  expect(hit.localPointB[0]).toBe(-0.5);
  expect(hit.localNormalA[0]).toBe(1);
  expect(hit.localNormalB[0]).toBe(-1);
  expect(castShapePair(a, b, { ...options, maxTimeOfImpact: 3.49 })).toBeUndefined();
  const reversed = castShapePair(b, a, options)!;
  expect(reversed.timeOfImpact).toBe(3.5);
  expect(reversed.localPointB[0]).toBe(0.5);
  const small = castShapePair({ ...a, position: [0, 0] }, { ...b, position: [8, 0] }, options)!;
  expect(small.pointA).toEqual([14.5, 0]);
  expect(small.pointB).toEqual([14.5, 0]);
});

it('selects separating or approaching initial contacts and finds a later return after a reversal', () => {
  const a = { shape: ball, position: [0, 0] };
  const b = { shape: ball, position: [0.75, 0] };
  expect(castShapePair(a, b, { maxTimeOfImpact: 0 })!.initialOverlap).toBe(true);
  expect(castShapePair(a, b, { convention: 'rapier' })!.localNormalA[0]).toBe(0.75);
  expect(castShapePair(a, b, { convention: 'rapier' })!.normal[0]).toBe(1);
  const release = { stopAtPenetration: false };
  expect(timeOfImpact(a, b, release)).toBeUndefined();
  expect(timeOfImpact({ ...a, displacement: [-1, 0] }, b, release)).toBeUndefined();
  expect(timeOfImpact({ ...a, displacement: [1, 0] }, b, release)!.fraction).toBe(0);
  expect(
    timeOfImpact({ ...a, displacement: [-1, 0] }, b, { ...release, linearSlop: 0.005 })
  ).toBeUndefined();
  const turn = {
    linearWaypoints: [
      { fraction: 0.5, offset: [-1, 0] },
      { fraction: 1, offset: [1, 0] },
    ],
  };
  const hit = timeOfImpact({ ...a, trajectory: turn }, { ...b, position: [1, 0] }, release);
  expect(hit?.fraction).toBeCloseTo(0.75, 7);
});

it('validates units and options before publishing a cache', () => {
  const a = { shape: ball },
    b = { shape: ball, position: [3, 0] };
  const cache = createSimplexCache();
  const before = cache.stats;
  for (const invalid of [
    { maxTimeOfImpact: -1 },
    { maxTimeOfImpact: Infinity },
    { targetDistance: NaN },
    { stopAtPenetration: null },
    { convention: 'unknown' },
  ]) {
    expect(() => castShapePair(a, b, { ...invalid, cache } as PairCastOptions)).toThrow();
  }
  expect(() => castShapePair({ ...a, velocity: [1] }, b, { cache })).toThrow();
  expect(cache.stats).toBe(before);
  expect(cache.count).toBe(0);
});
