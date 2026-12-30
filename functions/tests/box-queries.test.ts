import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getBodyType,
  getCollider,
  getJoint,
  getLinearVelocity,
  getMass,
  getPosition,
  inspectBoxRecording,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
} from '../src/index';
import native from './fixtures/queries.json';

const stored = (index: number) => (BigInt(index) << 32n) | 1n;
const ids = (hits: readonly { shapeId?: bigint }[]) => hits.map((h) => h.shapeId).sort();

for (const dims of [2, 3] as const) {
  const name = `Box${dims}D` as const;
  const bytes = readFileSync(new URL(`./fixtures/queries.b${dims}rec`, import.meta.url));
  const { queryTags, operations, snapshotBytes } = inspectBoxRecording(bytes);
  const planar = dims === 2;
  const query = planar ? 0xe0 : 0xe8;

  it(`reads every ${name} query family and compares against scene geometry at command time`, () => {
    for (let i = 0; i < 7; i++) expect(operations.has(query + i)).toBe(true);
    const { queries, history } = replayBoxRecording(bytes, { capacity: 1 });
    expect(history.frames[0]!.index).toBe(9);
    expect(queries).toHaveLength(planar ? 14 : 11);
    expect(queries.slice(0, 8).map((q) => q.kind)).toEqual([
      'overlapAabb',
      'overlapShape',
      'castRay',
      'castShape',
      'castRayClosest',
      'castRayClosest',
      'castMover',
      'collideMover',
    ]);
    expect(queries[0]!.bounds!.min).toEqual([3, -1, -1].slice(0, dims));
    for (const q of queries.slice(0, 4)) {
      expect(q.groups.filter).toBe(1);
      expect(q.afterFrame).toBe(0);
      const expected = q.kind === 'overlapShape' ? [stored(1)] : [stored(1), stored(2)];
      expect(ids(q.native.hits)).toEqual(expected);
      expect(ids(q.evaluated.hits)).toEqual(expected);
      expect(q.native.leafVisits).toBeGreaterThan(0);
    }
    const ray = queries[2]!,
      cast = queries[3]!,
      closest = queries[4]!,
      miss = queries[5]!;
    for (const [i, hit] of ray.evaluated.hits.entries()) {
      const recorded = ray.native.hits.find((h) => h.shapeId === hit.shapeId)!;
      expect(hit.fraction).toBeCloseTo(recorded.fraction!, 7);
      expect(hit.point![0]).toBeCloseTo([3.5, 6.5][i]!, 10);
      expect(hit.normal![0]).toBeCloseTo(-1, 10);
      if (!planar) expect(recorded.userMaterialId).toBe(0n);
    }
    for (const [i, hit] of cast.evaluated.hits.entries()) {
      const recorded = cast.native.hits.find((h) => h.shapeId === hit.shapeId)!;
      expect(hit.fraction).toBeCloseTo([0.213, 0.513][i]!, 9);
      // Native slop allows 5 mm of extra travel on this 10 m sweep.
      expect(hit.fraction).toBeCloseTo(recorded.fraction!, 7);
    }
    for (const result of [closest.native, closest.evaluated])
      expect(result.hits.map((h) => h.fraction)).toEqual([0.25]);
    expect(miss.native.hits).toEqual([]);
    expect(miss.evaluated.hits).toEqual([]);
    const mover = queries[6]!,
      plane = queries[7]!;
    expect(mover.native.fraction).toBeCloseTo(0.2255, 7);
    expect(mover.evaluated.fraction).toBeCloseTo(mover.native.fraction!, 7);
    for (const result of [plane.native, plane.evaluated]) {
      const p = result.hits[0]!.planes![0]!;
      expect(p.normal[0]).toBeCloseTo(-1, 8);
      expect(p.offset).toBeCloseTo(0.1, 6);
    }
    const earlyOut = queries[planar ? 8 : 9]!;
    expect(earlyOut.native.hits.map((h) => h.callback)).toEqual([0]);
    expect(earlyOut.evaluated.hits.map((h) => h.fraction)).toEqual([0.25, 0.55]);
    expect(earlyOut.tag).toBeUndefined();
    if (!planar) {
      expect([...queryTags.values()].map((t) => t.name)).toEqual(['scan', 'filtered']);
      for (const q of queries.slice(0, 8))
        expect(q.tag).toMatchObject({ id: 0xabcd12345678n, name: 'scan' });
      const filtered = queries[8]!;
      expect(filtered.tag?.name).toBe('filtered');
      expect(filtered.native.hits.map((h) => h.callback)).toEqual([false, true]);
      expect(filtered.native.fraction).toBeCloseTo(0.5255, 7);
      expect(filtered.evaluated.fraction).toBeCloseTo(filtered.native.fraction!, 7);
      expect(ids(filtered.evaluated.hits)).toEqual([stored(2)]);
    }
  });

  it(`replays ${name} targets, geometry replacement, hit switches and explicit and deferred mass updates`, () => {
    const edits = planar ? [0x5a, 0x5b, 0x5c, 0x5d, 0x5e] : [0x59, 0x5a];
    for (const op of edits) expect(operations.has(op)).toBe(true);
    for (const advance of [step, createWasmStepper()]) {
      const { queries, world, history, shapes, bodies, joints } = replayBoxRecording(bytes, {
        advance,
      });
      expect(shapes.size).toBe(planar ? 5 : 4);
      expect(getJoint(world, [...joints.values()][0]!)).toMatchObject({
        type: 'distance',
        axisSpring: { hertz: 2, dampingRatio: 0.375 },
      });
      expect(getBodyType(world, bodies.get(stored(1))!)).toBe('kinematic-velocity');
      expect(getCollider(world, shapes.get(stored(4))!)).toMatchObject({
        friction: 0.375,
        restitution: 0.125,
        collisionGroups: { membership: 4 },
      });
      const ball = bodies.get(stored(4))!;
      const changed = queries.filter((q) => q.afterFrame > 0);
      expect(changed[0]!.evaluated.hits.map((h) => h.fraction)).toEqual([0.2, 0.575]);
      if (planar)
        expect(changed.slice(1).map((q) => q.evaluated.hits.map((h) => h.fraction))).toEqual([
          [0.5],
          [0.4375],
          [0.5],
          [],
        ]);
      for (const q of changed) {
        expect(ids(q.evaluated.hits)).toEqual(ids(q.native.hits));
        for (const h of q.evaluated.hits)
          expect(h.fraction).toBeCloseTo(
            q.native.hits.find((v) => v.shapeId === h.shapeId)!.fraction!,
            7
          );
      }
      for (const [i, row] of native[name].entries()) {
        seekFrame(world, history, i + 1);
        // The last frame attaches a damped distance spring. It exposes a
        // solver difference measured separately from the free-flight samples.
        const attached = i === 8;
        expect(Math.abs(getPosition(world, ball)[0]! - row[0]!)).toBeLessThan(
          attached ? 0.0052 : 5.4e-6
        );
        expect(Math.abs(getLinearVelocity(world, ball)[0]! - row[1]!)).toBeLessThan(
          attached ? 0.36 : 8e-8
        );
        expect(Math.abs(getAngularVelocity(world, ball).at(-1)! - row[2]!)).toBeLessThan(
          planar ? 1.8e-4 : attached ? 2.2e-5 : 1.1e-7
        );
        expect(Math.abs(getMass(world, ball) - row[3]!)).toBeLessThan(4.4e-7);
        expect(Math.abs(world.bodies.fields.inertia[11]! - row[4]!)).toBeLessThan(1.2e-7);
        const collider = getCollider(world, shapes.get(stored(4))!)!;
        expect(collider.hitSpeedThreshold !== undefined).toBe(i === 0 || attached);
        expect(collider.shape).toMatchObject({ radius: i < 2 ? 0.5 : 0.75 });
        expect(world.colliders.byHandle.size).toBe(
          i === 4 || i === 5 || (attached && planar) ? 5 : 4
        );
      }
    }
  });

  it(`rejects malformed ${name} proxies, callbacks and unsupported inertia without modifying the initial world`, () => {
    const initial = decodeBoxSnapshot(bytes);
    const before = checksum(initial.world);
    function corrupt(op: number, delta: number, bits: number, message: RegExp) {
      const data = new Uint8Array(bytes);
      const view = new DataView(data.buffer);
      let pos = (planar ? 32 : 48) + snapshotBytes;
      while (view.getUint8(pos) !== op) pos += 4 + (view.getUint32(pos, true) >>> 8);
      view.setUint32(pos + 4 + delta, bits, true);
      expect(() => replayBoxCommands(data, initial.world, initial)).toThrow(message);
      expect(checksum(initial.world)).toBe(before);
    }
    corrupt(query + 1, 4 + 4 * dims, 100, /query proxy count/);
    corrupt(query + 2, 4 + 8 * dims + 16, 0xffffffff, /query result count/);
    corrupt(query + 2, 4 + 8 * dims + 16 + 4 + 8 + 8 * dims, 0x40000000, /query fraction/);
    corrupt(planar ? 0x2d : 0x2c, 12, 0x7fc00000, /non-finite value/);
    if (!planar) {
      corrupt(0x2c, 28, 0x3f800000, /non-principal inertia/);
      corrupt(0xef, 0, 0, /unknown query tag/);
    }
  });
}
