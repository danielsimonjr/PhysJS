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
  timeOfImpact,
  shapeDistance,
  type MotionTangents,
  type ShapeMotion,
} from '../src/index';

const samples = readFileSync(new URL('./fixtures/rapier-cubic.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1);
for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const axial = (x: number, y: number, z: number) => (dims === 2 ? [z] : [x, y, z]);
  const ball = (radius: number) =>
    dims === 2 ? { type: 'circle' as const, radius } : { type: 'sphere' as const, radius };

  it('reproduces Rapier ' + dims + 'D overlaps on cubic translation and rotation paths', () => {
    const cache = createSimplexCache();
    let worst = 0,
      hits = 0;
    for (const row of samples) {
      const [dimension, caseNumber, reference] = row.split(',');
      if (Number(dimension) !== dims) continue;
      const i = Number(caseNumber),
        lane = i % 8,
        group = Math.floor(i / 8);
      const position = v(-1.8, 0.1, 0.03);
      const displacement = v(group === 1 ? 0 : 3.5, 0.1, -0.08);
      const options = {
        angularDisplacement: axial(0.7, -0.9, 0.6 + group * 0.32),
        tangents: {
          linear: [
            v(group === 1 ? 8 : 1, 1.8 - 1.1 * group, 0.4),
            v(group === 1 ? -8 : 5, -1.6 - 0.4 * group, -0.5),
          ],
          angular: [axial(3, 2, -0.1), axial(1, -2, 2.5)],
        },
      } as const;
      const shape =
        dims === 2
          ? { type: 'rectangle' as const, halfExtents: v(0.4, 0.09) }
          : { type: 'box' as const, halfExtents: v(0.4, 0.09, 0.24) };
      const moving = { shape, position, displacement, ...options };
      const other = {
        position: v(-0.4 + 0.16 * group, -0.94 + lane * 0.27, 0.06 * group - 0.1),
        shape: ball(0.22),
      };
      const hit = timeOfImpact(moving, other, { cache });
      expect(!!hit, row).toBe(reference !== 'miss');
      const world = createWorld({ dims });
      addCollider(world, addBody(world, { type: 'static', position: other.position }), {
        shape: other.shape,
        density: 1,
      });
      const cast = shapeCast(world, shape, position, displacement, options);
      expect(createQueryIndex(world).shapeCast(shape, position, displacement, options)).toEqual(
        cast
      );
      expect(!!cast).toBe(!!hit);
      if (!hit) continue;
      ++hits;
      worst = Math.max(worst, Math.abs(Number(reference) - hit.fraction));
      expect(cast!.fraction).toBeCloseTo(hit.fraction, 7);
      const pose = sampleShapeMotion(moving, hit.fraction);
      expect(Math.abs(shapeDistance({ shape, ...pose }, other).separation)).toBeLessThan(1e-7);
      expect(timeOfImpact(other, moving)!.fraction).toBeCloseTo(hit.fraction, 7);
      expect(timeOfImpact(other, moving, { maxFraction: hit.fraction - 0.0001 })).toBeUndefined();
    }
    expect(hits).toBe(dims === 2 ? 22 : 25);
    expect(worst).toBeLessThan(7e-8);
  });

  it(
    'tracks an arch through a stationary target and integrates its pivot distance in ' + dims + 'D',
    () => {
      const world = createWorld({ dims });
      const shape = ball(0.25);
      const target = { shape, position: v(2, 1) };
      addCollider(world, addBody(world, { type: 'static', position: target.position }), {
        shape,
        density: 1,
      });
      const moving = {
        shape,
        displacement: v(4, 0),
        tangents: { linear: [v(4, 4), v(4, -4)] },
      } as const;
      const fraction = 0.5 - Math.sqrt((Math.sqrt(1.0625) - 1) / 2);
      expect(sampleShapeMotion(moving, 0.5).position).toEqual(v(2, 1));
      expect(timeOfImpact(moving, target)!.fraction).toBeCloseTo(fraction, 8);
      const cast = shapeCast(world, shape, v(0, 0), moving.displacement, {
        tangents: moving.tangents,
      })!;
      const primitive = (x: number) => x * Math.hypot(1, x) + Math.asinh(x);
      expect(cast.distance).toBeCloseTo(primitive(1) - primitive(1 - 2 * fraction), 8);
      expect(cast.fraction).toBeCloseTo(fraction, 8);
      expect(shapeCast(world, shape, v(0, 0), moving.displacement)).toBeUndefined();
    }
  );

  it(
    'includes an out-and-back trajectory with no net motion and a moving partner in ' + dims + 'D',
    () => {
      const shape = ball(0.1);
      const left = { shape, tangents: { linear: [v(4, 0), v(-4, 0)] } } as const;
      const right = {
        shape,
        position: v(2, 0),
        tangents: { linear: [v(-4, 0), v(4, 0)] },
      } as const;
      const t = (1 - Math.sqrt(0.1)) / 2;
      const hit = timeOfImpact(left, right)!;
      expect(hit.fraction).toBeCloseTo(t, 8);
      expect(sampleShapeMotion(left, 1).position).toEqual(v(0, 0));
      const world = createWorld({ dims });
      addCollider(world, addBody(world, { type: 'static', position: v(1, 0) }), {
        shape,
        density: 1,
      });
      const cast = createQueryIndex(world).shapeCast(shape, v(0, 0), v(0, 0), {
        tangents: left.tangents,
      })!;
      expect(cast.distance).toBeCloseTo(0.8, 8);
      expect(cast.fraction).toBeCloseTo((1 - Math.sqrt(0.2)) / 2, 8);
    }
  );

  it(
    'rejects incomplete or ambiguous ' + dims + 'D derivatives without publishing the pair cache',
    () => {
      const cache = createSimplexCache();
      const start = { shape: ball(0.2) };
      const end = { ...start, position: v(2, 0) };
      timeOfImpact(start, end, { cache });
      const prior = cache.stats;
      for (const tangents of [
        null,
        { x: 1 },
        { linear: [v(1, 0)] },
        { angular: [[], []] },
        { linear: [v(1, Infinity), v(1, 0)] },
        { linear: [v(1e308, 0), v(1e308, 0)] },
      ]) {
        expect(() =>
          timeOfImpact({ ...start, tangents: tangents as MotionTangents }, end, { cache })
        ).toThrow();
        expect(cache.stats).toBe(prior);
      }
      const motion: ShapeMotion = {
        ...start,
        tangents: { linear: [v(1, 0), v(2, 0)] },
        endRotation: dims === 2 ? [0] : [1, 0, 0, 0],
      };
      expect(() => sampleShapeMotion(motion, 0.25)).toThrow('endRotation');
      const world = createWorld({ dims });
      expect(() =>
        shapeCast(world, start.shape, v(0, 0), v(1, 0), {
          tangents: motion.tangents!,
          canEncroach: true,
          linearSlop: 0.005,
        })
      ).toThrow('canEncroach');
    }
  );
  it('turns about an offset pivot and returns before the endpoint in ' + dims + 'D', () => {
    const shape = ball(0.1);
    const origin = v(1, 0);
    const options = {
      pivot: v(0, 0),
      tangents: { angular: [axial(0, 0, 2 * Math.PI), axial(0, 0, -2 * Math.PI)] },
    } as const;
    const moving = { shape, position: origin, ...options };
    const target = { shape, position: v(0, 1) };
    // The chord to the target equals the diameter of the ball.
    const theta = Math.PI / 2 - 2 * Math.asin(0.1);
    const fraction = 0.5 * (1 - Math.sqrt(1 - (2 * theta) / Math.PI));
    expect(timeOfImpact(moving, target)!.fraction).toBeCloseTo(fraction, 8);
    expect(sampleShapeMotion(moving, 1).position).toEqual(origin);
    const world = createWorld({ dims });
    addCollider(world, addBody(world, { type: 'static', position: target.position }), {
      shape,
      density: 1,
    });
    const indexed = createQueryIndex(world).shapeCast(shape, origin, v(0, 0), options)!;
    expect(indexed.fraction).toBeCloseTo(fraction, 8);
    expect(indexed.distance).toBe(0);
  });
  it('casts both ways against a moving half-space in ' + dims + 'D', () => {
    const plane: ShapeMotion = {
      shape: { type: dims === 2 ? 'halfSpace2d' : 'halfSpace', normal: v(0, 1) },
      tangents: { linear: [v(0, 4), v(0, -4)] },
    };
    const target = { shape: ball(0.125), position: v(0, 0.875) };
    for (const [a, b] of [
      [plane, target],
      [target, plane],
    ] as const) {
      expect(timeOfImpact(a, b)!.fraction).toBeCloseTo(0.25, 8);
      expect(timeOfImpact(a, b, { maxFraction: 0.24 })).toBeUndefined();
    }
  });
}
