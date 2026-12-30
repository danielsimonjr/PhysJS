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
  type BoxFilterShape,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const ordered = {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  reportContactEvents: true,
} as const;
const settings = { ...ordered, contactCallbacks: 'box' } as const;
const read = (file: string) =>
  readFileSync(new URL('./fixtures/admission-' + file, import.meta.url));
const slot = (id: bigint) => Number(id >> 32n);
const lane = (id: bigint) => Math.floor((slot(id) - 1) / 2);
const rows = (d: number, fresh = false) =>
  read((fresh ? 'fresh-' : '') + 'b' + d + '.csv')
    .toString()
    .trim()
    .split('\n')
    .map((s) => s.split(','));

function gate(offset: number) {
  const calls: string[][] = [];
  return {
    calls,
    customFilter(a: BoxFilterShape, b: BoxFilterShape) {
      expect(a.contactFrame).toBe(b.contactFrame!);
      const tick = a.contactFrame! + offset;
      const accept = (tick + lane(a.shapeId!)) % 2;
      calls.push([
        String(tick),
        'F',
        String(slot(a.shapeId!)),
        String(slot(b.shapeId!)),
        String(accept),
      ]);
      return !!accept;
    },
  };
}

for (const d of [2, 3]) {
  for (const image of [0, 1, 2, 3]) {
    const offset = image === 1 ? 1 : 0;
    const bytes = read(image + '.b' + d + 'rec');
    const from = (f: number) =>
      rows(d, image === 3).filter(([frame]) => Number(frame) > f + offset);
    it(
      'matches Box' +
        d +
        'D new-pair callbacks, capacities and physical response in image ' +
        image,
      () => {
        let hash: string | undefined;
        const initial = decodeBoxSnapshot(bytes, settings);
        expect(initial.contactState!.filterFrame).toBe(0);
        if (image === 1) expect(initial.contactState!.pairs.length).toBe(2);
        if (image === 2)
          expect(initial.contactState!.filterMoves!.length).toBeGreaterThanOrEqual(4);
        for (const advance of [step, wasm]) {
          const log = gate(offset);
          const run = replayBoxRecording(bytes, {
            ...settings,
            customFilter: log.customFilter,
            advance,
          });
          hash ??= checksum(run.world);
          expect(checksum(run.world)).toBe(hash);
          expect(log.calls).toEqual(from(0).filter(([, k]) => k === 'F'));
          expect(run.contactHistory.get(0)).toEqual(initial.contactState!);
          // The ordinary manifold test loses two recycling-only contacts on
          // step three. The zero-recycling native control isolates this effect.
          for (const kind of ['B', 'E']) {
            const reports = run.contactEvents
              .filter((e) => e.type === (kind === 'B' ? 'contactBegin' : 'contactEnd'))
              .map((e) => [
                String(e.frame + offset),
                kind,
                String(slot(e.shapeIdA!)),
                String(slot(e.shapeIdB!)),
              ]);
            expect(reports).toEqual(
              rows(d, true).filter(([f, k]) => k === kind && Number(f) > offset)
            );
          }
          for (const [tick, kind, index, bodyId, count, x, v] of from(0)) {
            if (kind !== 'S') continue;
            const frame = Number(tick) - offset;
            const contacts = run.contactHistory.get(frame)!;
            expect(contacts.filterFrame).toBe(frame);
            expect(contacts.filterMoves).toBeUndefined();
            expect(
              contacts.pairs.filter(
                (p) => lane(run.shapeFilters.get(p.colliderA)!.shapeId!) === Number(index)
              )
            ).toHaveLength(Number(count));
            seekFrame(run.world, run.history, frame);
            const body = run.bodies.get((BigInt(bodyId!) << 32n) | 1n)!;
            expect(Math.abs(getPosition(run.world, body)[0]! - Number(x))).toBeLessThan(1e-7);
            expect(Math.abs(getLinearVelocity(run.world, body)[0]! - Number(v))).toBeLessThan(1e-7);
          }
          if (image === 3) continue;
          const cut = image === 2 ? 6 : 1;
          seekFrame(run.world, run.history, cut);
          restore(run.world, snapshot(run.world));
          const next = gate(offset);
          const saved = structuredClone(run.contactHistory.get(cut)!);
          // Infer callback timing and the absolute command count from the checkpoint.
          const tail = replayBoxCommands(commandsAfterFrame(bytes, cut), run.world, {
            ...ordered,
            ...run.massHistory.get(cut)!,
            config: initial.config,
            advance: advance === step ? wasm : step,
            bodies: run.bodies,
            shapeParts: run.shapeParts,
            shapeFilters: run.filterHistory.get(cut)!,
            subscriptions: run.subscriptionHistory.get(cut)!,
            surfaces: run.surfaceHistory.get(cut)!,
            contactState: saved,
            customFilter: next.customFilter,
          });
          expect(saved).toEqual(run.contactHistory.get(cut)!);
          expect(next.calls).toEqual(from(cut).filter(([, k]) => k === 'F'));
          expect(tail.contactEvents).toEqual(
            run.contactEvents
              .filter((e) => e.frame > cut)
              .map((e) => ({ ...e, frame: e.frame - cut }))
          );
          expect(checksum(tail.world)).toBe(hash);
        }
      },
      30000
    );
  }

  it(
    'keeps Box' + d + 'D detection callbacks and ordinary TS/WASM playback unchanged',
    () => {
      const bytes = read('0.b' + d + 'rec');
      let calls = 0;
      const customFilter = (a: BoxFilterShape, b: BoxFilterShape) => {
        expect(a.contactFrame ?? b.contactFrame).toBeUndefined();
        calls++;
        return true;
      };
      const run = replayBoxRecording(bytes, { ...ordered, customFilter });
      expect(calls).toBe(68);
      expect(run.contactHistory.get(10)!.filterFrame).toBeUndefined();
      const direct = replayBoxRecording(bytes, {
        ...ordered,
        contactCallbacks: 'detection',
        customFilter,
        advance: wasm,
      });
      expect(calls).toBe(136);
      expect(checksum(direct.world)).toBe(checksum(run.world));
      expect(checksum(replayBoxRecording(bytes).world)).toBe(
        checksum(replayBoxRecording(bytes, { advance: wasm }).world)
      );
    },
    30000
  );
}

it('rejects conflicting contact callback settings, invalid returns and corrupt move metadata', () => {
  const bytes = read('2.b2rec');
  const init = decodeBoxSnapshot(bytes, settings);
  expect(() => decodeBoxSnapshot(bytes, { contactCallbacks: 'box' })).toThrow(/creation-time/);
  expect(() =>
    replayBoxRecording(bytes, { ...settings, contactCallbacks: 'always' as never })
  ).toThrow(/callbacks/);
  expect(() => replayBoxRecording(bytes, { ...settings, customFilter: () => 0 as never })).toThrow(
    /boolean/
  );
  const saved = init.contactState!;
  expect(() =>
    replayBoxCommands(bytes, init.world, { ...init, contactCallbacks: 'detection' })
  ).toThrow(/checkpoint/);
  for (const filterFrame of [NaN, -1, 0.5, Number.MAX_SAFE_INTEGER + 1]) {
    expect(() =>
      replayBoxCommands(bytes, init.world, { ...init, contactState: { ...saved, filterFrame } })
    ).toThrow(/checkpoint/);
  }
  const first = saved.filterMoves![0]!;
  for (const filterMoves of [[first, first], [-1 as never], {} as never]) {
    expect(() =>
      replayBoxCommands(bytes, init.world, { ...init, contactState: { ...saved, filterMoves } })
    ).toThrow(/filter moves/);
  }
});
