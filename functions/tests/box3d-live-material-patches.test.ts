import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  box3DContactHooks,
  checksum,
  createWasmStepper,
  createWorld,
  getCollider,
  getLinearVelocity,
  getPosition,
  restore,
  setColliderMaterial,
  setContactRecycleDistance,
  snapshot,
  step,
  type ColliderHandle,
  type SolvedContact,
} from '../src/index';

describe('Live Box3D userMaterialId, custom mixing callbacks and rounded hull patches', () => {
  it('invokes frictionCallback and restitutionCallback with userMaterialId across mesh patches and solid pairs', () => {
    const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
    const ground = addBody(world, { type: 'static' });
    // Two coplanar floor triangles forming a quad with distinct userMaterialIds (10 = ice, 20 = rubber).
    const t1 = addCollider(world, ground, {
      shape: {
        type: 'triangle',
        vertices: [
          [-2, 0, -2],
          [2, 0, -2],
          [-2, 0, 2],
        ],
      },
      density: 1,
      friction: 0.5,
      restitution: 0.1,
      userMaterialId: 10,
    });
    const t2 = addCollider(world, ground, {
      shape: {
        type: 'triangle',
        vertices: [
          [2, 0, -2],
          [2, 0, 2],
          [-2, 0, 2],
        ],
      },
      density: 1,
      friction: 0.5,
      restitution: 0.1,
      userMaterialId: 20,
    });

    const box = addBody(world, {
      type: 'dynamic',
      position: [0, 0.5, 0],
      linearVelocity: [4, -2, 0],
    });
    const boxCol = addCollider(world, box, {
      shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
      density: 1,
      friction: 0.5,
      restitution: 0.1,
      userMaterialId: 99,
    });

    const seenFrictionIds: [number, number][] = [];
    const seenRestitutionIds: [number, number][] = [];
    const hooks = box3DContactHooks(world, {
      meshes: [[t1, t2]],
      frictionCallback: (_fa, idA, _fb, idB) => {
        seenFrictionIds.push([idA, idB]);
        // Zero friction whenever material 10 (ice) is involved, high friction for 20 (rubber).
        return idA === 10 || idB === 10 ? 0.0 : 1.0;
      },
      restitutionCallback: (_ra, idA, _rb, idB) => {
        seenRestitutionIds.push([idA, idB]);
        return idA === 20 || idB === 20 ? 0.8 : 0.2;
      },
    });

    // Composing user preSolve via object spread MUST NOT clobber frictionCallback / restitutionCallback.
    let preSolveCalls = 0;
    const composed = {
      ...hooks,
      preSolve: () => {
        preSolveCalls++;
      },
    };

    step(world, 1 / 60, composed);
    expect(preSolveCalls).toBeGreaterThan(0);
    expect(seenFrictionIds.some(([a, b]) => (a === 10 || a === 20) && b === 99)).toBe(true);
    expect(seenRestitutionIds.some(([a, b]) => (a === 10 || a === 20) && b === 99)).toBe(true);

    // Live setColliderMaterial updates userMaterialId without recreating the collider handle.
    setColliderMaterial(world, boxCol, { userMaterialId: 42 });
    seenFrictionIds.length = 0;
    step(world, 1 / 60, composed);
    expect(seenFrictionIds.some(([, b]) => b === 42)).toBe(true);

    // Solid-vs-solid bouncy pair using restitutionCallback.
    const w2 = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const wall = addBody(w2, { type: 'static', position: [0, 0, 0] });
    addCollider(w2, wall, {
      shape: { type: 'box', halfExtents: [2, 0.5, 2] },
      density: 1,
      restitution: 0,
      userMaterialId: 1,
    });
    const ball = addBody(w2, {
      type: 'dynamic',
      position: [0, 0.99, 0],
      linearVelocity: [0, -5, 0],
    });
    addCollider(w2, ball, {
      shape: { type: 'sphere', radius: 0.5 },
      density: 1,
      restitution: 0,
      userMaterialId: 2,
    });
    const solidHooks = box3DContactHooks(w2, {
      recycleSolids: true,
      restitutionCallback: (_ra, idA, _rb, idB) => (idA + idB === 3 ? 0.9 : 0),
    });
    for (let i = 0; i < 4; i++) step(w2, 1 / 60, solidHooks);
    expect(getLinearVelocity(w2, ball)[1]!).toBeGreaterThan(3.5);
  });

  it('produces multi-point face patches and recycles contacts for roundedBox and roundedConvexPolyhedron', () => {
    const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
    setContactRecycleDistance(world, 0.01);
    const floor = addBody(world, { type: 'static', position: [0, -0.5, 0] });
    addCollider(world, floor, {
      shape: { type: 'roundedBox', halfExtents: [4, 0.4, 4], borderRadius: 0.1 },
      density: 1,
    });
    // RoundedBox resting on roundedBox (outer top of floor is at y=0, outer bottom of box is at y=0 when center y=0.5).
    const rbox = addBody(world, { type: 'dynamic', position: [0, 0.5, 0] });
    const rboxCol = addCollider(world, rbox, {
      shape: { type: 'roundedBox', halfExtents: [0.4, 0.4, 0.4], borderRadius: 0.1 },
      density: 1,
    });

    // RoundedConvexPolyhedron resting on a 2-triangle mesh at y=0 (separate from floor).
    const meshBody = addBody(world, { type: 'static', position: [10, 0, 0] });
    const meshTris: ColliderHandle[] = [
      addCollider(world, meshBody, {
        shape: {
          type: 'triangle',
          vertices: [
            [-1.5, 0, -1.5],
            [1.5, 0, -1.5],
            [-1.5, 0, 1.5],
          ],
        },
        density: 1,
      }),
      addCollider(world, meshBody, {
        shape: {
          type: 'triangle',
          vertices: [
            [1.5, 0, -1.5],
            [1.5, 0, 1.5],
            [-1.5, 0, 1.5],
          ],
        },
        density: 1,
      }),
    ];
    const rpoly = addBody(world, { type: 'dynamic', position: [10, 0.5, 0] });
    const rpolyCol = addCollider(world, rpoly, {
      shape: {
        type: 'roundedConvexPolyhedron',
        vertices: [
          [-0.4, -0.4, -0.4],
          [0.4, -0.4, -0.4],
          [0.4, -0.4, 0.4],
          [-0.4, -0.4, 0.4],
          [-0.4, 0.4, -0.4],
          [0.4, 0.4, -0.4],
          [0.4, 0.4, 0.4],
          [-0.4, 0.4, 0.4],
        ],
        borderRadius: 0.1,
      },
      density: 1,
    });

    const hooks = box3DContactHooks(world, {
      meshes: [meshTris],
      recycleSolids: true,
    });

    const solved: SolvedContact[] = [];
    for (let i = 0; i < 30; i++) {
      solved.length = 0;
      step(world, 1 / 60, { ...hooks, postSolve: (c) => solved.push(c) });
    }

    const rboxPoints = solved.filter(
      (c) => c.contact.colliderA === rboxCol || c.contact.colliderB === rboxCol
    );
    const rpolyPoints = solved.filter(
      (c) => c.contact.colliderA === rpolyCol || c.contact.colliderB === rpolyCol
    );
    // Both rounded hulls maintain stable 4-point resting patches at y ~ 0.5 with contact recycling.
    expect(rboxPoints.length).toBe(4);
    expect(rboxPoints.some((c) => c.recycled)).toBe(true);
    expect(getPosition(world, rbox)[1]!).toBeGreaterThan(0.47);
    expect(getPosition(world, rbox)[1]!).toBeLessThan(0.52);

    expect(rpolyPoints.length).toBe(4);
    expect(rpolyPoints.some((c) => c.recycled)).toBe(true);
    expect(getPosition(world, rpoly)[1]!).toBeGreaterThan(0.47);
    expect(getPosition(world, rpoly)[1]!).toBeLessThan(0.52);
  });

  it('preserves userMaterialId across snapshot/restore, WASM parity and validates invalid inputs', () => {
    const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
    const floor = addBody(world, { type: 'static', position: [0, -0.5, 0] });
    const c = addCollider(world, floor, {
      shape: { type: 'box', halfExtents: [5, 0.5, 5] },
      density: 1,
      userMaterialId: 77,
    });
    const saved = snapshot(world);
    const clone = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
    restore(clone, saved);
    expect(checksum(clone)).toBe(checksum(world));

    // Resetting userMaterialId to 0 clears and omits the property cleanly.
    expect(getCollider(world, c)?.userMaterialId).toBe(77);
    setColliderMaterial(world, c, { userMaterialId: 0 });
    expect(getCollider(world, c)?.userMaterialId).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(getCollider(world, c), 'userMaterialId')).toBe(
      false
    );
    const baseline = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
    const baseFloor = addBody(baseline, { type: 'static', position: [0, -0.5, 0] });
    addCollider(baseline, baseFloor, {
      shape: { type: 'box', halfExtents: [5, 0.5, 5] },
      density: 1,
    });
    expect(checksum(world)).toBe(checksum(baseline));
    const wasm = createWasmStepper();
    const saved2 = snapshot(world);
    restore(clone, saved2);
    expect(getCollider(clone, c)?.userMaterialId).toBeUndefined();
    step(world, 1 / 60);
    wasm(clone, 1 / 60);
    expect(checksum(clone)).toBe(checksum(world));

    // Validation.
    expect(() =>
      addCollider(world, floor, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        userMaterialId: -1,
      })
    ).toThrow(RangeError);
    expect(() =>
      addCollider(world, floor, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        userMaterialId: 1.5,
      })
    ).toThrow(RangeError);
    expect(() => box3DContactHooks(world, { frictionCallback: 'not-a-fn' as never })).toThrow(
      TypeError
    );
  });
});
