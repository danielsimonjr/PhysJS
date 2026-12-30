import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getMass,
  getLinearVelocity,
  replayBoxRecording,
  replayBoxCommands,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxGeometryEdit,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (s: string) => readFileSync(new URL('./fixtures/host-geometry' + s, import.meta.url));
const key = (i: number) => (BigInt(i) << 32n) | 1n;
const wasm = createWasmStepper();
const settings = {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  reportContactEvents: true,
  contactCallbacks: 'box',
  sensorCallbacks: 'box',
  sensorTiming: 'box',
} as const;
const hull = read('.hull'),
  mesh = read('.mesh');
function after(frame: number) {
  const list: BoxGeometryEdit[] = [];
  for (const t of [2, 3, 8])
    list.push({ afterFrame: t - 1, shapeId: key(1), kind: 'hull', data: hull });
  list.push({ afterFrame: 1, shapeId: key(3), kind: 'hull', data: hull });
  for (const t of [4, 5, 6])
    list.push({
      afterFrame: t - 1,
      shapeId: key(1),
      kind: 'mesh',
      data: mesh,
      scale: [0.75, t === 4 ? 0.2 : 0.5, 0.5],
    });
  return list
    .filter((e) => e.afterFrame >= frame)
    .map((e) => ({ ...e, afterFrame: e.afterFrame - frame }));
}
for (const d of [2, 3]) {
  const samples = read('-b' + d + '.csv')
    .toString()
    .trim()
    .split('\n')
    .slice(1)
    .map(
      (s) => s.split(',').map(Number) as [number, number, number, number, number, number, number]
    );
  for (const start of [0, 2]) {
    const bytes = read('-' + start + '.b' + d + 'rec');
    const offset = start ? 1 : 0;
    it(`matches Box${d}D geometry changes, contact replacement and delayed mass from image ${start}`, () => {
      const options = {
        ...settings,
        ...(d === 3 && { pairDiscovery: 'proxy' as const, geometryEdits: after(offset) }),
      };
      let hash: string | undefined;
      for (const advance of [step, wasm]) {
        const run = replayBoxRecording(bytes, { ...options, advance });
        const { world, bodies, contactEvents, queries, contactHistory, history } = run;
        hash ??= checksum(world);
        expect(checksum(world)).toBe(hash);
        for (const [t, begin, end, capacity, vy, ray, mass] of samples) {
          if (t <= offset) continue;
          const f = t - offset;
          seekFrame(world, history, f);
          const events = contactEvents.filter((e) => e.frame === f);
          expect(events.filter((e) => e.type === 'contactBegin')).toHaveLength(begin);
          expect(events.filter((e) => e.type === 'contactEnd')).toHaveLength(end);
          expect(contactHistory.get(f)!.pairs).toHaveLength(capacity);
          expect(getLinearVelocity(world, bodies.get(key(2))!)[1]!).toBeCloseTo(vy, 7);
          expect(getMass(world, bodies.get(key(3))!)).toBeCloseTo(mass, 4);
          const { evaluated, native } = queries[f - 1]!;
          expect(evaluated.hits[0]?.shapeId).toBe(native.hits[0]?.shapeId);
          expect(evaluated.hits[0]?.fraction ?? -1).toBeCloseTo(ray, 7);
          if (d === 3) {
            const parts = run.shapePartHistory!.get(f)!.get(key(1))!;
            expect(parts[0]).toBe(run.shapes.get(key(1))!);
            const sheet = t >= 4 && t <= 6;
            expect(parts).toHaveLength(sheet ? 2 : 1);
            if (sheet)
              expect(parts.map((h) => run.filterHistory.get(f)!.get(h)!.triangleIndex)).toEqual([
                0, 1,
              ]);
          }
        }
        if (d === 3) {
          // Resume in a two-face mesh, including old visitors and contact slots.
          const cut = 5 - offset;
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          const tail = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...decodeBoxSnapshot(bytes, options),
            ...options,
            ...run.massHistory.get(cut)!,
            bodies,
            shapeParts: run.shapePartHistory!.get(cut)!,
            shapeFilters: run.filterHistory.get(cut)!,
            surfaces: run.surfaceHistory.get(cut)!,
            subscriptions: run.subscriptionHistory.get(cut)!,
            contactState: structuredClone(run.contactHistory.get(cut)!),
            sensorState: structuredClone(run.sensorStateHistory.get(cut)!),
            proxyState: run.proxyHistory.get(cut)!,
            geometryEdits: after(5),
            advance: advance === step ? wasm : step,
          });
          expect(checksum(tail.world)).toBe(hash);
          for (const [f, state] of tail.contactHistory)
            expect(state).toEqual(run.contactHistory.get(f + cut)!);
          for (const [f, state] of tail.shapePartHistory!)
            expect(state).toEqual(run.shapePartHistory!.get(f + cut)!);
        }
      }
    }, 30000);
    it(`keeps unaugmented Box${d}D replay from image ${start} faithful to the stream`, () => {
      const run = replayBoxRecording(bytes);
      expect(checksum(run.world)).toBe(
        checksum(replayBoxRecording(bytes, { advance: wasm }).world)
      );
      expect(run.queries[1 - offset]!.evaluated.hits.length).toBe(d === 3 ? 0 : 1);
      expect(run.shapePartHistory).toBeUndefined();
    }, 30000);
  }
}
it('applies geometry before same-position material edits and counts intervening commands', () => {
  const bytes = read('-2.b3rec');
  const shared = { afterFrame: 0, afterCommands: 1, shapeId: key(1) };
  const run = replayBoxRecording(bytes, {
    geometryEdits: [{ ...shared, kind: 'mesh', data: mesh, scale: [0.75, 0.5, 0.5] }],
    materialEdits: [
      {
        ...shared,
        friction: 0.55,
        restitution: 0,
        rollingResistance: 0,
        materialIndex: 0,
        userMaterialId: 99n,
        tangentVelocity: [0, 0, 0],
      },
    ],
  });
  const parts = run.shapePartHistory!.get(1)!.get(key(1))!;
  expect(parts).toHaveLength(2);
  for (const h of parts) expect(run.surfaceHistory.get(1)!.get(h)!.userMaterialId).toBe(99n);
  expect(run.queries[0]!.evaluated.hits[0]!.fraction).toBeCloseTo(0.375, 7);
});
it('rejects malformed, stale and misplaced host replacements without committing edits', () => {
  const bytes = read('-2.b3rec'),
    image = decodeBoxSnapshot(bytes);
  const original = checksum(image.world);
  const first = after(1)[0]!;
  const damaged = Buffer.from(hull);
  damaged[20] = 1;
  const cases: BoxGeometryEdit[] = [
    { ...first, shapeId: key(20) },
    { ...first, afterCommands: 200 },
    { ...first, afterFrame: -1 },
    { ...first, data: hull.subarray(1) },
    { ...first, data: damaged },
    { ...first, kind: 'mesh', data: hull, scale: [1, 1, 1] },
    { ...first, kind: 'mesh', data: mesh, scale: [1, 1, NaN] },
  ];
  for (const edit of cases) {
    expect(() =>
      replayBoxCommands(bytes, image.world, { ...image, geometryEdits: [first, edit] })
    ).toThrow();
    expect(checksum(image.world)).toBe(original);
  }
  expect(() => replayBoxRecording(read('-2.b2rec'), { geometryEdits: [first] })).toThrow(
    /Box3D geometry/
  );
});
