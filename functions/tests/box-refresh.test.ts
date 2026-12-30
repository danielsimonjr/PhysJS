import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  box2DJointEvents,
  box3DJointEvents,
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getLinearVelocity,
  getPosition,
  inspectBoxRecording,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxFilterShape,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (suffix: string) =>
  readFileSync(new URL('./fixtures/refresh-' + suffix, import.meta.url));
const wasm = createWasmStepper();
const mode = {
  sensorTiming: 'box',
  sensorCallbacks: 'box',
  sleepOrder: 'box',
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  reportContactEvents: true,
  reportHitEvents: true,
  reportContactImpulses: true,
  reportJointReactions: true,
} as const;
const id = (slot: number) => (BigInt(slot) << 32n) | 1n;
const slot = (value: bigint) => Number(value >> 32n);

// Reject just the second chain segment or the whole mesh before distance.
// Box3D 0.1.0 cannot turn a visiting mesh into a convex proxy.
function watch(dims: number) {
  const calls: string[] = [];
  function customFilter(a: BoxFilterShape, b: BoxFilterShape) {
    expect(a.sensorQuery).toBe(true);
    expect(b.sensorQuery).toBe(true);
    expect(b.triangleIndex).toBeUndefined();
    const pass = slot(b.shapeId!) !== (dims === 2 ? 9 : 8);
    calls.push([a.shapeId, b.shapeId, +pass].join(','));
    return pass;
  }
  return { calls, customFilter };
}
for (const dims of [2, 3] as const) {
  for (const loaded of [0, 1]) {
    const bytes = read(loaded + '.b' + dims + 'rec');
    const rows = read(loaded + '-b' + dims + '.csv')
      .toString()
      .trim()
      .split('\n')
      .map((r) => r.split(','));
    const samples = (type: string) => rows.filter((r) => r[1] === type);
    it(
      'matches Box' + dims + 'D collision-only frames, loads and callbacks, image ' + loaded,
      () => {
        const initial = decodeBoxSnapshot(bytes, mode);
        const trace = watch(dims);
        let advances = 0;
        const run = replayBoxRecording(bytes, {
          ...mode,
          customFilter: trace.customFilter,
          advance(w, dt, hooks) {
            expect(dt).toBeGreaterThan(0);
            advances++;
            step(w, dt, hooks);
          },
        });
        expect(advances).toBe(2);
        expect(run.history.frames).toHaveLength(9);
        expect(trace.calls).toEqual(samples('F').map((r) => r.slice(2).join(',')));
        for (const [index, , sensor, ...visitors] of samples('V'))
          expect(run.sensorStateHistory.get(Number(index))!.visitors.get(BigInt(sensor!))).toEqual(
            visitors.map(BigInt)
          );
        for (const [type, code] of [
          ['sensorBegin', 'B'],
          ['sensorEnd', 'E'],
        ] as const)
          expect(
            run.sensorEvents
              .filter((e) => e.type === type)
              .map((e) => [e.frame, e.sensorShapeId, e.visitorShapeId].join(','))
          ).toEqual(samples(code).map(([frame, , a, b]) => [frame, a, b].join(',')));
        for (const [type, code] of [
          ['contactBegin', 'C'],
          ['contactEnd', 'X'],
        ] as const)
          expect(
            run.contactEvents
              .filter((e) => e.type === type)
              .map((e) => [e.frame, slot(e.shapeIdA!), slot(e.shapeIdB!), e.contactSlot].join(','))
          ).toEqual(samples(code).map(([frame, , a, b, k]) => [frame, a, b, k].join(',')));
        const other = watch(dims);
        const second = replayBoxRecording(bytes, {
          ...mode,
          customFilter: other.customFilter,
          advance: wasm,
        });
        expect(other.calls).toEqual(trace.calls);
        expect(second.history.frames).toEqual(run.history.frames);
        expect(second.contactEvents).toEqual(run.contactEvents);
        expect(second.sensorEvents).toEqual(run.sensorEvents);
        expect(second.bodyEvents).toEqual(run.bodyEvents);
        expect(second.jointEvents).toEqual(run.jointEvents);
        const free = run.bodies.get(id(5))!;
        const ball = run.bodies.get(id(4))!;
        const digest = checksum(run.world);
        let elapsed = 0,
          steps = 0;
        for (const row of samples('S')) {
          const i = Number(row[0]),
            dt = Number(row[2]);
          elapsed += dt;
          if (dt) steps++;
          seekFrame(run.world, run.history, i);
          expect(run.world.time).toBeCloseTo(elapsed, 9);
          expect(run.world.steps).toBe(steps);
          expect(getPosition(run.world, free)[0]!).toBeCloseTo(Number(row[3]), 6);
          // Six single-precision updates on a 2 m/s baseline in the native probe.
          expect(Math.abs(getLinearVelocity(run.world, free)[0]! - Number(row[4]))).toBeLessThan(
            3 * 2 ** -22
          );
          expect(getPosition(run.world, ball)[0]!).toBeCloseTo(Number(row[5]), 7);
          const joint = run.jointHistory.get(i)!.get(id(1))!;
          expect(joint.nativeReaction!.force[0]!).toBeCloseTo(Number(row[6]), 5);
          expect(run.bodyEvents.filter((e) => e.frame === i)).toHaveLength(Number(row[7]));
          expect(run.jointEvents.filter((e) => e.frame === i)).toHaveLength(Number(row[8]));
          expect(run.hitEvents.filter((e) => e.frame === i)).toHaveLength(Number(row[9]));
          if (!dt) {
            expect(run.contactImpulseHistory.get(i)).toEqual([]);
            expect((dims === 2 ? box2DJointEvents : box3DJointEvents)(run.world)).toEqual([]);
          }
        }
        const cut = loaded ? 3 : 5;
        seekFrame(run.world, run.history, cut);
        restore(run.world, snapshot(run.world));
        const resume = watch(dims);
        const next = replayBoxCommands(commandsAfterFrame(bytes, cut), run.world, {
          ...mode,
          advance: wasm,
          customFilter: resume.customFilter,
          bodies: run.bodies,
          config: initial.config,
          continuous: false,
          ...run.massHistory.get(cut)!,
          shapeParts: run.shapeParts,
          shapeFilters: run.filterHistory.get(cut)!,
          subscriptions: run.subscriptionHistory.get(cut)!,
          surfaces: run.surfaceHistory.get(cut)!,
          sensorState: run.sensorStateHistory.get(cut)!,
          contactState: run.contactHistory.get(cut)!,
          jointState: run.jointHistory.get(cut)!,
        });
        expect(checksum(next.world)).toBe(digest);
        expect(resume.calls).toEqual(
          samples('F')
            .filter((r) => Number(r[0]) > cut)
            .map((r) => r.slice(2).join(','))
        );
        for (const key of [
          'pairEvents',
          'sensorEvents',
          'contactEvents',
          'bodyEvents',
          'jointEvents',
        ] as const)
          expect(next[key].map((e) => ({ ...e, frame: e.frame + cut }))).toEqual(
            run[key].filter((e) => e.frame > cut)
          );
      },
      30000
    );
  }
  it(
    'retains paused Box' + dims + 'D impulses only until separation',
    () => {
      const bytes = read('cache.b' + dims + 'rec');
      const rows = read('cache-b' + dims + '.csv')
        .toString()
        .trim()
        .split('\n')
        .map((row) => row.split(',').map(Number));
      const run = replayBoxRecording(bytes, mode);
      const second = replayBoxRecording(bytes, { ...mode, advance: wasm });
      expect(second.history.frames).toEqual(run.history.frames);
      expect(second.contactEvents).toEqual(run.contactEvents);
      expect(second.contactImpulseHistory).toEqual(run.contactImpulseHistory);
      const ball = run.bodies.get(id(2))!;
      for (const row of rows) {
        const i = row[0]!;
        seekFrame(run.world, run.history, i);
        expect(run.world.solver.touching.size).toBe(row[2]!);
        const impulses = [...run.world.solver.cache.values()].flat();
        expect(impulses).toHaveLength(row[3] ? 1 : 0);
        expect(impulses[0]?.normal ?? 0).toBeCloseTo(row[3]!, 7);
        const solved = run.contactImpulseHistory.get(i)!;
        if (row[1]) {
          expect(solved).toHaveLength(1);
          expect(solved[0]!.normalImpulse).toBeCloseTo(row[3]!, 7);
          expect(Math.abs(solved[0]!.totalNormalImpulse - row[4]!)).toBeLessThan(1e-6);
        } else {
          // The last native manifold readback is not an impulse transferred on this frame.
          expect(solved).toEqual([]);
        }
        const changes = run.contactEvents.filter((e) => e.frame === i);
        expect(changes.filter((e) => e.type === 'contactBegin')).toHaveLength(row[5]!);
        expect(changes.filter((e) => e.type === 'contactEnd')).toHaveLength(row[6]!);
        expect(getPosition(run.world, ball)[0]!).toBeCloseTo(row[7]!, 7);
        expect(getLinearVelocity(run.world, ball)[0]!).toBeCloseTo(row[8]!, 7);
      }
      const cut = 2;
      seekFrame(run.world, run.history, cut);
      restore(run.world, snapshot(run.world));
      const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), run.world, {
        ...mode,
        advance: wasm,
        bodies: run.bodies,
        config: decodeBoxSnapshot(bytes, mode).config,
        continuous: false,
        ...run.massHistory.get(cut)!,
        shapeParts: run.shapeParts,
        shapeFilters: run.filterHistory.get(cut)!,
        subscriptions: run.subscriptionHistory.get(cut)!,
        surfaces: run.surfaceHistory.get(cut)!,
        contactState: run.contactHistory.get(cut)!,
      });
      expect(checksum(resumed.world)).toBe(checksum(second.world));
      expect(resumed.contactImpulseHistory.get(5 - cut)).toEqual(run.contactImpulseHistory.get(5));
    },
    30000
  );
  it(
    'honours zero duration during ordinary Box' + dims + 'D playback only',
    () => {
      const bytes = read('0.b' + dims + 'rec');
      const result = replayBoxRecording(bytes);
      expect(result.history.frames.map((f) => f.steps)).toEqual([0, 0, 0, 0, 3, 3, 3, 6, 6]);
      expect(result.world.time).toBeCloseTo(0.03, 8);
      expect(checksum(replayBoxRecording(bytes, { advance: wasm }).world)).toBe(
        checksum(result.world)
      );
      const digest = checksum(result.world);
      for (const advance of [step, wasm]) expect(() => advance(result.world, 0)).toThrow(/dt/);
      expect(checksum(result.world)).toBe(digest);
      const meta = inspectBoxRecording(bytes);
      let start = (dims === 2 ? 32 : 48) + meta.snapshotBytes;
      while (bytes[start] !== 0x80) start += 4 + (bytes.readUInt32LE(start) >>> 8);
      for (const [dt, count] of [
        [-0.01, 1],
        [NaN, 1],
        [0, 0],
        [0, 1025],
      ] as const) {
        const invalid = Buffer.from(bytes);
        invalid.writeFloatLE(dt, start + 8);
        invalid.writeInt32LE(count, start + 12);
        expect(() => replayBoxRecording(invalid)).toThrow(
          /non-finite|invalid frame time or substep count/
        );
      }
    },
    30000
  );
}
