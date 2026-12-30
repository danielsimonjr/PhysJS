import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import samples from './fixtures/box-shapes.json';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  inspectBoxRecording,
  isSleeping,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
} from '../src/index';

function load(dims: 2 | 3, stem: string) {
  return readFileSync(new URL(`./fixtures/${stem}.b${dims}rec`, import.meta.url));
}

for (const dims of [2, 3] as const) {
  const ref = samples[`Box${dims}D`];
  it(`applies native Box${dims}D wind to a ball, capsule, box and sleeper`, () => {
    const data = load(dims, 'wind');
    expect(inspectBoxRecording(data).operations.get(dims === 2 ? 0x5f : 0x5b)).toBe(8);
    for (const advance of [step, createWasmStepper()]) {
      const { world, bodies, history } = replayBoxRecording(data, { advance });
      const handles = [...bodies.values()];
      for (const [frame, expected] of ref.wind.entries()) {
        seekFrame(world, history, frame + 1);
        expect(isSleeping(world, handles[3]!)).toBe(frame === 0);
        for (const [i, row] of expected.entries()) {
          const body = handles[i]!;
          const actual = [
            ...getPosition(world, body).slice(0, 2),
            ...getLinearVelocity(world, body).slice(0, 2),
            getAngularVelocity(world, body).at(-1)!,
          ];
          expect(Math.max(...actual.map((value, k) => Math.abs(value - row[k]!)))).toBeLessThan(
            4e-7
          );
        }
      }
    }
  });
  it(`replays Box${dims}D sensor, contact and pre-solve subscriptions separately from the PhysJS queue`, () => {
    const data = load(dims, 'subscriptions');
    const initial = decodeBoxSnapshot(data);
    expect([...initial.subscriptions.values()].filter((s) => s.sensor)).toHaveLength(1);
    const before = checksum(initial.world);
    for (const advance of [step, createWasmStepper()]) {
      const { subscriptions, pairEvents, world } = replayBoxRecording(data, { advance });
      const counts = ref.events.map((_, i) =>
        ['contactBegin', 'contactEnd', 'sensorBegin', 'sensorEnd'].map(
          (type) => pairEvents.filter((e) => e.frame === i + 1 && e.event.type === type).length
        )
      );
      expect(counts).toEqual(ref.events);
      expect([...subscriptions.values()].at(-1)).toEqual({
        sensor: false,
        contact: dims === 2,
        preSolve: false,
      });
      expect(world.events.filter((e) => e.type === 'sensorBegin')).toHaveLength(2);
      if (dims === 2) expect(world.events.some((e) => e.type === 'wake')).toBe(true);
      const vetoed = replayBoxRecording(data, { advance, preSolve: () => false });
      expect(
        vetoed.pairEvents.filter((e) => e.event.type === 'contactBegin').map((e) => e.frame)
      ).toEqual(dims === 2 ? [3] : []);
      expect(
        vetoed.pairEvents.filter((e) => e.event.type === 'sensorBegin').map((e) => e.frame)
      ).toEqual([1]);
    }
    expect(() =>
      replayBoxCommands(data, initial.world, {
        ...initial,
        subscriptions: new Map([[0n, { sensor: true, contact: false, preSolve: false }]]),
      })
    ).toThrow('event binding');
    expect(checksum(initial.world)).toBe(before);
  });
}

it('restores the Box2D safety factor and sweeps a fast non-bullet only at the lower threshold', () => {
  const data = load(2, 'safety');
  const snapshot = decodeBoxSnapshot(data);
  expect([...snapshot.safetyFactors.values()]).toEqual([0.5, 50]);
  for (const advance of [step, createWasmStepper()]) {
    const { world, bodies, history, safetyFactors } = replayBoxRecording(data, { advance });
    const ball = [...bodies.values()][1]!;
    expect([...safetyFactors.values()]).toEqual([0.5, 0.5]);
    // Native TOI permits 5 mm overlap, retaining the 100 m/s incoming speed
    // until its next frame. PhysJS resolves the impact on the split step.
    expect(-0.194999993 - getPosition(world, ball)[0]!).toBeCloseTo(0.005, 6);
    expect(getLinearVelocity(world, ball)[0]).toBeCloseTo(0, 6);
    seekFrame(world, history, 1);
    expect(getPosition(world, ball)[0]).toBeCloseTo(1, 6);
    expect(getLinearVelocity(world, ball)[0]).toBeCloseTo(100, 6);
  }
  const id = [...snapshot.bodies.keys()][1]!;
  expect(() =>
    replayBoxCommands(data, snapshot.world, { ...snapshot, safetyFactors: new Map([[id, -1]]) })
  ).toThrow('safety factor');
});
