import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  checksum,
  colliderAabb,
  createParallelStepper,
  createQueryIndex,
  createScenario,
  createWorld,
  drainEvents,
  findContacts,
  getChainSegments,
  getCollider,
  getColliderContactSkin,
  getLinearVelocity,
  getMass,
  getPosition,
  getScenarioChain,
  isSleeping,
  loadScenario,
  overlap,
  projectPoint,
  raycast,
  removeCollider,
  restore,
  runPhysicsJob,
  serializeScenario,
  setColliderContactSkin,
  setColliderShape,
  setPosition,
  setSensor,
  shapeCast,
  sleepBody,
  snapshot,
  spliceChainVertices,
  step,
  stepContinuous,
  type ShapeDescriptor,
  type SolverWorker,
} from '../src/index';
import measured from './fixtures/rapier-contact-skin.json';

for (const r of measured) {
  const dims = r.dims as 2 | 3;
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const ball: ShapeDescriptor = { type: dims === 2 ? 'circle' : 'sphere', radius: 0.25 };
  const floor: ShapeDescriptor = r.plane
    ? { type: dims === 2 ? 'halfSpace2d' : 'halfSpace', normal: v(0, 1) }
    : { type: dims === 2 ? 'rectangle' : 'box', halfExtents: v(4, 0.25, 4) };
  const support = { shape: floor, density: 1, contactSkin: 0.1, offset: v(0, r.plane ? 0 : -0.25) };
  const marble = { shape: ball, density: 1, contactSkin: 0.05 };
  const label = dims + 'D ' + floor.type;

  it(
    'matches Rapier ' +
      r.version +
      ' physical gaps and geometric ' +
      label +
      ' queries and sensors',
    () => {
      const w = createWorld({ dims, gravity: v(0, 0) });
      const h = addCollider(w, addBody(w, { type: 'static' }), support);
      const index = createQueryIndex(w);
      const from = v(0, 2),
        delta = v(0, -4);
      expect(colliderAabb(w, getCollider(w, h)!).max[1]).toBe(0);
      expect(raycast(w, from, delta)!.distance / 4).toBeCloseTo(r.rayFraction, 7);
      expect(shapeCast(w, ball, from, delta)!.fraction).toBeCloseTo(r.castFraction, 5);
      expect(index.shapeCast(ball, from, delta, { skin: 0.2 })!.fraction).toBeCloseTo(
        (2 - 0.25 - 0.2) / 4,
        6
      );
      expect(overlap(w, ball, v(0, 0.35))).toEqual([]);
      expect(projectPoint(w, v(0, 0.1))!.distance).toBeCloseTo(r.queryDistance, 6);
      const b = addBody(w, { type: 'dynamic', position: v(0, 0.35) });
      const sphere = addCollider(w, b, marble);
      const p = findContacts(w)[0]!.points[0]!;
      expect(p.depth).toBeCloseTo(-r.solverDistance, 6);
      expect(0.15 - p.depth).toBeCloseTo(r.geometricDistance, 6);
      expect(p.position[1]).toBeCloseTo(0.05, 7);
      setSensor(w, sphere, true);
      expect(findContacts(w).length > 0).toBe(r.sensorGap);
      setPosition(w, b, v(0, 0.2));
      expect(findContacts(w).length > 0).toBe(r.sensorOverlap);
      expect(findContacts(w)[0]!.points[0]!.depth).toBeCloseTo(0.05, 6);
      step(w, 0.01);
      expect(drainEvents(w).map((e) => e.type)).toEqual(['sensorBegin']);
      expect(getLinearVelocity(w, b)[1]).toBe(0);
    }
  );

  it('settles a ' + label + ' support within 2 mm of the pinned Rapier ball height', () => {
    const w = createWorld({ dims, gravity: v(0, -10) });
    addCollider(w, addBody(w, { type: 'static' }), support);
    const b = addBody(w, { type: 'dynamic', position: v(0, 1) });
    addCollider(w, b, marble);
    for (let i = 0; i < 240; i++) step(w, 1 / 120);
    expect(Math.abs(getPosition(w, b)[1]! - r.settledY)).toBeLessThan(0.002);
  });

  for (const broadphase of ['sweep', 'tree'] as const) {
    it(
      'applies the ' +
        label +
        ' stand-off on ' +
        broadphase +
        ' CCD, even with separated end poses',
      () => {
        for (const speed of [120, 49.5]) {
          const w = createWorld({ dims, gravity: v(0, 0), solver: { broadphase } });
          const fixed = addBody(w, { type: 'static' });
          const b = addBody(w, {
            type: 'dynamic',
            position: v(0, 2),
            linearVelocity: v(0, -speed),
          });
          if (broadphase === 'sweep') addCollider(w, fixed, support);
          addCollider(w, b, marble);
          if (broadphase === 'tree') addCollider(w, fixed, support);
          const saved = snapshot(w);
          expect(() => stepContinuous(w, 1 / 30, { maxSubsteps: 1 })).toThrow(/budget/);
          expect(snapshot(w)).toEqual(saved);
          expect(stepContinuous(w, 1 / 30)).toBe(2);
          expect(getPosition(w, b)[1]).toBeCloseTo(0.4, 6);
          expect(getLinearVelocity(w, b)[1]).toBeCloseTo(0, 6);
        }
        // The pinned first 120 m/s step missed the plane or stopped at the bare box.
        expect(r.ccdY).toBeCloseTo(r.plane ? -2 : 0.245, 6);
      }
    );

    it(
      'retains the ' +
        label +
        ' clipped patch and treats the ' +
        broadphase +
        ' margin as additional clearance',
      () => {
        const w = createWorld({ dims, gravity: v(0, 0), solver: { broadphase } });
        addCollider(w, addBody(w, { type: 'static' }), support);
        const b = addBody(w, { type: 'dynamic', position: v(0, 0.66) });
        addCollider(w, b, {
          shape: { type: dims === 2 ? 'rectangle' : 'box', halfExtents: v(0.5, 0.5, 0.5) },
          density: 1,
          contactSkin: 0.05,
        });
        expect(findContacts(w)).toEqual([]);
        const speculative = findContacts(w, { margin: 0.02 })[0]!.points;
        expect(speculative).toHaveLength(dims === 2 ? 2 : 4);
        for (const p of speculative) expect(p.depth).toBeCloseTo(-0.01, 8);
        step(w, 0.01);
        expect(drainEvents(w)).toEqual([]);
        setPosition(w, b, v(0, 0.65));
        for (const p of findContacts(w)[0]!.points) expect(p.depth).toBe(0);
        step(w, 0.01);
        expect(drainEvents(w).map((e) => e.type)).toEqual(['contactBegin']);
      }
    );
  }

  it('catches a rotating ' + label + ' contact whose bare surfaces never meet', () => {
    const w = createWorld({ dims, gravity: v(0, 0), solver: { broadphase: 'tree' } });
    addCollider(w, addBody(w, { type: 'static' }), support);
    const rate = 5 * Math.PI;
    const b = addBody(w, {
      type: 'dynamic',
      position: v(0, 1.12),
      angularVelocity: dims === 2 ? [rate] : [0, 0, rate],
    });
    addCollider(w, b, {
      shape: { type: dims === 2 ? 'rectangle' : 'box', halfExtents: v(1, 0.05, 0.1) },
      density: 1,
      contactSkin: 0.05,
    });
    expect(stepContinuous(w, 0.1)).toBeGreaterThan(1);
    expect(getLinearVelocity(w, b)[1]!).toBeGreaterThan(0);
  });
}

const disk = { type: 'circle', radius: 0.25 } as const;
const slab = { type: 'rectangle', halfExtents: [1, 0.25] } as const;

it('invalidates only affected caches, wakes both old and new partners and replays the edit', () => {
  const w = createWorld({
    dims: 2,
    gravity: [0, -10],
    solver: { broadphase: 'tree', recycleContacts: true },
  });
  const [left] = [-2, 2].map((x) => {
    const ground = addCollider(w, addBody(w, { type: 'static', position: [x, -0.25] }), {
      shape: slab,
      density: 1,
      contactSkin: 0.1,
    });
    const b = addBody(w, { type: 'dynamic', position: [x, 0.4] });
    const h = addCollider(w, b, { shape: disk, density: 1, contactSkin: 0.05 });
    return { b, h, ground };
  });
  const { b, h, ground } = left!;
  const tick = () => {
    const counts: number[] = [];
    step(w, 0.01, { profile: (p) => counts.push(p.persistedPoints, p.recycledManifolds) });
    return counts;
  };
  expect(tick()).toEqual([0, 0]);
  expect(tick()).toEqual([2, 2]);
  expect(drainEvents(w).map((e) => e.type)).toEqual(['contactBegin', 'contactBegin']);
  const saved = snapshot(w);
  const run = () => {
    sleepBody(w, b);
    const asleep = checksum(w);
    setColliderContactSkin(w, ground, 0.1);
    expect(checksum(w)).toBe(asleep);
    setColliderContactSkin(w, ground, 0);
    expect(isSleeping(w, b)).toBe(false);
    expect(w.solver.cache.size).toBe(1);
    expect(w.solver.manifolds!.size).toBe(1);
    expect(tick()).toEqual([1, 1]);
    expect(drainEvents(w).map((e) => e.type)).toEqual(['sleep', 'wake', 'contactEnd']);
    sleepBody(w, b);
    setColliderContactSkin(w, ground, 0.1);
    expect(isSleeping(w, b)).toBe(false);
    expect(tick()).toEqual([1, 1]);
    expect(drainEvents(w).map((e) => e.type)).toEqual(['sleep', 'wake', 'contactBegin']);
    const mass = getMass(w, b);
    setColliderContactSkin(w, h, 0.06);
    expect(getMass(w, b)).toBe(mass);
    setColliderShape(w, h, { ...disk, radius: 0.3 });
    expect(getColliderContactSkin(w, h)).toBe(0.06);
    return checksum(w);
  };
  const after = run();
  restore(w, saved);
  expect(run()).toBe(after);
});

it('recomputes cached contacts across sensor toggles when only the other collider has a skin', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0], solver: { recycleContacts: true } });
  const h = addCollider(w, addBody(w, { type: 'static' }), {
    shape: { type: 'halfSpace2d', normal: [0, 1] },
    density: 1,
  });
  const b = addBody(w, { type: 'dynamic', position: [0, 0.26] });
  addCollider(w, b, { shape: disk, density: 1, contactSkin: 0.01 });
  const events = () => {
    step(w, 0.01);
    return drainEvents(w).map((e) => e.type);
  };
  expect(events()).toEqual(['contactBegin']);
  setSensor(w, h, true);
  expect(events()).toEqual(['contactEnd']);
  sleepBody(w, b);
  setSensor(w, h, false);
  expect(isSleeping(w, b)).toBe(false);
  expect(events()).toEqual(['sleep', 'wake', 'contactBegin']);
});

it('validates edits atomically and retains byte-compatible snapshots for zero skin', () => {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'dynamic' });
  const h = addCollider(w, b, { shape: disk, density: 1 });
  const initial = snapshot(w);
  expect(getColliderContactSkin(w, h)).toBe(0);
  for (const distance of [-0.1, NaN, Infinity, Number.MAX_VALUE, null as unknown as number]) {
    expect(() => setColliderContactSkin(w, h, distance)).toThrow(/contactSkin/);
    expect(() => addCollider(w, b, { shape: disk, density: 1, contactSkin: distance })).toThrow(
      /contactSkin/
    );
    expect(snapshot(w)).toEqual(initial);
  }
  setColliderContactSkin(w, h, 0.25);
  setColliderContactSkin(w, h, 0);
  expect(snapshot(w)).toEqual(initial);
  removeCollider(w, h);
  expect(() => getColliderContactSkin(w, h)).toThrow(/not a live collider in this world/);
  expect(() => setColliderContactSkin(w, h, 1)).toThrow(/not a live collider in this world/);
});

it('preserves skins in JSON and YAML and through edits to a one-sided shared seam', () => {
  const scene = createScenario({
    version: 1,
    world: { dims: 2 },
    assets: [
      {
        id: 'ground',
        body: { type: 'static' },
        chains: [
          {
            id: 'surface',
            vertices: [
              [4, 0],
              [0, 0],
              [-4, 0],
            ],
            contactSkin: 0.1,
          },
        ],
      },
      {
        id: 'ball',
        body: { type: 'dynamic' },
        colliders: [{ shape: disk, density: 1, contactSkin: 0.05 }],
      },
    ],
    instances: [
      { id: 'road', asset: 'ground' },
      { id: 'marble', asset: 'ball', position: [0, 0.35] },
    ],
  });
  for (const format of ['json', 'yaml'] as const) {
    const fresh = loadScenario(serializeScenario(scene.scenario, format), format);
    const { world: w } = fresh;
    expect(checksum(w)).toBe(checksum(scene.world));
    const chain = getScenarioChain(fresh, 'road', 'surface');
    spliceChainVertices(w, chain, 2, 0, [[-2, 0]]);
    for (const h of getChainSegments(w, chain)) expect(getColliderContactSkin(w, h)).toBe(0.1);
    const contacts = findContacts(w);
    expect(contacts).toHaveLength(1);
    expect(contacts[0]!.points[0]!.depth).toBeCloseTo(0.05, 8);
    setPosition(w, fresh.bodies.get('marble')!, [0, -0.35]);
    expect(findContacts(w)).toEqual([]);
  }
});

it('validates worker replies against geometric depth even for skins larger than the shapes', async () => {
  function worker(corrupt = false): SolverWorker {
    const listeners = new Set<(e: { data: unknown }) => void>();
    return {
      postMessage(job) {
        const data = runPhysicsJob(structuredClone(job));
        if (corrupt && 'pairs' in job) data.values[7] = 0;
        for (const fn of listeners) fn({ data });
      },
      addEventListener(_, fn) {
        listeners.add(fn);
      },
      removeEventListener(_, fn) {
        listeners.delete(fn);
      },
    };
  }
  const parallel = createParallelStepper([worker(), worker()], { minPairs: 1 });
  const corrupt = createParallelStepper([worker(true), worker()], { minPairs: 1 });
  for (const dims of [2, 3] as const) {
    const w = createWorld({ dims, solver: { broadphase: 'tree' } });
    const normal = [0, 1, 0].slice(0, dims);
    const plane = addCollider(w, addBody(w, { type: 'static' }), {
      shape: { type: dims === 2 ? 'halfSpace2d' : 'halfSpace', normal },
      density: 1,
      contactSkin: 4,
    });
    for (const x of [-1, 1]) {
      addCollider(w, addBody(w, { type: 'dynamic', position: [x, 0.3, 0].slice(0, dims) }), {
        shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.25 },
        density: 1,
        contactSkin: 0.05,
      });
    }
    const saved = checksum(w);
    await expect(corrupt(w, 0.01)).rejects.toThrow(/contact point/);
    expect(checksum(w)).toBe(saved);
    const serial = structuredClone(w);
    step(serial, 0.01);
    const result = await parallel(w, 0.01);
    expect(result.collisionJobs).toBe(2);
    expect(result.jobs).toBe(2);
    expect(checksum(w)).toBe(checksum(serial));
    for (const world of [w, serial]) setColliderContactSkin(world, plane, 0);
    step(serial, 0.01);
    await parallel(w, 0.01);
    expect(checksum(w)).toBe(checksum(serial));
  }
});

it('wakes a sleeper on adding a finite support with the skin on either partner', () => {
  for (const skin of [0, 0.1]) {
    const w = createWorld({ dims: 2 });
    const b = addBody(w, { type: 'dynamic', position: [0, 0.35] });
    addCollider(w, b, { shape: disk, density: 1, contactSkin: skin });
    sleepBody(w, b);
    addCollider(w, addBody(w, { type: 'static', position: [0, -0.25] }), {
      shape: slab,
      density: 1,
      contactSkin: 0.1 - skin,
    });
    expect(isSleeping(w, b)).toBe(false);
    expect(findContacts(w)[0]!.points[0]!.depth).toBe(0);
  }
});

it('transports the physical gap and geometric midpoint when a cached pair moves apart', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0], solver: { contactRecycleDistance: 0.01 } });
  addCollider(w, addBody(w, { type: 'static', position: [0, -0.25] }), {
    shape: slab,
    density: 1,
    contactSkin: 0.1,
  });
  const b = addBody(w, { type: 'dynamic', position: [0, 0.399] });
  addCollider(w, b, { shape: disk, density: 1, contactSkin: 0.05 });
  step(w, 0.01);
  setPosition(w, b, [0, 0.404]);
  const expected = findContacts(w, { margin: 0.02 })[0]!.points[0]!;
  const counts: number[] = [];
  step(w, 0.01, {
    profile: (p) => counts.push(p.recycledManifolds),
    postSolve: (p) => {
      expect(p.contact.points[0]!.depth).toBeCloseTo(expected.depth, 12);
      expect(p.position[1]).toBeCloseTo(expected.position[1], 12);
      counts.push(1);
    },
  });
  expect(counts).toEqual([1, 1]);
  expect(drainEvents(w).map((e) => e.type)).toEqual(['contactBegin', 'contactEnd']);
});
