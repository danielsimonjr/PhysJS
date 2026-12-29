import { expect, it } from 'bun:test';
import {
  createWorld,
  addBody,
  addCollider,
  getCollider,
  raycast,
  pointQuery,
  shapeCast,
  findContacts,
} from '../src/index';
for (const type of ['cylinder', 'cone'] as const) {
  it('computes centroidal moments and curved surface rays for ' + type, () => {
    const world = createWorld({ dims: 3 });
    const body = addBody(world, { type: 'dynamic' });
    const shape = { type, radius: 2, halfHeight: 3 } as const;
    const h = addCollider(world, body, { shape, density: 2 });
    const collider = getCollider(world, h)!;
    const cone = type === 'cone';
    const mass = (48 * Math.PI) / (cone ? 3 : 1);
    expect(collider.mass).toBeCloseTo(mass, 9);
    expect(collider.inertia[1]).toBeCloseTo(mass * 4 * (cone ? 0.3 : 0.5), 8);
    expect(collider.inertia[0]).toBeCloseTo(mass * (cone ? 1.95 : 4), 8);
    expect(raycast(world, [0, -10, 0], [0, 1, 0])!.distance).toBeCloseTo(cone ? 8.5 : 7);
    expect(raycast(world, [0, 10, 0], [0, -1, 0])!.distance).toBeCloseTo(cone ? 5.5 : 7);
    expect(raycast(world, [5, 0, 0], [-1, 0, 0])!.distance).toBeCloseTo(cone ? 3.5 : 3);
    expect(raycast(world, [5, 0, 0], [1, 0, 0])).toBeUndefined();
    expect(raycast(world, [0, 0, 0], [1, 0, 0])!.distance).toBe(0);
    expect(pointQuery(world, [0, 0, 0])).toEqual([h]);
    expect(
      shapeCast(world, { type: 'sphere', radius: 0.5 }, [0, -10, 0], [0, 10, 0])!.distance
    ).toBeCloseTo(cone ? 8 : 6.5, 5);
    const floor = addBody(world, { type: 'static', position: [0, cone ? -2.49 : -3.99, 0] });
    addCollider(world, floor, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
    const contacts = findContacts(world);
    expect(contacts).toHaveLength(1);
    expect(contacts[0]!.points[0]!.depth).toBeCloseTo(0.01, 4);
  });
}
