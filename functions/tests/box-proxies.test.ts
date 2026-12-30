import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { commandsAfterFrame } from './box-frame';
import {
  checksum,
  replayBoxRecording,
  createWasmStepper,
  decodeBoxSnapshot,
  replayBoxCommands,
  getLinearVelocity,
  seekFrame,
  step,
} from '../src/index';
import reference from './fixtures/filters-wide.json';

const wide = readFileSync(new URL('./fixtures/filters-wide.b3rec', import.meta.url));
const key = (i: number) => (BigInt(i) << 32n) | 1n;
for (const broadphase of ['tree', 'sweep'] as const) {
  it(
    'matches native Box3D zero-category group pairs on ' + broadphase,
    () => {
      const image = decodeBoxSnapshot(wide);
      Object.assign(image.world.solver, { options: { ...image.world.solver.options, broadphase } });
      for (const advance of [step, createWasmStepper()]) {
        const { world, bodies, history, proxyHistory } = replayBoxCommands(wide, image.world, {
          ...image,
          advance,
          pairDiscovery: 'proxy',
          capacity: 2,
        });
        seekFrame(world, history, 65);
        let pair = 0;
        for (const order of ['targetFirst', 'visitorFirst'] as const)
          for (const type of ['static', 'kinematic', 'dynamic'] as const)
            for (const value of reference.Box3D[order][type]) {
              const visitor = 7 + 2 * pair++ + (order === 'targetFirst' ? 1 : 0);
              expect(getLinearVelocity(world, bodies.get(key(visitor))!)[0]).toBeCloseTo(value, 7);
            }
        expect([...proxyHistory.keys()]).toEqual([64, 65]);
      }
    },
    60000
  );
}

const snapshotBytes = readFileSync(new URL('./fixtures/box-proxy.b3rec', import.meta.url));
const rows = readFileSync(new URL('./fixtures/box-proxy.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
it('uses single buffered targets, simultaneous relocations and resident pairs from the image', () => {
  const image = decodeBoxSnapshot(snapshotBytes);
  const initial = structuredClone(image.proxyState);
  expect(initial?.shapes.size).toBe(48);
  for (const advance of [step, createWasmStepper()]) {
    const { world, bodies, history, proxyHistory } = replayBoxCommands(snapshotBytes, image.world, {
      ...image,
      advance,
      pairDiscovery: 'proxy',
    });
    for (const [frame, row, mask, vx, wx] of rows) {
      seekFrame(world, history, frame!);
      const i = row! * 4 + mask!;
      const first = bodies.get(key(2 * i + 1))!,
        second = bodies.get(key(2 * i + 2))!;
      expect(getLinearVelocity(world, first)[0], 'row ' + row + ' mask ' + mask).toBeCloseTo(
        vx!,
        6
      );
      expect(getLinearVelocity(world, second)[0]).toBeCloseTo(wx!, 6);
    }
    expect(proxyHistory.get(0)).toEqual(initial);
    expect(image.proxyState).toEqual(initial);
  }
});

it('replays from the retained proxy history and preserves ordinary group behavior by default', () => {
  const original = replayBoxRecording(snapshotBytes, { pairDiscovery: 'proxy' });
  const expected = checksum(original.world);
  const standard = replayBoxRecording(snapshotBytes);
  expect(standard.proxyHistory.size).toBe(0);
  expect(checksum(standard.world)).not.toBe(expected);
  const image = decodeBoxSnapshot(snapshotBytes);
  seekFrame(original.world, original.history, 1);
  const resumed = replayBoxCommands(commandsAfterFrame(snapshotBytes, 1), original.world, {
    ...image,
    ...original.massHistory.get(1)!,
    shapeFilters: original.filterHistory.get(1)!,
    pairDiscovery: 'proxy',
    proxyState: original.proxyHistory.get(1)!,
    advance: createWasmStepper(),
  });
  expect(checksum(resumed.world)).toEqual(expected);
  expect(resumed.proxyHistory.get(1)).toEqual(original.proxyHistory.get(2));
});

it('rejects a malformed proxy and an orphaned shape pair without touching the initial world', () => {
  const image = decodeBoxSnapshot(snapshotBytes);
  const old = checksum(image.world);
  const { shapes, pairs } = image.proxyState!;
  const bad = new Map(shapes);
  bad.set(key(1), { ...shapes.get(key(1))!, margin: -1 });
  expect(() =>
    replayBoxCommands(snapshotBytes, image.world, {
      ...image,
      pairDiscovery: 'proxy',
      proxyState: { shapes: bad, pairs },
    })
  ).toThrow('invalid Box3D proxy');
  expect(() =>
    replayBoxCommands(snapshotBytes, image.world, {
      ...image,
      pairDiscovery: 'proxy',
      proxyState: { shapes, pairs: new Map([[key(1), new Set([key(100)])]]) },
    })
  ).toThrow('invalid Box3D pair');
  const planar = readFileSync(new URL('./fixtures/filters-wide.b2rec', import.meta.url));
  expect(() => replayBoxRecording(planar, { pairDiscovery: 'proxy' })).toThrow('Box3D recording');
  expect(checksum(image.world)).toBe(old);
});
