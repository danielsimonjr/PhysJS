import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  box2DContactHooks,
  box2DJointEvents,
  checksum,
  createWasmStepper,
  getAngularVelocity,
  getJointReaction,
  getLinearVelocity,
  getPogoState,
  getPosition,
  restore,
  setMotorDrive,
  setMoverDrive,
  setPogoSpring,
  snapshot,
  step,
} from '../src/index';
import { drives, makeDrive } from './fixtures/box2d-drives';

const [version, ...lines] = readFileSync(
  new URL('./fixtures/box2d-drives.txt', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n');
const native = lines.map((s) => s.split(' ').map(Number));
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];

for (const [id, [kind]] of drives.entries()) {
  it(
    'matches ordered Box2D 3.2.0 ' +
      kind +
      ' frame loads, threshold timing and poses in scene ' +
      id,
    () => {
      expect(version).toBe('Box2D 3.2.0');
      for (const substeps of [1, 4]) {
        const rows = native.filter((r) => r[0] === id && r[1] === substeps);
        expect(rows).toHaveLength(10);
        // These initial separations are exact multiples of one pass's travel.
        const boundary = id >= 18 && substeps === 4;
        const position = boundary ? 0.000022 : 0.0000006;
        let digest: string | undefined;
        for (const [run, advance] of steppers.entries()) {
          const { w, handles, joint, thresholds } = makeDrive(id);
          const hooks = box2DContactHooks(w, { substeps });
          for (const r of rows) {
            if (run && r[2] === 6) {
              const events = box2DJointEvents(w);
              restore(w, snapshot(w));
              expect(box2DJointEvents(w)).toEqual(events);
            }
            advance(w, 0.01, hooks);
            expect(w.steps).toBe(r[2]!);
            const mask = [...w.solver.box2D!.colors.values()].reduce((s, n) => s | (1 << n), 0);
            expect(mask).toBe(r[3]!);
            const events = box2DJointEvents(w, thresholds);
            expect(events).toHaveLength(r[4]!);
            if (events[0]) {
              expect(events[0].joint).toBe(joint);
              expect(events[0].substep ?? 1).toBe(r[5]!);
            }
            const { force, torque } = getJointReaction(w, joint);
            for (const [i, v] of force.entries())
              expect(Math.abs(v - r[6 + i]!)).toBeLessThan(boundary ? 0.011 : 0.00013);
            expect(Math.abs(torque[0]! - r[8]!)).toBeLessThan(0.000022);
            for (const [j, h] of handles.entries()) {
              const index = 9 + j * 5;
              for (const [k, v] of getPosition(w, h).entries())
                expect(Math.abs(v - r[index + k]!)).toBeLessThan(position);
              for (const [k, v] of getLinearVelocity(w, h).entries())
                expect(Math.abs(v - r[index + 2 + k]!)).toBeLessThan(
                  boundary ? 0.000052 : 0.000003
                );
              expect(Math.abs(getAngularVelocity(w, h).at(-1)! - r[index + 4]!)).toBeLessThan(
                0.0000024
              );
            }
            if (kind === 'pogo') {
              const state = getPogoState(w, joint);
              expect(Math.abs(state.length - r.at(-3)!)).toBeLessThan(position);
              expect(Math.abs(state.velocity - r.at(-2)!)).toBeLessThan(
                boundary ? 0.00028 : 0.000009
              );
              expect(Math.abs(state.impulse - r.at(-1)!)).toBeLessThan(0.0000003);
            }
          }
          digest ??= checksum(w);
          expect(checksum(w)).toBe(digest);
        }
      }
    },
    60000
  );
}

it('projects each motor channel onto its own disk and preserves spring reactions after drive edits', () => {
  const { w, joint } = makeDrive(8);
  const hooks = box2DContactHooks(w, { substeps: 4 });
  step(w, 0.01, hooks);
  const motor = getJointReaction(w, joint, 'motor');
  const spring = getJointReaction(w, joint, 'spring');
  const combined = getJointReaction(w, joint);
  expect(Math.hypot(...motor.force)).toBeCloseTo(20, 11);
  expect(Math.hypot(...spring.force)).toBeCloseTo(14, 11);
  expect(Math.abs(motor.torque[0]!)).toBeCloseTo(2.25, 11);
  expect(Math.abs(spring.torque[0]!)).toBeLessThanOrEqual(1.25 + 1e-12);
  for (const [i, x] of combined.force.entries())
    expect(x).toBeCloseTo(motor.force[i]! + spring.force[i]!, 11);
  expect(combined.torque[0]).toBeCloseTo(motor.torque[0]! + spring.torque[0]!, 11);
  setMotorDrive(w, joint, { linearVelocity: [-30, 60], maxMotorForce: 2 });
  step(w, 0.01, hooks);
  expect(Math.hypot(...getJointReaction(w, joint, 'motor').force)).toBeCloseTo(2, 11);
  setMotorDrive(w, joint);
  step(w, 0.01, hooks);
  expect(getJointReaction(w, joint)).toEqual(getJointReaction(w, joint, 'spring'));
});

it('limits mover centre impulses independently without introducing torque at an offset', () => {
  const { w, joint, handles } = makeDrive(0);
  const hooks = box2DContactHooks(w);
  step(w, 0.01, hooks);
  expect(getJointReaction(w, joint).force).toEqual([12, -4]);
  setMoverDrive(w, joint, [-2, 4], [0, 5]);
  step(w, 0.01, hooks);
  expect(getJointReaction(w, joint).force).toEqual([0, 5]);
  expect(getAngularVelocity(w, handles[1]!).at(-1)).toBeCloseTo(0.3, 12);
});

it('advances the pogo spring once per pass without retaining artificial body speed', () => {
  const { w, joint, handles, thresholds } = makeDrive(10);
  const ordinary = structuredClone(w);
  const hooks = box2DContactHooks(w);
  step(w, 0.01, hooks);
  step(ordinary, 0.01);
  const speed = getPogoState(w, joint).velocity;
  expect(speed).toBeGreaterThan(0.5);
  expect(box2DJointEvents(w, thresholds)[0]!.force).toBeCloseTo(29, 11);
  expect(getPosition(w, handles[1]!)[0]).toBeGreaterThan(1);
  expect(getLinearVelocity(w, handles[1]!)[0]).toBeCloseTo(0, 11);
  expect(getLinearVelocity(ordinary, handles[1]!)[0]).toBeCloseTo(0.29 / (Math.PI * 0.25), 11);
  expect(ordinary.solver.box2D).toBeUndefined();
  setPogoSpring(w, joint, 1, 0, 0.6);
  step(w, 0.01, hooks);
  expect(getPogoState(w, joint)).toMatchObject({ velocity: speed, impulse: 0 });
  expect(box2DJointEvents(w)[0]!.force).toBe(0);
});

it('reserves a colour and reports zero load while the motor is switched off', () => {
  const { w, joint } = makeDrive(4);
  const hooks = box2DContactHooks(w);
  step(w, 0.01, hooks);
  const color = w.solver.box2D!.colors.get('j' + joint);
  setMotorDrive(w, joint);
  step(w, 0.01, hooks);
  expect(color).toBe(22);
  expect(w.solver.box2D!.colors.get('j' + joint)).toBe(color);
  expect(box2DJointEvents(w)).toEqual([{ step: 2, joint, force: 0, torque: 0 }]);
  expect(getJointReaction(w, joint).force).toEqual([0, 0]);
});
