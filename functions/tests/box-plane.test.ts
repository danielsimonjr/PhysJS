import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  createParallelStepper,
  createWorld,
  createWasmStepper,
  checksum,
  findContacts,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  getMass,
  getRotation,
  restore,
  runPhysicsJob,
  setAngularVelocity,
  setBodySolverOptions,
  setLinearVelocity,
  snapshot,
  step,
  type SolvedContact,
  type SolverWorker,
  type World,
} from '../src/index';

const cases = readFileSync(new URL('./fixtures/chrono-box-plane.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((s) => s.split(',').map(Number));
const dt = 0.002;
const wasm = createWasmStepper();
const delta = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((x, k) => x - b[k]!));

it('reproduces native box envelopes on all six faces, including off-plane loads and reversed pair order', () => {
  for (const r of cases) {
    const e = r[1]!,
      swapped = r[0]! >= 132;
    const w = createWorld({
      dims: 3,
      gravity: [0, 0, 0],
      solver: { iterations: 60, warmStart: false, contactMargin: 2 * e },
    });
    const a = addBody(w, { type: 'static' });
    const b = addBody(w, { type: 'dynamic', position: r.slice(5, 8), rotation: r.slice(8, 12) });
    function floor() {
      addCollider(w, a, {
        shape: { type: 'halfSpace', normal: r.slice(2, 5) },
        density: 1,
        friction: 0.8,
      });
    }
    if (!swapped) floor();
    addCollider(w, b, {
      shape: { type: 'box', halfExtents: [0.055, 0.095, 0.015] },
      density: 4 / (0.11 * 0.19 * 0.03),
      friction: 0.8,
    });
    if (swapped) floor();
    setLinearVelocity(w, b, r.slice(12, 15));
    setAngularVelocity(w, b, r.slice(15, 18));
    const options = { boxPlaneEnvelope: e };
    const saved = snapshot(w);
    const q = findContacts(w, { margin: 2 * e, ...options });
    expect(q.flatMap((m) => m.points)).toHaveLength(r[18]!);
    if (r[0] === 13) expect(findContacts(w, { margin: 2 * e })).toHaveLength(0);
    let expected: string | undefined;
    for (const advance of [step, wasm]) {
      restore(w, saved);
      const points: SolvedContact[] = [];
      advance(w, dt, { nscContact: options, postSolve: (p) => points.push(p) });
      expect(points).toHaveLength(r[18]!);
      const impulse = [0, 0, 0];
      for (const [j, p] of points.entries()) {
        const i = 25 + 10 * j;
        const witnesses = swapped ? [...p.pointA!, ...p.pointB!] : [...p.pointB!, ...p.pointA!];
        expect(delta(witnesses, r.slice(i, i + 6))).toBeLessThan(2e-7);
        const f = p.impulse.map((x) => (swapped ? -x : x));
        expect(delta([p.normalImpulse, ...f], r.slice(i + 6, i + 10))).toBeLessThan(0.0006);
        for (let k = 0; k < 3; k++) impulse[k] = impulse[k]! + f[k]!;
      }
      const v = getLinearVelocity(w, b);
      expect(delta(v, r.slice(19, 22))).toBeLessThan(4e-5);
      expect(delta(getAngularVelocity(w, b), r.slice(22, 25))).toBeLessThan(0.0015);
      const j = v.map((x, k) => (x - r[12 + k]!) * getMass(w, b));
      expect(delta(j, impulse)).toBeLessThan(1e-11);
      if (expected) expect(checksum(w)).toBe(expected);
      expected = checksum(w);
    }
  }
}, 60000);

const gravity = [0, 0, 0];
const margin = 0.004;
const opts = { boxPlaneEnvelope: 0.002 };
function flat(w: World, x: number, sensor = false) {
  const b = addBody(w, { type: 'dynamic', position: [x, 0.102, 0] });
  addCollider(w, b, { shape: { type: 'box', halfExtents: [0.15, 0.1, 0.25] }, density: 1, sensor });
  return b;
}
function ground(w: World) {
  const floor = addBody(w, { type: 'static' });
  addCollider(w, floor, { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1 });
}
const extent = (m: ReturnType<typeof findContacts>[number]) =>
  Math.max(...m.points.map((p) => Math.abs(p.position[2]!)));

it('keeps sensor and ordinary contact geometry, excludes recycled nominal anchors and leaves mass unchanged', () => {
  const w = createWorld({
    dims: 3,
    gravity,
    solver: { recycleContacts: true, broadphase: 'tree', contactMargin: margin },
  });
  ground(w);
  const b = flat(w, 0);
  const s = flat(w, 1, true);
  const mass = getMass(w, b);
  const initial = checksum(w);
  const normal = findContacts(w, { margin });
  const marked = findContacts(w, { margin, ...opts });
  expect(extent(normal.find((m) => m.bodyB === b)!)).toBeCloseTo(0.25, 14);
  expect(extent(marked.find((m) => m.bodyB === b)!)).toBeCloseTo(0.252, 14);
  expect(normal.find((m) => m.bodyB === s)).toEqual(marked.find((m) => m.bodyB === s));
  expect(findContacts(w, { margin, boxPlaneEnvelope: 0 })).toEqual(normal);
  expect(checksum(w)).toBe(initial);
  for (const [profile, width] of [
    [{}, 0.25],
    [opts, 0.252],
    [{}, 0.25],
  ] as const) {
    const locations: number[] = [];
    step(w, dt, {
      nscContact: profile,
      postSolve(r) {
        locations.push(Math.abs(r.position[2]!));
      },
    });
    expect(locations).toHaveLength(4);
    for (const value of locations) expect(value).toBeCloseTo(width, 13);
    expect(getMass(w, b)).toEqual(mass);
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
it('keeps box-plane witnesses on collision workers and repeated island steps', async () => {
  const w = createWorld({ dims: 3, gravity, solver: { contactMargin: margin, warmStart: false } });
  ground(w);
  const a = flat(w, 0);
  flat(w, 1);
  setLinearVelocity(w, a, [0.2, -1, 0.1]);
  const trial = structuredClone(w);
  const parallel = createParallelStepper([localWorker(), localWorker()], { minPairs: 1 });
  const hooks = { nscContact: opts };
  const stats = await parallel(trial, dt, hooks);
  expect(stats.collisionJobs).toBeGreaterThan(0);
  step(w, dt, hooks);
  expect(checksum(trial)).toBe(checksum(w));
  const independent = structuredClone(w);
  setBodySolverOptions(w, a, { additionalSolverIterations: 1 });
  step(w, dt, hooks);
  for (let j = 0; j < 2; j++) step(independent, dt / 2, hooks);
  expect(getPosition(w, a)).toEqual(getPosition(independent, a));
  expect(getRotation(w, a)).toEqual(getRotation(independent, a));
  expect(getAngularVelocity(w, a)).toEqual(getAngularVelocity(independent, a));
  expect(getLinearVelocity(w, a)).toEqual(getLinearVelocity(independent, a));
});

it('rejects unsafe box envelopes before changing query and step state', () => {
  const w = createWorld({ dims: 3, gravity, solver: { contactMargin: margin } });
  ground(w);
  flat(w, 0);
  const initial = checksum(w);
  for (const boxPlaneEnvelope of [-1, NaN, Infinity, 0.00201]) {
    expect(() => findContacts(w, { margin, boxPlaneEnvelope })).toThrow('boxPlaneEnvelope');
    expect(() => step(w, dt, { nscContact: { boxPlaneEnvelope } })).toThrow('boxPlaneEnvelope');
    expect(checksum(w)).toBe(initial);
  }
  expect(() => findContacts(createWorld({ dims: 2 }), { margin, ...opts })).toThrow(
    'boxPlaneEnvelope'
  );
});
