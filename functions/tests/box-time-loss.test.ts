import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getLinearVelocity,
  getPosition,
  getRotation,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxFilterShape,
  type BoxSweepState,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const read = (s: string) => readFileSync(new URL('./fixtures/' + s, import.meta.url));
const trace = (name: string) =>
  read(name + '.csv')
    .toString()
    .trim()
    .split('\n')
    .map((row) => row.split(','));
const id = (slot: number) => (BigInt(slot) << 32n) | 1n;
const mode = { sweepCallbacks: 'box' } as const;
const refined = { ...mode, constraintOrder: 'box', toiRefinement: 'box' } as const;

for (const dims of [2, 3]) {
  const bytes = read('time-loss.b' + dims + 'rec');
  it(
    'matches Box' +
      dims +
      'D clipped velocities with locks, scale changes, applied loads and vetoed sweeps',
    () => {
      for (const veto of [false, true]) {
        const expected = trace('time-loss-' + (veto ? 'veto-' : '') + 'b' + dims);
        expect(expected).toHaveLength(18);
        let digest: string | undefined;
        for (const advance of [step, wasm]) {
          const r = replayBoxRecording(bytes, {
            ...refined,
            advance,
            ...(veto && { customFilter: () => false }),
          });
          digest ??= checksum(r.world);
          expect(checksum(r.world)).toBe(digest);
          for (let f = 1; f <= 2; f++) {
            seekFrame(r.world, r.history, f);
            for (const [frame, lane, slot, x, y, vx, vy] of expected) {
              if (Number(frame) !== f) continue;
              const h = r.bodies.get(id(Number(slot)))!;
              const p = getPosition(r.world, h);
              const v = getLinearVelocity(r.world, h);
              expect(Math.abs(p[0]! - Number(x))).toBeLessThan(1e-6);
              expect(Math.abs(p[1]! - Number(y))).toBeLessThan(1e-6);
              expect(Math.abs(v[0]! - Number(vx))).toBeLessThan(2e-5);
              expect(Math.abs(v[1]! - Number(vy))).toBeLessThan(2e-5);
              if (lane === '4') expect(v[0]).toBe(0);
              if (lane === '5') expect(v[1]).toBe(0);
              const shape = [...r.world.colliders.byHandle].find(([, c]) => c.body === h)![0];
              expect(r.sweepStateHistory.get(f)!.launchBounds?.has(shape) ?? false).toBe(
                veto || lane === '6'
              );
            }
          }
        }
      }
    }
  );
  it(
    'restores the Box' + dims + 'D gravity correction across a substep-count and gravity edit',
    () => {
      const r = replayBoxRecording(bytes, refined);
      const digest = checksum(r.world);
      seekFrame(r.world, r.history, 1);
      restore(r.world, snapshot(r.world));
      const resumed = replayBoxCommands(commandsAfterFrame(bytes, 1), r.world, {
        ...refined,
        ...r.massHistory.get(1)!,
        advance: wasm,
        shapeParts: r.shapeParts,
        shapeFilters: r.filterHistory.get(1)!,
        subscriptions: r.subscriptionHistory.get(1)!,
        surfaces: r.surfaceHistory.get(1)!,
        config: decodeBoxSnapshot(bytes, refined).config,
        contactState: r.contactHistory.get(1)!,
        sweepState: structuredClone(r.sweepStateHistory.get(1)!),
      });
      expect(checksum(resumed.world)).toBe(digest);
      expect(resumed.sweepStateHistory.get(1)).toEqual(r.sweepStateHistory.get(2));
      // The conservative path and both Box3D modes retain all of gravity.
      const plain = replayBoxRecording(bytes, { ...refined, toiRefinement: 'conservative' });
      seekFrame(plain.world, plain.history, 1);
      const first = r.bodies.get(id(1))!;
      expect(getLinearVelocity(plain.world, first)[1]).toBeCloseTo(-0.2, 6);
      expect(getLinearVelocity(r.world, first)[1]).toBeCloseTo(dims === 2 ? -0.06042749 : -0.2, 6);
    }
  );
}

function watch() {
  const calls: number[][] = [];
  const customFilter = (a: BoxFilterShape, b: BoxFilterShape) => {
    if (a.sweep) calls.push([Number(a.shapeId! >> 32n), Number(b.shapeId! >> 32n)]);
    return true;
  };
  return { customFilter, calls };
}
for (const loaded of [0, 1]) {
  const bytes = read('launch-' + loaded + '.b2rec');
  const expected = trace('launch-' + loaded);
  const events = (cut: number) =>
    expected
      .filter(([f, k]) => k === 'F' && Number(f) > cut)
      .map((row) => row.slice(2).map(Number));
  it(
    'preserves Box2D unpadded free endpoints through transforms and restarts, image ' + loaded,
    () => {
      for (const advance of [step, wasm]) {
        const log = watch();
        const r = replayBoxRecording(bytes, { ...mode, advance, customFilter: log.customFilter });
        expect(log.calls).toEqual(events(0));
        for (const [f, k, shape, ...native] of expected) {
          if (k !== 'A') continue;
          const box = r.sweepStateHistory
            .get(Number(f))!
            .launchBounds!.get(r.shapes.get(id(Number(shape)))!)!;
          expect([box.min[2], box.max[2]]).toEqual([0, 0]);
          const measured = [...box.min.slice(0, 2), ...box.max.slice(0, 2)];
          for (let i = 0; i < 4; i++)
            expect(Math.abs(measured[i]! - Number(native[i]))).toBeLessThan(1e-6);
        }
        const digest = checksum(r.world);
        seekFrame(r.world, r.history, 1);
        restore(r.world, snapshot(r.world));
        const next = watch();
        const resumed = replayBoxCommands(commandsAfterFrame(bytes, 1), r.world, {
          ...mode,
          ...r.massHistory.get(1)!,
          advance: advance === step ? wasm : step,
          customFilter: next.customFilter,
          config: decodeBoxSnapshot(bytes, mode).config,
          shapeParts: r.shapeParts,
          shapeFilters: r.filterHistory.get(1)!,
          subscriptions: r.subscriptionHistory.get(1)!,
          surfaces: r.surfaceHistory.get(1)!,
          sweepState: structuredClone(r.sweepStateHistory.get(1)!),
        });
        expect(next.calls).toEqual(events(1));
        expect(checksum(resumed.world)).toBe(digest);
      }
    }
  );
}
it('rejects malformed planar launch boxes and accepts old checkpoint bindings', () => {
  const bytes = read('launch-1.b2rec');
  const initial = decodeBoxSnapshot(bytes, mode);
  const { launchBounds, ...legacy } = initial.sweepState!;
  expect(launchBounds?.size).toBe(4);
  const [h, box] = [...launchBounds!][0]!;
  const bad = new Map(launchBounds);
  const run = (state: BoxSweepState) =>
    replayBoxCommands(bytes, initial.world, { ...initial, sweepState: state });
  for (const z of [NaN, 0.1, Infinity]) {
    bad.set(h, { min: box.min, max: [box.max[0], box.max[1], z] });
    expect(() => run({ ...legacy, launchBounds: bad })).toThrow('launch bounds');
  }
  expect(run(legacy).history.frames.length).toBe(3);
  expect(decodeBoxSnapshot(bytes, { sweepOrder: 'box' }).sweepState!.launchBounds).toBeUndefined();
});
it('keeps a real mid-arc hit vetoable when the planar endpoint boxes miss both targets', () => {
  const bytes = read('launch-blade.b2rec');
  const [calls, start, end, bead, c, s] = trace('launch-blade')[0]!.map(Number);
  expect(calls).toBe(0);
  expect(Math.max(start!, end!)).toBeLessThan(bead! - 0.02);
  for (const advance of [step, wasm])
    for (const keep of [true, false]) {
      const decisions: number[] = [];
      const hits: number[] = [];
      const r = replayBoxRecording(bytes, {
        ...mode,
        advance,
        rotationIntegration: 'box',
        customFilter(a) {
          if (!a.sweep) return true;
          decisions.push(Number(a.shapeId! >> 32n));
          return keep;
        },
        preContinuous(hit) {
          hits.push(hit.fraction);
          return true;
        },
      });
      expect(decisions).toEqual([1]);
      const turn = getRotation(r.world, r.bodies.get(id(3))!)[0]!;
      if (keep) {
        expect(hits).toHaveLength(1);
        expect(hits[0]).toBeCloseTo(0.50039096, 6);
        expect(turn).toBeLessThan(0);
      } else {
        expect(hits).toEqual([]);
        expect(turn).toBeCloseTo(Math.atan2(s!, c!), 6);
      }
    }
});
it('keeps the ordinary replay of the gravity and planar launch controls backend-independent', () => {
  for (const file of [
    'time-loss.b2rec',
    'time-loss.b3rec',
    'launch-0.b2rec',
    'launch-1.b2rec',
    'launch-blade.b2rec',
  ]) {
    const bytes = read(file);
    const ts = replayBoxRecording(bytes);
    expect(checksum(ts.world)).toBe(checksum(replayBoxRecording(bytes, { advance: wasm }).world));
    expect(ts.sweepStateHistory.size).toBe(0);
  }
});
