import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  checksum,
  collideMover,
  createQueryIndex,
  createWorld,
  findContacts,
  raycast,
  raycastAll,
  shapeDistance,
  timeOfImpact,
  type ShapeDescriptor,
  type ShapeMotion,
} from '../src/index';
import data from './fixtures/shape-pair.json';

function check(actual: readonly number[], expected: readonly number[], tol = 5e-7) {
  expect(actual).toHaveLength(expected.length);
  for (const [i, v] of expected.entries()) expect(Math.abs(actual[i]! - v)).toBeLessThan(tol);
}
const flip = (v: readonly number[]) => v.map((x) => -x);

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const angle = (turn: number) => (dims === 2 ? [turn] : [0, 0, turn]);
  const ball = (radius: number): ShapeDescriptor => ({
    type: dims === 2 ? 'circle' : 'sphere',
    radius,
  });
  const capsule = (radius: number, halfHeight: number): ShapeDescriptor => ({
    type: dims === 2 ? 'capsule2d' : 'capsule',
    radius,
    halfHeight,
  });
  const box: ShapeDescriptor = {
    type: dims === 2 ? 'rectangle' : 'box',
    halfExtents: v(1, 0.7, 0.65),
  };
  const half: ShapeDescriptor = { type: dims === 2 ? 'halfSpace2d' : 'halfSpace', normal: v(0, 1) };
  const name = `Box${dims}D` as const;
  const reference: Record<string, typeof data.Box2D.balls> = data[name];
  const cases: Record<string, [ShapeMotion, ShapeMotion, number, number?]> = {
    balls: [
      { shape: ball(0.7), position: v(11, -2), displacement: v(3, 4) },
      { shape: ball(0.3), position: v(14, 2), displacement: v(-0.6, -0.8) },
      1,
      4 / 6,
    ],
    capsule: [
      { shape: capsule(0.4, 0.8), displacement: v(0.25, 0) },
      { shape: ball(0.2), position: v(2, 0.35), displacement: v(-3.25, 0) },
      1,
      0.4,
    ],
    corner: [
      { shape: box },
      { shape: ball(0.3), position: v(2.5, 2.7, 0.25), displacement: v(-1.8, -2.4) },
      1,
      2.2 / 3,
    ],
    cutoff: [
      { shape: ball(0.7), displacement: v(4, 0) },
      { shape: ball(0.3), position: v(4, 0) },
      0.5,
    ],
    parallel: [
      { shape: ball(0.7), displacement: v(4, 0) },
      { shape: ball(0.3), position: v(3, 0), displacement: v(4, 0) },
      1,
    ],
    overlap: [
      { shape: ball(0.7) },
      { shape: ball(0.3), position: v(0.85, 0), displacement: v(2, 0) },
      1,
      0,
    ],
    spin: [
      { shape: capsule(0.15, 1.2), angularDisplacement: angle(-Math.PI / 2) },
      { shape: ball(0.2), position: v(1, 0) },
      1,
      Math.acos(0.35) / (Math.PI / 2),
    ],
  };
  if (dims === 3)
    cases.spatial = [
      { shape: ball(0.7), position: v(0, 0, -3), displacement: v(0, 0, 2) },
      { shape: ball(0.3), position: v(0, 0, 2), displacement: v(0, 0, -4) },
      1,
      4 / 6,
    ];
  it(`matches ${name} core and surface distances, witnesses and normal conventions`, () => {
    for (const [key, [a, b]] of Object.entries(cases))
      for (const useRadii of [false, true]) {
        const row = reference[key]![useRadii ? 'surfaces' : 'cores'];
        const hit = shapeDistance(a, b, { useRadii });
        expect(Math.abs(hit.distance - row.distance)).toBeLessThan(5e-7);
        check(hit.pointA, row.pointA);
        check(hit.pointB, row.pointB);
        check(hit.normal, row.normal);
        check(
          hit.pointB.map((x, i) => x - hit.pointA[i]!),
          hit.normal.map((x) => x * hit.separation),
          1e-10
        );
        const reverse = shapeDistance(b, a, { useRadii });
        check(reverse.normal, flip(hit.normal));
        check(reverse.pointA, hit.pointB);
        check(reverse.pointB, hit.pointA);
      }
  });
  it(`compares independent ${name} impact probes with the exact approach fractions`, () => {
    for (const [key, [a, b, maxFraction, analytic]] of Object.entries(cases)) {
      const native = reference[key]!.impact;
      const hit = timeOfImpact(a, b, { maxFraction });
      expect(!!hit).toBe(native.hit);
      if (analytic === undefined) {
        expect(hit).toBeUndefined();
        continue;
      }
      expect(Math.abs(hit!.fraction - analytic), key).toBeLessThan(1e-8);
      expect(hit!.initialOverlap).toBe(key === 'overlap');
      expect(Math.abs(hit!.separation - (key === 'overlap' ? -0.15 : 0))).toBeLessThan(1e-8);
      const reverse = timeOfImpact(b, a, { maxFraction })!;
      check(reverse.pointA, hit!.pointB);
      check(reverse.pointB, hit!.pointA);
      check(reverse.normal, flip(hit!.normal));
      if (key === 'spin') {
        // Native sweeps normalize a linear interpolation of endpoint rotations.
        // The sampled capsule first reaches nearly 5 mm penetration.
        const f = native.fraction;
        const theta =
          dims === 2
            ? Math.atan2(f, 1 - f)
            : 2 * Math.atan2(f * Math.SQRT1_2, 1 - f + f * Math.SQRT1_2);
        expect(Math.abs(Math.cos(theta) - 0.345)).toBeLessThan(0.0005);
        check(native.normal, v(Math.cos(theta), -Math.sin(theta)), 1e-6);
        check(hit!.normal, v(0.35, -Math.sqrt(1 - 0.35 ** 2)), 1e-8);
        continue;
      }
      check(hit!.normal, native.normal, 1e-6);
      // The Box hit is the midpoint at the slightly later, tolerated contact.
      const at = (m: ShapeMotion): ShapeMotion => ({
        shape: m.shape,
        position: v(0, 0).map(
          (_, i) => (m.position?.[i] ?? 0) + native.fraction * (m.displacement?.[i] ?? 0)
        ),
      });
      const pair = shapeDistance(at(a), at(b));
      expect(Math.abs(pair.separation - (key === 'overlap' ? -0.15 : -0.005))).toBeLessThan(6e-7);
      check(
        pair.pointA.map((x, i) => (x + pair.pointB[i]!) * 0.5),
        native.point,
        1e-6
      );
    }
  });
  it(`keeps the ${dims}D pivot, witnesses, query interval and requested stand-off in world units`, () => {
    const sample = {
      shape: ball(0.2),
      position: v(2, 0),
      angularDisplacement: angle(2 * Math.PI),
      pivot: v(0, 0),
    };
    const other = { shape: ball(0.2), position: v(0, 2) };
    const fraction = (Math.PI / 2 - 2 * Math.asin(0.1)) / (2 * Math.PI);
    expect(timeOfImpact(sample, other)!.fraction).toBeCloseTo(fraction, 8);
    expect(timeOfImpact(sample, other, { maxFraction: fraction - 0.0001 })).toBeUndefined();
    const floor = { shape: half, displacement: v(0, 0.25) },
      drop = { shape: ball(0.25), position: v(0, 1.5), displacement: v(0, -2) };
    const hit = timeOfImpact(floor, drop, { targetDistance: 0.125 })!;
    expect(hit.fraction).toBeCloseTo(0.5, 12);
    check(hit.pointA, v(0, 0.125));
    check(hit.pointB, v(0, 0.25));
    expect(hit.distance).toBeCloseTo(0.125, 10);
    expect(timeOfImpact(floor, drop, { maxFraction: 0 })).toBeUndefined();
    expect(timeOfImpact(drop, floor, { targetDistance: 2 })!.initialOverlap).toBe(false);
    const far = 2 ** 36;
    const gap = shapeDistance(
      { shape: ball(0.15), position: v(far, far) },
      { shape: ball(0.23), position: v(far + 3, far + 4) }
    );
    expect(gap.distance).toBeCloseTo(4.62, 12);
  });

  it(`includes ${dims}D endpoint contact under roundoff and distinguishes a clear miss`, () => {
    for (let degrees = 0; degrees < 360; degrees += 7) {
      const theta = (degrees * Math.PI) / 180;
      const along = (r: number) => v(r * Math.cos(theta), r * Math.sin(theta));
      const a = { shape: ball(0.3) };
      const b = { shape: ball(0.7), position: along(2), displacement: along(-2) };
      expect(timeOfImpact(a, b, { maxFraction: 0.5 })!.fraction).toBeCloseTo(0.5, 12);
      expect(timeOfImpact(a, b, { maxFraction: 0.499999 })).toBeUndefined();
      expect(timeOfImpact(a, { ...b, position: along(1) })!.initialOverlap).toBe(false);
    }
  });

  const rays = data[`Rapier${dims}D`];
  it(`reproduces Rapier ${dims}D ${rays.version} hollow and exterior ray hits`, () => {
    const shapes: Record<string, ShapeDescriptor> = {
      ball: ball(1),
      capsule: capsule(0.5, 0.75),
      half,
      box: { type: dims === 2 ? 'rectangle' : 'box', halfExtents: v(1, 2, 1) },
      rounded: {
        type: dims === 2 ? 'roundedRectangle' : 'roundedBox',
        halfExtents: v(1, 2, 1),
        borderRadius: 0.25,
      },
    };
    for (const row of rays.cases) {
      const world = createWorld({ dims });
      const body = addBody(world, { type: 'static' });
      addCollider(world, body, { shape: shapes[row.kind]!, density: 1 });
      const before = checksum(world);
      const args = [row.origin, row.direction, 10, { solid: false }] as const;
      const hit = raycast(world, ...args);
      const index = createQueryIndex(world);
      expect(index.raycast(...args)).toEqual(hit);
      expect(index.raycastAll(...args)).toEqual(raycastAll(world, ...args));
      expect(checksum(world)).toBe(before);
      if (!row.hit) {
        expect(hit).toBeUndefined();
        continue;
      }
      expect(Math.abs(hit!.distance - row.hit.distance)).toBeLessThan(3e-7);
      check(hit!.normal.slice(0, dims), row.hit.normal, 2e-7);
      check(
        hit!.point.slice(0, dims),
        row.origin.map((x, k) => x + row.direction[k]! * row.hit!.distance),
        3e-7
      );
      if (dims === 3 && row.kind === 'ball' && row.origin[2] === -0.2) {
        expect(hit!.distance).toBeCloseTo(data.hollow.distance, 7);
        check(hit!.point, data.hollow.point);
        // b3RayCastHollowSphere returns the outward normal on exit.
        check(hit!.normal, flip(data.hollow.normal));
      }
    }
  });

  it(`sorts and clips ${dims}D ray exits without changing solid defaults`, () => {
    const world = createWorld({ dims });
    const fixed = addBody(world, { type: 'static', position: v(3, -4) });
    const outer = addCollider(world, fixed, { shape: ball(2), density: 1 });
    const inner = addCollider(world, fixed, { shape: ball(1), density: 1 });
    const at = v(3, -4),
      towards = v(2, 0);
    expect(raycast(world, at, towards)!.distance).toBe(0);
    expect(
      raycastAll(world, at, towards, Infinity, { solid: false }).map((h) => h.collider)
    ).toEqual([inner, outer]);
    expect(raycastAll(world, at, towards, 1, { solid: false })).toHaveLength(1);
    expect(raycast(world, at, towards, 0.5, { solid: false })).toBeUndefined();
    expect(
      raycast(world, at, towards, 4, { solid: false, excludeCollider: inner })!.distance
    ).toBeCloseTo(2, 12);
    expect(() => raycast(world, at, towards, 4, { solid: 0 as never })).toThrow('solid');
  });
}

it('rejects mixed dimensions, infinite pairs, bad transforms, invalid thresholds and non-finite displacements', () => {
  const a = { shape: { type: 'halfSpace', normal: [0, 1, 0] } } as const;
  const b = { shape: { type: 'sphere', radius: 0.5 } } as const;
  expect(() => shapeDistance(a, a)).toThrow('half-spaces');
  expect(() => timeOfImpact(a, a)).toThrow('half-spaces');
  expect(() => shapeDistance(a, { shape: { type: 'circle', radius: 1 } })).toThrow('dimension');
  expect(() => shapeDistance(a, b, { useRadii: null as never })).toThrow('useRadii');
  expect(() => shapeDistance(a, { ...b, rotation: [0, 0, 0, 0] })).toThrow('rotation');
  expect(() => timeOfImpact(a, { ...b, angularDisplacement: [0] })).toThrow();
  expect(() => timeOfImpact(a, { ...b, displacement: [0, 0, NaN] })).toThrow();
  expect(() => timeOfImpact(a, { ...b, pivot: [1, Infinity, 2] })).toThrow();
  for (const maxFraction of [-1, 1.1, NaN])
    expect(() => timeOfImpact(a, b, { maxFraction })).toThrow('maxFraction');
  for (const targetDistance of [-1, Infinity, NaN])
    expect(() => timeOfImpact(a, b, { targetDistance })).toThrow('targetDistance');
});

it('separates collinear and crossing capsule cores consistently under operand swaps', () => {
  const cap = { type: 'capsule', radius: 0.5, halfHeight: 1 } as const;
  const ball = { type: 'sphere', radius: 0.2 } as const;
  const q = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
  const pairs: [ShapeMotion, ShapeMotion][] = [
    [{ shape: cap }, { shape: ball, position: [0, 0.7, 0] }],
    [
      { shape: cap, rotation: q },
      { shape: ball, position: [0.3, 0, 0] },
    ],
    [
      { shape: cap, rotation: [0, 1, 0, 0] },
      { shape: cap, position: [0, 0.4, 0] },
    ],
    [
      { shape: cap, rotation: q },
      { shape: cap, position: [0.3, 0.4, 0] },
    ],
    [
      { shape: cap, rotation: q },
      { shape: cap, rotation: q, position: [0.3, 0, 0] },
    ],
    [{ shape: ball }, { shape: { type: 'sphere', radius: 0.7 } }],
  ];
  for (const degrees of [179, 0.01, 0.000001]) {
    const angle = (degrees * Math.PI) / 180;
    pairs.push([
      { shape: cap, rotation: [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)] },
      { shape: cap, position: [-0.3 * Math.sin(angle), 0.3 * Math.cos(angle), 0] },
    ]);
  }
  for (const [a, b] of pairs) {
    const x = shapeDistance(a, b),
      y = shapeDistance(b, a);
    check(x.normal, flip(y.normal));
    check(x.pointA, y.pointB);
    check(x.pointB, y.pointA);
    expect(x.separation).toBeLessThan(0);
    const position = x.normal.map((n, i) => (b.position?.[i] ?? 0) - n * x.separation);
    expect(shapeDistance(a, { ...b, position }).separation).toBeCloseTo(0, 9);
    const world = createWorld({ dims: 3 });
    const fixed = addBody(world, {
      type: 'static',
      position: a.position ?? [0, 0, 0],
      rotation: a.rotation ?? [1, 0, 0, 0],
    });
    const moving = addBody(world, {
      type: 'dynamic',
      position: b.position ?? [0, 0, 0],
      rotation: b.rotation ?? [1, 0, 0, 0],
    });
    addCollider(world, fixed, { shape: a.shape, density: 1 });
    addCollider(world, moving, { shape: b.shape, density: 1 });
    check(findContacts(world)[0]!.normal, x.normal);
  }
});

it('keeps the Box3D embedded point mover fallback separate from the radial contact normal', () => {
  const world = createWorld({ dims: 3 });
  const fixed = addBody(world, { type: 'static' });
  const capsule = { type: 'capsule', radius: 0.5, halfHeight: 1.5 } as const;
  addCollider(world, fixed, { shape: capsule, density: 1 });
  const shape = { type: 'sphere', radius: 0.2 } as const;
  const position = [0, 0.7, 0];
  const contact = shapeDistance({ shape: capsule }, { shape, position });
  expect(contact.normal[1]).toBeCloseTo(0, 12);
  const [plane] = collideMover(world, shape, position);
  check(plane!.normal, [0, 1, 0]);
  check(plane!.point, [0, 0, 0]);
  expect(plane!.offset).toBeCloseTo(-contact.separation, 12);
});
