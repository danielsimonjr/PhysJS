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

const read = (extension: string) =>
  readFileSync(new URL('./fixtures/seam-callbacks.' + extension, import.meta.url));
const bytes = read('b3rec');
const rows = read('csv')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => {
    const [frame, lane, calls, friction, restitution, points, ...speed] = s.split(',');
    return {
      frame: Number(frame),
      lane: Number(lane),
      calls: Number(calls),
      friction: friction!,
      restitution: restitution!,
      points: points!,
      speed: speed.map(Number),
    };
  });
const key = (i: number) => (BigInt([2, 3, 6, 7][i]!) << 32n) | 1n;
const options = {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactCallbacks: 'box',
  reportContactEvents: true,
} as const;
const wasm = createWasmStepper();
function control(advance: typeof step) {
  const log: { calls: number; friction: string[]; restitution: string[] }[] = [];
  let current: (typeof log)[number];
  const callback =
    (type: 'friction' | 'restitution'): BoxMixCallback =>
    (_, index, _b, b) => {
      const lane = Number(b) - 10;
      expect(lane).toBeGreaterThanOrEqual(0);
      expect(lane).toBeLessThan(4);
      current[type][lane] += String(index);
      return type === 'friction' ? (index === 1n ? 0.5 : 0.25) : index === 1n ? 0.25 : 0.75;
    };
  const run: typeof step = (world, dt, hooks) => {
    current = { calls: 0, friction: ['', '', '', ''], restitution: ['', '', '', ''] };
    log.push(current);
    advance(world, dt, hooks);
  };
  return {
    log,
    hooks: {
      advance: run,
      frictionCallback: callback('friction'),
      restitutionCallback: callback('restitution'),
      preSolve: () => {
        current.calls++;
        return false;
      },
    },
  };
}
it('samples each retained Box3D mesh and height-field point through repeated seam crossings', () => {
  const initial = decodeBoxSnapshot(bytes, options);
  let hash: string | undefined;
  for (const advance of [step, wasm]) {
    const { log, hooks } = control(advance);
    const result = replayBoxRecording(bytes, { ...options, ...hooks });
    const { world, history, bodies } = result;
    hash ??= checksum(world);
    expect(checksum(world)).toBe(hash);
    expect(result.contactEvents).toHaveLength(4);
    expect(result.contactEvents.every((e) => e.type === 'contactBegin' && e.frame === 1)).toBe(
      true
    );
    for (const row of rows) {
      const { frame, lane } = row;
      if (!lane) seekFrame(world, history, frame);
      const record = log[frame - 1]!;
      expect(record.calls).toBe(row.calls);
      expect(record.friction[lane]!).toBe(row.friction);
      expect(record.restitution[lane]!).toBe(row.restitution);
      expect(record.friction[lane]!).toBe(row.points);
      const v = getLinearVelocity(world, bodies.get(key(lane))!);
      for (const [i, x] of row.speed.entries()) expect(Math.abs(v[i]! - x)).toBeLessThan(1e-5);
    }
    const cut = 4;
    seekFrame(world, history, cut);
    restore(world, snapshot(world));
    const next = control(advance === step ? wasm : step);
    const tail = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
      ...initial,
      ...options,
      ...result.massHistory.get(cut)!,
      bodies,
      shapeParts: result.shapeParts,
      shapeFilters: result.filterHistory.get(cut)!,
      surfaces: result.surfaceHistory.get(cut)!,
      subscriptions: result.subscriptionHistory.get(cut)!,
      jointState: result.jointHistory.get(cut)!,
      contactState: structuredClone(result.contactHistory.get(cut)!),
      ...next.hooks,
    });
    expect(checksum(tail.world)).toBe(hash);
    expect(next.log).toEqual(log.slice(cut));
  }
}, 30000);

it('honors ordinary per-triangle preSolve vetoes without selecting historical Box3D callback timing', () => {
  for (const settings of [{}, { ...options, contactCallbacks: 'detection' as const }]) {
    let calls = 0;
    const out = replayBoxRecording(bytes, {
      ...settings,
      preSolve: () => {
        calls++;
        return false;
      },
    });
    expect(calls).toBeGreaterThanOrEqual(rows.length);
    expect(out.contactEvents).toEqual([]);
    for (let i = 0; i < 4; i++)
      expect(getLinearVelocity(out.world, out.bodies.get(key(i))!)).toEqual([4, -2, 0]);
  }
}, 30000);

it('validates delayed mesh coefficients before they can enter an average', () => {
  const initial = decodeBoxSnapshot(bytes, options);
  const before = checksum(initial.world);
  expect(() =>
    replayBoxCommands(bytes, initial.world, { ...initial, ...options, frictionCallback: () => NaN })
  ).toThrow('invalid contact coefficient friction');
  expect(() =>
    replayBoxCommands(bytes, initial.world, {
      ...initial,
      ...options,
      restitutionCallback: () => 1.1,
    })
  ).toThrow('invalid contact coefficient restitution');
  expect(checksum(initial.world)).toBe(before);
});
