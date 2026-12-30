import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createContactSimplexCache,
  createWasmStepper,
  decodeBoxSnapshot,
  getPosition,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxContinuousImpact,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const read = (name: string) => readFileSync(new URL('./fixtures/tree-' + name, import.meta.url));
const order = { constraintOrder: 'box', sweepOrder: 'box' } as const;
const options = { ...order, toiRefinement: 'box' } as const;
const id = (slot: number) => BigInt(slot + 1) * 0x100000000n + 1n;
type Run = ReturnType<typeof replayBoxRecording>;

function watch(veto = false) {
  const events: BoxContinuousImpact[] = [];
  const preContinuous = (hit: BoxContinuousImpact) => {
    events.push(hit);
    return !(
      veto &&
      (hit.childIndexA === 17 || (hit.shapeIdA === id(1) && hit.triangleIndexA === 36))
    );
  };
  return { events, preContinuous };
}

function check(run: Run, events: BoxContinuousImpact[], shots: number[][], veto = false) {
  expect(events).toHaveLength(18);
  const bullets = [...run.bodies.values()].slice(2);
  expect(bullets).toHaveLength(shots.length);
  for (const r of shots) {
    const body = bullets[r[0]!]!;
    const hit = events.find((e) => e.shapeIdB === BigInt(r[4]!))!;
    expect(hit.shapeIdA).toBe(BigInt(r[3]!));
    expect(hit.childIndexA ?? -1).toBe(r[11]!);
    expect(hit.triangleIndexA ?? -1).toBe(r[12]!);
    expect(hit.childIndexB).toBeUndefined();
    expect(hit.triangleIndexB).toBeUndefined();
    // Columns 15–16 compare the standalone native TOI with the
    // world callback, which only identifies the pair of parent shapes.
    expect(r[15]).toBe(0);
    expect(r[16]).toBe(0);
    expect(Math.abs(hit.fraction - r[13]!)).toBeLessThan(4e-7);
    expect(Math.abs(getPosition(run.world, body)[0]! - r[veto ? 17 : 1]!)).toBeLessThan(6e-7);
    for (let j = 0; j < 3; j++) {
      expect(Math.abs(hit.normal[j]! - r[j + 8]!)).toBeLessThan(5e-6);
      expect(Math.abs(hit.points[0]!.position[j]! - r[j + 5]!)).toBeLessThan(1e-6);
    }
  }
}

for (const loaded of [0, 1]) {
  const bytes = read('impact-' + loaded + '.b3rec');
  const [tree, mesh, ...rows] = read('impact-' + loaded + '.csv')
    .toString()
    .trim()
    .split('\n');
  const shots = rows.map((line) => line.split(',').map(Number));
  it(
    'retains native Box3D child and face order across shared mesh hits, image ' + loaded,
    () => {
      const observer = watch();
      const run = replayBoxRecording(bytes, {
        ...options,
        advance: step,
        preContinuous: observer.preContinuous,
      });
      check(run, observer.events, shots);
      // Direct b3QueryCompound and b3QueryMesh visits. A repeated
      // 64-triangle instance consumes a single traversal rank.
      const ranks = new Map<number, number>();
      const faces = mesh!.split(',').slice(1).map(Number);
      const handles = run.shapeParts.get(id(0))!;
      expect(handles).toHaveLength(24 + 4 * 64);
      for (const h of handles) {
        const f = run.shapeFilters.get(h)!;
        ranks.set(f.childOrder!, f.childIndex!);
      }
      expect([...ranks.keys()].sort((a, b) => a - b)).toEqual(
        Array.from({ length: 28 }, (_, i) => i)
      );
      expect(Array.from({ length: 28 }, (_, i) => ranks.get(i))).toEqual(
        tree!.split(',').slice(1).map(Number)
      );
      for (const index of [16, 17, 18, 19]) {
        const parts = handles
          .map((h) => run.shapeFilters.get(h)!)
          .filter((f) => f.childIndex === index);
        expect(parts.map((f) => f.triangleIndex)).toEqual(faces);
        expect(new Set(parts.map((f) => f.childOrder)).size).toBe(1);
      }
      const digest = checksum(run.world);
      const saved = loaded ? 0 : 1;
      seekFrame(run.world, run.history, saved);
      restore(run.world, snapshot(run.world));
      const restart = watch();
      const remaining = loaded ? bytes : commandsAfterFrame(bytes, 1);
      const resumed = replayBoxCommands(remaining, run.world, {
        ...options,
        advance: wasm,
        simplexCache: createContactSimplexCache(),
        config: decodeBoxSnapshot(bytes, options).config,
        continuous: true,
        sweepState: structuredClone(run.sweepStateHistory.get(saved)!),
        ...run.massHistory.get(saved)!,
        shapeParts: run.shapeParts,
        shapeFilters: structuredClone(run.filterHistory.get(saved)!),
        subscriptions: run.subscriptionHistory.get(saved)!,
        surfaces: run.surfaceHistory.get(saved)!,
        preContinuous: restart.preContinuous,
      });
      expect(restart.events).toEqual(observer.events);
      expect(checksum(resumed.world)).toBe(digest);
      check(resumed, restart.events, shots);
      // Several children or faces improve the result. Native vetoes cover
      // a whole parent shape and must not fall through to another child.
      const blocked = watch(true);
      const filtered = replayBoxRecording(bytes, {
        ...options,
        advance: wasm,
        preContinuous: blocked.preContinuous,
      });
      expect(shots[12]![14]!).toBeGreaterThan(1);
      expect(shots[16]![14]!).toBeGreaterThan(1);
      check(filtered, blocked.events, shots, true);
    },
    120000
  );
}

it('preserves older compound bindings and validates the complete child permutation', () => {
  const bytes = read('impact-1.b3rec');
  const legacy = decodeBoxSnapshot(bytes, order);
  expect([...legacy.shapeFilters.values()].every((f) => f.childOrder === undefined)).toBe(true);
  const old = watch();
  replayBoxCommands(bytes, legacy.world, {
    ...legacy,
    ...options,
    preContinuous: old.preContinuous,
  });
  expect(old.events.find((h) => h.shapeIdB === id(4))!.childIndexA).toBe(20);
  const image = decodeBoxSnapshot(bytes, options);
  const handles = image.shapeParts.get(id(0))!;
  const digest = checksum(image.world);
  function wrong(i: number, rank?: number) {
    const bindings = new Map(image.shapeFilters);
    const h = handles[i]!;
    const { childOrder: _, ...rest } = bindings.get(h)!;
    bindings.set(h, rank === undefined ? rest : { ...rest, childOrder: rank });
    expect(() =>
      replayBoxCommands(bytes, image.world, { ...image, shapeFilters: bindings })
    ).toThrow(RangeError);
    expect(checksum(image.world)).toBe(digest);
  }
  wrong(0, -1);
  wrong(0, 28);
  wrong(0, 1.5);
  wrong(0, image.shapeFilters.get(handles[1]!)!.childOrder!);
  wrong(17);
  wrong(17, 0);
  const direct = watch();
  replayBoxCommands(bytes, image.world, { ...image, preContinuous: direct.preContinuous });
  expect(direct.events.find((h) => h.shapeIdB === id(4))!.childIndexA).toBe(23);
}, 120000);

it('rejects malformed Box3D compound traversal before replaying the image', () => {
  const bytes = read('impact-1.b3rec');
  const registry = Number(bytes.readBigUInt64LE(32));
  expect(bytes[registry + 4]).toBe(3);
  const base = registry + 9;
  const first = bytes.readInt32LE(base + 12);
  const root = bytes.readInt32LE(base + 32);
  const branch = first + 48 * root;
  function broken(offset: number, value: number) {
    const data = Buffer.from(bytes);
    data.writeInt32LE(value, base + offset);
    expect(() => decodeBoxSnapshot(data, options)).toThrow(/compound tree/);
  }
  broken(16, 0); // tree version
  broken(32, -1);
  broken(40, 0x7fffffff);
  broken(branch + 32, root);
  broken(branch + 36, bytes.readInt32LE(base + branch + 32));
  broken(first + 32, 1); // duplicate leaf payload
  broken(first + 40, -1); // orphan leaf
}, 120000);

it('distinguishes disjoint compound and mesh candidates from isolated Box3D hulls', () => {
  const data = read('clearance.b3rec');
  const cases = read('clearance.csv')
    .toString()
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
  expect(cases).toHaveLength(24);
  const original = watch();
  replayBoxRecording(data, { ...order, preContinuous: original.preContinuous });
  expect(original.events).toHaveLength(16);
  expect(
    original.events.every((h) => h.childIndexA === undefined && h.triangleIndexA === undefined)
  ).toBe(true);
  for (const advance of [step, wasm]) {
    const observer = watch();
    const run = replayBoxRecording(data, {
      ...options,
      advance,
      preContinuous: observer.preContinuous,
    });
    const bullets = [...run.bodies.values()].slice(-24);
    expect(observer.events).toHaveLength(8);
    for (const [i, r] of cases.entries()) {
      if (i < 18) expect(r[2]).toBe(r[3]); // public child or mesh overlap query
      const body = bullets[i]!;
      expect(
        observer.events.filter((h) => run.world.colliders.byHandle.get(h.colliderB)!.body === body)
      ).toHaveLength(r[3]!);
      expect(Math.abs(getPosition(run.world, body)[0]! - r[4]!)).toBeLessThan(2e-6);
    }
  }
}, 120000);
