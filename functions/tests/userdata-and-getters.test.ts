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
  createFluid,
  createFluidCoupling,
  createMultibody,
  createMultibodyScene,
  createParallelStepper,
  createShellCoupling,
  createSpatialShell,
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
  runPhysicsJob,
  setBodyUserData,
  setColliderUserData,
  setDamping,
  setGravity,
  setGravityScale,
  setJointUserData,
  snapshot,
  step,
  stepContinuous,
  stepCoupledFluid,
  stepCoupledShell,
  stepMultibodyScenes,
  type BodyHandle,
  type ColliderHandle,
  type JointHandle,
  type SolverWorker,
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

  it('preserves userData across coupled shell and fluid steps, multibody CCD retries, and deferred CCD rollback', () => {
    class HostRef {
      constructor(public readonly id: string) {}
    }

    // 1a. Coupled shell step (probe-coupling.ts: restore(world, snapshot(clone)))
    {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const center = [0.72, 0.38, 0.048];
      const inertia = Array<number>(3).fill(0.4 * 0.25 * 0.025 ** 2);
      const fixed = Array<boolean>(6).fill(true);
      const shell = createSpatialShell({
        nodes: [
          ...[
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ].map((xy) => ({ position: [...xy, 0], fixed })),
          { position: center, fixed },
        ],
        elements: [
          {
            nodes: [0, 1, 2, 3],
            young: 60000,
            poisson: 0.2,
            thickness: 0.05,
            density: 40,
            formulation: 'reissner',
          },
        ],
        sphereContact: { normalStiffness: 5000, spheres: [{ node: 4, radius: 0.025 }] },
      });
      const obj = { tag: 'shell-body' };
      const ref = new HostRef('shell');
      const body = addBody(world, {
        type: 'dynamic',
        mass: 0.25,
        inertia,
        position: center,
        userData: obj,
      });
      const other = addBody(world, { type: 'static', userData: ref });
      const coupling = createShellCoupling(world, shell, [{ body, node: 4 }]);
      stepCoupledShell(coupling, 0.001);
      expect(getBodyUserData(world, body)).toBe(obj);
      expect(getBodyUserData(world, other)).toBe(ref);
    }

    // 1b. Coupled fluid step (fluid-boundary.ts: restore(world, snapshot(work)))
    {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const fn = () => 'fluid-cb';
      const body = addBody(world, { type: 'dynamic', mass: 1, userData: 'paddle' });
      const col = addCollider(world, body, {
        shape: { type: 'sphere', radius: 0.1 },
        density: 1,
        userData: fn,
      });
      const fluid = createFluid({
        particleMass: 2,
        radius: 0.2,
        gravity: [0, 0, 0],
        restDensity: 400,
        stiffness: 9,
        viscosity: 1,
        positions: [[0, 0.05, 0]],
      });
      const coupling = createFluidCoupling(world, fluid, [
        { body, markers: { type: 'points', points: [[0, 0, 0]] } },
      ]);
      stepCoupledFluid(coupling, 1e-5);
      expect(getBodyUserData(world, body)).toBe('paddle');
      expect(getColliderUserData(world, col)).toBe(fn);
    }

    // 2. Multibody CCD TOI retry (multibody/scene.ts: restore(world, saved))
    {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const ref = new HostRef('mb-wall');
      const obj = { role: 'wall-col' };
      const wall = addBody(world, { type: 'static', position: [1, 0, 0], userData: ref });
      const wallCol = addCollider(world, wall, {
        shape: { type: 'box', halfExtents: [0.2, 1, 1] },
        density: 1,
        userData: obj,
      });
      const mb = createMultibody({
        gravity: [0, 0, 0],
        links: [
          {
            id: 'slider',
            type: 'prismatic',
            axis: [1, 0, 0],
            mass: 1,
            inertia: [1, 1, 1],
            speed: 20,
          },
        ],
      });
      const scene = createMultibodyScene(
        world,
        mb,
        new Map([['slider', [{ shape: { type: 'sphere', radius: 0.2 }, density: 1 }]]])
      );
      stepMultibodyScenes([scene], 0.1, { continuous: true });
      expect(getBodyUserData(world, wall)).toBe(ref);
      expect(getColliderUserData(world, wallCol)).toBe(obj);
    }

    // 3. Deferred CCD rollback (world/continuous.ts: stepDeferred catch restore(world, initial))
    {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const fn = () => 'deferred-fn';
      const obj = { alive: true };
      const body = addBody(world, {
        type: 'dynamic',
        mass: 1,
        position: [0, 0, 0],
        linearVelocity: [10, 0, 0],
        userData: fn,
      });
      const col = addCollider(world, body, {
        shape: { type: 'sphere', radius: 0.2 },
        density: 1,
        userData: obj,
      });
      expect(() =>
        stepContinuous(world, 0.1, {
          mode: 'deferred',
          advance() {
            throw new Error('forced rollback');
          },
        })
      ).toThrow('forced rollback');
      expect(getBodyUserData(world, body)).toBe(fn);
      expect(getColliderUserData(world, col)).toBe(obj);
    }
  });

  it('prunes broken joint userData after transactional substeps, ignores metadata edits during parallel steps, and keeps checksum order-independent', async () => {
    // 4. Stale userData after a joint breaks inside a transactional Box3D substep.
    {
      const world = createWorld({ dims: 3, gravity: [0, -100, 0] });
      const anchor = addBody(world, { type: 'static', position: [0, 0, 0] });
      const weight = addBody(world, { type: 'dynamic', mass: 10, position: [0, -1, 0] });
      addJoint(world, {
        type: 'fixed',
        bodyA: anchor,
        bodyB: weight,
        anchorA: [0, 0, 0],
        anchorB: [0, 1, 0],
        breakForce: 1,
        userData: 'broken-joint-tag-sentinel',
      });
      step(world, 0.1, box3DContactHooks(world, { substeps: 2 }));
      expect(jointHandles(world)).toHaveLength(0);
      const text = new TextDecoder().decode(new Uint8Array(snapshot(world)));
      expect(text).not.toContain('broken-joint-tag-sentinel');
    }

    // 5. Editing metadata in place while a parallel step is in flight must not fail the step.
    {
      const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
      const meta = { hp: 100 };
      const a = addBody(world, {
        type: 'dynamic',
        mass: 1,
        position: [0, 0, 0],
        userData: meta,
      });
      const b = addBody(world, { type: 'dynamic', mass: 1, position: [0.5, 0, 0] });
      const c = addBody(world, { type: 'dynamic', mass: 1, position: [10, 0, 0] });
      const d = addBody(world, { type: 'dynamic', mass: 1, position: [10.5, 0, 0] });
      addCollider(world, a, { shape: { type: 'sphere', radius: 0.4 }, density: 1 });
      addCollider(world, b, { shape: { type: 'sphere', radius: 0.4 }, density: 1 });
      addCollider(world, c, { shape: { type: 'sphere', radius: 0.4 }, density: 1 });
      addCollider(world, d, { shape: { type: 'sphere', radius: 0.4 }, density: 1 });
      let mutated = false;
      const makeWorker = (): SolverWorker => {
        const listeners = new Set<(event: { data: unknown }) => void>();
        return {
          postMessage(msg: unknown) {
            queueMicrotask(() => {
              if (!mutated) {
                mutated = true;
                meta.hp = 50;
                setBodyUserData(world, b, { added: true });
              }
              const data = runPhysicsJob(msg as Parameters<typeof runPhysicsJob>[0]);
              for (const fn of listeners) fn({ data });
            });
          },
          addEventListener(type: string, fn: (event: { data: unknown }) => void) {
            if (type === 'message') listeners.add(fn);
          },
          removeEventListener(type: string, fn: (event: { data: unknown }) => void) {
            if (type === 'message') listeners.delete(fn);
          },
        };
      };
      const parallel = createParallelStepper([makeWorker(), makeWorker()], { minPairs: 1 });
      await parallel(world, 1 / 60);
      expect(mutated).toBe(true);
      expect(getBodyUserData(world, a)).toBe(meta);
      expect((getBodyUserData(world, a) as { hp: number }).hp).toBe(50);
      expect(getBodyUserData(world, b)).toEqual({ added: true });
    }

    // 6. checksum is independent of metadata and its insertion order; snapshot bytes are order-independent.
    {
      const build = () => {
        const w = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
        const b0 = addBody(w, { type: 'dynamic', mass: 1, position: [0, 1, 0] });
        const b1 = addBody(w, { type: 'dynamic', mass: 1, position: [2, 1, 0] });
        return { w, b0, b1 };
      };
      const plain = build();
      const order01 = build();
      setBodyUserData(order01.w, order01.b0, 'first');
      setBodyUserData(order01.w, order01.b1, 'second');
      const order10 = build();
      setBodyUserData(order10.w, order10.b1, 'second');
      setBodyUserData(order10.w, order10.b0, 'first');

      expect(checksum(order01.w)).toBe(checksum(plain.w));
      expect(checksum(order10.w)).toBe(checksum(plain.w));
      expect(new Uint8Array(snapshot(order01.w))).toEqual(new Uint8Array(snapshot(order10.w)));
    }

    // 7. Functions and class instances passed directly through descriptors survive steps and same-world restore.
    {
      class DescriptorTag {
        constructor(public readonly label: string) {}
      }
      const bFn = () => 'body';
      const cTag = new DescriptorTag('collider');
      const jFn = () => 'joint';
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const a = addBody(world, { type: 'dynamic', mass: 1, userData: bFn });
      const b = addBody(world, { type: 'static' });
      const c = addCollider(world, a, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        userData: cTag,
      });
      const j = addJoint(world, {
        type: 'distance',
        bodyA: a,
        bodyB: b,
        anchorA: [0, 0, 0],
        userData: jFn,
      });
      const saved = snapshot(world);
      setBodyUserData(world, a, 'mutated');
      restore(world, saved);
      expect(getBodyUserData(world, a)).toBe(bFn);
      expect(getColliderUserData(world, c)).toBe(cTag);
      expect(getJointUserData(world, j)).toBe(jFn);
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
