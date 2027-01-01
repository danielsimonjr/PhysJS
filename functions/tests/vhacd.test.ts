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

/** Closed box with consistent outward winding, appended to a shared triangle soup. */
function addBox(soup: { vertices: number[][]; indices: number[] }, min: number[], max: number[]) {
  const [x0, y0, z0] = min as [number, number, number];
  const [x1, y1, z1] = max as [number, number, number];
  const box = prism(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    [
      [0, 1, 2],
      [0, 2, 3],
    ],
    z0,
    z1
  );
  const start = soup.vertices.length;
  soup.vertices.push(...box.vertices);
  soup.indices.push(...box.indices.map((i) => i + start));
  return soup;
}
const soup = () => ({ vertices: [] as number[][], indices: [] as number[] });
const massOf = (parts: ColliderDescriptor[]) => buildWorld(parts).mass;

describe('V-HACD limits and fill rules', () => {
  it('keeps a convex mesh with oblique faces whole at the default settings', () => {
    const vertices = [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    const indices = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
    for (const fillMode of ['flood', 'raycast'] as const) {
      const parts = decomposeMesh(vertices, indices, { mode: 'vhacd', fillMode });
      expect(parts).toHaveLength(1);
      expect(massOf(parts)).toBeCloseTo(1 / 6, 10);
    }
  });

  it('fails when separate components exceed maxConvexHulls instead of bridging the gap', () => {
    const two = addBox(addBox(soup(), [0, 0, 0], [1, 1, 1]), [3, 0, 0], [4, 1, 1]);
    const run = (maxConvexHulls: number) =>
      decomposeMesh(two.vertices, two.indices, { mode: 'vhacd', maxConvexHulls });
    expect(() => run(1)).toThrow(/maxConvexHulls exceeded.*2 separate/);
    const { w, mass } = buildWorld(run(2));
    expect(mass).toBeCloseTo(2, 10);
    expect(pointQuery(w, [2, 0.5, 0.5])).toHaveLength(0);
  });

  it('does not merge separate components that only meet at a voxel edge', () => {
    const box = (x: number, y: number) =>
      prism(
        [
          [x, y],
          [x + 1, y],
          [x + 1, y + 1],
          [x, y + 1],
        ],
        [
          [0, 1, 2],
          [0, 2, 3],
        ]
      );
    const a = box(0, 0),
      b = box(1.01, 1.01);
    const parts = decomposeMesh(
      [...a.vertices, ...b.vertices],
      [...a.indices, ...b.indices.map((i) => i + a.vertices.length)],
      { mode: 'vhacd', resolution: 16, concavity: 1 }
    );
    expect(parts).toHaveLength(2);
  });

  it('bounds the work for a 10 x 10 x 10 grid of separate cubes', () => {
    const grid = soup();
    for (let x = 0; x < 10; x++)
      for (let y = 0; y < 10; y++)
        for (let z = 0; z < 10; z++)
          addBox(grid, [4 * x, 4 * y, 4 * z], [4 * x + 1, 4 * y + 1, 4 * z + 1]);
    // Each cube touches 2 or 3 voxels per axis, so one empty voxel separates neighbors.
    const run = (maxConvexHulls: number) =>
      decomposeMesh(grid.vertices, grid.indices, {
        fillMode: 'surface',
        resolution: 37,
        maxConvexHulls,
      });
    expect(() => run(8)).toThrow(/1000 separate/);
    expect(run(1000)).toHaveLength(1000);
  });

  it('merges the pieces of a stepped plate without closing its gaps', () => {
    const plate = addBox(soup(), [0, 0, 0], [24, 24, 1]);
    for (let x = 0; x < 6; x++)
      for (let y = 0; y < 6; y++)
        addBox(plate, [4 * x, 4 * y, 0], [4 * x + 2, 4 * y + 2, 2 + ((x + y) % 3)]);
    const parts = decomposeMesh(plate.vertices, plate.indices, {
      mode: 'vhacd',
      resolution: 48,
      concavity: 1e-4,
      maxConvexHulls: 512,
    });
    expect(parts.length).toBeGreaterThanOrEqual(36);
    expect(parts.length).toBeLessThan(512);
    const { w } = buildWorld(parts);
    for (let x = 0; x < 6; x++)
      for (let y = 0; y < 6; y++) {
        const top = 2 + ((x + y) % 3);
        expect(pointQuery(w, [4 * x + 1, 4 * y + 1, top - 0.5]).length).toBeGreaterThan(0);
        expect(pointQuery(w, [Math.min(4 * x + 3, 21.9), 4 * y + 3, 1.9])).toHaveLength(0);
      }
  });

  it('rejects a voxel grid above the cell budget before it allocates the grid', () => {
    const run = (mode: 'vhacd' | 'voxels', resolution: number) =>
      decomposeMesh(solidL.vertices, solidL.indices, { mode, resolution });
    expect(() => run('vhacd', 512)).toThrow(RangeError);
    expect(() => run('vhacd', 512)).toThrow(/voxel cells/);
    expect(run('voxels', 128).length).toBeGreaterThan(0);
  });

  it('fills a cavity in flood mode for closed and defective meshes, and keeps it in raycast mode', () => {
    const hollow = addBox(addBox(soup(), [0, 0, 0], [3, 3, 3]), [1, 1, 1], [2, 2, 2]);
    const run = (indices: number[], fillMode: 'flood' | 'raycast') =>
      decomposeMesh(hollow.vertices, indices, { resolution: 12, concavity: 1e-6, fillMode });
    const duplicate = [...hollow.indices, ...hollow.indices.slice(0, 3)];
    const zeroArea = [...hollow.indices, 0, 0, 1];
    for (const indices of [hollow.indices, duplicate, zeroArea]) {
      const parts = run(indices, 'flood');
      expect(parts).toHaveLength(1);
      expect(massOf(parts)).toBeCloseTo(27, 9);
    }
    const kept = buildWorld(run(hollow.indices, 'raycast'));
    expect(kept.mass).toBeCloseTo(26, 9);
    expect(pointQuery(kept.w, [1.5, 1.5, 1.5])).toHaveLength(0);
    expect(() => run(duplicate, 'raycast')).toThrow(RangeError);
    expect(() => run(zeroArea, 'raycast')).toThrow(/degenerate/);
  });

  it('applies maxVerticesPerHull to hulls that exceed it, with a loss of volume', () => {
    const n = 24;
    const ring = Array.from({ length: n }, (_, i) => [
      Math.cos((2 * Math.PI * i) / n),
      Math.sin((2 * Math.PI * i) / n),
    ]);
    const fan = Array.from({ length: n - 2 }, (_, i) => [0, i + 1, i + 2]);
    const cylinder = prism(ring, fan);
    const run = (limit?: number) =>
      decomposeMesh(cylinder.vertices, cylinder.indices, {
        mode: 'vhacd',
        ...(limit !== undefined && { maxVerticesPerHull: limit }),
      });
    const count = (parts: ColliderDescriptor[]) => {
      expect(parts).toHaveLength(1);
      const { shape } = parts[0]!;
      return shape.type === 'convexPolyhedron' ? shape.vertices.length : 0;
    };
    const full = run(),
      capped = run(12);
    expect(count(full)).toBe(2 * n);
    expect(count(capped)).toBeLessThanOrEqual(12);
    expect(count(capped)).toBeGreaterThanOrEqual(4);
    expect(massOf(capped)).toBeLessThan(massOf(full));

    const cube = addBox(soup(), [0, 0, 0], [1, 1, 1]);
    const tetrahedron = decomposeMesh(cube.vertices, cube.indices, { maxVerticesPerHull: 4 });
    expect(count(tetrahedron)).toBe(4);
    expect(massOf(tetrahedron)).toBeLessThanOrEqual(1 / 3 + 1e-12);
  });

  it('gives the same result for explicit and implicit exact and voxels modes', () => {
    const { vertices, indices } = makeObliqueWedge();
    expect(decomposeMesh(vertices, indices, { mode: 'exact' })).toEqual(
      decomposeMesh(vertices, indices)
    );
    expect(decomposeMesh(vertices, indices, { mode: 'voxels', resolution: 12 })).toEqual(
      decomposeMesh(vertices, indices, { resolution: 12 })
    );
  });
  it('keeps a rotated box with single-precision vertices whole, and never loses volume on a cylinder', () => {
    const cube = addBox(soup(), [0, 0, 0], [1, 1, 1]);
    const n = 48;
    const cylinder = prism(
      Array.from({ length: n }, (_, i) => [
        Math.cos((2 * Math.PI * i) / n),
        Math.sin((2 * Math.PI * i) / n),
      ]),
      Array.from({ length: n - 2 }, (_, i) => [0, i + 1, i + 2])
    );
    const area = (n / 2) * Math.sin((2 * Math.PI) / n);
    let whole = 0;
    for (let i = 1; i <= 40; i++) {
      const box = i % 2 === 1;
      const [mesh, volume] = box ? [cube, 1] : [cylinder, area];
      const [a, b] = [0.37 * i, 0.61 * i];
      const vertices = mesh.vertices.flatMap(([x, y, z]) => {
        const u = Math.cos(a) * x! - Math.sin(a) * y!,
          v = Math.sin(a) * x! + Math.cos(a) * y!;
        return [u, Math.cos(b) * v - Math.sin(b) * z!, Math.sin(b) * v + Math.cos(b) * z!];
      });
      const parts = decomposeMesh(Float32Array.from(vertices), mesh.indices, { mode: 'vhacd' });
      // convexHull3D returns an open hull for some of these cylinders. Those use voxels.
      if (box) expect(parts).toHaveLength(1);
      if (parts.length === 1) {
        whole++;
        expect(massOf(parts)).toBeCloseTo(volume, 5);
      } else expect(massOf(parts)).toBeGreaterThan(0.95 * volume);
    }
    expect(whole).toBeGreaterThanOrEqual(35);
  });

  it('fills a closed cavity behind walls thinner than a voxel', () => {
    const shell = addBox(addBox(soup(), [0, 0, 0], [16, 16, 16]), [0.4, 2, 2], [15.6, 14, 14]);
    const duplicate = [...shell.indices, ...shell.indices.slice(0, 3)];
    for (const indices of [shell.indices, duplicate]) {
      const parts = decomposeMesh(shell.vertices, indices, { mode: 'vhacd' });
      expect(parts).toHaveLength(1);
      expect(massOf(parts)).toBeCloseTo(4096, 6);
    }
  });

  it('keeps a chamber empty when its open channel is narrower than a voxel', () => {
    // Revolve a square profile: outer box, channel through the top, chamber inside.
    const ring = (h: number, z: number) => [
      [8 - h, 8 - h, z],
      [8 + h, 8 - h, z],
      [8 + h, 8 + h, z],
      [8 - h, 8 + h, z],
    ];
    const rings = [ring(8, 0), ring(8, 16), ring(0.4, 16), ring(0.4, 12), ring(4, 12), ring(4, 4)];
    const indices: number[] = [];
    const quad = (a: number, b: number, c: number, d: number) => indices.push(a, b, c, a, c, d);
    for (let r = 0; r + 1 < rings.length; r++)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        quad(4 * r + i, 4 * r + j, 4 * r + 4 + j, 4 * r + 4 + i);
      }
    quad(3, 2, 1, 0);
    quad(20, 21, 22, 23);
    const parts = decomposeMesh(rings.flat(), indices, { mode: 'vhacd', concavity: 1e-6 });
    const { w, mass } = buildWorld(parts);
    expect(pointQuery(w, [8, 8, 8])).toHaveLength(0);
    expect(pointQuery(w, [2, 8, 8]).length).toBeGreaterThan(0);
    expect(mass).toBeCloseTo(4096 - 512, 6);
  });

  it('fits a curved ring at the largest supported resolution and keeps its hole open', () => {
    const [n, m] = [24, 12];
    const vertices: number[][] = [];
    const indices: number[] = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const [u, v] = [(2 * Math.PI * i) / n, (2 * Math.PI * j) / m];
        const r = 2 + 0.7 * Math.cos(v);
        vertices.push([r * Math.cos(u), r * Math.sin(u), 0.7 * Math.sin(v)]);
        const [a, b] = [i * m, ((i + 1) % n) * m];
        const k = (j + 1) % m;
        indices.push(a + j, b + j, b + k, a + j, b + k, a + k);
      }
    const parts = decomposeMesh(vertices, indices, { mode: 'vhacd', resolution: 64 });
    expect(parts.length).toBeGreaterThan(2);
    const { w } = buildWorld(parts);
    expect(pointQuery(w, [0, 0, 0])).toHaveLength(0);
    expect(pointQuery(w, [2, 0, 0]).length).toBeGreaterThan(0);
  });
});
