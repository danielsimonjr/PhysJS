import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getLinearVelocity,
  isSleeping,
  isBodyEnabled,
  replayBoxRecording,
  replayBoxCommands,
  restore,
  seekFrame,
  snapshot,
  step,
  type ColliderHandle,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (s: string) => readFileSync(new URL('./fixtures/body-wake-' + s, import.meta.url));
const key = (i: number) => (BigInt(i) << 32n) | 1n;
const wasm = createWasmStepper();
const settings = {
  sleepOrder: 'box',
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactCallbacks: 'box',
  reportContactEvents: true,
} as const;

for (const d of [2, 3]) {
  for (const variant of ['0', '3', 'mobile', 'parked']) {
    const bytes = read(variant + '.b' + d + 'rec');
    const parked = variant === 'parked';
    const mobile = variant === 'mobile' || parked;
    const base = variant === '3' ? 2 : 0;
    const rows = read((mobile ? variant + '-' : '') + 'b' + d + '.csv')
      .toString()
      .trim()
      .split('\n')
      .slice(1 + base)
      .map((s) => {
        const fields = s.split(',');
        const t = Number(fields[0]);
        const index = mobile ? 2 : 3;
        return {
          t,
          mask: Number(fields[1]),
          capacity: mobile ? -1 : Number(fields[2]),
          moves: fields[index]!,
          speeds: fields.slice(index + 1).map(Number),
        };
      });
    it(`matches Box${d}D ordered body wakes, disable and destruction in ${variant}`, () => {
      const initial = decodeBoxSnapshot(bytes, settings);
      let hash: string | undefined;
      for (const advance of [step, wasm]) {
        const result = replayBoxRecording(bytes, { ...settings, advance });
        const { world, history, bodyEvents, sleepEvents } = result;
        hash ??= checksum(world);
        expect(checksum(world)).toBe(hash);
        // Shape and body IDs of the subsequently destroyed anchor (or mobile
        // link) must come from a frame where the object was still live.
        seekFrame(world, history, 1);
        const bodies = new Map(result.bodies);
        for (const removed of parked ? [2, 3] : [mobile ? 2 : 1]) {
          const bound = [...result.filterHistory.get(1)!].find(
            ([, f]) => f.shapeId === key(removed)
          )![0];
          expect(bodies.has(key(removed))).toBe(false);
          bodies.set(key(removed), world.colliders.byHandle.get(bound)!.body);
        }
        for (const { t, mask, capacity, moves, speeds } of rows) {
          const frame = t - base;
          seekFrame(world, history, frame);
          expect(
            bodyEvents
              .filter((e) => e.frame === frame)
              .map((e) => Number(e.bodyId >> 32n))
              .join(' ')
          ).toBe(moves);
          if (capacity >= 0) expect(result.contactHistory.get(frame)!.pairs).toHaveLength(capacity);
          for (let i = 0; i < (mobile ? 4 : 10); i++) {
            if (mobile && i === 1 && t >= (parked ? 5 : 7)) continue;
            if (parked && i === 2 && t >= 9) continue;
            const h = bodies.get(key(i + (mobile ? 1 : 2)))!;
            expect(isBodyEnabled(world, h) && !isSleeping(world, h)).toBe(Boolean(mask & (1 << i)));
          }
          for (const [i, v] of speeds.entries()) {
            const b = bodies.get(key(mobile ? 4 : 3 + 2 * i))!;
            expect(Math.abs(getLinearVelocity(world, b)[1]! - v)).toBeLessThan(
              !mobile && d === 2 ? 1.2e-6 : 1e-7
            );
          }
        }
        const cut = (parked ? 4 : mobile ? 3 : base ? 8 : 2) - base;
        seekFrame(world, history, cut);
        restore(world, snapshot(world));
        const shapeFilters = result.filterHistory.get(cut)!;
        const shapeParts = new Map<bigint, ColliderHandle[]>();
        for (const [h, f] of shapeFilters) shapeParts.set(f.shapeId!, [h]);
        const tail = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
          ...initial,
          ...settings,
          ...result.massHistory.get(cut)!,
          bodies,
          shapeFilters,
          shapeParts,
          subscriptions: result.subscriptionHistory.get(cut)!,
          surfaces: result.surfaceHistory.get(cut)!,
          ...(d === 2 && { shapeSlots: result.shapeSlotHistory.get(cut)! }),
          sweepState: structuredClone(result.sweepStateHistory.get(cut)!),
          jointState: result.jointHistory.get(cut)!,
          contactState: structuredClone(result.contactHistory.get(cut)!),
          advance: advance === step ? wasm : step,
        });
        expect(checksum(tail.world)).toBe(hash);
        expect(tail.sleepEvents).toEqual(
          sleepEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
        );
        expect(tail.bodyEvents).toEqual(
          bodyEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
        );
      }
    }, 30000);
    it(`preserves unconfigured Box${d}D body playback in ${variant}`, () => {
      const plain = replayBoxRecording(bytes);
      const legacy = replayBoxRecording(bytes, { advance: wasm, sleepOrder: 'legacy' });
      expect(checksum(plain.world)).toBe(checksum(legacy.world));
      expect(plain.bodyEvents).toEqual([]);
      expect(legacy.sleepEvents).toEqual([]);
    }, 30000);
  }
}
