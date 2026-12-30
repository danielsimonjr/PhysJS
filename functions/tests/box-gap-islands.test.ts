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
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (s: string) => readFileSync(new URL('./fixtures/gap-islands-' + s, import.meta.url));
const key = (i: number) => (BigInt(i) << 32n) | 1n;
const wasm = createWasmStepper();
const settings = {
  sleepOrder: 'box',
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactCallbacks: 'box',
  reportContactEvents: true,
} as const;

for (const d of [2, 3])
  for (const start of [0, 3]) {
    const bytes = read(start + '.b' + d + 'rec');
    const base = start ? start - 1 : 0;
    const rows = read('b' + d + '.csv')
      .toString()
      .trim()
      .split('\n')
      .slice(base + 1)
      .map((s) => {
        const [t, before, after, begin, end, moves, ...speeds] = s.split(',');
        return {
          frame: Number(t) - base,
          before: Number(before),
          after: Number(after),
          begin: Number(begin),
          end: Number(end),
          moves: moves!,
          speeds: speeds.map(Number),
        };
      });
    it(`retains Box${d}D speculative sleeping edges from capture ${start}`, () => {
      const initial = decodeBoxSnapshot(bytes, settings);
      let hash: string | undefined;
      for (const advance of [step, wasm]) {
        const r = replayBoxRecording(bytes, { ...settings, advance });
        const { world, history, bodies } = r;
        hash ??= checksum(world);
        expect(checksum(world)).toBe(hash);
        for (const row of rows) {
          const { frame, moves, speeds } = row;
          seekFrame(world, history, frame);
          const ids = r.bodyEvents
            .filter((e) => e.frame === frame)
            .map((e) => Number(e.bodyId >> 32n));
          expect(ids.join(' ')).toBe(moves);
          const contacts = r.contactEvents.filter((e) => e.frame === frame);
          expect(contacts.filter((e) => e.type === 'contactBegin')).toHaveLength(row.begin);
          expect(contacts.filter((e) => e.type === 'contactEnd')).toHaveLength(row.end);
          expect(world.solver.touching.size).toBe(0);
          let bits = 0;
          for (let i = 1; i <= 14; i++) {
            if (i === 11 || i === 13) continue; // fixed supports
            const h = bodies.get(key(i))!;
            if (isBodyEnabled(world, h) && !isSleeping(world, h)) bits |= 1 << (i - 1);
            if (i % 2 === 0)
              expect(Math.abs(getLinearVelocity(world, h)[1]! - speeds[i / 2 - 1]!)).toBeLessThan(
                1e-7
              );
          }
          expect(bits).toBe(row.after);
          expect(bits).toBe(row.before);
        }
        const cut = 3 - base;
        seekFrame(world, history, cut);
        restore(world, snapshot(world));
        const sweepState = structuredClone(r.sweepStateHistory.get(cut)!);
        const speculative = sweepState.sleep!.speculative!;
        expect(speculative).toHaveLength(d === 2 ? 6 : 3);
        const resume = (edges: typeof speculative) =>
          replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...initial,
            ...settings,
            ...r.massHistory.get(cut)!,
            bodies,
            shapeParts: r.shapeParts,
            shapeFilters: r.filterHistory.get(cut)!,
            subscriptions: r.subscriptionHistory.get(cut)!,
            surfaces: r.surfaceHistory.get(cut)!,
            ...(d === 2 && { shapeSlots: r.shapeSlotHistory.get(cut)! }),
            sweepState: { ...sweepState, sleep: { ...sweepState.sleep!, speculative: edges } },
            jointState: r.jointHistory.get(cut)!,
            contactState: structuredClone(r.contactHistory.get(cut)!),
            advance: advance === step ? wasm : step,
          });
        expect(() => resume([...speculative, speculative[0]!])).toThrow('invalid Box island state');
        expect(() => resume([[speculative[0]![1], speculative[0]![0]]])).toThrow(
          'invalid Box island state'
        );
        const tail = resume(speculative);
        expect(checksum(tail.world)).toBe(hash);
        expect(tail.sleepEvents).toEqual(
          r.sleepEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
        );
        expect(tail.bodyEvents).toEqual(
          r.bodyEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
        );
        expect(tail.contactEvents).toEqual(
          r.contactEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
        );
      }
    }, 30000);
    it(`separates Box${d}D speculative adjacency from reports and default playback ${start}`, () => {
      const ordered = replayBoxRecording(bytes, { sleepOrder: 'box', constraintOrder: 'box' });
      expect(ordered.contactEvents).toEqual([]);
      for (const row of rows) {
        const ids = ordered.bodyEvents
          .filter((e) => e.frame === row.frame)
          .map((e) => Number(e.bodyId >> 32n));
        expect(ids.join(' ')).toBe(row.moves);
      }
      const plain = replayBoxRecording(bytes);
      const legacy = replayBoxRecording(bytes, { sleepOrder: 'legacy', advance: wasm });
      expect(checksum(plain.world)).toBe(checksum(legacy.world));
      expect(plain.bodyEvents).toEqual([]);
    }, 30000);
  }
