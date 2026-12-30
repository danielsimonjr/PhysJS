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

const settings = {
  cornerPolicy: 'box2d',
  constraintOrder: 'box',
  contactCallbacks: 'box',
  contactSubscriptions: 'creation',
  contactRecycling: 'box',
  reportContactEvents: true,
} as const;
const file = (suffix: string) => readFileSync(new URL('./fixtures/bend' + suffix, import.meta.url));
const id = (i: number) => (BigInt(i) << 32n) | 1n;
const wasm = createWasmStepper();
const key = (a: number, b: number) => Math.min(a, b) + ':' + Math.max(a, b);
function observe(advance: typeof step, base: number, veto: boolean) {
  const calls: number[][] = [];
  let lane = -1,
    edge = -1;
  let now: number[] = [];
  const run: typeof step = (w, dt, h) => {
    now = [0, 0, 0, 0];
    calls.push(now);
    advance(w, dt, h);
  };
  const mix =
    (offset: number): BoxMixCallback =>
    (a, x, b, y) => {
      lane = Number(y) - 10;
      edge = Number(x);
      expect([1n, 2n]).toContain(x);
      expect(lane >= 0 && lane <= 3).toBe(true);
      now[lane] = now[lane]! * 10 + offset + Number(x);
      return offset ? Math.max(a, b) : Math.sqrt(a * b);
    };
  return {
    calls,
    hooks: {
      advance: run,
      frictionCallback: mix(0),
      restitutionCallback: mix(2),
      preSolve: () => {
        // Each subscribed clip must follow that segment's two material calls.
        expect(now[lane]! % 100).toBe(edge * 10 + edge + 2);
        now[lane] = now[lane]! * 10 + edge + 4;
        return !veto || edge !== 2 || ![4, 7, 14].includes(base + calls.length);
      },
    },
  };
}
for (const variant of ['initial', 'loaded', 'veto'] as const) {
  const base = variant === 'loaded' ? 5 : 0,
    veto = variant === 'veto';
  const bytes = file(base ? '-6.b2rec' : '-0.b2rec');
  const rows = file(veto ? '-veto.csv' : '.csv')
    .toString()
    .trim()
    .split('\n')
    .slice(1 + 4 * base)
    .map((line) => line.split(',').map(Number));
  it(`matches Box2D bend, moving support and callback sequence with ${variant} state`, () => {
    const initial = decodeBoxSnapshot(bytes, settings);
    let digest: string | undefined;
    for (const advance of [step, wasm]) {
      const { calls, hooks } = observe(advance, base, veto);
      const run = replayBoxRecording(bytes, { ...settings, ...hooks });
      const { world, history } = run;
      digest ??= checksum(world);
      expect(checksum(world)).toBe(digest);
      for (const row of rows) {
        const t = row[0]!,
          lane = row[1]!,
          frame = t - base;
        if (!lane) seekFrame(world, history, frame);
        expect(calls[frame - 1]![lane]).toBe(row[6]!);
        const v = getLinearVelocity(world, run.bodies.get(id(2 * lane + 2))!);
        expect(Math.hypot(v[0]! - row[7]!, v[1]! - row[8]!)).toBeLessThan(5e-6);
        const solid = run.shapes.get(id(3 * lane + 3))!;
        for (let j = 0; j < 2; j++) {
          const edge = run.shapes.get(id(3 * lane + j + 1))!;
          const points = world.solver.cache.get(key(edge, solid)) ?? [];
          expect(points).toHaveLength(row[2 + j]!);
          expect(Math.abs((points[0]?.normal ?? 0) - row[9 + j]!)).toBeLessThan(1e-6);
          for (let axis = 0; axis < 2; axis++) {
            const n = (edge < solid ? 1 : -1) * (points[0]?.direction?.[axis] ?? 0);
            expect(Math.abs(n - row[11 + 2 * j + axis]!)).toBeLessThan(2e-6);
          }
          const events = run.contactEvents.filter(
            (e) => e.colliderA === edge && e.colliderB === solid && e.frame === frame
          );
          expect(events.filter((e) => e.type === 'contactBegin')).toHaveLength((row[4]! >> j) & 1);
          expect(events.filter((e) => e.type === 'contactEnd')).toHaveLength((row[5]! >> j) & 1);
        }
      }
      const cut = 7 - base;
      seekFrame(world, history, cut);
      restore(world, snapshot(world));
      const contactState = structuredClone(run.contactHistory.get(cut)!);
      const next = observe(advance === step ? wasm : step, 7, veto);
      const resume = () =>
        replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
          ...initial,
          ...settings,
          ...run.massHistory.get(cut)!,
          bodies: run.bodies,
          chains: run.chains,
          shapeParts: run.shapeParts,
          shapeSlots: run.shapeSlotHistory.get(cut)!,
          shapeFilters: run.filterHistory.get(cut)!,
          surfaces: run.surfaceHistory.get(cut)!,
          subscriptions: run.subscriptionHistory.get(cut)!,
          jointState: run.jointHistory.get(cut)!,
          contactState,
          ...next.hooks,
        });
      const p = contactState.pairs.find((q) => q.emptyChainIndex !== undefined)!;
      const index = p.emptyChainIndex!;
      Reflect.set(p, 'emptyChainIndex', -1);
      expect(resume).toThrow('invalid Box empty chain index');
      Reflect.set(p, 'emptyChainIndex', index);
      const tail = resume();
      expect(next.calls).toEqual(calls.slice(cut));
      expect(checksum(tail.world)).toBe(digest);
      expect(tail.contactEvents.map((e) => ({ ...e, frame: e.frame + cut }))).toEqual(
        run.contactEvents.filter((e) => e.frame > cut)
      );
    }
  }, 30000);
}
it('keeps conventional chain callback timing and validates empty segment materials', () => {
  const bytes = file('-0.b2rec');
  const order: string[] = [];
  let now = '';
  const advance: typeof step = (w, dt, h) => {
    now = '';
    step(w, dt, h);
    order.push(now);
  };
  replayBoxRecording(bytes, {
    ...settings,
    contactCallbacks: 'detection',
    advance,
    preSolve: () => {
      now += 'P';
      return true;
    },
    frictionCallback: (a, _i, b) => {
      now += 'F';
      return Math.sqrt(a * b);
    },
  });
  expect(order[0]).toBe('PPPPFFFF');
  expect(order[1]).toBe('PPPPFFFF');
  expect(() =>
    replayBoxRecording(bytes, { ...settings, frictionCallback: (_, i) => (i === 2n ? NaN : 0) })
  ).toThrow('invalid Box chain contact coefficient');
}, 30000);
