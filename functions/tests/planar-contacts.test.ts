import { expect, it } from 'bun:test';
import {
  createWorld,
  addBody,
  addCollider,
  findContacts,
  projectPoint,
  shapeCast,
  type ShapeDescriptor,
} from '../src/index';

function contact(a: ShapeDescriptor, b: ShapeDescriptor, p: number[], angle = 0) {
  const w = createWorld({ dims: 2 });
  addCollider(w, addBody(w, { type: 'static' }), { shape: a, density: 1 });
  addCollider(w, addBody(w, { type: 'dynamic', position: p, rotation: [angle] }), {
    shape: b,
    density: 1,
  });
  return findContacts(w)[0];
}
const base = { type: 'rectangle', halfExtents: [12, 6] } as const;
const pill = { type: 'capsule2d', radius: 0.2, halfHeight: 1 } as const;

it('chooses an in-plane minimum translation for deep containment at arbitrary scales', () => {
  const m = contact(base, { type: 'rectangle', halfExtents: [3, 2] }, [1, 1])!;
  expect(m.normal[1]).toBeCloseTo(1, 12);
  expect(m.normal[2]).toBe(0);
  expect(m.points).toHaveLength(2);
  for (const p of m.points) {
    expect(p.depth).toBeCloseTo(7, 12);
    expect(p.position[1]).toBeCloseTo(2.5, 12);
    expect(p.position[2]).toBe(0);
  }
  const circle = contact(base, { type: 'circle', radius: 0.5 }, [-4, -2])!;
  expect(circle.points[0]!.depth).toBeCloseTo(4.5, 12);
  expect(circle.normal[1]).toBeCloseTo(-1, 12);
});

it('separates collinear capsule ends, parallel sides and crossed spines', () => {
  expect(contact(pill, pill, [0, 3])).toBeUndefined();
  const cap = contact(pill, pill, [0, 2.1])!;
  expect(cap.points).toHaveLength(1);
  expect(cap.points[0]!.depth).toBeCloseTo(0.3, 10);
  const parallel = contact(pill, pill, [0.3, 0.6])!;
  expect(parallel.points).toHaveLength(2);
  for (const p of parallel.points) expect(p.depth).toBeCloseTo(0.1, 10);
  const cross = contact(pill, pill, [0.5, 0], Math.PI / 2)!;
  expect(cross.normal[0]).toBeCloseTo(1, 10);
  expect(cross.points[0]!.depth).toBeCloseTo(0.9, 10);
});

it('projects on the nearest corner and computes a diagonal cast at Euclidean clearance', () => {
  const w = createWorld({ dims: 2 });
  addCollider(w, addBody(w, { type: 'static' }), { shape: base, density: 1 });
  const outside = projectPoint(w, [15, 10])!;
  expect(outside.point).toEqual([12, 6, 0]);
  expect(outside.distance).toBeCloseTo(5, 12);
  const cast = shapeCast(w, { type: 'circle', radius: 1 }, [15, 10], [-3, -4])!;
  expect(cast.fraction).toBeCloseTo(0.8, 10);
  expect(cast.normal[0]).toBeCloseTo(0.6, 10);
  expect(cast.normal[1]).toBeCloseTo(0.8, 10);
});
