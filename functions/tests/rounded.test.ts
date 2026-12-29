import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  addColliders,
  checksum,
  createQueryIndex,
  createScenario,
  createWorld,
  debugDraw,
  findContacts,
  getCollider,
  getLinearVelocity,
  getMass,
  getPosition,
  loadScenario,
  overlap,
  pointQuery,
  principalCompound,
  projectPoint,
  queryAabb,
  raycast,
  roundedPolygon,
  serializeScenario,
  setDensity,
  shapeCast,
  step,
  stepContinuous,
  validateShape,
  type ShapeDescriptor,
  type World,
} from '../src/index';

const box = { type: 'roundedBox', halfExtents: [1, 2, 3], borderRadius: 0.5 } as const;
const rectangle = { type: 'roundedRectangle', halfExtents: [1, 2], borderRadius: 0.5 } as const;
const polygon = {
  type: 'roundedPolygon',
  vertices: [
    [-1, -2],
    [1, -2],
    [1, 2],
    [-1, 2],
  ],
  borderRadius: 0.5,
} as const;
const cylinder = { type: 'roundedCylinder', radius: 1, halfHeight: 2, borderRadius: 0.5 } as const;

function solid(world: World, shape: ShapeDescriptor, density = 1) {
  const body = addBody(world, { type: 'dynamic' });
  const handle = addCollider(world, body, { shape, density });
  return { body, handle, collider: getCollider(world, handle)! };
}

function near(p: readonly number[], q: readonly number[], digits = 8) {
  expect(p.length).toBe(q.length);
  q.forEach((x, i) => expect(p[i]!).toBeCloseTo(x, digits));
}

// Independent integration of cross-sectional areas through a rounded end.
function integrate(f: (angle: number) => number) {
  const n = 1024;
  const step = Math.PI / (2 * n);
  let sum = f(0) + f(Math.PI / 2);
  for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(i * step);
  return (sum * step) / 3;
}

describe('mass-bearing rounded solids', () => {
  it('matches cross sections of an anisotropic rounded box with a separate border', () => {
    const w = createWorld({ dims: 3 });
    const { body, handle, collider } = solid(w, box, 2);
    const r = box.borderRadius;
    const q = box.halfExtents.map((a, i, h) => {
      const b = h[(i + 1) % 3]!,
        c = h[(i + 2) % 3]!;
      const area = (s: number) => 4 * b * c + 4 * (b + c) * s + Math.PI * s * s;
      return (
        4 *
        ((area(r) * a ** 3) / 3 +
          integrate((t) => (a + r * Math.sin(t)) ** 2 * area(r * Math.cos(t)) * r * Math.cos(t)))
      );
    });
    const mass = 2 * (48 + 88 * r + 12 * Math.PI * r * r + (4 * Math.PI * r ** 3) / 3);
    expect(collider.mass).toBeCloseTo(mass, 10);
    near(
      collider.inertia,
      q.map((_, i) => q[(i + 1) % 3]! + q[(i + 2) % 3]!)
    );
    setDensity(w, handle, 3);
    expect(getMass(w, body)).toBeCloseTo(1.5 * mass, 10);
    near(
      getCollider(w, handle)!.inertia,
      collider.inertia.map((x) => 1.5 * x)
    );
    const parts = principalCompound(w, [
      { shape: box, density: 1, offset: [1, 0, 0] },
      { shape: box, density: 1, offset: [3, 1, 0] },
    ]);
    near(parts.position, [2, 0.5, 0]);
    const compound = addBody(w, { type: 'dynamic' });
    addColliders(w, compound, parts.colliders);
    expect(getMass(w, compound)).toBeCloseTo(mass, 10);
  });

  it('integrates a rounded cylinder through its toroidal rim', () => {
    const { collider } = solid(createWorld({ dims: 3 }), cylinder);
    const { halfHeight: h, radius: a, borderRadius: r } = cylinder;
    const outer = a + r;
    const rim = (f: (y: number, radius: number) => number) =>
      integrate((t) => f(h + r * Math.sin(t), a + r * Math.cos(t)) * r * Math.cos(t));
    const mass = 2 * Math.PI * (h * outer ** 2 + rim((_, s) => s * s));
    const axial = Math.PI * (h * outer ** 4 + rim((_, s) => s ** 4));
    const side =
      axial / 2 + 2 * Math.PI * ((h ** 3 * outer ** 2) / 3 + rim((y, s) => y * y * s * s));
    expect(collider.mass).toBeCloseTo(mass, 9);
    near(collider.inertia, [side, axial, side]);
  });

  it('gives a rectangle and its equivalent polygon equal area and polar inertia', () => {
    const w = createWorld({ dims: 2 });
    const a = solid(w, rectangle).collider;
    const b = solid(w, polygon).collider;
    expect(a.mass).toBeCloseTo(14 + Math.PI / 4, 10);
    expect(a.inertia[2]).toBeCloseTo(221 / 6 + (41 * Math.PI) / 32, 10);
    expect(b.mass).toBeCloseTo(a.mass, 10);
    expect(b.inertia[2]).toBeCloseTo(a.inertia[2], 10);
  });

  it('recentres an asymmetric core on its final centroid and preserves typed inputs', () => {
    const source = [
      [0, 0],
      [3, 0],
      [0, 4],
    ].map((v) => new Float64Array(v));
    const shape = roundedPolygon(source, 0.5);
    source[0]!.fill(10);
    expect(shape.vertices[0]![1]).not.toBeCloseTo(-4 / 3, 3);
    const w = createWorld({ dims: 2 });
    const { collider } = solid(w, shape);
    expect(collider.mass).toBeCloseTo(12 + Math.PI / 4, 10);
    expect(() =>
      solid(w, {
        ...shape,
        vertices: [
          [0, 0],
          [3, 0],
          [0, 4],
        ],
      })
    ).toThrow(/centroid/);
    expect(() =>
      roundedPolygon(
        [
          [0, 0],
          [0, 4],
          [3, 0],
        ],
        1
      )
    ).toThrow(/convex/);
    expect(() =>
      validateShape({
        ...polygon,
        vertices: [
          [0, 0],
          [1, 0],
          [0, 0],
        ],
      })
    ).toThrow();
    for (const borderRadius of [0, -1, NaN, Infinity])
      expect(() => validateShape({ ...rectangle, borderRadius })).toThrow(/borderRadius/);
    expect(() => solid(w, box)).toThrow();
  });
});

for (const [dims, shape] of [
  [2, rectangle],
  [2, polygon],
  [3, box],
  [3, cylinder],
] as const) {
  describe(shape.type, () => {
    const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
    it('casts against the curved border, including starts inside and tangencies', () => {
      const w = createWorld({ dims });
      const { handle } = solid(w, shape);
      const tree = createQueryIndex(w);
      const o = v(3, 2.3),
        d = v(-1, 0);
      const hit = raycast(w, o, d)!;
      expect(hit.distance).toBeCloseTo(1.6, 9);
      near(raycast(w, v(1e9, 0), d)!.point, [1.5, 0, 0]);
      near(hit.point, [1.4, 2.3, 0]);
      near(hit.normal, [0.8, 0.6, 0]);
      expect(tree.raycast(o, d)).toEqual(hit);
      expect(raycast(w, o, d, 1.59)).toBeUndefined();
      expect(raycast(w, v(1.49, 2.49), v(1, 0))).toBeUndefined();
      expect(raycast(w, v(3, 2.5), d)!.distance).toBeCloseTo(2, 5);
      const inside = raycast(w, v(1.2, 2.3), d)!;
      expect(inside.distance).toBe(0);
      near(inside.normal, [1, 0, 0]);
      expect(raycast(w, v(3, 0), d)!.distance).toBeCloseTo(1.5, 10);
      expect(raycast(w, v(0, 4), v(0, -1))!.distance).toBeCloseTo(1.5, 10);
      expect(pointQuery(w, v(1.49, 2.49))).toEqual([]);
      expect(tree.pointQuery(v(1.2, 2.3))).toEqual([handle]);
      const projected = projectPoint(w, v(1.8, 2.6))!;
      near(projected.point, [1.4, 2.3, 0]);
      near(projected.normal, [0.8, 0.6, 0]);
      expect(projected.distance).toBeCloseTo(0.5, 8);
      expect(tree.projectPoint(v(1.8, 2.6))).toEqual(projected);
      expect(queryAabb(w, v(1.4, 0), v(1.41, 0.1))).toEqual([handle]);
    });
    it('returns surface witnesses and normals for sphere casts and contacts', () => {
      const w = createWorld({ dims });
      const { handle } = solid(w, shape);
      const ball = { type: dims === 2 ? 'circle' : 'sphere', radius: 0.25 } as const;
      const start = v(2.6, 3.2),
        move = v(-1.6, -1.2);
      const hit = shapeCast(w, ball, start, move)!;
      expect(hit.distance).toBeCloseTo(1.25, 6);
      near(hit.normal, [0.8, 0.6, 0], 6);
      near(hit.point, [1.4, 2.3, 0], 6);
      expect(createQueryIndex(w).shapeCast(ball, start, move)).toEqual(hit);
      expect(overlap(w, ball, v(1.56, 2.42))).toEqual([handle]);
      const other = addBody(w, { type: 'static', position: v(1.56, 2.42) });
      addCollider(w, other, { shape: ball, density: 1 });
      const contact = findContacts(w)[0]!;
      expect(contact.points).toHaveLength(1);
      near(contact.normal, [0.8, 0.6, 0], 6);
      near(contact.points[0]!.position, [1.38, 2.285, 0], 6);
      expect(contact.points[0]!.depth).toBeCloseTo(0.05, 7);
    });
    it('stops a fast moving rounded solid at a thin wall', () => {
      const w = createWorld({ dims, gravity: v(0, 0) });
      const body = addBody(w, { type: 'dynamic', linearVelocity: v(1000, 0) });
      addCollider(w, body, { shape, density: 1 });
      const wall = addBody(w, { type: 'static', position: v(6, 0) });
      addCollider(w, wall, {
        shape: { type: dims === 2 ? 'rectangle' : 'box', halfExtents: v(0.1, 10, 10) },
        density: 1,
      });
      expect(shapeCast(w, shape, v(0, 0), v(10, 0), { excludeBody: body })!.distance).toBeCloseTo(
        4.4,
        6
      );
      expect(stepContinuous(w, 0.01)).toBeGreaterThan(1);
      expect(getPosition(w, body)[0]).toBeCloseTo(4.4, 5);
      expect(Math.abs(getLinearVelocity(w, body)[0]!)).toBeLessThan(0.001);
    });
    it('draws a curved outline and retains flat support under gravity', () => {
      const w = createWorld({ dims });
      const body = addBody(w, { type: 'dynamic', position: v(0, 2.5) });
      addCollider(w, body, { shape, density: 1 });
      let lines = 0;
      debugDraw(w, {
        line: (_, a, b) => {
          expect([...a, ...b].every(Number.isFinite)).toBe(true);
          lines++;
        },
      });
      expect(lines).toBeGreaterThan(20);
      const ground = addBody(w, { type: 'static', position: v(0, -0.25) });
      addCollider(w, ground, {
        shape: { type: dims === 2 ? 'rectangle' : 'box', halfExtents: v(10, 0.25, 10) },
        density: 1,
      });
      for (let i = 0; i < 100; i++) step(w, 1 / 120);
      near(getPosition(w, body), v(0, 2.5), 4);
      near(getLinearVelocity(w, body), v(0, 0), 5);
      expect(findContacts(w)[0]!.points.length).toBeGreaterThanOrEqual(dims);
    });
  });
}

it('uses spherical box corners, including oblique 3D rays and distant grazing misses', () => {
  const w = createWorld({ dims: 3 });
  solid(w, box);
  const hit = raycast(w, [2, 3, 4], [-1, -1, -1])!;
  expect(hit.distance).toBeCloseTo(Math.sqrt(3) - 0.5, 9);
  near(hit.normal, Array(3).fill(1 / Math.sqrt(3)));
  expect(raycast(w, [10000, 2.4, 3.31], [-1, 0, 0])).toBeUndefined();
  const tangent = raycast(w, [10000, 2.4, 3.3], [-1, 0, 0])!;
  expect(tangent.distance).toBeCloseTo(9999, 6);
});

it('projects a rotated core before expanding bounds and rotates the border normal', () => {
  const w = createWorld({ dims: 2 });
  const body = addBody(w, { type: 'static', position: [3, 0], rotation: [Math.PI / 4] });
  const h = addCollider(w, body, { shape: rectangle, density: 1 });
  const high = 3 + 3 / Math.sqrt(2) + 0.5;
  expect(queryAabb(w, [high + 0.01, -5], [high + 0.1, 5])).toEqual([]);
  expect(queryAabb(w, [high - 0.01, -5], [high, 5])).toEqual([h]);
  const hit = raycast(w, [3 + 3 * Math.SQRT1_2, 3 * Math.SQRT1_2], [-1, -1])!;
  near(hit.normal, [Math.SQRT1_2, Math.SQRT1_2, 0]);
  expect(hit.distance).toBeCloseTo(1.5, 9);
});

it('keeps rounded shape data and masses across JSON and YAML scenarios', () => {
  const scene = loadScenario(
    readFileSync(new URL('../../examples/rounded.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
  const planar = createScenario({
    version: 1,
    world: { dims: 2 },
    assets: [
      { id: 'square', body: { type: 'dynamic' }, colliders: [{ shape: rectangle, density: 2 }] },
      { id: 'poly', body: { type: 'static' }, colliders: [{ shape: polygon, density: 1 }] },
    ],
    instances: [
      { id: 'a', asset: 'square', position: [0, 6] },
      { id: 'b', asset: 'poly' },
    ],
  });
  for (const { scenario, world } of [scene, planar])
    for (const format of ['json', 'yaml'] as const) {
      const again = loadScenario(serializeScenario(scenario, format), format);
      expect(again.scenario).toEqual(scenario);
      expect(checksum(again.world)).toBe(checksum(world));
    }
});

for (const dims of [2, 3] as const) {
  it('includes the border in a purely rotational ' + dims + 'D sweep', () => {
    const w = createWorld({ dims });
    const v = (x: number, y: number, z: number) => [x, y, z].slice(0, dims);
    const wall = addBody(w, { type: 'static', position: v(0, 2.1, 0) });
    addCollider(w, wall, {
      shape: { type: dims === 2 ? 'rectangle' : 'box', halfExtents: v(10, 0.1, 10) },
      density: 1,
    });
    const shape = {
      type: dims === 2 ? 'roundedRectangle' : 'roundedBox',
      halfExtents: v(2, 0.2, 0.2),
      borderRadius: 0.25,
    } as const;
    const options = { angularDisplacement: dims === 2 ? [Math.PI / 2] : [0, 0, Math.PI / 2] };
    const origin = v(0, 0, 0);
    const hit = shapeCast(w, shape, origin, origin, options)!;
    // Top support reaches y=2 when 2 sin(theta) + 0.2 cos(theta) + 0.25 = 2.
    const angle = Math.asin(1.75 / Math.hypot(2, 0.2)) - Math.atan(0.1);
    expect(hit.fraction).toBeCloseTo(angle / (Math.PI / 2), 8);
    near(hit.normal, [0, -1, 0]);
    expect(createQueryIndex(w).shapeCast(shape, origin, origin, options)).toEqual(hit);
  });
  it('clips two rounded ' + dims + 'D solids on their overlapping flat faces', () => {
    const w = createWorld({ dims });
    const shape = dims === 2 ? rectangle : box;
    solid(w, shape);
    const body = addBody(w, { type: 'dynamic', position: [2.875, 0, 0].slice(0, dims) });
    addCollider(w, body, { shape, density: 1 });
    const manifold = findContacts(w)[0]!;
    near(manifold.normal, [1, 0, 0]);
    expect(manifold.points).toHaveLength(dims === 2 ? 2 : 4);
    for (const p of manifold.points) {
      expect(p.depth).toBeCloseTo(0.125, 8);
      expect(p.position[0]).toBeCloseTo(1.4375, 8);
    }
  });
}

for (const broadphase of ['sweep', 'tree'] as const) {
  it('uses one witness for crossed rounded edges with ' + broadphase, () => {
    const w = createWorld({ dims: 3, solver: { broadphase } });
    const shape = { type: 'roundedBox', halfExtents: [1, 1, 1], borderRadius: 0.25 } as const;
    const a = solid(w, shape);
    // A quarter turn about the separating normal crosses the two core edges
    // at their midpoints. The gap between the cores is 0.49 m.
    const k = 2 + 0.49 * Math.SQRT1_2;
    const b = addBody(w, {
      type: 'static',
      position: [k, k, 0],
      rotation: [Math.SQRT1_2, 0.5, 0.5, 0],
    });
    const handle = addCollider(w, b, { shape, density: 1 });
    const manifold = findContacts(w)[0]!;
    near(manifold.normal, [Math.SQRT1_2, Math.SQRT1_2, 0]);
    expect(manifold.points).toHaveLength(1);
    const point = manifold.points[0]!;
    near(point.position, [k / 2, k / 2, 0]);
    expect(point.depth).toBeCloseTo(0.01, 9);
    expect(pointQuery(w, point.position)).toEqual([a.handle, handle]);
  });
}

it('preserves the overlapping portion of parallel rounded edges', () => {
  const w = createWorld({ dims: 3 });
  const shape = { type: 'roundedBox', halfExtents: [1, 1, 1], borderRadius: 0.25 } as const;
  solid(w, shape);
  const k = 2 + 0.49 * Math.SQRT1_2;
  const b = addBody(w, { type: 'static', position: [k, k, 0.75] });
  addCollider(w, b, { shape, density: 1 });
  const { points } = findContacts(w)[0]!;
  expect(points).toHaveLength(2);
  near(
    points.map((p) => p.position[2]).sort((a, b) => a - b),
    [-0.25, 1]
  );
  for (const point of points) expect(point.depth).toBeCloseTo(0.01, 9);
});

it('uses the closest pair of crossed capsule axes even off centre', () => {
  const w = createWorld({ dims: 3 });
  const shape = { type: 'capsule', halfHeight: 1, radius: 0.25 } as const;
  solid(w, shape);
  const b = addBody(w, {
    type: 'static',
    position: [0.3, 0.4, 0.49],
    rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
  });
  addCollider(w, b, { shape, density: 1 });
  const { points } = findContacts(w)[0]!;
  expect(points).toHaveLength(1);
  near(points[0]!.position, [0, 0.4, 0.245]);
  expect(points[0]!.depth).toBeCloseTo(0.01, 9);
});
