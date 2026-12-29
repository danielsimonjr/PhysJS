import { convexHull3D } from '@danielsimonjr/mathts-functions';
import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  checksum,
  convexDecomposition,
  createQueryIndex,
  createScenario,
  createWorld,
  decomposeMesh,
  decomposePolygon,
  findContacts,
  getCollider,
  getLinearVelocity,
  getMass,
  getPosition,
  loadScenario,
  overlap,
  pointQuery,
  principalCompound,
  raycast,
  serializeScenario,
  setPosition,
  shapeCast,
  stepContinuous,
  validateShape,
  type ColliderDescriptor,
  type ShapeDescriptor,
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
const edges = L.flatMap((_, i) => [i, (i + 1) % L.length]);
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
const solid = prism(L, [
  [0, 1, 2],
  [0, 2, 3],
  [0, 3, 5],
  [3, 4, 5],
]);
function massFrame(dims: 2 | 3, parts: ColliderDescriptor[]) {
  const w = createWorld({ dims });
  const frame = principalCompound(w, parts);
  const body = addBody(w, { type: 'dynamic', position: frame.position, rotation: frame.rotation });
  addColliders(w, body, frame.colliders);
  const inertia = Array.from(w.bodies.fields.inertia.slice(dims === 2 ? 2 : 0, 3)).sort(
    (a, b) => a - b
  );
  return { center: frame.position, inertia, mass: getMass(w, body), w };
}

for (const ref of native) {
  const dims = ref.dims as 2 | 3;
  const v = (x: number, y: number, z = 0.5) => [x, y, z].slice(0, dims);
  it(
    'checks exact ' +
      dims +
      'D parts against L geometry and Rapier ' +
      ref.version +
      ' at resolution ' +
      ref.resolution,
    () => {
      const parts = convexDecomposition(
        new Float32Array((dims === 2 ? L : solid.vertices).flat()),
        new Uint32Array(dims === 2 ? edges : solid.indices),
        { dims, maxConvexHulls: 16 }
      );
      expect(parts).toHaveLength(2);
      const { w, mass, center, inertia } = massFrame(dims, parts);
      expect(mass).toBeCloseTo(5, 9);
      expect(Math.abs(mass - ref.mass) / 5).toBeLessThan(0.015);
      for (const [k, x] of center.entries()) {
        expect(x).toBeCloseTo(k === 2 ? 0.5 : 1.1, 9);
        expect(Math.abs(x - ref.centroid[k]!)).toBeLessThan(0.03);
      }
      const moments = dims === 2 ? [217 / 30] : [67 / 30, 35 / 6, 217 / 30];
      for (const [k, x] of inertia.entries()) {
        expect(x).toBeCloseTo(moments[k]!, 8);
        expect(Math.abs(x - ref.inertia[k]!) / x).toBeLessThan(0.03);
      }
      const index = createQueryIndex(w);
      const hits = [v(0.5, 0.5), v(0.5, 2), v(2, 0.5), v(1.5, 1.5), v(2.5, 2.5), v(3.5, 0.5)].map(
        (p) => index.pointQuery(p).length > 0
      );
      expect(hits).toEqual(ref.inside);
      for (const [i, x] of [0.5, 2, 3.5].entries()) {
        const hit = raycast(w, v(x, 4), v(0, -4, 0));
        if (ref.ray[i] === null) expect(hit).toBeUndefined();
        else {
          expect(hit!.distance).toBeCloseTo(i === 0 ? 1 : 3, 7);
          expect(Math.abs(hit!.distance / 4 - ref.ray[i]!)).toBeLessThan(0.016);
        }
      }
    }
  );
}

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0.5) => [x, y, z].slice(0, dims);
  const ball: ShapeDescriptor = { type: dims === 2 ? 'circle' : 'sphere', radius: 0.2 };
  it('casts, collides and resolves a fast impact in the ' + dims + 'D recess', () => {
    const parts = dims === 2 ? decomposePolygon(L) : decomposeMesh(solid.vertices, solid.indices);
    const w = createWorld({ dims, gravity: v(0, 0, 0), solver: { broadphase: 'tree' } });
    addColliders(w, addBody(w, { type: 'static' }), parts);
    const start = v(2, 2),
      delta = v(0, -2, 0);
    expect(overlap(w, ball, start)).toEqual([]);
    expect(shapeCast(w, ball, start, delta)!.fraction).toBeCloseTo(0.4, 6);
    const moving = addBody(w, { type: 'dynamic', position: start, linearVelocity: v(0, -60, 0) });
    addCollider(w, moving, { shape: ball, density: 1 });
    expect(stepContinuous(w, 1 / 30)).toBe(2);
    expect(getPosition(w, moving)[1]).toBeCloseTo(1.2, 6);
    expect(getLinearVelocity(w, moving)[1]).toBeCloseTo(0, 6);
    setPosition(w, moving, v(1.15, 1.15));
    expect(findContacts(w)).toHaveLength(2);
  });
}

it('partitions a 2D frame with two holes and preserves material through YAML', () => {
  const outer = [
    [0, 0],
    [6, 0],
    [6, 4],
    [0, 4],
    [0, 0],
  ];
  const holes = [
    [
      [1, 1],
      [2, 1],
      [2, 3],
      [1, 3],
    ],
    [
      [4, 1],
      [4, 3],
      [5, 3],
      [5, 1],
    ],
  ];
  const parts = decomposePolygon(outer, { holes, density: 2, friction: 0.35 });
  const { mass, center } = massFrame(2, parts);
  expect(mass).toBeCloseTo(40, 9);
  expect(center[0]).toBeCloseTo(3, 9);
  expect(center[1]).toBeCloseTo(2, 9);
  const scene = createScenario({
    version: 1,
    world: { dims: 2 },
    assets: [{ id: 'frame', body: { type: 'static' }, colliders: parts }],
    instances: [{ id: 'panel', asset: 'frame' }],
  });
  for (const format of ['json', 'yaml'] as const) {
    const { world: w } = loadScenario(serializeScenario(scene.scenario, format), format);
    expect(checksum(w)).toBe(checksum(scene.world));
    for (const c of w.colliders.byHandle.values()) expect(c.friction).toBe(0.35);
    for (const x of [1.5, 4.5]) {
      expect(pointQuery(w, [x, 2])).toEqual([]);
      expect(raycast(w, [x, 2], [0, 1])!.distance).toBeCloseTo(1, 9);
    }
    expect(pointQuery(w, [3, 2])).toHaveLength(1);
  }
});

it('splits and recentres sloping 2D pieces for large translated coordinates', () => {
  const parts = decomposePolygon(
    L.slice()
      .reverse()
      .map(([x, y]) => [1e7 + x! + 0.25 * y!, 2e7 + y!])
  );
  for (const part of parts) validateShape(part.shape);
  const { mass, center, w } = massFrame(2, parts);
  expect(mass).toBeCloseTo(5, 7);
  expect(center[0]).toBeCloseTo(1e7 + 1.375, 7);
  expect(center[1]).toBeCloseTo(2e7 + 1.1, 7);
  expect(pointQuery(w, [1e7 + 2.5, 2e7 + 2])).toHaveLength(0);
  expect(pointQuery(w, [1e7 + 1, 2e7 + 2]).length).toBeGreaterThan(0);
});

it('clips an oblique 3D extrusion with mixed winding and duplicated input coordinates', () => {
  const transform = ([x, y, z]: number[]) => [x! + 0.35 * z!, y! + 0.2 * x!, z! + 0.3 * y!];
  const vertices = solid.vertices.map(transform);
  const indices = [...solid.indices];
  for (let i = 0; i < indices.length; i += 6)
    [indices[i], indices[i + 1]] = [indices[i + 1]!, indices[i]!];
  const soup = indices.map((i) => vertices[i]!);
  const parts = decomposeMesh(
    soup,
    soup.map((_, i) => i)
  );
  expect(parts.length).toBeLessThanOrEqual(4);
  expect(parts.every((p) => p.shape.type === 'convexPolyhedron')).toBe(true);
  const { mass, center, w } = massFrame(3, parts);
  expect(mass).toBeCloseTo(5 * (1 + 0.35 * 0.2 * 0.3), 7);
  for (const [k, x] of transform([1.1, 1.1, 0.5]).entries()) expect(center[k]).toBeCloseTo(x, 8);
  expect(pointQuery(w, transform([2, 2, 0.5]))).toHaveLength(0);
  expect(pointQuery(w, transform([2, 0.5, 0.5])).length).toBeGreaterThan(0);
});

function cube(a: number, b: number) {
  return prism(
    [
      [a, a],
      [b, a],
      [b, b],
      [a, b],
    ],
    [
      [0, 1, 2],
      [0, 2, 3],
    ],
    a,
    b
  );
}
function combine(...parts: ReturnType<typeof cube>[]) {
  const vertices: number[][] = [],
    indices: number[] = [];
  for (const p of parts) {
    indices.push(...p.indices.map((i) => i + vertices.length));
    vertices.push(...p.vertices);
  }
  return { vertices, indices };
}

it('keeps nested cavities and disconnected solids in exact and sampled meshes', () => {
  const { vertices, indices } = combine(cube(0, 4), cube(1, 3), cube(5, 6));
  for (const opts of [{}, { resolution: 24 }]) {
    const parts = decomposeMesh(vertices, indices, opts);
    const { w, mass } = massFrame(3, parts);
    expect(mass).toBeCloseTo(57, 8);
    expect(pointQuery(w, [2, 2, 2])).toEqual([]);
    expect(pointQuery(w, [4.5, 4.5, 4.5])).toEqual([]);
    expect(pointQuery(w, [5.5, 5.5, 5.5])).toHaveLength(1);
    expect(raycast(w, [2, 2, 2], [0, 0, 1])!.distance).toBeCloseTo(1, 8);
  }
});

it('samples the sloping face of a tetrahedron with decreasing volume error', () => {
  const vertices = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  const indices = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
  const exact = decomposeMesh(vertices, indices);
  expect(exact).toHaveLength(1);
  expect(massFrame(3, exact).mass).toBeCloseTo(1 / 6, 10);
  const errors = [8, 16, 32].map((resolution) => {
    const parts = decomposeMesh(vertices, indices, { resolution });
    const w = createWorld({ dims: 3 });
    const handles = addColliders(w, addBody(w, { type: 'static' }), parts);
    const volume = handles.reduce((m, h) => m + getCollider(w, h)!.mass, 0);
    expect(pointQuery(w, [0.1, 0.1, 0.1]).length).toBeGreaterThan(0);
    expect(pointQuery(w, [0.6, 0.6, 0.1])).toEqual([]);
    return Math.abs(volume - 1 / 6);
  });
  expect(errors[1]).toBeLessThan(errors[0]!);
  expect(errors[2]).toBeLessThan(errors[1]!);
  expect(errors[2]).toBeLessThan(0.001);
});

it('keeps symmetric convex rings and dense convex meshes whole without numerical slivers', () => {
  const n = 101;
  const circle = Array.from({ length: n }, (_, i) => [
    Math.cos((2 * Math.PI * i) / n),
    Math.sin((2 * Math.PI * i) / n),
  ]);
  const parts = decomposePolygon(circle, { maxConvexHulls: 1 });
  expect(parts).toHaveLength(1);
  expect(massFrame(2, parts).mass).toBeCloseTo((n * Math.sin((2 * Math.PI) / n)) / 2, 9);
  const sphere = circle.map((_, i) => {
    const z = (2 * (i + 0.5)) / n - 1;
    const r = Math.sqrt(1 - z * z);
    return [Math.cos(i * 2.39996) * r, Math.sin(i * 2.39996) * r, z];
  });
  const hull = decomposeMesh(sphere, convexHull3D(sphere).flat(), { maxConvexHulls: 1 });
  expect(hull).toHaveLength(1);
  expect(hull[0]!.shape.type).toBe('convexPolyhedron');
});

it('handles shuffled 2D segments, independent components and an island enclosed in a hole', () => {
  const vertices: number[][] = [],
    indices: number[] = [];
  for (const [a, b] of [
    [0, 6],
    [1, 5],
    [2, 4],
    [7, 8],
  ] as const) {
    const n = vertices.length;
    vertices.push([a, a], [b, a], [b, b], [a, b]);
    indices.push(n + 2, n + 1, n, n + 3, n + 2, n + 3, n, n + 1);
  }
  const parts = convexDecomposition(vertices, indices, { dims: 2 });
  const { mass, w } = massFrame(2, parts);
  expect(mass).toBeCloseTo(25, 8);
  expect(pointQuery(w, [1.5, 1.5])).toEqual([]);
  expect(pointQuery(w, [3, 3]).length).toBeGreaterThan(0);
  expect(pointQuery(w, [7.5, 7.5]).length).toBeGreaterThan(0);
});

it('preserves the shoelace area of a rotated concave star without filling its notches', () => {
  const loop = Array.from({ length: 18 }, (_, i) => {
    const t = (2 * Math.PI * i) / 18 + 0.16,
      r = i % 2 === 0 ? 3 : 1;
    return [r * Math.cos(t), r * Math.sin(t)];
  });
  const expected =
    loop.reduce((a, [x, y], i) => {
      const q = loop[(i + 1) % loop.length]!;
      return a + x! * q[1]! - y! * q[0]!;
    }, 0) / 2;
  const parts = decomposePolygon(loop);
  const { mass, w } = massFrame(2, parts);
  expect(mass).toBeCloseTo(expected, 8);
  for (const [i, p] of loop.entries()) {
    expect(
      pointQuery(
        w,
        p.map((x) => 0.95 * x)
      ).length
    ).toBeGreaterThan(0);
    if (i % 2)
      expect(
        pointQuery(
          w,
          p.map((x) => 1.05 * x)
        )
      ).toHaveLength(0);
  }
});

it('preserves a tunnel through a genus-one indexed mesh in both decomposition modes', () => {
  const square = (a: number, b: number, z: number) => [
    [a, a, z],
    [b, a, z],
    [b, b, z],
    [a, b, z],
  ];
  const vertices = [...square(0, 4, 0), ...square(1, 3, 0), ...square(0, 4, 1), ...square(1, 3, 1)];
  const indices: number[] = [];
  function quad(a: number, b: number, c: number, d: number) {
    indices.push(a, b, c, a, c, d);
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(i, j, j + 4, i + 4);
    quad(i + 8, j + 8, j + 12, i + 12);
    quad(i, j, j + 8, i + 8);
    quad(i + 4, j + 4, j + 12, i + 12);
  }
  for (const opts of [{}, { resolution: 32 }]) {
    const parts = decomposeMesh(vertices, indices, opts);
    const { mass, w } = massFrame(3, parts);
    expect(mass).toBeCloseTo(12, 8);
    expect(shapeCast(w, { type: 'sphere', radius: 0.75 }, [2, 2, 3], [0, 0, -6])).toBeUndefined();
    expect(
      shapeCast(w, { type: 'sphere', radius: 0.25 }, [0.5, 2, 3], [0, 0, -6])!.distance
    ).toBeCloseTo(1.75, 6);
  }
});

it('rejects ambiguous planar input and respects an explicit piece budget', () => {
  expect(() =>
    decomposePolygon([
      [0, 0],
      [2, 2],
      [0, 2],
      [2, 0],
    ])
  ).toThrow(/intersect/);
  expect(() =>
    decomposePolygon([
      [0, 0],
      [2, 0],
      [1, 0],
      [0, 2],
    ])
  ).toThrow();
  expect(() =>
    decomposePolygon(L, {
      holes: [
        [
          [1.5, 1.5],
          [2, 1.5],
          [1.5, 2],
        ],
      ],
    })
  ).toThrow(/holes/);
  expect(() =>
    decomposePolygon(L, {
      holes: [
        [
          [0, 0],
          [0.1, 0.2],
          [0.2, 0.1],
        ],
      ],
    })
  ).toThrow();
  expect(() => decomposePolygon(L, { maxConvexHulls: 1 })).toThrow(/maxConvexHulls/);
  expect(() => decomposePolygon(L, { density: 0 })).toThrow(/density/);
  expect(() => convexDecomposition(L, edges.slice(2), { dims: 2 })).toThrow(/closed/);
  expect(() => convexDecomposition(L, [0, 1, 1], { dims: 2 })).toThrow(/incomplete/);
  expect(() => convexDecomposition(L, [0, 10], { dims: 2 })).toThrow(/index/);
  expect(() => decomposePolygon([1, 2, 3])).toThrow(/incomplete/);
  expect(() => decomposePolygon([0, 0, 1, 0, 0, NaN])).toThrow();
});

it('rejects open, degenerate, self-intersecting and nonmanifold solids before decomposition', () => {
  const { vertices, indices } = solid;
  expect(() => decomposeMesh(vertices, indices.slice(3))).toThrow(/closed/);
  expect(() => decomposeMesh(vertices, indices.concat(indices.slice(0, 3)))).toThrow(/manifold/);
  expect(() => decomposeMesh(vertices, [0, 0, 1])).toThrow();
  expect(() => decomposeMesh(vertices, [0, 1.5, 2])).toThrow();
  expect(() => decomposeMesh(vertices, indices, { maxConvexHulls: 1 })).toThrow(/maxConvexHulls/);
  expect(() => decomposeMesh(vertices, indices, { resolution: 24, maxConvexHulls: 1 })).toThrow(
    /maxConvexHulls/
  );
  for (const resolution of [0, 1.5, NaN, 513])
    expect(() => decomposeMesh(vertices, indices, { resolution })).toThrow(/resolution/);
  const intersecting = combine(cube(0, 2), cube(1, 3));
  const touching = combine(cube(0, 1), cube(1, 2));
  for (const options of [{}, { resolution: 16 }]) {
    expect(() => decomposeMesh(intersecting.vertices, intersecting.indices, options)).toThrow(
      /intersect/
    );
    expect(() => decomposeMesh(touching.vertices, touching.indices, options)).toThrow(/vertex fan/);
  }
});
