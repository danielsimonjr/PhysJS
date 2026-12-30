import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getBodyType,
  getRotation,
  getPosition,
  isSleeping,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxIslandState,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';
const read = (suffix: string) =>
  readFileSync(new URL('./fixtures/island-sleep' + suffix, import.meta.url));
const samples = read('.txt')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(' '));
const wasm = createWasmStepper();
const options = { sleepOrder: 'box', rotationIntegration: 'box' } as const;
const id = (slot: number) => (BigInt(slot) << 32n) | 1n;
for (const dims of [2, 3] as const) {
  for (let mode = 0; mode < 5; mode++) {
    const settings = mode === 3 ? { ...options, constraintOrder: 'box' as const } : options;
    const bytes = read('-' + mode + '.b' + dims + 'rec');
    const expected = samples.filter(([d, m]) => Number(d) === dims && Number(m) === mode);
    const offset = mode === 1 ? 1 : 0;
    it(
      'replays Box' + dims + 'D joint and contact island transfers, layout ' + mode,
      () => {
        expect(expected).toHaveLength(63);
        for (const advance of [step, wasm]) {
          const full = replayBoxRecording(bytes, { ...settings, advance });
          const { world, history, bodyEvents, sleepEvents, bodies } = full;
          const digest = checksum(world);
          for (const [, , t, kind, ...values] of expected) {
            const frame = Number(t) + offset;
            if (kind === 'M') {
              const actual = bodyEvents.filter((e) => e.frame === frame);
              expect(
                actual.map((e) => Number(e.bodyId >> 32n) + '/' + Number(e.fellAsleep))
              ).toEqual(values);
              const slept = sleepEvents.filter(
                (e) => e.frame === frame && e.type === 'sleep' && e.source === 'step'
              );
              expect(new Set(slept.map((e) => e.bodyId))).toEqual(
                new Set(actual.filter((e) => e.fellAsleep).map((e) => e.bodyId))
              );
            } else if (kind === 'A') {
              seekFrame(world, history, frame);
              const awake = [...bodies].filter(
                ([, h]) => getBodyType(world, h) !== 'static' && !isSleeping(world, h)
              );
              expect(awake.map(([key]) => String(key >> 32n))).toEqual(values);
            } else {
              values.forEach((v, i) => {
                const h = bodies.get(id(8 + i))!;
                const [x, y, w] = v.split('/').map(Number);
                const q = getRotation(world, h);
                const c = dims === 2 ? Math.cos(q[0]!) : 1 - 2 * q[3]! ** 2;
                const s = dims === 2 ? Math.sin(q[0]!) : 2 * q[3]! * q[0]!;
                expect(Math.abs(c - x!)).toBeLessThan(3e-7);
                expect(Math.abs(s - y!)).toBeLessThan(3e-7);
                expect(Math.abs(getAngularVelocity(world, h).at(-1)! - w!)).toBeLessThan(1e-8);
              });
            }
          }
          // Forcing the group to sleep and waking a different end of the
          // joint chain before the step leaves all six transitions visible.
          const simultaneous = sleepEvents.filter((e) => e.frame === 7 + offset);
          const order = (mode === 3 ? [3, 6, 1] : [6, 3, 1]).map(id);
          expect(simultaneous.map((e) => e.type)).toEqual([
            'sleep',
            'sleep',
            'sleep',
            'wake',
            'wake',
            'wake',
          ]);
          expect(simultaneous.map((e) => e.bodyId)).toEqual([...order, ...order]);
          // A non-waking load applied to a sleeping member leaves the entire
          // island asleep until the following wake command.
          expect(sleepEvents.some((e) => e.frame === 20 + offset)).toBe(false);
          const cut = offset + (advance === step ? 5 : mode === 4 ? 20 : 13);
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          const initial = decodeBoxSnapshot(bytes, settings);
          const state = structuredClone(full.sweepStateHistory.get(cut)!);
          const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...initial,
            ...options,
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
          expect(state).toEqual(full.sweepStateHistory.get(cut)!);
          expect(resumed.bodyEvents).toEqual(
            bodyEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
          );
          expect(resumed.sleepEvents).toEqual(
            sleepEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
          );
          for (const [index, frameState] of resumed.sweepStateHistory)
            expect(frameState).toEqual(full.sweepStateHistory.get(index + cut)!);
          expect(checksum(resumed.world)).toBe(digest);
        }
      },
      120000
    );
  }
  it(
    'distinguishes Box' + dims + 'D body events from clipped CCD poses',
    () => {
      const bytes = read('-5.b' + dims + 'rec');
      const [, , , , slot, shown, final] = samples.find(
        ([d, m, , kind]) => Number(d) === dims && m === '5' && kind === 'D'
      )!;
      for (const advance of [step, wasm]) {
        const full = replayBoxRecording(bytes, { ...options, advance });
        expect(full.bodyEvents).toHaveLength(1);
        const event = full.bodyEvents[0]!;
        expect(event.bodyId).toBe(id(Number(slot)));
        expect(event.fellAsleep).toBe(false);
        expect(Math.abs(event.position[0]! - Number(shown))).toBeLessThan(3e-7);
        const p = getPosition(full.world, full.bodies.get(event.bodyId)!);
        expect(Math.abs(p[0]! - Number(final))).toBeLessThan(3e-7);
      }
    },
    30000
  );
  it('rejects malformed Box' + dims + 'D islands and preserves default sleep behavior', () => {
    const bytes = read('-2.b' + dims + 'rec');
    const initial = decodeBoxSnapshot(bytes, options);
    const sweep = initial.sweepState!,
      sleep = sweep.sleep!;
    const digest = checksum(initial.world);
    const invalid = (change: Partial<BoxIslandState>) =>
      expect(() =>
        replayBoxCommands(bytes, initial.world, {
          ...initial,
          sweepState: { ...sweep, sleep: { ...sleep, ...change } },
        })
      ).toThrow(/island state/);
    invalid({ islands: [] });
    invalid({ islands: [...sleep.islands, sleep.islands[0]!] });
    invalid({ sleeping: new Map() });
    invalid({ free: [3, 3] });
    expect(checksum(initial.world)).toBe(digest);
    expect(() => replayBoxRecording(bytes, { ...options, sweepOrder: 'legacy' })).toThrow(
      /sweep order/
    );
    const plain = replayBoxRecording(bytes, { sweepOrder: 'box' });
    expect(plain.bodyEvents).toHaveLength(0);
    expect(plain.sleepEvents).toHaveLength(0);
    expect(plain.sweepStateHistory.get(0)!.sleep).toBeUndefined();
  });
}
