import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  addVoxelGrid,
  checksum,
  combineVoxelStates,
  createParallelStepper,
  createQueryIndex,
  createWorld,
  drainEvents,
  findContacts,
  getBodyVoxelGrids,
  getCollider,
  getLinearVelocity,
  getMass,
  getParentVoxelGrid,
  getPosition,
  getVoxel,
  getVoxelColliders,
  getVoxelGrid,
  isSleeping,
  overlap,
  pointQuery,
  principalCompound,
  raycast,
  removeBody,
  removeCollider,
  removeVoxelGrid,
  restore,
  runPhysicsJob,
  separateVoxelStates,
  setColliderMaterial,
  setColliderShape,
  setDensity,
  setPosition,
  setVoxel,
  setVoxelGridSettings,
  setVoxels,
  shapeCast,
  sleepBody,
  snapshot,
  step,
  stepContinuous,
  voxels,
  type ShapeDescriptor,
  type SolverWorker,
} from '../src/index';
import native from './fixtures/rapier-voxels.json';

for (const ref of native) {
  const dims = ref.dims as 2 | 3;
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const size = v(2, 1, 1.5);
  const unit = v(1, 1, 1);
  const corner = v(0, 0);
  const ball: ShapeDescriptor = { type: dims === 2 ? 'circle' : 'sphere', radius: 0.25 };
  const cube: ShapeDescriptor = {
    type: dims === 2 ? 'rectangle' : 'box',
    halfExtents: v(0.25, 0.25, 0.25),
  };

  it('matches Rapier ' + dims + 'D ' + ref.version + ' mass, moments, voxel edits and rays', () => {
    const w = createWorld({ dims });
    const body = addBody(w, { type: 'static' });
    const data = new Int32Array([...v(-1, 0), ...corner, ...corner]);
    const id = addVoxelGrid(w, body, data, size, { density: 3 });
    const query = createQueryIndex(w);
    const check = (target: typeof ref.start) => {
      const grid = getVoxelGrid(w, id)!;
      const solids = voxels(grid.cells, size, { density: 3 });
      const frame = principalCompound(w, solids);
      expect(frame.position).toEqual(target.center);
      const massWorld = createWorld({ dims });
      const b = addBody(massWorld, {
        type: 'dynamic',
        position: frame.position,
        rotation: frame.rotation,
      });
      addColliders(massWorld, b, frame.colliders);
      expect(getMass(massWorld, b)).toBeCloseTo(target.mass, 8);
      const inertia = massWorld.bodies.fields.inertia.slice(dims === 2 ? 2 : 0, 3);
      const moments = Array.from(inertia).sort((x, y) => x - y);
      for (const [k, value] of target.inertia.entries()) expect(moments[k]).toBeCloseTo(value, 4);
      query.refresh();
      for (const [i, x] of [-0.5, 0.1, 1.9, 2.1].entries()) {
        const p = v(x, 0.2, 0.1);
        expect(pointQuery(w, p).length > 0).toBe(target.has[i]!);
        expect(query.pointQuery(p)).toEqual(pointQuery(w, p));
        const ray = raycast(w, v(x, 2, 0.1), v(0, -3));
        expect(query.raycast(v(x, 2, 0.1), v(0, -3))).toEqual(ray);
        if (target.rays[i] === null) expect(ray).toBeUndefined();
        else {
          expect(ray!.distance / 3).toBeCloseTo(target.rays[i]!, 6);
          expect(getParentVoxelGrid(w, ray!.collider)).toBe(id);
        }
      }
    };
    expect(getVoxelColliders(w, id)).toHaveLength(1);
    check(ref.start);
    setVoxel(w, id, v(1, 0), true);
    expect(query.pointQuery(v(2.5, 0.2, 0.25))).toEqual([]);
    check(ref.added);
    setVoxel(w, id, corner, false);
    expect(getVoxelColliders(w, id)).toHaveLength(2);
    expect(overlap(w, ball, v(1, 0.4, 0.5))).toEqual([]);
    expect(shapeCast(w, ball, v(1, 2, 0.5), v(0, -4))).toBeUndefined();
    check(ref.hole);
  });

  it(
    'quantizes floating samples, packs duplicates and leaves large empty ' +
      dims +
      'D regions sparse',
    () => {
      const w = createWorld({ dims });
      const floor = addBody(w, { type: 'static' });
      const samples = new Float32Array([...v(-0.15, 0.45, 0.6), ...v(0.1, 0.15, 0.1), ...corner]);
      const grid = addVoxelGrid(w, floor, samples, size);
      expect(getVoxelGrid(w, grid)!.cells).toEqual([v(-1, 0), corner]);
      expect(getVoxel(w, grid, v(-1, 0))).toBe(true);
      expect(getVoxel(w, grid, v(-2, 0))).toBe(false);
      const far = v(1000000000, -1000000000);
      const first = getVoxelColliders(w, grid)[0]!;
      setVoxel(w, grid, far, true);
      expect(getVoxelGrid(w, grid)!.cells.length).toBe(3);
      expect(getVoxelColliders(w, grid)).toHaveLength(2);
      expect(getVoxelColliders(w, grid)[0]).toBe(first);
      expect(pointQuery(w, v(2000000001, -999999999.5, 0.5))).toHaveLength(1);
      const saved = checksum(w);
      setVoxel(w, grid, far, true);
      expect(checksum(w)).toBe(saved);
    }
  );

  function chunks(broadphase: 'tree' | 'sweep' = 'tree') {
    const w = createWorld({
      dims,
      gravity: v(0, -10),
      solver: { broadphase, recycleContacts: true },
    });
    const body = addBody(w, { type: 'static' });
    const cells: number[][] = [];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < (dims === 2 ? 1 : 5); k++) cells.push(v(i, j, k));
    const chunk = (x: number) =>
      addVoxelGrid(w, body, cells, unit, { origin: v(x, -4, -2.5), friction: 0 });
    const a = chunk(-4),
      b = chunk(0);
    return { w, body, a, b };
  }

  for (const broadphase of ['sweep', 'tree'] as const) {
    it(
      'matches the native ' + dims + 'D box crossing after boundary edits on ' + broadphase,
      () => {
        const { w, a, b } = chunks(broadphase);
        combineVoxelStates(w, a, b, v(4, 0));
        setVoxel(w, a, v(3, 3, 2), false);
        setVoxel(w, a, v(3, 3, 2), true);
        const moving = addBody(w, {
          type: 'dynamic',
          position: v(-1.25, 0.25),
          linearVelocity: v(2, 0),
        });
        addCollider(w, moving, { shape: cube, density: 1, friction: 0 });
        let nx = 0,
          minY = Infinity;
        for (let i = 0; i < 60; i++) {
          step(w, 1 / 60, {
            preSolve: (m) => {
              nx = Math.max(nx, Math.abs(m.normal[0]));
            },
          });
          minY = Math.min(minY, getPosition(w, moving)[1]!);
        }
        expect(nx).toBeCloseTo(ref.seam.maxNormalX, 6);
        expect(minY).toBeCloseTo(ref.seam.minY, 3);
        for (let k = 0; k < dims; k++) {
          expect(Math.abs(getPosition(w, moving)[k]! - ref.seam.position[k]!)).toBeLessThan(1e-4);
          expect(getLinearVelocity(w, moving)[k]).toBeCloseTo(ref.seam.velocity[k]!, 4);
        }
      }
    );
  }

  it(
    'keeps a frictionless ' + dims + 'D ball moving horizontally across a restored boundary',
    () => {
      const { w, a, b } = chunks();
      combineVoxelStates(w, a, b);
      setVoxel(w, a, v(3, 3, 2), false);
      setVoxel(w, a, v(3, 3, 2), true);
      const moving = addBody(w, {
        type: 'dynamic',
        position: v(-1.25, 0.25),
        linearVelocity: v(2, 0),
      });
      addCollider(w, moving, { shape: ball, density: 1, friction: 0 });
      for (let i = 0; i < 60; i++) {
        step(w, 1 / 60);
        expect(getPosition(w, moving)[1]).toBeCloseTo(0.25, 6);
        expect(getLinearVelocity(w, moving)[0]).toBeCloseTo(2, 6);
      }
      expect(getPosition(w, moving)[0]).toBeCloseTo(0.75, 6);
    }
  );

  it('filters only covered ' + dims + 'D edges and propagates changes in both directions', () => {
    const { w, body, a, b } = chunks();
    const moving = addBody(w, { type: 'dynamic', position: v(-0.05, 0.23) });
    addCollider(w, moving, { shape: ball, density: 1 });
    expect(findContacts(w)).toHaveLength(2);
    combineVoxelStates(w, a, b);
    const contacts = () => findContacts(w).map((m) => m.normal);
    const vertical = () => {
      const ns = contacts();
      expect(ns).toHaveLength(1);
      for (const [i, x] of ns[0]!.entries()) expect(x).toBeCloseTo(i === 1 ? 1 : 0, 10);
    };
    vertical();
    expect(
      shapeCast(w, ball, v(-0.4, 0.23), v(0.8, 0), { slide: true, excludeBody: moving })
    ).toBeUndefined();
    const saved = snapshot(w);
    const run = () => {
      setVoxel(w, a, v(3, 3, 2), false);
      expect(contacts()).toHaveLength(1);
      expect(contacts()[0]![0]!).toBeLessThan(-0.1);
      setVoxel(w, a, v(3, 3, 2), true);
      setPosition(w, moving, v(0.05, 0.23));
      vertical();
      setVoxel(w, b, v(0, 3, 2), false);
      expect(contacts()[0]![0]!).toBeGreaterThan(0.1);
      setVoxel(w, b, v(0, 3, 2), true);
      vertical();
      separateVoxelStates(w, a, b);
      expect(contacts()).toHaveLength(2);
      combineVoxelStates(w, a, b);
      removeVoxelGrid(w, b);
      expect(contacts()[0]![0]!).toBeGreaterThan(0.1);
      expect(getBodyVoxelGrids(w, body)).toEqual([a]);
      expect(getVoxelGrid(w, a)!.neighbors).toEqual([]);
      return checksum(w);
    };
    const after = run();
    restore(w, saved);
    expect(run()).toBe(after);
  });

  it('retains partial faces and detects fast ' + dims + 'D impacts after a sparse edit', () => {
    const w = createWorld({ dims, gravity: corner, solver: { broadphase: 'tree' } });
    const floor = addBody(w, { type: 'static' });
    const grid = addVoxelGrid(w, floor, [v(0, -2), v(0, -1), v(1, -1)], unit, {
      origin: v(0, 0, -0.5),
    });
    expect(getVoxelColliders(w, grid)).toHaveLength(2);
    const moving = addBody(w, { type: 'dynamic', position: v(0.95, 0.23) });
    addCollider(w, moving, { shape: ball, density: 1 });
    expect(findContacts(w)).toHaveLength(1);
    expect(findContacts(w)[0]!.normal[1]).toBeCloseTo(1, 8);
    setPosition(w, moving, v(1.15, -1.5));
    expect(findContacts(w)).toHaveLength(1);
    expect(findContacts(w)[0]!.normal[0]).toBeCloseTo(1, 8);
    removeBody(w, moving);
    const b = addBody(w, { type: 'dynamic', position: v(1.5, 2), linearVelocity: v(0, -120) });
    addCollider(w, b, { shape: ball, density: 1 });
    setVoxel(w, grid, v(1, -1), false);
    const saved = snapshot(w);
    expect(stepContinuous(w, 1 / 30)).toBe(1);
    expect(getPosition(w, b)[1]).toBeCloseTo(-2, 7);
    restore(w, saved);
    setVoxel(w, grid, v(1, -1), true);
    expect(stepContinuous(w, 1 / 30)).toBe(2);
    expect(getPosition(w, b)[1]).toBeCloseTo(0.25, 6);
  });

  it(
    'edits balanced ' + dims + 'D dynamic grids atomically and preserves explicit mass on opt-out',
    () => {
      const w = createWorld({ dims });
      const b = addBody(w, { type: 'dynamic' });
      const grid = addVoxelGrid(w, b, [v(-1, 0), corner], size, {
        origin: v(0, -0.5, -0.75),
        density: 3,
      });
      expect(getMass(w, b)).toBe(ref.start.mass);
      const saved = checksum(w);
      expect(() => setVoxel(w, grid, corner, false)).toThrow(/centre of mass/);
      expect(checksum(w)).toBe(saved);
      setVoxels(w, grid, [
        { cell: v(-2, 0), filled: true },
        { cell: v(1, 0), filled: true },
      ]);
      expect(getMass(w, b)).toBe(2 * ref.start.mass);
      setVoxelGridSettings(w, grid, { density: 1.5 });
      expect(getMass(w, b)).toBe(ref.start.mass);
      setVoxels(w, grid, [
        { cell: v(-1, 0), filled: false },
        { cell: corner, filled: false },
      ]);
      expect(getMass(w, b)).toBe(ref.start.mass / 2);
      expect(getVoxelColliders(w, grid)).toHaveLength(2);
      const explicit = addBody(w, { type: 'dynamic', mass: 7 });
      const id = addVoxelGrid(w, explicit, [], unit, { contributesMass: false });
      setVoxel(w, id, v(7, -3, 2), true);
      expect(getMass(w, explicit)).toBe(7);
      setVoxel(w, id, v(7, -3, 2), false);
      expect(getVoxelColliders(w, id)).toEqual([]);
      expect(getMass(w, explicit)).toBe(7);
      removeBody(w, b);
      expect(getVoxelGrid(w, grid)).toBeUndefined();
      expect(() => setVoxel(w, grid, corner, true)).toThrow(/live/);
    }
  );

  it('combines adjacent ' + dims + 'D contacts identically in serial and parallel', async () => {
    const { w, a, b } = chunks();
    combineVoxelStates(w, a, b);
    for (const x of [-0.05, -1.5, 0.9]) {
      addCollider(w, addBody(w, { type: 'dynamic', position: v(x, 0.23) }), {
        shape: ball,
        density: 1,
      });
    }
    const serial = structuredClone(w);
    const parallel = createParallelStepper([worker(), worker()], { minPairs: 1 });
    step(serial, 0.01);
    const report = await parallel(w, 0.01);
    expect(report.collisionJobs).toBe(2);
    expect(checksum(w)).toEqual(checksum(serial));
    for (const world of [w, serial]) setVoxel(world, a, v(3, 3, 2), false);
    step(serial, 0.01);
    await parallel(w, 0.01);
    expect(checksum(w)).toEqual(checksum(serial));
  });
}

function worker(): SolverWorker {
  const listeners = new Set<(e: { data: unknown }) => void>();
  return {
    postMessage(job) {
      const data = runPhysicsJob(structuredClone(job));
      for (const fn of listeners) fn({ data });
    },
    addEventListener(_, fn) {
      listeners.add(fn);
    },
    removeEventListener(_, fn) {
      listeners.delete(fn);
    },
  };
}

it('validates empty grids, links, batch edits and owned-handle restrictions before modifying the world', () => {
  const w = createWorld({ dims: 2 });
  const body = addBody(w, { type: 'static' });
  const cell = [0, 0],
    size = [1, 1];
  const a = addVoxelGrid(w, body, [cell], size);
  const b = addVoxelGrid(w, body, [cell], size, { origin: [1, 0] });
  const wrong = addVoxelGrid(w, body, [cell], size, { origin: [0.1, 0] });
  const alien = addVoxelGrid(w, addBody(w, { type: 'static' }), [cell], size);
  const h = getVoxelColliders(w, a)[0]!;
  const saved = snapshot(w);
  const fail = (run: () => unknown) => {
    expect(run).toThrow();
    expect(snapshot(w)).toEqual(saved);
  };
  fail(() => addVoxelGrid(w, body, [], size, { friction: -1 }));
  fail(() => addVoxelGrid(w, body, [cell], [1, 0]));
  fail(() => addVoxelGrid(w, body, new Int32Array(3), size));
  fail(() => addVoxelGrid(w, body, new Float64Array([0, NaN]), size));
  fail(() => setVoxel(w, a, [1.2, 0], true));
  fail(() => setVoxel(w, a, [2 ** 31, 0], true));
  fail(() =>
    setVoxels(w, a, [
      { cell, filled: false },
      { cell: [1], filled: true },
    ])
  );
  fail(() => combineVoxelStates(w, a, b, [2, 0]));
  fail(() => combineVoxelStates(w, a, wrong));
  fail(() => combineVoxelStates(w, a, alien));
  fail(() => combineVoxelStates(w, a, a));
  fail(() => removeCollider(w, h));
  fail(() => setColliderShape(w, h, { type: 'circle', radius: 1 }));
  fail(() => setColliderMaterial(w, h, { friction: 0.1 }));
  fail(() => setDensity(w, h, 0.1));
  combineVoxelStates(w, a, b);
  const linked = snapshot(w);
  expect(() => setVoxel(w, a, [1, 0], true)).toThrow(/overlap/);
  expect(() => setVoxelGridSettings(w, a, { enabled: false })).toThrow(/matching/);
  expect(snapshot(w)).toEqual(linked);
  removeBody(w, body);
  expect(getVoxelGrid(w, a)).toBeUndefined();
  expect(getVoxelGrid(w, b)).toBeUndefined();
  expect(getCollider(w, h)).toBeUndefined();
  expect(getVoxelGrid(w, alien)).toBeDefined();
});

it('wakes new and previous supports and retires cached impulses on editing occupancy', () => {
  const w = createWorld({
    dims: 2,
    gravity: [0, -10],
    solver: { broadphase: 'tree', recycleContacts: true },
  });
  const plane = addVoxelGrid(w, addBody(w, { type: 'static' }), [], [1, 1], { contactSkin: 0.05 });
  const body = addBody(w, { type: 'dynamic', position: [0.5, 0.3] });
  addCollider(w, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
  sleepBody(w, body);
  setVoxel(w, plane, [0, -1], true);
  expect(isSleeping(w, body)).toBe(false);
  step(w, 0.01);
  expect(w.solver.cache.size).toBe(1);
  expect(w.solver.manifolds?.size).toBe(1);
  expect(drainEvents(w).map((e) => e.type)).toContain('contactBegin');
  sleepBody(w, body);
  setVoxel(w, plane, [0, -1], false);
  expect(isSleeping(w, body)).toBe(false);
  expect(w.solver.cache.size).toBe(0);
  expect(w.solver.manifolds?.size).toBe(0);
  step(w, 0.01);
  expect(drainEvents(w).map((e) => e.type)).toContain('contactEnd');
  setVoxelGridSettings(w, plane, { sensor: true });
  setVoxel(w, plane, [0, -1], true);
  expect(findContacts(w)).toHaveLength(0);
  setPosition(w, body, [0.5, 0.1]);
  step(w, 0.01);
  expect(drainEvents(w).map((e) => e.type)).toContain('sensorBegin');
});

it('keeps rotated internal faces out of sliding contacts while retaining overlap and sensor volume', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const floor = addBody(w, { type: 'static', position: [8, 10], rotation: [Math.PI / 2] });
  const grid = addVoxelGrid(
    w,
    floor,
    [
      [0, -2],
      [0, -1],
      [1, -1],
    ],
    [1, 1]
  );
  const p = [7.77, 10.95];
  const ball = { type: 'circle', radius: 0.25 } as const;
  expect(overlap(w, ball, p)).toHaveLength(2);
  const b = addBody(w, { type: 'dynamic', position: p });
  addCollider(w, b, { shape: ball, density: 1 });
  expect(findContacts(w)).toHaveLength(1);
  expect(findContacts(w)[0]!.normal[0]).toBeCloseTo(-1, 8);
  setVoxelGridSettings(w, grid, { sensor: true });
  expect(findContacts(w)).toHaveLength(2);
});

it('covers each occupied cell exactly once when packing and editing an irregular sparse volume', () => {
  const w = createWorld({ dims: 3 });
  const fixed = addBody(w, { type: 'static' });
  const all: number[][] = [];
  for (let x = -4; x < 5; x++)
    for (let y = -3; y < 4; y++) for (let z = -2; z < 3; z++) all.push([x, y, z]);
  const occupied = all.filter(([x, y, z]) => (x! * y! + z! + x!) % 3 !== 0);
  const grid = addVoxelGrid(w, fixed, occupied, [1, 1, 1]);
  const verify = (expected: number[][]) => {
    const index = createQueryIndex(w);
    const keys = new Set(expected.map((p) => p.join(',')));
    let volume = 0;
    for (const h of getVoxelColliders(w, grid)) volume += getCollider(w, h)!.mass;
    expect(volume).toBe(expected.length);
    for (const p of all) {
      const center = p.map((x) => x + 0.5);
      expect(index.pointQuery(center)).toHaveLength(keys.has(p.join(',')) ? 1 : 0);
    }
  };
  verify(occupied);
  setVoxels(
    w,
    grid,
    all.map((cell) => ({ cell, filled: !occupied.includes(cell) }))
  );
  verify(all.filter((cell) => !occupied.includes(cell)));
});
