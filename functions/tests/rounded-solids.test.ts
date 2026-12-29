import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  addColliders,
  applyAngularImpulse,
  checksum,
  colliderAabb,
  createQueryIndex,
  createWorld,
  debugDraw,
  findContacts,
  getAngularVelocity,
  getCollider,
  getLinearVelocity,
  getMass,
  getPosition,
  loadScenario,
  overlap,
  pointQuery,
  principalCompound,
  projectPoint,
  raycast,
  roundedConvexHull,
  roundedTriangle,
  serializeScenario,
  shapeCast,
  step,
  stepContinuous,
  validateShape,
  type ShapeDescriptor,
} from '../src/index';
import { polygonMass } from '../src/collision/rounded-mass';

const cone = { type: 'roundedCone', radius: 1, halfHeight: 2, borderRadius: 0.5 } as const;
const triangle = roundedTriangle(
  [
    [1, 0, 0],
    [-0.5, 0, -Math.sqrt(3) / 2],
    [-0.5, 0, Math.sqrt(3) / 2],
  ],
  0.5
);
const octahedron = roundedConvexHull(
  [
    [1.5, 0, 0],
    [-1.5, 0, 0],
    [0, 2, 0],
    [0, -2, 0],
    [0, 0, 2.5],
    [0, 0, -2.5],
  ],
  0.5
);

function placed(shape: ShapeDescriptor, position = [0, 0, 0]) {
  const w = createWorld({ dims: 3 });
  const b = addBody(w, { type: 'static', position });
  const h = addCollider(w, b, { shape, density: 1 });
  return { w, b, h, c: getCollider(w, h)! };
}

function close(actual: readonly number[], expected: readonly number[], digits = 8) {
  expect(actual.length).toBe(expected.length);
  actual.forEach((n, i) => expect(n).toBeCloseTo(expected[i]!, digits));
}

function integrate(f: (x: number) => number, a: number, b: number, n = 1024) {
  const step = (b - a) / n;
  let sum = f(a) + f(b);
  for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(a + i * step);
  return (sum * step) / 3;
}

// Integrate vertical cylindrical shells independently of the horizontal
// discs used by the cone kernel. Each shell runs from lo to hi above the base.
function coneReference() {
  const a = 1,
    r = 0.5,
    H = 4,
    side = Math.hypot(H, a);
  const rim = (r * H) / side;
  function shells(f: (rho: number, lo: number, hi: number) => number) {
    const line = (x: number) => H * (1 - x / a) + (r * side) / a;
    const stop = Math.asin(rim / r);
    const lower = (t: number) => -r * Math.cos(t);
    const rho = (t: number) => a + r * Math.sin(t);
    return (
      2 *
      Math.PI *
      (integrate((x) => x * f(x, -r, H + Math.sqrt(r * r - x * x)), 0, rim) +
        integrate((x) => x * f(x, -r, line(x)), rim, a) +
        integrate((t) => rho(t) * f(rho(t), lower(t), line(rho(t))) * r * Math.cos(t), 0, stop) +
        integrate(
          (t) => rho(t) * f(rho(t), lower(t), -lower(t)) * r * Math.cos(t),
          stop,
          Math.PI / 2
        ))
    );
  }
  const mass = shells((_, lo, hi) => hi - lo);
  const center = shells((_, lo, hi) => (hi * hi - lo * lo) / 2) / mass;
  const axial = shells((x, lo, hi) => x * x * (hi - lo));
  const lateral = axial / 2 + shells((_, lo, hi) => ((hi - center) ** 3 - (lo - center) ** 3) / 3);
  return { mass, center, axial, lateral };
}
const reference = coneReference();

describe('rounded 3D mass and centering', () => {
  it('reproduces independent cylindrical-shell mass, centroid, and moments of a rounded cone', () => {
    const { w, c } = placed(cone);
    const bounds = colliderAabb(w, c);
    expect(bounds.min[1]).toBeCloseTo(-reference.center - 0.5, 9);
    expect(bounds.max[1]).toBeCloseTo(4.5 - reference.center, 9);
    expect(c.mass).toBeCloseTo(reference.mass, 9);
    close(c.inertia, [reference.lateral, reference.axial, reference.lateral]);
  });

  it('integrates the two-sided rounded triangle consistently with parallel planar slices', () => {
    const { c } = placed(triangle);
    const area = (3 * Math.sqrt(3)) / 4,
      perimeter = 3 * Math.sqrt(3);
    expect(c.mass).toBeCloseTo(area + (Math.PI * perimeter) / 8 + Math.PI / 6, 10);
    const section = (t: number) =>
      polygonMass(
        {
          type: 'roundedPolygon',
          vertices: [
            [1, 0],
            [-0.5, Math.sqrt(3) / 2],
            [-0.5, -Math.sqrt(3) / 2],
          ],
          borderRadius: 0.5 * Math.cos(t),
        },
        1
      );
    const polar = integrate((t) => section(t).inertia * Math.cos(t), 0, Math.PI / 2, 128);
    const vertical = integrate(
      (t) => section(t).mass * (0.5 * Math.sin(t)) ** 2 * Math.cos(t),
      0,
      Math.PI / 2,
      128
    );
    close(c.inertia, [polar / 2 + vertical, polar, polar / 2 + vertical], 7);
    const [a, b, d] = triangle.vertices;
    close(placed({ ...triangle, vertices: [d, b, a] }).c.inertia, c.inertia);
  });

  it('matches all six inertia entries of an independently integrated rotated rounded box', () => {
    const angle = 0.47,
      cos = Math.cos(angle),
      sin = Math.sin(angle);
    const points = Array.from({ length: 8 }, (_, i) => [
      i & 1 ? 1 : -1,
      i & 2 ? 2 : -2,
      i & 4 ? 3 : -3,
    ]);
    const cloud = [[0, 2, 0], ...points, [0, 0, 0], points[0]!].map(
      ([x, y, z]) => new Float64Array([10 + cos * x! - sin * y!, 20 + sin * x! + cos * y!, 30 + z!])
    );
    const shape = roundedConvexHull(cloud, 0.5);
    cloud[0]!.fill(0);
    const c = placed(shape).c;
    const base = placed({ type: 'roundedBox', halfExtents: [1, 2, 3], borderRadius: 0.5 }).c;
    const [x, y, z] = base.inertia;
    expect(c.mass).toBeCloseTo(base.mass, 9);
    close(c.inertia, [cos * cos * x + sin * sin * y, cos * cos * y + sin * sin * x, z]);
    close(c.crossInertia!, [cos * sin * (x - y), 0, 0]);
    const w = createWorld({ dims: 3 });
    const frame = principalCompound(w, [{ shape, density: 1 }]);
    const body = addBody(w, {
      type: 'dynamic',
      position: frame.position,
      rotation: frame.rotation,
    });
    const [h] = addColliders(w, body, frame.colliders);
    close(
      [...getCollider(w, h!)!.inertia].sort((a, b) => a - b),
      [z, y, x]
    );
  });

  it('centres asymmetric inputs at the finished volume centroid and keeps their dimensions', () => {
    const tri = roundedTriangle(
      [
        [1e8, 0, 0],
        [1e8 + 3, 0, 0],
        [1e8, 4, 0],
      ],
      0.3
    );
    expect(tri.vertices[0][0]).not.toBeCloseTo(-1, 4);
    expect(tri.vertices[1][0]! - tri.vertices[0][0]!).toBeCloseTo(3, 12);
    const raw = [
      [0, 0, 0],
      [1, 0, 0],
      [0, 2, 0],
      [0, 0, 3],
    ];
    const hull = roundedConvexHull(raw, 0.5);
    expect(hull.vertices[0]![0]).not.toBeCloseTo(-0.25, 3);
    expect(() => placed({ ...hull, vertices: raw })).toThrow(/centroid/);
    for (const shape of [tri, hull]) {
      const w = createWorld({ dims: 3 });
      const { colliders } = principalCompound(w, [{ shape, density: 1 }]);
      const body = addBody(w, { type: 'dynamic' });
      addColliders(w, body, colliders);
      expect(getMass(w, body)).toBeCloseTo(placed(shape).c.mass, 9);
    }
  });

  it('rejects degenerate cores and invalid radii before inserting a collider', () => {
    const w = createWorld({ dims: 3 });
    const b = addBody(w, { type: 'dynamic', mass: 3 });
    for (const shape of [
      {
        ...triangle,
        vertices: [
          [0, 0, 0],
          [1, 0, 0],
          [2, 0, 0],
        ],
      },
      { ...triangle, vertices: [...triangle.vertices, [1, 1, 1]] },
      {
        ...octahedron,
        vertices: [
          [0, 0, 0],
          [1, 0, 0],
          [1, 1, 0],
          [0, 1, 0],
        ],
      },
      {
        ...octahedron,
        vertices: [
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
        ],
      },
      { ...octahedron, borderRadius: Infinity },
      { ...cone, borderRadius: -0.5 },
      { ...cone, radius: 0 },
      { ...cone, halfHeight: NaN },
    ] as ShapeDescriptor[]) {
      expect(() => validateShape(shape)).toThrow();
      expect(() => addCollider(w, b, { shape, density: 1 })).toThrow();
    }
    expect(w.colliders.byHandle.size).toBe(0);
    expect(getMass(w, b)).toBe(3);
  });
});

describe('Rapier 3D 0.21.0 geometry references', () => {
  it('supports explicit core-only mass and inertia with a separately centred collision envelope', () => {
    // Rapier roundCone(2, 1, .5) uses the core volume, local COM at y=-1
    // and diagonal inertia [pi, .4*pi, pi]. Keep that COM as the body frame.
    const w = createWorld({ dims: 3 });
    const b = addBody(w, {
      type: 'dynamic',
      position: [0, -1, 0],
      mass: (4 * Math.PI) / 3,
      inertia: [Math.PI, 0.4 * Math.PI, Math.PI],
    });
    const h = addCollider(w, b, {
      shape: cone,
      density: 1,
      contributesMass: false,
      offset: [0, reference.center - 1, 0],
    });
    expect(getMass(w, b)).toBeCloseTo(4.188790321350098, 6);
    expect(getCollider(w, h)!.mass).toBeGreaterThan(getMass(w, b));
    applyAngularImpulse(w, b, [3.1415927410125732, 1.2566370964050293, 3.1415927410125732]);
    close(getAngularVelocity(w, b), [1, 1, 1], 6);
    expect(raycast(w, [0, 4, 0], [0, -1, 0])!.distance).toBeCloseTo(1.5, 8);
  });

  it('matches independently captured castRayAndGetNormal distances on faces, rims and vertices', () => {
    // Rapier ColliderDesc.roundCone, roundTriangle and roundConvexHull
    // with radius 0.5 and unit ray directions, solid=true, maxToi=10.
    const scene = placed(cone, [0, reference.center - 2, 0]).w;
    const tri = placed(triangle).w,
      hull = placed(octahedron).w;
    for (const [w, origin, direction, distance] of [
      [scene, [4, 0, 0], [-1, 0, 0], 2.984616279602051],
      [scene, [0, 4, 0], [0, -1, 0], 1.5],
      [tri, [0, -4, 0], [0, 1, 0], 3.5000014305114746],
      [tri, [4, 0.3, 0], [-1, 0, 0], 2.5999999046325684],
      [tri, [-4, 0.3, 0], [1, 0, 0], 3.0999746322631836],
      [hull, [4, 0, 0], [-1, 0, 0], 2],
      [hull, [4, 0.3, 0.4], [-1, 0, 0], 2.2717056274414062],
      [hull, [0.4, 4, 0.8], [0, -1, 0], 2.2489073276519775],
    ] as const) {
      expect(Math.abs(raycast(w, origin, direction)!.distance - distance)).toBeLessThan(1e-4);
    }
    const face = raycast(hull, [0.4, 4, 0.8], [0, -1, 0])!;
    const length = Math.hypot(1 / 1.5, 1 / 2, 1 / 2.5);
    expect(face.distance).toBeCloseTo(4 - 2 * (1 + length / 2 - 0.4 / 1.5 - 0.8 / 2.5), 9);
    close(
      face.normal,
      [1 / 1.5, 1 / 2, 1 / 2.5].map((x) => x / length)
    );
    // Check the curved rim and tip against their exact circular sections.
    const rim = raycast(scene, [4, -2.3, 0], [-1, 0, 0])!;
    expect(Math.abs(rim.distance - 2.604719638824463)).toBeLessThan(0.005);
    expect(rim.distance).toBeCloseTo(2.6, 9);
    close(rim.normal, [0.8, -0.6, 0]);
    const tip = raycast(scene, [0.3, 4, 0], [0, -1, 0])!;
    expect(Math.abs(tip.distance - 1.6032178401947021)).toBeLessThan(0.005);
    expect(tip.distance).toBeCloseTo(1.6, 9);
    close(tip.normal, [0.6, 0.8, 0]);
  });
});

for (const [shape, top, bottom, count] of [
  [cone, 4.5 - reference.center, -0.5 - reference.center, 4],
  [triangle, 0.5, -0.5, 3],
  [octahedron, 2.5, -2.5, 1],
] as const) {
  describe(shape.type, () => {
    it('uses rounded bounds and surface witnesses in direct and indexed queries', () => {
      const { w, h, c } = placed(shape);
      const tree = createQueryIndex(w);
      const bounds = colliderAabb(w, c);
      expect(bounds.max[1]).toBeCloseTo(top, 9);
      expect(bounds.min[1]).toBeCloseTo(bottom, 9);
      const origin = [0, top + 1, 0],
        down = [0, -1, 0];
      const hit = raycast(w, origin, down)!;
      expect(hit.distance).toBeCloseTo(1, 8);
      close(hit.normal, [0, 1, 0]);
      expect(tree.raycast(origin, down)).toEqual(hit);
      expect(raycast(w, origin, down, 0.95)).toBeUndefined();
      expect(raycast(w, [0, 0, 0], down)!.distance).toBe(0);
      expect(raycast(w, [5, 0, 0], [0, 0, 1])).toBeUndefined();
      expect(pointQuery(w, [0, top - 0.2, 0])).toEqual([h]);
      expect(tree.pointQuery([0, top + 0.2, 0])).toEqual([]);
      const projection = projectPoint(w, origin)!;
      close(projection.point, [0, top, 0]);
      close(projection.normal, [0, 1, 0]);
      expect(tree.projectPoint(origin)).toEqual(projection);
      const ball = { type: 'sphere', radius: 0.25 } as const;
      expect(overlap(w, ball, [0, top + 0.24, 0])).toEqual([h]);
      expect(overlap(w, ball, [0, top + 0.26, 0])).toEqual([]);
      const cast = shapeCast(w, ball, origin, down)!;
      expect(cast.distance).toBeCloseTo(0.75, 7);
      close(cast.point, [0, top, 0], 7);
      expect(tree.shapeCast(ball, origin, down)).toEqual(cast);
      let lines = 0;
      debugDraw(w, {
        line: (_, a, b) => {
          expect([...a, ...b].every(Number.isFinite)).toBe(true);
          lines++;
        },
      });
      expect(lines).toBeGreaterThan(12);
    });
    it('stops the moving shape at a thin floor with a correctly sized contact patch', () => {
      const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree' } });
      const body = addBody(w, { type: 'dynamic', linearVelocity: [0, -1000, 0] });
      addCollider(w, body, { shape, density: 1, friction: 0 });
      const ground = addBody(w, { type: 'static', position: [0, -5.1, 0] });
      addCollider(w, ground, {
        shape: { type: 'box', halfExtents: [10, 0.1, 10] },
        density: 1,
        friction: 0,
      });
      const cast = shapeCast(w, shape, [0, 0, 0], [0, -10, 0], { excludeBody: body })!;
      expect(cast.distance).toBeCloseTo(5 + bottom, 7);
      expect(stepContinuous(w, 0.01)).toBeGreaterThan(1);
      close(getPosition(w, body), [0, -5 - bottom, 0], 6);
      close(getLinearVelocity(w, body), [0, 0, 0], 6);
      const contact = findContacts(w)[0]!;
      expect(contact.points).toHaveLength(count);
      close(contact.normal, [0, -1, 0], 7);
    });
  });
}

it('clips the perimeter of a coplanar hull face without an interior point', () => {
  const core = Array.from({ length: 8 }, (_, i) => [
    i & 1 ? 1 : -1,
    i & 2 ? 2 : -2,
    i & 4 ? 3 : -3,
  ]);
  const shape = roundedConvexHull([[0, 2, 0], ...core], 0.5);
  const w = createWorld({ dims: 3 });
  const body = addBody(w, { type: 'dynamic' });
  addCollider(w, body, { shape, density: 1 });
  const ceiling = addBody(w, { type: 'static', position: [0, 2.59, 0] });
  addCollider(w, ceiling, { shape: { type: 'box', halfExtents: [10, 0.1, 10] }, density: 1 });
  const { points } = findContacts(w)[0]!;
  expect(points).toHaveLength(4);
  for (const p of points) {
    close(p.position.map(Math.abs), [1, 2.495, 3]);
    expect(p.depth).toBeCloseTo(0.01, 8);
  }
});

it('round trips and advances a scene with a cone, an octahedron and a two-sided platform', () => {
  const text = readFileSync(new URL('../../examples/rounded-solids.yaml', import.meta.url), 'utf8');
  const scene = loadScenario(text, 'yaml');
  const copy = loadScenario(serializeScenario(scene.scenario));
  expect(copy.scenario).toEqual(scene.scenario);
  expect(checksum(copy.world)).toBe(checksum(scene.world));
  step(scene.world, 0.01);
  expect(getPosition(scene.world, scene.bodies.get('left')!)[1]).toBeLessThan(2);
});

it('separates a sphere centred within a triangle through its nearest face in both orders', () => {
  for (const reverse of [false, true])
    for (const y of [0, 1e-10, -1e-10]) {
      const w = createWorld({ dims: 3 });
      const base = addBody(w, { type: 'static' });
      const sphere = addBody(w, { type: 'dynamic', position: [0.25, y, 0] });
      const plate = () => addCollider(w, base, { shape: triangle, density: 1 });
      if (!reverse) plate();
      addCollider(w, sphere, { shape: { type: 'sphere', radius: 0.2 }, density: 1 });
      if (reverse) plate();
      const result = findContacts(w)[0]!;
      expect(Math.abs(result.normal[1])).toBeCloseTo(1, 9);
      if (y !== 0) expect(result.normal[1]).toBeCloseTo(Math.sign(y) * (reverse ? -1 : 1), 9);
      expect(result.points[0]!.depth).toBeCloseTo(0.7, 8);
    }
});
