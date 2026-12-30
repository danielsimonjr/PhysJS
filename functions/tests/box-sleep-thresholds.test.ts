import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getBodyType,
  isBodyEnabled,
  isSleeping,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const options = { sleepOrder: 'box', rotationIntegration: 'box' } as const;
const key = (i: number) => (BigInt(i + 1) << 32n) | 1n;
const read = (file: string) =>
  readFileSync(new URL('./fixtures/sleep-limit-' + file, import.meta.url));

for (const d of [2, 3] as const) {
  const samples = read('b' + d + '.csv')
    .toString()
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
  for (const start of [0, 5]) {
    it(
      'matches Box' +
        d +
        'D sleep at float boundaries, repeated commands and deferred shape edits, start ' +
        start,
      () => {
        const bytes = read(start + '.b' + d + 'rec');
        const settings = start ? { ...options, constraintOrder: 'box' as const } : options;
        const initial = decodeBoxSnapshot(bytes, settings);
        const base = start ? 4 : 0;
        expect(samples).toHaveLength(240);
        let expected: string | undefined;
        for (const advance of [step, wasm]) {
          const full = replayBoxCommands(bytes, initial.world, {
            ...initial,
            ...settings,
            advance,
          });
          const { world, history, bodies, sweepStateHistory, bodyEvents } = full;
          expected ??= checksum(world);
          expect(checksum(world)).toBe(expected);
          for (let frame = 1; frame <= 12 - base; frame++) {
            seekFrame(world, history, frame);
            const moves = bodyEvents.filter((e) => e.frame === frame);
            const extents = sweepStateHistory.get(frame)!.sleep!.extents!;
            expect(extents.size).toBe(20);
            for (const row of samples) {
              if (row[0] !== frame + base) continue;
              const i = row[1]!;
              const b = bodies.get(key(i))!;
              const index = moves.findIndex((e) => e.bodyId === key(i));
              expect(index).toBe(row[2]!);
              expect(!!moves[index]?.fellAsleep).toBe(!!row[3]);
              const active =
                isBodyEnabled(world, b) &&
                getBodyType(world, b) !== 'static' &&
                !isSleeping(world, b);
              expect(active).toBe(!!row[4]);
              // Neither start retires a body, so dense slot i holds native body i+1.
              expect(Math.abs(world.bodies.fields.sleepTimer[i]! - row[5]!)).toBeLessThan(6e-10);
              const radius = extents.get(b)!;
              expect(radius).toHaveLength(row.length - 6);
              radius.forEach((x, k) => expect(Math.abs(x - row[k + 6]!)).toBeLessThan(1.3e-7));
            }
          }
          // Both bodies marked inactive on frame four keep 0.3 s accumulated
          // rest. They sleep two frames after returning to the awake set.
          expect(
            bodyEvents.filter((e) => e.frame === 8 - base && e.fellAsleep).map((e) => e.bodyId)
          ).toEqual([key(18), key(19)]);
          const cut = start ? 1 : 4;
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          const state = structuredClone(sweepStateHistory.get(cut)!);
          const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...initial,
            ...settings,
            ...full.massHistory.get(cut)!,
            bodies,
            shapeParts: full.shapeParts,
            shapeFilters: full.filterHistory.get(cut)!,
            surfaces: full.surfaceHistory.get(cut)!,
            subscriptions: full.subscriptionHistory.get(cut)!,
            jointState: full.jointHistory.get(cut)!,
            sweepState: state,
            advance: advance === step ? wasm : step,
          });
          expect(state).toEqual(sweepStateHistory.get(cut)!);
          expect(resumed.bodyEvents).toEqual(
            bodyEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
          );
          expect(resumed.sleepEvents).toEqual(
            full.sleepEvents
              .filter((e) => e.frame > cut)
              .map((e) => ({ ...e, frame: e.frame - cut }))
          );
          for (const [i, s] of resumed.sweepStateHistory)
            expect(s).toEqual(sweepStateHistory.get(i + cut)!);
          expect(checksum(resumed.world)).toBe(expected);
        }
      },
      60000
    );
  }

  it(
    'validates Box' + d + 'D motion extents and accepts an older state without them',
    () => {
      const bytes = read('5.b' + d + 'rec');
      const initial = decodeBoxSnapshot(bytes, options);
      const state = initial.sweepState!;
      const { extents, ...legacy } = state.sleep!;
      const original = checksum(initial.world);
      const bad = new Map(extents);
      const h = initial.bodies.get(key(0))!;
      for (const values of [[], [-1], d === 2 ? [Infinity] : [1, NaN, 1]]) {
        bad.set(h, values);
        expect(() =>
          replayBoxCommands(bytes, initial.world, {
            ...initial,
            ...options,
            sweepState: { ...state, sleep: { ...legacy, extents: bad } },
          })
        ).toThrow('invalid Box sleep extents');
      }
      const fallback = replayBoxCommands(bytes, initial.world, {
        ...initial,
        ...options,
        sweepState: { ...state, sleep: legacy },
      });
      // Without the native value the checkpoint can reconstruct only the
      // current geometry. The deferred large radius is already present.
      const body = initial.bodies.get(key(8))!;
      expect(extents!.get(body)![0]).toBe(0.25);
      expect(fallback.sweepStateHistory.get(0)!.sleep!.extents!.get(body)![0]).toBe(2);
      expect(checksum(initial.world)).toBe(original);
      expect(replayBoxRecording(bytes).sweepStateHistory.size).toBe(0);
    },
    60000
  );
}
