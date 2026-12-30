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
  readFileSync(new URL('./fixtures/rail-seam' + suffix, import.meta.url));
const rows = read('.csv')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
const id = (slot: number) => (BigInt(slot) << 32n) | 1n;
const settings = {
  constraintOrder: 'box',
  cornerPolicy: 'box2d',
  contactCallbacks: 'box',
  contactSubscriptions: 'creation',
  contactRecycling: 'box',
  reportContactEvents: true,
} as const;
const wasm = createWasmStepper();

function sample(advance: typeof step) {
  const calls: string[][] = [];
  let current: string[] = [];
  const run: typeof step = (world, dt, hooks) => {
    current = [];
    calls.push(current);
    advance(world, dt, hooks);
  };
  return {
    calls,
    hooks: {
      advance: run,
      preSolve: (m: { colliderA: number; colliderB: number }) => {
        current.push(m.colliderA + ':' + m.colliderB);
        return true;
      },
    },
  };
}

for (const start of [0, 3]) {
  const bytes = read('-' + start + '.b2rec');
  const base = start ? 2 : 0;
  it(`matches Box2D chain contact lifetimes, mixed materials and per-point loads from step ${start}`, () => {
    const initial = decodeBoxSnapshot(bytes, settings);
    if (base) {
      const pairs = initial.contactState!.pairs;
      expect(pairs.filter((p) => p.material?.friction === 0.5)).toHaveLength(3);
      const empty = pairs.filter((p) => p.emptyChainPose);
      expect(empty).toHaveLength(3);
      expect(empty.map((p) => p.emptyChainPose![0]).sort((a, b) => a - b)[0]).toBeCloseTo(0.012, 6);
    }
    let hash: string | undefined;
    for (const advance of [step, wasm]) {
      const { calls, hooks } = sample(advance);
      const r = replayBoxRecording(bytes, { ...settings, ...hooks });
      const { world, history } = r;
      hash ??= checksum(world);
      expect(checksum(world)).toBe(hash);
      for (const row of rows.slice(3 * base)) {
        const t = row[0]!,
          frame = t - base,
          lane = row[1]!;
        if (!lane) seekFrame(world, history, frame);
        const body = r.bodies.get(id(2 * lane + 2))!;
        const v = getLinearVelocity(world, body);
        for (let k = 0; k < 2; k++) expect(Math.abs(v[k]! - row[7 + k]!)).toBeLessThan(1e-6);
        const solid = r.shapes.get(id(3 * lane + 3))!;
        for (let i = 0; i < 2; i++) {
          const edge = r.shapes.get(id(3 * lane + i + 1))!;
          const key = Math.min(solid, edge) + ':' + Math.max(solid, edge);
          const impulses = world.solver.cache.get(key) ?? [];
          expect(impulses).toHaveLength(row[2 + i]!);
          for (let j = 0; j < 2; j++)
            expect(Math.abs((impulses[j]?.normal ?? 0) - row[9 + 2 * i + j]!)).toBeLessThan(1e-6);
          const bits = (k: number) => (row[k]! >> i) & 1;
          expect(calls[frame - 1]!.filter((p) => p === key)).toHaveLength(bits(6));
          const events = r.contactEvents.filter(
            (e) => e.frame === frame && e.colliderA === edge && e.colliderB === solid
          );
          expect(events.filter((e) => e.type === 'contactBegin')).toHaveLength(bits(4));
          expect(events.filter((e) => e.type === 'contactEnd')).toHaveLength(bits(5));
        }
      }
      const cut = (base ? 7 : 2) - base;
      seekFrame(world, history, cut);
      restore(world, snapshot(world));
      const next = sample(advance === step ? wasm : step);
      const contactState = structuredClone(r.contactHistory.get(cut)!);
      const restart = () =>
        replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
          ...initial,
          ...settings,
          ...r.massHistory.get(cut)!,
          bodies: r.bodies,
          chains: r.chains,
          shapeParts: r.shapeParts,
          shapeSlots: r.shapeSlotHistory.get(cut)!,
          shapeFilters: r.filterHistory.get(cut)!,
          surfaces: r.surfaceHistory.get(cut)!,
          subscriptions: r.subscriptionHistory.get(cut)!,
          jointState: r.jointHistory.get(cut)!,
          contactState,
          ...next.hooks,
        });
      const empty = contactState.pairs.find((p) => p.emptyChainPose)!.emptyChainPose!;
      const dx = empty[0];
      Reflect.set(empty, 0, NaN);
      expect(restart).toThrow('invalid Box empty chain pose');
      Reflect.set(empty, 0, dx);
      const tail = restart();
      expect(checksum(tail.world)).toBe(hash);
      expect(next.calls).toEqual(calls.slice(cut));
      expect(tail.contactEvents.map((e) => ({ ...e, frame: e.frame + cut }))).toEqual(
        r.contactEvents.filter((e) => e.frame > cut)
      );
    }
  }, 30000);
  it(`keeps default replay and full per-detection vetoes on chain recording ${start}`, () => {
    expect(checksum(replayBoxRecording(bytes).world)).toBe(
      checksum(replayBoxRecording(bytes, { advance: wasm }).world)
    );
    const controls = sample(step);
    const result = replayBoxRecording(bytes, {
      ...settings,
      ...controls.hooks,
      contactRecycling: 'conservative',
    });
    expect(result.contactHistory.get(1)!.pairs.every((p) => !p.emptyChainPose)).toBe(true);
    expect(controls.calls[base ? 0 : 2]!).toHaveLength(5);
    const ordinary = sample(step);
    const seen = replayBoxRecording(bytes, {
      ...settings,
      ...ordinary.hooks,
      contactCallbacks: 'detection',
    });
    expect(ordinary.calls).toEqual(controls.calls);
    expect(seen.contactHistory.get(1)!.pairs.every((p) => !p.emptyChainPose)).toBe(true);
    for (const contactCallbacks of ['box', 'detection'] as const) {
      let calls = 0;
      const blocked = replayBoxRecording(bytes, {
        ...settings,
        contactCallbacks,
        preSolve: () => {
          calls++;
          return false;
        },
      });
      expect(calls).toBeGreaterThan(30);
      expect(blocked.world.solver.cache.size).toBe(0);
      expect(getLinearVelocity(blocked.world, blocked.bodies.get(id(2))!)).toEqual([4, -2]);
    }
  }, 30000);
}
