import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getJoint,
  getJointCoordinate,
  getLinearVelocity,
  getPosition,
  getRotation,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';
import embedded from './fixtures/embedded.json';

const ordered = { constraintOrder: 'box' } as const;
const wasm = createWasmStepper();
const measurements = readFileSync(new URL('./fixtures/mixed-order.txt', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(' ').map(Number));

function data(dims: 2 | 3, file = 'mixed-order') {
  return readFileSync(new URL('./fixtures/' + file + '.b' + dims + 'rec', import.meta.url));
}

function maxError(a: readonly number[], b: readonly number[]) {
  return Math.max(...a.map((x, i) => Math.abs(x - b[i]!)));
}

for (const dims of [2, 3] as const) {
  const planar = dims === 2;

  it(`restores occupied Box${dims}D colors and reports the first qualifying ordered pass`, () => {
    const bytes = data(dims);
    const expected = measurements.filter(([d]) => d === dims);
    expect(expected).toHaveLength(42);
    const initial = decodeBoxSnapshot(bytes, ordered);
    const graph = initial.world.solver.box2D ?? initial.world.solver.box3D!;
    const ids = [...initial.joints.values()];
    const bodies = [...initial.bodies.values()];
    // The last joint was added after two mutually adjacent contacts.
    // Rebuilding with joints first would put it in color 0.
    expect(graph.colors.get('j' + ids[5])).toBe(2);
    expect(graph.colors.get('c22,23')).toBe(0);
    expect(graph.colors.get('c23,24')).toBe(1);
    const before = checksum(initial.world);
    const sums = [];
    for (const advance of [step, wasm]) {
      let calls = 0;
      const intervals: number[] = [];
      const full = replayBoxCommands(bytes, initial.world, {
        ...initial,
        advance(world, dt, hooks) {
          intervals.push(dt);
          advance(world, dt, hooks);
        },
        preSolve: () => {
          calls++;
          return true;
        },
      });
      const { world, history, jointEvents } = full;
      sums.push(checksum(world));
      expect(intervals).toEqual(Array(7).fill(Math.fround(0.01)));
      expect(world.steps).toBe(7);
      expect(calls).toBe(82);
      expect(jointEvents).toHaveLength(planar ? 16 : 11);
      expect(full.settings.contactHertz).toBe(35);
      let previous = 0;
      for (const [, frame, passes, lane, trigger, mask, ...sample] of expected) {
        if (previous !== frame) {
          previous = frame!;
          seekFrame(world, history, frame!);
          const state = world.solver.box2D ?? world.solver.box3D!;
          const occupied = [...state.colors.values()].reduce((sum, i) => sum | (1 << i), 0);
          // The spatial slider leaves a sphere contact earlier on frame seven.
          expect(occupied).toBe(!planar && frame === 7 ? mask! & ~2 : mask!);
          expect(world.solver.options?.warmStart).toBe(frame !== 4);
          if (passes !== 1) expect(state.history!.get(ids[1]!)!).toHaveLength(passes!);
        }
        const handle = ids[lane!]!;
        const events = jointEvents.filter((e) => e.frame === frame && e.joint === handle);
        expect(events).toHaveLength(trigger ? 1 : 0);
        // One stop-loaded slider per dimension crosses a pass later than
        // the independent shorter-duration native prefix. The frame agrees.
        const slider = lane === 2;
        const delayed = slider && frame === (planar ? 5 : 4);
        expect(events[0]?.substep ?? 0).toBe(delayed ? 2 : trigger!);
        const force = getJoint(world, handle)!.reaction!.force;
        if (slider && !planar) {
          // The native getter puts the guide axis last. PhysJS reports
          // the signed world-axis force, including the motor and stops.
          if (frame === 1) {
            expect(sample[2]!).toBeCloseTo(687.31, 2);
            expect(force[0]!).toBeCloseTo(684.93, 2);
            expect(force[2]!).toBeCloseTo(0, 9);
          }
        } else expect(maxError(force, sample.slice(0, 3))).toBeLessThan(slider ? 0.21 : 0.003);
        for (let i = 0; i < 3; i++) {
          const body = bodies[4 * lane! + i + 1]!;
          const target = sample.slice(3 + 7 * i, 10 + 7 * i);
          expect(maxError(getPosition(world, body).slice(0, 2), target)).toBeLessThan(
            slider ? (planar ? 0.00027 : 0.004) : 1.7e-6
          );
          expect(
            maxError(getLinearVelocity(world, body).slice(0, 2), target.slice(2))
          ).toBeLessThan(slider ? (planar ? 0.027 : 0.163) : 1.7e-6);
          expect(
            maxError(getAngularVelocity(world, body), target.slice(planar ? 6 : 4))
          ).toBeLessThan(slider ? (planar ? 0.00021 : 0.0061) : 5e-7);
        }
      }
      // Resume at a tuning boundary with the opposite backend. The world
      // snapshot contains graph colors and row caches, bindings live alongside.
      seekFrame(world, history, 2);
      const resumed = replayBoxCommands(commandsAfterFrame(bytes, 2), world, {
        ...initial,
        config: full.settings,
        jointState: structuredClone(full.jointHistory.get(2)!),
        advance: advance === step ? wasm : step,
      });
      expect(checksum(resumed.world)).toBe(sums.at(-1)!);
      expect(resumed.jointState).toEqual(full.jointState);
      expect(resumed.jointEvents).toEqual(
        jointEvents.filter((e) => e.frame > 2).map((e) => ({ ...e, frame: e.frame - 2 }))
      );
    }
    expect(checksum(initial.world)).toBe(before);
    expect(sums[0]).toEqual(sums[1]);
  }, 60000);

  it(`compares Box${dims}D stop capture and motor reversal in a populated mixed graph`, () => {
    const bytes = data(dims, 'embedded');
    const image = decodeBoxSnapshot(bytes, ordered);
    const [, , , wheel, , , slider, hinge] = image.joints.values();
    const tire = getJoint(image.world, wheel!)!.bodyB;
    const original = replayBoxRecording(bytes);
    seekFrame(original.world, original.history, 1);
    expect(Math.abs(getJointCoordinate(original.world, hinge!).speed)).toBeGreaterThan(0.64);
    for (const advance of [step, wasm]) {
      const { world, history } = replayBoxRecording(bytes, { ...ordered, advance });
      for (const [frame, row] of embedded[dims].entries()) {
        seekFrame(world, history, frame);
        const u = getJointCoordinate(world, slider!),
          v = getJointCoordinate(world, hinge!);
        expect(Math.abs(u.position - row[0]!)).toBeLessThan(planar ? 8e-9 : 0.00119);
        expect(Math.abs(u.speed - row[1]!)).toBeLessThan(planar || frame === 1 ? 7e-8 : 0.006);
        expect(Math.abs(v.position - row[2]!)).toBeLessThan(planar ? 0.00163 : 0.00301);
        expect(Math.abs(v.speed - row[3]!)).toBeLessThan(
          frame === 1 ? 8.5e-6 : planar ? 0.0081 : 0.0151
        );
        expect(Math.abs(getAngularVelocity(world, tire).at(-1)! - row[7]!)).toBeLessThan(1e-6);
      }
    }
  }, 60000);

  it(`compares live edits to Box${dims}D drive speeds and preserves legacy defaults`, () => {
    const bytes = data(dims, 'link-controls');
    const legacy = replayBoxRecording(bytes);
    expect(checksum(replayBoxRecording(bytes, { constraintOrder: 'legacy' }).world)).toBe(
      checksum(legacy.world)
    );
    expect(legacy.world.steps).toBe(10);
    const wheel = planar ? [0, -3, -3, -3, -3] : [0, -2.999932289, -3, -2.999842167, -2.999340296];
    const sphere = [0, 0.5, 1.654995918, 0.5000000596, 0.5];
    for (const advance of [step, wasm]) {
      const { world, history } = replayBoxRecording(bytes, { ...ordered, advance });
      expect(world.steps).toBe(5);
      for (let i = 0; i < 5; i++) {
        seekFrame(world, history, i + 1);
        const records = [...world.joints.byHandle.values()];
        const body = (kind: string) => records.find((j) => j.type === kind)!.bodyB;
        expect(getLinearVelocity(world, body('motor'))[0]!).toBeCloseTo(i ? 1 : 0, 9);
        expect(getAngularVelocity(world, body('motor')).at(-1)!).toBeCloseTo(i ? 2 : 0, 9);
        expect(Math.abs(getAngularVelocity(world, body('wheel')).at(-1)! - wheel[i]!)).toBeLessThan(
          2.2e-7
        );
        if (!planar)
          expect(
            Math.abs(getAngularVelocity(world, body('spherical'))[2]! - sphere[i]!)
          ).toBeLessThan(0.0058);
      }
    }
  }, 60000);

  it(`reuses and advances imported Box${dims}D weld impulses inside the mixed schedule`, () => {
    const bytes = data(dims, 'weld-checkpoint-4-1');
    const rows = readFileSync(new URL('./fixtures/weld-checkpoint.txt', import.meta.url), 'utf8')
      .trim()
      .split('\n')
      .slice(1)
      .map((line) => line.split(' ').map(Number))
      .filter(([d, n, w]) => d === dims && n === 4 && w === 1);
    for (const advance of [step, wasm]) {
      const replay = replayBoxRecording(bytes, { ...ordered, advance });
      const ids = [...replay.joints.keys()];
      for (const row of rows) {
        const frame = row[3]!,
          id = ids[row[4]!]!;
        const wrench = replay.jointHistory
          .get(frame)!
          .get(id)!
          .weldImpulses!.map((x) => x * 400);
        expect(maxError(wrench, row.slice(6, 12))).toBeLessThan(0.0018);
        if (frame)
          expect(
            replay.jointEvents.filter((e) => e.frame === frame && e.jointId === id)
          ).toHaveLength(row[5]!);
      }
    }
  }, 60000);

  it(`defers Box${dims}D impact decisions to the end of the ordered interval`, () => {
    for (const advance of [step, wasm]) {
      const fractions: number[] = [];
      const r = replayBoxRecording(data(dims, 'ccd-callback'), {
        ...ordered,
        advance,
        preContinuous(hit) {
          fractions.push(hit.fraction);
          return true;
        },
      });
      expect(fractions).toHaveLength(1);
      expect(fractions[0]!).toBeCloseTo(0.5025, 7);
      expect(getPosition(r.world, [...r.bodies.values()][1]!)[0]!).toBeCloseTo(3.005, 6);
    }
  });

  it(`rejects conflicting Box${dims}D mixed replay controls before simulation`, () => {
    const bytes = data(dims);
    const source = decodeBoxSnapshot(bytes, ordered);
    const saved = checksum(source.world);
    expect(() => decodeBoxSnapshot(bytes, { constraintOrder: 'other' as never })).toThrow(
      'constraint order'
    );
    for (const conflict of [
      { rotationIntegration: 'exponential' },
      { continuousResponse: 'immediate' },
      { weldSolver: 'iterative' },
      { useContactDefaults: false },
    ] as const) {
      expect(() => replayBoxCommands(bytes, source.world, { ...source, ...conflict })).toThrow(
        'ordered Box'
      );
    }
    expect(checksum(source.world)).toBe(saved);
  });
}

it('applies a pending Box3D inverse tensor to torque once per ordered pass', () => {
  for (const advance of [step, wasm]) {
    const r = replayBoxRecording(data(3, 'mixed-torque'), { ...ordered, advance });
    const id = [...r.bodies.values()][0]!;
    expect(r.massHistory.get(1)!.pendingWorldInertia.size).toBe(0);
    seekFrame(r.world, r.history, 1);
    expect(getRotation(r.world, id)[3]!).toBeCloseTo(0.004975161515, 8);
    expect(getAngularVelocity(r.world, id)[2]!).toBeCloseTo(0.3970247507, 6);
    // The refreshed tensor applies on the next frame. PhysJS damps the
    // new acceleration as well as the old velocity once it is current.
    seekFrame(r.world, r.history, 2);
    expect(Math.abs(getAngularVelocity(r.world, id)[2]! - 0.4884387255)).toBeLessThan(0.0005);
  }
});
