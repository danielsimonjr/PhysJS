import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  createWorld,
  getCollider,
  getMass,
  removeColliders,
} from '../src/index';

// Records the current behaviour of https://github.com/danielsimonjr/PhysJS/issues/258.
// Body and collider handles carry no world identity, so a handle from one world resolves
// in another world that has a live object with the same number.
// Invert these assertions when the world-id fix lands: foreign handles must then be rejected.
describe('KNOWN BUG #258: handles carry no world identity (invert when fixed)', () => {
  it('getMass reads the receiving world body mass for a foreign body handle', () => {
    const A = createWorld({ dims: 3 });
    const B = createWorld({ dims: 3 });
    const bodyA = addBody(A, { type: 'dynamic', mass: 2 });
    const bodyB = addBody(B, { type: 'dynamic', mass: 7 });

    expect(bodyA).toBe(bodyB);
    expect(getMass(A, bodyA)).toBe(2);
    expect(getMass(B, bodyA)).toBe(7);
  });

  it('removeColliders removes the receiving world collider for a foreign collider handle', () => {
    const A = createWorld({ dims: 3 });
    const B = createWorld({ dims: 3 });
    const bodyA = addBody(A, { type: 'dynamic', mass: 2 });
    const bodyB = addBody(B, { type: 'dynamic', mass: 7 });
    const colA = addCollider(A, bodyA, { shape: { type: 'sphere', radius: 1 }, density: 1 });
    const colB1 = addCollider(B, bodyB, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
    const colB2 = addCollider(B, bodyB, { shape: { type: 'sphere', radius: 0.25 }, density: 1 });

    expect(colA).toBe(colB1);
    expect(getCollider(B, colB1)?.body).toBe(bodyB);
    expect([...B.colliders.byHandle.keys()]).toEqual([colB1, colB2]);

    expect(() => removeColliders(B, [colA])).not.toThrow();

    expect(getCollider(B, colB1)).toBeUndefined();
    expect([...B.colliders.byHandle.keys()]).toEqual([colB2]);
    expect(getCollider(A, colA)?.body).toBe(bodyA);
  });
});
