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
  type BoxMixCallback,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const read = (suffix: string) =>
  readFileSync(new URL('./fixtures/held-seam' + suffix, import.meta.url));
const rows = read('.csv')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => {
    const [frame, lane, preSolve, friction, restitution, points, ...speed] = s.split(',');
    return {
      t: Number(frame),
      lane: Number(lane),
      preSolve: Number(preSolve),
      friction: Number(friction),
      restitution: Number(restitution),
      points: points!,
      speed: speed.map(Number),
    };
  });
const key = (lane: number) => (BigInt([2, 3, 6, 7, 10, 11][lane]!) << 32n) | 1n;
const settings = {
  constraintOrder: 'box',
  contactCallbacks: 'box',
  contactSubscriptions: 'creation',
  contactRecycling: 'box',
  reportContactEvents: true,
} as const;
const wasm = createWasmStepper();
function sample(advance: typeof step) {
  const calls: number[][] = [];
  let current: number[] = [];
  const mixer =
    (offset: number): BoxMixCallback =>
    (_, id, value, visitor) => {
      const index = offset + Number(visitor) - 10;
      current[index] = 10 * current[index]! + Number(id);
      return value + (id === (offset ? 2n : 1n) ? 0.25 : 0);
    };
  const run: typeof step = (w, dt, hooks) => {
    current = Array<number>(13).fill(0);
    calls.push(current);
    advance(w, dt, hooks);
  };
  return {
    calls,
    hooks: {
      advance: run,
      frictionCallback: mixer(0),
      restitutionCallback: mixer(6),
      preSolve: () => {
        current[12] = current[12]! + 1;
        return false;
      },
    },
  };
}

for (const start of [0, 2]) {
  const bytes = read('-' + start + '.b3rec');
  const base = start ? 1 : 0;
  it(`holds Box3D mesh coefficients and skips resampling until the next clip from ${start}`, () => {
    const initial = decodeBoxSnapshot(bytes, settings);
    if (base) {
      expect(initial.contactState!.pairs).toHaveLength(6);
      for (const p of initial.contactState!.pairs) {
        expect(p.material!.friction).toBe(0.25);
        expect(p.material!.restitution).toBe(0.25);
      }
    }
    let hash: string | undefined;
    for (const advance of [step, wasm]) {
      const { calls, hooks } = sample(advance);
      const result = replayBoxRecording(bytes, { ...settings, ...hooks });
      const { world, history, bodies } = result;
      hash ??= checksum(world);
      expect(checksum(world)).toBe(hash);
      expect(result.contactEvents).toHaveLength(base ? 0 : 6);
      for (const row of rows.slice(base * 6)) {
        const { lane, t, speed } = row;
        const frame = t - base;
        if (!lane) seekFrame(world, history, frame);
        const log = calls[frame - 1]!;
        expect(log[12]!).toBe(row.preSolve);
        expect(log[lane]!).toBe(row.friction);
        expect(log[lane + 6]!).toBe(row.restitution);
        const body = bodies.get(key(lane))!;
        const owner = result.contactHistory
          .get(frame)!
          .pairs.find(
            (p) =>
              world.colliders.byHandle.get(p.colliderA)!.body === body ||
              world.colliders.byHandle.get(p.colliderB)!.body === body
          )!;
        const light = [...row.points].filter((id) => id === '1').length / row.points.length;
        // The incoming changes at steps 2 and 6 become effective at 5 and 8.
        expect(owner.material!.friction).toBeCloseTo(
          (t < 5 ? 0.125 : t < 8 ? 0.375 : 0.25) + light * 0.25,
          8
        );
        expect(owner.material!.restitution).toBeCloseTo(
          (t < 5 ? 0.125 : t < 8 ? 0.5 : 0.25) + (1 - light) * 0.25,
          8
        );
        const v = getLinearVelocity(world, body);
        for (const [i, x] of speed.entries()) expect(Math.abs(v[i]! - x)).toBeLessThan(1e-5);
      }
      const cut = 3 - base;
      seekFrame(world, history, cut);
      restore(world, snapshot(world));
      const next = sample(advance === step ? wasm : step);
      const contactState = structuredClone(result.contactHistory.get(cut)!);
      const resume = () =>
        replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
          ...initial,
          ...settings,
          ...result.massHistory.get(cut)!,
          bodies,
          shapeParts: result.shapeParts,
          shapeFilters: result.filterHistory.get(cut)!,
          surfaces: result.surfaceHistory.get(cut)!,
          subscriptions: result.subscriptionHistory.get(cut)!,
          jointState: result.jointHistory.get(cut)!,
          contactState,
          ...next.hooks,
        });
      const held = contactState.pairs[0]!.material!;
      Reflect.set(held, 'friction', NaN);
      expect(resume).toThrow('invalid Box contact material');
      Reflect.set(held, 'friction', 0.25);
      const tail = resume();
      expect(checksum(tail.world)).toBe(hash);
      expect(next.calls).toEqual(calls.slice(cut));
    }
  }, 30000);
  it(`leaves ordinary contact recycling unchanged for held mesh capture ${start}`, () => {
    const legacy = replayBoxRecording(bytes, { contactRecycling: 'conservative', advance: wasm });
    expect(checksum(replayBoxRecording(bytes).world)).toBe(checksum(legacy.world));
  }, 30000);
}
