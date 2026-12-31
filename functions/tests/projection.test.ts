import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  SHAPES,
  QueryFilterFlags,
  createWorld,
  addBody,
  addCollider,
  projectPoint,
  projectPointAndGetFeature,
  projectPointOnShape,
  castRayOnShape,
  createQueryIndex,
  raycast,
  raycastAll,
  setPosition,
  setColliderShape,
  checksum,
  type ShapeDescriptor,
  type ShapeType,
} from '../src/index';

const rows = readFileSync(new URL('./fixtures/rapier-projections.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(','));

function geometry(type: ShapeType): ShapeDescriptor {
  const borderRadius = 0.2;
  const vertices = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const triangle = [
    [-Math.sqrt(3) / 2, -0.5, 0],
    [Math.sqrt(3) / 2, -0.5, 0],
    [0, 1, 0],
  ] as const;
  const octahedron = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  switch (type) {
    case 'circle':
    case 'sphere':
      return { type, radius: 1 };
    case 'rectangle':
      return { type, halfExtents: [1, 1] };
    case 'box':
      return { type, halfExtents: [1, 1, 1] };
    case 'roundedRectangle':
      return { type, halfExtents: [1, 1], borderRadius };
    case 'roundedBox':
      return { type, halfExtents: [1, 1, 1], borderRadius };
    case 'capsule':
    case 'capsule2d':
      return { type, halfHeight: 1, radius: 0.5 };
    case 'cylinder':
    case 'cone':
      return { type, halfHeight: 1, radius: 1 };
    case 'roundedCylinder':
    case 'roundedCone':
      return { type, halfHeight: 1, radius: 1, borderRadius };
    case 'polygon':
      return { type, vertices };
    case 'roundedPolygon':
      return { type, vertices, borderRadius };
    case 'segment':
      return {
        type,
        vertices: [
          [-1, 0, 0],
          [1, 0, 0],
        ],
      };
    case 'segment2d':
      return {
        type,
        vertices: [
          [-1, 0],
          [1, 0],
        ],
      };
    case 'triangle':
      return { type, vertices: triangle };
    case 'roundedTriangle':
      return { type, vertices: triangle, borderRadius };
    case 'convexPolyhedron':
      return { type, vertices: octahedron };
    case 'roundedConvexPolyhedron':
      return { type, vertices: octahedron, borderRadius };
    case 'halfSpace':
      return { type, normal: [0, 1, 0] };
    case 'halfSpace2d':
      return { type, normal: [0, 1] };
  }
}

function distance(a: readonly number[], b: readonly number[]) {
  return Math.hypot(...a.map((x, i) => x - b[i]!));
}

for (const { type, dims } of SHAPES) {
  const samples = rows.filter((t) => t[0] === type);
  if (!samples.length && type === 'segment') {
    it('projects 3D segment points and identifies vertex/edge features across scene and QueryIndex', () => {
      // rapier-projections.csv predates 3D segment; verify analytic projection and feature IDs.
      const world = createWorld({ dims: 3 });
      const shape = geometry('segment');
      const handle = addCollider(world, addBody(world, { type: 'static', position: [0, 0, 0] }), {
        shape,
        density: 1,
      });
      const index = createQueryIndex(world);
      const initial = checksum(world);
      const probes: [number[], number[], 'vertex' | 'edge', number][] = [
        [[0.2, 1.5, -0.5], [0.2, 0, 0], 'edge', 0],
        [[-2.5, 0.4, 0.3], [-1, 0, 0], 'vertex', 0],
        [[3.0, -0.2, 0.8], [1, 0, 0], 'vertex', 1],
        [[0, 0, 0], [0, 0, 0], 'edge', 0],
      ];
      for (const [point, expected, kind, id] of probes) {
        const hit = projectPointAndGetFeature(world, point)!;
        expect(hit.collider).toBe(handle);
        expect(index.projectPointAndGetFeature(point)).toEqual(hit);
        expect(projectPoint(world, point, { solid: false })).toEqual(hit);
        expect(distance(hit.point, expected)).toBeLessThan(1e-12);
        expect(hit.distance).toBeCloseTo(distance(point, expected), 12);
        expect(hit.feature.type).toBe(kind);
        expect(hit.feature.id).toBe(id);
        expect(Math.hypot(...hit.normal)).toBeCloseTo(1, 11);
      }
      expect(checksum(world)).toBe(initial);
    });
    continue;
  }
  it(
    'projects ' + type + ' interiors and identifies boundary features against Rapier 0.21.0',
    () => {
      const world = createWorld({ dims });
      const shape = geometry(type);
      // Rapier centres cone height. PhysJS uses the volume centroid. The rounded
      // centroid follows from independently integrating 10^6 meridian discs.
      const y = type === 'cone' ? -0.5 : type === 'roundedCone' ? -0.517221750817 : 0;
      const position = [0, y, 0].slice(0, dims);
      const handle = addCollider(world, addBody(world, { type: 'static', position }), {
        shape,
        density: 1,
      });
      const index = createQueryIndex(world);
      const initial = checksum(world);
      expect(samples.length).toBe(dims === 2 ? 11 : 17);
      const radius = 'borderRadius' in shape ? shape.borderRadius : 0;
      for (const t of samples) {
        const point = t.slice(1, 1 + dims).map(Number);
        const expected = t.slice(4, 7).map(Number);
        const hit = projectPointAndGetFeature(world, point)!;
        expect(hit.collider).toBe(handle);
        expect(index.projectPointAndGetFeature(point)).toEqual(hit);
        expect(index.projectPoint(point, { solid: false })).toEqual(hit);
        expect(projectPoint(world, point, { solid: false })).toEqual(hit);
        expect(projectPointOnShape({ shape, position }, point)).toEqual({
          point: hit.point,
          localPoint: hit.localPoint,
          normal: hit.normal,
          feature: hit.feature,
          inside: hit.inside,
          signedDistance: hit.signedDistance,
          distance: hit.distance,
        });
        expect(hit.inside).toBe(Boolean(Number(t[7])));
        expect(distance(hit.point, expected)).toBeLessThan(radius ? 0.0166 : 1.5e-7);
        expect(Math.abs(hit.distance - distance(point, expected))).toBeLessThan(
          radius ? 0.00081 : 1.1e-7
        );
        expect(Math.hypot(...hit.normal)).toBeCloseTo(1, 11);
        for (let k = 0; k < dims; k++)
          expect(hit.point[k]! + hit.signedDistance * hit.normal[k]!).toBeCloseTo(point[k]!, 10);
        if (t[8] !== 'Unknown') {
          expect(t[8]!.toLowerCase()).toBe(hit.feature.type);
          if (type !== 'convexPolyhedron') expect(hit.feature.id).toBe(Number(t[9]));
        }
        if ('vertices' in shape) {
          const { vertices, weights } = hit.feature;
          expect(weights!.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 11);
          for (let k = 0; k < dims; k++) {
            const core = vertices!.reduce(
              (s, i, j) => s + shape.vertices[i]![k]! * weights![j]!,
              0
            );
            expect(core + radius * hit.normal[k]!).toBeCloseTo(hit.localPoint[k]!, 10);
          }
        }
        const direction = point.map((x) => -x);
        const options = { features: true, solid: false };
        const ray = raycast(world, point, direction, 20, options)!;
        expect(index.raycast(point, direction, 20, options)).toEqual(ray);
        expect(Math.abs(ray.distance - Number(t[10]))).toBeLessThan(radius ? 0.0016 : 2.1e-6);
        expect(ray.feature).toBeDefined();
        const direct = castRayOnShape({ shape, position }, point, direction, Infinity, {
          ...options,
          rayConvention: 'rapier',
        })!;
        expect(direct.distance).toBeCloseTo(ray.distance, 10);
        expect(direct.timeOfImpact * Math.hypot(...direction)).toBeCloseTo(ray.distance, 10);
        expect(direct.localPoint).toBeDefined();
        if (t[11] !== 'Unknown') {
          expect(t[11]!.toLowerCase()).toBe(ray.feature!.type);
          expect(direct.feature!.id).toBe(Number(t[12]));
          expect(
            index.raycast(point, direction, 20, { ...options, rayConvention: 'rapier' })!.feature
          ).toEqual(direct.feature);
          if (type !== 'box' && type !== 'rectangle') expect(ray.feature!.id).toBe(Number(t[12]));
        }
      }
      expect(checksum(world)).toBe(initial);
    },
    30000
  );
}

it('keeps a rounded corner on its analytical Minkowski boundary, even at the largest native discrepancy', () => {
  const p = [1.85, 1.65, 1.95];
  const norm = Math.hypot(...p.map((x) => x - 1));
  const hit = projectPointOnShape({ shape: geometry('roundedBox') }, p);
  expect(hit.distance).toBeCloseTo(norm - 0.2, 13);
  expect(hit.feature).toEqual({ type: 'vertex', id: 0 });
  for (let i = 0; i < 3; i++) expect(hit.point[i]).toBeCloseTo(1 + (0.2 * (p[i]! - 1)) / norm, 13);
});

it('projects through a rotated collider offset and preserves local IDs across capture and pose edits', () => {
  const world = createWorld({ dims: 2 });
  const body = addBody(world, { type: 'static', position: [3, 5] });
  const shape = geometry('roundedRectangle');
  const handle = addCollider(world, body, {
    shape,
    density: 1,
    rotation: [Math.PI / 2],
    offset: [0, 1],
  });
  const index = createQueryIndex(world);
  const p = [3, 6.1];
  const hit = index.projectPointAndGetFeature(p)!;
  expect(index.projectPoint(p)!.distance).toBe(0);
  expect(hit.inside).toBe(true);
  expect(hit.signedDistance).toBeCloseTo(-1.1, 12);
  expect(hit.feature).toEqual({ type: 'face', id: 0 });
  expect(hit.localPoint[0]).toBeCloseTo(1.2, 12);
  expect(hit.normal[1]).toBeCloseTo(1, 12);
  expect(hit.point[1]).toBeCloseTo(7.2, 12);
  expect(index.raycast(p, [0, 1], 5, { features: true })!.feature).toBeUndefined();
  expect(index.raycast(p, [0, 1], 5, { features: true, solid: false })!.feature).toEqual(
    hit.feature
  );
  expect(index.raycast([3, 10], [0, -1], 5)!.feature).toBeUndefined();
  expect(index.raycast([3, 10], [0, -1], 5, { features: true })!.feature).toEqual(hit.feature);
  setPosition(world, body, [3, 10]);
  setColliderShape(world, handle, geometry('circle'));
  expect(index.projectPointAndGetFeature(p)).toEqual(hit);
  index.refresh();
  expect(index.projectPointAndGetFeature(p)).toEqual(projectPointAndGetFeature(world, p));
  expect(index.projectPointAndGetFeature(p)!.inside).toBe(false);
});

it('uses absolute surface distance with nested solids, flags, exclusions, stable ties and infinite colliders', () => {
  const world = createWorld({ dims: 3 });
  const body = addBody(world, { type: 'static' });
  const ball = (radius: number, sensor = false) =>
    addCollider(world, body, { shape: { type: 'sphere', radius }, density: 1, sensor });
  const h = ball(10),
    inner = ball(1, true),
    tied = ball(1);
  const plane = addCollider(world, body, {
    shape: geometry('halfSpace'),
    density: 1,
    offset: [0, 4, 0],
  });
  const index = createQueryIndex(world);
  const p = [0, 0.8, 0];
  expect(index.projectPoint(p)!.collider).toBe(h);
  expect(index.projectPoint(p, { solid: false })!.collider).toBe(inner);
  expect(
    index.projectPointAndGetFeature(p, { flags: QueryFilterFlags.EXCLUDE_SENSORS })!.collider
  ).toBe(tied);
  expect(
    index.projectPointAndGetFeature(p, { excludeCollider: tied, excludeSensors: true })!.collider
  ).toBe(plane);
  expect(index.projectPointAndGetFeature(p, { excludeBody: body })).toBeUndefined();
  expect(index.raycastAll([0, 0, 0], [0, 1, 0], 20, { features: true, solid: false })).toEqual(
    raycastAll(world, [0, 0, 0], [0, 1, 0], 20, { features: true, solid: false })
  );
});

it('merges coplanar triangles into one hull face without hiding real edges', () => {
  const vertices = Array.from({ length: 8 }, (_, i) => [1, 2, 4].map((bit) => (i & bit ? -1 : 1)));
  const shape = { type: 'convexPolyhedron', vertices } as const;
  const sample = (p: number[]) => projectPointOnShape({ shape }, p).feature;
  const a = sample([0, 0, 3]),
    b = sample([0.3, 0.4, 3]),
    c = sample([-0.3, -0.4, 3]);
  expect(a.type).toBe('face');
  expect(a.id).toBe(b.id);
  expect(a.id).toBe(c.id);
  expect(sample([2, 0, 3]).type).toBe('edge');
  expect(sample([2, 2, 3]).type).toBe('vertex');
});

it('handles the central axis, signed offsets, cubic symmetry and hollow exits without NaNs', () => {
  for (const { type, dims } of SHAPES) {
    const hit = projectPointOnShape({ shape: geometry(type) }, Array(dims).fill(0));
    expect(Number.isFinite(hit.signedDistance)).toBe(true);
    expect(Math.hypot(...hit.normal)).toBeCloseTo(1, 10);
    expect(Math.hypot(...hit.point)).toBeCloseTo(hit.distance, 10);
  }
  const w = createWorld({ dims: 3 });
  addCollider(w, addBody(w, { type: 'static' }), {
    shape: geometry('roundedTriangle'),
    density: 1,
  });
  const hit = raycast(w, [0, 0, 0], [0, 0, 1], 1, { features: true, solid: false })!;
  expect(hit.feature!.type).toBe('face');
  expect(hit.feature!.id).toBe(0);
  expect(hit.normal[2]).toBeCloseTo(-1, 9);
});

it('rejects invalid options and query poses before traversal', () => {
  const w = createWorld({ dims: 2 });
  const index = createQueryIndex(w);
  expect(() => index.projectPoint([0, 0], { solid: 0 as never })).toThrow(/solid/);
  expect(() => projectPoint(w, [0, 0], { solid: null as never })).toThrow(/solid/);
  expect(() => index.projectPointAndGetFeature([0, 0], { flags: 32 })).toThrow(/flags/);
  expect(() => index.raycast([0, 0], [1, 0], 1, { features: 1 as never })).toThrow(/features/);
  expect(() => projectPointOnShape({ shape: geometry('circle') }, [0, 0, 0])).toThrow();
  expect(() =>
    projectPointOnShape({ shape: geometry('box'), rotation: [0, 0, 0, 0] }, [0, 0, 0])
  ).toThrow();
  expect(() => projectPointOnShape({ shape: geometry('box') }, [NaN, 0, 0])).toThrow();
});

it('keeps a weighted triangle witness stable in a rotated pose and through a geometry edit', () => {
  const world = createWorld({ dims: 3 });
  const rotation = [Math.SQRT1_2, 0, Math.SQRT1_2, 0];
  const body = addBody(world, { type: 'static', position: [7, 3, -1], rotation });
  const shape = geometry('triangle');
  const h = addCollider(world, body, { shape, density: 1 });
  const index = createQueryIndex(world);
  const p = [9, 3.2, -1];
  const hit = projectPointOnShape({ shape, position: [7, 3, -1], rotation }, p);
  expect(hit.point[0]).toBeCloseTo(7, 12);
  expect(hit.normal[0]).toBeCloseTo(1, 12);
  expect(hit.feature.type).toBe('face');
  expect(hit.feature.weights![2]).toBeCloseTo(0.7 / 1.5, 12);
  expect(index.projectPointAndGetFeature(p)!.feature.id).toBe(hit.feature.id);
  const ray = raycast(world, p, [-1, 0, 0], 5, { features: true })!;
  expect(ray.feature!.id).toBe(hit.feature.id);
  expect(ray.feature!.weights![2]).toBeCloseTo(0.7 / 1.5, 12);
  expect(index.raycast(p, [1, 0, 0], 5, { features: true })).toBeUndefined();
  setColliderShape(world, h, {
    type: 'triangle',
    vertices: [
      [-1, -0.5, 0],
      [1, -0.5, 0],
      [0, 2, 0],
    ],
  });
  expect(projectPointAndGetFeature(world, p)!.feature.weights![2]).toBeCloseTo(0.7 / 2.5, 12);
  expect(index.projectPointAndGetFeature(p)!.feature.weights![2]).toBeCloseTo(0.7 / 1.5, 12);
  index.refresh();
  expect(index.projectPointAndGetFeature(p)).toEqual(projectPointAndGetFeature(world, p));
});

it('distinguishes strict interior and boundary at small scales', () => {
  const w = createWorld({ dims: 2 });
  const radius = 1e-15;
  addCollider(w, addBody(w, { type: 'static' }), { shape: { type: 'circle', radius }, density: 1 });
  expect(raycast(w, [0, 0], [1, 0], 1, { features: true })!.feature).toBeUndefined();
  expect(raycast(w, [radius, 0], [-1, 0], 1, { features: true })!.feature).toEqual({
    type: 'face',
    id: 0,
  });
});
