import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getLinearVelocity,
  isSleeping,
  replayBoxRecording,
  replayBoxCommands,
  restore,
  seekFrame,
  snapshot,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (s: string) => readFileSync(new URL('./fixtures/wake-edit-' + s, import.meta.url));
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
  const samples = read('b' + d + '.csv')
    .toString()
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => {
      const fields = line.split(',');
      return {
        t: Number(fields[0]),
        before: Number(fields[1]),
        awake: Number(fields[2]),
        moves: fields[3] ? fields[3].split(' ').map(Number) : [],
        speed: fields.slice(4, 8).map(Number),
        begin: Number(fields[8]),
        end: Number(fields[9]),
      };
    });
  for (const start of [0, 3]) {
    const bytes = read(start + '.b' + d + 'rec');
    const offset = start ? 2 : 0;
    it(`wakes only retired Box${d}D contacts before no-wake impulses from image ${start}`, () => {
      let hash: string | undefined;
      const initial = decodeBoxSnapshot(bytes, settings);
      for (const advance of [step, wasm]) {
        const run = replayBoxRecording(bytes, { ...settings, advance });
        const { world, history, bodies, bodyEvents, sleepEvents, contactEvents } = run;
        hash ??= checksum(world);
        expect(checksum(world)).toBe(hash);
        let mask = start ? 0 : 255;
        for (const { t, before, awake, moves, speed, begin, end } of samples) {
          if (t <= offset) continue;
          const frame = t - offset;
          seekFrame(world, history, frame);
          const changes = sleepEvents.filter((e) => e.frame === frame);
          for (const change of changes) {
            expect(change.source).toBe('command');
            const id = Number(change.bodyId >> 32n) - 2;
            const bit = 1 << (2 * Math.floor(id / 3) + (id % 3));
            if (change.type === 'wake') mask |= bit;
            else mask &= ~bit;
          }
          expect(mask).toBe(before);
          expect(
            bodyEvents.filter((e) => e.frame === frame).map((e) => Number(e.bodyId >> 32n))
          ).toEqual(moves);
          const reports = contactEvents.filter((e) => e.frame === frame);
          expect(reports.filter((e) => e.type === 'contactBegin')).toHaveLength(begin);
          expect(reports.filter((e) => e.type === 'contactEnd')).toHaveLength(end);
          for (const [lane, expected] of speed.entries()) {
            for (const i of [0, 1]) {
              const body = bodies.get(key(3 * lane + 2 + i))!;
              expect(!isSleeping(world, body)).toBe(!!(awake & (1 << (2 * lane + i))));
              if (i)
                expect(Math.abs(getLinearVelocity(world, body)[1]! - expected)).toBeLessThan(1e-7);
            }
          }
        }
        const cut = (start ? 8 : 2) - offset;
        seekFrame(world, history, cut);
        restore(world, snapshot(world));
        const shapeFilters = run.filterHistory.get(cut)!;
        const shapeParts = new Map([...shapeFilters].map(([h, f]) => [f.shapeId!, [h]] as const));
        const tail = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
          ...initial,
          ...settings,
          ...run.massHistory.get(cut)!,
          bodies,
          shapeFilters,
          shapeParts,
          subscriptions: run.subscriptionHistory.get(cut)!,
          surfaces: run.surfaceHistory.get(cut)!,
          ...(d === 2 && { shapeSlots: run.shapeSlotHistory.get(cut)! }),
          sweepState: structuredClone(run.sweepStateHistory.get(cut)!),
          jointState: run.jointHistory.get(cut)!,
          contactState: structuredClone(run.contactHistory.get(cut)!),
          advance: advance === step ? wasm : step,
        });
        expect(checksum(tail.world)).toBe(hash);
        expect(tail.sleepEvents).toEqual(
          sleepEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
        );
        for (const [i, state] of tail.sweepStateHistory)
          expect(state).toEqual(run.sweepStateHistory.get(i + cut)!);
      }
    }, 30000);
    it(`leaves default Box${d}D replay independent of ordered wake policy from image ${start}`, () => {
      const plain = replayBoxRecording(bytes);
      const legacy = replayBoxRecording(bytes, { sleepOrder: 'legacy', advance: wasm });
      expect(checksum(plain.world)).toBe(checksum(legacy.world));
      expect(plain.sleepEvents).toEqual([]);
      expect(legacy.bodyEvents).toEqual([]);
    }, 30000);
  }
}

it('keeps Box2D islands asleep on chain material writes, then wakes in segment order', () => {
  const bytes = read('chain.b2rec');
  const rows = read('chain.csv').toString().trim().split('\n').slice(1);
  for (const advance of [step, wasm]) {
    const run = replayBoxRecording(bytes, { ...settings, advance });
    for (const row of rows) {
      const [f, mask, moves, ...speeds] = row.split(',');
      const frame = Number(f);
      expect(
        run.bodyEvents
          .filter((e) => e.frame === frame)
          .map((e) => String(e.bodyId >> 32n))
          .join(' ')
      ).toBe(moves!);
      seekFrame(run.world, run.history, frame);
      for (let i = 0; i < 4; i++) {
        const body = run.bodies.get(key(i + 2))!;
        expect(!isSleeping(run.world, body)).toBe(!!(Number(mask) & (1 << i)));
        if (i % 2)
          expect(
            Math.abs(getLinearVelocity(run.world, body)[0]! - Number(speeds[i >> 1]))
          ).toBeLessThan(1e-7);
      }
    }
    expect(run.sleepEvents.filter((e) => e.type === 'wake').map((e) => e.bodyId)).toEqual([
      key(4),
      key(5),
      key(2),
      key(3),
    ]);
  }
  expect(checksum(replayBoxRecording(bytes).world)).toBe(
    checksum(replayBoxRecording(bytes, { advance: wasm }).world)
  );
}, 30000);
