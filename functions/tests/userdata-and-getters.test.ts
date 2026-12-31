import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  applyForce,
  applyTorque,
  box3DContactHooks,
  checksum,
  colliderHandles,
  createWorld,
  getAngularVelocity,
  getBodyColliders,
  getBodyJoints,
  getBodyUserData,
  getColliderUserData,
  getDamping,
  getForce,
  getGravity,
  getGravityScale,
  getJointUserData,
  getLinearVelocity,
  getTorque,
  jointHandles,
  removeBody,
  removeCollider,
  removeJoint,
  resetForces,
  resetTorques,
  restore,
  setBodyUserData,
  setColliderUserData,
  setDamping,
  setGravity,
  setGravityScale,
  setJointUserData,
  snapshot,
  step,
  stepContinuous,
  type BodyHandle,
  type ColliderHandle,
  type JointHandle,
} from '../src/index';

describe('userData on bodies, colliders and joints', () => {
  it('stores, updates, snapshots and cleans up userData without leaking across slot reuse', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const a = addBody(world, {
      type: 'dynamic',
      mass: 1,
      userData: { entityId: 42, tag: 'player' },
    });
    const b = addBody(world, { type: 'static' });
    expect(getBodyUserData(world, a)).toEqual({ entityId: 42, tag: 'player' });
    expect(getBodyUserData(world, b)).toBeUndefined();

    const c1 = addCollider(world, a, {
      shape: { type: 'sphere', radius: 0.5 },
      density: 1,
      userData: 'torso',
    });
    const c2 = addCollider(world, a, {
      shape: { type: 'sphere', radius: 0.25 },
      offset: [0, -0.5, 0],
      density: 1,
      contributesMass: false,
      userData: 'feet',
    });
    expect(getColliderUserData(world, c1)).toBe('torso');
    expect(getColliderUserData(world, c2)).toBe('feet');

    const j = addJoint(world, {
      type: 'distance',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0, 0],
      userData: 99,
    });
    expect(getJointUserData(world, j)).toBe(99);

    // Snapshot & restore preserves all serializable userData.
    const copy = createWorld({ dims: 3, gravity: [0, 0, 0] });
    restore(copy, snapshot(world));
    expect(getBodyUserData(copy, a)).toEqual({ entityId: 42, tag: 'player' });
    expect(getColliderUserData(copy, c1)).toBe('torso');
    expect(getColliderUserData(copy, c2)).toBe('feet');
    expect(getJointUserData(copy, j)).toBe(99);

    // Runtime updates & clearing to undefined.
    setBodyUserData(world, b, 'ground');
    expect(getBodyUserData(world, b)).toBe('ground');
    setBodyUserData(world, b, undefined);
    expect(getBodyUserData(world, b)).toBeUndefined();

    setColliderUserData(world, c2, { hitZone: 'head' });
    expect(getColliderUserData(world, c2)).toEqual({ hitZone: 'head' });
    setJointUserData(world, j, 'tether');
    expect(getJointUserData(world, j)).toBe('tether');

    // Removal cleans up userData and rejects stale handles.
    removeCollider(world, c2);
    expect(() => getColliderUserData(world, c2)).toThrow();
    expect(() => setColliderUserData(world, c2, 'x')).toThrow();

    removeJoint(world, j);
    expect(() => getJointUserData(world, j)).toThrow();
    expect(() => setJointUserData(world, j, 'x')).toThrow();

    removeBody(world, a);
    expect(() => getBodyUserData(world, a)).toThrow();
    expect(() => setBodyUserData(world, a, 'x')).toThrow();
    expect(() => getColliderUserData(world, c1)).toThrow();

    // Reused body slot starts with undefined userData.
    const reused = addBody(world, { type: 'dynamic', mass: 1 });
    expect(getBodyUserData(world, reused)).toBeUndefined();
  });

  it('handles null, nested null, bigints, functions and class instances across snapshot, checksum, transactional step and stepContinuous', () => {
    class HostNode {
      constructor(public readonly name: string) {}
    }
    const fn = () => 42;
    const node = new HostNode('mesh-1');
    const nestedNull = { parent: null, id: 7n };
    const values: readonly unknown[] = [null, nestedNull, fn, 1n, -9007199254740993n, node];

    for (const target of ['body', 'collider', 'joint'] as const) {
      for (const value of values) {
        const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
        const a = addBody(world, { type: 'dynamic', mass: 1, position: [0, 2, 0] });
        const b = addBody(world, { type: 'static', position: [0, 0, 0] });
        const c = addCollider(world, a, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
        addCollider(world, b, { shape: { type: 'box', halfExtents: [5, 0.5, 5] }, density: 1 });
        const j = addJoint(world, {
          type: 'distance',
          bodyA: a,
          bodyB: b,
          anchorA: [0, 0, 0],
          anchorB: [0, 0, 0],
        });

        const set = (v: unknown) => {
          if (target === 'body') setBodyUserData(world, a, v);
          else if (target === 'collider') setColliderUserData(world, c, v);
          else setJointUserData(world, j, v);
        };
        const get = (w = world) =>
          target === 'body'
            ? getBodyUserData(w, a)
            : target === 'collider'
              ? getColliderUserData(w, c)
              : getJointUserData(w, j);

        set(value);
        expect(get()).toBe(value);

        // snapshot, restore and checksum must never throw.
        const saved = snapshot(world);
        const hash = checksum(world);
        expect(hash).toMatch(/^[0-9a-f]{8}$/);
        const copy = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
        restore(copy, saved);
        if (typeof value === 'function' || value instanceof HostNode) {
          expect(get(copy)).toBeUndefined();
        } else {
          expect(get(copy)).toEqual(value);
        }

        // Plain step, transactional substep (Box3D substeps > 1) and stepContinuous all succeed
        // and preserve exact live references and prototypes.
        step(world, 1 / 60);
        expect(get()).toBe(value);

        step(world, 1 / 60, box3DContactHooks(world, { substeps: 2 }));
        expect(get()).toBe(value);
        if (value instanceof HostNode) expect(get()).toBeInstanceOf(HostNode);

        stepContinuous(world, 1 / 60);
        expect(get()).toBe(value);
      }
    }
  });
});

describe('handle discovery, property getters and load resetters', () => {
  for (const dims of [2, 3] as const) {
    const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
    const ball =
      dims === 2
        ? ({ type: 'circle', radius: 0.5 } as const)
        : ({ type: 'sphere', radius: 0.5 } as const);

    it(`reads gravity, damping, gravityScale, forces, torques, handles and resets accumulators (${dims}D)`, () => {
      const world = createWorld({ dims, gravity: v(0, -10) });
      expect(getGravity(world)).toEqual(v(0, -10));
      setGravity(world, v(1, -5, 2));
      expect(getGravity(world)).toEqual(v(1, -5, 2));
      setGravity(world, v(0, 0));

      const a = addBody(world, {
        type: 'dynamic',
        mass: 2,
        inertia: dims === 2 ? [1] : [1, 1, 1],
        linearDamping: 0.3,
        angularDamping: 0.4,
        gravityScale: 0.5,
      });
      const b = addBody(world, { type: 'static' });
      expect(getDamping(world, a)).toEqual({ linear: 0.3, angular: 0.4 });
      expect(getGravityScale(world, a)).toBe(0.5);

      setDamping(world, a, 0.7, 0.8);
      setGravityScale(world, a, -1.5);
      expect(getDamping(world, a)).toEqual({ linear: 0.7, angular: 0.8 });
      expect(getGravityScale(world, a)).toBe(-1.5);

      // Handle discovery
      const c1 = addCollider(world, a, { shape: ball, density: 1 });
      const c2 = addCollider(world, b, { shape: ball, density: 1 });
      const j = addJoint(world, {
        type: 'distance',
        bodyA: a,
        bodyB: b,
        anchorA: v(0, 0),
      });
      expect(getBodyColliders(world, a)).toEqual([c1]);
      expect(getBodyColliders(world, b)).toEqual([c2]);
      expect(colliderHandles(world)).toEqual([c1, c2]);
      expect(getBodyJoints(world, a)).toEqual([j]);
      expect(getBodyJoints(world, b)).toEqual([j]);
      expect(jointHandles(world)).toEqual([j]);

      // One-step force & torque readback and reset
      const f = v(10, -4, 2);
      const t = dims === 2 ? [3] : [1, -2, 3];
      applyForce(world, a, f);
      applyTorque(world, a, t);
      expect(getForce(world, a)).toEqual(f);
      expect(getTorque(world, a)).toEqual(t);

      resetForces(world, a);
      resetTorques(world, a);
      expect(getForce(world, a)).toEqual(v(0, 0));
      expect(getTorque(world, a)).toEqual(dims === 2 ? [0] : [0, 0, 0]);

      step(world, 1 / 60);
      expect(getLinearVelocity(world, a)).toEqual(v(0, 0));
      expect(getAngularVelocity(world, a)).toEqual(dims === 2 ? [0] : [0, 0, 0]);

      // Stale handles throw
      expect(() => getBodyColliders(world, 9999 as BodyHandle)).toThrow();
      expect(() => getBodyJoints(world, 9999 as BodyHandle)).toThrow();
      expect(() => getDamping(world, 9999 as BodyHandle)).toThrow();
      expect(() => getGravityScale(world, 9999 as BodyHandle)).toThrow();
      expect(() => getForce(world, 9999 as BodyHandle)).toThrow();
      expect(() => resetForces(world, 9999 as BodyHandle)).toThrow();
      expect(() => getColliderUserData(world, 9999 as ColliderHandle)).toThrow();
      expect(() => getJointUserData(world, 9999 as JointHandle)).toThrow();
    });
  }
});
