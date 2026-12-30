import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getPosition,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
  type BoxContinuousImpact,
  type BoxFilterShape,
  type ColliderHandle,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const read = (name: string) =>
  readFileSync(new URL('./fixtures/interleaved-' + name, import.meta.url));
const slot = (id: bigint) => Number(id >> 32n);
const options = { sweepCallbacks: 'box' } as const;

function watch() {
  const events: string[][] = [];
  const customFilter = (target: BoxFilterShape, projectile: BoxFilterShape) => {
    if (!target.sweep) return true;
    expect(projectile.sweep).toBe(true);
    // At this stage no child has been selected.
    expect(target.childIndex).toBeUndefined();
    const a = target.shapeId!,
      b = projectile.shapeId!;
    const keep = (slot(a) + 2 * slot(b)) % 7 !== 2;
    events.push(['F', String(a), String(b), String(+keep)]);
    return keep;
  };
  const preContinuous = (hit: BoxContinuousImpact) => {
    const a = hit.shapeIdA!,
      b = hit.shapeIdB!;
    const keep = (3 * slot(a) + slot(b)) % 5 !== 0;
    const [x, y] = hit.points[0]!.position;
    events.push([
      'I',
      String(a),
      String(b),
      String(+keep),
      String(x),
      String(y),
      String(hit.normal[0]),
      String(hit.normal[1]),
    ]);
    return keep;
  };
  return { events, customFilter, preContinuous };
}

for (const dims of [2, 3])
  for (const loaded of [0, 1]) {
    const bytes = read(loaded + '.b' + dims + 'rec');
    const rows = read(loaded + '-b' + dims + '.csv')
      .toString()
      .trim()
      .split('\n')
      .map((row) => row.split(','));
    const shots = rows.filter((r) => r[0] === 'M');
    const measured = rows.filter((r) => r[0] !== 'M');
    it(
      'replays target-first Box' +
        dims +
        'D filter and impact callbacks in sequence, image ' +
        loaded,
      () => {
        const observe = watch();
        const first = replayBoxRecording(bytes, { ...options, ...observe, advance: step });
        const { world } = first;
        expect(shots).toHaveLength(8);
        expect(observe.events).toHaveLength(measured.length);
        for (const [i, event] of observe.events.entries()) {
          const ref = measured[i]!;
          expect(event.slice(0, 4)).toEqual(ref.slice(0, 4));
          if (event[0] === 'I')
            for (let j = 4; j < 8; j++)
              expect(Math.abs(Number(event[j]) - Number(ref[j]))).toBeLessThan(
                j < 6 ? 3e-6 : 1.5e-5
              );
        }
        for (const [, body, lower, upper, x] of shots) {
          const h = first.bodies.get(BigInt(body!))!;
          expect(Math.abs(getPosition(world, h)[0]! - Number(x))).toBeLessThan(1.5e-6);
          for (const tip of [lower, upper])
            expect(world.colliders.byHandle.get(first.shapes.get(BigInt(tip!))!)!.body).toBe(h);
        }
        if (dims === 3 && !loaded) {
          const compound = [...first.shapeParts].find(([, parts]) => parts.length === 6)![0];
          // Each tip crosses three children. A single parent filter precedes each sweep.
          const visits = observe.events.filter((r) => r[0] === 'F' && BigInt(r[1]!) === compound);
          expect(visits).toHaveLength(2);
        }
        const digest = checksum(world);
        const frame = loaded ? 0 : 1;
        seekFrame(world, first.history, frame);
        restore(world, snapshot(world));
        const filters = first.filterHistory.get(frame)!;
        const shapeParts = new Map<bigint, ColliderHandle[]>();
        for (const [h, f] of filters) {
          const list = shapeParts.get(f.shapeId!) ?? [];
          list.push(h);
          shapeParts.set(f.shapeId!, list);
        }
        const resuming = watch();
        const restored = replayBoxCommands(loaded ? bytes : commandsAfterFrame(bytes, 1), world, {
          ...options,
          ...resuming,
          advance: wasm,
          continuous: true,
          config: decodeBoxSnapshot(bytes, options).config,
          ...first.massHistory.get(frame)!,
          sweepState: structuredClone(first.sweepStateHistory.get(frame)!),
          shapeParts,
          shapeFilters: filters,
          subscriptions: first.subscriptionHistory.get(frame)!,
          surfaces: first.surfaceHistory.get(frame)!,
        });
        expect(resuming.events).toEqual(observe.events);
        expect(checksum(restored.world)).toBe(digest);
      },
      120000
    );
  }

it('keeps handle orientation by default and changes neither motion nor subscriptions for passive observations', () => {
  const data = read('0.b3rec');
  const impacts = (settings: { sweepCallbacks?: 'handles' | 'box' }) => {
    const hits: BoxContinuousImpact[] = [];
    const sweep: boolean[] = [];
    const run = replayBoxRecording(data, {
      sweepOrder: 'box',
      ...settings,
      customFilter(a) {
        sweep.push(!!a.sweep);
        return true;
      },
      preContinuous(h) {
        hits.push(h);
        return true;
      },
    });
    return { hits, sweep, digest: checksum(run.world) };
  };
  const plain = impacts({});
  const explicit = impacts({ sweepCallbacks: 'handles' });
  const target = impacts(options);
  expect(explicit.hits).toEqual(plain.hits);
  expect(explicit.sweep).toEqual(plain.sweep);
  expect(plain.sweep.some(Boolean)).toBe(false);
  expect(target.sweep.some(Boolean)).toBe(true);
  expect(target.digest).toBe(plain.digest);
  expect(target.hits).toHaveLength(plain.hits.length);
  const tips = new Set(
    read('0-b3.csv')
      .toString()
      .split('\n')
      .filter((row) => row.startsWith('M,'))
      .flatMap((row) => row.split(',').slice(2, 4).map(BigInt))
  );
  // One tip was recreated after the targets, reversing its handle order.
  const orders = new Set<boolean>();
  for (const [i, h] of plain.hits.entries()) {
    const directed = target.hits[i]!;
    expect(h.colliderA).toBeLessThan(h.colliderB);
    expect(tips.has(directed.shapeIdB!)).toBe(true);
    const reverse = tips.has(h.shapeIdA!);
    orders.add(reverse);
    expect(directed.colliderA).toBe(reverse ? h.colliderB : h.colliderA);
    expect(directed.bodyA).toBe(reverse ? h.bodyB : h.bodyA);
    expect(directed.shapeIdA).toBe(reverse ? h.shapeIdB : h.shapeIdA);
    expect(directed.points).toEqual(h.points);
    const [x, y, z] = h.normal;
    expect(directed.normal).toEqual(reverse ? [-x, -y, -z] : h.normal);
  }
  expect(orders.size).toBe(2);
}, 120000);

it('validates target-first options and aborts a rejected filter without changing the initial world', () => {
  const bytes = read('1.b2rec');
  expect(() => decodeBoxSnapshot(bytes, { sweepCallbacks: 'ordered' as never })).toThrow(
    /sweep callbacks/
  );
  expect(() => replayBoxRecording(bytes, { ...options, sweepOrder: 'legacy' })).toThrow(
    /sweep order/
  );
  expect(() => replayBoxRecording(bytes, { ...options, continuousResponse: 'immediate' })).toThrow(
    /deferred/
  );
  const initial = decodeBoxSnapshot(bytes, options);
  const before = checksum(initial.world);
  expect(() =>
    replayBoxCommands(bytes, initial.world, {
      ...initial,
      customFilter(a) {
        return a.sweep ? (null as never) : true;
      },
    })
  ).toThrow(/boolean/);
  expect(checksum(initial.world)).toBe(before);
  expect(() =>
    replayBoxCommands(bytes, initial.world, {
      ...initial,
      preContinuous() {
        throw new Error('veto failed');
      },
    })
  ).toThrow('veto failed');
  expect(checksum(initial.world)).toBe(before);
}, 120000);
