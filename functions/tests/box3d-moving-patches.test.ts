import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addTriangleMesh,
  box3DContactHooks,
  checksum,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  restore,
  setBodyContactRecycling,
  setContactRecycleDistance,
  setKinematicTarget,
  setLinearVelocity,
  snapshot,
  step,
  type BodyHandle,
} from '../src/index';

function addFlatQuadMesh(world: ReturnType<typeof createWorld>, body: BodyHandle, half = 2) {
  return addTriangleMesh(
    world,
    body,
    [
      [-half, 0, -half],
      [-half, 0, half],
      [half, 0, half],
      [half, 0, -half],
    ],
    [0, 1, 2, 0, 2, 3]
  );
}

describe('Box3D moving-mesh patch persistence and split contact response', () => {
  it('persists co-rotated mesh patches beyond 10 degrees of turntable rotation when persistMovingPatches is true', () => {
    const run = (persistMovingPatches: boolean) => {
      const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
      setContactRecycleDistance(world, 0.05);
      const deck = addBody(world, { type: 'kinematic-position', position: [0, 0, 0] });
      const mesh = addFlatQuadMesh(world, deck, 3);
      const omega = 1.2; // 1.2 rad/s -> crosses 10 deg at step 15 and 20 deg at step 30.
      const box = addBody(world, {
        type: 'dynamic',
        position: [0, 0.5, 0],
        angularVelocity: [0, omega, 0],
      });
      addCollider(world, box, {
        shape: { type: 'box', halfExtents: [0.4, 0.5, 0.4] },
        density: 1,
        friction: 0.9,
      });

      let recycledFrames = 0;
      const baseHooks = box3DContactHooks(world, {
        meshes: [mesh.handles],
        movingSupports: true,
        persistMovingPatches,
        oneSided: true,
        substeps: 2,
      });

      const dt = 0.01;
      for (let i = 1; i <= 35; i++) {
        const theta = omega * i * dt;
        setKinematicTarget(
          world,
          deck,
          [0, 0, 0],
          [Math.cos(theta / 2), 0, Math.sin(theta / 2), 0]
        );
        let stepRecycled = false;
        step(world, dt, {
          ...baseHooks,
          postSolve(point) {
            if (point.recycled) stepRecycled = true;
          },
        });
        if (stepRecycled) recycledFrames++;
      }
      return {
        recycledFrames,
        finalPos: getPosition(world, box),
        worldChecksum: checksum(world),
      };
    };

    const legacy = run(false);
    const coRotated = run(true);
    // Co-rotating moving patches keep patch recycling well past the 10-degree world rotation cap.
    expect(coRotated.recycledFrames).toBeGreaterThanOrEqual(32);
    expect(coRotated.recycledFrames).toBeGreaterThan(legacy.recycledFrames);
    expect(coRotated.finalPos[1]).toBeGreaterThan(0.45);
    expect(coRotated.finalPos[1]).toBeLessThan(0.55);

    // Turning per-body recycling off disables patch reuse cleanly.
    const worldNoRecycle = createWorld({ dims: 3, gravity: [0, -10, 0] });
    setContactRecycleDistance(worldNoRecycle, 0.05);
    const deck = addBody(worldNoRecycle, { type: 'kinematic-position', position: [0, 0, 0] });
    const mesh = addFlatQuadMesh(worldNoRecycle, deck, 3);
    const box = addBody(worldNoRecycle, { type: 'dynamic', position: [0, 0.5, 0] });
    addCollider(worldNoRecycle, box, {
      shape: { type: 'box', halfExtents: [0.4, 0.5, 0.4] },
      density: 1,
      friction: 0.9,
    });
    setBodyContactRecycling(worldNoRecycle, box, false);
    const hooks = box3DContactHooks(worldNoRecycle, {
      meshes: [mesh.handles],
      movingSupports: true,
      persistMovingPatches: true,
      oneSided: true,
    });
    let recycledCount = 0;
    for (let i = 1; i <= 5; i++) {
      step(worldNoRecycle, 0.01, {
        ...hooks,
        postSolve(p) {
          if (p.recycled) recycledCount++;
        },
      });
    }
    expect(recycledCount).toBe(0);
  });

  it('keeps distinct friction per slope with splitResponse: cluster in a V-trough', () => {
    const runTrough = (
      splitResponse: 'merged' | 'cluster',
      leftFriction: number,
      rightFriction: number
    ) => {
      const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
      const trough = addBody(world, { type: 'static', position: [0, 0, 0] });
      // Two slopes meeting along Z at x = 0: left slope (-X, upward+right normal) and right slope (+X).
      const hLeft = addCollider(world, trough, {
        shape: {
          type: 'triangle',
          vertices: [
            [-2, 1, -4],
            [-2, 1, 4],
            [0, 0, 4],
          ],
        },
        density: 1,
        friction: leftFriction,
        restitution: 0,
      });
      const hLeft2 = addCollider(world, trough, {
        shape: {
          type: 'triangle',
          vertices: [
            [-2, 1, -4],
            [0, 0, 4],
            [0, 0, -4],
          ],
        },
        density: 1,
        friction: leftFriction,
        restitution: 0,
      });
      const hRight = addCollider(world, trough, {
        shape: {
          type: 'triangle',
          vertices: [
            [0, 0, -4],
            [0, 0, 4],
            [2, 1, 4],
          ],
        },
        density: 1,
        friction: rightFriction,
        restitution: 0,
      });
      const hRight2 = addCollider(world, trough, {
        shape: {
          type: 'triangle',
          vertices: [
            [0, 0, -4],
            [2, 1, 4],
            [2, 1, -4],
          ],
        },
        density: 1,
        friction: rightFriction,
        restitution: 0,
      });

      const ball = addBody(world, {
        type: 'dynamic',
        position: [0, 0.56, 0],
        linearVelocity: [0, 0, 2],
      });
      addCollider(world, ball, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        friction: 1.0,
        restitution: 0,
      });

      const hooks = box3DContactHooks(world, {
        meshes: [[hLeft, hLeft2, hRight, hRight2]],
        splitResponse,
        oneSided: true,
      });
      // The reported impulses must account for the whole change in momentum:
      // m dv = sum J + m g dt and I dw = sum (r x J + angular impulse).
      const mass = (4 / 3) * Math.PI * 0.5 ** 3;
      const inertia = 0.4 * mass * 0.5 ** 2;
      const momentum = [0, 0, 2 * mass];
      const spin = [0, 0, 0];
      for (let i = 0; i < 30; i++) {
        const c = getPosition(world, ball);
        step(world, 1 / 60, {
          ...hooks,
          postSolve({ contact, position, impulse, angularImpulse }) {
            const sign = contact.bodyB === ball ? 1 : -1;
            const r = position.map((x, k) => x - c[k]!);
            for (let k = 0; k < 3; k++) {
              const p = (k + 1) % 3,
                q = (k + 2) % 3;
              momentum[k]! += sign * impulse[k]!;
              spin[k]! +=
                sign * (r[p]! * impulse[q]! - r[q]! * impulse[p]! + (angularImpulse?.[k] ?? 0));
            }
          },
        });
        momentum[1]! -= (mass * 10) / 60;
      }
      const velocity = getLinearVelocity(world, ball);
      const angular = getAngularVelocity(world, ball);
      for (let k = 0; k < 3; k++) {
        expect(Math.abs(velocity[k]! - momentum[k]! / mass)).toBeLessThan(1e-9);
        expect(Math.abs(angular[k]! - spin[k]! / inertia)).toBeLessThan(1e-9);
      }
      return { vz: velocity[2]!, pos: getPosition(world, ball) };
    };

    // With asymmetric friction (ice left = 0, sticky right = 0.9), splitResponse: 'cluster'
    // keeps the friction of each slope.
    const splitAsym = runTrough('cluster', 0, 0.9);
    const splitZero = runTrough('cluster', 0, 0);
    const splitHigh = runTrough('cluster', 0.9, 0.9);
    // Closed form. Slopes y = +-x/2, so cos^2(theta) = 0.8. A sphere (I = 0.4 m r^2) starts at
    // vz = 2 without spin, and friction impulses remove the slip at the contacts.
    // No friction: vz = 2.
    // Both slopes: the spin is about x only and the contact lever arm is r cos(theta), so
    //   vz = 2 / (1 + 0.4 / cos^2(theta)) = 4/3.
    // One slope: one impulse J at (r sin(theta), -r cos(theta)) drives the slip to zero, with
    //   slip change = J/m (1 + r^2 m / I) = 3.5 J/m, so vz = 2 - 2/3.5 = 10/7.
    expect(Math.abs(splitZero.vz - 2)).toBeLessThan(1e-9);
    // The solver puts a mesh contact up to half of its 5 mm rest offset outside the sphere, so the
    // lever arm is longer than r and the ball keeps slightly more speed than the ideal value. A
    // lever arm of r + 0.0025 gives +0.28 % for one slope and +0.33 % for two.
    const excess = (vz: number, ideal: number) => vz / ideal - 1;
    for (const e of [excess(splitAsym.vz, 10 / 7), excess(splitHigh.vz, 4 / 3)]) {
      expect(e).toBeGreaterThan(0);
      expect(e).toBeLessThan(0.0035);
    }
    expect(splitZero.vz).toBeGreaterThan(splitAsym.vz);
    expect(splitAsym.vz).toBeGreaterThan(splitHigh.vz);
  });

  it('splits heterogeneous flat seams with splitResponse: material for independent conveyor belts', () => {
    const runSeam = (splitResponse: 'merged' | 'material') => {
      const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
      const floor = addBody(world, { type: 'static', position: [0, 0, 0] });
      // Left triangle drives +Z conveyor, right triangle drives -Z conveyor, straddled by a box.
      const h1 = addCollider(world, floor, {
        shape: {
          type: 'triangle',
          vertices: [
            [-2, 0, -2],
            [-2, 0, 2],
            [0, 0, 2],
          ],
        },
        density: 1,
        friction: 0.8,
        surfaceVelocity: [0, 0, 4],
        userMaterialId: 1,
      });
      const h2 = addCollider(world, floor, {
        shape: {
          type: 'triangle',
          vertices: [
            [-2, 0, -2],
            [0, 0, 2],
            [0, 0, -2],
          ],
        },
        density: 1,
        friction: 0.8,
        surfaceVelocity: [0, 0, 4],
        userMaterialId: 1,
      });
      const h3 = addCollider(world, floor, {
        shape: {
          type: 'triangle',
          vertices: [
            [0, 0, -2],
            [0, 0, 2],
            [2, 0, 2],
          ],
        },
        density: 1,
        friction: 0.8,
        surfaceVelocity: [0, 0, -4],
        userMaterialId: 2,
      });
      const h4 = addCollider(world, floor, {
        shape: {
          type: 'triangle',
          vertices: [
            [0, 0, -2],
            [2, 0, 2],
            [2, 0, -2],
          ],
        },
        density: 1,
        friction: 0.8,
        surfaceVelocity: [0, 0, -4],
        userMaterialId: 2,
      });

      const box = addBody(world, { type: 'dynamic', position: [0, 0.5, 0] });
      addCollider(world, box, {
        shape: { type: 'box', halfExtents: [0.6, 0.5, 0.6] },
        density: 1,
        friction: 0.8,
      });

      const hooks = box3DContactHooks(world, {
        meshes: [[h1, h2, h3, h4]],
        splitResponse,
        oneSided: true,
      });
      for (let i = 0; i < 20; i++) step(world, 1 / 60, hooks);
      return getPosition(world, box);
    };

    // With splitResponse: 'material', opposing belts on left/right sides spin the box around Y
    // instead of averaging to 0 velocity at the patch centroid.
    const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
    const floor = addBody(world, { type: 'static', position: [0, 0, 0] });
    const h1 = addCollider(world, floor, {
      shape: {
        type: 'triangle',
        vertices: [
          [-2, 0, -2],
          [-2, 0, 2],
          [0, 0, 2],
        ],
      },
      density: 1,
      friction: 0.8,
      surfaceVelocity: [0, 0, 4],
      userMaterialId: 1,
    });
    const h2 = addCollider(world, floor, {
      shape: {
        type: 'triangle',
        vertices: [
          [-2, 0, -2],
          [0, 0, 2],
          [0, 0, -2],
        ],
      },
      density: 1,
      friction: 0.8,
      surfaceVelocity: [0, 0, 4],
      userMaterialId: 1,
    });
    const h3 = addCollider(world, floor, {
      shape: {
        type: 'triangle',
        vertices: [
          [0, 0, -2],
          [0, 0, 2],
          [2, 0, 2],
        ],
      },
      density: 1,
      friction: 0.8,
      surfaceVelocity: [0, 0, -4],
      userMaterialId: 2,
    });
    const h4 = addCollider(world, floor, {
      shape: {
        type: 'triangle',
        vertices: [
          [0, 0, -2],
          [2, 0, 2],
          [2, 0, -2],
        ],
      },
      density: 1,
      friction: 0.8,
      surfaceVelocity: [0, 0, -4],
      userMaterialId: 2,
    });
    const box = addBody(world, { type: 'dynamic', position: [0, 0.5, 0] });
    addCollider(world, box, {
      shape: { type: 'box', halfExtents: [0.6, 0.5, 0.6] },
      density: 1,
      friction: 0.8,
    });

    const mergedPos = runSeam('merged');
    expect(mergedPos[1]).toBeGreaterThan(0.45);

    const hooks = box3DContactHooks(world, {
      meshes: [[h1, h2, h3, h4]],
      splitResponse: 'material',
      oneSided: true,
    });
    for (let i = 0; i < 20; i++) step(world, 1 / 60, hooks);
    // Opposing belts on -X (+Z) and +X (-Z) produce a strong yaw spin (angular velocity Y).
    const spinY = Math.abs(getAngularVelocity(world, box)[1]!);
    expect(spinY).toBeGreaterThan(0.5);
  });

  for (const source of ['frictionCallback', 'preSolve'] as const)
    it('separates material zones that only differ through ' + source, () => {
      const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
      setContactRecycleDistance(world, 0.05);
      const floor = addBody(world, { type: 'static' });
      // Two strips that meet at x = 0, with the same user material.
      const strip = (x: number, friction: number) =>
        addTriangleMesh(
          world,
          floor,
          [
            [x, 0, -4],
            [x, 0, 4],
            [x + 4, 0, 4],
            [x + 4, 0, -4],
          ],
          [0, 1, 2, 0, 2, 3],
          { friction }
        ).handles;
      const callback = source === 'frictionCallback';
      const left = strip(-4, 0.8),
        right = strip(0, callback ? 0.1 : 0.8);
      const box = addBody(world, { type: 'dynamic', position: [0, 0.5, 0] });
      addCollider(world, box, {
        shape: { type: 'box', halfExtents: [0.6, 0.5, 0.6] },
        density: 1,
        // The default geometric mean of a frictionless box is 0 on both strips.
        friction: callback ? 0 : 0.8,
      });
      const hooks = box3DContactHooks(world, {
        meshes: [[...left, ...right]],
        splitResponse: 'material',
        oneSided: true,
        ...(callback && { frictionCallback: (mesh: number) => mesh }),
      });
      for (let i = 0; i < 10; i++) step(world, 1 / 60, hooks);
      // Unequal friction turns the box slightly while it settles (about 2e-4 rad/s).
      expect(Math.abs(getAngularVelocity(world, box)[1]!)).toBeLessThan(1e-3);

      setLinearVelocity(world, box, [0, 0, 3]);
      const slippery = new Set<number>(right);
      const sliding = callback
        ? hooks
        : {
            ...hooks,
            preSolve: (c: { colliderA: number; colliderB: number }) =>
              slippery.has(c.colliderA) || slippery.has(c.colliderB)
                ? { friction: 0.1 }
                : undefined,
          };
      for (let i = 0; i < 6; i++) step(world, 1 / 60, sliding);
      // The left strip brakes harder, so the box turns toward it.
      expect(Math.abs(getAngularVelocity(world, box)[1]!)).toBeGreaterThan(0.1);
    });

  it('matches TS and WASM checksums with splitResponse: material', () => {
    const setup = () => {
      const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
      const floor = addBody(world, { type: 'static', position: [0, 0, 0] });
      const belt = (
        vertices: [number[], number[], number[]],
        speed: number,
        userMaterialId: number
      ) =>
        addCollider(world, floor, {
          shape: { type: 'triangle', vertices },
          density: 1,
          friction: 0.8,
          surfaceVelocity: [0, 0, speed],
          userMaterialId,
        });
      const handles = [
        belt(
          [
            [-2, 0, -2],
            [-2, 0, 2],
            [0, 0, 2],
          ],
          4,
          1
        ),
        belt(
          [
            [-2, 0, -2],
            [0, 0, 2],
            [0, 0, -2],
          ],
          4,
          1
        ),
        belt(
          [
            [0, 0, -2],
            [0, 0, 2],
            [2, 0, 2],
          ],
          -4,
          2
        ),
        belt(
          [
            [0, 0, -2],
            [2, 0, 2],
            [2, 0, -2],
          ],
          -4,
          2
        ),
      ];
      const box = addBody(world, { type: 'dynamic', position: [0, 0.5, 0] });
      addCollider(world, box, {
        shape: { type: 'box', halfExtents: [0.6, 0.5, 0.6] },
        density: 1,
        friction: 0.8,
      });
      const hooks = box3DContactHooks(world, {
        meshes: [handles],
        splitResponse: 'material',
        oneSided: true,
      });
      return { world, box, hooks };
    };

    const ts = setup();
    const wasm = setup();
    const stepper = createWasmStepper();
    for (let i = 0; i < 20; i++) {
      step(ts.world, 1 / 60, ts.hooks);
      stepper(wasm.world, 1 / 60, wasm.hooks);
      expect(checksum(wasm.world)).toBe(checksum(ts.world));
    }
    expect(Math.abs(getAngularVelocity(wasm.world, wasm.box)[1]!)).toBeGreaterThan(0.5);
  });

  // Each outer step mixes the materials once and then solves the contacts `substeps` times.
  // The default is one solve.
  describe.each([2, 4, 8])('split response with %i substeps', (substeps) => {
    // An 8 m deep strip from (x0, y0) to (x1, y1), with its normal up.
    const strip = (
      world: ReturnType<typeof createWorld>,
      body: BodyHandle,
      [x0, y0, x1, y1]: [number, number, number, number],
      surface: { friction: number; surfaceVelocity?: number[]; userMaterialId?: number }
    ) =>
      addTriangleMesh(
        world,
        body,
        [
          [x0, y0, -4],
          [x0, y0, 4],
          [x1, y1, 4],
          [x1, y1, -4],
        ],
        [0, 1, 2, 0, 2, 3],
        surface
      ).handles;

    it('keeps the friction of each slope with splitResponse: cluster', () => {
      const speed = (splitResponse: 'merged' | 'cluster', left: number, right: number) => {
        const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
        const trough = addBody(world, { type: 'static' });
        const handles = [
          ...strip(world, trough, [-2, 1, 0, 0], { friction: left }),
          ...strip(world, trough, [0, 0, 2, 1], { friction: right }),
        ];
        const ball = addBody(world, {
          type: 'dynamic',
          position: [0, 0.56, 0],
          linearVelocity: [0, 0, 2],
        });
        addCollider(world, ball, {
          shape: { type: 'sphere', radius: 0.5 },
          density: 1,
          friction: 1,
        });
        const hooks = box3DContactHooks(world, {
          meshes: [handles],
          splitResponse,
          oneSided: true,
          substeps,
        });
        for (let i = 0; i < 30; i++) step(world, 1 / 60, hooks);
        return getLinearVelocity(world, ball)[2]!;
      };
      // The ideal speeds 2, 10/7 and 4/3 and the small excess from the contact offset are
      // derived in the V-trough test above. They do not depend on the number of substeps.
      const excess = (vz: number, ideal: number) => vz / ideal - 1;
      expect(Math.abs(speed('cluster', 0, 0) - 2)).toBeLessThan(1e-9);
      const oneSlope = speed('cluster', 0, 0.9);
      for (const e of [excess(oneSlope, 10 / 7), excess(speed('cluster', 0.9, 0.9), 4 / 3)]) {
        expect(e).toBeGreaterThan(0);
        expect(e).toBeLessThan(0.0035);
      }
      // The merged average gives both slopes friction, so the ball brakes as on two rough slopes.
      const merged = excess(speed('merged', 0, 0.9), 4 / 3);
      expect(merged).toBeGreaterThan(0);
      expect(merged).toBeLessThan(0.0035);
    });

    const belts = (
      splitResponse: 'merged' | 'cluster' | 'material',
      right: number,
      options: { substeps?: number; frictionCallback?: (a: number) => number } = {}
    ) => {
      const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
      const floor = addBody(world, { type: 'static' });
      const belt = (x: number, speed: number) =>
        strip(world, floor, [x, 0, x + 2, 0], {
          friction: 0.8,
          surfaceVelocity: [0, 0, speed],
          userMaterialId: speed > 0 ? 1 : 2,
        });
      const handles = [...belt(-2, 4), ...belt(0, right)];
      const box = addBody(world, { type: 'dynamic', position: [0, 0.5, 0] });
      addCollider(world, box, {
        shape: { type: 'box', halfExtents: [0.6, 0.5, 0.6] },
        density: 1,
        friction: 0.8,
      });
      const hooks = box3DContactHooks(world, {
        meshes: [handles],
        splitResponse,
        oneSided: true,
        substeps,
        ...options,
      });
      return { world, box, hooks };
    };

    it('mixes the materials once per outer step', () => {
      for (const splitResponse of ['cluster', 'material'] as const) {
        const run = (count: number) => {
          let calls = 0,
            points = 0;
          const { world, hooks } = belts(splitResponse, -4, {
            substeps: count,
            frictionCallback: (friction) => {
              calls++;
              return friction;
            },
          });
          step(world, 1 / 60, { ...hooks, postSolve: () => points++ });
          return { calls, points };
        };
        const one = run(1),
          many = run(substeps);
        expect(one.calls).toBeGreaterThan(0);
        expect(many.calls).toBe(one.calls);
        // The substeps did run: each of them reports every point.
        expect(many.points).toBe(substeps * one.points);
      }
    });

    it('drives each material zone with its own belt with splitResponse: material', () => {
      const spin = (splitResponse: 'merged' | 'material') => {
        const { world, box, hooks } = belts(splitResponse, -4);
        for (let i = 0; i < 20; i++) step(world, 1 / 60, hooks);
        return getAngularVelocity(world, box)[1]!;
      };
      // The belt at -X moves to +Z and the belt at +X to -Z: a positive couple about Y.
      expect(spin('material')).toBeGreaterThan(0.5);
      // Opposite belts average to zero.
      expect(Math.abs(spin('merged'))).toBeLessThan(1e-3);
    });

    it('matches the merged response when both material zones are equal', () => {
      const split = belts('material', 4),
        merged = belts('merged', 4);
      for (let i = 0; i < 20; i++) {
        step(split.world, 1 / 60, split.hooks);
        step(merged.world, 1 / 60, merged.hooks);
        expect(checksum(split.world)).toBe(checksum(merged.world));
      }
      // Friction 0.8 under 10 m/s^2 accelerates the slipping box by 8 m/s^2 for 1/3 s.
      expect(getLinearVelocity(split.world, split.box)[2]!).toBeCloseTo(8 / 3, 2);
    });

    it('matches TS and WASM, and a restored snapshot, with splitResponse: material', () => {
      const ts = belts('material', -4),
        wasm = belts('material', -4);
      const stepper = createWasmStepper();
      let saved: ArrayBuffer | undefined;
      for (let i = 0; i < 20; i++) {
        step(ts.world, 1 / 60, ts.hooks);
        stepper(wasm.world, 1 / 60, wasm.hooks);
        expect(checksum(wasm.world)).toBe(checksum(ts.world));
        if (i === 9) saved = snapshot(wasm.world);
      }
      restore(wasm.world, saved!);
      for (let i = 10; i < 20; i++) stepper(wasm.world, 1 / 60, wasm.hooks);
      expect(checksum(wasm.world)).toBe(checksum(ts.world));
    });
  });

  it('matches TS, WASM and snapshot/restore checksums with persistMovingPatches and validates options', () => {
    const setup = () => {
      const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
      setContactRecycleDistance(world, 0.05);
      const deck = addBody(world, { type: 'kinematic-position', position: [0, 0, 0] });
      const mesh = addFlatQuadMesh(world, deck, 3);
      const box = addBody(world, { type: 'dynamic', position: [0, 0.5, 0] });
      addCollider(world, box, {
        shape: { type: 'box', halfExtents: [0.4, 0.5, 0.4] },
        density: 1,
        friction: 0.7,
      });
      const hooks = box3DContactHooks(world, {
        meshes: [mesh.handles],
        movingSupports: true,
        persistMovingPatches: true,
        splitResponse: 'cluster',
        oneSided: true,
      });
      return { world, deck, hooks };
    };

    const ts = setup();
    const wasm = setup();
    const stepper = createWasmStepper();
    const dt = 0.01;
    let midSnap: ArrayBuffer | undefined;

    for (let i = 1; i <= 25; i++) {
      const theta = 1.0 * i * dt;
      const q = [Math.cos(theta / 2), 0, Math.sin(theta / 2), 0];
      setKinematicTarget(ts.world, ts.deck, [0, 0, 0], q);
      setKinematicTarget(wasm.world, wasm.deck, [0, 0, 0], q);
      step(ts.world, dt, ts.hooks);
      stepper(wasm.world, dt, wasm.hooks);
      if (i === 12) midSnap = snapshot(wasm.world);
    }
    expect(checksum(wasm.world)).toBe(checksum(ts.world));

    // Replay second half from snapshot matches TS bit-for-bit.
    restore(wasm.world, midSnap!);
    for (let i = 13; i <= 25; i++) {
      const theta = 1.0 * i * dt;
      const q = [Math.cos(theta / 2), 0, Math.sin(theta / 2), 0];
      setKinematicTarget(wasm.world, wasm.deck, [0, 0, 0], q);
      stepper(wasm.world, dt, wasm.hooks);
    }
    expect(checksum(wasm.world)).toBe(checksum(ts.world));

    // Option validation.
    const w = createWorld({ dims: 3 });
    expect(() => box3DContactHooks(w, { persistMovingPatches: true })).toThrow(RangeError);
    expect(() => box3DContactHooks(w, { splitResponse: 'unknown' as unknown as 'merged' })).toThrow(
      RangeError
    );
  });

  it('does not revive a triangle that a filter or preSolve rejects while its patch is cached', () => {
    for (const reject of ['filter', 'preSolve'] as const) {
      const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
      setContactRecycleDistance(world, 0.05);
      const deck = addBody(world, { type: 'kinematic-position', position: [0, 0, 0] });
      const mesh = addFlatQuadMesh(world, deck, 3);
      const box = addBody(world, { type: 'dynamic', position: [0, 0.5, 0] });
      addCollider(world, box, {
        shape: { type: 'box', halfExtents: [0.4, 0.5, 0.4] },
        density: 1,
        friction: 0.7,
      });
      const hooks = box3DContactHooks(world, {
        meshes: [mesh.handles],
        movingSupports: true,
        persistMovingPatches: true,
        oneSided: true,
      });
      const banned = mesh.handles[1]!;
      const touched = (active: boolean) => {
        const seen = new Set<number>();
        step(world, 0.01, {
          ...hooks,
          ...(active && {
            [reject]: (c: { colliderA: number; colliderB: number }) =>
              c.colliderA === banned || c.colliderB === banned
                ? false
                : reject === 'filter' || undefined,
          }),
          postSolve: ({ contact }) => seen.add(contact.colliderA).add(contact.colliderB),
        });
        return seen;
      };
      for (let i = 0; i < 5; i++) touched(false);
      expect(touched(false).has(banned)).toBe(true);
      const after = touched(true);
      expect(after.has(banned)).toBe(false);
      expect(after.has(mesh.handles[0]!)).toBe(true);
    }
  });

  it('keeps one contact graph entry for a mesh pair with several patches', () => {
    for (const splitResponse of ['merged', 'cluster', 'material'] as const) {
      const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
      const ground = addBody(world, { type: 'static', position: [0, 0, 0] });
      const mesh = addTriangleMesh(
        world,
        ground,
        [
          [-2, 1, -4],
          [-2, 1, 4],
          [0, 0, 4],
          [0, 0, -4],
          [2, 1, 4],
          [2, 1, -4],
        ],
        [0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5]
      );
      const ball = addBody(world, { type: 'dynamic', position: [0, 0.56, 0] });
      addCollider(world, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
      const hooks = box3DContactHooks(world, {
        meshes: [mesh.handles],
        orderedJoints: true,
        oneSided: true,
        splitResponse,
      });
      const normals = new Set<string>();
      for (let i = 0; i < 10; i++)
        step(world, 1 / 60, {
          ...hooks,
          postSolve: ({ contact }) => normals.add(Math.sign(contact.normal[0]!).toString()),
        });
      expect(normals.size).toBe(2);
      const entries = [...world.solver.box3D!.colors.keys()].filter((k) => k.startsWith('mesh:'));
      expect(entries).toHaveLength(1);

      // The graph state of every mode survives a snapshot.
      const copy = createWorld({ dims: 3 });
      restore(copy, snapshot(world));
      for (const w of [world, copy]) for (let i = 0; i < 5; i++) step(w, 1 / 60, hooks);
      expect(checksum(copy)).toBe(checksum(world));
    }
  });

  for (const axis of ['world Y', 'its own normal'] as const)
    it('carries cached friction on a tilted turntable that spins about ' + axis, () => {
      const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
      setContactRecycleDistance(world, 0.05);
      const tilt = 0.25;
      const upright = axis === 'world Y';
      const pose = (t: number) => {
        const c = Math.cos(t / 2),
          s = Math.sin(t / 2),
          a = Math.cos(tilt / 2),
          b = Math.sin(tilt / 2);
        return [c * a, c * b, s * a, upright ? -s * b : s * b];
      };
      const normal = [0, Math.cos(tilt), Math.sin(tilt)];
      const omega = upright ? [0, 1, 0] : normal;
      const deck = addBody(world, { type: 'kinematic-position', rotation: pose(0) });
      const mesh = addFlatQuadMesh(world, deck, 3);
      const box = addBody(world, {
        type: 'dynamic',
        position: normal.map((x) => x / 2),
        rotation: pose(0),
        angularVelocity: omega,
      });
      addCollider(world, box, {
        shape: { type: 'box', halfExtents: [0.4, 0.5, 0.4] },
        density: 1,
        friction: 0.9,
      });
      const hooks = box3DContactHooks(world, {
        meshes: [mesh.handles],
        movingSupports: true,
        persistMovingPatches: true,
        oneSided: true,
        substeps: 1,
      });
      let slip = 0;
      let recycled = 0;
      for (let i = 1; i <= 360; i++) {
        setKinematicTarget(world, deck, [0, 0, 0], pose(i / 60));
        step(world, 1 / 60, { ...hooks, postSolve: (p) => void (p.recycled && recycled++) });
        const p = getPosition(world, box);
        const v = getLinearVelocity(world, box);
        // Compare with the deck velocity omega x p below the box, after the start settles.
        if (i > 20)
          slip = Math.max(
            slip,
            Math.hypot(
              v[0]! - (omega[1]! * p[2]! - omega[2]! * p[1]!),
              v[1]! - omega[2]! * p[0]!,
              v[2]! + omega[1]! * p[0]!
            )
          );
      }
      expect(recycled).toBeGreaterThan(1000);
      expect(slip).toBeLessThan(0.004);
    });
});
