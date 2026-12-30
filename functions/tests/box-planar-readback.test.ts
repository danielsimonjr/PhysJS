import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getJointCoordinate,
  getJointReaction,
  getPogoState,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (name: string) => readFileSync(new URL('./fixtures/' + name, import.meta.url));
const reference = read('planar-reaction.txt')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(' ').map(Number));
const ordered = { constraintOrder: 'box' } as const;
const native = { ...ordered, reportJointReactions: true, distanceReplay: 'box2d-3.2.0' } as const;
const wasm = createWasmStepper();

for (const mode of [0, 1, 2]) {
  const bytes = read('planar-reaction-' + mode + '.b2rec');
  const rows = reference.filter(([m]) => m === mode);
  it(
    'checks all Box2D reaction and separation gauges under control and time-step edits, run ' +
      mode,
    () => {
      const image = decodeBoxSnapshot(bytes, native);
      const handles = [...image.joints.values()],
        ids = [...image.joints.keys()];
      expect(new Set([...image.jointState.values()].map((x) => x.opcode)).size).toBe(9);
      expect(rows).toHaveLength(12 * 13);
      const events = rows.filter((r) => r[1] && r[4]).map((r) => [r[1]!, r[3]!]);
      const sums = [];
      for (const advance of [step, wasm]) {
        const result =
          advance === step
            ? replayBoxRecording(bytes, native)
            : replayBoxCommands(bytes, image.world, { ...image, advance });
        const { world, history, jointHistory, jointEvents } = result;
        sums.push(checksum(world));
        expect(result.distanceReplay).toBe(native.distanceReplay);
        expect(result.reportJointReactions).toBe(true);
        expect(jointEvents.map((e) => [e.frame, handles.indexOf(e.joint)])).toEqual(events);
        let current = -1;
        for (const row of rows) {
          const frame = row[1]!,
            lane = row[3]!,
            joint = handles[lane]!,
            id = ids[lane]!;
          if (frame !== current) {
            seekFrame(world, history, frame);
            current = frame;
          }
          const state = jointHistory.get(frame)!.get(id)!;
          const reading = state.nativeReaction!;
          expect(state.handle).toBe(joint);
          if (!frame) expect(reading).toEqual(image.jointState.get(id)!.nativeReaction!);
          const {
            force,
            torque,
            linearSeparation,
            angularSeparation,
            motorForce,
            motorTorque,
            springForce,
          } = reading;
          expect(force).toHaveLength(2);
          expect(torque).toHaveLength(1);
          expect(
            Math.max(Math.abs(force[0]! - row[5]!), Math.abs(force[1]! - row[6]!))
          ).toBeLessThan(frame ? 0.0011 : 0.000004);
          expect(Math.abs(torque[0]! - row[7]!)).toBeLessThan(frame ? 0.0005 : 0.000001);
          if (lane === 9 || lane === 10) {
            expect(linearSeparation).toBeUndefined();
            expect(angularSeparation).toBeUndefined();
          } else {
            expect(Math.abs(linearSeparation! - row[8]!)).toBeLessThan(0.000004);
            expect(Math.abs(angularSeparation! - row[9]!)).toBeLessThan(0.0001);
          }
          if ([0, 1, 2, 11].includes(lane))
            expect(Math.abs(motorForce! - row[10]!)).toBeLessThan(0.000001);
          else expect(motorForce).toBeUndefined();
          if ([3, 4].includes(lane))
            expect(Math.abs(motorTorque! - row[10]!)).toBeLessThan(0.000004);
          else expect(motorTorque).toBeUndefined();
          if (lane <= 1) expect(Math.abs(springForce! - row[11]!)).toBeLessThan(0.00012);
          else expect(springForce).toBeUndefined();
          if ([0, 1, 2, 4, 11].includes(lane)) {
            const { position, speed } = getJointCoordinate(world, joint);
            expect(Math.abs(position - row[12]!)).toBeLessThan(0.000008);
            if (lane >= 2) expect(Math.abs(speed - row[13]!)).toBeLessThan(0.00011);
          }
          if (lane === 1 && mode === 2) {
            if (frame === 7) expect(motorForce).toBe(0); // cold on spring disable
            if (frame === 10) expect(springForce).toBeCloseTo(-1.25, 5);
            if (frame === 11)
              expect(state.axisImpulses).toEqual({
                guide: [],
                motor: 0,
                lower: 0,
                upper: 0,
                spring: 0,
              });
          }
          if (lane === 10) {
            const { length, velocity, impulse } = getPogoState(world, joint);
            expect(Math.abs(impulse - row[11]!)).toBeLessThan(5e-8);
            expect(Math.abs(length - row[12]!)).toBeLessThan(0.000002);
            expect(Math.abs(velocity - row[13]!)).toBeLessThan(0.00002);
            for (const [i, value] of getJointReaction(world, joint).force.entries())
              expect(value).toBeCloseTo(force[i]!, 11);
            if (frame < 3) {
              expect(getJointReaction(world, joint, 'spring').force).toEqual([...force]);
              expect(Math.hypot(...force)).toBeCloseTo(mode === 2 && frame === 2 ? 64 : 16, 4);
            }
          }
        }
        // Continue a disabled pogo and an inactive distance drive on the other stepper.
        if (mode !== 1) {
          const cut = mode === 2 ? 2 : 7;
          seekFrame(world, history, cut);
          const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...image,
            advance: advance === step ? wasm : step,
            jointState: structuredClone(jointHistory.get(cut)!),
          });
          expect(checksum(resumed.world)).toBe(sums.at(-1)!);
          for (let f = cut; f <= 12; f++)
            expect(resumed.jointHistory.get(f - cut)).toEqual(jointHistory.get(f));
          expect(resumed.jointEvents).toEqual(
            jointEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
          );
        }
      }
      expect(sums[0]).toBe(sums[1]!);
    },
    120000
  );
}

it('keeps inactive distance channels out of ordinary replay and transfers them only on explicit warm starts', () => {
  const bytes = read('planar-reaction-0.b2rec');
  const physical = replayBoxRecording(bytes, ordered);
  const reports = replayBoxRecording(bytes, {
    ...ordered,
    reportJointReactions: true,
    distanceReplay: 'physical',
  });
  const historical = replayBoxRecording(bytes, native);
  expect(checksum(physical.world)).toBe(checksum(reports.world));
  expect(physical.jointEvents).toEqual(reports.jointEvents);
  const id = [...physical.joints.keys()][1]!;
  const samples = (replay: typeof physical, f: number) => replay.jointHistory.get(f)!.get(id)!;
  expect(samples(physical, 0).nativeReaction).toBeUndefined();
  expect(samples(reports, 7).nativeReaction!.motorForce).toBe(0);
  expect(samples(historical, 7).nativeReaction!.motorForce).toBeCloseTo(6, 5);
  expect(samples(historical, 10).nativeReaction!.springForce).toBeCloseTo(-5, 5);
  expect(samples(reports, 10).nativeReaction!.springForce).toBe(0);
  expect(checksum(historical.world)).not.toBe(checksum(physical.world));
}, 60000);

it('checks dimensionality, finite gauges and replay settings before restoring a binding', () => {
  const bytes = read('planar-reaction-0.b2rec');
  expect(() => decodeBoxSnapshot(bytes, { reportJointReactions: true })).toThrow(/ordered Box2D/);
  expect(() => decodeBoxSnapshot(bytes, { distanceReplay: native.distanceReplay })).toThrow(
    /ordered Box2D/
  );
  expect(() => decodeBoxSnapshot(bytes, { ...ordered, distanceReplay: 'other' as never })).toThrow(
    /distance replay/
  );
  expect(() => decodeBoxSnapshot(read('reaction-0.b3rec'), native)).toThrow(/ordered Box2D/);
  const image = decodeBoxSnapshot(bytes, native);
  const [id, state] = [...image.jointState][0]!;
  const invalid = (patch: Partial<NonNullable<typeof state.nativeReaction>>) =>
    replayBoxCommands(bytes, image.world, {
      ...image,
      jointState: new Map(image.jointState).set(id, {
        ...state,
        nativeReaction: { ...state.nativeReaction!, ...patch },
      }),
    });
  expect(() => invalid({ torque: [0, 0, 0] })).toThrow(/joint reaction/);
  expect(() => invalid({ force: [0, 0, 0] })).toThrow(/joint reaction/);
  expect(() => invalid({ springForce: NaN })).toThrow(/joint gauge/);
  expect(() => invalid({ angularSeparation: Infinity })).toThrow(/joint gauge/);
});
