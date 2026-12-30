import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  box3DContactHooks,
  box3DJointEvents,
  checksum,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  getRotation,
  getWheelState,
  restore,
  setBodyContactRecycling,
  setColliderShape,
  setContactRecycleDistance,
  setRotation,
  snapshot,
  step,
  type SolvedContact,
} from '../src/index';
import { axleCase, cases } from './fixtures/box3d-axles';
import { makeSpatial } from './fixtures/box3d-substeps';

const [version, ...lines] = readFileSync(
  new URL('./fixtures/box3d-axles.txt', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n');
const rows = lines.map((s) => s.split(' ').map(Number));
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];

for (const [id, [name, passes]] of cases.entries()) {
  it(
    'checks Box3D 0.1.0 ' + name + ' with ' + passes + ' passes, scene ' + id,
    () => {
      const native = rows.filter((r) => r[0] === id);
      expect(version).toBe('Box3D 0.1.0');
      expect(native).toHaveLength(24);
      const repeatedSpin = id === 0 || id === 1 || id === 3;
      const tilted = id === 7 || id === 8;
      const rail = id >= 10 && id < 15;
      let digest: string | undefined;
      for (const [run, advance] of steppers.entries()) {
        const { w, body, joint, wheel, substeps, thresholds, update } = axleCase(id);
        const hooks = box3DContactHooks(w, { orderedJoints: true, substeps, recycleSolids: true });
        let differences = 0;
        for (const sample of native) {
          const t = sample[2]!;
          expect(sample[1]).toBe(substeps);
          if (run && t === 13) restore(w, snapshot(w));
          update(t);
          const reports: SolvedContact[] = [];
          advance(w, 0.01, { ...hooks, postSolve: (p) => reports.push(p) });
          const colors = [...w.solver.box3D!.colors.values()].reduce(
            (mask, n) => mask | (1 << n),
            0
          );
          expect(colors).toBe(sample[3]!);
          const events = box3DJointEvents(w, thresholds).length;
          if (repeatedSpin) {
            if (events !== sample[4]) differences++;
            expect(events).toBe(+(t <= (passes === 1 ? 17 : 18)));
          } else expect(events).toBe(sample[4]!);
          const check = (values: readonly number[], at: number, tolerance: number) => {
            for (const [k, v] of values.entries())
              expect(Math.abs(v - sample[k + at]!)).toBeLessThan(tolerance);
          };
          expect(reports).toHaveLength(sample[5]! * passes);
          if (id >= 15 && id < 20) {
            expect(w.solver.cache.size).toBe(0);
            expect(!!reports[0]?.persisted).toBe(!!sample[7]);
            if (reports.length) expect(!!reports[0]?.recycled).toBe(!!sample[6]);
            check([reports.at(-1)?.normalImpulse ?? 0], 21, 0.000023);
          }
          const pos = getPosition(w, body);
          check(pos, 8, id === 11 ? 0.0084 : rail ? 0.00048 : 0.0000015);
          check(getLinearVelocity(w, body), 11, 0.000015);
          check(
            getAngularVelocity(w, body),
            14,
            repeatedSpin ? 4.85 : tilted ? 0.027 : wheel ? 0.00011 : 0.000004
          );
          check(
            getRotation(w, body),
            17,
            repeatedSpin ? 0.19 : tilted ? 0.0012 : id === 9 ? 0.0008 : 0.00001
          );
          if (rail) {
            const motor = getJointReaction(w, joint!, 'motor');
            expect(Math.abs(motor.force[0]!)).toBeLessThan(35.000001);
            check([motor.force[0]!], 26, 0.0005);
            // PhysJS predicts travel across the entire interval. The native
            // one-pass guide can cross the stop when starting far from it.
            expect(pos[0]!).toBeGreaterThanOrEqual(0.98 - 1e-10);
            expect(pos[0]!).toBeLessThanOrEqual(1.035 + 1e-10);
            if (id === 11 && t === 1) {
              expect(sample[8]).toBeGreaterThan(1.043);
              expect(pos[0]).toBeCloseTo(1.035, 9);
            }
          }
          if (wheel) {
            const drive = getJointReaction(w, joint!, 'motor');
            const turn = getJointReaction(w, joint!, 'steering');
            const { steeringAngle, spinSpeed } = getWheelState(w, joint!);
            const torque = Math.hypot(...drive.torque);
            const steering = Math.hypot(...turn.torque);
            expect(torque).toBeLessThan(3.000001);
            expect(steering).toBeLessThan(1.600001);
            check([spinSpeed], 22, repeatedSpin ? 4.85 : id === 8 ? 0.0086 : 0.000005);
            check([steeringAngle], 24, tilted ? 0.0027 : 0.000021);
            expect(Math.abs(torque - Math.abs(sample[23]!))).toBeLessThan(
              repeatedSpin ? 3.001 : 0.00004
            );
            expect(Math.abs(steering - Math.abs(sample[25]!))).toBeLessThan(
              tilted ? 0.043 : 0.00061
            );
            if (id <= 4) {
              // Radius 0.5 m, density 1 kg/m^3 gives I = pi/60 kg m^2.
              const acceleration = 3 / (Math.PI / 60);
              expect(spinSpeed).toBeCloseTo(Math.min(10, t * 0.01 * acceleration), 9);
              if (repeatedSpin && t <= 8) {
                // The native unsteered wheel adds the previous spin twice.
                const extra = id === 3 ? t * (passes - 1) : t * passes - 1;
                expect(sample[22]).toBeCloseTo((t + extra / passes) * 0.01 * acceleration, 4);
              }
            }
            if (id === 8 && t === 13) expect(turn.torque[0]).toBeLessThan(0);
          }
        }
        expect(differences).toBe(id === 1 ? 9 : repeatedSpin ? 8 : 0);
        digest ??= checksum(w);
        expect(checksum(w)).toBe(digest);
      }
    },
    120000
  );
}

it('invalidates edited footprints and matches fresh clips without carrying forces', () => {
  for (const change of ['replace', 'disable', 'zero', 'omit'] as const) {
    const { w, body } = axleCase(18);
    const hooks = box3DContactHooks(w, { orderedJoints: true, recycleSolids: true, substeps: 4 });
    const initial: SolvedContact[] = [];
    step(w, 0.01, { ...hooks, postSolve: (p) => initial.push(p) });
    expect(initial.some((p) => p.normalImpulse > 0)).toBe(true);
    const geometry = w.solver.box3D!.footprints!;
    expect(geometry.size).toBe(1);
    const [p] = [...geometry.values()][0]!;
    expect(p!.normal).toBe(0);
    expect(p!.tangent).toEqual([0, 0]);
    expect(p!.angular).toBeUndefined();
    if (change === 'replace') {
      const handle = [...w.colliders.byHandle.entries()].find(([, c]) => c.body === body)![0];
      setColliderShape(w, handle, { type: 'sphere', radius: 0.4999 });
      expect(w.solver.box3D!.footprints!.size).toBe(0);
    } else if (change === 'disable') setBodyContactRecycling(w, body, false);
    else if (change === 'zero') setContactRecycleDistance(w, 0);
    const next: SolvedContact[] = [];
    step(w, 0.01, { ...(change === 'omit' ? {} : hooks), postSolve: (p) => next.push(p) });
    expect(next.length).toBeGreaterThan(0);
    expect(next.some((p) => p.recycled)).toBe(false);
    expect(next.some((p) => p.persisted)).toBe(change === 'disable' || change === 'zero');
    expect(w.solver.cache.size).toBe(0);
    if (change === 'omit') expect(w.solver.box3D?.footprints).toBeUndefined();
  }
});

it('matches all cold tilted-sheet point identities across fresh and recycled clips', () => {
  const sheet = readFileSync(new URL('./fixtures/box3d-substeps.txt', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .filter((s) => s.startsWith('13 '))
    .map((s) => s.split(' ').map(Number));
  expect(sheet).toHaveLength(40);
  for (const distance of [0, 0.05]) {
    const { world: w, meshes } = makeSpatial(13);
    setContactRecycleDistance(w, distance);
    const hooks = box3DContactHooks(w, {
      substeps: 2,
      orderedJoints: true,
      meshes,
      movingSupports: true,
      oneSided: true,
    });
    let held = 0;
    for (const r of sheet) {
      const points: SolvedContact[] = [];
      if (r[2] === 21) restore(w, snapshot(w));
      step(w, 0.01, { ...hooks, postSolve: (p) => points.push(p) });
      expect(points).toHaveLength(2);
      expect(points[0]!.persisted).toBe(!!r[16]);
      if (points[0]!.recycled) held++;
      expect(w.solver.cache.size).toBe(0);
      expect(w.solver.box3D!.footprints!.size).toBe(1);
    }
    expect(held).toBe(distance === 0 ? 0 : 35);
  }
}, 120000);

it('recovers a wheel whose axle starts parallel to the suspension', () => {
  const { w, body, joint } = axleCase(5);
  setRotation(w, body, [Math.SQRT1_2, 0, Math.SQRT1_2, 0]);
  const hooks = box3DContactHooks(w, { orderedJoints: true, substeps: 4 });
  for (let i = 0; i < 24; i++) {
    step(w, 0.01, hooks);
    expect(Math.hypot(...getJointReaction(w, joint!, 'steering').torque)).toBeLessThan(1.600001);
    expect(Number.isFinite(getWheelState(w, joint!).spinSpeed)).toBe(true);
  }
  const [s, x, y, z] = getRotation(w, body);
  // World X component of R * localZ measures the remaining camber.
  expect(Math.abs(2 * (x! * z! + s! * y!))).toBeLessThan(0.01);
});

it('keeps ordinary spatial stepping and explicit angular momentum unchanged', () => {
  for (const integrator of ['semi-implicit-euler', 'angular-momentum'] as const) {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0], integrator });
    const b = addBody(w, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 2, 3],
      angularVelocity: [7, 3, -2],
    });
    const baseline = structuredClone(w);
    step(baseline, 0.01);
    step(w, 0.01, box3DContactHooks(w, { orderedJoints: integrator === 'angular-momentum' }));
    expect(getRotation(w, b)).toEqual(getRotation(baseline, b));
    expect(getAngularVelocity(w, b)).toEqual(getAngularVelocity(baseline, b));
  }
});
