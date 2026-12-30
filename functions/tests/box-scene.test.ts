import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  boxSceneQueries,
  createBoxQueryIndex,
  createWorld,
  createWasmStepper,
  checksum,
  decodeBoxSnapshot,
  firstBoxHits,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
  type BoxQuery,
  type BoxQueryBindings,
  type BoxHitIdentity,
  type BoxShapeFilter,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const bytes = (populated: number) =>
  readFileSync(new URL(`./fixtures/query-features-${populated}.b3rec`, import.meta.url));
const reference = readFileSync(new URL('./fixtures/query-features.txt', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(' '));
const base = 0xfedcba9876543210n;
const id = (slot: number, generation = 1) => (BigInt(slot) << 32n) | BigInt(generation);
const wasm = createWasmStepper();
const ball = { type: 'sphere', radius: 0.08 } as const;
const ray = [0, -7, 0];
const lanes = ['castRay', 'castShape', 'castRayClosest', 'overlapAabb', 'overlapShape'] as const;
const bindings = (r: ReturnType<typeof replayBoxRecording>, frame: number): BoxQueryBindings => ({
  shapeFilters: r.filterHistory.get(frame)!,
  surfaces: r.surfaceHistory.get(frame)!,
});

function run(view: ReturnType<typeof boxSceneQueries>, q: BoxQuery) {
  const { origin, translation, filter, kind } = q;
  switch (kind) {
    case 'castRay':
      return view.raycastAll(origin, translation!, 7, { filter });
    case 'castRayClosest': {
      const hit = view.raycast(origin, translation!, 7, { filter });
      return hit ? [hit] : [];
    }
    case 'castShape':
      return view.shapeCastAll(ball, origin, translation!, { filter });
    case 'overlapShape':
      return view.overlap({ ...ball, radius: q.proxy!.radius }, origin, undefined, { filter });
    case 'overlapAabb':
      return view.queryAabb(q.bounds!.min, q.bounds!.max, { filter });
    default:
      throw new Error('unexpected native query');
  }
}

function check(q: BoxQuery, hits: readonly (BoxHitIdentity & { fraction?: number })[]) {
  expect(hits.map((h) => h.shapeId).sort()).toEqual(q.native.hits.map((h) => h.shapeId).sort());
  for (const h of hits) {
    const native = q.native.hits.find((n) => n.shapeId === h.shapeId)!;
    if (native.fraction === undefined) continue;
    expect(h.userMaterialId).toBe(native.userMaterialId!);
    expect(Math.abs(h.fraction! - native.fraction)).toBeLessThan(5e-8);
    const slot = Number(h.shapeId! >> 32n);
    const compound = slot === 1 && q.afterFrame < 3;
    const mesh =
      slot === 3 ||
      (slot === 2 && q.afterFrame < 3) ||
      (compound && [2, 3].includes(native.childIndex!));
    // Ignore unassigned native outputs, which may be zero or minus one.
    expect(h.childIndex).toBe(compound ? native.childIndex : undefined);
    expect(h.triangleIndex).toBe(mesh ? native.triangleIndex : undefined);
    expect(h.materialIndex).toBeDefined();
  }
}

for (const populated of [0, 1]) {
  it(`compares Box3D child IDs in command, indexed and live queries, populated=${populated}`, () => {
    const data = bytes(populated);
    const replay = replayBoxRecording(data, { advance: populated ? wasm : step });
    const { world, history, queries } = replay;
    expect(queries).toHaveLength(144);
    const index = createBoxQueryIndex(world, replay);
    let compared = 0;
    for (const frame of [1, 2, 3]) {
      seekFrame(world, history, frame);
      const before = checksum(world);
      const maps = bindings(replay, frame);
      const live = boxSceneQueries(world, maps);
      index.refresh(maps);
      for (const [i, q] of queries.filter((q) => q.afterFrame === frame).entries()) {
        const path = i < 45 ? Math.floor(i / 3) : i - 30;
        const kind = i < 45 ? i % 3 : [3, 4, 2][i - 45]!;
        expect(q.kind).toBe(lanes[kind]!);
        const rows = reference.filter(
          (r) => +r[0]! === frame && +r[1]! === path && +r[2]! === kind
        );
        expect(q.native.hits).toHaveLength(rows.length);
        for (const [j, h] of q.native.hits.entries()) {
          const row = rows[j]!;
          expect(h.shapeId).toBe(BigInt(row[4]!));
          if (kind < 3) {
            expect(h.userMaterialId).toBe(BigInt(row[5]!));
            expect(h.triangleIndex).toBe(+row[6]!);
            expect(h.childIndex).toBe(+row[7]!);
            expect(h.fraction!).toBeCloseTo(+row[8]!, 8);
          }
          compared++;
        }
        const direct = run(live, q);
        expect(run(index, q)).toEqual(direct);
        check(q, direct);
        check(q, firstBoxHits(q.evaluated.hits));
      }
      expect(checksum(world)).toBe(before);
    }
    expect(compared).toBe(reference.length);
  }, 30000);
}

it('keeps child-local numbering, sparse height faces and full-width IDs across seeking and refresh', () => {
  const r = replayBoxRecording(bytes(1)),
    { world, history } = r;
  seekFrame(world, history, 1);
  const initial = bindings(r, 1);
  const index = createBoxQueryIndex(world, initial);
  const origin = [8, 4, 0],
    lower = [8, 2, 0];
  expect(index.steps).toBe(1);
  expect(index.size).toBe(16);
  const members = index.raycastAll(origin, ray, 7, { perCollider: true });
  expect(members.map((h) => [h.shapeId, h.childIndex, h.materialIndex, h.userMaterialId])).toEqual([
    [id(1), 5, 7, base + 7n],
    [id(1), 4, 6, base + 6n],
    [id(4), undefined, 0, base + 8n],
  ]);
  expect(index.raycastAll(origin, ray, 7)).toEqual([members[0]!, members[2]!]);
  expect(index.raycast(lower, ray)?.shapeId).toBe(id(4));
  expect(index.raycast(lower, ray, 7, { skipInitial: false })?.fraction).toBe(0);
  expect(index.raycast(lower, ray, 7, { perCollider: true })?.childIndex).toBe(4);
  expect(index.shapeCast(ball, lower, ray, { skipInitial: true })?.shapeId).toBe(id(4));
  expect(index.shapeCastAll(ball, origin, ray)).toHaveLength(2);
  expect(index.shapeCastAll(ball, origin, ray, { perCollider: true })).toHaveLength(3);
  expect(index.pointQuery(lower)[0]).toMatchObject({
    shapeId: id(1),
    childIndex: 5,
    userMaterialId: base + 7n,
  });
  expect(
    index.pointQuery([8, 0, 0], { filter: { categoryBits: 1n, maskBits: 1n << 23n } })
  ).toEqual([]);
  expect(
    index.raycastAll(origin, ray, 7, { filter: { categoryBits: 1n, maskBits: 1n << 55n } })
  ).toEqual([members[0]!]);
  expect(
    index.raycast(origin, ray, 7, { predicate: (h) => h !== members[0]!.collider })?.childIndex
  ).toBe(4);
  const range = [
    [-1, -2, -1],
    [17, 3, 1.5],
  ] as const;
  expect(index.queryAabb(...range)).toHaveLength(5);
  const facets = index.queryAabb(...range, { perCollider: true });
  expect(facets.filter((h) => h.shapeId === id(3)).map((h) => h.triangleIndex)).toEqual([
    0, 1, 4, 5,
  ]);
  expect(
    facets.filter((h) => h.shapeId === id(1)).map((h) => [h.childIndex, h.triangleIndex])
  ).toEqual([
    [0, undefined],
    [1, undefined],
    [2, 0],
    [2, 1],
    [3, 0],
    [3, 1],
    [4, undefined],
    [5, undefined],
  ]);
  const solid = [16, 4, 0];
  seekFrame(world, history, 2);
  const view = boxSceneQueries(world, bindings(r, 2));
  expect(view.raycast(solid, ray)?.shapeId).toBe(id(5, 2));
  expect(index.raycast(solid, ray)?.shapeId).toBe(id(5));
  expect(index.raycast([0, 4, 0], ray)?.userMaterialId).toBe(base);
  index.refresh(bindings(r, 2));
  expect(index.raycast([0, 4, 0], ray)?.userMaterialId).toBe(base + 10n);
  expect(index.raycast([10.2, 4, 0.2], ray)?.userMaterialId).toBe(base + 9n);
  expect(index.raycast([4.2, 4, 0.2], ray)?.userMaterialId).toBe(base + 2n);
  seekFrame(world, history, 3);
  expect(index.raycast([0, 4, 0], ray)?.childIndex).toBe(0);
  index.refresh(bindings(r, 3));
  expect(index.revision).toBe(3);
  expect(index.raycast([0, 4, 0], ray)?.childIndex).toBeUndefined();
  expect(index.raycast([10, 4, 0], ray)?.triangleIndex).toBeUndefined();
  expect(index.raycast([6.2, 4, 0.2], ray)).toBeUndefined();
  expect(index.raycast([14.2, 4, 0.2], ray)?.triangleIndex).toBe(4);
});

it('resumes a loaded tree across TS and WASM with native child and triangle identity intact', () => {
  const data = bytes(1),
    initial = decodeBoxSnapshot(data);
  const r = replayBoxRecording(data);
  const final = checksum(r.world);
  seekFrame(r.world, r.history, 1);
  const saved = checksum(r.world);
  const remaining = commandsAfterFrame(data, 1);
  const resumed = replayBoxCommands(remaining, r.world, {
    ...initial,
    ...r.massHistory.get(1)!,
    ...structuredClone(bindings(r, 1)),
    advance: wasm,
  });
  expect(checksum(resumed.world)).toBe(final);
  expect(checksum(r.world)).toBe(saved);
  expect(resumed.queries.map((q) => q.evaluated)).toEqual(r.queries.map((q) => q.evaluated));
  expect(resumed.shapeFilters).toEqual(r.shapeFilters);
});

it('checks malformed native feature bindings and accepts earlier bindings without indices', () => {
  const data = bytes(1),
    image = decodeBoxSnapshot(data),
    shape = image.shapeParts.get(id(1))!;
  const before = checksum(image.world);
  function bad(slot: number, patch: Partial<BoxShapeFilter>) {
    const filters = new Map(image.shapeFilters);
    const h = shape[slot]!;
    filters.set(h, { ...filters.get(h)!, ...patch });
    expect(() => replayBoxCommands(data, image.world, { ...image, shapeFilters: filters })).toThrow(
      RangeError
    );
  }
  bad(0, { triangleIndex: 0 });
  bad(1, { childIndex: -1 });
  bad(2, { triangleIndex: Infinity });
  bad(3, { triangleIndex: 0 });
  bad(4, { childIndex: 2 });
  const old = new Map(
    [...image.shapeFilters].map(([h, { childIndex: _, triangleIndex: _face, ...f }]) => [h, f])
  );
  const legacy = replayBoxCommands(data, image.world, { ...image, shapeFilters: old });
  expect(legacy.queries[0]!.evaluated.hits[0]!.childIndex).toBeUndefined();
  const tree = createBoxQueryIndex(image.world, image);
  const h = shape[0]!;
  const invalid = new Map(image.shapeFilters);
  invalid.set(h, { ...invalid.get(h)!, shapeId: 1n << 64n });
  expect(() => tree.refresh({ ...image, shapeFilters: invalid })).toThrow(RangeError);
  const surfaces = new Map(image.surfaces);
  surfaces.set(h, { ...surfaces.get(h)!, userMaterialId: -1n });
  expect(() => tree.refresh({ ...image, surfaces })).toThrow(RangeError);
  expect(tree.revision).toBe(1);
  expect(tree.raycast([0, 4, 0], ray)?.userMaterialId).toBe(base);
  expect(checksum(image.world)).toBe(before);
});

it('supports unbound local colliders and exact planar masks with no implicit 64-bit truncation', () => {
  const world = createWorld({ dims: 2 }),
    shape = { type: 'circle', radius: 0.5 } as const;
  const added = [2, 3, 4].map((x) =>
    addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 })
  );
  const filters = new Map([
    [
      added[0]!,
      {
        shapeId: id(1),
        categoryBits: 1n << 62n,
        maskBits: 1n,
        groupIndex: 0,
        enableCustomFiltering: false,
      },
    ],
  ]);
  const maps = {
    shapeFilters: filters,
    surfaces: new Map([[added[0]!, { userMaterialId: base }]]),
  };
  const view = boxSceneQueries(world, maps),
    index = createBoxQueryIndex(world, maps);
  const start = [0, 0],
    direction = [1, 0];
  expect(view.raycastAll(start, direction)).toHaveLength(3);
  expect(view.raycast(start, direction)?.userMaterialId).toBe(base);
  expect(view.raycast(start, direction)?.fraction).toBeUndefined();
  filters.clear();
  expect(view.raycast(start, direction)?.shapeId).toBeUndefined();
  expect(index.raycast(start, direction)?.shapeId).toBe(id(1));
  index.refresh();
  expect(index.raycast(start, direction)?.shapeId).toBeUndefined();
  expect(() => view.raycast(start, direction, 1, { perCollider: 1 as never })).toThrow(TypeError);
  expect(() =>
    view.raycast(start, direction, 1, { filter: { categoryBits: -1n, maskBits: 1n } })
  ).toThrow(RangeError);
});
