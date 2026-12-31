import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addColliders,
  convexDecomposition,
  createWorld,
  decomposeMesh,
  getMass,
  pointQuery,
  principalCompound,
  raycast,
  shapeCast,
  type ColliderDescriptor,
} from '../src/index';
import native from './fixtures/rapier-decomposition.json';

const L = [
  [0, 0],
  [3, 0],
  [3, 1],
  [1, 1],
  [1, 3],
  [0, 3],
];

function prism(loop: number[][], triangles: number[][], z0 = 0, z1 = 1) {
  const n = loop.length;
  const vertices = [...loop.map((p) => [...p, z0]), ...loop.map((p) => [...p, z1])];
  const caps = triangles.flatMap(([i, j, k]) => [k!, j!, i!, i! + n, j! + n, k! + n]);
  const sides = loop.flatMap((_, i) => {
    const j = (i + 1) % n;
    return [i, j, j + n, i, j + n, i + n];
  });
  return { vertices, indices: [...caps, ...sides] };
}

const solidL = prism(L, [
  [0, 1, 2],
  [0, 2, 3],
  [0, 3, 5],
  [3, 4, 5],
]);

/** Oblique concave V-wedge (non-axis-aligned faces) where box packing creates many stair-steps. */
function makeObliqueWedge() {
  const profile = [
    [0, 0],
    [4, 0],
    [3, 3],
    [2, 1.2],
    [1, 3],
  ];
  return prism(profile, [
    [0, 1, 3],
    [1, 2, 3],
    [0, 3, 4],
  ]);
}

/** Genus-one square torus/frame with a through-hole. */
function makeTunnel() {
  const square = (a: number, b: number, z: number) => [
    [a, a, z],
    [b, a, z],
    [b, b, z],
    [a, b, z],
  ];
  const vertices = [...square(0, 4, 0), ...square(1, 3, 0), ...square(0, 4, 1), ...square(1, 3, 1)];
  const indices: number[] = [];
  const quad = (a: number, b: number, c: number, d: number) => indices.push(a, b, c, a, c, d);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(i, j, j + 4, i + 4);
    quad(i + 8, j + 8, j + 12, i + 12);
    quad(i, j, j + 8, i + 8);
    quad(i + 4, j + 4, j + 12, i + 12);
  }
  return { vertices, indices };
}

/** Open U-shaped tray (non-closed triangle soup, 3 walls, no thickness). */
function makeOpenTray() {
  const vertices = [
    // Bottom plate z = 0
    [0, 0, 0],
    [3, 0, 0],
    [3, 2, 0],
    [0, 2, 0],
    // Left wall x = 0, z in [0, 1.5]
    [0, 0, 1.5],
    [0, 2, 1.5],
    // Right wall x = 3, z in [0, 1.5]
    [3, 0, 1.5],
    [3, 2, 1.5],
  ];
  const indices = [
    0,
    1,
    2,
    0,
    2,
    3, // floor
    0,
    3,
    5,
    0,
    5,
    4, // left wall
    1,
    6,
    7,
    1,
    7,
    2, // right wall
  ];
  return { vertices, indices };
}

function buildWorld(parts: ColliderDescriptor[]) {
  const w = createWorld({ dims: 3 });
  const frame = principalCompound(w, parts);
  const body = addBody(w, { type: 'dynamic', position: frame.position, rotation: frame.rotation });
  addColliders(w, body, frame.colliders);
  return { w, body, mass: getMass(w, body), center: frame.position };
}

describe('V-HACD fitted convex hull decomposition', () => {
  it('matches Rapier 3D L-prism reference geometry, recess clearance, and minimal hull count', () => {
    const ref3d = native.find((r) => r.dims === 3)!;
    const parts = decomposeMesh(solidL.vertices, solidL.indices, {
      mode: 'vhacd',
      resolution: 18,
      concavity: 0.005,
      maxConvexHulls: 8,
    });
    // L-prism collapses cleanly into 2 convex parts after greedy merging.
    expect(parts.length).toBe(2);
    const { w, mass, center } = buildWorld(parts);
    expect(Math.abs(mass - ref3d.mass) / 5).toBeLessThan(0.05);
    for (let k = 0; k < 3; k++) {
      expect(Math.abs(center[k]! - ref3d.centroid[k]!)).toBeLessThan(0.08);
    }
    const probes = [
      [0.5, 0.5, 0.5],
      [0.5, 2, 0.5],
      [2, 0.5, 0.5],
      [1.5, 1.5, 0.5],
      [2.5, 2.5, 0.5],
      [3.5, 0.5, 0.5],
    ];
    expect(probes.map((p) => pointQuery(w, p).length > 0)).toEqual(ref3d.inside);
    expect(raycast(w, [0.5, 4, 0.5], [0, -4, 0])!.distance).toBeCloseTo(1, 1);
    expect(raycast(w, [2, 4, 0.5], [0, -4, 0])!.distance).toBeCloseTo(3, 1);
    expect(raycast(w, [3.5, 4, 0.5], [0, -4, 0])).toBeUndefined();
  });

  it('produces far fewer fitted convex hulls than voxel box packing on an oblique concave wedge', () => {
    const wedge = makeObliqueWedge();
    const voxelBoxes = decomposeMesh(wedge.vertices, wedge.indices, {
      mode: 'voxels',
      resolution: 16,
      maxConvexHulls: 512,
    });
    const hulls = decomposeMesh(wedge.vertices, wedge.indices, {
      mode: 'vhacd',
      resolution: 16,
      concavity: 0.02,
      maxConvexHulls: 8,
    });
    expect(hulls.length).toBeLessThanOrEqual(8);
    expect(hulls.length).toBeLessThan(voxelBoxes.length);
    expect(hulls.some((p) => p.shape.type === 'convexPolyhedron')).toBe(true);

    // Concave notch between the two oblique horns must remain open.
    const { w } = buildWorld(hulls);
    expect(pointQuery(w, [2, 2.4, 0.5])).toHaveLength(0);
    expect(pointQuery(w, [1.2, 2.0, 0.5]).length).toBeGreaterThan(0);
    expect(pointQuery(w, [2.8, 2.0, 0.5]).length).toBeGreaterThan(0);
  });

  it('preserves a genus-one tunnel in both flood and raycast fill modes', () => {
    const tunnel = makeTunnel();
    for (const fillMode of ['flood', 'raycast'] as const) {
      const parts = decomposeMesh(tunnel.vertices, tunnel.indices, {
        mode: 'vhacd',
        resolution: 16,
        concavity: 0.01,
        maxConvexHulls: 8,
        fillMode,
      });
      expect(parts.length).toBeGreaterThanOrEqual(4);
      expect(parts.length).toBeLessThanOrEqual(8);
      const { w } = buildWorld(parts);
      // Sphere passes cleanly through the central [1..3] x [1..3] tunnel.
      expect(shapeCast(w, { type: 'sphere', radius: 0.5 }, [2, 2, 3], [0, 0, -6])).toBeUndefined();
      // Sphere hits the solid rim at x = 0.5.
      expect(shapeCast(w, { type: 'sphere', radius: 0.2 }, [0.5, 2, 3], [0, 0, -6])).toBeDefined();
    }
  });

  it('decomposes open non-manifold triangle soups with fillMode: "surface" and respects concavity/vertex caps', () => {
    const tray = makeOpenTray();
    // Exact mode rejects open shells, while surface V-HACD succeeds.
    expect(() => decomposeMesh(tray.vertices, tray.indices)).toThrow(/closed/);
    const parts = convexDecomposition(tray.vertices, tray.indices, {
      dims: 3,
      resolution: 12,
      fillMode: 'surface',
      concavity: 0.02,
      maxConvexHulls: 6,
      maxVerticesPerHull: 10,
    });
    expect(parts.length).toBeGreaterThanOrEqual(2);
    expect(parts.length).toBeLessThanOrEqual(6);
    for (const p of parts) {
      if (p.shape.type === 'convexPolyhedron') {
        expect(p.shape.vertices.length).toBeLessThanOrEqual(10);
      }
    }
    const { w } = buildWorld(parts);
    // Open interior above the tray floor between x=0 and x=3 stays empty!
    expect(pointQuery(w, [1.5, 1.0, 1.0])).toHaveLength(0);
    // Floor and walls are solid.
    expect(pointQuery(w, [1.5, 1.0, 0.05]).length).toBeGreaterThan(0);
    expect(pointQuery(w, [0.05, 1.0, 1.0]).length).toBeGreaterThan(0);
    expect(pointQuery(w, [2.95, 1.0, 1.0]).length).toBeGreaterThan(0);
  });

  it('is deterministic and validates all V-HACD options cleanly', () => {
    const wedge = makeObliqueWedge();
    const opts = {
      concavity: 0.015,
      resolution: 12,
      alpha: 0.05,
      beta: 0.05,
      planeDownsampling: 2,
      convexHullDownsampling: 2,
      maxConvexHulls: 6,
      maxVerticesPerHull: 12,
    } as const;
    const first = decomposeMesh(wedge.vertices, wedge.indices, opts);
    const second = decomposeMesh(wedge.vertices, wedge.indices, opts);
    expect(second).toEqual(first);

    expect(() =>
      decomposeMesh(wedge.vertices, wedge.indices, { mode: 'bogus' as never })
    ).toThrow();
    expect(() =>
      decomposeMesh(wedge.vertices, wedge.indices, { mode: 'exact', resolution: 8 })
    ).toThrow();
    expect(() => decomposeMesh(wedge.vertices, wedge.indices, { mode: 'voxels' })).toThrow();
    expect(() =>
      decomposeMesh(wedge.vertices, wedge.indices, {
        mode: 'voxels',
        resolution: 8,
        concavity: 0.1,
      })
    ).toThrow();
    expect(() => decomposeMesh(wedge.vertices, wedge.indices, { concavity: -0.1 })).toThrow();
    expect(() => decomposeMesh(wedge.vertices, wedge.indices, { concavity: 1.5 })).toThrow();
    expect(() => decomposeMesh(wedge.vertices, wedge.indices, { alpha: Number.NaN })).toThrow();
    expect(() => decomposeMesh(wedge.vertices, wedge.indices, { beta: 2 })).toThrow();
    expect(() => decomposeMesh(wedge.vertices, wedge.indices, { planeDownsampling: 0 })).toThrow();
    expect(() =>
      decomposeMesh(wedge.vertices, wedge.indices, { convexHullDownsampling: 17 })
    ).toThrow();
    expect(() => decomposeMesh(wedge.vertices, wedge.indices, { maxVerticesPerHull: 3 })).toThrow();
    expect(() =>
      decomposeMesh(wedge.vertices, wedge.indices, { fillMode: 'invalid' as never })
    ).toThrow();
  });
});
