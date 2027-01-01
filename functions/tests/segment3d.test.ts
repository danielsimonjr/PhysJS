import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  castRayOnShape,
  checksum,
  colliderAabb,
  createQueryIndex,
  createWasmStepper,
  createWorld,
  debugDraw,
  debugRender,
  DebugRenderMode,
  findContacts,
  getCollider,
  getPosition,
  loadScenario,
  overlap,
  pointQuery,
  polyline3d,
  projectPoint,
  projectPointAndGetFeature,
  projectPointOnShape,
  raycast,
  raycastAll,
  restore,
  serializeScenario,
  setColliderShape,
  setTerrainGeometry,
  shapeCast,
  shapeCastAll,
  shapeContact,
  shapeDistance,
  snapshot,
  step,
  stepContinuous,
  timeOfImpact,
  visitRayHits,
  type SegmentShape,
} from '../src/index';

const wasmScalar = createWasmStepper({ simd: 'off' });
const wasmSimd = createWasmStepper({ simd: 'auto' });

describe('3D segment shape', () => {
  it('validates catalog constraints, surface mass rules, and degenerate inputs', () => {
    const w3 = createWorld({ dims: 3 });
    const w2 = createWorld({ dims: 2 });
    const s2 = addBody(w2, { type: 'static' });
    const s3 = addBody(w3, { type: 'static' });
    const d3 = addBody(w3, { type: 'dynamic' });

    const valid: SegmentShape = {
      type: 'segment',
      vertices: [
        [-1, 0, 0],
        [1, 0, 0],
      ],
    };

    // Wrong world dimension
    expect(() => addCollider(w2, s2, { shape: valid, density: 1 })).toThrow();
    // Coincident endpoints
    expect(() =>
      addCollider(w3, s3, {
        shape: {
          type: 'segment',
          vertices: [
            [1, 2, 3],
            [1, 2, 3],
          ],
        },
        density: 1,
      })
    ).toThrow(/distinct/);
    // Extra vertices
    expect(() =>
      addCollider(w3, s3, {
        shape: {
          type: 'segment',
          vertices: [
            [0, 0, 0],
            [1, 0, 0],
            [2, 0, 0],
          ] as unknown as SegmentShape['vertices'],
        },
        density: 1,
      })
    ).toThrow();
    // NaN / Infinity
    expect(() =>
      addCollider(w3, s3, {
        shape: {
          type: 'segment',
          vertices: [
            [0, Number.NaN, 0],
            [1, 0, 0],
          ],
        },
        density: 1,
      })
    ).toThrow();
    // Surface shape cannot contribute mass or use 2D chain / fixInternalEdges options
    expect(() =>
      addCollider(w3, s3, { shape: valid, density: 1, contributesMass: true })
    ).toThrow();
    expect(() => addCollider(w3, s3, { shape: valid, density: 1, oneSided: true })).toThrow();
    expect(() =>
      addCollider(w3, s3, { shape: valid, density: 1, fixInternalEdges: true })
    ).toThrow();
    // Dynamic body with only a surface segment and no explicit mass has zero mass on step
    expect(() => addCollider(w3, d3, { shape: valid, density: 1 })).not.toThrow();

    // Off-origin segment has tight world AABB
    const off: SegmentShape = {
      type: 'segment',
      vertices: [
        [2, 1, -3],
        [4, 3, -1],
      ],
    };
    const h = addCollider(w3, s3, { shape: off, density: 1 });
    const aabb = colliderAabb(w3, getCollider(w3, h)!);
    expect(aabb.min).toEqual([2, 1, -3]);
    expect(aabb.max).toEqual([4, 3, -1]);
  });

  it('computes exact narrowphase distances and contacts across all 3D shape families including off-origin segments', () => {
    const segX: SegmentShape = {
      type: 'segment',
      vertices: [
        [-1, 0, 0],
        [1, 0, 0],
      ],
    };
    // Segment - Sphere
    const dSphere = shapeDistance(
      { shape: segX, position: [0, 0, 0] },
      { shape: { type: 'sphere', radius: 0.25 }, position: [0.3, 1, 0] }
    );
    expect(dSphere.distance).toBeCloseTo(0.75, 10);
    expect(dSphere.pointA[0]).toBeCloseTo(0.3, 10);
    expect(dSphere.pointA[1]).toBeCloseTo(0, 10);

    // Segment - Segment skew separated
    const segZ: SegmentShape = {
      type: 'segment',
      vertices: [
        [0, 0, -1],
        [0, 0, 1],
      ],
    };
    const dSkew = shapeDistance(
      { shape: segX, position: [0, 0, 0] },
      { shape: segZ, position: [0.2, 0.5, 0] }
    );
    expect(dSkew.distance).toBeCloseTo(0.5, 10);
    expect(dSkew.pointA[0]).toBeCloseTo(0.2, 12);
    expect(dSkew.pointA[1]).toBeCloseTo(0, 12);
    expect(dSkew.pointA[2]).toBeCloseTo(0, 12);
    expect(dSkew.pointB[0]).toBeCloseTo(0.2, 12);
    expect(dSkew.pointB[1]).toBeCloseTo(0.5, 12);
    expect(dSkew.pointB[2]).toBeCloseTo(0, 12);

    // Off-origin intersecting crossing 3D segments (verifies Proxy.center midpoint fix)
    const offA: SegmentShape = {
      type: 'segment',
      vertices: [
        [2, 0, 0],
        [4, 0, 0],
      ],
    };
    const offB: SegmentShape = {
      type: 'segment',
      vertices: [
        [3, 0, -1],
        [3, 0, 1],
      ],
    };
    const crossContact = shapeContact(
      { shape: offA, position: [0, 0, 0] },
      { shape: offB, position: [0, 0, 0] }
    );
    expect(crossContact).toBeDefined();
    expect(crossContact!.separation).toBeCloseTo(0, 10);
    expect(Math.abs(crossContact!.normal[1]!)).toBeCloseTo(1, 10);
    expect(crossContact!.pointA[0]).toBeCloseTo(3, 10);
    expect(crossContact!.pointA[2]).toBeCloseTo(0, 10);

    // Off-origin collinear overlapping segments
    const offC: SegmentShape = {
      type: 'segment',
      vertices: [
        [3, 0, 0],
        [5, 0, 0],
      ],
    };
    const colContact = shapeContact(
      { shape: offA, position: [0, 0, 0] },
      { shape: offC, position: [0, 0, 0] }
    );
    expect(colContact).toBeDefined();
    expect(colContact!.pointA[0]).toBeCloseTo(3.5, 10);
    expect(Math.abs(colContact!.normal[0]!)).toBeCloseTo(0, 10);

    // Parallel 3D segments touching produce a 2-point manifold
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const a = addBody(w, { type: 'static', position: [0, 0, 0] });
    const b = addBody(w, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 1, 1],
      position: [0, 0, 0],
    });
    addCollider(w, a, { shape: segX, density: 1 });
    addCollider(w, b, {
      shape: {
        type: 'segment',
        vertices: [
          [-0.5, 0, 0],
          [1.5, 0, 0],
        ],
      },
      density: 1,
    });
    const parallel = findContacts(w);
    expect(parallel).toHaveLength(1);
    expect(parallel[0]!.points.length).toBe(2);

    // Segment - Box resting flat produces 2-point manifold, penetrating gives finite EPA depth
    const wBox = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const ground = addBody(wBox, { type: 'static', position: [0, 0, 0] });
    const boxBody = addBody(wBox, { type: 'dynamic', position: [0, 0.45, 0] });
    addCollider(wBox, ground, { shape: segX, density: 1 });
    addCollider(wBox, boxBody, {
      shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
      density: 1,
    });
    const boxContacts = findContacts(wBox);
    expect(boxContacts).toHaveLength(1);
    expect(boxContacts[0]!.points.length).toBe(2);
    expect(boxContacts[0]!.points[0]!.depth).toBeCloseTo(0.05, 6);

    // Segment - Triangle (piercing & coplanar overlap remain finite with no NaN)
    const tri = {
      type: 'triangle' as const,
      vertices: [
        [-1, 0, -1],
        [1, 0, -1],
        [0, 0, 1],
      ] as const,
    };
    const pierce = shapeContact(
      {
        shape: {
          type: 'segment',
          vertices: [
            [0, -0.5, 0],
            [0, 0.5, 0],
          ],
        },
        position: [0, 0, 0],
      },
      { shape: tri, position: [0, 0, 0] }
    );
    expect(pierce).toBeDefined();
    expect(pierce!.normal.every(Number.isFinite)).toBe(true);
    const coplanar = shapeContact(
      { shape: segX, position: [0, 0, 0] },
      { shape: tri, position: [0, 0, 0] }
    );
    expect(coplanar).toBeDefined();
    expect(coplanar!.normal.every(Number.isFinite)).toBe(true);

    // Segment - HalfSpace (parallel -> 2 points, tilted -> 1 point)
    const wHs = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const hs = addBody(wHs, { type: 'static' });
    addCollider(wHs, hs, { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1 });
    const rod = addBody(wHs, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: [0, 0, 0] });
    addCollider(wHs, rod, { shape: segX, density: 1 });
    expect(findContacts(wHs)[0]!.points.length).toBe(2);
  });

  it('supports raycast, projection, overlap, pointQuery, shapeCast, timeOfImpact and QueryIndex', () => {
    const seg: SegmentShape = {
      type: 'segment',
      vertices: [
        [-1, 0, 0],
        [1, 0, 0],
      ],
    };

    // Standalone raycast: perpendicular, oblique, near-miss, collinear, starting-on-segment solid/hollow
    const perp = castRayOnShape({ shape: seg, position: [0, 0, 0] }, [0.25, 2, 0], [0, -1, 0]);
    expect(perp?.distance).toBeCloseTo(2, 10);
    expect(perp?.normal).toEqual([0, 1, 0]);

    const invS2 = Math.SQRT1_2;
    const oblique = castRayOnShape(
      { shape: seg, position: [0, 0, 0] },
      [-1, 1, 0],
      [invS2, -invS2, 0]
    );
    expect(oblique?.distance).toBeCloseTo(Math.SQRT2, 10);
    // Outward normal is perpendicular to the segment (+X) and opposes ray direction
    expect(oblique!.normal[0]).toBeCloseTo(0, 10);
    expect(oblique!.normal[1]).toBeCloseTo(1, 10);
    expect(oblique!.normal[2]).toBeCloseTo(0, 10);

    // Near miss beyond tolerance
    expect(
      castRayOnShape({ shape: seg, position: [0, 0, 0] }, [0, 2, 1e-5], [0, -1, 0])
    ).toBeUndefined();

    // Collinear hitting endpoint a = [-1, 0, 0]
    const collinear = castRayOnShape({ shape: seg, position: [0, 0, 0] }, [-3, 0, 0], [1, 0, 0]);
    expect(collinear?.distance).toBeCloseTo(2, 10);
    expect(collinear?.normal).toEqual([-1, 0, 0]);

    // Ray starting ON the segment with solid: true and solid: false both return t = 0
    const onSolid = castRayOnShape(
      { shape: seg, position: [0, 0, 0] },
      [0, 0, 0],
      [0, -1, 0],
      Infinity,
      { solid: true }
    );
    const onHollow = castRayOnShape(
      { shape: seg, position: [0, 0, 0] },
      [0, 0, 0],
      [0, -1, 0],
      Infinity,
      { solid: false }
    );
    expect(onSolid?.distance).toBe(0);
    expect(onHollow?.distance).toBe(0);

    // Point projection & Parry3D-compatible feature IDs
    const mid = projectPointOnShape({ shape: seg, position: [0, 0, 0] }, [0.2, 0.6, -0.8]);
    expect(mid.point[0]).toBeCloseTo(0.2, 12);
    expect(mid.point[1]).toBeCloseTo(0, 12);
    expect(mid.point[2]).toBeCloseTo(0, 12);
    expect(mid.distance).toBeCloseTo(1, 10);
    expect(mid.signedDistance).toBeCloseTo(1, 10);
    expect(mid.inside).toBe(false);
    expect(mid.feature.type).toBe('edge');
    expect(mid.feature.id).toBe(0);
    expect(mid.feature.vertices).toEqual([0, 1]);
    expect(mid.feature.weights![0]).toBeCloseTo(0.4, 12);
    expect(mid.feature.weights![1]).toBeCloseTo(0.6, 12);

    const endA = projectPointOnShape({ shape: seg, position: [0, 0, 0] }, [-3, 4, 0]);
    expect(endA.point).toEqual([-1, 0, 0]);
    expect(endA.feature).toEqual({ type: 'vertex', id: 0, vertices: [0], weights: [1] });

    const endB = projectPointOnShape({ shape: seg, position: [0, 0, 0] }, [5, 0, 0]);
    expect(endB.point).toEqual([1, 0, 0]);
    expect(endB.feature).toEqual({ type: 'vertex', id: 1, vertices: [1], weights: [1] });

    const onSeg = projectPointOnShape({ shape: seg, position: [0, 0, 0] }, [0, 0, 0]);
    expect(onSeg.distance).toBe(0);
    expect(onSeg.inside).toBe(true);
    expect(Math.hypot(...onSeg.normal)).toBeCloseTo(1, 10);

    // Scene queries across both linear (< 8 colliders) and BVH (>= 8 colliders) paths + QueryIndex
    for (const extra of [0, 10]) {
      const w = createWorld({ dims: 3, solver: { broadphase: 'tree' } });
      const b = addBody(w, { type: 'static', position: [0, 1, 0] });
      const h = addCollider(w, b, { shape: seg, density: 1 });
      for (let i = 0; i < extra; i++)
        addCollider(w, addBody(w, { type: 'static', position: [20 + i * 2, 0, 0] }), {
          shape: { type: 'sphere', radius: 0.2 },
          density: 1,
        });
      const idx = createQueryIndex(w);

      const rHit = raycast(w, [0, 3, 0], [0, -1, 0], 10, { features: true });
      expect(rHit?.collider).toBe(h);
      expect(rHit?.distance).toBeCloseTo(2, 10);
      expect(rHit?.feature?.type).toBe('edge');
      expect(raycastAll(w, [0, 3, 0], [0, -1, 0])).toHaveLength(1);
      expect(idx.raycast([0, 3, 0], [0, -1, 0])?.collider).toBe(h);

      // Oblique ray aimed at an axis-aligned 3D segment (flat on Y and Z) must not be
      // rejected by the broadphase / BVH AABB slab test before the kernel tolerance applies.
      const obliqueOrigin: [number, number, number] = [0, 4, 1];
      const obliqueDir: [number, number, number] = [0, -3, -1];
      const shapeHit = castRayOnShape(
        { shape: seg, position: [0, 1, 0] },
        obliqueOrigin,
        obliqueDir
      );
      expect(shapeHit).toBeDefined();
      const obliqueHit = raycast(w, obliqueOrigin, obliqueDir, 10, { features: true });
      expect(obliqueHit?.collider).toBe(h);
      expect(obliqueHit?.distance).toBeCloseTo(shapeHit!.distance, 9);
      expect(raycastAll(w, obliqueOrigin, obliqueDir)).toHaveLength(1);
      expect(idx.raycast(obliqueOrigin, obliqueDir)?.collider).toBe(h);
      expect(idx.raycastAll(obliqueOrigin, obliqueDir)).toHaveLength(1);

      // Sweep 150 deterministic oblique aimed rays across x-, y-, and z-aligned segments.
      let seed = 0x51a7c0de;
      const rnd = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 0x100000000;
      };
      for (let i = 0; i < 150; i++) {
        const tx = -0.9 + 1.8 * rnd();
        const oy = 1 + (rnd() > 0.5 ? 1 : -1) * (0.5 + 4 * rnd());
        const oz = (rnd() > 0.5 ? 1 : -1) * (0.5 + 4 * rnd());
        const ox = tx + (rnd() - 0.5) * 4;
        const dir: [number, number, number] = [tx - ox, 1 - oy, -oz];
        const expected = castRayOnShape({ shape: seg, position: [0, 1, 0] }, [ox, oy, oz], dir);
        expect(expected).toBeDefined();
        const hit = raycast(w, [ox, oy, oz], dir);
        expect(hit?.collider).toBe(h);
        expect(hit?.distance).toBeCloseTo(expected!.distance, 8);
        expect(raycastAll(w, [ox, oy, oz], dir)).toHaveLength(1);
        expect(idx.raycast([ox, oy, oz], dir)?.collider).toBe(h);
      }

      // Verify y- and z-aligned segments also hit 100% of aimed oblique rays.
      for (const verts of [
        [
          [0, -1, 0],
          [0, 1, 0],
        ],
        [
          [0, 0, -1],
          [0, 0, 1],
        ],
      ] as const) {
        const wa = createWorld({ dims: 3, solver: { broadphase: 'tree' } });
        const segAxis = { type: 'segment' as const, vertices: verts };
        const ha = addCollider(wa, addBody(wa, { type: 'static' }), { shape: segAxis, density: 1 });
        for (let i = 0; i < extra; i++)
          addCollider(wa, addBody(wa, { type: 'static', position: [20 + i * 2, 0, 0] }), {
            shape: { type: 'sphere', radius: 0.2 },
            density: 1,
          });
        const idxa = createQueryIndex(wa);
        for (let i = 0; i < 40; i++) {
          const t = -0.8 + 1.6 * rnd();
          const target: [number, number, number] = [
            verts[1][0] * t,
            verts[1][1] * t,
            verts[1][2] * t,
          ];
          const origin: [number, number, number] = [
            target[0] + (rnd() > 0.5 ? 1 : -1) * (1 + 3 * rnd()),
            target[1] + (rnd() > 0.5 ? 1 : -1) * (1 + 3 * rnd()),
            target[2] + (rnd() > 0.5 ? 1 : -1) * (1 + 3 * rnd()),
          ];
          const dir: [number, number, number] = [
            target[0] - origin[0],
            target[1] - origin[1],
            target[2] - origin[2],
          ];
          expect(raycast(wa, origin, dir)?.collider).toBe(ha);
          expect(raycastAll(wa, origin, dir)).toHaveLength(1);
          expect(idxa.raycast(origin, dir)?.collider).toBe(ha);
        }
      }

      expect(projectPoint(w, [0, 2, 0])?.point).toEqual([0, 1, 0]);
      expect(projectPointAndGetFeature(w, [0, 2, 0])?.feature.type).toBe('edge');
      expect(overlap(w, { type: 'sphere', radius: 0.5 }, [0, 1.25, 0])).toEqual([h]);
      expect(pointQuery(w, [0, 1, 0])).toEqual([h]);

      const sc = shapeCast(w, { type: 'sphere', radius: 0.25 }, [0, 3, 0], [0, -4, 0]);
      expect(sc?.collider).toBe(h);
      expect(sc?.distance).toBeCloseTo(1.75, 6);
      expect(shapeCastAll(w, { type: 'sphere', radius: 0.25 }, [0, 3, 0], [0, -4, 0])).toHaveLength(
        1
      );
      expect(idx.shapeCast({ type: 'sphere', radius: 0.25 }, [0, 3, 0], [0, -4, 0])?.collider).toBe(
        h
      );
    }

    // Pairwise timeOfImpact with translating segment
    const toi = timeOfImpact(
      { shape: seg, position: [0, 2, 0], displacement: [0, -4, 0] },
      { shape: { type: 'sphere', radius: 0.5 }, position: [0, 0, 0], displacement: [0, 0, 0] }
    );
    expect(toi?.fraction).toBeCloseTo(0.375, 6);
  });

  for (const [query, extraColliders] of [
    ['linear', 0],
    ['BVH', 10],
  ] as const) {
    it(`preserves scaled segment ray tolerance in ${query} and snapshot queries`, () => {
      const world = createWorld({ dims: 3, solver: { broadphase: 'tree' } });
      const shape: SegmentShape = {
        type: 'segment',
        vertices: [
          [-1, 0, 0],
          [1, 0, 0],
        ],
      };
      const handle = addCollider(world, addBody(world, { type: 'static' }), { shape, density: 1 });
      for (let i = 0; i < extraColliders; i++)
        addCollider(world, addBody(world, { type: 'static', position: [20 + i * 2, 0, 0] }), {
          shape: { type: 'sphere', radius: 0.2 },
          density: 1,
        });

      const index = createQueryIndex(world);
      const direction = [0, -1, 0];
      // The kernel admits both offsets because its tolerance scales with ray distance.
      for (const origin of [
        [0, 2, 1.5e-9],
        [0, 1000, 5e-7],
      ]) {
        const expected = castRayOnShape({ shape, position: [0, 0, 0] }, origin, direction);
        expect(expected?.distance).toBe(origin[1]);
        expect(raycast(world, origin, direction)?.collider).toBe(handle);
        expect(index.raycast(origin, direction)?.collider).toBe(handle);
        expect(raycastAll(world, origin, direction).map((hit) => hit.collider)).toEqual([handle]);
        expect(index.raycastAll(origin, direction).map((hit) => hit.collider)).toEqual([handle]);

        const translation = [0, -2 * origin[1]!, 0];
        const live = visitRayHits(world, origin, translation, (hit) => {
          expect(hit.collider).toBe(handle);
          return hit.fraction;
        });
        const captured = index.visitRayHits(origin, translation, (hit) => {
          expect(hit.collider).toBe(handle);
          return hit.fraction;
        });
        expect(live).toMatchObject({ visited: 1, maxFraction: 0.5 });
        expect(captured).toEqual(live);
      }
    });
  }

  it('supports dynamics, polyline3d, CCD, live edits, debug render, scenarios, snapshots and WASM parity', () => {
    const run = (advance: typeof step) => {
      const w = createWorld({ dims: 3, gravity: [0, -9.81, 0], solver: { slop: 0.0005 } });
      const rail = addBody(w, { type: 'static' });
      const railHandles = addColliders(
        w,
        rail,
        polyline3d(
          [
            [-2, 0, -0.3],
            [2, 0, -0.3],
            [2, 0, 0.3],
            [-2, 0, 0.3],
          ],
          { closed: true, restitution: 0 }
        )
      );
      expect(railHandles).toHaveLength(4);
      const ball = addBody(w, { type: 'dynamic', position: [0, 1, 0] });
      addCollider(w, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1, restitution: 0 });
      const initial = snapshot(w);
      for (let i = 0; i < 60; i++) advance(w, 1 / 60);
      const settledY = getPosition(w, ball)[1]!;
      const finalHash = checksum(w);

      // Snapshot rollback matches bit-identically
      restore(w, initial);
      for (let i = 0; i < 60; i++) advance(w, 1 / 60);
      expect(checksum(w)).toBe(finalHash);
      return { w, railHandles, settledY, finalHash };
    };

    const ts = run(step);
    const sc = run(wasmScalar);
    const si = run(wasmSimd);
    // Ball of radius 0.5 resting on parallel rails at z = ±0.3 settles at y = sqrt(0.5^2 - 0.3^2) = 0.4
    expect(ts.settledY).toBeCloseTo(0.4, 2);
    expect(sc.finalHash).toBe(ts.finalHash);
    expect(si.finalHash).toBe(ts.finalHash);

    // Live setColliderShape & setTerrainGeometry edits
    setColliderShape(ts.w, ts.railHandles[0]!, {
      type: 'segment',
      vertices: [
        [-3, 0, 0],
        [3, 0, 0],
      ],
    });
    setTerrainGeometry(
      ts.w,
      ts.railHandles,
      polyline3d(
        [
          [-1, 0, 0],
          [1, 0, 0],
          [1, 0, 1],
          [-1, 0, 1],
        ],
        { closed: true }
      )
    );
    expect(getCollider(ts.w, ts.railHandles[0]!)!.shape.type).toBe('segment');

    // Debug render & debugDraw emit segment wireframes
    const lines: number[] = [];
    debugDraw(ts.w, { line: (_h, a, b) => lines.push(a[0]!, b[0]!) });
    expect(lines.length).toBeGreaterThan(0);
    const buf = debugRender(ts.w, { mode: DebugRenderMode.COLLIDER_SHAPES });
    expect(buf.vertices.length).toBeGreaterThan(0);

    // CCD stops a fast sphere crossing a thin 3D segment
    const wCcd = createWorld({ dims: 3, gravity: [0, 0, 0] });
    addCollider(wCcd, addBody(wCcd, { type: 'static' }), {
      shape: {
        type: 'segment',
        vertices: [
          [-2, 0, 0],
          [2, 0, 0],
        ],
      },
      density: 1,
    });
    const bullet = addBody(wCcd, {
      type: 'dynamic',
      position: [0, 2, 0],
      linearVelocity: [0, -100, 0],
    });
    addCollider(wCcd, bullet, { shape: { type: 'sphere', radius: 0.25 }, density: 1 });
    expect(stepContinuous(wCcd, 0.05)).toBeGreaterThan(1);
    expect(getPosition(wCcd, bullet)[1]!).toBeGreaterThanOrEqual(0.2);

    // JSON & YAML scenario round-trip
    const yaml = serializeScenario(
      {
        version: 1,
        world: { dims: 3 },
        assets: [
          {
            id: 'rail',
            body: { type: 'static' },
            colliders: [
              {
                shape: {
                  type: 'segment',
                  vertices: [
                    [-1, 0, 0],
                    [1, 0, 0],
                  ],
                },
                density: 1,
              },
            ],
          },
        ],
        instances: [{ id: 'r1', asset: 'rail' }],
      },
      'yaml'
    );
    const reloaded = loadScenario(yaml, 'yaml');
    expect(Array.from(reloaded.world.colliders.byHandle.values())[0]!.shape).toEqual({
      type: 'segment',
      vertices: [
        [-1, 0, 0],
        [1, 0, 0],
      ],
    });
  });

  it('validates polyline3d indexed and closed options', () => {
    const indexed = polyline3d(
      [
        [0, 0, 0],
        [2, 0, 0],
        [2, 2, 0],
      ],
      { indices: [0, 1, 1, 2, 2, 0], friction: 0.4 }
    );
    expect(indexed).toHaveLength(3);
    expect(indexed[0]!.shape.type).toBe('segment');
    expect(indexed[0]!.offset).toEqual([1, 0, 0]);
    expect(indexed[0]!.friction).toBe(0.4);

    expect(() =>
      polyline3d(
        [
          [0, 0, 0],
          [1, 0, 0],
          [1, 1, 0],
        ],
        { closed: true, indices: [0, 1] }
      )
    ).toThrow(/closed/);
    expect(() =>
      polyline3d(
        [
          [0, 0, 0],
          [1, 0, 0],
        ],
        { indices: [0, 1, 1] }
      )
    ).toThrow(/pairs/);
    expect(() =>
      polyline3d(
        [
          [0, 0, 0],
          [1, 0, 0],
        ],
        { indices: [0, 5] }
      )
    ).toThrow(/index/);
  });

  it('rejects oneSided on a 3D polyline just as addCollider rejects it on a segment', () => {
    const vertices = [
      [0, 0, 0],
      [1, 0, 0],
    ];
    const world = createWorld({ dims: 3 });
    const ground = addBody(world, { type: 'static' });
    const segment = polyline3d(vertices)[0]!;
    expect(segment.shape.type).toBe('segment');
    for (const oneSided of [true, false, 1]) {
      const options = { oneSided } as never;
      const expected = new TypeError('chain settings require a segment2d');
      expect(() =>
        addCollider(world, ground, { ...segment, oneSided: oneSided as boolean })
      ).toThrow(expected);
      expect(() => polyline3d(vertices, options)).toThrow(expected);
    }
    expect(() => addCollider(world, ground, segment)).not.toThrow();
  });
});
