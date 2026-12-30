import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  checksum,
  createScenario,
  createWasmStepper,
  createWorld,
  getCollider,
  getMass,
  getPosition,
  loadScenario,
  principalCompound,
  raycast,
  restoreScenario,
  roundedConvexHull,
  roundedPolygon,
  roundedTriangle,
  serializeScenario,
  setColliderShape,
  setColliderShapes,
  setDensity,
  snapshotScenario,
  step,
  type ColliderDescriptor,
  type ShapeDescriptor,
} from '../src/index';
import native from './fixtures/rapier-rounded-mass.json';

const vertices = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 2, 0],
  [0, 0, 3],
];
function geometry(type: string, borderRadius: number): ShapeDescriptor {
  switch (type) {
    case 'roundedBox':
      return { type, borderRadius, halfExtents: [1, 2, 3] };
    case 'roundedRectangle':
      return { type, borderRadius, halfExtents: [1, 2] };
    case 'roundedCone':
    case 'roundedCylinder':
      return { type, borderRadius, radius: 1, halfHeight: 2 };
    case 'roundedPolygon':
    case 'planarTriangle':
      return {
        type: 'roundedPolygon',
        borderRadius,
        vertices: [
          [0, 0],
          [3, 0],
          [0, 2],
        ],
      };
    case 'roundedConvexPolyhedron':
      return { type, borderRadius, vertices };
    case 'roundedTriangle':
      return roundedTriangle(
        [
          [0, 0, 0],
          [3, 0, 0],
          [0, 2, 0],
        ],
        borderRadius
      );
    default:
      throw new Error(type);
  }
}

for (const ref of native)
  it('checks Rapier core mass for ' + ref.type + ' with border ' + ref.borderRadius, () => {
    const dims = ref.dims as 2 | 3;
    const w = createWorld({ dims });
    const shape = geometry(ref.type, ref.borderRadius);
    const descriptor = { shape, density: 1, massModel: 'core' as const };
    if (ref.type === 'roundedTriangle') {
      const b = addBody(w, { type: 'dynamic', mass: 9 });
      const h = addCollider(w, b, descriptor);
      expect(getCollider(w, h)!.mass).toBe(ref.mass);
      expect([...getCollider(w, h)!.inertia]).toEqual(ref.moments);
      expect(getMass(w, b)).toBe(9);
      expect(getCollider(w, h)!.contributesMass).toBe(false);
      expect(raycast(w, [0, 0, 1], [0, 0, -1])!.distance).toBeCloseTo(1 - ref.borderRadius, 6);
      setColliderShape(w, h, geometry('roundedTriangle', 0.25));
      expect(getMass(w, b)).toBe(9);
      expect(() => principalCompound(w, [descriptor])).toThrow(/positive mass/);
      return;
    }
    // Rapier centres its cone at the midpoint of the core height. Place the
    // PhysJS cone at the origin of the rounded volume using the known base plane.
    if (ref.type === 'roundedCone') {
      const base = raycastConeBase(descriptor);
      Object.assign(descriptor, { offset: [0, -2 - base, 0] });
    }
    const frame = principalCompound(w, [descriptor]);
    frame.position.forEach((x, k) => expect(x).toBeCloseTo(ref.centroid[k]!, 6));
    const b = addBody(w, { type: 'dynamic', position: frame.position, rotation: frame.rotation });
    const [h] = addColliders(w, b, frame.colliders);
    expect(getMass(w, b)).toBeCloseTo(ref.mass, 5);
    const stored = getCollider(w, h!)!;
    expect(stored.massModel).toBe('core');
    const moments = stored.inertia.slice(dims === 2 ? 2 : 0).sort((a, b) => a - b);
    if (ref.type === 'planarTriangle') {
      // The dedicated native triangle constructor disagrees with its own
      // three-point convex hull on the polar moment. Check both measurements.
      expect(moments[0]).toBeCloseTo(13 / 6, 9);
      expect(ref.moments[0]).toBeCloseTo(3 * moments[0]!, 5);
    } else moments.forEach((x, k) => expect(x).toBeCloseTo(ref.moments[k]!, 4));
    setDensity(w, h!, 2);
    expect(getMass(w, b)).toBeCloseTo(ref.mass * 2, 5);
  });

function raycastConeBase(descriptor: ColliderDescriptor) {
  const w = createWorld({ dims: 3 });
  addCollider(w, addBody(w, { type: 'static' }), descriptor);
  const shape = descriptor.shape;
  if (shape.type !== 'roundedCone') throw new Error();
  return raycast(w, [0, -5, 0], [0, 1, 0])!.distance - 5 + shape.borderRadius;
}

it('keeps collision geometry when changing a rounded box mass convention and rejects invalid edits atomically', () => {
  const w = createWorld({ dims: 3 });
  const b = addBody(w, { type: 'dynamic' });
  const shape = geometry('roundedBox', 0.5);
  const handle = addCollider(w, b, { shape, density: 1 });
  const full = getMass(w, b);
  expect(full).toBeGreaterThan(48);
  const ray = () => raycast(w, [0, 0, 8], [0, 0, -1]);
  const before = ray();
  setColliderShapes(w, [{ handle, shape, massModel: 'core' }]);
  expect(ray()).toEqual(before);
  expect(getMass(w, b)).toBe(48);
  setColliderShape(w, handle, geometry('roundedBox', 1));
  expect(getMass(w, b)).toBe(48);
  expect(ray()!.distance).toBeCloseTo(4);
  const old = checksum(w);
  expect(() => setColliderShapes(w, [{ handle, shape: geometry('roundedCone', 0.5) }])).toThrow(
    /centre of mass/
  );
  expect(() => setColliderShapes(w, [{ handle, shape, massModel: 'invalid' as 'core' }])).toThrow(
    /massModel/
  );
  expect(() =>
    setColliderShapes(w, [{ handle, shape: { type: 'sphere', radius: 1 }, massModel: 'core' }])
  ).toThrow(/massModel/);
  expect(checksum(w)).toBe(old);
  setColliderShapes(w, [{ handle, shape, massModel: 'full' }]);
  expect(getMass(w, b)).toBe(full);
  setColliderShape(w, handle, { type: 'sphere', radius: 1 });
  expect(getCollider(w, handle)!.massModel).toBeUndefined();
});

it('rotates asymmetric core centroids and preserves parallel-axis offsets on both sides of a compound', () => {
  for (const dims of [2, 3] as const) {
    const w = createWorld({ dims });
    const shape =
      dims === 3
        ? roundedConvexHull(vertices, 0.2)
        : roundedPolygon(
            [
              [0, 0],
              [3, 0],
              [0, 2],
            ],
            0.2
          );
    const rotation = dims === 2 ? [Math.PI / 2] : [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
    const offset = [1e6, 5, -3].slice(0, dims);
    const descriptor = { shape, rotation, offset, density: 1, massModel: 'core' as const };
    const frame = principalCompound(w, [descriptor]);
    const expected = dims === 3 ? [0.25, 0.5, 0.75] : [1, 2 / 3];
    const shift = expected.map((x, k) => x + shape.vertices[0]![k]!);
    const delta = [-shift[1]!, shift[0]!, shift[2]!];
    frame.position.forEach((x, k) => expect(x).toBeCloseTo(offset[k]! + delta[k]!, 8));
    const b = addBody(w, { type: 'dynamic', position: frame.position, rotation: frame.rotation });
    addColliders(w, b, frame.colliders);
    expect(getMass(w, b)).toBeCloseTo(dims === 2 ? 3 : 1, 8);
    const second = addBody(w, { type: 'dynamic' });
    const parts = principalCompound(
      w,
      [-2, 2].map((x) => ({ ...descriptor, offset: [x, 0, 0].slice(0, dims) }))
    );
    addColliders(w, second, parts.colliders);
    expect(getMass(w, second)).toBeCloseTo(2 * getMass(w, b), 8);
  }
});

it('restarts core-only inertia through JSON and YAML on both steppers', () => {
  const shape = geometry('roundedCone', 0.5);
  const frame = principalCompound(createWorld({ dims: 3 }), [
    { shape, massModel: 'core', density: 1 },
  ]);
  const scene = createScenario({
    version: 1,
    world: { dims: 3 },
    assets: [
      {
        id: 'solid',
        body: { type: 'dynamic', position: frame.position, rotation: frame.rotation },
        colliders: frame.colliders,
      },
    ],
    instances: [{ id: 'cone', asset: 'solid', angularVelocity: [1, 2, 0] }],
  });
  const wasm = createWasmStepper();
  for (const format of ['json', 'yaml'] as const) {
    const copy = loadScenario(serializeScenario(scene.scenario, format), format);
    const saved = restoreScenario(snapshotScenario(copy));
    const cone = saved.bodies.get('cone')!;
    expect(getMass(saved.world, cone)).toBeCloseTo((4 * Math.PI) / 3, 8);
    expect(getPosition(saved.world, cone)[1]).toBeCloseTo(-0.1485019477, 8);
    for (let i = 0; i < 20; i++) {
      step(copy.world, 1 / 60);
      wasm(saved.world, 1 / 60);
    }
    expect(checksum(saved.world)).toBe(checksum(copy.world));
  }
});
