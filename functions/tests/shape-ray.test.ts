import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createWorld,
  addBody,
  addCollider,
  createQueryIndex,
  castRayOnShape,
  raycast,
  raycastAll,
  checksum,
  type ShapeDescriptor,
  type ShapePose,
} from '../src/index';

const rows = readFileSync(new URL('./fixtures/rapier-rays.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(','));

for (const dims of [2, 3] as const)
  for (const key of ['box', 'ball', 'capsule'])
    it(
      'matches Rapier ' +
        dims +
        'D ' +
        key +
        ' time parameters and normals in local and transformed poses',
      () => {
        for (const rotated of [0, 1]) {
          const shape: ShapeDescriptor =
            key === 'box'
              ? dims === 2
                ? { type: 'rectangle', halfExtents: [1, 0.75] }
                : { type: 'box', halfExtents: [1, 0.75, 0.5] }
              : key === 'ball'
                ? { type: dims === 2 ? 'circle' : 'sphere', radius: 1 }
                : { type: dims === 2 ? 'capsule2d' : 'capsule', halfHeight: 0.5, radius: 0.5 };
          const theta = rotated * 0.714;
          const position = rotated ? [2, -1, 1.5].slice(0, dims) : new Array(dims).fill(0);
          const rotation = dims === 2 ? [theta] : [Math.cos(theta / 2), 0, Math.sin(theta / 2), 0];
          const target = { shape, position, rotation };
          const w = createWorld({ dims });
          const body = addBody(w, { type: 'static', position, rotation });
          const collider = addCollider(w, body, { shape, density: 1 });
          const index = createQueryIndex(w);
          const initial = checksum(w);
          const samples = rows.filter(
            (row) => Number(row[0]) === dims && row[1] === key && Number(row[2]) === rotated
          );
          expect(samples.length).toBe(dims * 12);
          for (const row of samples) {
            const o = row.slice(6, 6 + dims).map(Number),
              d = row.slice(9, 9 + dims).map(Number);
            const speed = Math.hypot(...d);
            const max = Number(row[12]);
            const options = {
              rayConvention: 'rapier',
              solid: Boolean(Number(row[13])),
              features: true,
            } as const;
            const hit = castRayOnShape(target, o, d, max, options);
            const nearest = raycast(w, o, d, speed * max, options);
            expect(index.raycast(o, d, speed * max, options)).toEqual(nearest);
            expect(raycastAll(w, o, d, speed * max, options)).toEqual(nearest ? [nearest] : []);
            if (!row[14]) {
              expect(hit).toBeUndefined();
              expect(nearest).toBeUndefined();
              continue;
            }
            expect(nearest?.collider).toBe(collider);
            expect(nearest!.feature).toEqual(hit!.feature);
            expect(row[18]).toBe('Face');
            expect(hit!.feature).toEqual({ type: 'face', id: Number(row[19]) });
            expect(Math.abs(hit!.timeOfImpact - Number(row[14]))).toBeLessThan(5e-7);
            expect(hit!.distance).toBeCloseTo(hit!.timeOfImpact * speed, 12);
            expect(nearest!.distance).toBeCloseTo(hit!.distance, 12);
            for (let k = 0; k < 3; k++) {
              expect(Math.abs(hit!.normal[k]! - Number(row[15 + k]))).toBeLessThan(7e-7);
              expect(nearest!.normal[k]).toBeCloseTo(hit!.normal[k]!, 12);
              expect(hit!.point[k]).toBeCloseTo((o[k] ?? 0) + hit!.timeOfImpact * (d[k] ?? 0), 12);
            }
          }
          expect(checksum(w)).toBe(initial);
        }
      }
    );

it('uses inclusive parameter limits, including zero, and rejects malformed rays', () => {
  const shape: ShapePose = { shape: { type: 'circle', radius: 1 }, position: [4, 0] };
  expect(castRayOnShape(shape, [0, 0], [6, 0], 0.5)?.timeOfImpact).toBe(0.5);
  expect(castRayOnShape(shape, [0, 0], [6, 0], 0.4999999999)).toBeUndefined();
  expect(castRayOnShape(shape, [3.5, 0], [2, 0], 0)?.timeOfImpact).toBe(0);
  expect(castRayOnShape(shape, [3.5, 0], [2, 0], 0, { solid: false })).toBeUndefined();
  expect(castRayOnShape(shape, [3.5, 0], [2, 0], 1, { features: true })?.feature).toBeUndefined();
  expect(castRayOnShape(shape, [0, 0], [1e-200, 0])!.timeOfImpact).toBe(3e200);
  expect(castRayOnShape(shape, [0, 0], [1e200, 0])!.timeOfImpact).toBe(3e-200);
  for (const d of [[1], [0, 0], [NaN, 0], [0, Infinity], [1, 2, 0]])
    expect(() => castRayOnShape(shape, [0, 0], d)).toThrow();
  for (const max of [NaN, -1, -Infinity])
    expect(() => castRayOnShape(shape, [0, 0], [1, 0], max)).toThrow('maxTimeOfImpact');
  expect(() => castRayOnShape(shape, [0, 0], [1, 0], 1, { features: 1 as never })).toThrow(
    'features'
  );
  expect(() =>
    raycast(createWorld({ dims: 2 }), [0, 0], [1, 0], 1, { rayConvention: 'none' as never })
  ).toThrow('rayConvention');
});

it('identifies the first forward exit face from an interior origin and caps hollow halfspaces', () => {
  const box: ShapePose = { shape: { type: 'rectangle', halfExtents: [1, 0.75] } };
  const hit = castRayOnShape(box, [-0.9, 0], [1, 0.5], 0, {
    features: true,
    rayConvention: 'rapier',
  })!;
  expect(hit.feature).toEqual({ type: 'face', id: 4 });
  expect(hit.normal).toEqual([0, 0, 0]);
  const plane: ShapePose = { shape: { type: 'halfSpace2d', normal: [0, 1] }, position: [0, 2] };
  expect(castRayOnShape(plane, [0, 0], [0, 4], 0.5, { solid: false })?.timeOfImpact).toBe(0.5);
  expect(castRayOnShape(plane, [0, 0], [0, -1], 1, { solid: false })).toBeUndefined();
});
