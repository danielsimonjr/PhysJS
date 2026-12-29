/** Cover commands using fully replayed native streams, including their initial snapshots.
 * The fixture records only public format identifiers from the linked MIT-licensed
 * manifests by Erin Catto. No engine code or build tools are required. */
import { expect, it } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { checksum, createWasmStepper, inspectBoxRecording, replayBoxRecording } from '../src/index';
import manifests from './fixtures/box-opcodes.json';

const directory = new URL('./fixtures/', import.meta.url);
const wasm = createWasmStepper();
const untested = [
  'ShapeEnableSensorEvents',
  'ShapeEnableContactEvents',
  'ShapeEnablePreSolveEvents',
  'ShapeApplyWind',
  'JointSetConstraintTuning',
  'JointSetForceThreshold',
  'JointSetTorqueThreshold',
];
for (const dims of [2, 3] as const) {
  const manifest = manifests[dims - 2]!;
  const missing = [
    ...untested,
    ...(dims === 2 ? ['BodyWakeTouching', 'BodyEnableContactEvents', 'BodySetSafetyFactor'] : []),
  ];
  const commands = new Map(
    Object.entries(manifest.commands).map(([id, name]) => [Number(id), name])
  );
  it(
    'checks the Box' + dims + 'D command inventory against native streams on both backends',
    () => {
      expect(commands.size).toBe(dims === 2 ? 154 : 159);
      const exercised = new Set<number>();
      for (const filename of readdirSync(directory).sort()) {
        if (!filename.endsWith('.b' + dims + 'rec')) continue;
        const bytes = readFileSync(new URL(filename, directory));
        const { frames, operations } = inspectBoxRecording(bytes);
        const ts = replayBoxRecording(bytes, { capacity: frames + 1 });
        const simd = replayBoxRecording(bytes, { capacity: frames + 1, advance: wasm });
        expect(ts.history.frames.length, filename).toBe(frames + 1);
        expect(checksum(simd.world), filename).toBe(checksum(ts.world));
        for (const id of operations.keys()) {
          expect(commands.has(id), filename + ' opcode ' + id.toString(16)).toBe(true);
          exercised.add(id);
        }
      }
      const uncovered = [...commands].flatMap(([id, name]) => (exercised.has(id) ? [] : [name]));
      expect(uncovered.sort(), manifest.source).toEqual(missing.sort());
    },
    30000
  );
}
