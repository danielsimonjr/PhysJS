import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  getWheelState,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (name: string) => readFileSync(new URL('./fixtures/' + name, import.meta.url));
const sample = read('wheel-reversal.txt')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(' ').map(Number));
const native = { constraintOrder: 'box', wheelReplay: 'box3d-0.1.0' } as const;
const wasm = createWasmStepper();
const inertia = Math.PI / 60; // solid 0.5 m sphere, density 1

for (const mode of [0, 1, 2, 3]) {
  const bytes = read('wheel-reversal-' + mode + '.b3rec');
  const rows = sample.filter(([m]) => m === mode);
  it(
    'replays Box3D 0.1.0 wheel impulses, stops and reversals, run ' + mode,
    () => {
      const decoded = decodeBoxSnapshot(bytes, native);
      expect(decoded.wheelReplay).toBe(native.wheelReplay);
      expect(rows).toHaveLength(19 * 8);
      const expectedEvents = rows
        .filter(([, t, , , , , event]) => t && event)
        .map((r) => [r[1]!, r[4]!]);
      const handles = [...decoded.joints.values()];
      const ids = [...decoded.joints.keys()];
      const sums = [];
      for (const advance of [step, wasm]) {
        const full =
          advance === step
            ? replayBoxRecording(bytes, native)
            : replayBoxCommands(bytes, decoded.world, { ...decoded, advance });
        const { world, history, jointEvents, jointHistory, wheelWarmStarts } = full;
        expect(full.wheelReplay).toBe(native.wheelReplay);
        sums.push(checksum(world));
        expect(jointEvents.map((e) => [e.frame, handles.indexOf(e.joint)])).toEqual(expectedEvents);
        if (mode === 2) expect(wheelWarmStarts).toEqual([]);
        const warmed = new Set<string>();
        for (const {
          jointId,
          joint,
          frame,
          substep,
          extraAngularImpulse: extra,
        } of wheelWarmStarts) {
          const lane = handles.indexOf(joint);
          expect(jointId).toBe(ids[lane]!);
          const row = rows[frame * 8 + lane]!;
          expect(row[5]).toBe(0); // steering disables the additional impulse
          expect(substep).toBeLessThanOrEqual(row[2]!);
          expect(substep > 1 || !!row[3]).toBe(true);
          expect(Math.hypot(...extra)).toBeGreaterThan(0);
          const key = [frame, substep, lane].join(',');
          expect(warmed.has(key)).toBe(false);
          warmed.add(key);
        }
        let frame = -1;
        for (const [
          ,
          t,
          n,
          w,
          k,
          steered,
          ,
          speed,
          torque,
          angle,
          steering,
          ax,
          ay,
          az,
          bx,
          by,
          bz,
          x,
          v,
        ] of rows) {
          const lane = k!;
          if (t !== frame) {
            frame = t!;
            seekFrame(world, history, frame);
            expect(world.solver.options?.warmStart !== false).toBe(!!w);
          }
          const id = handles[lane]!;
          const {
            bodyA: a,
            bodyB: b,
            driveImpulses: cache,
          } = jointHistory.get(frame)!.get(ids[lane]!)!;
          const state = getWheelState(world, id);
          expect(Math.abs(state.spinSpeed - speed!)).toBeLessThan(1.2e-5);
          expect(Math.abs(state.steeringAngle - angle!)).toBeLessThan(1e-6);
          expect(Math.abs(cache![4]! * 100 * n! - torque!)).toBeLessThan(4.5e-5);
          expect(Math.abs(cache![8]! * 100 * n! - steering!)).toBeLessThan(4e-6);
          expect(
            Math.abs(Math.hypot(...getJointReaction(world, id, 'motor').torque) - Math.abs(torque!))
          ).toBeLessThan(4.5e-5);
          if (!steered) expect(getJointReaction(world, id, 'steering').torque).toEqual([0, 0, 0]);
          expect(Math.abs(getPosition(world, b)[0]! - x!)).toBeLessThan(8e-9);
          expect(Math.abs(getLinearVelocity(world, b)[0]! - v!)).toBeLessThan(6e-7);
          const wa = getAngularVelocity(world, a),
            wb = getAngularVelocity(world, b);
          const expected = [ax, ay, az, bx, by, bz];
          expect(
            Math.max(...[...wa, ...wb].map((value, k) => Math.abs(value - expected[k]!)))
          ).toBeLessThan(2.6e-5);
          if (lane === 1 || lane === 2)
            for (let i = 0; i < 3; i++) expect(Math.abs(wa[i]! + wb[i]!)).toBeLessThan(1e-9);
          if (lane === 0 && t) {
            for (let sub = 1; sub <= n!; sub++)
              expect(warmed.has([t, sub, lane].join(','))).toBe(sub > 1 || !!w);
          }
        }
        if (mode === 0 || mode === 3) {
          // Steering is dormant. Continue on the other backend and re-enable it.
          const cut = mode === 0 ? 5 : 12;
          seekFrame(world, history, cut);
          expect(jointHistory.get(cut)!.get(ids[3]!)!.driveImpulses![8]).not.toBe(0);
          const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...decoded,
            advance: advance === step ? wasm : step,
            jointState: structuredClone(jointHistory.get(cut)!),
          });
          expect(checksum(resumed.world)).toBe(sums.at(-1)!);
          expect(resumed.jointState).toEqual(full.jointState);
          expect(resumed.wheelWarmStarts).toEqual(
            wheelWarmStarts
              .filter((e) => e.frame > cut)
              .map((e) => ({ ...e, frame: e.frame - cut }))
          );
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

it('keeps physical wheel replay as default and exposes the historical excess impulse separately', () => {
  const bytes = read('wheel-reversal-0.b3rec');
  const ordered = { constraintOrder: 'box' } as const;
  const ordinary = replayBoxRecording(bytes, ordered);
  const explicit = replayBoxRecording(bytes, { ...ordered, wheelReplay: 'physical' });
  const historical = replayBoxRecording(bytes, native);
  expect(checksum(ordinary.world)).toBe(checksum(explicit.world));
  expect(ordinary.wheelWarmStarts).toEqual([]);
  expect(explicit.wheelWarmStarts).toEqual([]);
  const handles = [...ordinary.joints.values()];
  const arm = handles[0]!;
  for (const run of [ordinary, historical]) {
    seekFrame(run.world, run.history, 0);
    const before = getWheelState(run.world, arm).spinSpeed;
    seekFrame(run.world, run.history, 1);
    const after = getWheelState(run.world, arm).spinSpeed;
    const nominal = getJointReaction(run.world, arm, 'motor').torque[2]!;
    const applied = inertia * (after - before);
    const extra =
      run.wheelWarmStarts.find((e) => e.frame === 1 && e.joint === arm)?.extraAngularImpulse[2] ??
      0;
    expect(nominal).toBeCloseTo(3, 6);
    expect(applied).toBeCloseTo(0.01 * nominal + extra, 7);
    expect(applied / 0.01).toBeCloseTo(run === ordinary ? 3 : 6, 5);
  }
  // With the two free bodies the old positive drive cancels the first reversed impulse.
  const output = (frame: number) => {
    seekFrame(historical.world, historical.history, frame);
    return getWheelState(historical.world, handles[1]!).spinSpeed;
  };
  expect(output(2)).toBeCloseTo(output(1), 6);
  expect(output(8)).toBeLessThan(output(7));
  output(8);
  expect(getJointReaction(historical.world, handles[1]!, 'motor').torque[2]).toBeCloseTo(0);
  expect(
    historical.wheelWarmStarts.find((e) => e.frame === 8 && e.joint === handles[1])!
      .extraAngularImpulse[2]
  ).toBeCloseTo(-0.03, 7);
  expect(ordinary.jointEvents.some((e) => e.frame === 1 && e.joint === handles[7])).toBe(true);
  expect(historical.jointEvents.some((e) => e.frame === 1 && e.joint === handles[7])).toBe(false);
}, 120000);

it('requires an explicit ordered Box3D replay for the historical wheel behavior', () => {
  const planar = read('loaded-drives.b2rec'),
    spatial = read('loaded-spin.b3rec');
  expect(() => decodeBoxSnapshot(planar, native)).toThrow(/ordered Box3D/);
  expect(() => replayBoxRecording(spatial, { wheelReplay: native.wheelReplay })).toThrow(
    /ordered Box3D/
  );
  const image = decodeBoxSnapshot(spatial, native);
  expect(() =>
    replayBoxCommands(spatial, image.world, { ...image, constraintOrder: 'legacy' })
  ).toThrow(/ordered Box3D/);
  expect(() =>
    replayBoxCommands(spatial, image.world, { ...image, wheelReplay: 'other' as never })
  ).toThrow(/wheel replay/);
});

it('retains the extra spin through contact and drive edits in a loaded scene', () => {
  const bytes = read('loaded-drives.b3rec');
  const rows = read('loaded-drives.txt')
    .toString()
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(' ').map(Number))
    .filter(([dims, , , lane]) => dims === 3 && lane === 1);
  expect(rows).toHaveLength(7);
  for (const advance of [step, wasm]) {
    const replay = replayBoxRecording(bytes, { ...native, advance });
    const { world, history } = replay;
    const bodies = [...replay.bodies.values()].slice(4, 6);
    expect(replay.wheelWarmStarts.length).toBeGreaterThan(0);
    for (const row of rows) {
      const frame = row[1]!;
      seekFrame(world, history, frame);
      // Driven wheel and the free sphere touching it, in XYZ order.
      for (const [i, body] of bodies.entries()) {
        const expected = row.slice(13 + i * 9);
        const error = (values: number[], offset: number) =>
          Math.max(...values.map((v, k) => Math.abs(v - expected[offset + k]!)));
        expect(error(getPosition(world, body), 0)).toBeLessThan(0.000123);
        expect(error(getLinearVelocity(world, body), 3)).toBeLessThan(0.000022);
        expect(error(getAngularVelocity(world, body), 6)).toBeLessThan(0.00011);
      }
    }
  }
}, 60000);
