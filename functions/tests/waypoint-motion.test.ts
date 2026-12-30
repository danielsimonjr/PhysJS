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
  type MotionWaypoint,
  type ShapeMotion,
} from '../src/index';

const samples = readFileSync(new URL('./fixtures/rapier-waypoints.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1);

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const axial = (x: number, y: number, z: number) => (dims === 2 ? [z] : [x, y, z]);
  const ball = (radius: number) =>
    dims === 2 ? { type: 'circle' as const, radius } : { type: 'sphere' as const, radius };
  const knot = (fraction: number, offset: number[]): MotionWaypoint => ({ fraction, offset });
  const trajectory = {
    linearWaypoints: [
      knot(0.13, v(0, 0.7)),
      knot(0.32, v(0.61, 0.7, 0.2)),
      knot(0.53, v(0.51, -0.65, -0.13)),
      knot(0.64, v(0.51, -0.65, -0.13)),
      knot(0.9, v(-0.17, 0.36, 0.12)),
      knot(1, v(0, 0)),
    ],
    angularWaypoints: [
      knot(0.18, axial(0.54, -0.39, 0.71)),
      knot(0.3, axial(-0.73, 0.6, -1.24)),
      knot(0.59, axial(-0.73, 0.6, -1.24)),
      knot(0.82, axial(0.3, -0.7, 1.9)),
      knot(1, axial(0, 0, 0)),
    ],
  };
  const otherPath = {
    linearWaypoints: [
      knot(0.3, v(0.26, 0)),
      knot(0.44, v(0, 0.3, 0.16)),
      knot(0.55, v(0, -0.17, 0.06)),
      knot(0.7, v(-0.24, 0.2, -0.1)),
      knot(1, v(0.46, 0)),
    ],
  };

  it(
    'compares ' + dims + 'D strokes, holds and changing rotation axes against Rapier',
    () => {
      const shape =
        dims === 2
          ? { type: 'rectangle' as const, halfExtents: v(0.32, 0.085) }
          : { type: 'box' as const, halfExtents: v(0.32, 0.085, 0.25) };
      const position = v(-1.4, 0),
        displacement = v(3, 0);
      const options = { trajectory, angularDisplacement: axial(0, 0, 0.5) };
      const moving = { shape, position, displacement, ...options };
      let rows = 0,
        hits = 0,
        worst = 0;
      for (const row of samples) {
        const [d, id, reference] = row.split(',');
        if (Number(d) !== dims) continue;
        rows++;
        const group = Math.floor(Number(id) / 12),
          lane = Number(id) % 12;
        const target = {
          shape: ball(0.14),
          position: v(-0.95 + 0.39 * group, 0.19 * lane - 1, -0.03),
        };
        const other: ShapeMotion = group % 2 ? { ...target, trajectory: otherPath } : target;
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
        const left = { shape, ...sampleShapeMotion(moving, t) };
        const right = { shape: target.shape, ...sampleShapeMotion(other, t) };
        expect(hit.initialOverlap).toBe(reference === '0');
        if (hit.initialOverlap) {
          expect(t).toBe(0);
          expect(shapeDistance(left, right).separation).toBeCloseTo(-0.01, 9);
          continue;
        }
        expect(Math.abs(shapeDistance(left, right).separation)).toBeLessThan(1e-7);
        expect(timeOfImpact(other, moving)!.fraction).toBeCloseTo(t, 7);
        expect(timeOfImpact(moving, other, { maxFraction: t - 0.0001 })).toBeUndefined();
      }
      expect(rows).toBe(72);
      expect(hits).toBe(dims === 2 ? 35 : 37);
      expect(worst).toBeLessThan(dims === 2 ? 3.71e-8 : 4.14e-8);
    },
    30000
  );

  it(
    'uses exact prefix distance through ' + dims + 'D reversals and tests contact at a knot',
    () => {
      const shape = ball(0.1),
        position = v(0, 0),
        target = { shape, position: v(1.2, 0) };
      const path = {
        linearWaypoints: [
          knot(0.2, v(-2, 0)),
          knot(0.7, v(-2, 0)),
          knot(0.85, v(1, 0)),
          knot(1, v(-2, 0)),
        ],
      };
      const motion = { shape, position, trajectory: path };
      const hit = timeOfImpact(motion, target)!;
      expect(hit.fraction).toBeCloseTo(0.85, 8);
      expect(timeOfImpact(motion, target, { maxFraction: 0.849 })).toBeUndefined();
      expect(sampleShapeMotion(motion, 0.85).position).toEqual(v(1, 0));
      const world = createWorld({ dims });
      addCollider(world, addBody(world, { type: 'static', position: target.position }), {
        shape,
        density: 1,
      });
      const cast = createQueryIndex(world).shapeCast(shape, position, v(0, 0), {
        trajectory: path,
      })!;
      expect(cast.distance).toBeCloseTo(5, 8);
      expect(cast.initialOverlap).toBeFalse();
      expect(timeOfImpact(motion, target, { targetDistance: 0.1 })!.fraction).toBeCloseTo(0.845, 8);
    }
  );

  it('keeps sliding through ' + dims + 'D speed jumps and stops when the path turns inward', () => {
    const world = createWorld({ dims });
    addCollider(world, addBody(world, { type: 'static', position: v(0, 0) }), {
      shape: { type: dims === 2 ? 'halfSpace2d' : 'halfSpace', normal: v(0, 1) },
      density: 1,
    });
    const cast = (y: number) =>
      shapeCast(world, ball(0.1), v(0, 0.1), v(0, 0), {
        slide: true,
        trajectory: { linearWaypoints: [knot(0.2, v(1, 0)), knot(0.6, v(2, 0)), knot(1, v(2, y))] },
      });
    expect(cast(0.5)).toBeUndefined();
    expect(cast(-0.5)?.fraction).toBeCloseTo(0.6, 9);
  });

  it(
    'combines an angular profile with a ' +
      dims +
      'D waypoint reversal after a long stationary period',
    () => {
      const shape = ball(0.1);
      const path = {
        linearWaypoints: [knot(0.8, v(0, 0)), knot(0.801, v(3, 0)), knot(1, v(0, 0))],
        angular: {
          maxSpeed: 2,
          maxAcceleration: 2,
          sample: (t: number) => ({ offset: axial(0, 0, t * t), derivative: axial(0, 0, 2 * t) }),
        },
      };
      const hit = timeOfImpact({ shape, trajectory: path }, { shape, position: v(1.7, 0) });
      expect(hit!.fraction).toBeCloseTo(0.8005, 10);
    }
  );

  it('limits ' + dims + 'D half-space advancement to each outgoing angular rate', () => {
    const shape = ball(0.1),
      target = { shape, position: v(0, 1) };
    const orbit = {
      angularWaypoints: [
        knot(0.6, axial(0, 0, 0)),
        knot(0.60001, axial(0, 0, Math.PI)),
        knot(1, axial(0, 0, Math.PI)),
      ],
    };
    const plane: ShapeMotion = {
      shape: { type: dims === 2 ? 'halfSpace2d' : 'halfSpace', normal: v(0, 1) },
      trajectory: orbit,
    };
    expect(timeOfImpact(plane, target)!.fraction).toBeCloseTo(
      0.6 + (1e-5 * Math.acos(0.1)) / Math.PI,
      10
    );
    const revolving = { shape, position: v(1, 0), pivot: v(0, 0), trajectory: orbit };
    expect(timeOfImpact(target, revolving)!.fraction).toBeCloseTo(
      0.6 + 1e-5 * (0.5 - (2 * Math.asin(0.1)) / Math.PI),
      10
    );
  });
}

it('rejects malformed waypoint channels before modifying a caller cache', () => {
  const shape = { type: 'rectangle' as const, halfExtents: [0.1, 0.1] };
  const target = { shape, position: [1, 0] };
  const cache = createSimplexCache();
  timeOfImpact({ shape, displacement: [2, 0] }, target, { cache });
  const prior = cache.stats;
  const last = { fraction: 1, offset: [0, 0] },
    mid = { fraction: 0.5, offset: [1, 0] };
  const linear = {
    maxSpeed: 0,
    maxAcceleration: 0,
    sample: () => ({ offset: [0, 0], derivative: [0, 0] }),
  };
  for (const trajectory of [
    { linear, linearWaypoints: [last] },
    { angularWaypoints: [last] },
    ...[
      null,
      {},
      [],
      [null],
      [mid],
      [mid, mid, last],
      [last, mid],
      [{ ...last, fraction: 0 }, last],
      [{ ...mid, fraction: Number.MIN_VALUE }, last],
      [{ ...last, extra: 1 }],
      [{ ...last, offset: [Infinity, 0] }],
    ].map((linearWaypoints) => ({ linearWaypoints })),
  ]) {
    expect(() =>
      timeOfImpact({ shape, trajectory: trajectory as MotionTrajectory }, target, { cache })
    ).toThrow();
    expect(cache.stats).toEqual(prior);
  }
});
