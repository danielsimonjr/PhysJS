import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  addColliders,
  checksum,
  colliderAabb,
  createParallelStepper,
  createQueryIndex,
  createScenario,
  createWorld,
  debugDraw,
  drainEvents,
  findContacts,
  getCollider,
  getLinearVelocity,
  getPosition,
  isSleeping,
  loadScenario,
  overlap,
  pointQuery,
  projectPoint,
  queryAabb,
  raycast,
  removeCollider,
  restore,
  serializeScenario,
  setBodyType,
  setColliderEnabled,
  setColliderShape,
  setGravity,
  setKinematicTarget,
  setLinearVelocity,
  setPosition,
  shapeCast,
  sleepBody,
  snapshot,
  step,
  stepContinuous,
  runPhysicsJob,
  type SolverWorker,
  type ShapeDescriptor,
} from '../src/index';
import measured from './fixtures/rapier-half-space.json';

for (const native of measured) {
  const dims = native.dims as 2 | 3;
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const axis = (x: number, y: number) => (dims === 2 ? v(x, y) : v(0, x, y));
  const half = (normal = v(0, 1)): ShapeDescriptor => ({
    type: dims === 2 ? 'halfSpace2d' : 'halfSpace',
    normal,
  });
  const ball: ShapeDescriptor = { type: dims === 2 ? 'circle' : 'sphere', radius: 0.25 };
  const box: ShapeDescriptor = {
    type: dims === 2 ? 'rectangle' : 'box',
    halfExtents: v(1, 0.5, 0.5),
  };
  const rotation = (angle: number) =>
    dims === 2 ? [angle] : [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)];
  const spin = (angle: number) => (dims === 2 ? [angle] : [0, 0, angle]);

  it(`matches Rapier ${dims}D ${native.version} rays, casts, projections and contact on a sloped plane`, () => {
    const w = createWorld({ dims });
    const floor = addCollider(w, addBody(w, { type: 'static' }), {
      shape: half(axis(3, 4)),
      density: 1,
    });
    const origin = axis(1.2, 1.6),
      delta = axis(-2.4, -3.2);
    const index = createQueryIndex(w);
    const ray = raycast(w, origin, delta)!;
    const cast = shapeCast(w, ball, origin, delta)!;
    expect(index.raycast(origin, delta)).toEqual(ray);
    expect(index.shapeCast(ball, origin, delta)).toEqual(cast);
    expect(ray.distance / 4).toBeCloseTo(native.rayFraction, 7);
    expect(cast.fraction).toBeCloseTo(native.castFraction, 7);
    expect(cast.collider).toBe(floor);
    const outside = projectPoint(w, axis(2, 1))!;
    expect(index.projectPoint(axis(2, 1))).toEqual(outside);
    expect(outside.distance).toBeCloseTo(2, 9);
    expect(outside.inside).toBe(false);
    for (let i = 0; i < dims; i++) {
      expect(ray.normal[i]).toBeCloseTo(native.normal[i]!, 6);
      expect(cast.normal[i]).toBeCloseTo(native.normal[i]!, 6);
      expect(outside.point[i]).toBeCloseTo(native.projection[i]!, 6);
    }
    const inside = axis(-2, -1);
    expect(index.pointQuery(inside)).toEqual([floor]);
    expect(index.projectPoint(inside)!.point.slice(0, dims)).toEqual(inside);
    expect(pointQuery(w, axis(2, 1))).toEqual([]);
    expect(index.raycast(inside, axis(1, 0))!.distance).toBe(0);
    expect(index.raycast(inside, axis(1, 0))!.normal.slice(0, dims)).toEqual(axis(-1, 0));
    expect(native.interiorRayNormal.every((x) => x === 0)).toBe(true);
    expect(index.raycast(origin, axis(4, -3), 1)).toBeUndefined();
    expect(index.queryAabb(axis(1, 1), axis(2, 2))).toEqual([]);
    expect(queryAabb(w, axis(-2, -2), axis(-1, -1))).toEqual([floor]);
    const b = addBody(w, { type: 'dynamic', position: axis(0.12, 0.16) });
    addCollider(w, b, { shape: ball, density: 1 });
    const m = findContacts(w)[0]!;
    expect(m.points[0]!.depth).toBeCloseTo(-native.separation, 7);
    for (let i = 0; i < dims; i++) expect(m.normal[i]).toBeCloseTo(native.normal[i]!, 6);
  });

  for (const broadphase of ['sweep', 'tree'] as const) {
    it(`keeps ${dims}D half-space contacts unbounded across ${broadphase}, geometry edits and replay`, () => {
      const w = createWorld({
        dims,
        gravity: v(0, 0),
        solver: { broadphase, recycleContacts: true },
      });
      const fixed = addBody(w, { type: 'static' });
      const h = addCollider(w, fixed, { shape: box, density: 1 });
      const far = 1e8;
      const moving = addBody(w, { type: 'dynamic', position: v(far, 0.4, -far) });
      addCollider(w, moving, { shape: box, density: 1 });
      const index = createQueryIndex(w);
      expect(findContacts(w)).toHaveLength(0);
      sleepBody(w, moving);
      setColliderShape(w, h, half(v(0, 1e-250)));
      expect(isSleeping(w, moving)).toBe(false);
      const record = getCollider(w, h)!;
      expect(record.mass).toBe(0);
      expect(record.contributesMass).toBe(false);
      expect(colliderAabb(w, record).min[0]).toBe(-Infinity);
      expect(colliderAabb(w, record).max[1]).toBe(0);
      expect(index.pointQuery(v(far, -1, -far))).toEqual([]);
      index.refresh();
      expect(index.pointQuery(v(far, -1, -far))).toEqual([h]);
      const m = findContacts(w)[0]!;
      expect(m.points).toHaveLength(dims === 2 ? 2 : 4);
      for (const p of m.points) {
        expect(p.position[1]).toBeCloseTo(-0.05, 9);
        expect(p.depth).toBeCloseTo(0.1, 9);
      }
      step(w, 0.01);
      drainEvents(w);
      const saved = snapshot(w);
      const run = () => {
        setColliderEnabled(w, h, false);
        expect(findContacts(w)).toHaveLength(0);
        step(w, 0.01);
        expect(drainEvents(w).map((e) => e.type)).toContain('contactEnd');
        setColliderEnabled(w, h, true);
        setPosition(w, moving, v(far, 0.4, -far));
        expect(findContacts(w)).toHaveLength(1);
        setColliderShape(w, h, box);
        expect(findContacts(w)).toHaveLength(0);
        return checksum(w);
      };
      const after = run();
      restore(w, saved);
      expect(run()).toBe(after);
    });

    it(`resolves a ${dims}D high-speed impact at first touch on ${broadphase} and compares Rapier rest height`, () => {
      const w = createWorld({ dims, gravity: v(0, 0), solver: { broadphase } });
      const fixed = addBody(w, { type: 'static' });
      const projectile = addBody(w, {
        type: 'dynamic',
        position: v(0, 2),
        linearVelocity: v(0, -120),
      });
      if (broadphase === 'tree') addCollider(w, fixed, { shape: half(), density: 1 });
      addCollider(w, projectile, { shape: ball, density: 1 });
      if (broadphase === 'sweep') addCollider(w, fixed, { shape: half(), density: 1 });
      const saved = snapshot(w);
      expect(() => stepContinuous(w, 1 / 30, { maxSubsteps: 1 })).toThrow();
      expect(snapshot(w)).toEqual(saved);
      expect(stepContinuous(w, 1 / 30)).toBe(2);
      expect(getPosition(w, projectile)[1]).toBeCloseTo(0.25, 6);
      expect(getLinearVelocity(w, projectile)[1]).toBeCloseTo(0, 6);
      // The pinned engine passed through the plane on the first CCD step.
      expect(native.ccd[0]).toEqual([-2, -120]);
      setGravity(w, v(0, -10));
      setPosition(w, projectile, v(0, 1));
      setLinearVelocity(w, projectile, v(0, 0));
      for (let i = 0; i < 240; i++) step(w, 1 / 120);
      expect(Math.abs(getPosition(w, projectile)[1]! - native.settledY)).toBeLessThan(0.002);
    });
  }

  it(`supports ${dims}D rigid casts in either direction, with rotating finite and infinite probes`, () => {
    const w = createWorld({ dims, gravity: v(0, 0) });
    const fixed = addBody(w, { type: 'static' });
    const h = addCollider(w, fixed, { shape: half(), density: 1 });
    const origin = v(0, 0.95),
      zero = v(0, 0);
    const sweep = shapeCast(w, box, origin, zero, { angularDisplacement: spin(Math.PI / 2) })!;
    const t = (sweep.fraction * Math.PI) / 2;
    expect(Math.sin(t) + 0.5 * Math.cos(t)).toBeCloseTo(0.95, 7);
    expect(shapeCast(w, ball, v(0, 0.2), v(0, 1), { slide: true })).toBeUndefined();
    const target = addBody(w, { type: 'static', position: v(2, 1) });
    const id = addCollider(w, target, { shape: ball, density: 1 });
    const index = createQueryIndex(w);
    const options = { excludeCollider: h, angularDisplacement: spin(Math.PI / 2) };
    const hit = index.shapeCast(half(), zero, zero, options)!;
    expect(hit.collider).toBe(id);
    const angle = (hit.fraction * Math.PI) / 2;
    expect(Math.cos(angle) - 2 * Math.sin(angle)).toBeCloseTo(0.25, 7);
    expect(shapeCast(w, half(), zero, v(0, 2), { excludeCollider: h })!.fraction).toBeCloseTo(
      0.375,
      8
    );
    expect(() => index.shapeCast(half(v(0, -1)), v(0, 5), v(0, 1))).toThrow(/half-space/);
    expect(index.overlap(half(v(0, -1)), v(0, 1))).toEqual([id]);
    expect(overlap(w, half(v(0, -1)), zero)).toEqual([h, id]);
    expect(index.overlap(half(v(1, 0)), zero)).toEqual([h]);
    expect(findContacts(w)).toHaveLength(0);
  });

  it(`handles offset, rotated and moving ${dims}D kinematic planes without a finite support radius`, () => {
    const w = createWorld({ dims, gravity: v(0, 0), solver: { broadphase: 'tree' } });
    const k = addBody(w, { type: 'kinematic-position', position: v(1, 0) });
    const h = addCollider(w, k, {
      shape: half(v(1, 0)),
      offset: v(0, -1),
      rotation: rotation(Math.PI / 2),
      density: 1,
    });
    expect(raycast(w, v(5, 1), v(0, -1))!.distance).toBeCloseTo(2, 10);
    const b = addBody(w, { type: 'dynamic', position: v(3, 0) });
    addCollider(w, b, { shape: ball, density: 1 });
    setKinematicTarget(w, k, v(1, 0), rotation(Math.PI / 3));
    expect(stepContinuous(w, 0.1)).toBeGreaterThan(1);
    expect(getLinearVelocity(w, b)[1]!).toBeGreaterThan(0);
    expect(getCollider(w, h)!.body).toBe(k);
    const lines: number[][] = [];
    debugDraw(w, {
      line(_h, a, b) {
        if (_h === h) lines.push([...a], [...b]);
      },
    });
    expect(lines.length).toBeGreaterThan(2);
    expect(lines.flat().every(Number.isFinite)).toBe(true);
  });

  it(`rejects malformed ${dims}D normals, mass contribution and dynamic assignments atomically`, () => {
    const w = createWorld({ dims });
    const b = addBody(w, { type: 'dynamic', mass: 2 });
    const f = addBody(w, { type: 'static' });
    const h = addCollider(w, b, { shape: ball, density: 1 });
    const floor = addCollider(w, f, { shape: half(), density: 1 });
    const before = snapshot(w);
    for (const bad of [
      () => addCollider(w, f, { shape: half(v(0, 0)), density: 1 }),
      () => addCollider(w, f, { shape: half(v(Infinity, 1)), density: 1 }),
      () => addCollider(w, f, { shape: half([1]), density: 1 }),
      () => addCollider(w, f, { shape: half(), density: 1, contributesMass: true }),
      () =>
        addColliders(w, b, [
          { shape: box, density: 1 },
          { shape: half(), density: 1 },
        ]),
      () => setColliderShape(w, h, half()),
      () => setBodyType(w, f, 'dynamic'),
    ]) {
      expect(bad).toThrow();
      expect(snapshot(w)).toEqual(before);
    }
    removeCollider(w, floor);
    setBodyType(w, f, 'dynamic');
  });
}

it('round trips both descriptors in JSON and YAML while keeping unbounded coordinates out of the document', () => {
  const source = readFileSync(new URL('../../examples/half-space.yaml', import.meta.url), 'utf8');
  const scene = loadScenario(source, 'yaml');
  const initial = checksum(scene.world);
  const planar = createScenario({
    version: 1,
    world: { dims: 2 },
    assets: [
      {
        id: 'plane',
        body: { type: 'static' },
        colliders: [
          {
            shape: { type: 'halfSpace2d', normal: new Float64Array([0, -1]) },
            density: 1,
            offset: [0, 2],
          },
        ],
      },
    ],
    instances: [{ id: 'roof', asset: 'plane' }],
  });
  for (const test of [scene, planar])
    for (const format of ['json', 'yaml'] as const) {
      const text = serializeScenario(test.scenario, format);
      expect(text).not.toContain('Infinity');
      expect(checksum(loadScenario(text, format).world)).toBe(checksum(test.world));
    }
  expect(raycast(planar.world, [400, 0], [0, 1])!.distance).toBeCloseTo(2, 10);
  for (let i = 0; i < 180; i++) step(scene.world, 1 / 120);
  for (const id of ['near', 'far'])
    expect(getPosition(scene.world, scene.bodies.get(id)!)[1]).toBeCloseTo(-0.5, 2);
  expect(checksum(loadScenario(source, 'yaml').world)).toBe(initial);
});

it('culls oblique half-space pairs by signed distance and honors masks, sensors and filters', () => {
  for (const broadphase of ['sweep', 'tree'] as const) {
    const w = createWorld({ dims: 2, gravity: [0, 0], solver: { broadphase } });
    const plane = { type: 'halfSpace2d', normal: [1, 1] } as const;
    const f = addCollider(w, addBody(w, { type: 'static' }), {
      shape: plane,
      density: 1,
      sensor: true,
      collisionGroups: { membership: 1, filter: 2 },
    });
    addCollider(w, addBody(w, { type: 'static' }), { shape: plane, density: 1 });
    const good = addBody(w, { type: 'static', position: [4, -3] });
    addCollider(w, good, {
      shape: { type: 'circle', radius: 0.25 },
      density: 1,
      collisionGroups: { membership: 2, filter: 1 },
    });
    addCollider(w, addBody(w, { type: 'static', position: [-20, -20] }), {
      shape: { type: 'circle', radius: 0.25 },
      density: 1,
      collisionGroups: { membership: 4, filter: 1 },
    });
    const counts: number[] = [];
    const profile = () => step(w, 0.01, { profile: (p) => counts.push(p.candidatePairs) });
    profile();
    setPosition(w, good, [4, -4.1]);
    profile();
    expect(counts).toEqual([0, 1]);
    expect(drainEvents(w).map((e) => e.type)).toEqual(['sensorBegin']);
    expect(findContacts(w)[0]!.colliderA).toBe(f);
    const index = createQueryIndex(w);
    expect(
      index.pointQuery([-10, 0], { groups: { membership: 2, filter: 1 }, excludeSensors: true })
    ).not.toContain(f);
    setPosition(w, good, [4, 0]);
    profile();
    expect(drainEvents(w).map((e) => e.type)).toEqual(['sensorEnd']);
  }
});

it('matches serial collision and constraint jobs and rejects impossible replies for unbounded partners', async () => {
  function worker(corrupt: boolean): SolverWorker {
    const listeners = new Set<(e: { data: unknown }) => void>();
    return {
      postMessage(job) {
        const data = runPhysicsJob(structuredClone(job));
        if (corrupt && 'pairs' in job) data.values[4] = 1e80;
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
  const good = createParallelStepper([worker(false), worker(false)], { minPairs: 1 });
  const bad = createParallelStepper([worker(true), worker(false)], { minPairs: 1 });
  for (const dims of [2, 3] as const) {
    const w = createWorld({ dims, solver: { broadphase: 'tree' } });
    const normal = [0, 1, 0].slice(0, dims);
    addCollider(w, addBody(w, { type: 'static' }), {
      density: 1,
      shape: { type: dims === 2 ? 'halfSpace2d' : 'halfSpace', normal },
    });
    for (const x of [-1e8, 1e8])
      addCollider(w, addBody(w, { type: 'dynamic', position: [x, 0.2, 0].slice(0, dims) }), {
        density: 1,
        shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.25 },
      });
    const saved = checksum(w);
    await expect(bad(w, 0.01)).rejects.toThrow(/contact point/);
    expect(checksum(w)).toBe(saved);
    const serial = structuredClone(w);
    step(serial, 0.01);
    const report = await good(w, 0.01);
    expect(report.collisionJobs).toBe(2);
    expect(report.jobs).toBe(2);
    expect(checksum(w)).toBe(checksum(serial));
  }
});

it('wakes sleeping bodies on installation and re-enabling of a stationary infinite support', () => {
  const w = createWorld({ dims: 3 });
  const b = addBody(w, { type: 'dynamic', position: [-1e6, 0.1, 0] });
  addCollider(w, b, { shape: { type: 'sphere', radius: 0.25 }, density: 1 });
  sleepBody(w, b);
  const h = addCollider(w, addBody(w, { type: 'static' }), {
    shape: { type: 'halfSpace', normal: [0, 1, 0] },
    density: 1,
  });
  expect(isSleeping(w, b)).toBe(false);
  setColliderEnabled(w, h, false);
  sleepBody(w, b);
  setColliderEnabled(w, h, true);
  expect(isSleeping(w, b)).toBe(false);
});
