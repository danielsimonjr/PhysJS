import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getLinearVelocity,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (suffix: string) =>
  readFileSync(new URL('./fixtures/wake-slots' + suffix, import.meta.url));
const wasm = createWasmStepper();
const rows = read('.csv')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => {
    const [time, before, after, moves, ...vy] = s.split(',');
    return {
      t: Number(time),
      before: Number(before),
      after: Number(after),
      moves: moves!,
      vy: vy.map(Number),
    };
  });
const key = (i: number) => (BigInt(i) << 32n) | 1n;
const modes = [{}, { contactSubscriptions: 'creation' }, { constraintOrder: 'box' }] as const;

for (const start of [0, 5]) {
  const bytes = read('-' + start + '.b2rec');
  const base = start ? 4 : 0;
  for (const mode of modes)
    it(`wakes recycled Box2D contacts by age from ${start}, ${Object.keys(mode)[0] ?? 'sleep only'}`, () => {
      const options = { sleepOrder: 'box', ...mode } as const;
      const initial = decodeBoxSnapshot(bytes, options);
      let hash: string | undefined;
      for (const advance of [step, wasm]) {
        const result = replayBoxRecording(bytes, { ...options, advance });
        const { world, history, bodies } = result;
        hash ??= checksum(world);
        expect(checksum(world)).toBe(hash);
        expect(result.contactEvents).toEqual([]);
        if (!('contactSubscriptions' in mode)) expect(result.contactHistory.size).toBe(0);
        for (const { t, moves, after, vy } of rows.slice(base)) {
          const frame = t - base;
          expect(
            result.bodyEvents
              .filter((e) => e.frame === frame)
              .map((e) => Number(e.bodyId >> 32n))
              .join(' ')
          ).toBe(moves);
          seekFrame(world, history, frame);
          expect(world.solver.touching.size).toBe(0);
          const state =
            world.solver.box2D?.allocated ??
            result.contactHistory.get(frame) ??
            result.sweepStateHistory.get(frame)!.sleep!.wakeContacts;
          expect(state!.pairs).toHaveLength(after);
          for (const [i, v] of vy.entries()) {
            const h = bodies.get(key(i + 2))!;
            expect(Math.abs(getLinearVelocity(world, h)[1]! - v)).toBeLessThan(1e-7);
          }
        }
        const cut = (base ? 8 : 4) - base;
        seekFrame(world, history, cut);
        restore(world, snapshot(world));
        const sweepState = structuredClone(result.sweepStateHistory.get(cut)!);
        const contactState = result.contactHistory.get(cut);
        const resume = () =>
          replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...initial,
            ...options,
            ...result.massHistory.get(cut)!,
            bodies,
            shapeParts: result.shapeParts,
            shapeFilters: result.filterHistory.get(cut)!,
            subscriptions: result.subscriptionHistory.get(cut)!,
            surfaces: result.surfaceHistory.get(cut)!,
            shapeSlots: result.shapeSlotHistory.get(cut)!,
            sweepState,
            jointState: result.jointHistory.get(cut)!,
            ...(contactState && { contactState }),
            advance: advance === step ? wasm : step,
          });
        if (sweepState.sleep!.wakeContacts) {
          const bounds = sweepState.sleep!.wakeContacts.bounds;
          const box = bounds.values().next().value!;
          const old = box.min[0]!;
          Reflect.set(box.min, 0, Infinity);
          expect(resume).toThrow('invalid Box contact bounds');
          Reflect.set(box.min, 0, old);
        }
        const tail = resume();
        expect(checksum(tail.world)).toBe(hash);
        expect(tail.bodyEvents).toEqual(
          result.bodyEvents
            .filter((e) => e.frame > cut)
            .map((e) => ({ ...e, frame: e.frame - cut }))
        );
      }
    }, 30000);
  it(`keeps unconfigured Box2D wake replay geometric from ${start}`, () => {
    const standard = replayBoxRecording(bytes);
    const legacy = replayBoxRecording(bytes, { sleepOrder: 'legacy', advance: wasm });
    expect(checksum(standard.world)).toBe(checksum(legacy.world));
    expect(standard.contactHistory.size).toBe(0);
    expect(standard.sweepStateHistory.size).toBe(0);
  });
}
