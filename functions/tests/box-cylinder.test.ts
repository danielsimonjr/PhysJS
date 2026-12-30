import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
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
