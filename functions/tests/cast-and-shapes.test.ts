import { describe, expect, test } from 'vitest';
import {
  addBody,
  addCollider,
  applyAngularImpulse,
  convexHull,
  convexPolygon,
  createQueryIndex,
  createWorld,
  getAngularVelocity,
  getMass,
  shapeCast,
  shapeCastAll,
  visitShapeHits,
} from '../src/index';

describe('CastOptions.stopAtPenetration on scene shape casts', () => {
  test('ignores separating or stationary initial overlap in 2D and 3D while catching deepening overlaps and later hits', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const leftWall = addBody(world, { type: 'static', position: [0, 0, 0] });
    const leftCollider = addCollider(world, leftWall, {
      shape: { type: 'box', halfExtents: [1, 1, 1] },
      density: 1,
    });
    const rightWall = addBody(world, { type: 'static', position: [5, 0, 0] });
    const rightCollider = addCollider(world, rightWall, {
      shape: { type: 'box', halfExtents: [1, 1, 1] },
      density: 1,
    });

    const probe = { type: 'sphere' as const, radius: 0.5 };
    // Start overlapping leftWall (box x in [-1, 1], probe centered at x = 1.25 -> overlap 0.25 m)
    // and move in +X toward rightWall (box x in [4, 6]).
    const defaultHit = shapeCast(world, probe, [1.25, 0, 0], [5, 0, 0]);
    expect(defaultHit?.collider).toBe(leftCollider);
    expect(defaultHit?.fraction).toBe(0);
    expect(defaultHit?.initialOverlap).toBe(true);

    // With stopAtPenetration: false, moving away from leftWall ignores it and hits rightWall.
    const awayHit = shapeCast(world, probe, [1.25, 0, 0], [5, 0, 0], {
      stopAtPenetration: false,
    });
    expect(awayHit?.collider).toBe(rightCollider);
    expect(awayHit?.initialOverlap).toBe(false);
    // Probe center starts at 1.25, hits rightWall at 4 - 0.5 = 3.5 -> travel 2.25 of 5 -> fraction 0.45.
    expect(awayHit?.fraction).toBeCloseTo(0.45, 5);

    // Moving further INTO leftWall (-X) still stops at t = 0 even with stopAtPenetration: false.
    const deeperHit = shapeCast(world, probe, [1.25, 0, 0], [-2, 0, 0], {
      stopAtPenetration: false,
    });
    expect(deeperHit?.collider).toBe(leftCollider);
    expect(deeperHit?.fraction).toBe(0);
    expect(deeperHit?.initialOverlap).toBe(true);

    // Stationary initial overlap is ignored when stopAtPenetration: false.
    expect(
      shapeCast(world, probe, [1.25, 0, 0], [0, 0, 0], { stopAtPenetration: false })
    ).toBeUndefined();

    // Works identically across shapeCastAll, visitShapeHits, and QueryIndex.
    const allHits = shapeCastAll(world, probe, [1.25, 0, 0], [5, 0, 0], {
      stopAtPenetration: false,
    });
    expect(allHits.map((h) => h.collider)).toEqual([rightCollider]);

    const visited: number[] = [];
    visitShapeHits(
      world,
      probe,
      [1.25, 0, 0],
      [5, 0, 0],
      (hit) => {
        visited.push(hit.collider);
        return 1;
      },
      { stopAtPenetration: false }
    );
    expect(visited).toEqual([rightCollider]);

    const index = createQueryIndex(world);
    const indexedHit = index.shapeCast(probe, [1.25, 0, 0], [5, 0, 0], {
      stopAtPenetration: false,
    });
    expect(indexedHit?.collider).toBe(rightCollider);
    expect(indexedHit?.fraction).toBeCloseTo(0.45, 5);

    // Rotating sweep starting in grazing separation still ignores t = 0 and catches later hit.
    const rotatedAway = shapeCast(
      world,
      { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
      [1.4, 0, 0],
      [5, 0, 0],
      { angularDisplacement: [0, 0, 0.4], stopAtPenetration: false }
    );
    expect(rotatedAway?.collider).toBe(rightCollider);
    expect(rotatedAway?.fraction).toBeGreaterThan(0);

    // Invalid option type throws TypeError.
    expect(() =>
      shapeCast(world, probe, [1.25, 0, 0], [5, 0, 0], {
        stopAtPenetration: 'no' as unknown as boolean,
      })
    ).toThrow(TypeError);
  });

  test('ignores separating initial overlap throughout rotating and curved casts until separated or closing again', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const leftWall = addBody(world, { type: 'static', position: [0, 0, 0] });
    const leftCollider = addCollider(world, leftWall, {
      shape: { type: 'box', halfExtents: [1, 1, 1] },
      density: 1,
    });
    const rightWall = addBody(world, { type: 'static', position: [5, 0, 0] });
    const rightCollider = addCollider(world, rightWall, {
      shape: { type: 'box', halfExtents: [1, 1, 1] },
      density: 1,
    });

    // Sphere overlapping leftWall by 0.25 m, moving away by 0.3 m while rotating about Z through
    // its centre line (pivot [1.25, 0, 2]): never closes on leftWall and never reaches rightWall.
    const sphere = { type: 'sphere' as const, radius: 0.5 };
    const sphereDefault = shapeCast(world, sphere, [1.25, 0, 0], [0.3, 0, 0], {
      angularDisplacement: [0, 0, 1],
      pivot: [1.25, 0, 2],
    });
    expect(sphereDefault?.collider).toBe(leftCollider);
    expect(sphereDefault?.fraction).toBe(0);
    expect(sphereDefault?.initialOverlap).toBe(true);

    expect(
      shapeCast(world, sphere, [1.25, 0, 0], [0.3, 0, 0], {
        angularDisplacement: [0, 0, 1],
        pivot: [1.25, 0, 2],
        stopAtPenetration: false,
      })
    ).toBeUndefined();

    // Cube overlapping leftWall by 0.30 m, moving away by 1 m while spinning 1.5 rad about Z:
    // stays separating until clear of leftWall.
    const cube = { type: 'box' as const, halfExtents: [0.5, 0.5, 0.5] };
    const cubeDefault = shapeCast(world, cube, [1.2, 0, 0], [1, 0, 0], {
      angularDisplacement: [0, 0, 1.5],
    });
    expect(cubeDefault?.collider).toBe(leftCollider);
    expect(cubeDefault?.fraction).toBe(0);
    expect(cubeDefault?.initialOverlap).toBe(true);

    expect(
      shapeCast(world, cube, [1.2, 0, 0], [1, 0, 0], {
        angularDisplacement: [0, 0, 1.5],
        stopAtPenetration: false,
      })
    ).toBeUndefined();

    // Same rotating cube cast farther (+4 m) clears leftWall and catches rightWall.
    const cubeFar = shapeCast(world, cube, [1.2, 0, 0], [4, 0, 0], {
      angularDisplacement: [0, 0, 1.5],
      stopAtPenetration: false,
    });
    expect(cubeFar?.collider).toBe(rightCollider);
    expect(cubeFar?.initialOverlap).toBe(false);
    expect(cubeFar?.fraction).toBeGreaterThan(0);

    // Curved cast that starts penetrating leftWall, pulls away, and arcs back into leftWall
    // must ignore the initial separation and catch the return impact.
    const boomerang = shapeCast(world, sphere, [1.25, 0, 0], [0, 0, 0], {
      tangents: {
        linear: [
          [2, 0, 0],
          [-2, 0, 0],
        ],
      },
      stopAtPenetration: false,
    });
    expect(boomerang?.collider).toBe(leftCollider);
    expect(boomerang?.fraction).toBeGreaterThan(0.5);
    expect(boomerang?.initialOverlap).toBe(false);
  });

  test('works in 2D worlds as well', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const a = addBody(world, { type: 'static', position: [0, 0] });
    addCollider(world, a, { shape: { type: 'circle', radius: 1 }, density: 1 });
    const b = addBody(world, { type: 'static', position: [4, 0] });
    const colB = addCollider(world, b, { shape: { type: 'circle', radius: 1 }, density: 1 });

    const hit = shapeCast(world, { type: 'circle', radius: 0.5 }, [1.2, 0], [4, 0], {
      stopAtPenetration: false,
    });
    expect(hit?.collider).toBe(colB);
    // Center moves from 1.2 to 4 - 1.5 = 2.5 -> travel 1.3 of 4 -> 0.325
    expect(hit?.fraction).toBeCloseTo(0.325, 5);
  });
});

describe('convexPolygon and convexHull unrounded helpers', () => {
  test('convexPolygon builds a centred CCW polygon from unordered off-origin points with interior points', () => {
    const shape = convexPolygon([
      [10, 20],
      [14, 20],
      [12, 21], // interior point
      [12, 20], // collinear edge point
      [14, 22],
      [10, 22],
    ]);
    expect(shape.type).toBe('polygon');
    expect(shape.vertices).toHaveLength(4);

    // Directly usable in addCollider with positive density (centroid is [0, 0]).
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const body = addBody(world, { type: 'dynamic' });
    addCollider(world, body, { shape, density: 2 });
    // 4 x 2 rectangle -> area 8, density 2 -> mass 16, I = m*(w^2 + h^2)/12 = 16*20/12 = 80/3.
    expect(getMass(world, body)).toBeCloseTo(16, 6);
    applyAngularImpulse(world, body, [80 / 3]);
    expect(getAngularVelocity(world, body)[0]).toBeCloseTo(1, 6);

    // Rejects degenerate / collinear or too few points.
    expect(() =>
      convexPolygon([
        [0, 0],
        [1, 0],
      ])
    ).toThrow(RangeError);
    expect(() =>
      convexPolygon([
        [0, 0],
        [1, 0],
        [2, 0],
      ])
    ).toThrow(RangeError);
  });

  test('convexHull builds a centred outward-indexed polyhedron from unordered off-origin points with interior points', () => {
    const shape = convexHull([
      [10, 20, 30],
      [12, 20, 30],
      [10, 24, 30],
      [12, 24, 30],
      [10, 20, 36],
      [12, 20, 36],
      [10, 24, 36],
      [12, 24, 36],
      [11, 22, 33], // interior point
      [11.5, 21, 32], // interior point
    ]);
    expect(shape.type).toBe('convexPolyhedron');
    expect(shape.vertices).toHaveLength(8);
    expect(shape.indices).toHaveLength(12);

    // Directly usable in addCollider with positive density (volume centroid is [0, 0, 0]).
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'dynamic' });
    addCollider(world, body, { shape, density: 2 });
    // 2 x 4 x 6 box -> volume 48, density 2 -> mass 96.
    // Ix = 96*(16+36)/12 = 416, Iy = 96*(4+36)/12 = 320, Iz = 96*(4+16)/12 = 160.
    expect(getMass(world, body)).toBeCloseTo(96, 6);
    applyAngularImpulse(world, body, [416, 320, 160]);
    const w = getAngularVelocity(world, body);
    expect(w[0]).toBeCloseTo(1, 5);
    expect(w[1]).toBeCloseTo(1, 5);
    expect(w[2]).toBeCloseTo(1, 5);

    // Rejects coplanar or too few points.
    expect(() =>
      convexHull([
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
      ])
    ).toThrow(RangeError);
    expect(() =>
      convexHull([
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
        [1, 1, 0],
      ])
    ).toThrow(RangeError);
  });
});
