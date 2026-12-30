import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getBodySolverOptions,
  getBodyType,
  isSleeping,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  snapshot,
  seekFrame,
  step,
  type BoxIslandState,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';
const read = (suffix: string) =>
  readFileSync(new URL('./fixtures/island-split' + suffix, import.meta.url));
const data = read('.txt')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(' '));
const slot = (n: number) => (BigInt(n) << 32n) | 1n;
const wasm = createWasmStepper();
const settings = { sleepOrder: 'box' } as const;
for (const dims of [2, 3] as const) {
  for (let mode = 0; mode < 10; mode++) {
    const bytes = read('-' + mode + '.b' + dims + 'rec');
    const rows = data.filter(([d, m]) => Number(d) === dims && Number(m) === mode);
    it(
      'replays Box' + dims + 'D island split timing and body policy, layout ' + mode,
      () => {
        expect(rows).toHaveLength(36);
        for (const advance of [step, wasm]) {
          const options =
            advance === wasm ? { ...settings, constraintOrder: 'box' as const } : settings;
          const full = replayBoxRecording(bytes, { ...options, advance });
          const { world, history, bodies, bodyEvents, sweepStateHistory } = full;
          const digest = checksum(world);
          for (let f = 1; f <= 12; f++) {
            const [moves, awake, policy] = rows
              .slice((f - 1) * 3, f * 3)
              .map((row) => row.slice(4));
            expect(
              bodyEvents
                .filter((event) => event.frame === f)
                .map((e) => Number(e.bodyId >> 32n) + '/' + Number(e.fellAsleep))
            ).toEqual(moves!);
            seekFrame(world, history, f);
            const active = [...bodies].filter(
              ([, b]) => getBodyType(world, b) !== 'static' && !isSleeping(world, b)
            );
            expect(active.map(([key]) => String(key >> 32n))).toEqual(awake!);
            const state = sweepStateHistory.get(f)!.sleep!;
            for (const [index, expected] of policy!.entries()) {
              const [type, threshold, canSleep] = expected.split('/').map(Number);
              const b = bodies.get(slot(index ? 6 : 2))!;
              expect(getBodyType(world, b)).toBe(
                (['static', 'kinematic-velocity', 'dynamic'] as const)[type!]!
              );
              const options = getBodySolverOptions(world, b);
              const config =
                type === 0
                  ? state.statics!.get(b)!
                  : type === 1
                    ? state.kinematics.get(b)!
                    : { threshold: options.sleepLinearSpeed, canSleep: options.canSleep };
              expect(Math.abs(config.threshold - threshold!)).toBeLessThan(1e-9);
              expect(config.canSleep).toBe(Boolean(canSleep));
            }
          }
          if (mode === 0 || mode === 1 || mode === 9) {
            const f = mode === 1 ? 0 : 2;
            const t = sweepStateHistory.get(f)!.sleep!.topology!;
            expect(t.dirty).toHaveLength(2);
            expect(t.pending).toBe(Math.max(...t.dirty));
            expect(sweepStateHistory.get(f + 1)!.sleep!.topology!.pending).toBe(
              Math.min(...t.dirty)
            );
          }
          if (mode === 8) {
            // The smaller sparse ID wins if a member rested for longer.
            const topology = sweepStateHistory.get(1)!.sleep!.topology!;
            expect(topology.pending).toBe(Math.min(...topology.dirty));
          }
          if (mode === 2) {
            // Only Box3D has a no-wake destroy flag. A later wake still
            // transfers both components of the disconnected solver set.
            const wake = full.sleepEvents.filter(
              (e) => e.type === 'wake' && e.frame === (dims === 2 ? 1 : 3)
            );
            expect(wake.slice(0, 4).map((e) => e.bodyId)).toEqual([2, 1, 3, 4].map(slot));
          }
          const cut = mode === 1 || mode === 2 ? 1 : 2;
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          const initial = decodeBoxSnapshot(bytes, options);
          const state = structuredClone(sweepStateHistory.get(cut)!);
          const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...initial,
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
          for (const [i, x] of resumed.sweepStateHistory)
            expect(x).toEqual(sweepStateHistory.get(i + cut)!);
          expect(checksum(resumed.world)).toBe(digest);
        }
      },
      120000
    );
  }
  it('validates Box' + dims + 'D sparse island slot reuse, removals, and pending jobs', () => {
    const bytes = read('-1.b' + dims + 'rec');
    const initial = decodeBoxSnapshot(bytes, settings);
    const sweep = initial.sweepState!,
      sleep = sweep.sleep!,
      topology = sleep.topology!;
    const before = checksum(initial.world);
    function invalid(change: Partial<NonNullable<BoxIslandState['topology']>>) {
      expect(() =>
        replayBoxCommands(bytes, initial.world, {
          ...initial,
          sweepState: { ...sweep, sleep: { ...sleep, topology: { ...topology, ...change } } },
        })
      ).toThrow(/island state/);
    }
    invalid({ slots: new Map() });
    invalid({ free: [0, 0] });
    invalid({ dirty: [] });
    invalid({ dirty: [...topology.dirty, ...topology.dirty] });
    invalid({ pending: 9999 });
    // Both pinned snapshot formats store the selected island immediately
    // after the eight-byte step counter, 64 bytes into the image.
    const damaged = Buffer.from(bytes);
    damaged.writeInt32LE(9999, (dims === 2 ? 32 : 48) + 64);
    expect(() => decodeBoxSnapshot(damaged, settings)).toThrow(/island/);
    // Checkpoints predating split scheduling have no sparse slot pool.
    const { islands, sleeping, free, kinematics } = sleep;
    expect(() =>
      replayBoxCommands(bytes, initial.world, {
        ...initial,
        sweepState: { ...sweep, sleep: { islands, sleeping, free, kinematics } },
      })
    ).not.toThrow();
    expect(checksum(initial.world)).toBe(before);
  });
}
