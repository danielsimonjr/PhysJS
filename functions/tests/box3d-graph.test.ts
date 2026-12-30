import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  addJoint,
  box3DContactHooks,
  box3DJointEvents,
  checksum,
  createParallelStepper,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  removeJoint,
  restore,
  runPhysicsJob,
  setBodyEnabled,
  setRotation,
  getRotation,
  snapshot,
  step,
  type SolverWorker,
} from '../src/index';
import { make, scenes } from './fixtures/box3d-graph';
import { makeSpatial } from './fixtures/box3d-substeps';

const [version, ...lines] = readFileSync(
  new URL('./fixtures/box3d-graph.txt', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n');
const native = lines.map((line) => line.split(' ').map(Number));
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];

for (const [id, [kind]] of scenes.entries()) {
  it(
    'checks Box3D 0.1.0 graph, loads and motion for ' + kind + ' scene ' + id,
    () => {
      const rows = native.filter((r) => r[0] === id);
      expect(version).toBe('Box3D 0.1.0');
      expect(rows).toHaveLength(10);
      let digest: string | undefined;
      for (const [run, advance] of steppers.entries()) {
        const { w, b, joint, second, substeps, thresholds } = make(id);
        const hooks = box3DContactHooks(w, { orderedJoints: true, substeps, recycleSolids: true });
        for (const row of rows) {
          expect(row[1]).toBe(substeps);
          if (run && row[2] === 6) {
            const events = box3DJointEvents(w, thresholds, { nativeTorque: true });
            restore(w, snapshot(w));
            expect(box3DJointEvents(w, thresholds, { nativeTorque: true })).toEqual(events);
          }
          advance(w, 0.01, hooks);
          const event = box3DJointEvents(w, thresholds, { nativeTorque: true }).reduce(
            (s, e) => s | (e.joint === joint ? 1 : 2),
            0
          );
          expect(event).toBe(row[4]!);
          const physical = box3DJointEvents(w, thresholds).reduce(
            (s, e) => s | (e.joint === joint ? 1 : 2),
            0
          );
          expect(physical).toBe(id === 9 && row[2] === 5 ? 0 : row[4]!);
          const colors = [...w.solver.box3D!.colors.values()].reduce((s, n) => s | (1 << n), 0);
          // Native keeps both separating contacts with warm starts off.
          // PhysJS retains only the dynamic joint in colour zero.
          if (id === 12 && row[2]! >= 3) {
            expect(row[3]).toBe((1 << 22) | 3);
            expect(colors).toBe(1);
          } else expect(colors).toBe(row[3]!);
          const { force, torque } = getJointReaction(w, joint);
          const motor = getJointReaction(w, joint, 'motor');
          if ([4, 6, 7, 8, 18].includes(id))
            expect(Math.hypot(...motor.torque)).toBeLessThan(3.000001);
          if (id === 7) expect(Math.hypot(...motor.force)).toBeLessThan(25.000001);
          const check = (values: readonly number[], offset: number, tol: number) => {
            for (const [k, v] of values.entries())
              expect(Math.abs(v - row[offset + k]!)).toBeLessThan(tol);
          };
          // For this +X guide the native getter puts axial effort last.
          // Its revolute getter counts a pure axial drive twice.
          const guide = kind === 'prismatic' || kind === 'wheel';
          const spin = kind === 'hinge' && id !== 3;
          const wheel = id === 6,
            stop = id === 19;
          // The native getter also adds both unilateral impulses with a
          // positive sign. Here only one stop can act at a time.
          const x = stop ? motor.force[0]! + Math.abs(force[0]! - motor.force[0]!) : force[0]!;
          if (stop && row[2] === 10) {
            expect(motor.force[0]).toBeCloseTo(35, 6);
            expect(force[0]).toBeCloseTo(0, 6);
          }
          check(guide ? [force[1]!, force[2]!, x] : force, 5, wheel ? 3.8 : stop ? 0.002 : 0.0005);
          check(
            spin ? [torque[0]!, torque[1]!, 2 * torque[2]!] : torque,
            8,
            wheel ? 2 : id === 9 ? 0.007 : 0.0001
          );
          if (second) check(getJointReaction(w, second).force, 11, 0.0001);
          for (const [i, body] of b.slice(1).entries()) {
            const first = 14 + 9 * i;
            check(getPosition(w, body), first, wheel ? 0.0072 : stop ? 0.00016 : 0.000002);
            check(getLinearVelocity(w, body), first + 3, wheel ? 0.19 : stop ? 0.027 : 0.000003);
            check(getAngularVelocity(w, body), first + 6, wheel ? 1.3 : 0.000006);
          }
        }
        digest ??= checksum(w);
        expect(checksum(w)).toBe(digest);
      }
    },
    120000
  );
}

it('switches quaternion thresholds without changing the applied torque or cached impulses', () => {
  const { w, joint, substeps, thresholds } = make(9);
  const hooks = box3DContactHooks(w, { orderedJoints: true, substeps });
  for (let i = 0; i < 5; i++) step(w, 0.01, hooks);
  const before = checksum(w);
  expect(box3DJointEvents(w, thresholds)).toEqual([]);
  const [native] = box3DJointEvents(w, thresholds, { nativeTorque: true });
  expect(native!.torque).toBeGreaterThanOrEqual(2.1);
  expect(native!.joint).toBe(joint);
  const [physical] = box3DJointEvents(w);
  expect(physical!.torque).toBeLessThan(2.1);
  expect(box3DJointEvents(w, new Map([[joint, { torqueThreshold: physical!.torque }]]))).toEqual([
    physical!,
  ]);
  expect(checksum(w)).toBe(before);
  step(w, 0.01);
  expect(w.solver.box3D).toBeUndefined();
  expect(box3DJointEvents(w)).toEqual([]);
});

it('leaves spatial ordering off by default and ignores removed and disabled connections', () => {
  const { w, b, joint, second } = make(15);
  const plain = structuredClone(w);
  step(w, 0.01, box3DContactHooks(w, { orderedJoints: false }));
  step(plain, 0.01, box3DContactHooks(plain));
  expect(checksum(w)).toBe(checksum(plain));
  expect(box3DJointEvents(w)).toEqual([]);
  const hooks = box3DContactHooks(w, { orderedJoints: true });
  step(w, 0.01, hooks);
  expect(box3DJointEvents(w).map((e) => e.joint)).toEqual([joint, second!]);
  removeJoint(w, second!);
  setBodyEnabled(w, b[1]!, false);
  step(w, 0.01, hooks);
  expect(box3DJointEvents(w)).toEqual([]);
});

it('rejects incompatible graphs before stepping and validates thresholds', () => {
  const { w, b, joint } = make(0);
  const hooks = box3DContactHooks(w, { orderedJoints: true });
  expect(() => box3DJointEvents(createWorld({ dims: 2 }))).toThrow();
  expect(() => box3DContactHooks(w, { orderedJoints: 1 as never })).toThrow();
  expect(() => box3DJointEvents(w, new Map([[joint, {}]]))).toThrow();
  expect(() => box3DJointEvents(w, new Map([[joint, { torqueThreshold: NaN }]]))).toThrow();
  expect(() => box3DJointEvents(w, undefined, { nativeTorque: 0 as never })).toThrow();
  addJoint(w, {
    type: 'rope',
    bodyA: b[0]!,
    bodyB: b[2]!,
    anchorA: [0, 0, 0],
    anchorB: [2, 0, 0],
    maxLength: 3,
  });
  const before = checksum(w);
  expect(() => step(w, 0.01, hooks)).toThrow(/unsupported joint/);
  expect(checksum(w)).toBe(before);
});

it('shares one graph entry across the triangles supporting a rotating stack', () => {
  const { world, meshes } = makeSpatial(4);
  const hooks = box3DContactHooks(world, {
    orderedJoints: true,
    meshes,
    recycleSolids: true,
    movingSupports: true,
    substeps: 4,
  });
  for (let i = 0; i < 5; i++) {
    step(world, 0.01, hooks);
    expect(world.solver.box3D!.colors.size).toBe(2);
  }
});

for (const id of [7, 15]) {
  it(
    'rebuilds ordered ' + scenes[id]![0] + ' rows and graph loads across cloned worker jobs',
    async () => {
      const { w, substeps } = make(id);
      const h = addBody(w, {
        type: 'dynamic',
        mass: 1,
        position: [0, 5, 0],
        linearVelocity: [0, -2, 0],
      });
      const base = addBody(w, { type: 'static', position: [0, 4, 0] });
      for (const body of [h, base])
        addCollider(w, body, { density: 1, shape: { type: 'sphere', radius: 0.5 } });
      const expected = structuredClone(w);
      const options = { orderedJoints: true, substeps };
      const hooks = box3DContactHooks(w, options);
      const serial = box3DContactHooks(expected, options);
      function worker(): SolverWorker {
        const listeners = new Set<(e: { data: unknown }) => void>();
        return {
          postMessage(job) {
            const data = structuredClone(runPhysicsJob(structuredClone(job)));
            for (const fn of listeners) fn({ data });
          },
          addEventListener(_kind, fn) {
            listeners.add(fn);
          },
          removeEventListener(_kind, fn) {
            listeners.delete(fn);
          },
        };
      }
      const advance = createParallelStepper([worker(), worker()], { minPairs: 1 });
      let collisions = 0;
      for (let i = 0; i < 5; i++) {
        step(expected, 0.01, serial);
        const report = await advance(w, 0.01, hooks);
        expect(report.jobs).toBeGreaterThan(0);
        collisions += report.collisionJobs;
        expect(checksum(w)).toBe(checksum(expected));
      }
      expect(collisions).toBeGreaterThan(0);
    },
    60000
  );
}

for (const type of ['parallel', 'hinge'] as const)
  it('recovers a fully inverted ' + type + ' without a singular impulse', () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const bodyA = addBody(w, { type: 'static' });
    const bodyB = addBody(w, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
    addJoint(w, { type, bodyA, bodyB, anchorA: [0, 0, 0], axis: [0, 1, 0] });
    setRotation(w, bodyB, [0, 1, 0, 0]);
    const hooks = box3DContactHooks(w, { orderedJoints: true, substeps: 4 });
    for (let i = 0; i < 20; i++) step(w, 0.01, hooks);
    const [, , y] = getRotation(w, bodyB);
    expect(Math.hypot(getRotation(w, bodyB)[0]!, y!)).toBeCloseTo(1, 5);
    expect(Math.hypot(...getAngularVelocity(w, bodyB))).toBeLessThan(0.01);
  });
