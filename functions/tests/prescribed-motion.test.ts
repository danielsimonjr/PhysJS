import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  createQueryIndex,
  createSimplexCache,
  createWorld,
  sampleShapeMotion,
  shapeCast,
  shapeDistance,
  timeOfImpact,
  type MotionTrajectory,
  type ShapeMotion,
} from '../src/index';

const samples = readFileSync(new URL('./fixtures/rapier-prescribed.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1);
for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const axial = (x: number, y: number, z: number) => (dims === 2 ? [z] : [x, y, z]);
  const ball = (radius: number) =>
    dims === 2 ? { type: 'circle' as const, radius } : { type: 'sphere' as const, radius };

  it(
    'replays oscillating Rapier ' + dims + 'D poses and independently moving partners',
    () => {
      let worst = 0,
        hits = 0,
        rows = 0;
      for (const row of samples) {
        const [dimension, caseNumber, reference] = row.split(',');
        if (Number(dimension) !== dims) continue;
        ++rows;
        const i = Number(caseNumber),
          lane = i % 10,
          group = Math.floor(i / 10);
        const w = (1 + group) * Math.PI;
        const shape =
          dims === 2
            ? { type: 'rectangle' as const, halfExtents: v(0.32, 0.085) }
            : { type: 'box' as const, halfExtents: v(0.32, 0.085, 0.25) };
        const position = v(-1.4, 0),
          displacement = v(3, 0);
        const trajectory: MotionTrajectory = {
          linear: {
            maxSpeed: 0.64 * w,
            maxAcceleration: 0.64 * w * w,
            sample(t) {
              return {
                offset: v(0, 0.64 * Math.sin(w * t), 0.19 * (Math.cos(w * t) - 1)),
                derivative: v(0, 0.64 * w * Math.cos(w * t), -0.19 * w * Math.sin(w * t)),
              };
            },
          },
          angular: {
            maxSpeed: Math.hypot(1.5, 1.65, 6.02),
            maxAcceleration: Math.hypot(7.5, 4.95, 42.14),
            sample(t) {
              return {
                offset: axial(
                  0.3 * (Math.cos(5 * t) - 1),
                  0.55 * Math.sin(3 * t),
                  0.86 * Math.sin(7 * t)
                ),
                derivative: axial(
                  -1.5 * Math.sin(5 * t),
                  1.65 * Math.cos(3 * t),
                  6.02 * Math.cos(7 * t)
                ),
              };
            },
          },
        };
        const options = { trajectory, angularDisplacement: axial(0, 0, 0.31) };
        const moving = { position, displacement, shape, ...options };
        const target = {
          shape: ball(0.14),
          position: v(-0.63 + 0.23 * group, 0.225 * lane - 1, -0.1),
        };
        const other: ShapeMotion =
          group % 2
            ? {
                ...target,
                trajectory: {
                  linear: {
                    maxSpeed: 1.56,
                    maxAcceleration: 9.36,
                    sample(t) {
                      return {
                        offset: v(0, 0.26 * Math.sin(6 * t)),
                        derivative: v(0, 1.56 * Math.cos(6 * t)),
                      };
                    },
                  },
                },
              }
            : target;
        const hit = timeOfImpact(moving, other);
        expect(!!hit, row).toBe(reference !== 'miss');
        if (!other.trajectory) {
          const world = createWorld({ dims });
          addCollider(world, addBody(world, { type: 'static', position: target.position }), {
            shape: target.shape,
            density: 1,
          });
          const cast = shapeCast(world, shape, position, displacement, options);
          expect(createQueryIndex(world).shapeCast(shape, position, displacement, options)).toEqual(
            cast
          );
          expect(!!cast).toBe(!!hit);
          if (hit) expect(cast!.fraction).toBeCloseTo(hit.fraction, 7);
        }
        if (!hit) continue;
        hits++;
        const t = hit.fraction;
        worst = Math.max(worst, Math.abs(t - Number(reference)));
        const left = { shape, ...sampleShapeMotion(moving, t) },
          right = { shape: target.shape, ...sampleShapeMotion(other, t) };
        expect(Math.abs(shapeDistance(left, right).separation)).toBeLessThan(1e-7);
        expect(timeOfImpact(other, moving)!.fraction).toBeCloseTo(t, 7);
        expect(timeOfImpact(moving, other, { maxFraction: t - 0.0001 })).toBeUndefined();
      }
      expect(rows).toBe(60);
      expect(hits).toBe(dims === 2 ? 40 : 38);
      expect(worst).toBeLessThan(4e-8);
    },
    30000
  );

  it(
    'detects a ' + dims + 'D loop outside the endpoint AABB and measures arc length to contact',
    () => {
      const w = 2 * Math.PI;
      const trajectory: MotionTrajectory = {
        linear: {
          maxSpeed: w,
          maxAcceleration: w * w,
          sample(t) {
            return {
              offset: v(Math.cos(w * t) - 1, Math.sin(w * t)),
              derivative: v(-w * Math.sin(w * t), w * Math.cos(w * t)),
            };
          },
        },
      };
      const shape = ball(0.1),
        origin = v(1, 0),
        displacement = v(0, 0);
      const obstacle = { shape, position: v(-1, 0) };
      const moving = { shape, position: origin, trajectory };
      const world = createWorld({ dims });
      addCollider(world, addBody(world, { type: 'static', position: obstacle.position }), {
        shape,
        density: 1,
      });
      const distance = Math.PI - 2 * Math.asin(0.1);
      const cast = createQueryIndex(world).shapeCast(shape, origin, displacement, { trajectory })!;
      expect(cast.distance).toBeCloseTo(distance, 8);
      expect(cast.fraction).toBeCloseTo(distance / w, 8);
      const early = timeOfImpact(moving, obstacle, { targetDistance: 0.1 })!;
      expect(early.fraction).toBeCloseTo((Math.PI - 2 * Math.asin(0.15)) / w, 8);
      expect(sampleShapeMotion(moving, 1).position[0]).toBeCloseTo(1, 12);
    }
  );

  it(
    'applies prescribed ' +
      dims +
      'D angles around an offset pivot and captures a rotating half-space',
    () => {
      const w = Math.PI / 2;
      const trajectory: MotionTrajectory = {
        angular: {
          maxSpeed: w * w,
          maxAcceleration: w ** 3,
          sample(t) {
            return {
              offset: axial(0, 0, w * Math.sin(w * t)),
              derivative: axial(0, 0, w * w * Math.cos(w * t)),
            };
          },
        },
      };
      const shape = ball(0.1);
      const orbit = { shape, position: v(1, 0), pivot: v(0, 0), trajectory };
      const target = { shape, position: v(0, 1) };
      const angle = w - 2 * Math.asin(0.1);
      expect(timeOfImpact(orbit, target)!.fraction).toBeCloseTo(Math.asin(angle / w) / w, 8);
      expect(sampleShapeMotion(orbit, 1).position[1]).toBeCloseTo(1, 12);
      const plane: ShapeMotion = {
        shape: { type: dims === 2 ? 'halfSpace2d' : 'halfSpace', normal: v(0, 1) },
        trajectory,
      };
      // The initial clearance of one metre projects to cos(theta) after rotation.
      const crossing = Math.asin(Math.acos(0.1) / w) / w;
      expect(timeOfImpact(plane, target)!.fraction).toBeCloseTo(crossing, 8);
      expect(timeOfImpact(target, plane)!.fraction).toBeCloseTo(crossing, 8);
    }
  );
}

it('rejects ambiguous or invalid profiles and leaves the last cache untouched after a callback failure', () => {
  const shape = { type: 'rectangle' as const, halfExtents: [0.1, 0.1] };
  const base = { shape, displacement: [4, 0] },
    other = { shape, position: [2, 0] };
  const cache = createSimplexCache();
  timeOfImpact(base, other, { cache });
  const prior = cache.stats;
  const profile = {
    maxSpeed: 1,
    maxAcceleration: 1,
    sample: () => ({ offset: [0, 0], derivative: [0, 0] }),
  };
  for (const trajectory of [
    null,
    {},
    { bad: profile },
    { linear: null },
    { linear: {} },
    { angular: profile },
    { linear: { ...profile, maxSpeed: Infinity } },
    { linear: { ...profile, maxAcceleration: -1 } },
    { linear: { ...profile, sample: () => ({ offset: [1, 0], derivative: [0, 0] }) } },
    { linear: { ...profile, sample: () => ({ offset: [0, 0], derivative: [NaN, 0] }) } },
    { linear: { ...profile, sample: () => ({ offset: [0, 0], derivative: [0, 2] }) } },
    { linear: { ...profile, sample: (t: number) => ({ offset: [t, 0], derivative: [0, 0] }) } },
  ]) {
    expect(() =>
      timeOfImpact({ ...base, trajectory: trajectory as MotionTrajectory }, other, { cache })
    ).toThrow();
  }
  const trajectory = { linear: profile };
  expect(() => timeOfImpact({ ...base, trajectory, tangents: {} }, other)).toThrow();
  expect(() => timeOfImpact({ ...base, trajectory, endRotation: [1] }, other)).toThrow();
  const world = createWorld({ dims: 2 });
  expect(() =>
    shapeCast(world, shape, [0, 0], [0, 0], { trajectory, linearSlop: 0.005, canEncroach: true })
  ).toThrow();
  const failure = {
    linear: {
      ...profile,
      sample(t: number) {
        if (t > 0 && t < 1) throw new Error('motion interrupted');
        return profile.sample();
      },
    },
  };
  expect(() => timeOfImpact({ ...base, trajectory: failure }, other, { cache })).toThrow(
    'motion interrupted'
  );
  expect(cache.stats).toEqual(prior);
});
