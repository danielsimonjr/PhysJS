import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  isSleeping,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxReplayOptions,
  type BoxMixCallback,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (suffix: string) =>
  readFileSync(new URL('./fixtures/fresh-round' + suffix, import.meta.url));
const rows = read('.csv')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => {
    const [time, mask, begin, end, moves, ...calls] = s.split(',');
    return {
      t: Number(time),
      mask: Number(mask),
      begin: Number(begin),
      end: Number(end),
      moves: moves!,
      calls: calls.map(Number),
    };
  });
const key = (i: number) => (BigInt(i) << 32n) | 1n;
const options = {
  sleepOrder: 'box',
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactCallbacks: 'box',
  reportContactEvents: true,
} as const;
const wasm = createWasmStepper();
function controls(advance: typeof step) {
  const calls: number[][] = [];
  let counts: number[] = [];
  function mixer(offset: number): BoxMixCallback {
    return (_, a, _b, b) => {
      expect(a).toBe(b);
      const k = Number(a) + offset;
      counts[k] = counts[k]! + 1;
      return 0;
    };
  }
  const hooks = {
    advance(world, dt, hooks) {
      counts = Array<number>(15).fill(0);
      calls.push(counts);
      advance(world, dt, hooks);
    },
    frictionCallback: mixer(5),
    restitutionCallback: mixer(10),
    preSolve(m) {
      const lane = Math.round(m.points[0]!.position[1] / 3);
      counts[lane] = counts[lane]! + 1;
      // Both material callbacks run before a subscribed pre-solve veto.
      expect(counts[lane + 5]!).toBe(counts[lane]!);
      expect(counts[lane + 10]!).toBe(counts[lane]!);
      return lane !== 3;
    },
  } satisfies Pick<
    BoxReplayOptions,
    'advance' | 'frictionCallback' | 'restitutionCallback' | 'preSolve'
  >;
  return { calls, hooks };
}

for (const start of [0, 2]) {
  const bytes = read('-' + start + '.b3rec');
  const base = start ? 1 : 0;
  it(`matches Box3D fresh manifold callbacks and activation from capture ${start}`, () => {
    const initial = decodeBoxSnapshot(bytes, options);
    let hash: string | undefined;
    for (const advance of [step, wasm]) {
      const { calls, hooks } = controls(advance);
      const r = replayBoxRecording(bytes, { ...options, ...hooks });
      const { world, bodies, history } = r;
      hash ??= checksum(world);
      expect(checksum(world)).toBe(hash);
      for (const row of rows.slice(base)) {
        const frame = row.t - base;
        seekFrame(world, history, frame);
        expect(calls[frame - 1]).toEqual(row.calls);
        const events = r.contactEvents.filter((e) => e.frame === frame);
        expect(events.filter((e) => e.type === 'contactBegin')).toHaveLength(row.begin);
        expect(events.filter((e) => e.type === 'contactEnd')).toHaveLength(row.end);
        expect(
          r.bodyEvents
            .filter((e) => e.frame === frame)
            .map((e) => Number(e.bodyId >> 32n))
            .join(' ')
        ).toBe(row.moves);
        expect(r.contactHistory.get(frame)!.pairs).toHaveLength(5);
        for (let i = 0; i < 5; i++)
          expect(!isSleeping(world, bodies.get(key(2 * i + 1))!)).toBe(!!(row.mask & (1 << i)));
      }
      const cut = 2 - base;
      seekFrame(world, history, cut);
      restore(world, snapshot(world));
      const restart = controls(advance === step ? wasm : step);
      const tail = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
        ...initial,
        ...options,
        ...r.massHistory.get(cut)!,
        bodies,
        shapeParts: r.shapeParts,
        shapeFilters: r.filterHistory.get(cut)!,
        surfaces: r.surfaceHistory.get(cut)!,
        subscriptions: r.subscriptionHistory.get(cut)!,
        sweepState: structuredClone(r.sweepStateHistory.get(cut)!),
        jointState: r.jointHistory.get(cut)!,
        contactState: structuredClone(r.contactHistory.get(cut)!),
        ...restart.hooks,
      });
      expect(checksum(tail.world)).toBe(hash);
      expect(restart.calls).toEqual(calls.slice(cut));
      expect(tail.bodyEvents).toEqual(
        r.bodyEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
      );
    }
  }, 30000);
  it(`preserves geometric detection callback mode in Box3D capture ${start}`, () => {
    const observed: number[] = [];
    const plain = replayBoxRecording(bytes, {
      preSolve: (m) => {
        observed.push(m.points[0]!.depth);
        return true;
      },
    });
    const legacy = replayBoxRecording(bytes, { contactCallbacks: 'detection', advance: wasm });
    expect(observed.some((x) => x < -0.001)).toBe(true);
    expect(checksum(plain.world)).toBe(checksum(legacy.world));
  });
}
