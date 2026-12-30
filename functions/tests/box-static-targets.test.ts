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
const read = (s: string) => readFileSync(new URL('./fixtures/static-' + s, import.meta.url));
const slot = (id: bigint) => Number(id >> 32n);
const report = {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  reportContactEvents: true,
} as const;
const query = { sensorTiming: 'box', sensorCallbacks: 'box', sweepCallbacks: 'box' } as const;
const rows = (caseId: string, dims: number) =>
  read(caseId + '-b' + dims + '.csv')
    .toString()
    .trim()
    .split('\n')
    .map((row) => row.split(','));

for (const dims of [2, 3])
  for (const loaded of [0, 1]) {
    const solid = '0-' + loaded;
    const bytes = read(solid + '.b' + dims + 'rec');
    const native = rows(solid, dims);
    const name = 'Box' + dims + 'D image ' + loaded;
    it(
      name + ' samples contact subscriptions after static targets move and retain their new bounds',
      () => {
        let digest: string | undefined;
        for (const advance of [step, wasm]) {
          const run = replayBoxRecording(bytes, { ...report, advance });
          digest ??= checksum(run.world);
          expect(checksum(run.world)).toBe(digest);
          const events = run.contactEvents.map((e) => [
            String(e.frame),
            e.type === 'contactBegin' ? 'B' : 'E',
            String(slot(e.shapeIdA!)),
            String(slot(e.shapeIdB!)),
          ]);
          expect(events).toEqual(native.filter(([, kind]) => kind !== 'P'));
          // Capacity includes broadphase allocations before actual contact.
          for (const [f, kind, ...counts] of native) {
            if (kind !== 'P') continue;
            const history = run.contactHistory.get(Number(f))!;
            const actual = Array(6).fill(0);
            for (const { colliderA } of history.pairs) {
              const lane = Math.floor((slot(run.shapeFilters.get(colliderA)!.shapeId!) - 1) / 2);
              actual[lane]++;
            }
            expect(actual).toEqual(counts.map(Number));
          }
          // At step eight the second 4 mm transform stays inside the first
          // proxy. Rebuilding from the final pose would reverse all six lanes.
          const cut = 8 - 2 * loaded;
          const bounds = run.contactHistory.get(cut)!.bounds;
          const first = run.shapes.get((1n << 32n) | 1n)!;
          const second = run.shapes.get((3n << 32n) | 1n)!;
          expect(bounds.get(first)!.min[1]).toBeCloseTo(0.04 + 0.051 - 0.025, 6);
          expect(bounds.get(second)!.min[1]).toBeCloseTo(3 + 0.04 + 0.094 - 0.07, 6);
          seekFrame(run.world, run.history, cut);
          restore(run.world, snapshot(run.world));
          const saved = structuredClone(run.contactHistory.get(cut)!);
          const restart = replayBoxCommands(commandsAfterFrame(bytes, cut), run.world, {
            ...report,
            ...run.massHistory.get(cut)!,
            config: decodeBoxSnapshot(bytes, report).config,
            advance: advance === step ? wasm : step,
            bodies: run.bodies,
            shapeParts: run.shapeParts,
            shapeFilters: run.filterHistory.get(cut)!,
            surfaces: run.surfaceHistory.get(cut)!,
            subscriptions: run.subscriptionHistory.get(cut)!,
            contactState: saved,
          });
          expect(saved).toEqual(run.contactHistory.get(cut)!);
          expect(restart.contactEvents).toEqual(
            run.contactEvents
              .filter((e) => e.frame > cut)
              .map((e) => ({ ...e, frame: e.frame - cut }))
          );
          expect(checksum(restart.world)).toBe(digest);
        }
        // Requesting native reports does not change ordered contact allocation.
        expect(checksum(replayBoxRecording(bytes, { constraintOrder: 'box' }).world)).toBe(digest!);
        const ordinary = replayBoxRecording(bytes, { contactSubscriptions: 'creation' });
        for (const [f, k, ...counts] of native)
          if (k === 'P')
            expect(ordinary.contactHistory.get(Number(f))!.pairs.length).toBe(
              counts.map(Number).reduce((a, b) => a + b, 0)
            );
      },
      30000
    );

    const sensor = '1-' + loaded;
    const sensorBytes = read(sensor + '.b' + dims + 'rec');
    const candidates = rows(sensor, dims);
    const expected = (cut: number) =>
      candidates.filter(([f]) => Number(f) > cut).map((row) => row.slice(2).map(Number));
    const watch = () => {
      const calls: number[][] = [];
      const customFilter = (a: BoxFilterShape, b: BoxFilterShape) => {
        expect(!!a.sweep || !!a.sensorQuery).toBe(true);
        expect(!!a.sensorQuery).toBe(a.sensor);
        calls.push([slot(a.shapeId!), slot(b.shapeId!)]);
        return true;
      };
      return { calls, customFilter };
    };
    it(
      name + ' visits shifted static proxy bounds in both sweep and directional sensor queries',
      () => {
        let digest: string | undefined;
        for (const advance of [step, wasm]) {
          const log = watch();
          const full = replayBoxRecording(sensorBytes, {
            ...query,
            advance,
            customFilter: log.customFilter,
          });
          expect(log.calls).toEqual(expected(0));
          expect(full.sensorEvents).toEqual([]);
          digest ??= checksum(full.world);
          expect(checksum(full.world)).toBe(digest);
          const cut = 3 - 2 * loaded;
          seekFrame(full.world, full.history, cut);
          restore(full.world, snapshot(full.world));
          const next = watch();
          const restart = replayBoxCommands(commandsAfterFrame(sensorBytes, cut), full.world, {
            ...query,
            ...full.massHistory.get(cut)!,
            config: decodeBoxSnapshot(sensorBytes, query).config,
            advance: advance === step ? wasm : step,
            customFilter: next.customFilter,
            sensorState: structuredClone(full.sensorStateHistory.get(cut)!),
            shapeParts: full.shapeParts,
            shapeFilters: full.filterHistory.get(cut)!,
            surfaces: full.surfaceHistory.get(cut)!,
            subscriptions: full.subscriptionHistory.get(cut)!,
          });
          expect(next.calls).toEqual(expected(cut));
          expect(checksum(restart.world)).toBe(digest);
        }
      },
      30000
    );
    it(
      name + ' retains ordinary TS/WASM replay on the moving static controls',
      () => {
        for (const sample of [bytes, sensorBytes]) {
          const direct = replayBoxRecording(sample);
          const compiled = replayBoxRecording(sample, { advance: wasm });
          expect(compiled.contactHistory.size).toBe(0);
          expect(checksum(compiled.world)).toBe(checksum(direct.world));
        }
      },
      30000
    );
  }

it('uses the moved Box3D static margin to decide which zero-category pair can stop a body', () => {
  const bytes = read('zero.b3rec');
  const expected = read('zero.csv')
    .toString()
    .trim()
    .split('\n')
    .map((row) => row.split(',').map(Number));
  const config = { ...report, pairDiscovery: 'proxy' } as const;
  for (const advance of [step, wasm]) {
    const r = replayBoxRecording(bytes, { ...config, advance });
    for (const [t, lane, count, x, v] of expected) {
      seekFrame(r.world, r.history, t!);
      const key = (BigInt(lane! * 2 + 1) << 32n) | 1n;
      const body = r.bodies.get(key + (1n << 32n))!;
      const proxy = r.proxyHistory.get(t!)!;
      expect(proxy.pairs.get(key)?.size ?? 0).toBe(count!);
      expect(Math.abs(getPosition(r.world, body)[0]! - x!)).toBeLessThan(1e-6);
      expect(Math.abs(getLinearVelocity(r.world, body)[0]! - v!)).toBeLessThan(1e-6);
    }
    const digest = checksum(r.world);
    seekFrame(r.world, r.history, 2);
    const replay = replayBoxCommands(commandsAfterFrame(bytes, 2), r.world, {
      ...config,
      ...r.massHistory.get(2)!,
      config: decodeBoxSnapshot(bytes, config).config,
      advance: advance === step ? wasm : step,
      bodies: r.bodies,
      shapeParts: r.shapeParts,
      shapeFilters: r.filterHistory.get(2)!,
      surfaces: r.surfaceHistory.get(2)!,
      subscriptions: r.subscriptionHistory.get(2)!,
      contactState: r.contactHistory.get(2)!,
      proxyState: r.proxyHistory.get(2)!,
    });
    expect(checksum(replay.world)).toBe(digest);
    // Ordinary groups continue to grant positive overrides in both lanes.
    const plain = replayBoxRecording(bytes, { ...report, advance });
    for (const id of [2n, 4n])
      expect(
        Math.abs(getLinearVelocity(plain.world, plain.bodies.get((id << 32n) | 1n)!)[0]!)
      ).toBeLessThan(1e-6);
  }
}, 30000);
