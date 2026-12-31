import { describe, expect, it } from 'bun:test';
import type { ShapeDescriptor } from '@danielsimonjr/physjs-core';
import {
  addBody,
  addCollider,
  applyExplosion,
  checksum,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  isSleeping,
  sleepBody,
} from '../src/index';
import { colliderProxy } from '../src/collision/contacts';
import { cross, dot, scale, unit } from '../src/collision/vector';

/** Geometric projected area of any convex 3D collider proxy normal to unit direction `n`. */
function sampleProjectedArea(shape: ShapeDescriptor, n: number[], samples = 4096): number {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const body = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0, 0] });
  const ch = addCollider(world, body, { shape, density: 1 });
  const p = colliderProxy(world, world.colliders.byHandle.get(ch)!);
  const d = unit(n)!;
  const ref = Math.abs(d[0]!) < 0.8 ? [1, 0, 0] : [0, 1, 0];
  const u = unit(cross(ref, d))!;
  const v = cross(d, u);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < samples; i++) {
    const theta = (2 * Math.PI * i) / samples;
    const dir = [
      u[0]! * Math.cos(theta) + v[0]! * Math.sin(theta),
      u[1]! * Math.cos(theta) + v[1]! * Math.sin(theta),
      u[2]! * Math.cos(theta) + v[2]! * Math.sin(theta),
    ];
    const s = p.support(dir);
    const pt = [s[0]! + p.radius * dir[0]!, s[1]! + p.radius * dir[1]!, s[2]! + p.radius * dir[2]!];
    xs.push(dot(pt, u));
    ys.push(dot(pt, v));
  }
  let twice = 0;
  for (let i = 0; i < samples; i++) {
    const j = (i + 1) % samples;
    twice += xs[i]! * ys[j]! - xs[j]! * ys[i]!;
  }
  return Math.abs(twice) / 2;
}

function measureCrossSection(shape: ShapeDescriptor, position: [number, number, number]) {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const body = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0, 0] });
  addCollider(world, body, { shape, density: 1 });
  const hits = applyExplosion(world, {
    position,
    radius: 20,
    falloff: 0,
    impulsePerLength: 1,
  });
  expect(hits).toHaveLength(1);
  const hit = hits[0]!;
  const mag = Math.hypot(...hit.impulse);
  const dir = scale(hit.impulse, 1 / mag);
  return { crossSection: hit.crossSection, dir };
}

describe('applyExplosion', () => {
  it('applies off-center surface impulses that induce spin and scale by projected width in 2D', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    // Horizontal plank: blast below its right end induces positive (CCW) spin.
    const plank = addBody(world, { type: 'dynamic', position: [0, 0] });
    addCollider(world, plank, {
      shape: { type: 'rectangle', halfExtents: [2, 0.2] },
      density: 1,
    });

    const hits = applyExplosion(world, {
      position: [1.5, -0.7],
      radius: 0.3,
      falloff: 1.5,
      impulsePerLength: 10,
    });
    expect(hits).toHaveLength(1);
    expect(hits[0]!.body).toBe(plank);
    expect(hits[0]!.attenuation).toBeGreaterThan(0);
    expect(hits[0]!.attenuation).toBeLessThanOrEqual(1);
    expect(getAngularVelocity(world, plank)[0]!).toBeGreaterThan(0.5);
    expect(getLinearVelocity(world, plank)[1]!).toBeGreaterThan(0);

    // Two circles at the same surface distance (0.5 m) receive impulses proportional to diameter (4:1).
    const w2 = createWorld({ dims: 2, gravity: [0, 0] });
    const small = addBody(w2, { type: 'dynamic', mass: 1, position: [0.75, 0] }); // surface at x = 0.5
    addCollider(w2, small, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
    const big = addBody(w2, { type: 'dynamic', mass: 1, position: [-1.5, 0] }); // surface at x = -0.5
    addCollider(w2, big, { shape: { type: 'circle', radius: 1.0 }, density: 1 });
    const res = applyExplosion(w2, {
      position: [0, 0],
      radius: 0.5,
      falloff: 1,
      impulsePerLength: 4,
    });
    expect(res).toHaveLength(2);
    const smallHit = res.find((h) => h.body === small)!;
    const bigHit = res.find((h) => h.body === big)!;
    expect(smallHit.attenuation).toBeCloseTo(1, 10);
    expect(bigHit.attenuation).toBeCloseTo(1, 10);
    expect(smallHit.crossSection).toBeCloseTo(0.5, 6);
    expect(bigHit.crossSection).toBeCloseTo(2.0, 6);
    expect(Math.hypot(...bigHit.impulse) / Math.hypot(...smallHit.impulse)).toBeCloseTo(4, 6);
  });

  it('applies off-center 3D surface impulses weighted by projected cross-sectional area', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    // Horizontal capsule along X (rotated 90 deg about Z): blast near +X end spins it around Z.
    const cap = addBody(world, {
      type: 'dynamic',
      position: [0, 1, 0],
      rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
    });
    addCollider(world, cap, {
      shape: { type: 'capsule', radius: 0.2, halfHeight: 1.5 },
      density: 1,
    });
    const sphere = addBody(world, { type: 'dynamic', position: [0, -1, 0] });
    addCollider(world, sphere, { shape: { type: 'sphere', radius: 0.2 }, density: 1 });

    // Face-on box at x = 2.0 (surface at x = 1.5): face area = (2*0.5)*(2*0.5) = 1.0 m^2.
    const box = addBody(world, { type: 'dynamic', position: [2, 0, 0] });
    addCollider(world, box, {
      shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
      density: 1,
    });

    const hits = applyExplosion(world, {
      position: [0.8, 0, 0],
      radius: 1.2,
      falloff: 2,
      impulsePerLength: 10,
    });
    expect(hits).toHaveLength(3);
    const capHit = hits.find((h) => h.body === cap)!;
    const sphereHit = hits.find((h) => h.body === sphere)!;
    const boxHit = hits.find((h) => h.body === box)!;

    // Capsule acquires off-center spin and larger impulse than small sphere.
    expect(Math.abs(getAngularVelocity(world, cap)[2]!)).toBeGreaterThan(0.1);
    expect(capHit.crossSection).toBeGreaterThan(sphereHit.crossSection * 3);
    expect(sphereHit.crossSection).toBeCloseTo(Math.PI * 0.04, 6);
    expect(boxHit.crossSection).toBeCloseTo(1.0, 6);
  });

  it('respects filter, wake: false, occlusion, implosions and validates options atomically', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const sleeper = addBody(world, { type: 'dynamic', position: [1, 0] });
    addCollider(world, sleeper, { shape: { type: 'circle', radius: 0.3 }, density: 1 });
    const wall = addBody(world, { type: 'static', position: [-1, 0] });
    addCollider(world, wall, {
      shape: { type: 'rectangle', halfExtents: [0.2, 2] },
      density: 1,
    });
    const behind = addBody(world, { type: 'dynamic', position: [-2, 0] });
    addCollider(world, behind, { shape: { type: 'circle', radius: 0.3 }, density: 1 });
    sleepBody(world, sleeper);

    // wake: false skips sleeping bodies; occlusion: true skips body behind static wall.
    const skipped = applyExplosion(world, {
      position: [0, 0],
      radius: 3,
      impulsePerLength: 10,
      wake: false,
      occlusion: true,
    });
    expect(skipped).toEqual([]);
    expect(isSleeping(world, sleeper)).toBe(true);

    // Negative impulsePerLength pulls inward (implosion) and filter excludes selected bodies.
    const pulled = applyExplosion(world, {
      position: [0, 0],
      radius: 3,
      impulsePerLength: -5,
      filter: { excludeBody: behind },
    });
    expect(pulled).toHaveLength(1);
    expect(pulled[0]!.body).toBe(sleeper);
    expect(isSleeping(world, sleeper)).toBe(false);
    expect(getLinearVelocity(world, sleeper)[0]!).toBeLessThan(0);

    // Validation does not mutate world.
    const before = checksum(world);
    expect(() =>
      applyExplosion(world, { position: [0, 0], radius: -1, impulsePerLength: 5 })
    ).toThrow();
    expect(() =>
      applyExplosion(world, { position: [0, 0], radius: 1, falloff: -1, impulsePerLength: 5 })
    ).toThrow();
    expect(() =>
      applyExplosion(world, { position: [0, 0], radius: 0, falloff: 0, impulsePerLength: 5 })
    ).toThrow();
    expect(() =>
      applyExplosion(world, { position: [0, 0], radius: 1, impulsePerLength: Number.NaN })
    ).toThrow();
    expect(() =>
      applyExplosion(world, { position: [0, 0], radius: 1, impulsePerLength: 5, bad: 1 } as never)
    ).toThrow();
    expect(checksum(world)).toBe(before);
  });

  it('matches exact geometric projected area for rounded hulls, rounded triangles, cones and rounded cylinders', () => {
    const cubeVertices = [
      [-0.5, -0.5, -0.5],
      [0.5, -0.5, -0.5],
      [-0.5, 0.5, -0.5],
      [0.5, 0.5, -0.5],
      [-0.5, -0.5, 0.5],
      [0.5, -0.5, 0.5],
      [-0.5, 0.5, 0.5],
      [0.5, 0.5, 0.5],
    ];
    const rBox: ShapeDescriptor = {
      type: 'roundedBox',
      halfExtents: [0.5, 0.5, 0.5],
      borderRadius: 0.1,
    };
    const rHull: ShapeDescriptor = {
      type: 'roundedConvexPolyhedron',
      vertices: cubeVertices,
      borderRadius: 0.1,
    };

    // Rounded convex hull of a cube must match the equivalent roundedBox face-on and obliquely.
    for (const pos of [
      [3, 0, 0],
      [3, 2, 1],
    ] as [number, number, number][]) {
      const boxRes = measureCrossSection(rBox, pos);
      const hullRes = measureCrossSection(rHull, pos);
      expect(hullRes.crossSection).toBeCloseTo(boxRes.crossSection, 10);
      expect(hullRes.crossSection).toBeCloseTo(sampleProjectedArea(rHull, hullRes.dir), 4);
    }

    // Equilateral triangle of side 1 in XZ plane, centred at origin, borderRadius 0.05.
    const h = Math.sqrt(3) / 2;
    const rTri: ShapeDescriptor = {
      type: 'roundedTriangle',
      vertices: [
        [-0.5, 0, -h / 3],
        [0.5, 0, -h / 3],
        [0, 0, (2 * h) / 3],
      ],
      borderRadius: 0.05,
    };
    const faceOn = measureCrossSection(rTri, [0, 3, 0]);
    expect(faceOn.crossSection).toBeCloseTo(Math.sqrt(3) / 4 + 3 * 0.05 + Math.PI * 0.05 ** 2, 10);
    expect(faceOn.crossSection).toBeCloseTo(sampleProjectedArea(rTri, faceOn.dir), 4);

    const edgeOn = measureCrossSection(rTri, [0, 0, -3]);
    expect(edgeOn.crossSection).toBeCloseTo(2 * 1 * 0.05 + Math.PI * 0.05 ** 2, 10);
    expect(edgeOn.crossSection).toBeCloseTo(sampleProjectedArea(rTri, edgeOn.dir), 4);

    // Sharp cone: end-on, side-on, and oblique angles must match exact geometric projection.
    const cone: ShapeDescriptor = { type: 'cone', radius: 1, halfHeight: 1 };
    for (const pos of [
      [0, -4, 0],
      [4, 0, 0],
      [3, 3, 0],
      [3, -2, 1],
    ] as [number, number, number][]) {
      const res = measureCrossSection(cone, pos);
      expect(res.crossSection).toBeCloseTo(sampleProjectedArea(cone, res.dir), 4);
    }

    // Rounded cone and rounded cylinder: end-on, side-on, and oblique Steiner projections.
    const rCone: ShapeDescriptor = {
      type: 'roundedCone',
      radius: 1,
      halfHeight: 1,
      borderRadius: 0.15,
    };
    const rCyl: ShapeDescriptor = {
      type: 'roundedCylinder',
      radius: 0.8,
      halfHeight: 1.2,
      borderRadius: 0.15,
    };
    for (const shape of [rCone, rCyl]) {
      for (const pos of [
        [0, 5, 0],
        [5, 0, 0],
        [3, 3, 0],
        [3, -2, 1],
      ] as [number, number, number][]) {
        const res = measureCrossSection(shape, pos);
        expect(res.crossSection).toBeCloseTo(sampleProjectedArea(shape, res.dir), 4);
      }
    }
  });
});
