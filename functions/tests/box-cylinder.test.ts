import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  applyForce,
  setBodyContactRecycling,
  setPosition,
  setAngularVelocity,
  addCollider,
  checksum,
  createWorld,
  createContactSimplexCache,
  createParallelStepper,
  createWasmStepper,
  findContacts,
  getAngularVelocity,
  getLinearVelocity,
  getMass,
  getPosition,
  getRotation,
  restore,
  runPhysicsJob,
  setBodySolverOptions,
  setLinearVelocity,
  snapshot,
  step,
  type SolverWorker,
  type SolvedContact,
  type World,
} from '../src/index';

const dt = 0.002;
const margin = 0.004;
const m = 0.001;
const profile = { boxCylinderMargin: m };
const detector = { ...profile, boxCylinderSearch: 'chrono10' } as const;
const solver = { contactMargin: margin, warmStart: false, iterations: 60 };
const gravity = [0, 0, 0];
const material = { friction: 0.4, restitution: 0, density: 1, contributesMass: false };
const wasm = createWasmStepper();
const distance = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((x, i) => x - b[i]!));

function stand(w: World, x: number, reversed = false, sensor = false, edge = false) {
  const box = addBody(w, { type: 'static', position: [x, 0, 0] });
  const wheel = addBody(w, {
    type: 'dynamic',
    mass: 25.76,
    position: [x + (edge ? 0.12 : 0), 0.058, 0.285],
    inertia: [0.618, 1.12, 0.618],
  });
  function base() {
    addCollider(w, box, { ...material, shape: { type: 'box', halfExtents: [0.1, 0.09, 0.03] } });
  }
  if (!reversed) base();
  addCollider(w, wheel, {
    ...material,
    sensor,
    shape: { type: 'cylinder', radius: 0.255, halfHeight: 0.0325 },
  });
  if (reversed) base();
  return wheel;
}

it('shrinks the two cores, holds support planes fixed and uses the radial corner normal in either pair order', () => {
  const dx = 0.02 + m,
    dz = 0.255 + m;
  const expected = Math.hypot(dx, dz);
  const gap = expected - 0.255 - m;
  for (const reversed of [false, true]) {
    const w = createWorld({ dims: 3, gravity, solver });
    const wheel = stand(w, 0, reversed, false, true);
    const mass = getMass(w, wheel);
    const q = findContacts(w, { margin, ...profile })[0]!;
    expect(q.points).toHaveLength(1);
    expect(-q.points[0]!.depth).toBeCloseTo(gap, 7);
    const sign = reversed ? -1 : 1;
    expect(distance(q.normal, [(sign * dx) / expected, 0, (sign * dz) / expected])).toBeLessThan(
      1e-4
    );
    expect(findContacts(w, { margin: gap - 1e-5, ...profile })).toHaveLength(0);
    expect(findContacts(w, { margin: gap + 1e-5, ...profile })).toHaveLength(1);
    expect(getMass(w, wheel)).toBe(mass);
  }
});

it('does not replace sensors or reuse nominal manifolds when the single witness is selected', () => {
  const w = createWorld({
    dims: 3,
    gravity,
    solver: { ...solver, broadphase: 'tree', recycleContacts: true },
  });
  const b = stand(w, 0);
  const s = stand(w, 1, false, true);
  const initial = checksum(w);
  const normal = findContacts(w, { margin });
  const simplexCache = createContactSimplexCache();
  const query = () => findContacts(w, { margin, simplexCache, ...profile });
  const selected = query();
  expect(query()).toEqual(selected);
  expect(normal.find((q) => q.bodyB === b)!.points).toHaveLength(2);
  expect(selected.find((q) => q.bodyB === b)!.points).toHaveLength(1);
  expect(selected.find((q) => q.bodyB === s)).toEqual(normal.find((q) => q.bodyB === s));
  expect(findContacts(w, { margin, boxCylinderMargin: 0 })).toEqual(normal);
  expect(checksum(w)).toBe(initial);
  for (const [options, count] of [
    [{}, 2],
    [profile, 1],
    [{}, 2],
  ] as const) {
    const found: number[] = [];
    step(w, dt, { nscContact: options, postSolve: (q) => found.push(q.position[1]!) });
    expect(found).toHaveLength(count);
  }
});

function localWorker(): SolverWorker {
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
it('uses the same support in workers, island substeps and restored Wasm steps', async () => {
  const w = createWorld({ dims: 3, gravity, solver });
  const b = stand(w, 0);
  stand(w, 1);
  setLinearVelocity(w, b, [1, -0.1, -0.7]);
  const j = structuredClone(w);
  const hooks = { nscContact: detector };
  const stats = await createParallelStepper([localWorker(), localWorker()], { minPairs: 1 })(
    j,
    dt,
    hooks
  );
  expect(stats.collisionJobs).toBeGreaterThan(0);
  const initial = snapshot(w);
  step(w, dt, hooks);
  expect(checksum(w)).toBe(checksum(j));
  restore(w, initial);
  wasm(w, dt, hooks);
  expect(checksum(w)).toBe(checksum(j));
  restore(w, initial);
  const separate = structuredClone(w);
  setBodySolverOptions(w, b, { additionalSolverIterations: 1 });
  step(w, dt, hooks);
  for (let i = 0; i < 2; i++) step(separate, dt / 2, hooks);
  for (const get of [getPosition, getRotation, getAngularVelocity, getLinearVelocity])
    expect(get(w, b)).toEqual(get(separate, b));
});

it('validates roller rounding on query and step before changing state', () => {
  const w = createWorld({ dims: 3, gravity, solver });
  stand(w, 0);
  const initial = checksum(w);
  for (const boxCylinderMargin of [-1, NaN, Infinity, 0.03, 0.04]) {
    expect(() => findContacts(w, { margin, boxCylinderMargin })).toThrow('boxCylinderMargin');
    expect(() => step(w, dt, { nscContact: { boxCylinderMargin } })).toThrow('boxCylinderMargin');
    expect(checksum(w)).toBe(initial);
  }
  expect(() => step(w, dt, { nscContact: { boxCylinderSearch: 'chrono10' } })).toThrow(
    'boxCylinderSearch'
  );
  expect(() => findContacts(w, { margin, boxCylinderSearch: 'chrono10' })).toThrow(
    'boxCylinderSearch'
  );
  expect(() =>
    findContacts(w, { margin, ...profile, boxCylinderSearch: 'other' as never })
  ).toThrow('boxCylinderSearch');
  expect(checksum(w)).toBe(initial);
  expect(() => findContacts(createWorld({ dims: 2 }), { margin, ...profile })).toThrow(
    'boxCylinderMargin'
  );
});

it('bounds sampled separation by the search margin, including edge contacts and reversed order', () => {
  for (const reversed of [false, true]) {
    const w = createWorld({ dims: 3, gravity, solver });
    stand(w, 0, reversed, false, true);
    const g = findContacts(w, { margin, ...profile })[0]!.points[0]!;
    for (const slack of [1e-6, 0.0001, 0.002]) {
      const range = slack - g.depth;
      const chosen = findContacts(w, { margin: range, ...detector })[0]!.points[0]!;
      expect(chosen.depth).toBeGreaterThanOrEqual(-range);
      expect(chosen.depth).toBeLessThanOrEqual(g.depth + 1e-7);
    }
  }
});

const cases = readFileSync(new URL('./fixtures/chrono-box-cylinder.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((row) => row.split(',').map(Number));

it('checks the native box and roller sweep across margins, rim approaches and guide offsets', () => {
  let closestError = 0,
    velocityError = 0,
    spinError = 0,
    nearArms = 0,
    nearGaps = 0,
    nearImpulses = 0,
    mismatch = 0;
  expect(cases).toHaveLength(54);
  for (const r of cases) {
    const e = r[1]!,
      radius = r[14]!,
      transverse = (25.76 * (3 * radius ** 2 + 0.065 ** 2)) / 12;
    const w = createWorld({ dims: 3, gravity, solver: { ...solver, contactMargin: 2 * e } });
    const base = addBody(w, { type: 'static', rotation: r.slice(10, 14) });
    addCollider(w, base, {
      ...material,
      shape: { type: 'box', halfExtents: r.slice(7, 10).map((x) => x / 2) },
    });
    const h = addBody(w, {
      type: 'dynamic',
      mass: 25.76,
      inertia: [transverse, (25.76 * radius ** 2) / 2, transverse],
      position: r.slice(15, 18),
      rotation: r.slice(18, 22),
      linearVelocity: r.slice(22, 25),
      angularVelocity: r.slice(25, 28),
    });
    addCollider(w, h, { ...material, shape: { type: 'cylinder', radius, halfHeight: 0.0325 } });
    const saved = snapshot(w);
    const boxCylinderMargin = r[2]!;
    const nscContact = { boxCylinderMargin, boxCylinderSearch: 'chrono10' } as const;
    step(w, dt, { nscContact: { boxCylinderMargin } });
    closestError += distance(getLinearVelocity(w, h), r.slice(29, 32)) ** 2;
    restore(w, saved);
    const hits: SolvedContact[] = [];
    step(w, dt, { nscContact, postSolve: (q) => hits.push(q) });
    expect(hits.length).toBeLessThanOrEqual(1);
    if (hits.length !== r[28]) mismatch++;
    const v = getLinearVelocity(w, h);
    const dv = distance(v, r.slice(29, 32)),
      dw = distance(getAngularVelocity(w, h), r.slice(32, 35));
    velocityError += dv ** 2;
    spinError += dw ** 2;
    const q = hits[0];
    const impulse = v.map((x, i) => (x - r[22 + i]!) * 25.76);
    expect(distance(impulse, q?.impulse ?? gravity)).toBeLessThan(1e-10);
    if (q && r[28]) {
      const gap = q.pointB!.reduce(
        (sum, x, i) => sum + (x - q.pointA![i]!) * q.contact.normal[i]!,
        0
      );
      if (Math.abs(gap - r[35]!) < 1e-5) nearGaps++;
      if (distance([...q.pointB!, ...q.pointA!], r.slice(36, 42)) < 1e-4) nearArms++;
      if (distance([q.normalImpulse, ...q.impulse], r.slice(45, 49)) < 1e-4) nearImpulses++;
    }
    const state = checksum(w);
    restore(w, saved);
    wasm(w, dt, { nscContact });
    expect(checksum(w)).toBe(state);
  }
  expect(mismatch).toBeLessThanOrEqual(5);
  expect(nearGaps).toBeGreaterThanOrEqual(25);
  expect(nearArms).toBeGreaterThanOrEqual(24);
  expect(nearImpulses).toBeGreaterThanOrEqual(16);
  expect(Math.sqrt(velocityError / cases.length)).toBeLessThan(0.046);
  expect(Math.sqrt(spinError / cases.length)).toBeLessThan(0.12);
  expect(velocityError).toBeLessThan(closestError * 0.07);
}, 60000);

const retained = { ...detector, boxCylinderPersistence: true } as const;
const rollingRows = readFileSync(
  new URL('./fixtures/chrono-roller-patch.csv', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .map((line) => line.split(',').map(Number));

it('retains independent world normals and surface arms during loaded native rolling and Wasm restart', () => {
  expect(rollingRows).toHaveLength(24);
  for (const run of [2, 3]) {
    const w = createWorld({ dims: 3, gravity: [0, 0, -9.81], solver });
    const box = addBody(w, { type: 'static', position: [0, 0, -0.015] });
    addCollider(w, box, {
      ...material,
      hitSpeedThreshold: 0,
      contactForceThreshold: 0,
      shape: { type: 'box', halfExtents: [0.4, 0.09, 0.015] },
    });
    const tilt = run === 3 ? -0.01 : 0;
    const h = addBody(w, {
      type: 'dynamic',
      mass: 25.76,
      inertia: [0.618, 1.12, 0.618],
      position: [-0.1, 0.058, 0.2553],
      rotation: [Math.cos(tilt / 2), Math.sin(tilt / 2), 0, 0],
      linearVelocity: [0.8, 0, 0],
      angularVelocity: [0, 2, 0],
    });
    addCollider(w, h, {
      ...material,
      shape: { type: 'cylinder', radius: 0.255, halfHeight: 0.0325 },
    });
    let distinct = 0,
      retainedLoad = 0,
      offset = 0;
    let checkpoint: ArrayBuffer | undefined;
    const load = () => applyForce(w, h, [0, 0, -800]);
    for (const r of rollingRows.filter((row) => row[0] === run)) {
      if (r[1] === 9) checkpoint = snapshot(w);
      const before = getLinearVelocity(w, h);
      load();
      const reports: SolvedContact[] = [];
      const eventStart = w.events.length;
      step(w, dt, { nscContact: retained, postSolve: (q) => reports.push(q) });
      expect(reports.length).toBe(r[17]!);
      for (const event of w.events.slice(eventStart)) {
        if (event.type === 'contactForce') {
          const vector = gravity.map((_, j) =>
            reports.reduce((v, q) => v + q.normalForce * q.contact.normal[j]!, 0)
          );
          const max = reports.reduce((best, q) => (q.normalForce > best.normalForce ? q : best));
          expect(distance(event.totalForce, vector)).toBeLessThan(1e-9);
          expect(event.maxForceDirection).toEqual(max.contact.normal);
        } else if (event.type === 'hit') {
          const fast = reports.find((q) => distance(q.position, event.point) < 1e-12)!;
          expect(event.normal).toEqual(fast.contact.normal);
        }
      }
      expect(distance(getPosition(w, h), r.slice(4, 7))).toBeLessThan(5e-6);
      expect(distance(getLinearVelocity(w, h), r.slice(11, 14))).toBeLessThan(0.001);
      expect(distance(getAngularVelocity(w, h), r.slice(14, 17))).toBeLessThan(0.004);
      const net = getLinearVelocity(w, h).map((v, i) => 25.76 * (v - before[i]!));
      net[2] = net[2]! + (9.81 * 25.76 + 800) * dt;
      for (const q of reports) {
        const pt = q.contact.points.find((pt) => pt.position === q.position)!;
        const roller = pt.roller!;
        expect(q.contact.normal).toEqual(roller.normal);
        expect(q.pointA).toEqual(roller.pointA);
        expect(q.pointB).toEqual(roller.pointB);
        if (roller.age > 0) retainedLoad += q.normalImpulse;
        if (distance(roller.normal, reports[0]!.contact.normal) > 1e-8) distinct++;
        const shear = roller.pointB.map(
          (x, i) => x - roller.pointA[i]! + pt.depth * roller.normal[i]!
        );
        offset = Math.max(offset, Math.hypot(...shear));
        for (let i = 0; i < 3; i++) net[i] = net[i]! - q.impulse[i]!;
      }
      expect(Math.hypot(...net)).toBeLessThan(1e-10);
    }
    expect(retainedLoad).toBeGreaterThan(0);
    expect(distinct).toBeGreaterThan(0);
    expect(offset).toBeGreaterThan(1e-6);
    expect(offset).toBeLessThan(0.0009);
    const expected = checksum(w);
    restore(w, checkpoint!);
    for (let i = 0; i < 4; i++) {
      load();
      wasm(w, dt, { nscContact: retained });
    }
    expect(checksum(w)).toEqual(expected);
  }
});

it('bounds retained separation and sliding independently and expires supports on profile and lifecycle changes', () => {
  for (const reversed of [false, true]) {
    const w = createWorld({ dims: 3, gravity, solver: { ...solver, recycleContacts: true } });
    const h = stand(w, 0, reversed);
    const keep = { ...profile, boxCylinderPersistence: true };
    const options = { margin, ...keep };
    step(w, dt, { nscContact: keep });
    const saved = checksum(w);
    const initial = findContacts(w, options);
    expect(initial[0]!.points).toHaveLength(1);
    expect(initial[0]!.points[0]!.roller!.age).toBe(0);
    expect(findContacts(w, options)).toEqual(initial);
    expect(checksum(w)).toBe(saved);
    // Beyond the fresh range. Only the transported support can survive.
    const move = (x: number, d: number) => setPosition(w, h, [x, 0.058, 0.285 + margin + d]);
    move(0.0008, 0.0008);
    expect(findContacts(w, { margin, ...profile })).toHaveLength(0);
    const point = findContacts(w, options)[0]!.points[0]!;
    expect(point.depth).toBeCloseTo(-0.0048, 7);
    expect(point.roller!.age).toBe(1);
    expect(findContacts(w, { margin, ...retained })).toHaveLength(0);
    move(0.001, 0.0008);
    expect(findContacts(w, options)).toHaveLength(0);
    move(0.0008, 0.001);
    expect(findContacts(w, options)).toHaveLength(0);
    move(0.0008, 0.0008);
    setBodyContactRecycling(w, h, false);
    expect(findContacts(w, options)).toHaveLength(0);
    move(0, -margin);
    step(w, dt, { nscContact: keep });
    expect(w.solver.manifolds?.size).toBe(0);
    setBodyContactRecycling(w, h, true);
    step(w, dt, { nscContact: keep });
    expect(w.solver.manifolds?.size).toBe(1);
    step(w, dt, { nscContact: profile });
    expect(w.solver.manifolds?.size).toBe(0);
    step(w, dt, { nscContact: keep });
    step(w, dt);
    expect([...w.solver.manifolds!.values()][0]!.rollerPatch).toBeUndefined();
  }
});

it('keeps roller history transactional across rejected settings, failed solves and malformed restores', () => {
  const w = createWorld({ dims: 3, gravity, solver });
  stand(w, 0);
  step(w, dt, { nscContact: retained });
  const initial = checksum(w);
  for (const options of [
    { boxCylinderPersistence: true },
    { ...retained, boxCylinderPersistence: 0 as never },
  ]) {
    expect(() => findContacts(w, { margin, ...options })).toThrow('boxCylinderPersistence');
    expect(() => step(w, dt, { nscContact: options })).toThrow('boxCylinderPersistence');
  }
  expect(() => findContacts(w, { ...retained, margin: 0 })).toThrow('boxCylinderPersistence');
  expect(() => step(w, dt, { nscContact: retained, preSolve: () => ({ friction: -1 }) })).toThrow();
  const bad = structuredClone(w);
  const record = [...bad.solver.manifolds!.values()][0]!;
  Object.assign(record.manifold.points[0]!.roller!, { normal: [0, 0, 0] });
  expect(() => restore(w, snapshot(bad))).toThrow('invalid roller');
  expect(checksum(w)).toBe(initial);
});

it('replays retained rolling slots through workers and independent island substeps', async () => {
  const w = createWorld({ dims: 3, gravity, solver });
  const h = stand(w, 0);
  stand(w, 1);
  setLinearVelocity(w, h, [1.02, 0, 0]);
  setAngularVelocity(w, h, [0, 4, 0]);
  const hooks = { nscContact: { ...retained, boxCylinderSeed: [0, 1, 0] } };
  const previous = structuredClone(w);
  const parallel = createParallelStepper([localWorker(), localWorker()], { minPairs: 1 });
  for (let i = 0; i < 3; i++) {
    step(w, dt, hooks);
    const stats = await parallel(previous, dt, hooks);
    expect(stats.collisionJobs).toBeGreaterThan(0);
    expect(checksum(previous)).toBe(checksum(w));
  }
  setBodySolverOptions(w, h, { additionalSolverIterations: 1 });
  const match = (u: World) => [...u.solver.manifolds!.values()].find((q) => q.manifold.bodyB === h);
  for (let i = 0; i < 2; i++) {
    step(w, dt, hooks);
    for (let j = 0; j < 2; j++) step(previous, dt / 2, hooks);
    expect(match(w)).toEqual(match(previous));
    expect(match(w)!.manifold.points.length).toBeGreaterThan(1);
    for (const get of [getPosition, getRotation, getLinearVelocity, getAngularVelocity])
      expect(get(w, h)).toEqual(get(previous, h));
  }
});

const fixedSeed = { ...detector, boxCylinderSeed: [0, 1, 0] };
const frame = [0.5, -0.5, 0.5, 0.5];
const turn = ([x, y, z]: readonly number[]) => [-y!, z!, -x!];

it('rotates the bounded search seed with the world and fixes roundoff at a near-flat cylinder support', () => {
  const input = [0, 0.058, 0.269];
  const poses: [number[], number[]][] = [
    [[1, 0, 0, 0], input],
    [frame, turn(input)],
  ];
  const inward = 0.0003;
  const expected = [-2.6612838809086794e-6, 0.04267924528301886, 0.014500000014464436];
  for (const [rotation, position] of poses) {
    const w = createWorld({ dims: 3, gravity, solver: { ...solver, contactMargin: 0.002 } });
    const box = addBody(w, { type: 'static', rotation });
    addCollider(w, box, { ...material, shape: { type: 'box', halfExtents: [0.05, 0.09, 0.015] } });
    const h = addBody(w, { type: 'dynamic', mass: 25.76, inertia: [1, 1, 1], position, rotation });
    addCollider(w, h, {
      ...material,
      shape: { type: 'cylinder', radius: 0.255, halfHeight: 0.0325 },
    });
    const seed = rotation === frame ? turn(fixedSeed.boxCylinderSeed) : fixedSeed.boxCylinderSeed;
    const nscContact = { ...fixedSeed, boxCylinderMargin: inward, boxCylinderSeed: seed };
    const contact = findContacts(w, { margin: 0.002, ...nscContact })[0]!;
    const target = rotation === frame ? turn(expected) : expected;
    expect(distance(contact.points[0]!.position, target)).toBeLessThan(
      rotation === frame ? 1e-5 : 1e-12
    );
    const reports: SolvedContact[] = [];
    const before = snapshot(w);
    step(w, dt, { nscContact, postSolve: (q) => reports.push(q) });
    expect(reports[0]!.position).toEqual(contact.points[0]!.position);
    const end = checksum(w);
    restore(w, before);
    wasm(w, dt, { nscContact });
    expect(checksum(w)).toBe(end);
  }
});

it('validates the explicit seed and drops supports when the seed changes or is removed', () => {
  const w = createWorld({ dims: 3, gravity, solver });
  const h = stand(w, 0);
  const settings = { ...retained, boxCylinderSeed: [0, 1, 0] };
  setLinearVelocity(w, h, [1.02, 0, 0]);
  setAngularVelocity(w, h, [0, 4, 0]);
  step(w, dt, { nscContact: settings });
  const saved = checksum(w);
  const second = findContacts(w, { margin, ...settings })[0]!;
  expect(second.points.length).toBeGreaterThan(1);
  settings.boxCylinderSeed[1] = -1;
  expect(checksum(w)).toBe(saved);
  expect(findContacts(w, { margin, ...settings })[0]!.points.length).toBe(1);
  expect(findContacts(w, { margin, ...retained })[0]!.points.length).toBe(1);
  const bad = structuredClone(w);
  const entry = [...bad.solver.manifolds!.values()][0]!;
  Object.assign(entry.rollerPatch!, { seed: [0, 0, 0] });
  expect(() => restore(w, snapshot(bad))).toThrow('invalid roller');
  expect(() => findContacts(w, { ...profile, boxCylinderSeed: [1, 0, 0] })).toThrow(
    'boxCylinderSeed'
  );
  for (const boxCylinderSeed of [
    [1, 2],
    [0, 0, 0],
    [0, NaN, 0],
    [0, 2, 0],
    [1, 0, 0, 0],
    null as never,
  ]) {
    const nscContact = { ...retained, boxCylinderSeed };
    expect(() => findContacts(w, { margin, ...nscContact })).toThrow('boxCylinderSeed');
    expect(() => step(w, dt, { nscContact })).toThrow('boxCylinderSeed');
  }
  expect(checksum(w)).toBe(saved);
});

it('carries the sampled detector through a change from Z up to Y up on measured rim and guide impacts', () => {
  const rotate = ([a, b, c, d]: readonly number[]) => [
    (a! + b! - c! - d!) / 2,
    (-a! + b! - c! + d!) / 2,
    (a! + b! + c! + d!) / 2,
    (a! - b! - c! + d!) / 2,
  ];
  let count = 0,
    near = 0,
    linear = 0,
    angular = 0;
  for (const row of cases.filter((_, i) => i % 2 === 0)) {
    const e = row[1]!,
      radius = row[14]!,
      transverse = (25.76 * (3 * radius ** 2 + 0.065 ** 2)) / 12;
    const w = createWorld({ dims: 3, gravity, solver: { ...solver, contactMargin: 2 * e } });
    const box = addBody(w, { type: 'static', rotation: rotate(row.slice(10, 14)) });
    addCollider(w, box, {
      ...material,
      shape: { type: 'box', halfExtents: row.slice(7, 10).map((x) => x / 2) },
    });
    const h = addBody(w, {
      type: 'dynamic',
      mass: 25.76,
      inertia: [transverse, (25.76 * radius ** 2) / 2, transverse],
      position: turn(row.slice(15, 18)),
      rotation: rotate(row.slice(18, 22)),
      linearVelocity: turn(row.slice(22, 25)),
      angularVelocity: turn(row.slice(25, 28)),
    });
    addCollider(w, h, { ...material, shape: { type: 'cylinder', radius, halfHeight: 0.0325 } });
    const nscContact = {
      ...detector,
      boxCylinderMargin: row[2]!,
      boxCylinderSeed: turn([0, 1, 0]),
    };
    const reports: SolvedContact[] = [];
    const initial = snapshot(w);
    step(w, dt, { nscContact, postSolve: (q) => reports.push(q) });
    const contact = reports[0];
    if (
      contact &&
      row[28] &&
      distance(
        [...contact.pointB!, ...contact.pointA!],
        [...turn(row.slice(36, 39)), ...turn(row.slice(39, 42))]
      ) < 0.0001
    )
      near++;
    linear += distance(getLinearVelocity(w, h), turn(row.slice(29, 32))) ** 2;
    angular += distance(getAngularVelocity(w, h), turn(row.slice(32, 35))) ** 2;
    count++;
    const end = checksum(w);
    restore(w, initial);
    wasm(w, dt, { nscContact });
    expect(checksum(w)).toBe(end);
  }
  expect(near).toBeGreaterThanOrEqual(14);
  expect(Math.sqrt(linear / count)).toBeLessThan(0.04);
  expect(Math.sqrt(angular / count)).toBeLessThan(0.05);
});
