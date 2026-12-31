import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  addTriangleMesh,
  checksum,
  collideMover,
  createParallelStepper,
  createScenario,
  createWasmStepper,
  createWorld,
  drainEvents,
  findContacts,
  getCollider,
  getLinearVelocity,
  getPosition,
  heightfield,
  loadScenario,
  moveCharacter,
  overlap,
  raycast,
  removeCollider,
  restore,
  runPhysicsJob,
  serializeScenario,
  setActiveEvents,
  setBodySolverOptions,
  setColliderEnabled,
  setColliderEventThresholds,
  setCollisionGroups,
  setSensor,
  setTriangleMeshVertices,
  shapeCast,
  snapshot,
  step,
  stepContinuous,
  triangleMesh,
  type SolverWorker,
  type World,
} from '../src/index';
import { planContacts } from '../src/collision/contacts';
import { contactFaces } from '../src/collision/surface-contact';

function flatGrid(rows: number, cols: number): number[][] {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0));
}

function inlineWorker(): SolverWorker {
  const listeners = new Set<(e: { data: unknown }) => void>();
  return {
    postMessage(job) {
      const data = runPhysicsJob(structuredClone(job));
      for (const fn of listeners) fn({ data });
    },
    addEventListener(_type, fn) {
      listeners.add(fn);
    },
    removeEventListener(_type, fn) {
      listeners.delete(fn);
    },
  };
}

/** A box over or under a flat 3x3 heightfield with seams at x = 0 and z = 0. */
function boxAtSeam(
  position: [number, number, number],
  angle: number,
  {
    fixInternalEdges = true,
    oneSided = true,
    sensor = true,
    linearVelocity = [0, 0, 0] as [number, number, number],
  } = {}
) {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const ground = addBody(world, { type: 'static' });
  const triangles = addColliders(
    world,
    ground,
    heightfield(flatGrid(3, 3), {
      origin: [-1, 0, -1],
      spacing: [1, 1],
      fixInternalEdges,
      oneSided,
    })
  );
  const body = addBody(world, {
    type: 'dynamic',
    position,
    rotation: [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)],
    linearVelocity,
  });
  const box = addCollider(world, body, {
    shape: { type: 'box', halfExtents: [0.25, 0.25, 0.25] },
    density: 1,
    sensor,
  });
  return { world, triangles, box };
}

const sensorSteppers = [
  ['step', (world: World) => step(world, 1 / 60)],
  ['adaptive sweep', (world: World) => stepContinuous(world, 1 / 60, { sweepSensors: true })],
  [
    'deferred sweep',
    (world: World) => stepContinuous(world, 1 / 60, { mode: 'deferred', sweepSensors: true }),
  ],
] as const;

describe('3D triangle internal-edge filtering and oneSided triangles', () => {
  it('detects a front-side sensor on a one-sided filtered seam', () => {
    const variants: Parameters<typeof boxAtSeam>[2][] = [
      {},
      { fixInternalEdges: false },
      { oneSided: false },
    ];
    for (const [name, advance] of sensorSteppers) {
      for (const options of variants) {
        const { world } = boxAtSeam([0, 0.34, 0], Math.PI / 4, options);
        advance(world);
        const keys = [...world.solver.touching.keys()];
        expect([name, options, keys.length]).toEqual([name, options, 6]);
        expect(keys.every((key) => key.startsWith('sensor:'))).toBe(true);
      }
    }
  });

  it('does not detect a back-side sensor on a one-sided triangle', () => {
    const quarter = Math.PI / 4;
    const cases: [position: [number, number, number], angle: number][] = [
      // The sharp edge pokes up through the seam.
      [[0, -0.34, 0], quarter],
      // A side face is nearest to the seam triangle, so the normal lies in its plane.
      [[0.2, -0.1, 0.5], 0],
    ];
    for (const [name, advance] of sensorSteppers) {
      for (const [[x, y, z], angle] of cases) {
        for (const fixInternalEdges of [true, false]) {
          const back = boxAtSeam([x, y, z], angle, { fixInternalEdges });
          advance(back.world);
          expect([name, y, angle, back.world.solver.touching.size]).toEqual([name, y, angle, 0]);

          const front = boxAtSeam([x, -y, z], angle, { fixInternalEdges });
          advance(front.world);
          expect(front.world.solver.touching.size).toBeGreaterThan(0);
        }
      }
    }
  });

  it('detects a long sensor resting on the outer edge of a one-sided ramp', () => {
    for (const fixInternalEdges of [true, false]) {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const ramp = addBody(world, { type: 'static' });
      const vertices = [
        [0, 0, -1],
        [-1, -1, 0],
        [0, 0, 1],
      ];
      addColliders(
        world,
        ramp,
        triangleMesh(vertices, [0, 1, 2], { oneSided: true, fixInternalEdges })
      );
      // Most of the box is behind the ramp's infinite plane, but the contact is on the front.
      const body = addBody(world, { type: 'dynamic', position: [4.5, 0.49, 0] });
      addCollider(world, body, {
        shape: { type: 'box', halfExtents: [5, 0.5, 0.5] },
        density: 1,
        sensor: true,
      });
      step(world, 1 / 60);
      expect(world.solver.touching.size).toBe(1);
    }
  });

  it('reports swept sensor crossings of a one-sided filtered seam from the front only', () => {
    for (const side of [1, -1]) {
      // Travels 2 m through the surface in one step.
      const { world } = boxAtSeam([0, side, 0], Math.PI / 4, {
        linearVelocity: [0, -side * 120, 0],
      });
      stepContinuous(world, 1 / 60, { sweepSensors: true });
      const begins = drainEvents(world).filter((e) => e.type === 'sensorBegin');
      if (side > 0) expect(begins.length).toBeGreaterThan(0);
      else expect(begins).toEqual([]);
    }
  });

  it('attaches triangle edge data to solid pairs only', () => {
    for (const sensor of [true, false]) {
      const { world, triangles, box } = boxAtSeam([0, 0.34, 0], Math.PI / 4, { sensor });
      const triangle = world.colliders.byHandle.get(triangles[0]!)!;
      const faces = contactFaces(world, triangle, world.colliders.byHandle.get(box)!);
      expect(faces === triangle).toBe(sensor);
      expect(faces.triangleEdges === undefined).toBe(sensor);

      const { pending } = planContacts(world, 0, false);
      expect(pending.length).toBeGreaterThan(0);
      for (const pair of pending) {
        const { record } = pair.find((shape) => shape.handle !== box)!;
        expect('triangleEdges' in record).toBe(!sensor);
      }
    }
  });

  it('lets frictionless spheres, boxes and capsules slide across flat heightfield seams without snagging', () => {
    const shapes = [
      { type: 'sphere' as const, radius: 0.25 },
      { type: 'box' as const, halfExtents: [0.25, 0.25, 0.25] as const },
      { type: 'capsule' as const, radius: 0.15, halfHeight: 0.1 },
    ];
    for (const shape of shapes) {
      const world = createWorld({ dims: 3 });
      const ground = addBody(world, { type: 'static' });
      addColliders(
        world,
        ground,
        heightfield(flatGrid(6, 6), {
          origin: [-5, 0, -5],
          spacing: [2, 2],
          friction: 0,
          restitution: 0,
          fixInternalEdges: true,
        })
      );
      const body = addBody(world, {
        type: 'dynamic',
        position: [-3.5, 0.249, -3.5],
        linearVelocity: [4, 0, 3],
        linearDamping: 0,
        angularDamping: 0,
      });
      addCollider(world, body, { shape, density: 1, friction: 0, restitution: 0 });
      const wasmCopy = createWorld({ dims: 3 });
      restore(wasmCopy, snapshot(world));
      const wasmStep = createWasmStepper();

      for (let i = 0; i < 90; i++) {
        step(world, 1 / 120);
        wasmStep(wasmCopy, 1 / 120);
      }
      const v = getLinearVelocity(world, body);
      const p = getPosition(world, body);
      expect(v[0]).toBeCloseTo(4, 5);
      expect(v[2]).toBeCloseTo(3, 5);
      expect(Math.abs(v[1]!)).toBeLessThan(1e-3);
      expect(p[1]).toBeCloseTo(0.25, 2);
      expect(checksum(wasmCopy)).toBe(checksum(world));
    }
  });

  it('prevents flat seam snagging where an unfiltered heightfield deflects a low-clearance sphere', () => {
    function run(fixInternalEdges: boolean) {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const ground = addBody(world, { type: 'static' });
      addColliders(
        world,
        ground,
        heightfield(flatGrid(4, 4), {
          origin: [-3, 0, -3],
          spacing: [2, 2],
          friction: 0,
          restitution: 0,
          fixInternalEdges,
        })
      );
      // Place sphere slightly penetrating a diagonal internal edge between two flat triangles.
      const ball = addBody(world, {
        type: 'dynamic',
        position: [-0.02, 0.245, 0.02],
        linearVelocity: [3, 0, 0],
      });
      addCollider(world, ball, {
        shape: { type: 'sphere', radius: 0.25 },
        density: 1,
        friction: 0,
        restitution: 0,
      });
      const contacts = findContacts(world);
      for (let i = 0; i < 30; i++) step(world, 1 / 120);
      return { contacts, vx: getLinearVelocity(world, ball)[0]! };
    }

    const filtered = run(true);
    const unfiltered = run(false);
    expect(filtered.contacts.length).toBeGreaterThan(0);
    for (const c of filtered.contacts) {
      expect(Math.abs(c.normal[0]!)).toBeLessThan(1e-6);
      expect(Math.abs(c.normal[2]!)).toBeLessThan(1e-6);
      expect(Math.abs(c.normal[1]!)).toBeCloseTo(1, 6);
    }
    expect(filtered.vx).toBeCloseTo(3, 5);
    expect(unfiltered.contacts.some((c) => Math.abs(c.normal[0]!) > 1e-4)).toBe(true);
  });

  it('projects deeply penetrating sharp corners on a flat internal seam onto +Y without tunneling', () => {
    const world = createWorld({ dims: 3 });
    const ground = addBody(world, { type: 'static' });
    addColliders(
      world,
      ground,
      heightfield(flatGrid(3, 3), {
        origin: [-2, 0, -2],
        spacing: [2, 2],
        fixInternalEdges: true,
        friction: 0,
      })
    );
    // 45-degree rotated box with sharp bottom edge/corner directly over the shared diagonal seam.
    const angle = Math.PI / 4;
    const box = addBody(world, {
      type: 'dynamic',
      position: [0, 0.34, 0],
      rotation: [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)],
    });
    addCollider(world, box, {
      shape: { type: 'box', halfExtents: [0.25, 0.25, 0.25] },
      density: 1,
      friction: 0,
    });
    const contacts = findContacts(world);
    expect(contacts.length).toBeGreaterThan(0);
    for (const c of contacts) {
      expect(Math.abs(c.normal[1]!)).toBeCloseTo(1, 5);
      expect(Math.abs(c.normal[0]!)).toBeLessThan(1e-5);
      expect(Math.abs(c.normal[2]!)).toBeLessThan(1e-5);
    }
    for (let i = 0; i < 60; i++) step(world, 1 / 120);
    expect(getPosition(world, box)[1]!).toBeGreaterThan(0.2);
  });

  it('preserves convex ridge normals cleanly and removes concave valley snagging', () => {
    // Convex roof ridge along x = 0 sloping down to y = -1 at x = +-2.
    const ridgeWorld = createWorld({ dims: 3 });
    const ridge = addBody(ridgeWorld, { type: 'static' });
    addColliders(
      ridgeWorld,
      ridge,
      triangleMesh(
        [
          [0, 0, -2],
          [0, 0, 2],
          [-2, -1, -2],
          [-2, -1, 2],
          [2, -1, -2],
          [2, -1, 2],
        ],
        [0, 2, 1, 2, 3, 1, 0, 1, 4, 4, 1, 5],
        { fixInternalEdges: true, friction: 0 }
      )
    );
    const crestBall = addBody(ridgeWorld, {
      type: 'dynamic',
      position: [0, 0.24, 0],
    });
    addCollider(ridgeWorld, crestBall, {
      shape: { type: 'sphere', radius: 0.25 },
      density: 1,
      friction: 0,
    });
    const ridgeContacts = findContacts(ridgeWorld);
    expect(ridgeContacts.length).toBe(1);
    expect(Math.abs(ridgeContacts[0]!.normal[1]!)).toBeCloseTo(1, 5);

    // Concave ramp: flat ground x in [-3, 0], 30-degree ramp x in [0, 3].
    const valleyWorld = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const ramp = addBody(valleyWorld, { type: 'static' });
    const h = 3 * Math.tan(Math.PI / 6);
    addColliders(
      valleyWorld,
      ramp,
      triangleMesh(
        [
          [-3, 0, -2],
          [-3, 0, 2],
          [0, 0, -2],
          [0, 0, 2],
          [3, h, -2],
          [3, h, 2],
        ],
        [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5],
        { fixInternalEdges: true, friction: 0, restitution: 0 }
      )
    );
    const climber = addBody(valleyWorld, {
      type: 'dynamic',
      position: [-1.5, 0.249, 0],
      linearVelocity: [4, 0, 0],
    });
    addCollider(valleyWorld, climber, {
      shape: { type: 'sphere', radius: 0.25 },
      density: 1,
      friction: 0,
      restitution: 0,
    });
    for (let i = 0; i < 80; i++) step(valleyWorld, 1 / 120);
    // Ball climbs smoothly up the ramp without reversing X.
    expect(getPosition(valleyWorld, climber)[0]!).toBeGreaterThan(0.5);
    expect(getPosition(valleyWorld, climber)[1]!).toBeGreaterThan(0.4);
  });

  it('keeps outer boundary edges solid and handles two-sided undersides and mixed winding', () => {
    // Mixed-winding flat mesh (second triangle wound opposite to first) still filters flat seam.
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const ground = addBody(world, { type: 'static' });
    addColliders(
      world,
      ground,
      triangleMesh(
        [
          [-2, 0, -2],
          [-2, 0, 2],
          [2, 0, -2],
          [2, 0, 2],
        ],
        [0, 1, 2, 2, 3, 1], // opposite winding on second triangle
        { fixInternalEdges: true, friction: 0 }
      )
    );
    // Underside ball sliding with upward contact into y = 0.
    const under = addBody(world, {
      type: 'dynamic',
      position: [-0.5, -0.245, -0.5],
      linearVelocity: [3, 0, 3],
    });
    addCollider(world, under, {
      shape: { type: 'sphere', radius: 0.25 },
      density: 1,
      friction: 0,
    });
    for (let i = 0; i < 40; i++) step(world, 1 / 120);
    expect(getLinearVelocity(world, under)[0]).toBeCloseTo(3, 5);
    expect(getLinearVelocity(world, under)[2]).toBeCloseTo(3, 5);

    // Outer boundary edge at x = -2 stays solid.
    const edgeBall = addBody(world, {
      type: 'dynamic',
      position: [-2.15, 0, 0],
    });
    addCollider(world, edgeBall, {
      shape: { type: 'sphere', radius: 0.25 },
      density: 1,
    });
    const edgeContacts = findContacts(world).filter(
      (c) => c.bodyA === edgeBall || c.bodyB === edgeBall
    );
    expect(edgeContacts.length).toBeGreaterThan(0);
  });

  it('supports oneSided triangles for contacts, rays, overlaps and casts', () => {
    const world = createWorld({ dims: 3 });
    const ground = addBody(world, { type: 'static' });
    addColliders(
      world,
      ground,
      heightfield(flatGrid(3, 3), {
        origin: [-2, 0, -2],
        spacing: [2, 2],
        oneSided: true,
        fixInternalEdges: true,
      })
    );

    // Front (+Y) ray hits, back (-Y) ray passes through.
    expect(raycast(world, [0, 2, 0], [0, -1, 0])?.distance).toBeCloseTo(2, 12);
    expect(raycast(world, [0, -2, 0], [0, 1, 0])).toBeUndefined();

    // Shape cast from below passes through; cast from above hits.
    const probe = { type: 'sphere' as const, radius: 0.2 };
    expect(shapeCast(world, probe, [0, -1, 0], [0, 2, 0])).toBeUndefined();
    const downHit = shapeCast(world, probe, [0, 1, 0], [0, -2, 0]);
    expect(downHit?.distance).toBeCloseTo(0.8, 6);

    // Ball rising from below passes cleanly through, then lands and rests on top.
    const ball = addBody(world, {
      type: 'dynamic',
      position: [0, -0.6, 0],
      linearVelocity: [0, 6, 0],
    });
    addCollider(world, ball, {
      shape: { type: 'sphere', radius: 0.25 },
      density: 1,
      restitution: 0,
    });
    // Back-face overlap at y = -0.15 (center below surface) is rejected.
    expect(
      overlap(world, { type: 'sphere', radius: 0.25 }, [0, -0.15, 0], undefined, {
        excludeBody: ball,
      })
    ).toHaveLength(0);
    expect(
      overlap(world, { type: 'sphere', radius: 0.25 }, [0, 0.15, 0], undefined, {
        excludeBody: ball,
      }).length
    ).toBeGreaterThan(0);

    for (let i = 0; i < 180; i++) step(world, 1 / 120);
    const landedY = getPosition(world, ball)[1]!;
    expect(landedY).toBeGreaterThan(0.24);
    expect(landedY).toBeLessThanOrEqual(0.255);
    expect(Math.abs(getLinearVelocity(world, ball)[1]!)).toBeLessThan(1e-3);

    // Invalid chain-only options on triangles still throw.
    const bad = createWorld({ dims: 3 });
    const b = addBody(bad, { type: 'static' });
    expect(() =>
      addCollider(bad, b, {
        shape: {
          type: 'triangle',
          vertices: [
            [0, 0, 0],
            [1, 0, 0],
            [0, 0, 1],
          ],
        },
        density: 1,
        oneSided: true,
        cornerPolicy: 'unique',
      })
    ).toThrow(TypeError);
  });

  it('prevents seam hits in stepContinuous, moveCharacter, collideMover and slide shapeCast', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const ground = addBody(world, { type: 'static' });
    const handles = addColliders(
      world,
      ground,
      heightfield(flatGrid(4, 4), {
        origin: [-3, 0, -3],
        spacing: [2, 2],
        fixInternalEdges: true,
        friction: 0,
      })
    );

    // Fast continuous ball sliding parallel to the flat heightfield does not split on seams.
    const fast = addBody(world, {
      type: 'dynamic',
      position: [-2, 0.249, 0],
      linearVelocity: [80, 0, 0],
    });
    setBodySolverOptions(world, fast, { ccdEnabled: true });
    addCollider(world, fast, {
      shape: { type: 'sphere', radius: 0.25 },
      density: 1,
      friction: 0,
    });
    const slices = stepContinuous(world, 0.02);
    expect(slices).toBe(1);
    expect(getLinearVelocity(world, fast)[0]).toBeCloseTo(80, 5);

    // Character controller and slide shapeCast traverse flat heightfield smoothly.
    const move = moveCharacter(
      world,
      { type: 'capsule', radius: 0.25, halfHeight: 0.25 },
      [-2, 0.51, 0],
      [3.5, 0, 0],
      { skin: 0.005, excludeBody: fast }
    );
    expect(move.translation[0]).toBeCloseTo(3.5, 3);
    expect(Math.abs(move.translation[1]!)).toBeLessThan(1e-3);

    const castHit = shapeCast(world, { type: 'sphere', radius: 0.25 }, [-2, 0.25, 0], [3.5, 0, 0], {
      slide: true,
      excludeBody: fast,
    });
    expect(castHit).toBeUndefined();

    // Excluding the fast ball leaves only the flat heightfield planes.
    const planesAll = collideMover(world, { type: 'sphere', radius: 0.25 }, [0, 0.245, 0], {
      excludeBody: fast,
    });
    expect(planesAll.every((p) => Math.abs(p.normal[1]!) > 0.999)).toBe(true);
    expect(handles.length).toBe(18);
  });

  it('invalidates cached adjacency on live edits, works with parallel workers and round-trips snapshots/scenarios', async () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const ground = addBody(world, { type: 'static' });
    const verts = [
      [-2, 0, -2],
      [-2, 0, 2],
      [0, 0, -2],
      [0, 0, 2],
      [2, 0, -2],
      [2, 0, 2],
    ];
    const indices = [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5];
    const mesh = addTriangleMesh(world, ground, verts, indices, {
      fixInternalEdges: true,
      oneSided: true,
      friction: 0,
    });
    const ball = addBody(world, {
      type: 'dynamic',
      position: [-0.05, 0.245, 0],
      linearVelocity: [2, 0, 0],
    });
    addCollider(world, ball, {
      shape: { type: 'sphere', radius: 0.25 },
      density: 1,
      friction: 0,
    });

    // Initially flat: only vertical contacts.
    for (const c of findContacts(world)) expect(Math.abs(c.normal[1]!)).toBeCloseTo(1, 5);

    // Disable right half triangles -> internal seam at x = 0 becomes an exposed boundary edge.
    setColliderEnabled(world, mesh.handles[2]!, false);
    setColliderEnabled(world, mesh.handles[3]!, false);
    expect(getCollider(world, mesh.handles[0]!)!.fixInternalEdges).toBe(true);
    expect(getCollider(world, mesh.handles[0]!)!.oneSided).toBe(true);
    setColliderEnabled(world, mesh.handles[2]!, true);
    setColliderEnabled(world, mesh.handles[3]!, true);

    // Sensor / group / removal edits also invalidate cleanly.
    setSensor(world, mesh.handles[2]!, true);
    setSensor(world, mesh.handles[2]!, false);
    setCollisionGroups(world, mesh.handles[2]!, { membership: 2, filter: 2 });
    setCollisionGroups(world, mesh.handles[2]!, { membership: 0xffffffff, filter: 0xffffffff });

    // Edit vertices to raise a ridge along x = 0; fixInternalEdges and oneSided are preserved.
    const raised = verts.map((v, idx) => (idx === 2 || idx === 3 ? [v[0]!, 0.5, v[2]!] : v));
    setTriangleMeshVertices(world, mesh, raised);
    expect(getCollider(world, mesh.handles[0]!)!.fixInternalEdges).toBe(true);
    expect(getCollider(world, mesh.handles[0]!)!.oneSided).toBe(true);

    // Parallel stepper matches serial stepper bit-for-bit.
    const parallelCopy = createWorld({ dims: 3, gravity: [0, 0, 0] });
    restore(parallelCopy, snapshot(world));
    const parallelStep = createParallelStepper([inlineWorker(), inlineWorker()]);
    for (let i = 0; i < 10; i++) {
      step(world, 1 / 120);
      await parallelStep(parallelCopy, 1 / 120);
    }
    expect(checksum(parallelCopy)).toBe(checksum(world));

    // Scenario round-trip preserves fixInternalEdges and oneSided on triangles.
    const { scenario } = createScenario({
      version: 1,
      world: { dims: 3 },
      assets: [
        {
          id: 'mesh',
          body: { type: 'static' },
          colliders: heightfield(flatGrid(2, 2), { fixInternalEdges: true, oneSided: true }),
        },
      ],
      instances: [{ id: 'g', asset: 'mesh' }],
    });
    const loaded = loadScenario(serializeScenario(scenario, 'json'), 'json');
    const [first] = loaded.world.colliders.byHandle.values();
    expect(first!.fixInternalEdges).toBe(true);
    expect(first!.oneSided).toBe(true);

    // Removing a mesh triangle updates adjacency without throwing.
    removeCollider(world, mesh.handles[3]!);
    expect(findContacts(world)).toBeDefined();
  });

  it('preserves real outer corner contacts at all azimuths when fixInternalEdges is true', () => {
    const placements: [number, number, number][] = [
      [-0.08, 0.02, -0.18],
      [-0.18, 0.02, -0.08],
      [-0.12, -0.05, -0.12],
      [-0.12, 0.02, -0.12],
    ];
    for (const pos of placements) {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const ground = addBody(world, { type: 'static' });
      addColliders(
        world,
        ground,
        heightfield(flatGrid(3, 3), {
          origin: [0, 0, 0],
          spacing: [1, 1],
          friction: 0,
          fixInternalEdges: true,
        })
      );
      const ball = addBody(world, { type: 'dynamic', position: pos });
      addCollider(world, ball, {
        shape: { type: 'sphere', radius: 0.25 },
        density: 1,
        friction: 0,
      });
      const contacts = findContacts(world);
      expect(contacts).toHaveLength(1);
      const d = Math.hypot(pos[0], pos[1], pos[2]);
      const n = contacts[0]!.normal;
      // Normal points between ground and ball along the corner-to-center ray.
      expect(Math.abs(n[0]!)).toBeCloseTo(Math.abs(pos[0] / d), 4);
      expect(Math.abs(n[1]!)).toBeCloseTo(Math.abs(pos[1] / d), 4);
      expect(Math.abs(n[2]!)).toBeCloseTo(Math.abs(pos[2] / d), 4);
    }
  });

  it('retains internal-edge filtering after setActiveEvents and setColliderEventThresholds', () => {
    for (const mode of ['events', 'thresholds'] as const) {
      const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
      const ground = addBody(world, { type: 'static' });
      const handles = addColliders(
        world,
        ground,
        heightfield(flatGrid(4, 4), {
          origin: [-2, 0, -2],
          spacing: [2, 2],
          fixInternalEdges: true,
        })
      );
      const ball = addBody(world, { type: 'dynamic', position: [0, 0.2, 0.15] });
      addCollider(world, ball, { shape: { type: 'sphere', radius: 0.25 }, density: 1 });
      step(world, 1 / 60);

      for (const h of handles) {
        if (mode === 'events') setActiveEvents(world, h, 1);
        else setColliderEventThresholds(world, h, { hitSpeedThreshold: 0.5 });
      }
      const contacts = findContacts(world);
      expect(contacts.length).toBeGreaterThan(0);
      for (const c of contacts) {
        expect(Math.abs(c.normal[0]!)).toBeLessThan(1e-6);
        expect(Math.abs(c.normal[2]!)).toBeLessThan(1e-6);
        expect(Math.abs(c.normal[1]!)).toBeCloseTo(1, 6);
      }
    }
  });
});
