import { expect, it } from 'bun:test';
import native from './fixtures/box3d-edges.json';
import {
  createWorld,
  addBody,
  addCollider,
  addTriangleMesh,
  box3DContactHooks,
  step,
  setAxisLocks,
  getPosition,
  getLinearVelocity,
  getAngularVelocity,
  snapshot,
  restore,
  checksum,
  getMass,
  createWasmStepper,
  setBodyContactRecycling,
  setTriangleMeshVertices,
  type SolvedContact,
} from '../src/index';

// Mesh, solid, motion, rise, XYZ starting position and number of steps.
const scenes = [
  ['strip', 'ball', 'still', -0.5, 0.02, 0.245, 0, 1],
  ['strip', 'ball', 'still', -0.25, 0.075, 0.24, 0, 1],
  ['strip', 'ball', 'still', 0.5, 0, 0.27, 0, 1],
  ['strip', 'ball', 'still', 0.5, 0.02, 0.27, 0.02, 1],
  ['fan', 'ball', 'still', -0.5, 0.012, 0.245, 0.016, 1],
  ['fan', 'ball', 'still', 0.35, 0, 0.26, 0, 1],
  ['strip', 'ball', 'still', 0, 0.1, -0.24, 0, 1],
  ['strip', 'rod', 'still', 0.25, 0, 0.232, 0, 1],
  ['strip', 'rod', 'still', -0.25, 0, 0.143, 0, 1],
  ['strip', 'hull', 'still', 0.25, 0, 0.166, 0, 1],
  ['strip', 'hull', 'still', -0.25, 0, 0.103, 0, 1],
  ['strip', 'hull', 'still', 0.03, 0, 0.11, 0, 1],
  ['strip', 'ball', 'spinning', 0.5, 0, 0.2851, 0.1, 40],
  ['strip', 'ball', 'tilting', 0, -0.25, 0.255, 0.085, 50],
  ['strip', 'ball', 'freePlate', 0, -0.25, 0.255, 0.085, 12],
  ['strip', 'rod', 'spinning', 0.25, 0, 0.239, 0.1, 40],
  ['strip', 'hull', 'tilting', 0, -0.25, 0.105, 0.085, 40],
] as const;
function make(id: number, warmStart = true, contactRecycleDistance = 0.05) {
  const [mesh, shape, motion, h, x, y, z, steps] = scenes[id]!;
  const world = createWorld({
    dims: 3,
    gravity: [0, motion === 'spinning' || motion === 'tilting' ? -10 : 0, 0],
    solver: { sleeping: false, warmStart, contactRecycleDistance },
  });
  const floor = addBody(world, {
    type: motion === 'still' ? 'static' : motion === 'freePlate' ? 'dynamic' : 'kinematic-velocity',
    mass: 0.3,
    inertia: [1, 1, 1],
    linearVelocity: motion === 'still' ? [0, 0, 0] : [0.25, 0, 0.1],
    angularVelocity:
      motion === 'tilting' ? [0, 0, -0.35] : motion === 'still' ? [0, 0, 0] : [0, 0.5, 0],
  });
  const tile = addTriangleMesh(
    world,
    floor,
    mesh === 'fan'
      ? [
          [-1, h, -1],
          [-1, h, 1],
          [1, h, 1],
          [1, h, -1],
          [0, 0, 0],
        ]
      : [
          [-1, h, -1],
          [0, 0, -1],
          [1, h, -1],
          [-1, h, 1],
          [0, 0, 1],
          [1, h, 1],
        ],
    mesh === 'fan' ? [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4] : [0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5],
    { friction: 0, restitution: 0 }
  );
  const body = addBody(world, {
    type: 'dynamic',
    mass: 1,
    position: [x, y, z],
    linearVelocity: [0, motion === 'still' ? (y > 0 ? -1 : 1) : motion === 'freePlate' ? -1 : 0, 0],
  });
  addCollider(world, body, {
    density: 1,
    friction: 0,
    restitution: 0,
    ...(shape === 'rod' && { rotation: [Math.SQRT1_2, 0, 0, -Math.SQRT1_2] }),
    shape:
      shape === 'ball'
        ? { type: 'sphere', radius: 0.25 }
        : shape === 'rod'
          ? { type: 'capsule', radius: 0.14, halfHeight: 0.36 }
          : { type: 'box', halfExtents: [0.25, 0.1, 0.25] },
  });
  setAxisLocks(world, body, { rotation: true });
  return { world, floor, tile, body, steps };
}

const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];
const error = (a: readonly number[], b: readonly number[]) =>
  Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));

// Native rows include velocities of both bodies and the support rotation speed,
// followed by one or more manifolds. Corner order can differ after clipping.
function expected(row: number[]) {
  const points: {
    triangle: number;
    normal: number[];
    gap: number;
    load: number;
    persisted: boolean;
  }[] = [];
  for (let k = 22; k < row.length;) {
    const count = row[k]!,
      normal = row.slice(k + 1, k + 4);
    k += 4;
    for (let i = 0; i < count; i++, k += 4)
      points.push({
        triangle: row[k]!,
        persisted: !!row[k + 1],
        gap: row[k + 2]!,
        load: row[k + 3]!,
        normal,
      });
  }
  return points;
}
for (const [id, [mesh, shape, motion, rise, x]] of scenes.entries()) {
  it(
    'Box3D ' + shape + ' on ' + motion + ' ' + mesh + ' (rise ' + rise + ', x ' + x + ')',
    () => {
      const samples = native.samples.filter((r) => r[0] === id);
      const tilt = shape === 'hull' && motion === 'tilting';
      let digest: string | undefined;
      for (const [run, advance] of steppers.entries()) {
        const { world: w, tile, body, floor, steps } = make(id);
        const hooks = box3DContactHooks(w, {
          meshes: [tile.handles],
          oneSided: true,
          movingSupports: true,
        });
        expect(samples).toHaveLength(steps);
        let schedule = 0,
          transported = 0;
        for (const [t, row] of samples.entries()) {
          if (run > 0 && t === steps / 2) restore(w, snapshot(w));
          const reports: SolvedContact[] = [];
          advance(w, 0.01, { ...hooks, postSolve: (p) => reports.push(p) });
          const points = expected(row);
          expect(reports).toHaveLength(points.length);
          const matched = reports.filter((p) => p.persisted).length;
          expect(Math.abs(matched - points.filter((p) => p.persisted).length)).toBeLessThanOrEqual(
            tilt ? 1 : 0
          );
          const reused = reports.filter((p) => p.recycled).length;
          expect(reused === 0 || reused === reports.length).toBe(true);
          if (reused) transported++;
          if (!!reused !== !!row[2]) schedule++;
          for (const [i, h] of [body, floor].entries()) {
            const first = 4 + 9 * i;
            expect(error(getPosition(w, h), row.slice(first))).toBeLessThan(tilt ? 0.00065 : 2e-7);
            expect(error(getLinearVelocity(w, h), row.slice(first + 3))).toBeLessThan(
              tilt ? 0.011 : 6e-6
            );
            expect(error(getAngularVelocity(w, h), row.slice(first + 6))).toBeLessThan(1e-7);
          }
          const load = reports.reduce((s, p) => s + p.normalImpulse, 0);
          expect(Math.abs(load - points.reduce((s, p) => s + p.load, 0))).toBeLessThan(
            tilt ? 0.00075 : 4e-7
          );
          for (const p of reports) {
            const triangle = tile.handles.indexOf(p.contact.colliderA);
            const gap = -p.contact.points.find((q) => q.position === p.position)!.depth - 0.005;
            expect(points.some((q) => q.triangle === triangle)).toBe(true);
            expect(Math.min(...points.map((q) => Math.abs(q.gap - gap)))).toBeLessThan(
              tilt ? 0.00038 : 2e-7
            );
            expect(Math.min(...points.map((q) => error(p.contact.normal, q.normal)))).toBeLessThan(
              tilt ? 0.025 : 8e-7
            );
          }
          if (motion === 'freePlate') {
            const m = getMass(w, body),
              a = getLinearVelocity(w, body),
              b = getLinearVelocity(w, floor);
            const momentum = a.map((v, k) => m * v + 0.3 * b[k]!);
            expect(error(momentum, [0.075, -m, 0.03])).toBeLessThan(1e-12);
          }
        }
        expect(transported).toBe(samples.reduce((n, row) => n + row[2]!, 0));
        expect(schedule).toBe(tilt ? 8 : 0);
        digest ??= checksum(w);
        expect(checksum(w)).toBe(digest);
      }
    },
    30000
  );
}

it('rechecks both incidents after terrain edits and honors moving support opt-outs', () => {
  for (const action of [
    'edit',
    'disable',
    'body',
    'filter',
    'legacy',
    'cold',
    'zero',
    'continue',
  ]) {
    const {
      world: w,
      tile,
      body,
      floor,
    } = make(12, action !== 'cold', action === 'zero' ? 0 : 0.05);
    const hooks = box3DContactHooks(w, {
      meshes: [tile.handles],
      movingSupports: action !== 'legacy',
    });
    step(w, 0.01, hooks);
    if (action === 'edit')
      setTriangleMeshVertices(w, tile, [
        [-1, 0.49, -1],
        [0, 0, -1],
        [1, 0.49, -1],
        [-1, 0.49, 1],
        [0, 0, 1],
        [1, 0.49, 1],
      ]);
    if (action === 'body' || action === 'disable')
      setBodyContactRecycling(w, action === 'body' ? body : floor, false);
    const reports: SolvedContact[] = [];
    step(w, 0.01, {
      ...hooks,
      filter: (c) => action !== 'filter' || c.colliderA === tile.handles[1],
      postSolve: (p) => reports.push(p),
    });
    expect(reports).toHaveLength(action === 'filter' ? 1 : 2);
    expect(reports.every((p) => !!p.recycled)).toBe(action === 'continue' || action === 'filter');
    if (action === 'filter') expect(reports[0]!.contact.colliderA).toBe(tile.handles[1]!);
  }
});

it('guards mesh solver controls without changing two-sided geometric contact discovery', () => {
  const { world: w, tile } = make(6);
  expect(() => box3DContactHooks(w, { oneSided: 1 as never })).toThrow();
  expect(() => box3DContactHooks(w, { movingSupports: 0 as never })).toThrow();
  const saved = snapshot(w);
  for (const oneSided of [false, true]) {
    restore(w, saved);
    let observed = 0,
      solved = 0;
    step(w, 0.01, {
      ...box3DContactHooks(w, { meshes: [tile.handles], oneSided }),
      filter() {
        observed++;
        return true;
      },
      postSolve() {
        solved++;
      },
    });
    expect(observed).toBeGreaterThan(0);
    expect(solved).toBe(oneSided ? 0 : 1);
  }
});
