import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  box3DJointEvents,
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getJointReaction,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (name: string) => readFileSync(new URL('./fixtures/' + name, import.meta.url));
const samples = (name: string) =>
  read(name)
    .toString()
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(' ').map(Number));
const reference = samples('reaction.txt');
const peaks = samples('reaction-peaks.txt');
const native = {
  constraintOrder: 'box',
  reportJointReactions: true,
  wheelReplay: 'box3d-0.1.0',
} as const;
const wasm = createWasmStepper();
const error = (a: readonly number[], b: readonly number[], offset: number) =>
  Math.max(...a.map((x, i) => Math.abs(x - b[i + offset]!)));

for (const mode of [0, 1, 2, 3]) {
  const bytes = read('reaction-' + mode + '.b3rec');
  const rows = reference.filter(([m]) => m === mode);
  it(
    'matches Box3D 0.1.0 getter vectors and first qualifying spherical threshold events, run ' +
      mode,
    () => {
      const image = decodeBoxSnapshot(bytes, native);
      expect(image.reportJointReactions).toBe(true);
      const handles = [...image.joints.values()],
        ids = [...image.joints.keys()];
      expect(new Set([...image.jointState.values()].map((x) => x.opcode)).size).toBe(9);
      expect(rows).toHaveLength(14 * 19);
      const events = rows.filter((row) => row[1] && row[6]).map((row) => [row[1]!, row[4]!]);
      const sums = [];
      for (const advance of [step, wasm]) {
        const result =
          advance === step
            ? replayBoxRecording(bytes, native)
            : replayBoxCommands(bytes, image.world, { ...image, advance });
        const { world, history, jointHistory, jointEvents } = result;
        sums.push(checksum(world));
        expect(result.reportJointReactions).toBe(true);
        expect(jointEvents.map((e) => [e.frame, handles.indexOf(e.joint)])).toEqual(events);
        let current = -1,
          differences = 0;
        for (const row of rows) {
          const frame = row[1]!,
            lane = row[4]!,
            joint = handles[lane]!,
            id = ids[lane]!;
          if (frame !== current) {
            seekFrame(world, history, frame);
            current = frame;
          }
          const state = jointHistory.get(frame)!.get(id)!;
          const reading = state.nativeReaction!;
          expect(state.handle).toBe(joint);
          expect(error(reading.force, row, 7)).toBeLessThan(!frame ? 5e-6 : 1.6e-4);
          expect(error(reading.torque, row, 10)).toBeLessThan(
            !frame ? 1.5e-6 : lane === 8 ? 0.006 : lane === 2 ? 0.002 : 0.0008
          );
          expect(error(getAngularVelocity(world, state.bodyB), row, 13)).toBeLessThan(
            lane === 2 ? 0.00043 : 0.00004
          );
          if (!frame) {
            expect(image.jointState.get(id)!.nativeReaction).toEqual(reading);
            continue;
          }
          if (lane >= 6) continue;
          const thresholds = new Map([[joint, { torqueThreshold: row[5]! }]]);
          const hits = box3DJointEvents(world, thresholds, { nativeTorque: true });
          expect(hits).toHaveLength(row[6]!);
          if (box3DJointEvents(world, thresholds).length !== hits.length) differences++;
          if (frame === 1 && mode < 3) {
            // Native events contain only the ID. A threshold search bounds
            // the largest compression impulse independently of the getter.
            const [m, k, low, high] = peaks[6 * mode + lane]!;
            expect([m, k]).toEqual([mode, lane]);
            expect(high! - low!).toBeLessThan(1.6e-5);
            const count = (torqueThreshold: number) =>
              box3DJointEvents(world, new Map([[joint, { torqueThreshold }]]), {
                nativeTorque: true,
              }).length;
            expect(count(low! - 0.0018)).toBe(1);
            expect(count(high! + 0.0018)).toBe(0);
          }
          if (frame === 1 && lane === 0) {
            // Positive cone magnitude adds to motor torque only in diagnostics.
            expect(reading.torque[0]).toBeCloseTo(4, 4);
            expect(getJointReaction(world, joint, 'motor').torque[0]).toBeCloseTo(2, 4);
            expect(getJointReaction(world, joint).torque[0]).toBeCloseTo(0, 4);
            expect(hits[0]!.torque).toBeGreaterThanOrEqual(row[5]!);
          }
        }
        expect(differences).toBe([17, 12, 16, 15][mode]!);
        if (mode === 3) {
          const cut = 6;
          seekFrame(world, history, cut);
          const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...image,
            advance: advance === step ? wasm : step,
            jointState: structuredClone(jointHistory.get(cut)!),
          });
          expect(checksum(resumed.world)).toBe(sums.at(-1)!);
          expect(resumed.jointState).toEqual(result.jointState);
          for (let f = cut; f <= 18; f++)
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

it('keeps physical reactions, motion and impulses independent of the diagnostic under contact', () => {
  const bytes = read('loaded-drives.b3rec');
  const ordered = { constraintOrder: 'box' } as const;
  const plain = replayBoxRecording(bytes, ordered);
  const reported = replayBoxRecording(bytes, { ...ordered, reportJointReactions: true });
  expect(plain.jointEvents).toEqual(reported.jointEvents);
  expect(checksum(plain.world)).toBe(checksum(reported.world));
  expect(plain.wheelWarmStarts).toEqual([]);
  expect(reported.wheelWarmStarts).toEqual([]);
  for (const [f, entries] of reported.jointHistory) {
    for (const [id, { nativeReaction, bearingFrames, ...controls }] of entries) {
      expect(nativeReaction).toBeDefined();
      if (controls.opcode === 0x90) expect(bearingFrames).toHaveLength(8);
      expect(plain.jointHistory.get(f)!.get(id)).toEqual(controls);
    }
  }
  const joint = [...reported.joints.values()][2]!;
  seekFrame(reported.world, reported.history, 0);
  expect(getJointReaction(reported.world, joint).torque[0]).toBeCloseTo(-6.29579, 4);
  const full = replayBoxRecording(bytes, native);
  const rows = samples('loaded-drives.txt').filter(([dims]) => dims === 3);
  expect(rows).toHaveLength(42);
  for (const row of rows) {
    const frame = row[1]!,
      lane = row[3]!;
    const { nativeReaction } = [...full.jointHistory.get(frame)!.values()][lane]!;
    expect(error(nativeReaction!.force, row, 5)).toBeLessThan(frame ? 0.18 : 2e-6);
    expect(error(nativeReaction!.torque, row, 8)).toBeLessThan(frame ? 0.04 : 2e-6);
    if (!frame && lane === 2) expect(nativeReaction!.torque[0]).toBeCloseTo(5.71445, 4);
  }
}, 60000);

it('requires ordered 3D replay and validates saved vectors and prepared rotations', () => {
  const bytes = read('reaction-0.b3rec');
  const settings = { constraintOrder: 'box', reportJointReactions: true } as const;
  expect(() => decodeBoxSnapshot(read('loaded-drives.b2rec'), settings)).toThrow(/ordered Box3D/);
  expect(() => decodeBoxSnapshot(bytes, { reportJointReactions: true })).toThrow(/ordered Box3D/);
  expect(() => decodeBoxSnapshot(bytes, { ...settings, reportJointReactions: 1 as never })).toThrow(
    /reaction setting/
  );
  const image = decodeBoxSnapshot(bytes, settings);
  const base = [...image.jointState][8]!;
  const bad = (changes: Partial<(typeof base)[1]>) =>
    replayBoxCommands(bytes, image.world, {
      ...image,
      jointState: new Map(image.jointState).set(base[0], { ...base[1], ...changes }),
    });
  expect(() => bad({ bearingFrames: [1, 0, 0, 0, 0, 0, 0, 0] })).toThrow(/bearing frames/);
  expect(() => bad({ nativeReaction: { force: [0, 0, NaN], torque: [0, 0, 0] } })).toThrow(
    /joint reaction/
  );
  expect(() => bad({ nativeReaction: { force: [0, 0, 0], torque: [0, 0] } })).toThrow(
    /joint reaction/
  );
});
