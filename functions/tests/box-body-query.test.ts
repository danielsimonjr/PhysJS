import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { quaternionNormalize, quaternionRotate } from '@danielsimonjr/mathts-functions';
import {
  addBody,
  addCollider,
  boxSceneQueries,
  checksum,
  createBoxQueryIndex,
  createWasmStepper,
  createWorld,
  decodeBoxSnapshot,
  removeBody,
  replayBoxRecording,
  restore,
  seekFrame,
  setColliderEnabled,
  snapshot,
  step,
  type BoxBodyQueries,
  type BoxQueryBindings,
} from '../src/index';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url));
const rows = (name: string) =>
  fixture(name)
    .toString('utf8')
    .trim()
    .split('\n')
    .map((s) => s.split(' '));
const reference = rows('body-transform.txt');
const poses = rows('body-poses.txt').map((row) => row.map(Number));
// Body-relative cast paths (x, y, z, dy, fraction, encroachment, mask selector)
// and mover paths (x, y, z, plane capacity, mask selector).
const paths = [
  [0.75, 3, 0, -6, 1],
  [2, 3, 0, -6, 1],
  [-1, 3, 0, -6, 1],
  [4.25, 3, 0, -6, 1],
  [0.75, 3, 0, -6, 0.38],
  [0.75, 3, 0, -6, 0.4],
  [0.75, 3, 0, -6, 0.45],
  [0.75, 0.67, 0, -1, 1],
  [0.75, 0.67, 0, -1, 1, 1],
  [0.75, 0.67, 0, 1, 1, 1],
  [0.75, 0.1, 0, -1, 1],
  [0.75, 3, 0, -6, 1, 0, 1],
  [2, 3, 0, -6, 1, 0, 2],
  [0.75, 3, 0.18, -6, 1],
  [-1, 3, 0.11, -6, 1],
  [1.4, 3, 0, -6, 1],
  [0.75, 0.70024, 0, -1, 1],
  [0.75, 0.7009, 0, -1, 1],
];
const movers = [
  [1.42, 0, 0, 5],
  [1.42, 0, 0, 1],
  [1.42, 0, 0, 0],
  [1.42, 0, 0, 5, 1],
  [-0.34, 0.18, 0, 5],
  [0.75, 0, 0, 5],
  [2, 0, 0, 5],
  [4.65, 0, 0, 5],
  [3, 0, 0, 5],
];
const full = 0xffffffffffffffffn,
  high = 1n << 53n;
const ball = { type: 'sphere', radius: 0.2 } as const;
const cloud = {
  points: [
    [-0.14, 0, 0],
    [0.1, 0, 0],
    [0.1, 0, 0.15],
  ],
  radius: 0.1,
};
const capsule = { type: 'capsule', radius: 0.3, halfHeight: 0.25 } as const;
const zero = [0, 0, 0];
const empty: BoxQueryBindings = { shapeFilters: new Map(), surfaces: new Map() };

function comparePoint(
  point: readonly number[],
  normal: readonly number[],
  row: string[],
  start: number,
  parallel: boolean
) {
  const delta = point.map((x, i) => x - Number(row[start + i]));
  // A plane can be touched over an interval or a face. Check normal distance
  // and bound the tangential drift separately for those non-unique witnesses.
  if (parallel) {
    const separation = delta.reduce((sum, d, i) => sum + d * normal[i]!, 0);
    expect(Math.abs(separation)).toBeLessThan(3e-6);
    expect(Math.hypot(...delta)).toBeLessThan(0.2);
  } else for (const value of delta) expect(Math.abs(value)).toBeLessThan(3e-6);
}

function checkPose(
  pose: number[],
  live: BoxBodyQueries,
  captured: BoxBodyQueries,
  counts: number[]
) {
  const position = pose.slice(1, 4),
    rotation = quaternionNormalize(pose.slice(4));
  const turn = (v: number[]) => quaternionRotate(rotation, v);
  const point = (x: number, y: number, z: number) =>
    turn([x, y, z]).map((n, i) => n + position[i]!);
  for (const row of reference.filter((r) => Number(r[0]) === pose[0])) {
    const path = Number(row[1]),
      kind = Number(row[2]),
      count = Number(row[3]);
    if (kind === 4) {
      const [x = 0, y = 0, z = 0, planeCapacity = 0, mask] = movers[path]!;
      const options = {
        planeCapacity,
        rotation,
        filter: { categoryBits: full, maskBits: mask ? high : full },
      };
      const origin = point(x, y, z);
      const planes = live.collideMover(capsule, origin, options);
      expect(captured.collideMover(capsule, origin, options)).toEqual(planes);
      expect(planes).toHaveLength(count);
      counts[kind]! += count;
      for (const [i, h] of planes.entries()) {
        const at = 4 + 8 * i;
        expect(h.shapeId).toBe(BigInt(row[at]!));
        expect(Math.abs(h.offset - Number(row[at + 1]))).toBeLessThan(6e-7);
        for (const [j, n] of h.normal.entries())
          expect(Math.abs(n - Number(row[at + 2 + j]))).toBeLessThan(1e-6);
        comparePoint(h.point, h.normal, row, at + 5, path === 4);
      }
      continue;
    }
    const [x = 0, y = 0, z = 0, dy = 0, maxFraction = 1, enc, mask] = paths[path]!;
    const origin = point(x, y, z),
      v = turn([0, dy, 0]),
      filter = { categoryBits: full, maskBits: mask === 1 ? 1n : mask === 2 ? high : full };
    const options = { rotation, filter, maxFraction, canEncroach: !!enc };
    if (kind === 3) {
      for (const [j, input] of [ball, cloud].entries()) {
        const hit = live.overlapShape(input, origin, options);
        expect(captured.overlapShape(input, origin, options)).toBe(hit);
        expect(hit).toBe(row[3 + j] === '1');
        counts[kind]! += Number(hit);
      }
      continue;
    }
    const run = (view: BoxBodyQueries) =>
      kind === 0
        ? view.castRay(origin, v, options)
        : view.castShape(kind === 1 ? ball : cloud, origin, v, options);
    const h = run(live);
    expect(run(captured)).toEqual(h);
    expect(!!h).toBe(count === 1);
    if (!h) continue;
    counts[kind]!++;
    expect(h.shapeId).toBe(BigInt(row[4]!));
    expect(h.userMaterialId).toBe(BigInt(row[5]!));
    expect(Math.abs(h.fraction - Number(row[6]))).toBeLessThan(5e-7);
    expect(h.distance).toBeCloseTo(Math.abs(dy) * h.fraction, 12);
    for (const [j, n] of h.normal.entries())
      expect(Math.abs(n - Number(row[10 + j]))).toBeLessThan(3e-6);
    comparePoint(h.point, h.normal, row, 7, kind === 2 && [1, 2, 14].includes(path));
  }
}

for (const advance of [step, createWasmStepper()]) {
  it(
    'matches direct Box3D queries through replay, overrides and disabling with ' +
      (advance === step ? 'TS' : 'WASM'),
    () => {
      const replay = replayBoxRecording(fixture('body-transform.b3rec'), { advance });
      const { world, history } = replay;
      const body = [...replay.bodies.values()][0]!;
      expect(replay.bodyFrames.get(body)?.center[0]).toBeCloseTo(0.76937133, 7);
      // Direct queries are outside the native command stream.
      expect(replay.queries).toHaveLength(0);
      const index = createBoxQueryIndex(world, replay);
      const counts = [0, 0, 0, 0, 0];
      for (const pose of poses) {
        const frame = pose[0]! + 1;
        seekFrame(world, history, frame);
        const maps = {
          shapeFilters: replay.filterHistory.get(frame)!,
          surfaces: replay.surfaceHistory.get(frame)!,
          bodyFrames: replay.bodyFrameHistory.get(frame)!,
        };
        const before = checksum(world);
        index.refresh(maps);
        expect(index.size).toBe(frame === 4 ? 0 : 4);
        const transform = { position: pose.slice(1, 4), rotation: pose.slice(4) };
        const live = boxSceneQueries(world, maps).bodyAt(body, transform);
        checkPose(pose, live, index.bodyAt(body, transform), counts);
        expect(checksum(world)).toBe(before);
      }
      expect(counts).toEqual([48, 56, 52, 24, 32]);
    },
    30000
  );
}

it('retains compound and triangle identity while excluding compounds from body mover planes', () => {
  const image = decodeBoxSnapshot(fixture('query-features-1.b3rec'));
  const { world } = image;
  const handle = image.shapeParts.get(4294967297n)![0]!;
  const body = world.colliders.byHandle.get(handle)!.body;
  for (const scene of [boxSceneQueries(world, image), createBoxQueryIndex(world, image)]) {
    const target = scene.bodyAt(body, { position: [20, 3, 2] });
    const o = [26.8, 7, 2.8],
      d = [0, -7, 0];
    for (const h of [target.castRay(o, d), target.castShape(ball, o, d)])
      expect(h).toMatchObject({
        shapeId: 4294967297n,
        body,
        childIndex: 3,
        triangleIndex: 1,
        userMaterialId: 0xfedcba9876543215n,
      });
    expect(target.overlapShape(ball, [28, 5, 2])).toBe(true);
    expect(target.collideMover(capsule, [28, 5, 2])).toEqual([]);
  }
});

it('copies the transform and respects recentering, removal, handle reuse and refresh after restoration', () => {
  const w = createWorld({ dims: 3 });
  const body = addBody(w, { type: 'dynamic', massFrame: 'automatic', position: [2, 3, 4] });
  const collider = addCollider(w, body, { shape: ball, density: 1, offset: [0.75, 0, 0] });
  const state = snapshot(w);
  const index = createBoxQueryIndex(w, empty),
    scene = boxSceneQueries(w, empty);
  const position = [1e12, 0, 0],
    rotation = [1, 0, 0, 0];
  const bound = scene.bodyAt(body, { position, rotation }),
    held = index.bodyAt(body, { position, rotation });
  const cast = (target: BoxBodyQueries) => target.castRay([1e12 + 0.75, 1, 0], [0, -1, 0]);
  position[0] = 0;
  rotation[0] = 0;
  const hit = cast(bound);
  expect(hit?.fraction).toBeCloseTo(0.8, 12);
  expect(cast(held)).toEqual(hit);
  expect(index.raycast([1e12 + 0.75, 1, 0], [0, -1, 0])).toBeUndefined();
  setColliderEnabled(w, collider, false);
  expect(cast(bound)).toBeUndefined();
  expect(cast(held)).toEqual(hit);
  removeBody(w, body);
  const replacement = addBody(w, { type: 'static' });
  addCollider(w, replacement, { shape: ball, density: 1 });
  expect(() => cast(bound)).toThrow(/not a live body in this world/);
  expect(() => scene.bodyAt(body, { position: zero })).toThrow(/not a live body in this world/);
  expect(() => index.bodyAt(replacement, { position: zero })).toThrow(
    /not a live body in this world/
  );
  expect(cast(held)).toEqual(hit);
  index.refresh();
  expect(() => cast(held)).toThrow(/not a live body in this world/);
  restore(w, state);
  expect(cast(bound)).toEqual(hit);
  expect(() => cast(held)).toThrow(/not a live body in this world/);
  index.refresh();
  expect(cast(held)).toEqual(hit);
});

it('checks direct inputs and retains the previous index on invalid frame refresh', () => {
  const planar = createWorld({ dims: 2 });
  const p = addBody(planar, { type: 'static' });
  expect(() => boxSceneQueries(planar, empty).bodyAt(p, { position: [0, 0] })).toThrow(/spatial/);
  const w = createWorld({ dims: 3 });
  const body = addBody(w, { type: 'static' });
  addCollider(w, body, { shape: ball, density: 1 });
  const index = createBoxQueryIndex(w, empty);
  expect(() => index.bodyAt(body, { position: [Infinity, 0, 0] })).toThrow();
  expect(() => index.bodyAt(body, { position: zero, rotation: [0, 0, 0, 0] })).toThrow();
  const target = index.bodyAt(body, { position: zero });
  const revision = index.revision;
  expect(() =>
    index.refresh({
      ...empty,
      bodyFrames: new Map([[body, { center: zero, rotation: [2, 0, 0, 0] }]]),
    })
  ).toThrow(/body frame/);
  expect(index.revision).toBe(revision);
  expect(target.castRay(zero, zero)).toMatchObject({ fraction: 0, point: zero, normal: zero });
  expect(target.castRay([1, 0, 0], zero)).toBeUndefined();
  expect(() => target.castRay(zero, zero, { maxFraction: 1.1 })).toThrow(/maxFraction/);
  expect(() => target.castShape(ball, zero, zero, { maxFraction: -0.1 })).toThrow(/maxFraction/);
  expect(() => target.overlapShape({ points: [] }, zero)).toThrow();
  expect(() => target.overlapShape({ points: Array(65).fill(zero) }, zero)).toThrow();
  expect(() => target.overlapShape({ points: [zero], radius: -1 }, zero)).toThrow();
  expect(() => target.overlapShape({ type: 'halfSpace', normal: [1, 0, 0] }, zero)).toThrow();
  expect(() => target.collideMover(cloud, zero)).toThrow(/capsule/);
  expect(() => target.collideMover(ball, zero, { planeCapacity: -1 })).toThrow();
  expect(() =>
    target.castRay(zero, zero, { filter: { categoryBits: 1n, maskBits: full + 1n } })
  ).toThrow();
});
