import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addChain,
  addCollider,
  box2DContactHooks,
  checksum,
  createWasmStepper,
  createWorld,
  getChainMaterial,
  getChainSegments,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  materialMixHooks,
  restore,
  setChainMaterial,
  setChainVertices,
  snapshot,
  step,
  type ColliderHandle,
  withMaterialMix,
} from '../src/index';

describe('Live Box2D/3D materialMixHooks, 2D normal-following tangentSpeeds and chain userMaterialId', () => {
  it('applies frictionCallback and restitutionCallback keyed by userMaterialId in live 2D worlds and box2DContactHooks', () => {
    const run = (ballMaterialId: number, useBox2D: boolean) => {
      const world = createWorld({ dims: 2, gravity: [0, -10] });
      const ground = addBody(world, { type: 'static', position: [0, 0] });
      addCollider(world, ground, {
        shape: { type: 'rectangle', halfExtents: [10, 0.5] },
        density: 1,
        friction: 0.5,
        restitution: 0.2,
        userMaterialId: 10,
      });
      const slider = addBody(world, {
        type: 'dynamic',
        position: [0, 1.0],
        linearVelocity: [4, -3],
      });
      addCollider(world, slider, {
        shape: { type: 'circle', radius: 0.5 },
        density: 1,
        friction: 0.5,
        restitution: 0.2,
        userMaterialId: ballMaterialId,
      });

      const mix = {
        frictionCallback: (fa: number, ia: number, fb: number, ib: number) =>
          (ia === 10 && ib === 20) || (ia === 20 && ib === 10) ? 0.0 : Math.max(fa, fb),
        restitutionCallback: (_ra: number, ia: number, _rb: number, ib: number) =>
          (ia === 10 && ib === 20) || (ia === 20 && ib === 10) ? 0.9 : 0.0,
      };
      const hooks = useBox2D
        ? withMaterialMix(box2DContactHooks(world, { substeps: 4 }), mix)
        : materialMixHooks(mix);

      let maxVyAfterBounce = -Infinity;
      for (let i = 0; i < 20; i++) {
        step(world, 1 / 60, hooks);
        maxVyAfterBounce = Math.max(maxVyAfterBounce, getLinearVelocity(world, slider)[1]!);
      }
      return {
        vx: getLinearVelocity(world, slider)[0]!,
        maxVy: maxVyAfterBounce,
      };
    };

    for (const useBox2D of [false, true]) {
      const icyBouncy = run(20, useBox2D);
      const stickyDead = run(30, useBox2D);
      expect(icyBouncy.vx).toBeGreaterThan(stickyDead.vx + 0.5);
      expect(icyBouncy.maxVy).toBeGreaterThan(1.5);
      expect(stickyDead.maxVy).toBeLessThan(0.2);
    }
  });

  it('respects explicit preSolve overrides over materialMixHooks callbacks', () => {
    const world = createWorld({ dims: 2, gravity: [0, -10] });
    const floor = addBody(world, { type: 'static', position: [0, 0] });
    addCollider(world, floor, {
      shape: { type: 'rectangle', halfExtents: [5, 0.5] },
      density: 1,
      friction: 0.9,
      userMaterialId: 1,
    });
    const box = addBody(world, {
      type: 'dynamic',
      position: [0, 1.0],
      linearVelocity: [5, 0],
    });
    addCollider(world, box, {
      shape: { type: 'rectangle', halfExtents: [0.5, 0.5] },
      density: 1,
      friction: 0.9,
      userMaterialId: 2,
    });

    const hooks = withMaterialMix(
      {
        preSolve: () => ({ friction: 0 }),
      },
      {
        frictionCallback: () => 0.95,
      }
    );
    for (let i = 0; i < 15; i++) step(world, 1 / 60, hooks);
    // preSolve's friction: 0 must win over frictionCallback's 0.95.
    expect(getLinearVelocity(world, box)[0]).toBeCloseTo(5, 3);
  });

  it('drives bodies along curved 2D chain normals using normal-following tangentSpeeds', () => {
    const world = createWorld({ dims: 2, gravity: [0, -10] });
    const track = addBody(world, { type: 'static', position: [0, 0] });
    // Right-side solid open chain running right-to-left (top face is +Y normal) with an upward ramp.
    const chain = addChain(
      world,
      track,
      [
        [4, 1],
        [1, 0],
        [-2, 0],
      ],
      {
        friction: 0.9,
        materials: [
          { friction: 0.9, userMaterialId: 101 },
          { friction: 0.9, userMaterialId: 102 },
        ],
      }
    );
    const segments = getChainSegments(world, chain);
    expect(getChainMaterial(world, chain, 0).userMaterialId).toBe(101);
    expect(getChainMaterial(world, chain, 1).userMaterialId).toBe(102);

    const ball = addBody(world, { type: 'dynamic', position: [-0.5, 0.5] });
    // Ball setup from the Box2D v3 TangentSpeed sample (erincatto/box2d@3fb7f9d,
    // samples/sample_shapes.cpp, class TangentSpeed): a free circle with rollingResistance 0.3.
    // Without slip v.t + omega * r = tangentSpeed. A free disc settles at v = tangentSpeed / 3
    // (x about 0.44 here). Rolling resistance (torque up to 0.3 * r * N) removes the spin, so
    // the belt carries the ball toward the full tangentSpeed and up the ramp.
    addCollider(world, ball, {
      shape: { type: 'circle', radius: 0.5 },
      density: 1,
      friction: 0.9,
      rollingResistance: 0.3,
    });

    const tangentSpeeds = new Map<ColliderHandle, number>(segments.map((h) => [h, 3.0]));
    const hooks = withMaterialMix(box2DContactHooks(world, { substeps: 4 }), { tangentSpeeds });
    for (let i = 0; i < 60; i++) step(world, 1 / 60, hooks);
    // Positive tangentSpeed drives the ball right (+X) and up onto the sloped segment (+Y).
    const pos = getPosition(world, ball);
    expect(pos[0]).toBeGreaterThan(1.0);
    expect(pos[1]).toBeGreaterThan(0.55);
    // The ball rolls on the ramp without sliding: the contact point moves with the belt.
    const length = Math.hypot(3, 1);
    const velocity = getLinearVelocity(world, ball);
    const along = (velocity[0]! * 3 + velocity[1]!) / length;
    expect(along + getAngularVelocity(world, ball)[0]! * 0.5).toBeCloseTo(3, 1);
  });

  it('persists chain userMaterialId across setChainMaterial, vertex edits, snapshot/restore and TS/WASM', () => {
    const setup = () => {
      const world = createWorld({ dims: 2, gravity: [0, -10] });
      const ground = addBody(world, { type: 'static', position: [0, 0] });
      const chain = addChain(
        world,
        ground,
        [
          [3, 0],
          [0, 0],
          [-3, 0],
        ],
        { userMaterialId: 7, friction: 0.4 }
      );
      expect(getChainMaterial(world, chain, 0).userMaterialId).toBe(7);
      expect(getChainMaterial(world, chain, 1).userMaterialId).toBe(7);

      setChainMaterial(world, chain, { userMaterialId: 42 }, 0);
      setChainMaterial(world, chain, { userMaterialId: 0 }, 1);
      expect(getChainMaterial(world, chain, 0).userMaterialId).toBe(42);
      expect(getChainMaterial(world, chain, 1).userMaterialId).toBeUndefined();

      // Vertex edits retain per-segment userMaterialId.
      setChainVertices(world, chain, [
        [4, 0],
        [0, 0],
        [-4, 0],
      ]);
      expect(getChainMaterial(world, chain, 0).userMaterialId).toBe(42);
      expect(getChainMaterial(world, chain, 1).userMaterialId).toBeUndefined();

      const ball = addBody(world, {
        type: 'dynamic',
        position: [1, 0.5],
        linearVelocity: [2, 0],
      });
      addCollider(world, ball, {
        shape: { type: 'circle', radius: 0.5 },
        density: 1,
        friction: 0.5,
      });

      const hooks = materialMixHooks({
        frictionCallback: (_fa, ia, _fb, ib) => (ia === 42 || ib === 42 ? 0.85 : 0.05),
      });
      return { world, chain, hooks };
    };

    const ts = setup();
    const wasm = setup();
    const stepper = createWasmStepper();
    let snap: ArrayBuffer | undefined;
    for (let i = 0; i < 20; i++) {
      step(ts.world, 1 / 60, ts.hooks);
      stepper(wasm.world, 1 / 60, wasm.hooks);
      if (i === 10) snap = snapshot(wasm.world);
    }
    expect(checksum(wasm.world)).toBe(checksum(ts.world));

    restore(wasm.world, snap!);
    expect(getChainMaterial(wasm.world, wasm.chain, 0).userMaterialId).toBe(42);
    for (let i = 11; i < 20; i++) stepper(wasm.world, 1 / 60, wasm.hooks);
    expect(checksum(wasm.world)).toBe(checksum(ts.world));
  });

  it('rejects invalid callback, tangentSpeeds, and chain userMaterialId inputs', () => {
    const world = createWorld({ dims: 2 });
    const body = addBody(world, { type: 'static' });
    expect(() => materialMixHooks({ frictionCallback: 123 as unknown as () => number })).toThrow(
      TypeError
    );
    expect(() =>
      materialMixHooks({ tangentSpeeds: new Map([[1 as ColliderHandle, NaN]]) })
    ).toThrow(RangeError);
    expect(() =>
      addChain(
        world,
        body,
        [
          [1, 0],
          [0, 0],
        ],
        { userMaterialId: -1 }
      )
    ).toThrow(RangeError);
    const ch = addChain(world, body, [
      [1, 0],
      [0, 0],
    ]);
    expect(() => setChainMaterial(world, ch, { userMaterialId: 1.5 })).toThrow(RangeError);
  });
});
