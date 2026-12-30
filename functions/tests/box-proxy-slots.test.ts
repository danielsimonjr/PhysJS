import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getLinearVelocity,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const key = (slot: number, generation = 1) => (BigInt(slot) << 32n) | BigInt(generation);
const data = (suffix: string) =>
  readFileSync(new URL('./fixtures/slots-' + suffix, import.meta.url));
const opts = {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  reportContactImpulses: true,
} as const;

for (const allHigh of [0, 1, 'planar'] as const) {
  const planar = allHigh === 'planar';
  const options = planar ? opts : { ...opts, pairDiscovery: 'proxy' as const };
  const samples = data(allHigh + '.csv')
    .toString()
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
  for (const start of planar ? [0] : [0, 5]) {
    it(
      planar
        ? 'preserves Box2D contact slots and warm impulses on sibling shape edits'
        : 'recycles Box3D leaves and contacts across attachment changes, high bit on ' +
            (allHigh ? 'both' : 'one') +
            ', start ' +
            start,
      () => {
        const bytes = data(planar ? 'planar.b2rec' : allHigh + '-' + start + '.b3rec');
        const initial = decodeBoxSnapshot(bytes, options);
        const before = structuredClone(initial.proxyState);
        const base = start === 0 ? 0 : start - 1;
        expect(samples).toHaveLength(120);
        let expected: string | undefined;
        for (const advance of [step, wasm]) {
          const full = replayBoxCommands(bytes, initial.world, { ...initial, ...options, advance });
          const { world, history, proxyHistory, contactImpulseHistory } = full;
          expected ??= checksum(world);
          expect(checksum(world)).toBe(expected);
          expect(initial.proxyState).toEqual(before);
          for (let frame = 1; frame <= 10 - base; frame++) {
            seekFrame(world, history, frame);
            const graph = world.solver.box2D ?? world.solver.box3D!;
            const proxies = proxyHistory.get(frame)!;
            if (!planar)
              expect(proxies.traversal!.discovery).toEqual(world.solver.box3D!.discovery!);
            const filters = full.filterHistory.get(frame)!;
            const handles = new Map([...filters].map(([h, f]) => [f.shapeId, h]));
            const reports = contactImpulseHistory.get(frame)!;
            for (const row of samples) {
              if (row[0] !== frame + base) continue;
              const body = full.bodies.get(key(row[1]! + 1))!;
              const id = key(row[3]!, row[4]!);
              const h = handles.get(id)!;
              const owns = (p: { colliderA: number; colliderB: number }) =>
                p.colliderA === h || p.colliderB === h;
              if (!planar) expect(proxies.shapes.get(id)?.order ?? -1).toBe(row[5]!);
              const p = graph.allocated!.pairs.find(owns);
              expect(p ? p.slot! + 1 : 0).toBe(row[6]!);
              const impulse = reports.find(owns)?.normalImpulse ?? 0;
              expect(Math.abs(impulse - row[7]!)).toBeLessThan(6e-6);
              expect(Math.abs(getLinearVelocity(world, body)[0]! - row[8]!)).toBeLessThan(5e-8);
              expect(Math.abs(getAngularVelocity(world, body).at(-1)! - row[9]!)).toBeLessThan(
                5e-8
              );
            }
          }
          // Restore after three shape slots have been reused. The earlier cut
          // also contains two disabled owners and several free branch nodes.
          const cut = start === 0 ? 4 : 2;
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          const restart = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...initial,
            ...options,
            ...full.massHistory.get(cut)!,
            bodies: full.bodies,
            shapeParts: full.shapeParts,
            subscriptions: full.subscriptionHistory.get(cut)!,
            shapeFilters: full.filterHistory.get(cut)!,
            surfaces: full.surfaceHistory.get(cut)!,
            jointState: full.jointHistory.get(cut)!,
            contactState: full.contactHistory.get(cut)!,
            ...(planar
              ? { shapeSlots: full.shapeSlotHistory.get(cut)! }
              : { proxyState: structuredClone(proxyHistory.get(cut)!) }),
            advance: advance === wasm ? step : wasm,
          });
          expect(checksum(restart.world)).toBe(expected);
          for (const [i, reports] of restart.contactImpulseHistory) {
            expect(reports).toEqual(contactImpulseHistory.get(cut + i)!);
            expect(restart.proxyHistory.get(i)).toEqual(proxyHistory.get(cut + i)!);
          }
        }
      },
      60000
    );
  }
}

it('uses recycled leaf IDs for proxy-only replay while ordinary positive groups remain symmetric', () => {
  const bytes = data('0-0.b3rec');
  const filtered = replayBoxRecording(bytes, { pairDiscovery: 'proxy' });
  const standard = replayBoxRecording(bytes);
  expect(standard.proxyHistory.size).toBe(0);
  for (const [run, speed] of [
    [filtered, 0.5],
    [standard, 0],
  ] as const) {
    seekFrame(run.world, run.history, 2);
    expect(getLinearVelocity(run.world, run.bodies.get(key(1))!)[0]).toBeCloseTo(speed, 6);
  }
  expect(filtered.proxyHistory.get(2)!.shapes.get(key(1))!.order).toBe(21);
  expect(filtered.proxyHistory.get(3)!.shapes.get(key(7, 2))!.order).toBe(7);
}, 60000);

it('rejects stale proxy slots and accepts a legacy, tree-free checkpoint', () => {
  const bytes = data('0-5.b3rec');
  const initial = decodeBoxSnapshot(bytes, { pairDiscovery: 'proxy' });
  const { shapes, pairs, traversal } = initial.proxyState!;
  const before = checksum(initial.world);
  const bad = structuredClone(traversal!);
  const tree = bad.discovery.trees[2]!;
  tree.free.push(tree.root);
  expect(() =>
    replayBoxCommands(bytes, initial.world, {
      ...initial,
      proxyState: { shapes, pairs, traversal: bad },
    })
  ).toThrow();
  const stale = new Map(shapes);
  const [id, proxy] = [...stale][0]!;
  stale.set(id, { ...proxy, order: proxy.order + 1 });
  expect(() =>
    replayBoxCommands(bytes, initial.world, {
      ...initial,
      proxyState: { shapes: stale, pairs, traversal: traversal! },
    })
  ).toThrow('inconsistent Box3D proxy binding');
  const old = replayBoxCommands(bytes, initial.world, {
    ...initial,
    proxyState: { shapes, pairs },
  });
  expect(old.proxyHistory.get(1)?.traversal).toBeUndefined();
  expect(checksum(initial.world)).toBe(before);
}, 60000);
