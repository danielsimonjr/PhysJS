import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  checksum,
  createParallelStepper,
  createWasmStepper,
  createWorld,
  drainEvents,
  getCollider,
  restore,
  setColliderEventThresholds,
  setColliderShape,
  setSensor,
  snapshot,
  step,
} from '../src/index';
import { Worker } from 'node:worker_threads';

// Native event queue captures. See the contact reports section in COLLIDERS.md.
const targets = [
  { dims: 2, force: 329.8672180175781, speed: 4, hitX: 0.000962019 },
  { dims: 3, force: 219.91148376464844, speed: 4, hitX: 0 },
] as const;

function impact(dims: 2 | 3, speed = 2.5, force = 100) {
  const vec = (x: number) => [x, 0, 0].slice(0, dims);
  const world = createWorld({ dims, gravity: vec(0) });
  const make = (sign: number) => {
    const b = addBody(world, {
      type: 'dynamic',
      position: vec(sign / 2),
      linearVelocity: vec(-2 * sign),
    });
    return addCollider(world, b, {
      shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.5 },
      density: 1,
      friction: 0,
      restitution: 0.75,
      ...(sign < 0 ? { hitSpeedThreshold: speed } : { contactForceThreshold: force }),
    });
  };
  return { world, a: make(-1), b: make(1) };
}

for (const measured of targets) {
  it(`checks Rapier ${measured.dims}D force and Box${measured.dims}D hit thresholds on a centred rebound`, () => {
    for (const advance of [step, createWasmStepper()]) {
      for (const [speed, force, report] of [
        [0, 0, true],
        [2.5, 100, true],
        [5, 400, false],
      ] as const) {
        const { world, a, b } = impact(measured.dims, speed, force);
        const saved = snapshot(world);
        advance(world, 1 / 120);
        const expected = checksum(world);
        const events = drainEvents(world);
        expect(events.map((e) => e.type)).toEqual(
          report ? ['contactBegin', 'hit', 'contactForce'] : ['contactBegin']
        );
        if (report) {
          const hit = events[1]!,
            reaction = events[2]!;
          if (hit.type !== 'hit' || reaction.type !== 'contactForce')
            throw Error('missing impact reports');
          expect(hit.colliderA).toBe(a);
          expect(hit.colliderB).toBe(b);
          expect(hit.approachSpeed).toBe(measured.speed);
          expect(Math.abs(hit.point[0] - measured.hitX)).toBeLessThan(0.001);
          expect(hit.normal[0]).toBe(1);
          expect(hit.normalImpulse * 120).toBeCloseTo(reaction.totalForceMagnitude, 9);
          expect(Math.abs(reaction.totalForceMagnitude - measured.force)).toBeLessThan(0.00005);
          expect(reaction.totalForce[0]).toEqual(reaction.totalForceMagnitude);
          expect(reaction.maxForceMagnitude).toEqual(reaction.totalForceMagnitude);
          expect(reaction.maxForceDirection[0]).toBe(1);
        }
        advance(world, 1 / 120);
        expect(drainEvents(world).map((e) => e.type)).toEqual(['contactEnd']);
        restore(world, saved);
        advance(world, 1 / 120);
        expect(checksum(world)).toEqual(expected);
      }
    }
  });
}

it('replaces subscriptions atomically and honors overrides, sensors and filtered contacts', () => {
  const { world, a, b } = impact(3);
  const saved = snapshot(world);
  setColliderEventThresholds(world, a, {});
  setColliderEventThresholds(world, b, {});
  step(world, 0.01);
  expect(drainEvents(world).map((e) => e.type)).toEqual(['contactBegin']);
  restore(world, saved);
  const before = checksum(world);
  expect(() =>
    setColliderEventThresholds(world, b, { hitSpeedThreshold: 1, contactForceThreshold: -1 })
  ).toThrow();
  expect(() => setColliderEventThresholds(world, b, { contactForceThreshold: Infinity })).toThrow();
  expect(checksum(world)).toBe(before);
  setSensor(world, b, true);
  step(world, 0.01);
  expect(drainEvents(world).map((e) => e.type)).toEqual(['sensorBegin']);
  restore(world, saved);
  step(world, 0.01, { preSolve: () => false });
  expect(drainEvents(world).map((e) => e.type)).toEqual(['contactBegin']);
  restore(world, saved);
  setColliderEventThresholds(world, b, { hitSpeedThreshold: 1, contactForceThreshold: 1e9 });
  setColliderShape(world, b, { type: 'sphere', radius: 0.51 });
  expect(getCollider(world, b)?.hitSpeedThreshold).toBe(1);
  step(world, 0.01);
  expect(drainEvents(world).map((e) => e.type)).toEqual(['contactBegin', 'hit']);
});

it('reports a single peak impact and the summed force over each four-point patch in worker order', async () => {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const base = addBody(world, { type: 'static', position: [0, -0.5, 0] });
  addCollider(world, base, {
    shape: { type: 'box', halfExtents: [5, 0.5, 1] },
    density: 1,
    hitSpeedThreshold: 0,
    contactForceThreshold: 0,
  });
  for (const x of [-2, 2]) {
    const h = addBody(world, {
      type: 'dynamic',
      position: [x, 0.5, 0],
      linearVelocity: [0, -2, 0],
    });
    addCollider(world, h, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
  }
  const serial = structuredClone(world);
  const loads: number[] = [];
  step(serial, 0.01, {
    postSolve(p) {
      loads.push(p.normalForce);
    },
  });
  const workers = [1, 2].map(
    () => new Worker(new URL('./fixtures/island-worker.ts', import.meta.url))
  );
  try {
    const result = await createParallelStepper(workers, { minPairs: 2 })(world, 0.01);
    expect(result.collisionJobs).toBe(2);
    expect(result.jobs).toBe(2);
    expect(checksum(world)).toEqual(checksum(serial));
    const all = drainEvents(world);
    expect(all.filter((e) => e.type === 'hit')).toHaveLength(2);
    const reports = all.filter((e) => e.type === 'contactForce');
    expect(reports).toHaveLength(2);
    reports.forEach((report, i) => {
      const patch = loads.slice(4 * i, 4 * i + 4);
      expect(report.pointCount).toBe(4);
      expect(report.totalForce[1]).toBeCloseTo(
        patch.reduce((x, y) => x + y, 0),
        10
      );
      expect(report.maxForceMagnitude).toBeCloseTo(Math.max(...patch), 10);
    });
  } finally {
    await Promise.all(workers.map((w) => w.terminate()));
  }
}, 30000);
