import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  checksum,
  createWorld,
  createQueryIndex,
  getCollider,
  heightfield,
  overlap,
  pointQuery,
  projectPoint,
  queryAabb,
  raycast,
  raycastAll,
  removeBody,
  restore,
  setColliderEnabled,
  setPosition,
  shapeCast,
  snapshot,
  step,
} from '../src/index';

const ball = { type: 'sphere', radius: 0.5 } as const;
const disc = { type: 'circle', radius: 0.4 } as const;
const solid = { shape: ball, density: 1 };
describe('captured query tree', () => {
  it('matches all scan queries for signed displacements, rotations and filters over 2D bodies', () => {
    const w = createWorld({ dims: 2 });
    for (let x = -4; x <= 4; x++) {
      const body = addBody(w, { type: 'static', position: [x * 2, x % 2] });
      addCollider(w, body, {
        shape: { type: 'rectangle', halfExtents: [0.5, 0.7] },
        density: 1,
        rotation: [x / 9],
        offset: [0.25, 0],
        sensor: x === 0,
        enabled: x !== 2,
      });
    }
    const index = createQueryIndex(w);
    const filter = { excludeSensors: true };
    expect(index.size).toBe(8);
    for (const x of [-7, -2, 0, 2, 6]) {
      const p = [x, 0],
        delta = [-2 * x - 1, 0];
      expect(index.raycast(p, delta)).toEqual(raycast(w, p, delta));
      expect(index.raycastAll(p, delta, 7, filter)).toEqual(raycastAll(w, p, delta, 7, filter));
      expect(index.projectPoint(p, filter)).toEqual(projectPoint(w, p, filter));
      expect(index.pointQuery(p)).toEqual(pointQuery(w, p));
      expect(index.overlap(disc, p, [0], filter)).toEqual(overlap(w, disc, p, [0], filter));
      expect(index.queryAabb(p, [x + 3, 2])).toEqual(queryAabb(w, p, [x + 3, 2]));
      expect(index.shapeCast(disc, p, delta, { skin: 0.1 })).toEqual(
        shapeCast(w, disc, p, delta, { skin: 0.1 })
      );
    }
  });
  it('retains the captured generation, settings and pose until explicitly refreshed', () => {
    const w = createWorld({ dims: 3 });
    const b = addBody(w, { type: 'dynamic' });
    const h = addCollider(w, b, solid);
    const initial = snapshot(w);
    const index = createQueryIndex(w);
    const before = checksum(w);
    expect(index.pointQuery([0, 0, 0])).toEqual([h]);
    expect(checksum(w)).toBe(before);
    setPosition(w, b, [9, 0, 0]);
    step(w, 0.1);
    expect(index.pointQuery([0, 0, 0])).toEqual([h]);
    expect(index.steps).toBe(0);
    expect(index.time).toBe(0);
    index.refresh();
    expect(index.revision).toBe(2);
    expect(index.steps).toBe(1);
    expect(index.time).toBe(0.1);
    expect(index.pointQuery([0, 0, 0])).toEqual([]);
    setColliderEnabled(w, h, false);
    expect(index.pointQuery([9, 0, 0])).toEqual([h]);
    index.refresh();
    expect(index.size).toBe(0);
    removeBody(w, b);
    const current = addCollider(w, addBody(w, { type: 'static' }), solid);
    index.refresh();
    restore(w, initial);
    expect(index.raycast([0, 2, 0], [0, -1, 0])?.collider).toBe(current);
    index.refresh();
    expect(index.raycast([0, 2, 0], [0, -1, 0])?.collider).toBe(h);
  });
  it('prunes a 3D terrain mesh before predicate evaluation and preserves hit order at seams', () => {
    const w = createWorld({ dims: 3 });
    const body = addBody(w, { type: 'static' });
    addColliders(w, body, heightfield(Array.from({ length: 12 }, () => Array(12).fill(0))));
    const index = createQueryIndex(w);
    let visited = 0;
    const origin = [2.5, 5, 2.5],
      dir = [0, -1, 0];
    const hits = index.raycastAll(origin, dir, Infinity, {
      predicate: () => {
        visited++;
        return true;
      },
    });
    expect(hits).toEqual(raycastAll(w, origin, dir));
    expect(hits).toHaveLength(2);
    expect(index.projectPoint(origin)).toEqual(projectPoint(w, origin));
    expect(visited).toBeLessThan(index.size / 10);
    expect(index.shapeCast(ball, origin, [0, -7, 0])).toEqual(
      shapeCast(w, ball, origin, [0, -7, 0])
    );
    expect(index.overlap(ball, [2.25, 0, 2.75])).toEqual(overlap(w, ball, [2.25, 0, 2.75]));
  });
  it('keeps callback records immutable and validates even with no candidates', () => {
    const w = createWorld({ dims: 3 });
    const index = createQueryIndex(w);
    expect(index.raycast([0, 0, 0], [1, 2, 3])).toBeUndefined();
    expect(() => index.raycast([1, 1, 1], [0, 0, 0])).toThrow();
    expect(() => index.raycast([1, 1, 1], [1, 0, 0], -1)).toThrow();
    expect(() => index.queryAabb([2, 2, 2], [1, 1, 1])).toThrow();
    expect(() => index.shapeCast(ball, [1, 1, 1], [0, 0, 0], { skin: -1 })).toThrow();
    const h = addCollider(w, addBody(w, { type: 'static' }), solid);
    index.refresh();
    index.pointQuery([0, 0, 0], {
      predicate: (_h, collider) => {
        expect(Object.isFrozen(collider)).toBe(true);
        expect(Object.isFrozen(collider.shape)).toBe(true);
        expect(collider).not.toBe(getCollider(w, h)!);
        return true;
      },
    });
  });
});
