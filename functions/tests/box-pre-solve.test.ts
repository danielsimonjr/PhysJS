import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getLinearVelocity,
  getPosition,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const options = {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactCallbacks: 'box',
  reportContactEvents: true,
} as const;
const wasm = createWasmStepper();
const file = (suffix: string) =>
  readFileSync(new URL('./fixtures/pre-solve-' + suffix, import.meta.url));
const data = (suffix: string) =>
  file(suffix)
    .toString()
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
const id = (i: number) => (BigInt(i) << 32n) | 1n;
const agent = (lane: number) => 2 * lane + 2 - (lane % 2);
const target = (lane: number) => (lane < 4 ? agent(lane) : 2 * lane + 1 + (lane % 2));

function observe(advance: typeof step, start: number, block: boolean) {
  const calls: number[][] = [];
  let now: number[] = [];
  const run: typeof step = (w, dt, hooks) => {
    now = [];
    calls.push(now);
    advance(w, dt, hooks);
  };
  return {
    calls,
    hooks: {
      advance: run,
      preSolve: (m: { colliderA: number }) => {
        now.push(m.colliderA);
        return !block || ![3, 7].includes(start + calls.length);
      },
    },
  };
}

for (const dim of [2, 3]) {
  for (const loaded of [false, true]) {
    const base = loaded ? 2 : 0;
    const bytes = file('latch-' + (loaded ? 3 : 0) + '.b' + dim + 'rec');
    for (const block of [false, true])
      it(`retains Box${dim}D ${block ? 'vetoes' : 'observations'} through dormant contacts, reallocation and image ${base}`, () => {
        const initial = decodeBoxSnapshot(bytes, options);
        if (loaded) {
          const pairs = initial.contactState!.pairs;
          expect(pairs).toHaveLength(6);
          expect(pairs.filter((p) => p.preSolve)).toHaveLength(3);
          expect(pairs.filter((p) => !p.touching)).toHaveLength(2);
        }
        let digest: string | undefined;
        const rows = data((block ? 'veto' : 'latch') + '-b' + dim + '.csv').slice(6 * base);
        for (const advance of [step, wasm]) {
          const { hooks, calls } = observe(advance, base, block);
          const result = replayBoxRecording(bytes, { ...options, ...hooks });
          const { world, history } = result;
          digest ??= checksum(world);
          expect(checksum(world)).toBe(digest);
          for (const row of rows) {
            const t = row[0]!,
              lane = row[1]!,
              frame = t - base;
            if (!lane) seekFrame(world, history, frame);
            const h = result.bodies.get(id(agent(lane)))!;
            const a = result.shapes.get(id(2 * lane + 1))!,
              b = result.shapes.get(id(2 * lane + 2))!;
            const lo = Math.min(a, b),
              hi = Math.max(a, b);
            const pair = result.contactHistory
              .get(frame)!
              .pairs.filter((p) => p.colliderA === lo && p.colliderB === hi);
            expect(pair).toHaveLength(row[3]!);
            expect(pair[0]?.touching ?? false).toBe(!!row[4]);
            if (pair[0])
              expect(pair[0].preSolve).toBe(
                t < 5 || lane === 2 || lane === 3 ? lane % 2 === 0 : lane % 2 === 1
              );
            expect(result.subscriptionHistory.get(frame)!.get(id(target(lane)))!.preSolve).toBe(
              !!row[2]
            );
            expect(calls[frame - 1]!.filter((x) => x === lo)).toHaveLength(row[5]!);
            expect(Math.abs(getLinearVelocity(world, h)[0]! - row[6]!)).toBeLessThan(1e-6);
            const impulse = world.solver.cache.get(lo + ':' + hi)?.[0]?.normal ?? 0;
            expect(Math.abs(impulse - row[7]!)).toBeLessThan(dim === 2 ? 1e-7 : 1e-5);
          }
          const cut = loaded ? 4 : 2;
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          const next = observe(advance === step ? wasm : step, base + cut, block);
          const contactState = structuredClone(result.contactHistory.get(cut)!);
          const resume = () =>
            replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
              ...initial,
              ...options,
              ...result.massHistory.get(cut)!,
              bodies: result.bodies,
              shapeParts: result.shapeParts,
              ...(dim === 2 && { shapeSlots: result.shapeSlotHistory.get(cut)! }),
              shapeFilters: result.filterHistory.get(cut)!,
              surfaces: result.surfaceHistory.get(cut)!,
              subscriptions: result.subscriptionHistory.get(cut)!,
              jointState: result.jointHistory.get(cut)!,
              contactState,
              ...next.hooks,
            });
          const pair = contactState.pairs[0]!,
            prior = pair.preSolve;
          Reflect.set(pair, 'preSolve', 0);
          expect(resume).toThrow('invalid Box contact subscription');
          Reflect.set(pair, 'preSolve', prior);
          const resumed = resume();
          expect(checksum(resumed.world)).toBe(digest);
          expect(next.calls).toEqual(calls.slice(cut));
          expect(resumed.contactEvents.map((e) => ({ ...e, frame: e.frame + cut }))).toEqual(
            result.contactEvents.filter((e) => e.frame > cut)
          );
        }
      }, 30000);
  }
  it(`samples live switches for ordinary Box${dim}D callbacks and earlier checkpoints`, () => {
    const bytes = file('latch-0.b' + dim + 'rec');
    const current = observe(step, 0, true);
    const result = replayBoxRecording(bytes, {
      ...options,
      ...current.hooks,
      contactCallbacks: 'detection',
    });
    expect(current.calls[2]).toEqual([3, 7, 11]);
    expect(result.contactHistory.get(2)!.pairs.every((p) => p.preSolve === undefined)).toBe(true);
    const saved = file('latch-3.b' + dim + 'rec');
    const initial = decodeBoxSnapshot(saved, options);
    const contactState = structuredClone(initial.contactState!);
    for (const p of contactState.pairs) Reflect.deleteProperty(p, 'preSolve');
    const legacy = observe(step, 2, true);
    replayBoxCommands(saved, initial.world, {
      ...initial,
      ...options,
      contactState,
      ...legacy.hooks,
    });
    expect(legacy.calls[0]).toEqual([3, 7, 11]);
  }, 30000);
  it(`uses present Box${dim}D pre-solve flags on a sweep even when a discrete contact exists`, () => {
    const bytes = file('sweep.b' + dim + 'rec');
    const rows = data('sweep-b' + dim + '.csv');
    for (const advance of [step, wasm]) {
      const calls = [0, 0];
      const r = replayBoxRecording(bytes, {
        ...options,
        sweepCallbacks: 'box',
        advance,
        preSolve: () => {
          throw new Error('unexpected discrete contact');
        },
        preContinuous(hit) {
          const lane = Number((hit.shapeIdB! >> 32n) / 2n) - 1;
          calls[lane] = calls[lane]! + 1;
          return false;
        },
      });
      for (const row of rows) {
        const lane = row[0]!;
        const h = r.bodies.get(id(2 * lane + 2))!;
        const shape = r.shapes.get(id(2 * lane + 2))!;
        const pair = r.contactHistory.get(1)!.pairs.find((p) => p.colliderB === shape)!;
        expect(pair.preSolve).toBe(lane === 0);
        expect(calls[lane]).toBe(row[1]!);
        expect(Math.abs(getPosition(r.world, h)[0]! - row[2]!)).toBeLessThan(1e-6);
      }
    }
  }, 30000);
}
