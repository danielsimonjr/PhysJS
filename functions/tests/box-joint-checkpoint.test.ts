import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { commandsAfterFrame } from './box-frame';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getJoint,
  getLinearVelocity,
  getPosition,
  inspectBoxRecording,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
  type BoxJointState,
} from '../src/index';

const wasm = createWasmStepper();
const settings = { weldSolver: 'box' } as const;
const rows = readFileSync(new URL('./fixtures/weld-checkpoint.txt', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(' ').map(Number));
function load(dim: 2 | 3, name: string) {
  return readFileSync(new URL(`./fixtures/${name}.b${dim}rec`, import.meta.url));
}
function error(actual: readonly number[], expected: readonly number[]) {
  return Math.max(...actual.map((x, k) => Math.abs(x - expected[k]!)));
}

// Trim a stream after an interior step, retaining the native close marker
// and any shape registry. The second pass resumes from the returned bindings.
function throughFrame(bytes: Buffer, cut: number) {
  const { dims, snapshotBytes } = inspectBoxRecording(bytes);
  const start = (dims === 2 ? 32 : 48) + snapshotBytes;
  const end = dims === 2 ? bytes.length : Number(bytes.readBigUInt64LE(32));
  const offset = start + bytes.length - commandsAfterFrame(bytes, cut).length;
  expect(bytes.readUint32LE(end - 8)).toBe(0x0401);
  const prefix = Buffer.concat([bytes.subarray(0, offset), bytes.subarray(end - 8)]);
  if (dims === 3) prefix.writeBigUInt64LE(BigInt(offset + 8), 32);
  return prefix;
}

for (const dims of [2, 3] as const) {
  for (const count of [1, 4]) {
    for (const warm of [0, 1]) {
      it(`restores Box${dims}D welds with a ${warm ? 'warm' : 'cold'} start at ${count} substeps per frame`, () => {
        const bytes = load(dims, `weld-checkpoint-${count}-${warm}`);
        const ref = rows.filter(([d, n, w]) => d === dims && n === count && w === warm);
        expect(ref).toHaveLength(80);
        const image = decodeBoxSnapshot(bytes, settings);
        expect(image.config.stepIndex).toBe(1n);
        const untouched = structuredClone(image.jointState);
        for (const advance of [step, wasm]) {
          const full = replayBoxRecording(bytes, { ...settings, advance });
          const ids = [...full.joints.keys()];
          const final = checksum(full.world);
          expect(ids).toHaveLength(16);
          for (let frame = 0; frame <= 4; frame++) {
            seekFrame(full.world, full.history, frame);
            for (const row of ref.filter((v) => v[3] === frame)) {
              const id = ids[row[4]!]!;
              const joint = getJoint(full.world, full.joints.get(id)!)!;
              const h = joint.bodyB;
              const cached = full.jointHistory.get(frame)!.get(id)!.weldImpulses!;
              const wrench = cached.map((x) => x * 100 * count);
              expect(error(wrench.slice(0, 3), row.slice(6, 9))).toBeLessThan(2e-4);
              expect(error(wrench.slice(3), row.slice(9, 12))).toBeLessThan(1.8e-3);
              if (!frame) {
                const initial = joint.reaction!;
                expect(error([...initial.force, ...initial.torque], row.slice(6, 12))).toBeLessThan(
                  1.4e-5
                );
                continue;
              }
              expect(
                full.jointEvents.filter((e) => e.frame === frame && e.jointId === id)
              ).toHaveLength(row[5]!);
              expect(error(getLinearVelocity(full.world, h), row.slice(12, 15))).toBeLessThan(
                2.6e-6
              );
              expect(
                error(getAngularVelocity(full.world, h), row.slice(dims === 2 ? 17 : 15, 18))
              ).toBeLessThan(3.1e-4);
              expect(error(getPosition(full.world, h), row.slice(18))).toBeLessThan(1.8e-7);
            }
          }
          for (const cut of advance === step ? [1, 3] : [2]) {
            seekFrame(full.world, full.history, cut);
            const suffix = replayBoxCommands(commandsAfterFrame(bytes, cut), full.world, {
              ...image,
              jointState: structuredClone(full.jointHistory.get(cut)!),
              advance: advance === step ? wasm : step,
              capacity: 2,
            });
            expect(checksum(suffix.world)).toBe(final);
            expect([...suffix.jointHistory.keys()]).toEqual([3 - cut, 4 - cut]);
            expect(suffix.jointState).toEqual(full.jointState);
            expect(suffix.jointEvents).toEqual(
              full.jointEvents
                .filter((e) => e.frame > cut)
                .map((e) => ({ ...e, frame: e.frame - cut }))
            );
          }
        }
        expect(untouched).toEqual(image.jointState);
      }, 60000);
    }
  }

  it(`keeps default Box${dims}D replay iterative and measures the cold-start discrepancy`, () => {
    const bytes = load(dims, 'weld-checkpoint-1-1');
    const image = decodeBoxSnapshot(bytes);
    expect([...image.jointState.values()].every((s) => !s.weldImpulses)).toBe(true);
    const cold = replayBoxCommands(bytes, image.world, { ...image, ...settings });
    const loaded = replayBoxRecording(bytes, settings);
    expect(checksum(replayBoxRecording(bytes).world)).toBe(
      checksum(replayBoxRecording(bytes, { weldSolver: 'iterative' }).world)
    );
    const different = rows.filter(
      ([d, n, w, f, index, event]) =>
        d === dims &&
        n === 1 &&
        w === 1 &&
        f! > 0 &&
        Number(
          cold.jointEvents.some(
            (e) => e.frame === f && e.jointId === [...cold.joints.keys()][index!]!
          )
        ) !== event
    );
    expect(different).toHaveLength(dims === 2 ? 8 : 10);
    seekFrame(cold.world, cold.history, 1);
    seekFrame(loaded.world, loaded.history, 1);
    const h = getJoint(cold.world, [...cold.joints.values()][3]!)!.bodyB;
    expect(
      error(getLinearVelocity(cold.world, h), getLinearVelocity(loaded.world, h))
    ).toBeGreaterThan(1);
  });

  for (const [name, cuts] of [
    ['embedded', [1, 4, 10, 12]],
    ['link-controls', [1, 3]],
    ['joint-response', [2, 4]],
    ['threshold-1', [1]],
    ['disabled', [2, 5]],
  ] as const) {
    it(`resumes Box${dims}D controls, local frames and tuning in ${name}`, () => {
      const bytes = load(dims, name);
      const full = replayBoxRecording(bytes, settings);
      if (name === 'embedded') expect(full.jointHistory.get(0)!.size).toBe(9);
      for (const cut of cuts) {
        const part = replayBoxRecording(throughFrame(bytes, cut), settings);
        expect(part.jointState).toEqual(full.jointHistory.get(cut)!);
        const suffix = replayBoxCommands(commandsAfterFrame(bytes, cut), part.world, {
          ...part,
          ...settings,
          config: part.settings,
          jointState: structuredClone(full.jointHistory.get(cut)!),
          advance: wasm,
        });
        expect(checksum(suffix.world), name + ' frame ' + cut).toBe(checksum(full.world));
        expect(suffix.jointState).toEqual(full.jointState);
      }
    }, 60000);
  }

  it(`rejects malformed Box${dims}D retained impulses and checkpoint frames atomically`, () => {
    const bytes = load(dims, 'weld-checkpoint-1-1');
    const image = decodeBoxSnapshot(bytes, settings);
    const before = checksum(image.world);
    const iterative = replayBoxCommands(bytes, image.world, { ...image, weldSolver: 'iterative' });
    expect([...iterative.jointState.values()].every((s) => !s.weldImpulses)).toBe(true);
    const state = replayBoxRecording(bytes, settings).jointHistory.get(0)!;
    const [id, first] = [...state][0]!;
    const invalid: Partial<BoxJointState>[] = [
      { weldImpulses: [1, 2, 3] },
      { weldImpulses: [NaN, 0, 0, 0, 0, 0] },
      { values: first.values.map((v, i) => (i === dims ? 0 : v)) },
      { unitRotations: false as never },
      { tuned: 1 as never },
    ];
    if (dims === 2) invalid.push({ weldImpulses: [0, 0, 1, 0, 0, 0] });
    for (const patch of invalid) {
      const jointState = new Map(state).set(id, { ...first, ...patch });
      expect(() => replayBoxCommands(bytes, image.world, { ...image, jointState })).toThrow();
    }
    expect(checksum(image.world)).toBe(before);
  });
}
