import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createWasmStepper,
  decodeBoxSnapshot,
  getLinearVelocity,
  replayBoxCommands,
  seekFrame,
  step,
} from '../src/index';
import native from './fixtures/filters-wide.json';

const stored = (i: number) => (BigInt(i) << 32n) | 1n;
const wasm = createWasmStepper();

for (const dims of [2, 3] as const) {
  const name = `Box${dims}D` as const;
  const bytes = readFileSync(new URL(`./fixtures/filters-wide.b${dims}rec`, import.meta.url));
  const trace = native[name];
  for (const broadphase of ['sweep', 'tree'] as const) {
    it(`checks every ${name} filter bit and the zero-category group edge on the ${broadphase} broadphase`, () => {
      const image = decodeBoxSnapshot(bytes);
      Object.assign(image.world.solver, { options: { ...image.world.solver.options, broadphase } });
      for (const advance of [step, wasm]) {
        const { world, history, queries, filterHistory, bodies, shapes } = replayBoxCommands(
          bytes,
          image.world,
          { ...image, advance }
        );
        const speed = (i: number) => getLinearVelocity(world, bodies.get(stored(i))!)[0]!;
        expect(queries).toHaveLength(64);
        for (const [i, q] of queries.entries()) {
          const bit = 1n << BigInt(i);
          expect(q.afterFrame).toBe(i);
          expect(q.filter).toEqual({ categoryBits: bit, maskBits: bit });
          const hit = q.native.hits[0]!;
          expect(hit.shapeId).toBe(stored(1));
          expect(q.evaluated.hits[0]!.shapeId).toBe(hit.shapeId);
          expect(q.evaluated.hits[0]!.fraction!).toBeCloseTo(hit.fraction!, 7);
          const filters = filterHistory.get(i + 1)!;
          const shape = (index: number) => filters.get(shapes.get(stored(index))!)!;
          expect(shape(1).categoryBits).toBe(bit);
          expect(shape(4).maskBits).toBe(1n << BigInt(i ^ 32));
          // Native triplets were identical in each of the 64 independent
          // releases. Body 2 matches, 4 aliases only, 6 has a group override.
          seekFrame(world, history, i + 1);
          for (const [j, v] of trace.eachBit.entries()) expect(speed(2 * j + 2)).toBeCloseTo(v, 7);
        }

        seekFrame(world, history, 65);
        let pair = 0;
        const differences: string[] = [];
        for (const order of ['targetFirst', 'visitorFirst'] as const) {
          for (const type of ['static', 'kinematic', 'dynamic'] as const) {
            // Category presence in (target, visitor) order: 00, 01, 10, 11.
            for (const [mask, measured] of trace[order][type].entries()) {
              const visitor = 7 + 2 * pair++ + (order === 'targetFirst' ? 1 : 0);
              const actual = speed(visitor);
              // PhysJS follows the documented positive override even when
              // native target discovery prunes a zero category.
              expect(actual).toBeCloseTo(type === 'dynamic' ? -0.5 : 0, 7);
              if (Math.abs(actual - measured) > 1e-7) {
                expect(measured).toBe(-1);
                differences.push(`${order}/${type}/${mask}`);
              }
            }
          }
        }
        expect(differences).toEqual(
          dims === 2
            ? []
            : [
                'targetFirst/static/0',
                'targetFirst/static/1',
                'targetFirst/kinematic/0',
                'targetFirst/kinematic/1',
                'targetFirst/dynamic/0',
                'targetFirst/dynamic/2',
                'visitorFirst/static/0',
                'visitorFirst/static/1',
                'visitorFirst/kinematic/0',
                'visitorFirst/kinematic/1',
                'visitorFirst/dynamic/0',
                'visitorFirst/dynamic/1',
              ]
        );
      }
    }, 15000);
  }
}
