import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import data from './fixtures/rapier-hull-features.json';
import {
  addBody,
  addCollider,
  checksum,
  createQueryIndex,
  createWasmStepper,
  createWorld,
  findContacts,
  getCollider,
  getMass,
  loadScenario,
  projectPointAndGetFeature,
  projectPointOnShape,
  raycast,
  restore,
  serializeScenario,
  setColliderShape,
  snapshot,
  step,
  validateShape,
  type ShapeDescriptor,
} from '../src/index';
type Sample = [number[], number[], string, number];

for (const { name, vertices, indices, samples } of data)
  it('preserves Rapier feature order on the ' + name, () => {
    const shape = { type: 'convexPolyhedron', vertices, indices } as const;
    const world = createWorld({ dims: 3 });
    const b = addBody(world, { type: 'static' });
    addCollider(world, b, { shape, density: 1 });
    const index = createQueryIndex(world);
    for (const [p, q, kind, id] of samples as Sample[]) {
      const closest = projectPointAndGetFeature(world, p)!;
      const { feature } = closest;
      expect(feature.type as string).toBe(kind);
      expect(feature.id).toBe(id);
      expect(Math.hypot(...q.map((x, i) => x - closest.point[i]!))).toBeLessThan(1e-7);
      expect(index.projectPointAndGetFeature(p)).toEqual(closest);
      expect(projectPointOnShape({ shape }, p).feature).toEqual(feature);
      const { vertices: ids, weights } = feature;
      for (let k = 0; k < 3; k++) {
        const x = ids!.reduce((s, i, j) => s + vertices[i]![k]! * weights![j]!, 0);
        expect(x).toBeCloseTo(closest.point[k]!, 11);
      }
      if (kind === 'face') {
        const ray = raycast(
          world,
          p,
          q.map((x, i) => x - p[i]!),
          1,
          { features: true }
        )!;
        expect(ray.feature?.id).toBe(id);
      }
    }
  });

it('recovers projection IDs for the original Rapier octahedron measurements', () => {
  const { vertices, indices } = data[0]!;
  const rows = readFileSync(new URL('./fixtures/rapier-projections.csv', import.meta.url), 'utf8')
    .split('\n')
    .filter((s) => s.startsWith('convexPolyhedron,'));
  expect(rows.length).toBe(17);
  for (const line of rows) {
    const row = line.split(',');
    const p = row.slice(1, 4).map(Number);
    const h = projectPointOnShape({ shape: { type: 'convexPolyhedron', vertices, indices } }, p);
    expect(h.feature.type as string).toBe(row[8]!.toLowerCase());
    expect(h.feature.id).toBe(Number(row[9]));
  }
});

for (const rounded of [false, true])
  it(
    'retains ' + (rounded ? 'rounded' : 'sharp') + ' indices through scenarios, edits and restore',
    () => {
      const { vertices, indices } = data[0]!;
      const shape: ShapeDescriptor = rounded
        ? { type: 'roundedConvexPolyhedron', vertices, indices, borderRadius: 0.1 }
        : { type: 'convexPolyhedron', vertices, indices };
      const text = JSON.stringify({
        version: 1,
        world: { dims: 3 },
        assets: [{ id: 'mesh', body: { type: 'dynamic' }, colliders: [{ shape, density: 2 }] }],
        instances: [{ id: 'item', asset: 'mesh' }],
      });
      const scene = loadScenario(text);
      const other = loadScenario(serializeScenario(scene.scenario, 'yaml'), 'yaml');
      const w = scene.world,
        body = scene.bodies.get('item')!;
      expect(checksum(w)).toBe(checksum(other.world));
      const [h] = w.colliders.byHandle.keys();
      expect(getCollider(w, h!)!.shape).toEqual(shape);
      const p = [2, 2, 2];
      const hit = projectPointAndGetFeature(w, p)!;
      expect(hit.feature.id).toBe(2);
      const initial = snapshot(w),
        index = createQueryIndex(w);
      const mass = getMass(w, body);
      setColliderShape(w, h!, { ...shape, indices: data[1]!.indices });
      expect(projectPointAndGetFeature(w, p)!.feature.id).toBe(5);
      expect(getMass(w, body)).toBeCloseTo(mass, 12);
      expect(index.projectPointAndGetFeature(p)).toEqual(hit);
      restore(w, initial);
      expect(projectPointAndGetFeature(w, p)).toEqual(hit);
      step(w, 0.01);
      createWasmStepper()(other.world, 0.01);
      expect(checksum(w)).toBe(checksum(other.world));
    }
  );

it('rejects open, repeated, reversed, nonconvex and noninteger indexing before any edit', () => {
  const { vertices, indices } = data[0]!;
  const w = createWorld({ dims: 3 });
  const b = addBody(w, { type: 'static' });
  const shape = { type: 'convexPolyhedron', vertices } as const;
  const h = addCollider(w, b, { shape, density: 1 });
  const start = checksum(w);
  const rest = indices.slice(1);
  for (const list of [
    rest,
    [indices[1]!, ...rest],
    [[5, 2, 1], ...rest],
    [[5, 1, 1], ...rest],
    [[5, 1.5, 2], ...rest],
    [[6, 1, 2], ...rest],
    [[5, 1, 3], ...rest],
  ]) {
    expect(() => setColliderShape(w, h, { ...shape, indices: list })).toThrow();
    expect(checksum(w)).toBe(start);
  }
  expect(() =>
    validateShape({ ...shape, vertices: [[-0.2, 0, 0], ...vertices.slice(1)], indices })
  ).toThrow();
  expect(() =>
    validateShape({ ...shape, vertices: [vertices[1]!, ...vertices.slice(1)], indices })
  ).toThrow();
  const raw = indices.map((face) => Uint32Array.from(face));
  setColliderShape(w, h, { ...shape, indices: raw });
  raw[0]![0] = 42;
  expect(getCollider(w, h)!.shape).toEqual({ ...shape, indices });
});

it('keeps interior triangle vertices out of a coplanar contact polygon', () => {
  const { vertices, indices } = data.find((h) => h.name === 'cube')!;
  const v = vertices.map(([x, y, z]) => [x!, y!, z!]);
  const extra = v.length;
  v.push([0, 0.75, 0]);
  const top = indices.filter((face) => face.every((i) => v[i]![1] === 0.75));
  const flat = indices.filter((face) => !top.includes(face));
  for (const tri of top)
    for (let k = 0; k < 3; k++) {
      const i = tri[k]!,
        j = tri[(k + 1) % 3]!;
      if (!top.some((other) => other !== tri && other.includes(i) && other.includes(j)))
        flat.push([i, j, extra]);
    }
  expect(flat.length).toBe(indices.length + 2);
  const w = createWorld({ dims: 3 });
  addCollider(w, addBody(w, { type: 'dynamic' }), {
    shape: { type: 'convexPolyhedron', vertices: v, indices: flat },
    density: 1,
  });
  addCollider(w, addBody(w, { type: 'static', position: [0, 0.84, 0] }), {
    shape: { type: 'box', halfExtents: [2, 0.1, 2] },
    density: 1,
  });
  const points = findContacts(w)[0]!.points;
  expect(points.length).toBe(4);
  for (const point of points) {
    expect(Math.abs(point.position[0]!)).toBeCloseTo(1, 10);
    expect(Math.abs(point.position[2]!)).toBeCloseTo(0.5, 10);
  }
});
