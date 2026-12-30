import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  boxContactFilter,
  boxQueryFilter,
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getLinearVelocity,
  getPosition,
  raycastAll,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
} from '../src/index';
import native from './fixtures/filters.json';

const stored = (index: number) => (BigInt(index) << 32n) | 1n;
const hi = 1n << 47n,
  lo = 1n << 15n,
  top = 1n << 63n;
const wasm = createWasmStepper();

for (const dims of [2, 3] as const) {
  const name = `Box${dims}D` as const;
  const bytes = readFileSync(new URL(`./fixtures/filters.b${dims}rec`, import.meta.url));

  it(`checks ${name} masks before accepting overlap, ray and shape cast hits`, () => {
    const image = decodeBoxSnapshot(bytes);
    const { world, shapes, shapeFilters } = image;
    expect(shapeFilters.size).toBe(18);
    const h = (i: number) => shapes.get(stored(i))!;
    const a = shapeFilters.get(h(1))!,
      b = shapeFilters.get(h(2))!;
    expect(a.categoryBits).toBe(lo);
    expect(b.categoryBits).toBe(hi);
    // Deliberately alias bits 15 and 47 in the 32-bit candidate tree.
    expect(world.colliders.byHandle.get(h(1))!.collisionGroups).toEqual(
      world.colliders.byHandle.get(h(2))!.collisionGroups
    );
    const filter = boxQueryFilter(shapeFilters, { categoryBits: top, maskBits: hi });
    const rays = raycastAll(world, [0, 0, 0].slice(0, dims), [1, 0, 0].slice(0, dims), 10, filter);
    expect(rays.map((hit) => hit.collider)).toEqual([h(2)]);
    const { queries } = replayBoxCommands(bytes, world, image);
    expect(queries.map((q) => q.kind)).toEqual([
      'overlapAabb',
      'castRay',
      'castShape',
      'castRayClosest',
      'castRayClosest',
      'castRayClosest',
    ]);
    expect(queries[0]!.filter).toEqual({ categoryBits: top, maskBits: hi });
    expect(queries.map((q) => q.native.hits[0]?.shapeId)).toEqual([
      stored(2),
      stored(2),
      stored(2),
      stored(2),
      undefined,
      stored(3),
    ]);
    for (const q of queries) {
      expect(q.evaluated.hits.map((x) => x.shapeId)).toEqual(q.native.hits.map((x) => x.shapeId));
      for (const [i, n] of q.native.hits.entries())
        if (n.fraction !== undefined)
          expect(Math.abs(n.fraction - q.evaluated.hits[i]!.fraction!)).toBeLessThan(0.00051);
    }
  });

  for (const mode of ['withoutCallback', 'veto'] as const) {
    it(`replays ${name} signed groups, sensor edits, blast and swept collision (${mode})`, () => {
      const trace = native[name][mode];
      const veto = mode === 'veto';
      for (const advance of [step, wasm]) {
        const decisions = new Set<string>();
        const result = replayBoxRecording(bytes, {
          advance,
          ...(veto && {
            customFilter: (a, b) => {
              expect(a.enableCustomFiltering || b.enableCustomFiltering).toBe(true);
              if (b.sensor) throw new Error('expected sensor first');
              decisions.add(
                [Number(a.shapeId! >> 32n), Number(b.shapeId! >> 32n)]
                  .sort((x, y) => x - y)
                  .join('/')
              );
              return false;
            },
          }),
        });
        const { world, history, shapes, shapeFilters, filterHistory, pairEvents } = result;
        expect([...decisions].sort()).toEqual(veto ? ['12/13', '16/18', '19/20', '4/5'] : []);
        expect(shapeFilters.size).toBe(19);
        expect(filterHistory.get(0)!.size).toBe(18);
        expect(filterHistory.get(4)!.size).toBe(20);
        const visitor = shapes.get(stored(13))!;
        expect(
          [...filterHistory.values()].map((filters) => filters.get(visitor)!.categoryBits)
        ).toEqual([hi, hi, lo, hi, lo]);
        const types = pairEvents.map((p) => p.event.type);
        // PhysJS reports the CCD impact one frame sooner. Compare contact totals.
        for (const [i, type] of ['contactBegin', 'contactEnd'].entries())
          expect(types.filter((t) => t === type).length).toBe(
            trace.reduce((n, f) => n + f.contacts[i]!, 0)
          );
        for (const [i, row] of trace.entries()) {
          seekFrame(world, history, i + 1);
          const filters = filterHistory.get(i + 1)!;
          const events = pairEvents.filter((p) => p.frame === i + 1);
          expect(
            ['sensorBegin', 'sensorEnd'].map((t) => events.filter((e) => e.event.type === t).length)
          ).toEqual(row.sensors);
          // Positive override, negative override, alias, ordinary match,
          // included/excluded explosion targets, bullet and command-created pair.
          for (const [j, id] of [5, 7, 9, 11, 14, 15, 16, 20].entries()) {
            const [h] = [...filters].find(([, f]) => f.shapeId === stored(id))!;
            const body = world.colliders.byHandle.get(h)!.body;
            const x = getPosition(world, body)[0]!,
              vx = getLinearVelocity(world, body)[0]!;
            if (id === 16 && !veto) {
              // Native solvers defer impulse until the second step, then
              // penetrate before recovering. PhysJS stops at first impact.
              expect(x).toBeCloseTo(2.5, 5);
              expect(vx).toBeCloseTo(0, 5);
              expect(Math.abs(row.x[j]! - x)).toBeLessThan(
                i === 0 ? 0.00501 : dims === 2 ? 0.143 : 0.255
              );
              if (!i) {
                expect(row.vx[j]).toBe(240);
                continue;
              }
            } else expect(Math.abs(row.x[j]! - x)).toBeLessThan(0.00105);
            expect(Math.abs(row.vx[j]! - vx)).toBeLessThan(6e-6);
          }
        }
      }
    });
  }

  it(`keeps ${name} filter bindings usable on direct steps and retained frames`, () => {
    const image = decodeBoxSnapshot(bytes);
    const { world, shapeFilters, bodies, shapes } = image;
    const h = (i: number) => shapes.get(stored(i))!;
    const accepts = boxContactFilter(world, shapeFilters);
    expect(shapeFilters.get(h(5))!.groupIndex).toBe(7);
    expect(shapeFilters.get(h(7))!.groupIndex).toBe(-7);
    expect(accepts({ colliderA: h(4), colliderB: h(5) })).toBe(true);
    expect(accepts({ colliderA: h(6), colliderB: h(7) })).toBe(false);
    expect(accepts({ colliderA: h(8), colliderB: h(9) })).toBe(false);
    expect(accepts({ colliderA: h(10), colliderB: h(11) })).toBe(true);
    // A positive group must not override a query mask.
    expect(
      boxQueryFilter(shapeFilters, { categoryBits: lo, maskBits: lo }).predicate!(
        h(4),
        world.colliders.byHandle.get(h(4))!
      )
    ).toBe(false);
    step(world, 0.02, { filter: accepts });
    expect(getLinearVelocity(world, bodies.get(stored(5))!)[0]).toBeCloseTo(0, 6);
    expect(getLinearVelocity(world, bodies.get(stored(9))!)[0]).toBeCloseTo(-1, 6);
    const short = replayBoxRecording(bytes, { capacity: 2 });
    expect([...short.filterHistory.keys()]).toEqual(short.history.frames.map((f) => f.index));
  });

  it(`rejects invalid ${name} filter bindings and callbacks without changing caller state`, () => {
    const image = decodeBoxSnapshot(bytes);
    const { world, shapeFilters } = image;
    const before = checksum(world);
    const [h, f] = [...shapeFilters][0]!;
    for (const patch of [
      { categoryBits: -1n },
      { maskBits: 1n << 64n },
      { groupIndex: 0x80000000 },
      { groupIndex: -1.5 },
      { shapeId: stored(3) },
      { enableCustomFiltering: 1 as never },
    ]) {
      const map = new Map(shapeFilters);
      map.set(h, { ...f, ...patch });
      expect(() => replayBoxCommands(bytes, world, { ...image, shapeFilters: map })).toThrow(
        'filter'
      );
    }
    expect(() => boxQueryFilter(shapeFilters, { categoryBits: 0n, maskBits: -1n })).toThrow(
      'filter'
    );
    expect(() =>
      replayBoxCommands(bytes, world, { ...image, customFilter: () => null as never })
    ).toThrow('boolean');
    expect(checksum(world)).toBe(before);
  });
}
