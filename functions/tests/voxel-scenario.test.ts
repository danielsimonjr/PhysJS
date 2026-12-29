import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createScenario,
  getMass,
  getPosition,
  getScenarioVoxelGrid,
  getVoxel,
  getVoxelGrid,
  loadScenario,
  removeVoxelGrid,
  restoreScenario,
  serializeScenario,
  setVoxel,
  snapshotScenario,
  step,
  checksum,
  createWasmStepper,
} from '../src/index';

const source = readFileSync(new URL('../../examples/voxel-bridge.yaml', import.meta.url), 'utf8');

it('resolves forward references, keeps instances independent and restores live voxel edits', () => {
  const a = loadScenario(source, 'yaml');
  const b = loadScenario(serializeScenario(a.scenario));
  expect(checksum(a.world)).toBe(checksum(b.world));
  const handle = getScenarioVoxelGrid(a, 'lower', 'east');
  const neighbor = getScenarioVoxelGrid(a, 'lower', 'west');
  const other = getScenarioVoxelGrid(a, 'upper', 'east');
  expect(getVoxelGrid(a.world, handle)!.neighbors).toEqual([neighbor]);
  expect(getVoxelGrid(a.world, neighbor)!.neighbors).toEqual([handle]);
  expect(getVoxelGrid(a.world, other)!.neighbors).not.toContain(neighbor);
  setVoxel(a.world, handle, [0, -1], false);
  expect(getVoxel(a.world, other, [0, -1])).toBe(true);
  const copy = restoreScenario(snapshotScenario(a));
  expect(getScenarioVoxelGrid(copy, 'lower', 'east')).toBe(handle);
  expect(getVoxel(copy.world, handle, [0, -1])).toBe(false);
  setVoxel(copy.world, handle, [0, -1], true);
  expect(getVoxel(a.world, handle, [0, -1])).toBe(false);
  expect(getVoxelGrid(copy.world, handle)!.neighbors).toEqual([neighbor]);
  const same = restoreScenario(snapshotScenario(copy));
  const slider = copy.bodies.get('slider')!;
  expect(getMass(copy.world, slider)).toBeCloseTo(1);
  const wasm = createWasmStepper();
  for (let i = 0; i < 60; i++) {
    wasm(copy.world, 1 / 60);
    step(same.world, 1 / 60);
    step(b.world, 1 / 60);
  }
  const pos = getPosition(copy.world, slider);
  expect(pos[0]).toBeCloseTo(0.75, 5);
  expect(pos[1]).toBeCloseTo(0.25, 5);
  expect(checksum(copy.world)).toBe(checksum(same.world));
  const pristine = getPosition(b.world, slider);
  pos.forEach((value, i) => expect(value).toBeCloseTo(pristine[i]!, 8));
});

it('preserves signed 3D coordinate rows from typed input and rejects stale bindings', () => {
  const scene = createScenario({
    version: 1,
    world: { dims: 3 },
    assets: [
      {
        id: 'volume',
        body: { type: 'static' },
        voxelGrids: [
          { id: 'blocks', voxelSize: [0.2, 0.3, 0.5], cells: [new Int32Array([-2, -1, 3])] },
        ],
      },
    ],
    instances: [{ id: 'base', asset: 'volume' }],
  });
  const handle = getScenarioVoxelGrid(scene, 'base', 'blocks');
  expect(getVoxel(scene.world, handle, [-2, -1, 3])).toBe(true);
  expect(() => getScenarioVoxelGrid(scene, 'base', 'unknown')).toThrow();
  removeVoxelGrid(scene.world, handle);
  expect(() => getScenarioVoxelGrid(scene, 'base', 'blocks')).toThrow();
  expect(() => snapshotScenario(scene)).toThrow();
});

it('rejects invalid voxel chunks and links before publishing a scenario', () => {
  for (const [from, to] of [
    ['neighbors: [east]', 'neighbors: [missing]'],
    ['neighbors: [east]', 'neighbors: [east, east]'],
    ['neighbors: [east]', 'neighbors: [west]'],
    ['id: east', 'id: west'],
    ['[1, -1]', '[0.5, -1]'],
    ['origin: [-2, 0]', 'origin: [-1.5, 0]'],
    ['cells: [[0, 0], [1, 0]]', 'cells: []'],
  ]) {
    expect(() => loadScenario(source.replace(from!, to!), 'yaml')).toThrow();
  }
});
