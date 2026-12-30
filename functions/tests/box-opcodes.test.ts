/** Cover commands using fully replayed native streams, including their initial snapshots.
 * The fixture records only public format identifiers from the linked MIT-licensed
 * manifests by Erin Catto. No engine code or build tools are required. */
import { expect, it } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { checksum, createWasmStepper, inspectBoxRecording, replayBoxRecording } from '../src/index';
import manifests from './fixtures/box-opcodes.json';

const directory = new URL('./fixtures/', import.meta.url);
const wasm = createWasmStepper();
for (const dims of [2, 3] as const) {
  const manifest = manifests[dims - 2]!;
  const commands = new Map(
    Object.entries(manifest.commands).map(([id, name]) => [Number(id), name])
  );
  // Give each recording its own time budget and failure name. Derive the inventory
  // independently so running just one test never relies on test execution order.
  const files = readdirSync(directory)
    .filter((file) => file.endsWith('.b' + dims + 'rec'))
    .sort();
  const engine = 'Box' + dims + 'D';
  for (const filename of files) {
    it(
      engine + ' replays ' + filename + ' on both backends',
      () => {
        const bytes = readFileSync(new URL(filename, directory));
        const { frames } = inspectBoxRecording(bytes);
        // This native snapshot starts with sleeping kinematics in a
        // non-awake solver set, which requires island restoration.
        // The simultaneous rotating triangles exercise native deferred
        // impacts. Check the whole frame with its original solve order.
        const mode = filename.startsWith('island-sleep-4.')
          ? { sleepOrder: 'box' as const }
          : dims === 3 && filename.startsWith('edge-impact-')
            ? {
                constraintOrder: 'box' as const,
                sweepOrder: 'box' as const,
                toiRefinement: 'box' as const,
              }
            : {};
        const options = { ...mode, capacity: frames + 1 };
        const ts = replayBoxRecording(bytes, options);
        const simd = replayBoxRecording(bytes, { ...options, advance: wasm });
        expect(ts.history.frames.length).toBe(frames + 1);
        expect(simd.history.frames.length).toBe(frames + 1);
        expect(checksum(simd.world)).toBe(checksum(ts.world));
      },
      30000
    );
  }
  it('checks the ' + engine + ' command inventory against native streams', () => {
    expect(commands.size).toBe(dims === 2 ? 154 : 159);
    const exercised = new Set<number>();
    for (const filename of files) {
      const { operations } = inspectBoxRecording(readFileSync(new URL(filename, directory)));
      for (const id of operations.keys()) {
        expect(commands.has(id), filename + ' opcode ' + id.toString(16)).toBe(true);
        exercised.add(id);
      }
    }
    const uncovered = [...commands].flatMap(([id, name]) => (exercised.has(id) ? [] : [name]));
    expect(uncovered, manifest.source).toEqual([]);
  });
}
