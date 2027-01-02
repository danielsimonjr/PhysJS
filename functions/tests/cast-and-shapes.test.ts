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
  timeOfImpact,
  visitShapeHits,
} from '../src/index';

describe('CastOptions.stopAtPenetration on scene shape casts', () => {
  function curvedOverlapCasts(world: ReturnType<typeof createWorld>) {
    const sphere = { type: 'sphere' as const, radius: 0.5 };
    return {
      grazingReturn: () =>
        shapeCast(world, sphere, [1.499999, 0, 0], [0, 0.5, 0], {
          tangents: {
            linear: [
              [0.0001, 0.5, 0],
              [-0.0001, 0.5, 0],
            ],
          },
          stopAtPenetration: false,
        }),
      tangentialOverlap: () =>
        shapeCast(world, sphere, [1.499999, 0, 0], [0, 0.5, 0], {
          tangents: {
            linear: [
              [0, 0.25, 0],
              [0, 0.75, 0],
            ],
          },
          stopAtPenetration: false,
        }),
      curvedTangentialOverlap: () =>
        shapeCast(world, sphere, [1.499999, 0, 0], [0, 0.5, 0], {
          tangents: {
            linear: [
              [0, 0.5, 0.25],
              [0, 0.5, -0.25],
            ],
          },
          stopAtPenetration: false,
        }),
      edgeReturn: () =>
        shapeCast(world, sphere, [1.4, 0.9, 0], [0, 0, 0], {
          tangents: {
            linear: [
              [0, 2, 0.25],
              [0, -2, -0.25],
            ],
          },
          stopAtPenetration: false,
        }),
      finiteFaceOverlap: () =>
        shapeCast(world, sphere, [1.499999, 0.8, 0], [0, 0, 0.5], {
          tangents: {
            linear: [
              [0, 0.7, 0.5],
              [0, -0.7, 0.5],
            ],
          },
          stopAtPenetration: false,
        }),
    };
  }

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
    // The sphere centre reaches x = 1.5 on return when 2t(1 - t) = 0.25.
    expect(boomerang?.fraction).toBeCloseTo((1 + Math.SQRT1_2) / 2, 6);
    expect(boomerang?.initialOverlap).toBe(false);

    const returnInside = shapeCast(world, sphere, [1.25, 0, 0], [0.05, 0, 0], {
      tangents: {
        linear: [
          [2, 0, 0],
          [-1.9, 0, 0],
        ],
      },
      stopAtPenetration: false,
    });
    expect(returnInside?.collider).toBe(leftCollider);
    expect(returnInside?.fraction).toBeCloseTo((2 + Math.sqrt(2.05)) / 3.9, 6);
    expect(returnInside?.initialOverlap).toBe(false);

    const curvedOverlap = curvedOverlapCasts(world);
    const grazingReturn = curvedOverlap.grazingReturn();
    expect(grazingReturn?.collider).toBe(leftCollider);
    // The gap is -1e-6 + 1e-4 * t * (1 - t). Check the later root.
    expect(grazingReturn?.fraction).toBeCloseTo((1 + Math.sqrt(0.96)) / 2, 4);
    expect(grazingReturn?.initialOverlap).toBe(false);

    const tangentialOverlap = curvedOverlap.tangentialOverlap();
    expect(tangentialOverlap).toBeUndefined();

    const curvedTangentialOverlap = curvedOverlap.curvedTangentialOverlap();
    expect(curvedTangentialOverlap).toBeUndefined();

    const edgeReturn = curvedOverlap.edgeReturn();
    expect(edgeReturn?.collider).toBe(leftCollider);
    // The sphere clears the edge at y = 1.3. Check the return crossing.
    expect(edgeReturn?.fraction).toBeCloseTo((1 + Math.sqrt(0.2)) / 2, 5);
    expect(edgeReturn?.initialOverlap).toBe(false);

    const acceleratesInward = shapeCast(world, sphere, [1.25, 0, 0], [-1, 0, 0], {
      tangents: {
        linear: [
          [0, 0, 0],
          [-2, 0, 0],
        ],
      },
      stopAtPenetration: false,
    });
    expect(acceleratesInward?.collider).toBe(leftCollider);
    expect(acceleratesInward?.fraction).toBe(0);
    expect(acceleratesInward?.initialOverlap).toBe(true);

    const orbitalReturn = shapeCast(world, sphere, [1.25, 0, 0], [0, 0, 0], {
      angularDisplacement: [0, 0, 2 * Math.PI],
      pivot: [1.75, 0, 0],
      stopAtPenetration: false,
    });
    expect(orbitalReturn?.collider).toBe(leftCollider);
    // The orbit crosses x = 1.5 at pi/3 and again at 5pi/3.
    expect(orbitalReturn?.fraction).toBeCloseTo(5 / 6, 6);
    expect(orbitalReturn?.initialOverlap).toBe(false);
  });

  test('ignores a curved overlap that stays tangent near a finite face edge', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'static', position: [0, 0, 0] });
    addCollider(world, body, { shape: { type: 'box', halfExtents: [1, 1, 1] }, density: 1 });

    expect(curvedOverlapCasts(world).finiteFaceOverlap()).toBeUndefined();
  });

  test('samples the curved overlap cases without throwing', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'static', position: [0, 0, 0] });
    addCollider(world, body, { shape: { type: 'box', halfExtents: [1, 1, 1] }, density: 1 });

    for (const [name, cast] of Object.entries(curvedOverlapCasts(world)))
      expect(cast, name).not.toThrow();
  });

  test('ignores a tangential overlap with a small positive rate along an oblique normal', () => {
    const angle = Math.PI / 6;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const rotate = (x: number, y: number, z: number) =>
      [x * cos - y * sin, x * sin + y * cos, z] as const;
    // Give the projected rate a small positive value at roundoff scale.
    const inward = -32 * Number.EPSILON;

    expect(
      timeOfImpact(
        {
          shape: { type: 'sphere', radius: 0.5 },
          position: rotate(1.499999, 0.8, 0),
          displacement: rotate(inward, 0, 0.5),
          tangents: { linear: [rotate(inward, 0.7, 0.5), rotate(inward, -0.7, 0.5)] },
        },
        {
          shape: { type: 'box', halfExtents: [1, 1, 1] },
          position: [0, 0, 0],
          rotation: [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)],
        },
        { stopAtPenetration: false }
      )
    ).toBeUndefined();
  });

  test('ignores a tangential overlap under two curved translations', () => {
    expect(
      timeOfImpact(
        {
          shape: { type: 'sphere', radius: 0.5 },
          position: [1.499999, 0.8, 0],
          displacement: [0.6, 0.1, 0.7],
          tangents: {
            linear: [
              [0.4, 0.9, 0.6],
              [0.8, -0.8, 0.8],
            ],
          },
        },
        {
          shape: { type: 'box', halfExtents: [1, 1, 1] },
          position: [0, 0, 0],
          displacement: [0.6, 0.1, 0.2],
          tangents: {
            linear: [
              [0.4, 0.2, 0.1],
              [0.8, -0.1, 0.3],
            ],
          },
        },
        { stopAtPenetration: false }
      )
    ).toBeUndefined();
  });

  test('does not throw when a separating rotating overlap turns back to closing while still overlapped', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const wall = addBody(world, { type: 'static', position: [0, 0, 0] });
    const wallCollider = addCollider(world, wall, {
      shape: { type: 'box', halfExtents: [1, 1, 1] },
      density: 1,
    });

    const cube = { type: 'box' as const, halfExtents: [0.5, 0.5, 0.5] };
    // Exact repro: cube starts overlapping wall and moves away (+0.2 X) while spinning +0.5 rad about Z.
    // Must not throw 'rotating sweep failed to converge' under slide, stopAtPenetration: false, or timeOfImpact.
    const slideHit = shapeCast(world, cube, [1.2, 0.2, 0], [0.2, 0, 0], {
      angularDisplacement: [0, 0, 0.5],
      slide: true,
    });
    const stopHit = shapeCast(world, cube, [1.2, 0.2, 0], [0.2, 0, 0], {
      angularDisplacement: [0, 0, 0.5],
      stopAtPenetration: false,
    });
    expect(stopHit?.fraction).toBe(slideHit?.fraction);

    const pairHit = timeOfImpact(
      {
        shape: cube,
        position: [1.2, 0.2, 0],
        displacement: [0.2, 0, 0],
        angularDisplacement: [0, 0, 0.5],
      },
      { shape: { type: 'box', halfExtents: [1, 1, 1] }, position: [0, 0, 0] },
      { stopAtPenetration: false }
    );
    expect(pairHit?.fraction).toBe(slideHit?.fraction);

    // Curved overlap that genuinely separates first and then reverses into closing while still overlapped
    // must converge to the turning-point hit instead of exhausting iterations.
    const closingHit = shapeCast(world, cube, [1.15, 0, 0], [-0.1, 0, 0], {
      angularDisplacement: [0, 0, 0.4],
      tangents: {
        linear: [
          [1.2, 0, 0],
          [-1.5, 0, 0],
        ],
      },
      stopAtPenetration: false,
    });
    expect(closingHit?.collider).toBe(wallCollider);
    expect(closingHit?.fraction).toBeGreaterThan(0);
    expect(closingHit?.fraction).toBeLessThan(1);

    // Sweep a deterministic family of 3D overlapping spinning casts (constant spin and curved tangents).
    let state = 0x12345678;
    const next = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 0x100000000;
    };
    const range = (lo: number, hi: number) => lo + (hi - lo) * next();
    for (let i = 0; i < 80; i++) {
      const origin: [number, number, number] = [
        range(1.05, 1.45),
        range(-0.6, 0.6),
        range(-0.6, 0.6),
      ];
      const displacement: [number, number, number] = [
        range(-0.5, 0.8),
        range(-0.5, 0.5),
        range(-0.5, 0.5),
      ];
      const angularDisplacement: [number, number, number] = [
        range(-1.2, 1.2),
        range(-1.2, 1.2),
        range(-1.2, 1.2),
      ];
      expect(() =>
        shapeCast(world, cube, origin, displacement, {
          angularDisplacement,
          slide: true,
        })
      ).not.toThrow();
      expect(() =>
        shapeCast(world, cube, origin, displacement, {
          angularDisplacement,
          tangents: {
            linear: [
              [range(-1, 1), range(-1, 1), range(-1, 1)],
              [range(-1, 1), range(-1, 1), range(-1, 1)],
            ],
            angular: [
              [range(-1, 1), range(-1, 1), range(-1, 1)],
              [range(-1, 1), range(-1, 1), range(-1, 1)],
            ],
          },
          stopAtPenetration: false,
        })
      ).not.toThrow();
    }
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

  test.each([1, 5e-5])('convexHull centres a tetrahedron with axis edges of length %s', (size) => {
    const shape = convexHull([
      [0, 0, 0],
      [size, 0, 0],
      [0, size, 0],
      [0, 0, size],
    ]);
    expect(shape.vertices).toHaveLength(4);
    expect(shape.indices).toHaveLength(4);
    for (const axis of [0, 1, 2]) {
      const coordinates = shape.vertices.map((vertex) => vertex[axis]! / size);
      expect(Math.min(...coordinates)).toBeCloseTo(-0.25, 12);
      expect(Math.max(...coordinates)).toBeCloseTo(0.75, 12);
    }

    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
    addCollider(world, body, { shape, density: 1 });
    expect(getMass(world, body) / size ** 3).toBeCloseTo(1 / 6, 12);

    expect(() =>
      convexHull([
        [0, 0, 0],
        [size, 0, 0],
        [0, size, 0],
        [size, size, 0],
      ])
    ).toThrow(RangeError);
  });

  test('convexPolygon handles rotated collinear grids without failing strict convexity checks', () => {
    const rotate2d = (x: number, y: number, a: number): [number, number] => [
      x * Math.cos(a) - y * Math.sin(a),
      x * Math.sin(a) + y * Math.cos(a),
    ];
    // Specific failing angle reported for a 3x3 unit grid.
    const grid3: [number, number][] = [];
    for (let ix = 0; ix < 3; ix++) {
      for (let iy = 0; iy < 3; iy++) grid3.push(rotate2d(ix, iy, 0.38));
    }
    const poly3 = convexPolygon(grid3);
    expect(poly3.vertices.length).toBeGreaterThanOrEqual(4);

    // Sweep 60 rotated 5x5 grids at off-origin positions.
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    for (let k = 0; k < 60; k++) {
      const angle = (k * 0.1047) % (2 * Math.PI);
      const pts: [number, number][] = [];
      for (let ix = -2; ix <= 2; ix++) {
        for (let iy = -2; iy <= 2; iy++) {
          const [rx, ry] = rotate2d(ix, iy, angle);
          pts.push([rx + 100, ry - 50]);
        }
      }
      const poly = convexPolygon(pts);
      const b = addBody(world, { type: 'dynamic' });
      addCollider(world, b, { shape: poly, density: 1 });
      expect(getMass(world, b)).toBeCloseTo(16, 4);
    }
  });

  test('convexHull handles rotated offset cubes and float32-rounded point clouds', () => {
    const unitCube: [number, number, number][] = [];
    for (const x of [-0.5, 0.5]) {
      for (const y of [-0.5, 0.5]) {
        for (const z of [-0.5, 0.5]) unitCube.push([x, y, z]);
      }
    }
    const rotate3d = (
      [x, y, z]: [number, number, number],
      ax: number,
      ay: number,
      az: number
    ): [number, number, number] => {
      const cx = Math.cos(ax),
        sx = Math.sin(ax);
      const cy = Math.cos(ay),
        sy = Math.sin(ay);
      const cz = Math.cos(az),
        sz = Math.sin(az);
      const y1 = y * cx - z * sx;
      const z1 = y * sx + z * cx;
      const x2 = x * cy + z1 * sy;
      const z2 = -x * sy + z1 * cy;
      return [x2 * cz - y1 * sz, x2 * sz + y1 * cz, z2];
    };

    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    for (let k = 0; k < 40; k++) {
      const ax = k * 0.37 + 0.1;
      const ay = k * 0.53 + 0.2;
      const az = k * 0.71 + 0.3;
      const offsetPts = unitCube.map((p) => {
        const [rx, ry, rz] = rotate3d(p, ax, ay, az);
        return [rx + 1000, ry - 1000, rz + 1000];
      });
      const hull = convexHull(offsetPts);
      const b1 = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
      addCollider(world, b1, { shape: hull, density: 1 });
      expect(getMass(world, b1)).toBeCloseTo(1, 5);

      const f32Pts = unitCube.map((p) => {
        const [rx, ry, rz] = rotate3d(p, ax, ay, az);
        return [Math.fround(rx + 10), Math.fround(ry - 10), Math.fround(rz + 10)];
      });
      const hullF32 = convexHull(f32Pts);
      const b2 = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
      addCollider(world, b2, { shape: hullF32, density: 1 });
      expect(getMass(world, b2)).toBeCloseTo(1, 4);
    }
  });
});
