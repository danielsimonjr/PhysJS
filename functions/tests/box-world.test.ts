import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import samples from './fixtures/box-world.json';
import {
  checksum,
  createWasmStepper,
  createWorld,
  decodeBoxSnapshot,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  inspectBoxRecording,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
  type BodyHandle,
  type World,
} from '../src/index';

function read(dims: 2 | 3, name: string) {
  return readFileSync(new URL(`./fixtures/${name}.b${dims}rec`, import.meta.url));
}

function measure(world: World, body: BodyHandle, sample: number[]) {
  const x = getPosition(world, body);
  const v = getLinearVelocity(world, body);
  const w = getAngularVelocity(world, body);
  if (world.dims === 3) {
    expect(Math.abs(x[2]!)).toBeLessThan(1e-6);
    expect(Math.abs(v[2]!)).toBeLessThan(1e-6);
  }
  return [...x.slice(0, 2), ...v.slice(0, 2), w.at(-1)!].map((value, i) =>
    Math.abs(value - sample[i]!)
  );
}

for (const dims of [2, 3] as const) {
  const reference = samples[`Box${dims}D`];
  it(`replays native Box${dims}D blasts, implosions and post-force speed caps`, () => {
    const data = read(dims, 'explosion');
    const commands = inspectBoxRecording(data).operations;
    expect(commands.get(0x07)).toBe(2);
    expect(commands.get(0x0a)).toBe(1);
    expect(commands.get(0x0c)).toBe(1);
    const snapshot = decodeBoxSnapshot(data);
    expect([...snapshot.explosionScales.values()]).toEqual(dims === 3 ? [0.75] : []);
    const initial = checksum(snapshot.world);
    for (const advance of [step, createWasmStepper()]) {
      const replay = replayBoxRecording(data, { advance });
      expect(replay.settings.maxLinearSpeed).toBe(0.5);
      expect([...replay.explosionScales.values()]).toEqual(dims === 3 ? [0.75, 0.5, 0] : []);
      const bodies = [...replay.bodies.values()];
      expect(bodies).toHaveLength(7);
      for (const [i, frame] of reference.explosion.entries()) {
        seekFrame(replay.world, replay.history, i + 1);
        for (const [k, sample] of frame.entries()) {
          const errors = measure(replay.world, bodies[k]!, sample);
          expect(Math.max(...errors.slice(0, 2))).toBeLessThan(1e-6);
          expect(Math.max(...errors.slice(2, 4))).toBeLessThan(1e-5);
          expect(errors[4]).toBeLessThan(4e-5);
        }
      }
    }
    expect(() =>
      replayBoxCommands(data, snapshot.world, {
        ...snapshot,
        explosionScales: new Map([[0n, NaN]]),
      })
    ).toThrow('scale');
    expect(checksum(snapshot.world)).toBe(initial);
  });
  it(`matches native Box${dims}D contact recovery, relaxation and restitution controls`, () => {
    const data = read(dims, 'world-control');
    const commands = inspectBoxRecording(data).operations;
    expect(commands.get(0x08)).toBe(2);
    expect(commands.get(0x0d)).toBe(2);
    if (dims === 2) expect(commands.get(0x0e)).toBe(2);
    for (const advance of [step, createWasmStepper()]) {
      const replay = replayBoxRecording(data, { advance });
      expect(replay.settings).toEqual({
        maxLinearSpeed: 400,
        contactSpeed: 2,
        contactHertz: 1,
        contactDampingRatio: 1,
        ...(dims === 2
          ? { restitutionIterations: 3, restitutionPropagation: true }
          : { speculative: true }),
      });
      const body = [...replay.bodies.values()][1]!;
      for (const [i, sample] of reference.controls.entries()) {
        seekFrame(replay.world, replay.history, i + 1);
        expect(Math.max(...measure(replay.world, body, sample))).toBeLessThan(4e-8);
      }
    }
  });
}

it('validates speed and response controls before mutating a step', () => {
  const world = createWorld({ dims: 2 });
  const initial = checksum(world);
  const response = {
    hertz: 2,
    dampingRatio: 1,
    maxSpeed: 1,
    restitutionIterations: 2,
    propagate: true,
  };
  for (const advance of [step, createWasmStepper()]) {
    expect(() => advance(world, 0.02, { maxLinearSpeed: 0 })).toThrow('speed');
    for (const patch of [
      { hertz: NaN },
      { dampingRatio: -1 },
      { maxSpeed: Infinity },
      { restitutionIterations: 64 },
      { restitutionIterations: 1.5 },
    ])
      expect(() => advance(world, 0.02, { contactResponse: { ...response, ...patch } })).toThrow(
        'response'
      );
    expect(checksum(world)).toBe(initial);
  }
});
