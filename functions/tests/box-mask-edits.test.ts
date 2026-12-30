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
  type BoxFilterShape,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const read = (path: string) =>
  readFileSync(new URL('./fixtures/mask-edit-' + path, import.meta.url));
const key = (n: number) => (BigInt(n) << 32n) | 1n;
const lane = (id: bigint) => Math.floor((Number(id >> 32n) - 1) / 2);
const settings = {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  reportContactEvents: true,
  contactCallbacks: 'box',
  sensorCallbacks: 'box',
  sensorTiming: 'box',
} as const;
for (const d of [2, 3]) {
  const rows = read('b' + d + '.csv')
    .toString()
    .trim()
    .split('\n')
    .slice(1)
    .map(
      (s) =>
        s.split(',').map(Number) as [number, number, number, number, number, number, number, number]
    );
  for (const start of [0, 3]) {
    const bytes = read(start + '.b' + d + 'rec');
    const offset = start ? start - 1 : 0;
    const samples = rows.filter(([t]) => t > offset);
    for (const broadphase of ['sweep', 'tree'] as const) {
      it(`matches Box${d}D live mask edits on ${broadphase} from image ${start}`, () => {
        const options = {
          ...settings,
          ...(d === 3 && broadphase === 'tree' && { pairDiscovery: 'proxy' as const }),
        };
        const image = decodeBoxSnapshot(bytes, options);
        Object.assign(image.world.solver, {
          options: { ...image.world.solver.options, broadphase },
        });
        let hash: string | undefined;
        for (const advance of [step, wasm]) {
          const called: number[] = [];
          const run = replayBoxCommands(bytes, image.world, {
            ...image,
            ...options,
            advance,
            customFilter(a: BoxFilterShape, b: BoxFilterShape) {
              expect(a.proxyCategoryBits ?? b.proxyCategoryBits).toBeUndefined();
              called.push(lane(a.shapeId!));
              return true;
            },
          });
          const { world, history, bodies, contactEvents, sensorEvents, queries } = run;
          hash ??= checksum(world);
          expect(checksum(world)).toBe(hash);
          expect(called.sort()).toEqual(
            samples.flatMap(([, i, n]) => Array<number>(n).fill(i)).sort()
          );
          for (const [t, i, , begin, end, capacity, vx, ray] of samples) {
            const f = t - offset;
            if (!i) {
              seekFrame(world, history, f);
              const q = queries[f - 1]!;
              expect(Number((q.evaluated.hits[0]?.shapeId ?? 0n) >> 32n)).toBe(ray);
              expect(q.evaluated.hits[0]?.shapeId).toBe(q.native.hits[0]?.shapeId);
            }
            const reports = [
              ...contactEvents.filter((e) => e.frame === f && lane(e.shapeIdA!) === i),
              ...sensorEvents.filter((e) => e.frame === f && lane(e.sensorShapeId!) === i),
            ];
            expect(reports.filter((e) => e.type.endsWith('Begin'))).toHaveLength(begin);
            expect(reports.filter((e) => e.type.endsWith('End'))).toHaveLength(end);
            expect(
              run.contactHistory
                .get(f)!
                .pairs.filter((p) => lane(run.shapeFilters.get(p.colliderA)!.shapeId!) === i)
            ).toHaveLength(capacity);
            expect(
              Math.abs(getLinearVelocity(world, bodies.get(key(2 * i + 2))!)[0]! - vx)
            ).toBeLessThan(1e-7);
          }
          const cut = 2 - offset;
          const visitor = run.shapes.get(key(12))!;
          const filters = structuredClone(run.filterHistory.get(cut)!);
          expect(filters.get(visitor)!.categoryBits).toBe(1n << 63n);
          expect(filters.get(visitor)!.proxyCategoryBits).toBe(d === 3 ? 1n : undefined);
          expect(run.shapeFilters.get(visitor)!.proxyCategoryBits).toBeUndefined();
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          const tail = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...image,
            ...options,
            ...run.massHistory.get(cut)!,
            bodies,
            shapeParts: run.shapeParts,
            shapeFilters: filters,
            subscriptions: run.subscriptionHistory.get(cut)!,
            surfaces: run.surfaceHistory.get(cut)!,
            contactState: structuredClone(run.contactHistory.get(cut)!),
            sensorState: structuredClone(run.sensorStateHistory.get(cut)!),
            ...(options.pairDiscovery && { proxyState: run.proxyHistory.get(cut)! }),
            advance: advance === step ? wasm : step,
          });
          expect(checksum(tail.world)).toBe(hash);
          for (const [f, state] of tail.contactHistory)
            expect(state).toEqual(run.contactHistory.get(f + cut)!);
          for (const [f, state] of tail.sensorStateHistory)
            expect(state).toEqual(run.sensorStateHistory.get(f + cut)!);
        }
      }, 30000);
    }
    it(`keeps immediate group updates under default Box${d}D playback from image ${start}`, () => {
      const run = replayBoxRecording(bytes);
      expect(checksum(run.world)).toBe(
        checksum(replayBoxRecording(bytes, { advance: wasm }).world)
      );
      seekFrame(run.world, run.history, 3 - offset);
      expect(
        run.filterHistory.get(3 - offset)!.get(run.shapes.get(key(12))!)!.proxyCategoryBits
      ).toBeUndefined();
      expect(getLinearVelocity(run.world, run.bodies.get(key(2))!)[0]!).toBeCloseTo(-0.5, 7);
      expect(run.queries[2 - offset]!.evaluated.hits[0]!.shapeId).toBe(key(12));
    }, 30000);
  }
  it(`rejects invalid Box${d}D proxy category metadata`, () => {
    const bytes = read('3.b' + d + 'rec');
    const image = decodeBoxSnapshot(bytes, settings);
    const filters = new Map(image.shapeFilters);
    const [h, value] = [...filters][0]!;
    filters.set(h, { ...value, proxyCategoryBits: d === 2 ? 1n : 1n << 64n });
    expect(() =>
      replayBoxCommands(bytes, image.world, { ...image, ...settings, shapeFilters: filters })
    ).toThrow('shape filter binding');
  });
}
