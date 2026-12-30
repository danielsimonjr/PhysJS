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
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
  type BoxJointState,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const ordered = { constraintOrder: 'box' } as const;
const samples = (file: string) =>
  readFileSync(new URL('./fixtures/' + file + '.txt', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((s) => s.split(' ').map(Number));
const measurements = samples('loaded-drives');
function error(a: readonly number[], b: readonly number[]) {
  return Math.max(...a.map((x, i) => Math.abs(x - b[i]!)));
}

for (const dims of [2, 3] as const) {
  const planar = dims === 2;
  const data = readFileSync(new URL('./fixtures/loaded-drives.b' + dims + 'rec', import.meta.url));
  const rows = measurements.filter(([d]) => d === dims);
  it(`replays loaded Box${dims}D drives in contact, with edits and cross-backend restarts`, () => {
    const image = decodeBoxSnapshot(data, ordered);
    const before = checksum(image.world);
    const ids = [...image.joints.values()],
      bodies = [...image.bodies.values()];
    const start = [...image.jointState.values()].map((v) => v.driveImpulses!);
    expect(rows).toHaveLength(planar ? 21 : 42);
    expect(start.map((v) => v.length)).toEqual(planar ? [12, 11, 2] : [12, 11, 12, 2, 11, 11]);
    expect(start.every((v) => Math.hypot(...v) > 0.01)).toBe(true);
    if (!planar) {
      expect(start[2]![10]).toBeGreaterThan(0.1); // twist
      expect(start[2]![11]).toBeGreaterThan(0.06); // cone
      expect(start[4]![10]).toBeGreaterThan(0.08); // steering
    }
    const sums = [];
    for (const advance of [step, wasm]) {
      const result = replayBoxCommands(data, image.world, { ...image, advance });
      const { world, history, jointHistory } = result;
      sums.push(checksum(world));
      let frame = -1;
      for (const [, t, n, k, mask, fx, fy, fz, tx, ty, tz, drive, steering, ...state] of rows) {
        if (frame !== t) {
          frame = t!;
          seekFrame(world, history, frame);
          const graph = world.solver.box2D ?? world.solver.box3D!;
          expect([...graph.colors.values()].reduce((m, i) => m | (1 << i), 0)).toBe(mask!);
          expect(world.solver.options?.warmStart !== false).toBe(frame !== 4);
        }
        const lane = k!,
          id = ids[lane]!;
        const loadedWheel = !planar && lane === 1;
        const relaxed = [...jointHistory.get(frame)!.values()][lane]!.driveImpulses!;
        const { force, torque } = getJointReaction(world, id);
        const motor = getJointReaction(world, id, 'motor');
        const spring = getJointReaction(world, id, 'spring');
        const nominal = 100 * n!;
        const wheel = !planar && (lane === 1 || lane >= 4);
        if (wheel) {
          // The Box3D getter puts the two guide impulses first and adds
          // lowerSuspensionLimit (zero here), ignoring lowerSuspensionImpulse.
          expect(
            Math.abs(force[0]! - nominal * (relaxed[5]! + relaxed[6]! - relaxed[7]!))
          ).toBeLessThan(3e-6);
          expect(Math.abs(spring.force[0]! - nominal * relaxed[5]!)).toBeLessThan(1e-6);
          if (frame === 0) {
            expect(error([force[1]!, force[2]!, spring.force[0]!], [fx!, fy!, fz!])).toBeLessThan(
              4e-6
            );
            expect(force[0]!).toBeCloseTo(56.56504, 4);
            expect(tz!).toBeCloseTo(nominal * relaxed[4]!, 5);
          }
          expect(Math.hypot(...motor.torque)).toBeLessThan(3.000001);
          if (!loadedWheel) expect(Math.abs(nominal * relaxed[4]! - drive!)).toBeLessThan(6e-5);
          if (lane === 4) expect(Math.abs(nominal * relaxed[8]! - steering!)).toBeLessThan(1e-6);
        } else {
          expect(error(force, [fx!, fy!, fz!])).toBeLessThan(frame <= 1 ? 2e-5 : 0.18);
          if (!planar && lane === 2) {
            expect(Math.abs(motor.torque[2]! - drive!)).toBeLessThan(frame <= 1 ? 2e-6 : 0.001);
            // The public Box3D getter adds the swing impulse. The solver
            // applies it in the opposite direction, against increasing swing.
            if (!frame) {
              expect(tx!).toBeCloseTo(5.71445, 4);
              expect(torque[0]!).toBeCloseTo(-6.29579, 4);
            }
          } else
            expect(error(torque, planar ? [tz!] : [tx!, ty!, tz!])).toBeLessThan(
              planar ? 2e-7 : 0.04
            );
        }
        if (!lane) {
          expect(
            error(
              force.map((v, i) => v - motor.force[i]!),
              spring.force
            )
          ).toBeLessThan(1e-10);
          expect(
            error(
              torque.map((v, i) => v - motor.torque[i]!),
              spring.torque
            )
          ).toBeLessThan(1e-10);
        }
        for (let i = 0; i < 2; i++) {
          const b = bodies[lane * 3 + i + 1]!,
            target = state.slice(9 * i);
          const early = frame <= 1;
          expect(error(getPosition(world, b), target)).toBeLessThan(
            early ? 4e-7 : loadedWheel ? 0.0032 : 0.00024
          );
          expect(error(getLinearVelocity(world, b), target.slice(3))).toBeLessThan(
            loadedWheel ? 0.053 : early ? 2e-7 : 0.0016
          );
          expect(error(getAngularVelocity(world, b), target.slice(planar ? 8 : 6))).toBeLessThan(
            loadedWheel ? 1.18 : early ? 4e-7 : 0.008
          );
        }
      }
      const toggled = jointHistory.get(2)!;
      const x = [...toggled.values()].map((v) => v.driveImpulses!);
      expect(x[1]![4]).toBe(0); // spin motor off
      expect(x[1]![6]).toBeGreaterThan(0); // suspension still supported
      if (!planar) {
        expect(x[2]!.slice(6, 9)).toEqual([0, 0, 0]);
        expect(x[4]!.slice(9)).toEqual([0, 0]);
        expect(x[5]![5]).toBe(0);
      }
      seekFrame(world, history, 2);
      const continued = replayBoxCommands(commandsAfterFrame(data, 2), world, {
        ...image,
        jointState: structuredClone(toggled),
        advance: advance === step ? wasm : step,
      });
      expect(checksum(continued.world)).toEqual(sums.at(-1)!);
      expect(continued.jointState).toEqual(result.jointState);
      expect(continued.jointEvents).toEqual(
        result.jointEvents.filter((e) => e.frame > 2).map((e) => ({ ...e, frame: e.frame - 2 }))
      );
    }
    expect(checksum(image.world)).toBe(before);
    expect(sums[0]).toBe(sums[1]);
  }, 60000);

  it(`reads Box${dims}D legacy checkpoints and compares cold starts with the contact cache retained`, () => {
    const image = decodeBoxSnapshot(data, ordered);
    expect(
      [...decodeBoxSnapshot(data).jointState.values()].every((x) => x.driveImpulses === undefined)
    ).toBe(true);
    const jointState = new Map<bigint, BoxJointState>();
    for (const [id, { driveImpulses: _, ...state }] of image.jointState) jointState.set(id, state);
    const { world, history } = replayBoxCommands(data, image.world, { ...image, jointState });
    seekFrame(world, history, 1);
    const bodies = [...image.bodies.values()];
    const lane = planar ? 1 : 4;
    const ref = rows.find(([, t, , k]) => t === 1 && k === lane)!;
    expect(error(getLinearVelocity(world, bodies[3 * lane + 2]!), ref.slice(25))).toBeGreaterThan(
      0.21
    );
    const legacy = replayBoxCommands(data, image.world, { ...image, constraintOrder: 'legacy' });
    expect([...legacy.jointState.values()].every((x) => !x.driveImpulses)).toBe(true);
  }, 60000);

  it(`rejects malformed loaded Box${dims}D drive state atomically`, () => {
    const image = decodeBoxSnapshot(data, ordered),
      before = checksum(image.world);
    for (const [id, state] of image.jointState) {
      const x = state.driveImpulses!;
      const invalid = [
        x.slice(1),
        x.map(() => NaN),
        x.map(() => Infinity),
        x.map(() => Number.MAX_VALUE),
      ];
      if (x.length === 11) invalid.push(x.map((v, k) => (k === 7 ? -1 : v)));
      if (planar && x.length === 12) invalid.push(x.map((v, k) => (k === 2 ? 1 : v)));
      if (!planar && state.opcode === 0x96) invalid.push(x.map((v, k) => (k === 11 ? -1 : v)));
      for (const driveImpulses of invalid) {
        const jointState = new Map(image.jointState).set(id, { ...state, driveImpulses });
        expect(() => replayBoxCommands(data, image.world, { ...image, jointState })).toThrow(
          'drive impulse'
        );
      }
    }
    expect(checksum(image.world)).toBe(before);
  });
}

it('keeps one physical spin impulse when the native unsteered wheel warms twice', () => {
  const bytes = readFileSync(new URL('./fixtures/loaded-spin.b3rec', import.meta.url));
  const controls = samples('loaded-spin');
  expect(controls).toHaveLength(16);
  for (const advance of [step, wasm]) {
    const { world, history, bodies, joints } = replayBoxRecording(bytes, { ...ordered, advance });
    const [, b] = bodies.values(),
      [j] = joints.values();
    for (const [steered, warm, t, native, torque] of controls) {
      seekFrame(world, history, t!);
      // Uniform sphere, radius 1/2, density 1, I = pi/60.
      const delta = (3 * 0.01) / (Math.PI / 60);
      const spin = getAngularVelocity(world, b!)[2]!;
      expect(spin).toBeCloseTo((1 + t!) * delta, 6);
      expect(native!).toBeCloseTo(spin + (!steered && warm ? t! * delta : 0), 6);
      expect(getJointReaction(world, j!, 'motor').torque[2]!).toBeCloseTo(torque!, 6);
    }
  }
}, 60000);
