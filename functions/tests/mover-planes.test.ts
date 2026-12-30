import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  addVoxelGrid,
  combineVoxelStates,
  chain2d,
  checksum,
  clipVector,
  collideMover,
  createQueryIndex,
  createWorld,
  setBodyEnabled,
  solvePlanes,
  type CollisionPlane,
  type ShapeDescriptor,
} from '../src/index';
import native from './fixtures/mover.json';

function compare(actual: readonly number[], expected: readonly number[], tol = 5e-7) {
  expect(actual).toHaveLength(expected.length);
  for (const [i, x] of expected.entries()) expect(Math.abs(actual[i]! - x)).toBeLessThan(tol);
}

for (const dims of [2, 3] as const) {
  const name = `Box${dims}D` as const;
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const source = native[name];
  it(`reproduces ${name} plane pushes, convergence and ordered clipping`, () => {
    for (const sample of source.cases) {
      const { target, planes, velocity, measured } = sample;
      const original = structuredClone(sample);
      const solved = solvePlanes(target, planes);
      expect(solved.iterationCount, sample.name).toBe(measured.iterationCount);
      compare(solved.delta, measured.delta);
      compare(
        solved.planes.map((p) => p.push),
        measured.push,
        sample.name === 'opposed' ? 9e-6 : 5e-7
      );
      compare(clipVector(velocity, solved.planes), measured.clipped);
      // Reusing a result starts a new solve with zero accumulated pushes.
      expect(solvePlanes(target, solved.planes)).toEqual(solved);
      expect(sample).toEqual(original);
    }
  });

  it(`matches the current and indexed ${name} capsule overlap planes for each mask and rotation`, () => {
    const world = createWorld({ dims });
    const origin = v(11, -2);
    const body = addBody(world, { type: 'static', position: origin });
    const ball: ShapeDescriptor =
      dims === 2 ? { type: 'circle', radius: 0.4 } : { type: 'sphere', radius: 0.4 };
    const shape: ShapeDescriptor =
      dims === 2
        ? { type: 'capsule2d', radius: 0.4, halfHeight: 0.5 }
        : { type: 'capsule', radius: 0.4, halfHeight: 0.5 };
    const put = (offset: number[], membership = 1, sensor = false) =>
      addCollider(world, body, {
        shape: ball,
        density: 1,
        offset,
        sensor,
        collisionGroups: { membership, filter: 0xffffffff },
      });
    const handles = [put(v(0.75, 0)), put(v(0, -1.27))];
    if (dims === 3) handles.push(put(v(0, 0, 0.66)));
    handles.push(put(v(-0.7, 0), 2, true), put(v(0, 0.98), 4), put(v(0, 0), 8));
    const before = checksum(world);
    const index = createQueryIndex(world);
    const angle = -Math.atan2(0.3, 0.4);
    const rotation = dims === 2 ? [angle] : [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)];
    for (const [i, row] of source.scene.entries()) {
      const options = {
        groups: { membership: 1, filter: [1, 3, 7, 8][i]! },
        ...(i === 2 && { rotation }),
      };
      const actual = collideMover(world, shape, origin, options);
      expect(index.collideMover(shape, origin, options)).toEqual(actual);
      expect(actual.map((p) => p.collider)).toEqual(
        row.map((s) => handles[s.shape - 1]!).sort((a, b) => a - b)
      );
      for (const target of row) {
        const plane = actual.find((p) => p.collider === handles[target.shape - 1])!;
        expect(plane.body).toBe(body);
        compare(plane.normal, target.normal, 2e-7);
        compare(plane.point, target.point, 2e-7);
        expect(Math.abs(plane.offset - target.offset)).toBeLessThan(2e-7);
      }
      if (i === 0) {
        const corner = source.cases.find((c) => c.name === 'corner')!;
        const solved = solvePlanes(corner.target, actual);
        compare(solved.delta, corner.measured.delta);
        compare(clipVector(corner.velocity, solved.planes), corner.measured.clipped);
        expect(solved.planes.map((p) => p.collider)).toEqual(handles.slice(0, dims));
      }
    }
    expect(
      collideMover(world, shape, origin, {
        excludeSensors: true,
        groups: { membership: 1, filter: 3 },
      })
    ).toHaveLength(dims);
    expect(collideMover(world, shape, origin, { excludeBody: body })).toEqual([]);
    expect(collideMover(world, shape, origin, { predicate: (h) => h === handles[1] })).toHaveLength(
      1
    );
    expect(checksum(world)).toBe(before);
    setBodyEnabled(world, body, false);
    expect(collideMover(world, shape, origin)).toEqual([]);
    expect(index.collideMover(shape, origin).length).toBeGreaterThan(0);
    index.refresh();
    expect(index.collideMover(shape, origin)).toEqual([]);
  });

  it(`respects exposed and covered voxel edges in ${dims}D when filtering out a neighbour`, () => {
    const world = createWorld({ dims });
    const left = addBody(world, { type: 'static', position: v(-1, 0) });
    const right = addBody(world, { type: 'static' });
    const add = (b: typeof left) =>
      addVoxelGrid(world, b, [v(0, -1)], v(1, 1, 1), { origin: v(0, 0, -0.5) });
    combineVoxelStates(world, add(left), add(right));
    const ball: ShapeDescriptor = { type: dims === 2 ? 'circle' : 'sphere', radius: 0.25 };
    const origin = v(-0.05, 0.23);
    const index = createQueryIndex(world);
    const planes = collideMover(world, ball, origin);
    expect(planes.map((p) => p.body)).toEqual([left]);
    compare(planes[0]!.normal, v(0, 1));
    expect(index.collideMover(ball, origin)).toEqual(planes);
    const exposed = collideMover(world, ball, origin, { excludeBody: left });
    expect(exposed.map((p) => p.body)).toEqual([right]);
    expect(exposed[0]!.normal[0]!).toBeLessThan(-0.2);
    expect(index.collideMover(ball, origin, { excludeBody: left })).toEqual(exposed);
  });

  it(`projects against an infinite ${dims}D floor, using geometric penetration and ignoring contact skins`, () => {
    const world = createWorld({ dims });
    const floor = addBody(world, { type: 'static' });
    const plane: ShapeDescriptor =
      dims === 2
        ? { type: 'halfSpace2d', normal: v(0, 1) }
        : { type: 'halfSpace', normal: v(0, 1) };
    addCollider(world, floor, { shape: plane, density: 1, contactSkin: 0.5 });
    const ball: ShapeDescriptor =
      dims === 2 ? { type: 'circle', radius: 0.5 } : { type: 'sphere', radius: 0.5 };
    expect(collideMover(world, ball, v(3, 0.75))).toEqual([]);
    const [hit] = collideMover(world, ball, v(3, 0.25));
    compare(hit!.point, v(0, -0.25));
    compare(hit!.normal, v(0, 1));
    const soft = solvePlanes(v(1, 0), [{ ...hit!, pushLimit: 0.1, clipVelocity: false }]);
    compare(soft.delta, v(1, 0.1));
    compare(clipVector(v(1, -2), soft.planes), v(1, -2));
    expect(() => collideMover(world, plane, v(0, 0))).toThrow('finite shape');
  });
}

it('honors one-sided chain ownership at seams, including in the query index', () => {
  const world = createWorld({ dims: 2 });
  const b = addBody(world, { type: 'static' });
  addColliders(
    world,
    b,
    chain2d(
      [
        [3, 0],
        [0, 0],
        [-3, 0],
      ],
      { oneSided: true }
    )
  );
  const shape = { type: 'capsule2d', radius: 0.25, halfHeight: 0.5 } as const;
  for (const x of [-0.01, 0, 0.01]) {
    const hit = collideMover(world, shape, [x, 0.7]);
    expect(hit).toHaveLength(1);
    compare(hit[0]!.normal, [0, 1]);
    expect(hit[0]!.offset).toBeCloseTo(0.05, 8);
    expect(createQueryIndex(world).collideMover(shape, [x, 0.7])).toEqual(hit);
    expect(collideMover(world, shape, [x, -0.7])).toEqual([]);
  }
});

it('accepts typed arrays, preserves metadata and rejects invalid plane inputs atomically', () => {
  const t = new Float64Array([0, -1]);
  const plane = Object.freeze({
    normal: new Float32Array([0, 1]),
    offset: 0,
    push: 99,
    tag: 'floor',
  });
  const r = solvePlanes(t, [plane]);
  expect(r.planes[0]!.tag).toBe('floor');
  expect(r.planes[0]!.push).toBeCloseTo(0.995, 12);
  expect(plane.push).toBe(99);
  expect(t[1]).toBe(-1);
  for (const patch of [
    { normal: [1, 1] },
    { normal: [0, 0] },
    { normal: [1, 0, 0] },
    { offset: NaN },
    { pushLimit: -1 },
    { pushLimit: NaN },
    { clipVelocity: 1 },
  ]) {
    expect(() => solvePlanes(t, [plane, { ...plane, ...patch } as CollisionPlane])).toThrow();
  }
  expect(() => solvePlanes([1], [])).toThrow();
  expect(() => solvePlanes([0, Infinity], [])).toThrow();
  expect(() =>
    solvePlanes([Number.MAX_VALUE, 0], [{ normal: [-1, 0], offset: Number.MAX_VALUE }])
  ).toThrow();
  expect(() => clipVector([1, 2, 3], r.planes)).toThrow();
  expect(() => clipVector(t, [{ ...plane, push: NaN }])).toThrow();
  expect(() => clipVector(t, [{ ...plane, push: -1 }])).toThrow();
  expect(() => clipVector([0, NaN], [])).toThrow();
  expect(plane.push).toBe(99);
});
