import { describe, expect, it } from 'bun:test';
import {
  addBody,
  boxQueryFilter,
  addCollider,
  checksum,
  createWasmStepper,
  createWorld,
  drainEvents,
  getLinearVelocity,
  getPosition,
  isSleeping,
  overlap,
  pointQuery,
  queryAabb,
  raycast,
  restore,
  setCollisionGroups,
  setSolverGroups,
  shapeCast,
  snapshot,
  step,
  stepContinuous,
} from '../src/index';

describe('InteractionGroups 64-bit bigint masks and signed groupIndex', () => {
  for (const broadphase of ['sweep', 'tree'] as const) {
    it(`filters high 64-bit masks accurately without 32-bit fold collisions (${broadphase})`, () => {
      const world = createWorld({
        dims: 3,
        gravity: [0, 0, 0],
        solver: { broadphase },
      });
      // Bit 0 (1n) and bit 32 (1n << 32n) fold to the same uint32 bit (bit 0) in DynamicTree,
      // yet must NOT collide in exact 64-bit filtering.
      const a = addBody(world, { type: 'dynamic', position: [0, 0, 0], linearVelocity: [5, 0, 0] });
      addCollider(world, a, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        collisionGroups: { membership: 1n << 32n, filter: 1n << 32n },
      });
      const b = addBody(world, { type: 'static', position: [1.2, 0, 0] });
      addCollider(world, b, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        collisionGroups: { membership: 1n, filter: 1n },
      });
      // Matching bit 32 wall farther along +X MUST stop body a.
      const c = addBody(world, { type: 'static', position: [2.5, 0, 0] });
      addCollider(world, c, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        collisionGroups: { membership: 1n << 32n, filter: 1n << 32n },
      });

      for (let i = 0; i < 35; i++) step(world, 1 / 60);
      // Passed right through b (x=1.2) and stopped before c (x=2.5 - 1.0 = 1.5).
      expect(getPosition(world, a)[0]!).toBeGreaterThan(1.3);
      expect(getPosition(world, a)[0]!).toBeLessThan(1.65);
    });

    it(`treats omitted groups as all 64 bits and explicit 0xffffffff as low 32 bits (${broadphase})`, () => {
      const world = createWorld({ dims: 2, gravity: [0, 0], solver: { broadphase } });
      const high = addBody(world, { type: 'dynamic', position: [0, 0] });
      addCollider(world, high, {
        shape: { type: 'circle', radius: 0.5 },
        density: 1,
        collisionGroups: { membership: 1n << 50n, filter: 1n << 50n },
      });
      const lowOnly = addBody(world, { type: 'static', position: [0.4, 0] });
      addCollider(world, lowOnly, {
        shape: { type: 'circle', radius: 0.5 },
        density: 1,
        collisionGroups: { membership: 0xffffffff, filter: 0xffffffff },
      });
      step(world, 1 / 60);
      expect(drainEvents(world).filter((e) => e.type === 'contactBegin')).toHaveLength(0);

      // Omitted collisionGroups defaults to all 64 bits -> collides with bit 50.
      const allBits = addBody(world, { type: 'static', position: [-0.4, 0] });
      addCollider(world, allBits, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
      step(world, 1 / 60);
      expect(drainEvents(world).filter((e) => e.type === 'contactBegin')).toHaveLength(1);
    });

    it(`enforces positive and negative signed groupIndex overrides (${broadphase})`, () => {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase } });
      // Positive groupIndex (+7) forces collision even with zero masks.
      const p1 = addBody(world, {
        type: 'dynamic',
        position: [0, 0, 0],
        linearVelocity: [6, 0, 0],
      });
      addCollider(world, p1, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        collisionGroups: { membership: 0n, filter: 0n, groupIndex: 7 },
      });
      const p2 = addBody(world, { type: 'static', position: [1.3, 0, 0] });
      addCollider(world, p2, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        collisionGroups: { membership: 0n, filter: 0n, groupIndex: 7 },
      });

      // Negative groupIndex (-4) suppresses collision even with full 64-bit masks.
      const n1 = addBody(world, {
        type: 'dynamic',
        position: [0, 5, 0],
        linearVelocity: [6, 0, 0],
      });
      addCollider(world, n1, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        collisionGroups: {
          membership: 0xffffffffffffffffn,
          filter: 0xffffffffffffffffn,
          groupIndex: -4,
        },
      });
      const n2 = addBody(world, { type: 'static', position: [1.3, 5, 0] });
      addCollider(world, n2, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        collisionGroups: {
          membership: 0xffffffffffffffffn,
          filter: 0xffffffffffffffffn,
          groupIndex: -4,
        },
      });

      // Distinct non-zero group indices (+7 vs +8) fall back to bitmasks (0n -> no collision).
      const d1 = addBody(world, {
        type: 'dynamic',
        position: [0, 10, 0],
        linearVelocity: [6, 0, 0],
      });
      addCollider(world, d1, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        collisionGroups: { membership: 0n, filter: 0n, groupIndex: 7 },
      });
      const d2 = addBody(world, { type: 'static', position: [1.3, 10, 0] });
      addCollider(world, d2, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        collisionGroups: { membership: 0n, filter: 0n, groupIndex: 8 },
      });

      for (let i = 0; i < 20; i++) step(world, 1 / 60);
      expect(getPosition(world, p1)[0]!).toBeLessThan(0.5);
      expect(getPosition(world, n1)[0]!).toBeGreaterThan(1.8);
      expect(getPosition(world, d1)[0]!).toBeGreaterThan(1.8);
    });

    it(`applies 64-bit masks and signed groupIndex in stepContinuous (${broadphase})`, () => {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase } });
      // Fast bullet with positive groupIndex (+3) and zero masks MUST stop at thin wall.
      const bullet = addBody(world, {
        type: 'dynamic',
        position: [0, 0, 0],
        linearVelocity: [120, 0, 0],
      });
      addCollider(world, bullet, {
        shape: { type: 'sphere', radius: 0.1 },
        density: 1,
        collisionGroups: { membership: 0n, filter: 0n, groupIndex: 3 },
      });
      const wall = addBody(world, { type: 'static', position: [1, 0, 0] });
      addCollider(world, wall, {
        shape: { type: 'box', halfExtents: [0.05, 2, 2] },
        density: 1,
        collisionGroups: { membership: 0n, filter: 0n, groupIndex: 3 },
      });

      // Fast bullet with negative groupIndex (-3) and full masks MUST pass through thin wall.
      const ghost = addBody(world, {
        type: 'dynamic',
        position: [0, 5, 0],
        linearVelocity: [120, 0, 0],
      });
      addCollider(world, ghost, {
        shape: { type: 'sphere', radius: 0.1 },
        density: 1,
        collisionGroups: {
          membership: 0xffffffffffffffffn,
          filter: 0xffffffffffffffffn,
          groupIndex: -3,
        },
      });
      const ghostWall = addBody(world, { type: 'static', position: [1, 5, 0] });
      addCollider(world, ghostWall, {
        shape: { type: 'box', halfExtents: [0.05, 2, 2] },
        density: 1,
        collisionGroups: {
          membership: 0xffffffffffffffffn,
          filter: 0xffffffffffffffffn,
          groupIndex: -3,
        },
      });

      stepContinuous(world, 1 / 60);
      expect(getPosition(world, bullet)[0]!).toBeLessThan(1.0);
      expect(getPosition(world, ghost)[0]!).toBeGreaterThan(1.8);
    });
  }

  it('applies 64-bit masks and groupIndex to solverGroups, scene queries and sleeper wakes', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree' } });
    const a = addBody(world, { type: 'dynamic', position: [0, 0, 0], linearVelocity: [4, 0, 0] });
    const ca = addCollider(world, a, {
      shape: { type: 'sphere', radius: 0.5 },
      density: 1,
      collisionGroups: { membership: 1n << 60n, filter: 1n << 60n },
      solverGroups: {
        membership: 0xffffffffffffffffn,
        filter: 0xffffffffffffffffn,
        groupIndex: -9,
      },
    });
    const b = addBody(world, { type: 'static', position: [0.8, 0, 0] });
    const cb = addCollider(world, b, {
      shape: { type: 'sphere', radius: 0.5 },
      density: 1,
      collisionGroups: { membership: 1n << 60n, filter: 1n << 60n },
      solverGroups: {
        membership: 0xffffffffffffffffn,
        filter: 0xffffffffffffffffn,
        groupIndex: -9,
      },
    });

    // Collision event fires (bit 60 matches), but solver impulse is suppressed by groupIndex -9.
    step(world, 1 / 60);
    expect(drainEvents(world).filter((e) => e.type === 'contactBegin')).toHaveLength(1);
    expect(getLinearVelocity(world, a)[0]!).toBeCloseTo(4, 6);

    // Scene queries honor 64-bit masks and groupIndex.
    const highMask = { membership: 1n << 60n, filter: 1n << 60n };
    const wrongHigh = { membership: 1n << 61n, filter: 1n << 61n };
    expect(raycast(world, [-2, 0, 0], [1, 0, 0], 10, { groups: highMask })?.collider).toBe(ca);
    expect(raycast(world, [-2, 0, 0], [1, 0, 0], 10, { groups: wrongHigh })).toBeUndefined();
    expect(
      shapeCast(world, { type: 'sphere', radius: 0.1 }, [-2, 0, 0], [10, 0, 0], {
        groups: highMask,
      })?.collider
    ).toBe(ca);
    expect(
      overlap(world, { type: 'sphere', radius: 0.2 }, [0.8, 0, 0], undefined, { groups: highMask })
    ).toContain(cb);
    expect(pointQuery(world, [0.8, 0, 0], { groups: highMask })).toContain(cb);
    expect(queryAabb(world, [0.5, -1, -1], [1.5, 1, 1], { groups: wrongHigh })).toEqual([]);

    // Activating a collider with matching positive groupIndex wakes sleeping neighbors via sleepers DynamicTree.
    const w2 = createWorld({
      dims: 3,
      gravity: [0, 0, 0],
      solver: { broadphase: 'tree', sleeping: true },
    });
    const sleeper = addBody(w2, { type: 'dynamic', position: [0, 0, 0] });
    const cs = addCollider(w2, sleeper, {
      shape: { type: 'sphere', radius: 0.5 },
      density: 1,
      contactSkin: 0.01,
      collisionGroups: { membership: 0n, filter: 0n, groupIndex: 11 },
    });
    for (let i = 0; i < 60; i++) step(w2, 1 / 60);
    expect(isSleeping(w2, sleeper)).toBe(true);
    const probe = addBody(w2, { type: 'static', position: [0.5, 0, 0] });
    addCollider(w2, probe, {
      shape: { type: 'sphere', radius: 0.5 },
      density: 1,
      contactSkin: 0.01,
      collisionGroups: { membership: 0n, filter: 0n, groupIndex: 12 },
    });
    expect(isSleeping(w2, sleeper)).toBe(true);
    const cp = addCollider(w2, probe, {
      shape: { type: 'sphere', radius: 0.5 },
      density: 1,
      contactSkin: 0.01,
      collisionGroups: { membership: 0n, filter: 0n, groupIndex: 11 },
    });
    expect(isSleeping(w2, sleeper)).toBe(false);
    setCollisionGroups(w2, cp, { membership: 1n << 45n, filter: 1n << 45n });
    setSolverGroups(w2, cs, { membership: 1n << 45n, filter: 1n << 45n });
  });

  it('round-trips 64-bit masks and groupIndex through snapshot/restore, WASM parity and rejects invalid inputs', () => {
    const world = createWorld({ dims: 3, gravity: [0, -9.81, 0], solver: { broadphase: 'tree' } });
    const floor = addBody(world, { type: 'static', position: [0, -0.5, 0] });
    addCollider(world, floor, {
      shape: { type: 'box', halfExtents: [5, 0.5, 5] },
      density: 1,
      collisionGroups: { membership: 1n << 63n, filter: 1n << 63n, groupIndex: 4 },
    });
    const ball = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
    addCollider(world, ball, {
      shape: { type: 'sphere', radius: 0.3 },
      density: 1,
      collisionGroups: { membership: 0n, filter: 0n, groupIndex: 4 },
      solverGroups: { membership: 1n << 48n, filter: 1n << 48n },
    });
    const saved = snapshot(world);
    const clone = createWorld({ dims: 3, gravity: [0, -9.81, 0], solver: { broadphase: 'tree' } });
    restore(clone, saved);
    const wasm = createWasmStepper();
    for (let i = 0; i < 30; i++) {
      step(world, 1 / 60);
      wasm(clone, 1 / 60);
    }
    expect(checksum(clone)).toBe(checksum(world));
    expect(getPosition(world, ball)[1]!).toBeGreaterThan(0.2);

    // Invalid masks and groupIndex values rejected.
    const bad = addBody(world, { type: 'static', position: [10, 0, 0] });
    for (const badGroups of [
      { membership: 2 ** 32, filter: 1 },
      { membership: -1, filter: 1 },
      { membership: 1.5, filter: 1 },
      { membership: -1n, filter: 1n },
      { membership: 1n << 64n, filter: 1n },
      { membership: 1, filter: 1, groupIndex: 0x80000000 },
      { membership: 1, filter: 1, groupIndex: -0x80000001 },
      { membership: 1, filter: 1, groupIndex: 1.5 },
    ]) {
      expect(() =>
        addCollider(world, bad, {
          shape: { type: 'sphere', radius: 0.5 },
          density: 1,
          collisionGroups: badGroups,
        })
      ).toThrow(RangeError);
    }
  });

  it('keeps an unbound collider on bit 40 in a Box query for that bit', () => {
    const bit40 = 1n << 40n;
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'static', position: [0, 0, 0] });
    const high = addCollider(world, body, {
      shape: { type: 'sphere', radius: 0.4 },
      density: 1,
      collisionGroups: { membership: bit40, filter: bit40 },
    });
    const plainBody = addBody(world, { type: 'static', position: [3, 0, 0] });
    addCollider(world, plainBody, {
      shape: { type: 'sphere', radius: 0.4 },
      density: 1,
    });
    const filter = boxQueryFilter(new Map(), { categoryBits: bit40, maskBits: bit40 });
    const hits = queryAabb(world, [-2, -2, -2], [5, 2, 2], filter);
    expect(hits).toContain(high);
  });

  it('does not treat omitted groups as equal to numeric 0xffffffff', async () => {
    const { groupsEqual } = await import('../src/collision/broadphase');
    expect(groupsEqual(undefined, { membership: 0xffffffff, filter: 0xffffffff })).toBe(false);
    expect(groupsEqual({ membership: 0xffffffff, filter: 0xffffffff }, undefined)).toBe(false);
    expect(
      groupsEqual(undefined, { membership: 0xffffffffffffffffn, filter: 0xffffffffffffffffn })
    ).toBe(true);
  });
});
