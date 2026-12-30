import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  createQueryIndex,
  createSimplexCache,
  createWasmStepper,
  createWorld,
  getPosition,
  getRotation,
  replayBoxRecording,
  sampleShapeMotion,
  shapeCast,
  shapeDistance,
  step,
  timeOfImpact,
  type ShapeDescriptor,
  type ShapeMotion,
} from '../src/index';
import reference from './fixtures/box-rotation.json';

const linearSlop = 0.005;
function close(actual: readonly number[], expected: readonly number[], tol: number) {
  expect(actual.length).toBe(expected.length);
  actual.forEach((x, i) => expect(Math.abs(x - expected[i]!)).toBeLessThan(tol));
}

for (const dims of [2, 3] as const) {
  const name = dims === 2 ? 'Box2D 3.2.0' : 'Box3D 0.1.0';
  const native = reference[name];
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const rot = (a: number) => (dims === 2 ? [a] : [Math.cos(a / 2), 0, 0, Math.sin(a / 2)]);
  const spin = (a: number) => (dims === 2 ? [a] : [0, 0, a]);
  const ball = (radius: number): ShapeDescriptor => ({
    type: dims === 2 ? 'circle' : 'sphere',
    radius,
  });
  const box: ShapeDescriptor = {
    type: dims === 2 ? 'rectangle' : 'box',
    halfExtents: v(0.05, 1.2, 0.35),
  };
  const cap: ShapeDescriptor = {
    type: dims === 2 ? 'capsule2d' : 'capsule',
    radius: 0.15,
    halfHeight: 1.2,
  };
  const sweep = { shape: cap, endRotation: rot(-Math.PI / 2) };
  const target = { shape: ball(0.2), position: v(1, 0) };

  it('samples a moving pivot and normalized endpoint rotations against ' + name, () => {
    const k = -Math.sin(0.95) / Math.sqrt(14);
    const q = dims === 2 ? [-2.1] : [-Math.cos(0.95), k, 2 * k, 3 * k];
    // Native local centre (-0.4,0.3,-0.5). PhysJS takes the world pivot at t=0.
    const c = Math.cos(0.32),
      s = Math.sin(0.32);
    const motion = {
      shape: ball(0.2),
      position: v(2 + 0.4 * c + 0.3 * s, 1 + 0.4 * s - 0.3 * c, -0.25),
      pivot: v(2, 1, -0.75),
      displacement: v(1.25, -2.5, 1.25),
      rotation: rot(0.32),
      endRotation: q,
    };
    for (const row of native.pose) {
      const result = sampleShapeMotion(motion, row[0]!);
      close(result.position, row.slice(1, 1 + dims), 4e-7);
      // Box3D flips the initial quaternion. Both signs describe the same orientation.
      close(
        result.rotation,
        row.slice(1 + dims).map((x) => (dims === 2 ? x : -x)),
        3e-7
      );
      if (dims === 3) {
        const equivalent = sampleShapeMotion(
          { ...motion, endRotation: q.map((x) => -1e90 * x) },
          row[0]!
        );
        close(equivalent.position, result.position, 1e-12);
        close(equivalent.rotation, result.rotation, 1e-12);
      }
    }
    const spinning = sampleShapeMotion({ shape: ball(0.25), angularDisplacement: spin(0.82) }, 0.5);
    close(spinning.rotation, rot(0.41), 1e-12);
  });

  it('compares angular impacts, translating pivots and the core target with ' + name, () => {
    const cache = createSimplexCache();
    for (const row of native.impact) {
      const i = row[0]!;
      let a: ShapeMotion = sweep,
        b: ShapeMotion = target;
      if (i === 2) {
        a = { ...a, position: v(0.23, -0.17), pivot: v(0, 0), displacement: v(0.15, 0) };
        b = { ...b, displacement: v(0, 0.18) };
      }
      if (i === 3) {
        a = { ...a, rotation: rot(0.17), endRotation: rot(-1.31) };
        b = { ...b, displacement: v(-0.15, 0.25) };
      }
      if (i >= 4) {
        a = { shape: i === 5 ? box : cap };
        b = {
          shape: i === 5 ? box : target.shape,
          position: v(i === 5 ? 1.1 : i === 6 ? 0.346 : 1, 0),
          displacement: v(i === 6 ? -1.346 : i === 7 ? -0.6541 : i === 8 ? -0.6535 : -2, 0),
        };
      }
      const maxFraction = i === 1 ? 0.65 : 1;
      const hit = timeOfImpact(a, b, { linearSlop, maxFraction, cache });
      expect(!!hit).toBe(row[1] === 3);
      if (!hit) continue;
      const reverse = timeOfImpact(b, a, { linearSlop, maxFraction })!;
      expect(hit.fraction).toBeCloseTo(reverse.fraction, 8);
      expect(Math.abs(hit.fraction - row[2]!)).toBeLessThan(i >= 4 ? 1e-7 : 7.2e-4);
      const normal = row.slice(3 + dims);
      close(hit.normal, normal, i >= 4 ? 1e-7 : 9e-4);
      const point = hit.pointA.map((x, j) => (x + hit.pointB[j]!) / 2);
      // The flat faces at index 5 allow any common tangent coordinate.
      if (i === 5) expect(point[0]).toBeCloseTo(row[3]!, 7);
      else close(point, row.slice(3, 3 + dims), i >= 4 ? 1e-7 : 4e-4);
      const gap = shapeDistance(
        { shape: a.shape, ...sampleShapeMotion(a, hit.fraction) },
        { shape: b.shape, ...sampleShapeMotion(b, hit.fraction) }
      );
      expect(gap.separation).toBeCloseTo(
        i === 5 ? 0.005 : i === 6 ? -0.004 : i === 7 ? -0.0041 : -0.005,
        8
      );
      if (i === 5) expect(cache.stats.warmStarts).toBeGreaterThan(0);
    }
  });

  it('uses the same angular path in pair, scene and indexed casts for ' + name, () => {
    const world = createWorld({ dims });
    const body = addBody(world, { type: 'static', position: target.position });
    addCollider(world, body, { shape: target.shape, density: 1 });
    const index = createQueryIndex(world);
    for (const options of [
      { endRotation: sweep.endRotation },
      { endRotation: sweep.endRotation, linearSlop },
    ]) {
      const cast = shapeCast(world, cap, v(0, 0), v(0, 0), options)!;
      const paired = timeOfImpact(sweep, target, options)!;
      const angle = Math.acos(options.linearSlop ? 0.345 : 0.35);
      const alpha = dims === 2 ? angle : angle / 2;
      const full = dims === 2 ? Math.PI / 2 : Math.PI / 4;
      const expected = Math.sin(alpha) / (Math.sin(alpha) + Math.sin(full - alpha));
      expect(cast.fraction).toBeCloseTo(expected, 8);
      expect(paired.fraction).toBeCloseTo(expected, 8);
      expect(index.shapeCast(cap, v(0, 0), v(0, 0), options)).toEqual(cast);
      close(
        cast.normal.slice(0, dims),
        paired.normal.map((x) => -x),
        1e-9
      );
    }
    expect(
      timeOfImpact({ shape: cap, angularDisplacement: spin(-Math.PI / 2) }, target)!.fraction
    ).toBeCloseTo(Math.acos(0.35) / (Math.PI / 2), 8);
  });

  it('matches ' + name + ' shape cast fractions including initial encroachment and misses', () => {
    const world = createWorld({ dims });
    const body = addBody(world, { type: 'static' });
    addCollider(world, body, { shape: ball(0.5), density: 1 });
    const index = createQueryIndex(world);
    const origins = [2, 0.746, 0.74, 0.74, 0.74, 0.74, 0.6, 2];
    for (const row of native.cast) {
      const i = row[0]!;
      const p = v(origins[i]!, 0);
      const move = i === 4 ? v(0, 1) : i === 5 ? v(1, 0) : i === 7 ? v(-1.255, 0) : v(-2, 0);
      const options = { linearSlop, canEncroach: i >= 3 && i <= 6 };
      const hit = shapeCast(world, ball(0.25), p, move, options);
      expect(!!hit).toBe(!!row[1]);
      expect(index.shapeCast(ball(0.25), p, move, options)).toEqual(hit);
      if (!hit) continue;
      expect(hit.fraction).toBeCloseTo(row[2]!, 7);
      if (hit.fraction) {
        close(hit.point.slice(0, dims), row.slice(3, 3 + dims), 1e-7);
        close(hit.normal.slice(0, dims), row.slice(3 + dims), 1e-7);
      } else {
        expect(hit.initialOverlap).toBe(true);
        expect(hit.normal[0]).toBeCloseTo(1, 10);
        expect((hit.point[0] + hit.shapePoint[0]) / 2).toBeCloseTo(row[3]!, 7);
      }
    }
    expect(shapeCast(world, ball(0.25), v(2, 0), v(-2, 0))!.fraction).toBe(0.625);
  });

  it('includes ' + name + ' positive zero-radius clearance in both broadphase paths', () => {
    const world = createWorld({ dims });
    const body = addBody(world, { type: 'static' });
    addCollider(world, body, { shape: box, density: 1 });
    const p = v(0.205, 0),
      move = v(-0.102, 0);
    const index = createQueryIndex(world);
    expect(shapeCast(world, box, p, move)).toBeUndefined();
    const hit = shapeCast(world, box, p, move, { linearSlop })!;
    expect(hit.fraction).toBeCloseTo(0.1 / 0.102, 8);
    expect(index.shapeCast(box, p, move, { linearSlop })).toEqual(hit);
  });

  it('clips a rotating ' + name + ' recorded bullet on the same path on both steppers', () => {
    const bytes = readFileSync(new URL('./fixtures/rotation.b' + dims + 'rec', import.meta.url));
    const [x, angle] = native.body[0]!;
    for (const advance of [step, createWasmStepper()]) {
      const r = replayBoxRecording(bytes, {
        advance,
        continuousResponse: 'deferred',
        useContactDefaults: true,
      });
      const mover = [...r.bodies.values()][1]!;
      const position = getPosition(r.world, mover);
      const q = getRotation(r.world, mover);
      const theta = dims === 2 ? q[0]! : 2 * Math.atan2(q[3]!, q[0]!);
      const f = position[0]! / 0.05;
      const end = dims === 2 ? 0.75 : 0.375;
      const turn = Math.atan2(-f * Math.sin(end), 1 - f + f * Math.cos(end));
      expect(theta).toBeCloseTo(dims === 2 ? turn : 2 * turn, 6);
      expect(Math.abs(position[0]! - x!)).toBeLessThan(5e-4);
      expect(Math.abs(theta - angle!)).toBeLessThan(1.2e-3);
      expect((0.915 - position[0]!) * Math.cos(theta) + 0.59 * Math.sin(theta)).toBeCloseTo(
        0.345,
        7
      );
    }
  });

  it(
    'bounds near-opposite ' + dims + 'D interpolation, concentric orbits and rotating planes',
    () => {
      const delta = Math.PI - 1e-5;
      const closing = { ...sweep, endRotation: rot(-delta) };
      const hit = timeOfImpact(closing, target)!;
      const angle = Math.acos(0.35);
      const k = dims === 2 ? 1 : 2;
      const first = Math.sin(angle / k) / (Math.sin(angle / k) + Math.sin((delta - angle) / k));
      expect(hit.fraction).toBeCloseTo(first, 8);
      const pose = sampleShapeMotion(closing, hit.fraction);
      expect(shapeDistance({ shape: cap, ...pose }, target).distance).toBeLessThan(2e-9);
      const orbit = {
        shape: ball(0.5),
        position: v(1.00001, 0),
        pivot: v(0, 0),
        endRotation: rot(delta),
      };
      expect(timeOfImpact(orbit, { shape: ball(0.5) })).toBeUndefined();
      const plane: ShapeDescriptor = {
        type: dims === 2 ? 'halfSpace2d' : 'halfSpace',
        normal: v(1, 0),
      };
      const wall = { shape: plane, endRotation: rot(Math.PI / 2) };
      const planeHit = timeOfImpact(wall, target)!;
      const theta = Math.acos(0.2);
      const fraction =
        Math.sin(theta / k) / (Math.sin(theta / k) + Math.sin((Math.PI / 2 - theta) / k));
      expect(planeHit.fraction).toBeCloseTo(fraction, 8);
      expect(timeOfImpact(target, wall)!.fraction).toBeCloseTo(fraction, 8);
    }
  );

  it('checks ' + dims + 'D interpolation and slop before traversal or cache mutation', () => {
    const cache = createSimplexCache();
    timeOfImpact(sweep, target, { cache });
    const stats = cache.stats;
    const both = { ...sweep, angularDisplacement: spin(0) };
    expect(() => sampleShapeMotion(both, 0)).toThrow(/endRotation/);
    expect(() => timeOfImpact(both, target, { cache })).toThrow(/endRotation/);
    expect(() => sampleShapeMotion(sweep, 1.01)).toThrow(/fraction/);
    for (const endRotation of [rot(0).map(() => NaN), [], dims === 2 ? [Math.PI] : [0, 0, 0, 0]]) {
      expect(() => timeOfImpact({ ...sweep, endRotation }, target, { cache })).toThrow();
    }
    const world = createWorld({ dims });
    const index = createQueryIndex(world);
    const cast = (options: Parameters<typeof index.shapeCast>[3]) =>
      index.shapeCast(cap, v(0, 0), v(1, 0), options);
    for (const value of [0, -1, NaN, Infinity]) {
      expect(() => timeOfImpact(sweep, target, { linearSlop: value, cache })).toThrow(/linearSlop/);
      expect(() => cast({ linearSlop: value })).toThrow(/linearSlop/);
    }
    expect(() => cast({ skin: 0, linearSlop })).toThrow(/linearSlop/);
    expect(() => cast({ canEncroach: true })).toThrow(/canEncroach/);
    expect(() => cast({ ...sweep, canEncroach: true, linearSlop })).toThrow(/canEncroach/);
    expect(() => cast(both)).toThrow(/endRotation/);
    expect(() => timeOfImpact(sweep, target, { targetDistance: 0, linearSlop, cache })).toThrow(
      /linearSlop/
    );
    expect(cache.stats).toBe(stats);
  });
}

it('follows a rotating support face through a one-micrometre grazing pass', () => {
  const blade = {
    shape: { type: 'capsule2d', radius: 0.15, halfHeight: 1.2 },
    rotation: [-Math.PI / 4],
    endRotation: [Math.PI / 4],
  } as const;
  const ball = (x: number) =>
    ({
      shape: { type: 'circle', radius: 0.2 },
      position: [x, -1],
      displacement: [0, 2],
    }) as const;
  // With s = 2t - 1, the face normal is (1,s) / sqrt(1+s²). The
  // projected distance to the ball centre is (x + s²) / sqrt(1+s²).
  expect(timeOfImpact(blade, ball(0.350001))).toBeUndefined();
  const x = 0.349999;
  const b = 2 * x - 0.35 ** 2;
  const s2 = (Math.sqrt(b ** 2 - 4 * (x ** 2 - 0.35 ** 2)) - b) / 2;
  const expected = (1 - Math.sqrt(s2)) / 2;
  for (const hit of [timeOfImpact(blade, ball(x)), timeOfImpact(ball(x), blade)]) {
    expect(Math.abs(hit!.fraction - expected)).toBeLessThan(3e-7);
    expect(Math.abs(hit!.separation)).toBeLessThan(1e-9);
  }
});

it('crosses hundreds of free revolutions without losing the first impact', () => {
  const turns = 512;
  const rotor = {
    shape: { type: 'capsule2d', halfHeight: 1, radius: 0.1 },
    angularDisplacement: [turns * 2 * Math.PI],
  } as const;
  const ball = {
    shape: { type: 'circle', radius: 0.2 },
    position: [0, 2.8],
    displacement: [0, -2],
  } as const;
  // The centres are 1.3 m apart after 384 turns. The tip faces the
  // approaching ball then, and no orientation reaches the ball sooner.
  for (const [a, b] of [
    [rotor, ball],
    [ball, rotor],
  ] as const) {
    expect(timeOfImpact(a, b, { maxFraction: 0.749 })).toBeUndefined();
    expect(timeOfImpact(a, b)!.fraction).toBeCloseTo(0.75, 7);
  }
  expect(timeOfImpact(rotor, { ...ball, displacement: [0, 1] })).toBeUndefined();
});

it('follows two rotating edges through a near miss and a later impact', () => {
  // Isolated from the immediate-response replay of edge-impact-1.b3rec.
  // Replace its rectangular convex hull with the equivalent analytic box.
  const triangle = {
    shape: {
      type: 'triangle',
      vertices: [
        [0, 0.15666666626930237, -0.4266666571299235],
        [0, -0.31333333253860474, 0.21333332856496173],
        [0, 0.15666666626930237, 0.21333332856496173],
      ],
    },
    position: [0.12355707832038124, 9.305729007617847, 0.10254553531414048],
    rotation: [
      0.9881461014186863, -0.014000216937837937, -0.06156621111326635, -0.13993168985580676,
    ],
    pivot: [0.048926376614966904, 9, 0],
    displacement: [0.031073621596893752, 0, 0],
    angularDisplacement: [0, 0, -0.06214724319378751],
  } as const;
  const box = {
    shape: {
      type: 'box',
      halfExtents: [0.21500000357627874, 0.08500000089406969, 0.12999999523162842],
    },
    position: [-0.08888151848475549, 9.290539307194129, 0.269932191828434],
    rotation: [
      0.9173093074859059, -0.0006868396877246295, -0.0007851047283122123, 0.398174015050627,
    ],
    pivot: [-0.08888151848475549, 9.290539307194129, 0.269932191828434],
    displacement: [0.2848264805816272, -0.12189439963162663, -0.05540100582560842],
    angularDisplacement: [-0.3527807316485584, -0.7342856826654574, 1.4250134891103148],
  } as const;
  // Independent 13-axis projection brackets the crossing between
  // 0.21415783817078063 and 0.21415783817078066.
  expect(shapeDistance(triangle, box).separation).toBeCloseTo(2.36381315638e-6, 11);
  for (const [a, b] of [
    [triangle, box],
    [box, triangle],
  ] as const) {
    expect(timeOfImpact(a, b, { maxFraction: 0.21 })).toBeUndefined();
    const hit = timeOfImpact(a, b)!;
    expect(Math.abs(hit.fraction - 0.21415783817078065)).toBeLessThan(5e-8);
    expect(Math.abs(hit.separation)).toBeLessThan(1e-9);
  }
});
