import { expect, it } from 'bun:test';
import { Worker } from 'node:worker_threads';
import {
  ActiveCollisionTypes as Pairs,
  ActiveEvents as Events,
  QueryFilterFlags as Flags,
  raycastAll,
  projectPoint,
  queryAabb,
  shapeCast,
  createQueryIndex,
  addBody,
  addChain,
  addVoxelGrid,
  getChainSegments,
  getVoxelColliders,
  setChainVertices,
  combineVoxelStates,
  setVoxelGridSettings,
  addCollider,
  checksum,
  createWorld,
  createWasmStepper,
  createParallelStepper,
  drainEvents,
  findContacts,
  getCollider,
  getColliderContacts,
  getSensorOverlaps,
  querySensorOverlaps,
  getLinearVelocity,
  getPosition,
  pointQuery,
  setPosition,
  setLinearVelocity,
  setSensor,
  setActiveEvents,
  setActiveCollisionTypes,
  step,
  stepContinuous,
  removeCollider,
  restore,
  snapshot,
  setBodyType,
  setBodyEnabled,
  setColliderEnabled,
  setBodySolverOptions,
  setSolverGroups,
  setCollisionGroups,
  sleepBody,
  isSleeping,
  setColliderShape,
  loadScenario,
  serializeScenario,
  createScenario,
  snapshotScenario,
  restoreScenario,
  type BodyTypeName,
  type World,
  type ShapeDescriptor,
  type ColliderDescriptor,
} from '../src/index';
import reference from './fixtures/rapier-interaction.json';

const types = ['dynamic', 'static', 'kinematic-position', 'kinematic-velocity'] as const;
const dt = 0.01;
function transitions(w: World) {
  return drainEvents(w).reduce(
    (sum, e) =>
      sum +
      (e.type === 'contactBegin' || e.type === 'sensorBegin'
        ? 1
        : e.type === 'contactEnd' || e.type === 'sensorEnd'
          ? -1
          : 0),
    0
  );
}
const wasm = createWasmStepper();
for (const dims of [2, 3] as const) {
  const data = reference[dims - 2]!;
  const v = (x: number, y = 0) => [x, y, 0].slice(0, dims);
  const shape: ShapeDescriptor = { type: dims === 2 ? 'circle' : 'sphere', radius: 0.5 };
  const scene = (broadphase: 'tree' | 'sweep' = 'tree') =>
    createWorld({ dims, gravity: v(0), solver: { broadphase, recycleContacts: true } });
  const collider = (
    w: World,
    type: BodyTypeName,
    x: number,
    settings: Partial<ColliderDescriptor> = {}
  ) => {
    const body = addBody(w, { type, position: v(x) });
    return addCollider(w, body, { shape, density: 1, ...settings });
  };
  const add = (
    w: World,
    type: BodyTypeName,
    x: number,
    mask: number | null,
    sensor: boolean,
    activeEvents: number
  ) => {
    return collider(w, type, x, {
      ...(mask !== null && { activeCollisionTypes: mask }),
      sensor,
      activeEvents,
    });
  };
  it('matches every Rapier ' + dims + 'D ray filter on direct and captured queries', () => {
    const w = scene();
    const index = createQueryIndex(w);
    for (const flags of [32, -1, 1.2, NaN, 2 ** 32]) {
      expect(() => index.projectPoint(v(0), { flags })).toThrow(/flags/);
      expect(() => pointQuery(w, v(0), { flags })).toThrow(/flags/);
    }
    const handles = types.flatMap((t, i) =>
      [false, true].map((sensor, j) =>
        add(w, t, 1.5 + 4 * i + 2 * j, Pairs.NONE, sensor, Events.NONE)
      )
    );
    step(w, dt);
    index.refresh();
    for (const [flags, indices] of data.queries.entries()) {
      const expected = [...indices].map((i) => handles[Number(i)]!);
      expect(raycastAll(w, v(0), v(1), 20, { flags }).map((h) => h.collider)).toEqual(expected);
      expect(index.raycastAll(v(0), v(1), 20, { flags }).map((h) => h.collider)).toEqual(expected);
      expect(queryAabb(w, v(0, -1), v(20, 1), { flags })).toEqual(expected);
      expect(index.queryAabb(v(0, -1), v(20, 1), { flags })).toEqual(expected);
      expect(projectPoint(w, v(0), { flags })?.collider).toBe(expected[0]);
      expect(index.projectPoint(v(0), { flags })?.collider).toBe(expected[0]);
      expect(shapeCast(w, shape, v(0), v(20), { flags })?.collider).toBe(expected[0]);
      expect(index.shapeCast(shape, v(0), v(20), { flags })?.collider).toBe(expected[0]);
    }
    const flags = Flags.ONLY_KINEMATIC | Flags.EXCLUDE_SOLIDS;
    expect(index.pointQuery(v(11.5), { flags, excludeSensors: true })).toEqual([]);
    expect(index.raycast(v(0), v(1), 20, { flags, types: ['kinematic-velocity'] })?.collider).toBe(
      handles[7]
    );
    expect(
      index.raycast(v(0), v(1), 20, { flags, predicate: (h) => h !== handles[5] })?.collider
    ).toBe(handles[7]);
    setBodyType(w, getCollider(w, handles[5]!)!.body, 'static');
    expect(pointQuery(w, v(11.5), { flags })).toEqual([]);
    expect(index.pointQuery(v(11.5), { flags })).toEqual([handles[5]!]);
    index.refresh();
    expect(index.pointQuery(v(11.5), { flags })).toEqual([]);
  });
  for (const broadphase of ['tree', 'sweep'] as const) {
    it(
      'matches Rapier ' + dims + 'D ' + data.version + ' body-pair masks with ' + broadphase,
      () => {
        for (const row of data.matrix)
          for (const sensor of [false, true]) {
            const w = scene(broadphase);
            const handles = types.flatMap((t, i) =>
              types.map((other, j) => {
                const x = 4 * (4 * i + j);
                const a = add(w, t, x, row.left, sensor, Events.COLLISION_EVENTS);
                const b = add(w, other, x + 0.8, row.right, false, Events.NONE);
                return { a, b };
              })
            );
            const expected = sensor ? row.sensors : row.contacts;
            const selected = new Set(findContacts(w).map((p) => p.colliderA));
            expect(handles.map(({ a }) => Number(selected.has(a))).join(''), row.name).toBe(
              expected
            );
            // Repeat with both integration kernels across the two broadphases.
            (broadphase === 'tree' ? wasm : step)(w, dt);
            const starts = drainEvents(w).filter(
              (e) => e.type === (sensor ? 'sensorBegin' : 'contactBegin')
            );
            expect(starts.length).toBe(expected.split('1').length - 1);
            const observed = handles.map(({ a, b }) =>
              sensor
                ? getSensorOverlaps(w, a).includes(b)
                : getColliderContacts(w, a).some((pair) => pair.colliderB === b)
            );
            expect(observed.map(Number).join(''), row.name).toBe(expected);
          }
      },
      30000
    );

    it(
      'checks ' +
        dims +
        'D infinite and finite partners before CCD and contact hooks on ' +
        broadphase,
      () => {
        for (const advance of [step, wasm])
          for (const allowed of [false, true]) {
            const w = scene(broadphase);
            const wall = collider(w, 'static', 0, {
              shape: { type: dims === 2 ? 'halfSpace2d' : 'halfSpace', normal: v(-1) },
              activeCollisionTypes: allowed ? Pairs.DYNAMIC_FIXED : 0,
            });
            const bullet = collider(w, 'dynamic', -2, { activeCollisionTypes: 0 });
            const body = getCollider(w, bullet)!.body;
            setLinearVelocity(w, body, v(400));
            setBodySolverOptions(w, body, { ccdEnabled: true });
            expect(pointQuery(w, v(1))).toContain(wall);
            let calls = 0;
            stepContinuous(w, dt, {
              advance,
              onlyEnabled: true,
              preContinuous: () => {
                calls++;
                return true;
              },
            });
            expect(calls > 0).toBe(allowed);
            expect(getPosition(w, body)[0]).toBeCloseTo(allowed ? -0.5 : 2, 5);
            if (!allowed) expect(getLinearVelocity(w, body)[0]).toBe(400);
            setPosition(w, body, v(-2));
            setLinearVelocity(w, body, v(400));
            setBodySolverOptions(w, body, { softCcdPrediction: 4 });
            calls = 0;
            advance(w, dt, {
              filter: () => {
                calls++;
                return true;
              },
            });
            expect(calls > 0).toBe(allowed);
            expect(getPosition(w, body)[0]).toBeCloseTo(allowed ? -0.5 : 2, 5);
          }
      }
    );
  }

  it(
    'follows ' +
      dims +
      'D subscriptions on separation, removal and disabling, including a snapshot between steps',
    () => {
      for (const row of data.transitions)
        for (const advance of [step, wasm]) {
          const w = scene();
          const a = add(w, 'dynamic', 0, Pairs.DEFAULT, row.sensor, row.initial);
          const b = add(w, 'static', 0.8, Pairs.DEFAULT, false, 0);
          const body = getCollider(w, a)!.body;
          const tick = () => {
            advance(w, dt);
            return transitions(w);
          };
          const first = tick();
          if (row.sensor) expect(getSensorOverlaps(w, a)).toEqual([b]);
          else expect(getColliderContacts(w, a)).toHaveLength(1);
          const previous = w.solver.cache.size;
          setActiveEvents(w, a, 1 - row.initial);
          expect(w.solver.cache.size).toBe(previous);
          const state = snapshot(w);
          const run = () => {
            const target = row.action.includes('Other') ? b : a;
            function change(enabled: boolean) {
              if (row.action === 'separate') setPosition(w, body, v(enabled ? 0 : -2));
              else if (row.action.endsWith('Body'))
                setBodyEnabled(w, getCollider(w, target)!.body, enabled);
              else setColliderEnabled(w, target, enabled);
            }
            if (row.action === 'remove') removeCollider(w, a);
            else change(false);
            const events = [first, tick()];
            if (row.action !== 'remove') {
              change(true);
              events.push(tick());
            }
            return events;
          };
          expect(run()).toEqual(row.events);
          const sum = checksum(w);
          restore(w, state);
          expect(run()).toEqual(row.events);
          expect(checksum(w)).toBe(sum);
        }
    }
  );

  it(
    'checks ' + dims + 'D pair edits immediately even before Rapier refreshes its broadphase pair',
    () => {
      for (const row of data.activation) {
        const w = scene();
        const a = add(w, 'dynamic', 0, 0, row.sensor, Events.COLLISION_EVENTS);
        const b = add(w, 'static', 0.8, 0, false, 0);
        const body = getCollider(w, a)!.body;
        const tick = (x: number) => {
          setPosition(w, body, v(x));
          step(w, dt);
          return transitions(w);
        };
        const events = [tick(0)];
        setActiveCollisionTypes(w, a, Pairs.EVERY_PAIR);
        events.push(tick(0.001));
        setActiveCollisionTypes(w, a, 0);
        events.push(tick(-2), tick(0));
        setActiveCollisionTypes(w, b, Pairs.EVERY_PAIR);
        events.push(tick(0.001), tick(-3), tick(0));
        expect(events.slice(0, 4)).toEqual(row.events.slice(0, 4));
        expect(events.slice(4)).toEqual([1, -1, 1]);
        expect(row.events.slice(4)).toEqual([0, 0, 1]);
      }
    }
  );

  it(
    'matches ' + dims + 'D per-collider force subscriptions, thresholds and final impact velocity',
    () => {
      for (const row of data.forces)
        for (const advance of [step, wasm]) {
          const w = scene();
          const a = collider(w, 'dynamic', 0, {
            massOverride: 1,
            activeEvents: row.ea,
            ...(row.ta !== null && { contactForceThreshold: row.ta }),
            hitSpeedThreshold: 1,
          });
          collider(w, 'static', 1, {
            activeEvents: row.eb,
            ...(row.tb !== null && { contactForceThreshold: row.tb }),
          });
          const body = getCollider(w, a)!.body;
          setLinearVelocity(w, body, v(2));
          advance(w, dt);
          const events = drainEvents(w);
          expect(events.filter((e) => e.type === 'contactBegin')).toHaveLength(row.event);
          expect(events.filter((e) => e.type === 'hit')).toHaveLength(1);
          const force = events.find((e) => e.type === 'contactForce');
          expect(force?.totalForceMagnitude ?? 0).toBeCloseTo(row.force, 7);
          expect(getLinearVelocity(w, body)[0]).toBeCloseTo(row.speed, 8);
        }
    }
  );

  it(
    'keeps ' +
      dims +
      'D legacy sensors and independent group gates, retesting after body-type changes',
    () => {
      const w = scene();
      const a = collider(w, 'static', 0, { sensor: true });
      const b = collider(w, 'static', 0.9);
      const body = getCollider(w, b)!.body;
      expect(querySensorOverlaps(w, a)).toEqual([b]);
      step(w, dt);
      expect(transitions(w)).toBe(1);
      setActiveCollisionTypes(w, a, Pairs.DEFAULT);
      expect(querySensorOverlaps(w, a)).toEqual([]);
      step(w, dt);
      expect(transitions(w)).toBe(-1);
      setActiveCollisionTypes(w, a, Pairs.ALL);
      expect(querySensorOverlaps(w, a, undefined, { includeJointExcluded: true })).toEqual([]);
      setActiveCollisionTypes(w, b, Pairs.FIXED_FIXED);
      expect(querySensorOverlaps(w, a)).toEqual([b]);
      setSensor(w, a, false);
      setActiveCollisionTypes(w, a, 0);
      step(w, dt);
      expect(transitions(w)).toBe(1);
      expect(getColliderContacts(w, a)[0]!.impulses).toEqual([]);
      setBodyType(w, body, 'kinematic-position');
      step(w, dt);
      expect(transitions(w)).toBe(-1);
      setActiveCollisionTypes(w, a, Pairs.KINEMATIC_FIXED);
      expect(findContacts(w)).toHaveLength(1);
      setSolverGroups(w, b, { membership: 0, filter: 0 });
      expect(findContacts(w)).toHaveLength(1);
      setCollisionGroups(w, a, { membership: 0, filter: 0 });
      expect(findContacts(w)).toHaveLength(0);
      setCollisionGroups(w, a, { membership: 1, filter: 1 });
      expect(findContacts(w)).toHaveLength(1);
      setActiveCollisionTypes(w, a, undefined);
      setActiveCollisionTypes(w, b, undefined);
      expect(findContacts(w)).toHaveLength(0);
      setSensor(w, a, true);
      expect(querySensorOverlaps(w, a)).toEqual([b]);
    }
  );

  it(
    'invalidates ' + dims + 'D active-pair caches, wakes supports and rejects bad masks atomically',
    () => {
      const w = scene();
      const a = add(w, 'dynamic', 0, 0, false, 0);
      const b = add(w, 'static', 0.9, Pairs.DYNAMIC_FIXED, false, 0);
      const body = getCollider(w, a)!.body;
      step(w, dt);
      expect(w.solver.cache.size).toBe(1);
      expect(w.solver.manifolds?.size).toBe(1);
      sleepBody(w, body);
      const sum = checksum(w);
      for (const mask of [-1, 0.1, Infinity, 65535, 16, 2 ** 32 + 1]) {
        expect(() => setActiveCollisionTypes(w, b, mask)).toThrow(/activeCollisionTypes/);
        expect(() =>
          addCollider(w, body, { density: 1, shape, activeCollisionTypes: mask })
        ).toThrow();
      }
      for (const mask of [4, -1, 0.5, NaN]) {
        expect(() => setActiveEvents(w, a, mask)).toThrow(/activeEvents/);
        expect(() => addCollider(w, body, { density: 1, shape, activeEvents: mask })).toThrow();
      }
      expect(checksum(w)).toBe(sum);
      setActiveCollisionTypes(w, b, 0);
      expect(isSleeping(w, body)).toBe(false);
      expect(w.solver.cache.size).toBe(0);
      expect(w.solver.manifolds?.size).toBe(0);
      expect(findContacts(w)).toHaveLength(0);
      step(w, dt);
      sleepBody(w, body);
      setActiveCollisionTypes(w, b, Pairs.DYNAMIC_FIXED);
      expect(isSleeping(w, body)).toBe(false);
      setColliderShape(w, b, shape);
      expect(getCollider(w, b)!.activeCollisionTypes).toBe(Pairs.DYNAMIC_FIXED);
      expect(getCollider(w, b)!.activeEvents).toBe(0);
      setActiveEvents(w, a, undefined);
      setActiveEvents(w, b, undefined);
      step(w, dt);
      expect(transitions(w)).toBe(1);
    }
  );
}

it('combines subscriptions on worker detection and solving without losing prescribed contacts', async () => {
  const workers = Array.from(
    { length: 2 },
    () => new Worker(new URL('./fixtures/island-worker.ts', import.meta.url))
  );
  try {
    for (const dims of [2, 3] as const) {
      const w = createWorld({
        dims,
        gravity: [0, 0, 0].slice(0, dims),
        solver: { broadphase: 'tree' },
      });
      const shape: ShapeDescriptor = { type: dims === 2 ? 'circle' : 'sphere', radius: 0.5 };
      for (let i = 0; i < 12; i++) {
        const pos = (x: number) => [x + i * 4, 0, 0].slice(0, dims);
        const moving = i % 3 === 0;
        const parent = addBody(w, {
          type: moving ? 'dynamic' : i % 3 === 1 ? 'static' : 'kinematic-velocity',
          position: pos(0),
          ...(moving && { linearVelocity: [2, 0, 0].slice(0, dims) }),
        });
        addCollider(w, parent, {
          shape,
          density: 1,
          activeEvents: Events.NONE,
          activeCollisionTypes: Pairs.NONE,
        });
        const partner = addBody(w, { type: 'static', position: pos(1) });
        addCollider(w, partner, {
          shape,
          density: 1,
          activeEvents: i % 2 ? Events.COLLISION_EVENTS : Events.ALL,
          activeCollisionTypes: i === 11 ? Pairs.NONE : Pairs.EVERY_PAIR,
        });
      }
      const triggers = [Events.NONE, Events.COLLISION_EVENTS].map((activeEvents, i) => {
        const position = [52 + 4 * i, 0, 0].slice(0, dims);
        const sensor = addBody(w, { type: 'static', position });
        const visitor = addBody(w, { type: 'dynamic', position });
        addCollider(w, visitor, { shape, density: 1, activeEvents: Events.NONE });
        return {
          visitor,
          handle: addCollider(w, sensor, { shape, density: 1, sensor: true, activeEvents }),
        };
      });
      const serial = structuredClone(w);
      const parallel = createParallelStepper(workers, { wasm: dims === 3, minPairs: 1 });
      const report = await parallel(w, dt);
      (dims === 3 ? wasm : step)(serial, dt);
      expect(report.collisionJobs).toBeGreaterThan(0);
      expect(report.jobs).toBeGreaterThan(0);
      expect(checksum(w)).toBe(checksum(serial));
      expect(w.solver.touching.size).toBe(13);
      expect(w.events.filter((e) => e.type === 'contactBegin')).toHaveLength(11);
      expect(w.events.filter((e) => e.type === 'contactForce')).toHaveLength(2);
      expect(w.events.filter((e) => e.type === 'sensorBegin')).toHaveLength(1);
      // Switch subscribers while both sensors are still occupied. End only
      // the announced pair, then use current flags on reactivation.
      for (const enabled of [false, true]) {
        for (const copy of [w, serial]) {
          drainEvents(copy);
          for (const [i, { visitor, handle }] of triggers.entries()) {
            setActiveEvents(copy, handle, i ? Events.NONE : Events.COLLISION_EVENTS);
            setBodyEnabled(copy, visitor, enabled);
          }
        }
        const next = await parallel(w, dt);
        expect(next.collisionJobs).toBeGreaterThan(0);
        (dims === 3 ? wasm : step)(serial, dt);
        expect(checksum(w)).toEqual(checksum(serial));
        expect(w.events.filter((e) => e.type.startsWith('sensor'))).toEqual([
          expect.objectContaining({
            type: enabled ? 'sensorBegin' : 'sensorEnd',
            colliderB: triggers[enabled ? 0 : 1]!.handle,
          }),
        ]);
      }
    }
  } finally {
    await Promise.all(workers.map((w) => w.terminate()));
  }
}, 30000);

it('retains masks across JSON, YAML, body edits and scenario checkpoints', () => {
  const scene = createScenario({
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [
      {
        id: 'station',
        body: { type: 'static' },
        colliders: [
          {
            shape: { type: 'rectangle', halfExtents: [1, 0.2] },
            density: 1,
            activeCollisionTypes: Pairs.KINEMATIC_FIXED,
            activeEvents: Events.COLLISION_EVENTS,
          },
        ],
      },
      {
        id: 'fork',
        body: { type: 'kinematic-position' },
        colliders: [
          {
            shape: { type: 'circle', radius: 0.5 },
            density: 1,
            activeCollisionTypes: Pairs.NONE,
            activeEvents: Events.NONE,
          },
        ],
      },
    ],
    instances: [
      { id: 'port', asset: 'station' },
      { id: 'truck', asset: 'fork', position: [0, 0.55] },
    ],
  });
  for (const format of ['json', 'yaml'] as const) {
    const copy = loadScenario(serializeScenario(scene.scenario, format), format);
    expect(checksum(copy.world)).toBe(checksum(scene.world));
    step(copy.world, dt);
    expect(transitions(copy.world)).toBe(1);
    const [a] = copy.world.colliders.byHandle.keys();
    setActiveEvents(copy.world, a!, Events.NONE);
    const restored = restoreScenario(snapshotScenario(copy));
    expect(checksum(restored.world)).toBe(checksum(copy.world));
    setBodyType(restored.world, restored.bodies.get('truck')!, 'static');
    step(restored.world, dt);
    expect(transitions(restored.world)).toBe(0);
    expect(restored.world.solver.touching.size).toBe(0);
  }
});

it('retains settings on owned geometry and protects shared voxel faces across edits', () => {
  const w = createWorld({ dims: 2 });
  const body = addBody(w, { type: 'static' });
  const settings = {
    activeEvents: Events.COLLISION_EVENTS,
    activeCollisionTypes: Pairs.KINEMATIC_FIXED,
  };
  const chain = addChain(
    w,
    body,
    [
      [2, 0],
      [0, 0],
    ],
    settings
  );
  setChainVertices(w, chain, [
    [3, 0],
    [2, 0],
    [0, 0],
  ]);
  for (const h of getChainSegments(w, chain)) expect(getCollider(w, h)).toMatchObject(settings);

  const a = addVoxelGrid(w, body, [[0, 0]], [1, 1], settings);
  const b = addVoxelGrid(w, body, [[1, 0]], [1, 1], {
    ...settings,
    activeCollisionTypes: Pairs.NONE,
  });
  expect(() => combineVoxelStates(w, a, b)).toThrow(/matching interaction settings/);
  setVoxelGridSettings(w, b, settings);
  combineVoxelStates(w, a, b);
  const h = getVoxelColliders(w, b)[0]!;
  expect(getCollider(w, h)).toMatchObject(settings);
  const before = checksum(w);
  expect(() => setActiveEvents(w, h, Events.ALL)).toThrow(/parent voxel/);
  expect(() => setVoxelGridSettings(w, b, { activeCollisionTypes: Pairs.ALL })).toThrow(
    /matching interaction settings/
  );
  expect(checksum(w)).toEqual(before);
});
