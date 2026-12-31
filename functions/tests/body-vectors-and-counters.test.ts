import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addChain,
  addCollider,
  addHeightfield,
  addJoint,
  addVoxelGrid,
  checksum,
  colliderAabb,
  createWorld,
  getBodyAabb,
  getCollider,
  localPoint,
  localVector,
  raycast,
  removeBody,
  removeChain,
  removeHeightfield,
  removeVoxelGrid,
  resetBroadphaseTree,
  setBodyEnabled,
  setColliderEnabled,
  setJointEnabled,
  sleepBody,
  step,
  velocityAtLocalPoint,
  velocityAtPoint,
  worldCounters,
  worldPoint,
  worldVector,
} from '../src/index';

describe('body vector transforms and local-point velocity', () => {
  it('rotates vectors without translation in 2D and preserves length', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const angle = Math.PI / 3;
    const body = addBody(world, {
      type: 'dynamic',
      mass: 2,
      position: [10, -4],
      rotation: [angle],
    });
    sleepBody(world, body);
    const before = checksum(world);

    const vLocal = [3, -4];
    const vWorld = worldVector(world, body, vLocal);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    expect(vWorld).toHaveLength(2);
    expect(vWorld[0]).toBeCloseTo(3 * c - -4 * s, 12);
    expect(vWorld[1]).toBeCloseTo(3 * s + -4 * c, 12);
    // Length preserved and unaffected by body translation.
    expect(Math.hypot(vWorld[0]!, vWorld[1]!)).toBeCloseTo(5, 12);
    // Differs from worldPoint by body position.
    const pWorld = worldPoint(world, body, vLocal);
    expect(pWorld[0]! - vWorld[0]!).toBeCloseTo(10, 12);
    expect(pWorld[1]! - vWorld[1]!).toBeCloseTo(-4, 12);

    const roundTrip = localVector(world, body, vWorld);
    expect(roundTrip).toHaveLength(2);
    expect(roundTrip[0]).toBeCloseTo(vLocal[0]!, 12);
    expect(roundTrip[1]).toBeCloseTo(vLocal[1]!, 12);

    // localPoint vs localVector differ by rotated negative translation.
    const pLocal = localPoint(world, body, vWorld);
    expect(pLocal[0]).not.toBeCloseTo(roundTrip[0]!, 3);
    // Pure read: does not wake sleeping body or alter world state.
    expect(checksum(world)).toBe(before);
  });

  it('rotates vectors without translation in 3D and rejects invalid inputs', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    // 90 deg rotation around Y: (1, 0, 0) -> (0, 0, -1), (0, 0, 1) -> (1, 0, 0)
    const half = Math.PI / 4;
    const body = addBody(world, {
      type: 'kinematic-position',
      position: [100, 200, 300],
      rotation: [Math.cos(half), 0, Math.sin(half), 0],
    });

    const w = worldVector(world, body, [2, 3, 5]);
    expect(w).toHaveLength(3);
    expect(w[0]).toBeCloseTo(5, 12);
    expect(w[1]).toBeCloseTo(3, 12);
    expect(w[2]).toBeCloseTo(-2, 12);

    const l = localVector(world, body, w);
    expect(l[0]).toBeCloseTo(2, 12);
    expect(l[1]).toBeCloseTo(3, 12);
    expect(l[2]).toBeCloseTo(5, 12);

    expect(() => worldVector(world, body, [1, 2])).toThrow();
    expect(() => localVector(world, body, [1, NaN, 0])).toThrow();

    removeBody(world, body);
    expect(() => worldVector(world, body, [1, 0, 0])).toThrow();
    expect(() => localVector(world, body, [1, 0, 0])).toThrow();
  });

  it('computes velocityAtLocalPoint matching velocityAtPoint and avoiding large-origin cancellation', () => {
    const world2 = createWorld({ dims: 2, gravity: [0, 0] });
    const b2 = addBody(world2, {
      type: 'dynamic',
      mass: 1,
      position: [5, -2],
      rotation: [Math.PI / 2],
      linearVelocity: [1, 2],
      angularVelocity: [3],
    });
    const local2 = [2, 0];
    // Rotated arm is (0, 2); omega x r = (0, 0, 3) x (0, 2, 0) = (-6, 0, 0); v + w x r = (-5, 2)
    const v2 = velocityAtLocalPoint(world2, b2, local2);
    const v2World = velocityAtPoint(world2, b2, worldPoint(world2, b2, local2));
    expect(v2).toHaveLength(2);
    expect(v2[0]).toBeCloseTo(-5, 12);
    expect(v2[1]).toBeCloseTo(2, 12);
    expect(v2[0]).toBeCloseTo(v2World[0]!, 12);
    expect(v2[1]).toBeCloseTo(v2World[1]!, 12);

    const world3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
    // Large position to ensure direct local-arm rotation avoids catastrophic cancellation.
    const b3 = addBody(world3, {
      type: 'dynamic',
      mass: 1,
      position: [1e9, -2e9, 3e9],
      rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2], // +90 deg about Z
      linearVelocity: [0.5, -1.5, 2.5],
      angularVelocity: [0, 0, 4],
    });
    // Local (0.25, 0, 0) rotates to (0, 0.25, 0); (0, 0, 4) x (0, 0.25, 0) = (-1, 0, 0)
    const v3 = velocityAtLocalPoint(world3, b3, [0.25, 0, 0]);
    expect(v3[0]).toBeCloseTo(-0.5, 12);
    expect(v3[1]).toBeCloseTo(-1.5, 12);
    expect(v3[2]).toBeCloseTo(2.5, 12);

    const s3 = addBody(world3, { type: 'static', position: [1, 2, 3] });
    expect(velocityAtLocalPoint(world3, s3, [1, 1, 1])).toEqual([0, 0, 0]);

    removeBody(world3, b3);
    expect(() => velocityAtLocalPoint(world3, b3, [0, 0, 0])).toThrow();
  });
});

describe('getBodyAabb', () => {
  it('returns the union AABB of enabled colliders with optional margin and handles disabled/empty bodies', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, {
      type: 'dynamic',
      mass: 1,
      position: [1, 2, 3],
      rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2], // +90 deg around Z
    });
    expect(getBodyAabb(world, body)).toBeUndefined();

    const c1 = addCollider(world, body, {
      shape: { type: 'box', halfExtents: [2, 1, 0.5] },
      offset: [1, 0, 0], // world offset (0, 1, 0) -> center (1, 3, 3), rotated halfExtents [1, 2, 0.5]
      density: 1,
      contributesMass: false,
    });
    const c2 = addCollider(world, body, {
      shape: { type: 'sphere', radius: 0.5 },
      offset: [0, -4, 0], // world offset (4, 0, 0) -> center (5, 2, 3)
      density: 1,
      contributesMass: false,
    });
    const cDisabled = addCollider(world, body, {
      shape: { type: 'sphere', radius: 10 },
      offset: [50, 0, 0],
      enabled: false,
      density: 1,
      contributesMass: false,
    });

    const a1 = colliderAabb(world, getCollider(world, c1)!);
    const a2 = colliderAabb(world, getCollider(world, c2)!);
    const union = getBodyAabb(world, body);
    expect(union).toBeDefined();
    expect(union!.min[0]).toBeCloseTo(Math.min(a1.min[0], a2.min[0]), 12);
    expect(union!.min[1]).toBeCloseTo(Math.min(a1.min[1], a2.min[1]), 12);
    expect(union!.min[2]).toBeCloseTo(Math.min(a1.min[2], a2.min[2]), 12);
    expect(union!.max[0]).toBeCloseTo(Math.max(a1.max[0], a2.max[0]), 12);
    expect(union!.max[1]).toBeCloseTo(Math.max(a1.max[1], a2.max[1]), 12);
    expect(union!.max[2]).toBeCloseTo(Math.max(a1.max[2], a2.max[2]), 12);

    const padded = getBodyAabb(world, body, 0.25);
    expect(padded).toBeDefined();
    for (let k = 0; k < 3; k++) {
      expect(padded!.min[k]).toBeCloseTo(union!.min[k]! - 0.25, 12);
      expect(padded!.max[k]).toBeCloseTo(union!.max[k]! + 0.25, 12);
    }

    // Disabled body still inspects its enabled colliders (matching Box2D/Box3D body queries).
    setBodyEnabled(world, body, false);
    const disabledBodyAabb = getBodyAabb(world, body);
    expect(disabledBodyAabb).toEqual(union);

    // Disabling all colliders yields undefined.
    setColliderEnabled(world, c1, false);
    setColliderEnabled(world, c2, false);
    expect(getBodyAabb(world, body)).toBeUndefined();

    // Enabling the large collider changes the body AABB.
    setColliderEnabled(world, cDisabled, true);
    const large = getBodyAabb(world, body);
    expect(large).toEqual(colliderAabb(world, getCollider(world, cDisabled)!));

    expect(() => getBodyAabb(world, body, -0.1)).toThrow();
    expect(() => getBodyAabb(world, body, Number.NaN)).toThrow();
    expect(() => getBodyAabb(world, body, Number.POSITIVE_INFINITY)).toThrow();

    removeBody(world, body);
    expect(() => getBodyAabb(world, body)).toThrow();
  });

  it('works in 2D and propagates half-space infinite bounds without mutating world state', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const ground = addBody(world, { type: 'static', position: [0, 2] });
    addCollider(world, ground, {
      shape: { type: 'halfSpace2d', normal: [0, 1] },
      density: 1,
    });
    const before = checksum(world);
    const bounds = getBodyAabb(world, ground);
    expect(bounds).toBeDefined();
    expect(bounds!.min[0]).toBe(-Infinity);
    expect(bounds!.max[0]).toBe(Infinity);
    expect(bounds!.min[1]).toBe(-Infinity);
    expect(bounds!.max[1]).toBeCloseTo(2, 12);
    expect(checksum(world)).toBe(before);
  });
});

describe('enriched worldCounters', () => {
  it('tracks body types, awake/sleeping/disabled states, and dynamic islands', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const floor = addBody(world, { type: 'static', position: [0, -1] });
    addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [20, 0.5] }, density: 1 });
    addBody(world, { type: 'kinematic-position', position: [10, 0] });
    addBody(world, { type: 'kinematic-velocity', position: [12, 0] });

    const d1 = addBody(world, { type: 'dynamic', position: [-4, 0] });
    const d2 = addBody(world, { type: 'dynamic', position: [0, 0] });
    const d3 = addBody(world, { type: 'dynamic', position: [4, 0] });
    const dDisabled = addBody(world, { type: 'dynamic', position: [8, 0] });
    for (const d of [d1, d2, d3, dDisabled])
      addCollider(world, d, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
    setBodyEnabled(world, dDisabled, false);
    sleepBody(world, d3);

    // Three active dynamic bodies, isolated -> 3 islands; d1 & d2 awake, d3 sleeping, dDisabled disabled.
    expect(worldCounters(world)).toMatchObject({
      bodies: 7,
      static: 1,
      kinematic: 2,
      dynamic: 4,
      awake: 2,
      sleeping: 1,
      disabled: 1,
      islands: 3,
    });

    // A filter joint does NOT couple islands.
    addJoint(world, { type: 'filter', bodyA: d1, bodyB: d2, anchorA: [0, 0] });
    expect(worldCounters(world).islands).toBe(3);

    // An enabled physical joint merges d1 and d2 into one island.
    const j = addJoint(world, {
      type: 'distance',
      bodyA: d1,
      bodyB: d2,
      anchorA: [0, 0],
      anchorB: [0, 0],
    });
    expect(worldCounters(world).islands).toBe(2);

    // Disabling that joint separates them again.
    setJointEnabled(world, j, false);
    expect(worldCounters(world).islands).toBe(3);
    setJointEnabled(world, j, true);

    // Touching contact between d3 and dTouching merges them into one island.
    const cSensor = addBody(world, { type: 'dynamic', position: [-10, 3] });
    addCollider(world, cSensor, {
      shape: { type: 'circle', radius: 0.5 },
      sensor: true,
      density: 1,
    });
    const dTouching = addBody(world, { type: 'dynamic', position: [4.8, 0] });
    addCollider(world, dTouching, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
    step(world, 1 / 60);
    // d1-d2 (joint), d3-dTouching (touching contact), cSensor (isolated) -> 3 islands total.
    expect(worldCounters(world).islands).toBe(3);

    // Sensor overlap does NOT merge islands.
    const dNearSensor = addBody(world, { type: 'dynamic', position: [-10.2, 3] });
    addCollider(world, dNearSensor, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
    step(world, 1 / 60);
    expect(worldCounters(world).sensorPairs).toBe(1);
    expect(worldCounters(world).islands).toBe(4);
  });

  it('tracks chains, heightfields, voxelGrids and read-only tree heights without mutating world', () => {
    const world2 = createWorld({ dims: 2, gravity: [0, 0], solver: { broadphase: 'tree' } });
    const host2 = addBody(world2, { type: 'static' });

    const chain = addChain(world2, host2, [
      [0, 0],
      [2, 0],
      [4, 1],
    ]);
    const hf = addHeightfield(world2, host2, [0, 1, 0], {
      spacing: 1,
      origin: [10, 0],
    });
    const vg = addVoxelGrid(
      world2,
      host2,
      [
        [0, 0],
        [1, 0],
      ],
      [1, 1],
      { density: 1 }
    );

    // Add enough bodies to trigger the live query BVH (>= 8 colliders) and tree height > 0.
    for (let i = 0; i < 6; i++) {
      const b = addBody(world2, { type: 'dynamic', position: [i * 3, 5] });
      addCollider(world2, b, { shape: { type: 'circle', radius: 0.4 }, density: 1 });
    }

    const before = checksum(world2);
    const initial = worldCounters(world2);
    expect(initial.chains).toBe(1);
    expect(initial.heightfields).toBe(1);
    expect(initial.voxelGrids).toBe(1);
    expect(initial.broadphaseTreeHeight).toBe(0);
    expect(initial.queryTreeHeight).toBe(0);
    // worldCounters must be pure and not allocate trees or mutate world state.
    expect(checksum(world2)).toBe(before);

    // Stepping with broadphase: 'tree' populates the broadphase tree.
    step(world2, 1 / 60);
    expect(worldCounters(world2).broadphaseTreeHeight).toBeGreaterThan(0);

    // A live scene query populates the query BVH.
    raycast(world2, [-1, 5], [1, 0], 30);
    expect(worldCounters(world2).queryTreeHeight).toBeGreaterThan(0);

    // Resetting the broadphase tree drops its reported height back to 0.
    resetBroadphaseTree(world2);
    expect(worldCounters(world2).broadphaseTreeHeight).toBe(0);

    // Removing compound structures decrements their counters.
    removeChain(world2, chain);
    removeHeightfield(world2, hf);
    removeVoxelGrid(world2, vg);
    expect(worldCounters(world2)).toMatchObject({
      chains: 0,
      heightfields: 0,
      voxelGrids: 0,
    });
  });
});
