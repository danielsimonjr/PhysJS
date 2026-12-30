import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  addVoxelGrid,
  checksum,
  combineVoxelStates,
  createParallelStepper,
  createQueryIndex,
  createWasmStepper,
  createWorld,
  findContacts,
  getCollider,
  getLinearVelocity,
  getMass,
  getPosition,
  getScenarioVoxelGrid,
  getVoxelColliders,
  getVoxelGrid,
  loadScenario,
  overlap,
  removeBody,
  restore,
  restoreScenario,
  runPhysicsJob,
  separateVoxelStates,
  serializeScenario,
  setBodyEnabled,
  setBodyType,
  setPosition,
  setLinearVelocity,
  setRotation,
  setVoxel,
  setVoxelGridSettings,
  shapeCast,
  snapshot,
  snapshotScenario,
  step,
  stepContinuous,
  type ShapeDescriptor,
  type SolverWorker,
} from '../src/index';
import native from './fixtures/rapier-voxel-owners.json';

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const unit = v(1, 1, 1),
    zero = v(0, 0);
  const ball: ShapeDescriptor = { type: dims === 2 ? 'circle' : 'sphere', radius: 0.25 };
  const cube: ShapeDescriptor = {
    type: dims === 2 ? 'rectangle' : 'box',
    halfExtents: v(0.25, 0.25, 0.25),
  };
  const rotation = dims === 2 ? [Math.PI / 2] : [Math.SQRT1_2, 0, 0, Math.SQRT1_2];

  for (const sample of native.filter((r) => r.dims === dims)) {
    const { speed, version } = sample;
    for (const shape of [cube, ball])
      it(
        (shape === cube
          ? 'matches separate Rapier ' + version + ' chunks'
          : 'preserves frictionless ball motion') +
          ' in ' +
          dims +
          'D with ground speed ' +
          speed,
        () => {
          const w = createWorld({
            dims,
            gravity: v(0, -10),
            solver: { broadphase: speed ? 'tree' : 'sweep', recycleContacts: true },
          });
          const cells: number[][] = [];
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 4; j++)
              for (let k = 0; k < (dims === 3 ? 5 : 1); k++) cells.push(v(i, j, k));
          const chunk = (x: number) => {
            const owner = addBody(w, {
              type: speed ? 'kinematic-velocity' : 'static',
              position: v(x, -4, -2.5),
              ...(speed && { linearVelocity: v(speed, 0) }),
            });
            return addVoxelGrid(w, owner, cells, unit, { friction: 0 });
          };
          const a = chunk(-4),
            b = chunk(0);
          combineVoxelStates(w, a, b, v(4, 0));
          for (const filled of [false, true]) setVoxel(w, a, v(3, 3, 2), filled);
          const moving = addBody(w, {
            type: 'dynamic',
            position: v(-1.25, 0.25),
            linearVelocity: v(2 + speed, 0),
          });
          addCollider(w, moving, { shape, density: 1, friction: 0 });
          for (let i = 1; i <= 60; i++) {
            step(w, 1 / 60);
            const p = getPosition(w, moving),
              u = getLinearVelocity(w, moving);
            const row = sample.samples.find((r) => r[0] === i);
            if (shape === cube && row) {
              expect(Math.abs(p[0]! - row[1]!)).toBeLessThan(1e-5);
              expect(Math.abs(p[1]! - row[2]!)).toBeLessThan(0.0004);
              expect(Math.abs(u[0]! - row[3]!)).toBeLessThan(1e-5);
              expect(Math.abs(u[1]! - row[4]!)).toBeLessThan(0.00005);
            } else if (shape === ball) {
              expect(p[0]).toBeCloseTo(-1.25 + ((2 + speed) * i) / 60, 6);
              expect(p[1]).toBeCloseTo(0.25, 6);
              expect(u[0]).toBeCloseTo(2 + speed, 6);
            }
          }
        }
      );
  }

  function pair() {
    const w = createWorld({
      dims,
      gravity: zero,
      solver: { broadphase: 'tree', recycleContacts: true },
    });
    const left = addBody(w, { type: 'static', position: v(-1, 0) });
    const right = addBody(w, { type: 'static' });
    const attach = (owner: typeof left) =>
      addVoxelGrid(w, owner, [v(0, -1)], unit, { origin: v(0, 0, -0.5) });
    const a = attach(left),
      b = attach(right);
    const moving = addBody(w, { type: 'dynamic', position: v(-0.05, 0.23) });
    addCollider(w, moving, { shape: ball, density: 1 });
    return { w, left, right, attach, a, b, moving };
  }
  it(
    'resolves moving ' + dims + 'D voxel links from snapshots without empty face lists',
    async () => {
      const { w, left, right, a, b, moving } = pair();
      setPosition(w, left, v(-2, 0));
      combineVoxelStates(w, a, b);
      // The original format-one publisher omitted adjacent when the rest
      // lattice left a gap, even though both grids stored the reciprocal link.
      // Verified byte-for-byte against the older writer (2D ec5f9e4e, 3D c64161ce).
      for (const [h, c] of w.colliders.byHandle) {
        if (!c.voxel) continue;
        expect(c.voxel.adjacent).toEqual([]);
        const { adjacent: _empty, ...voxel } = c.voxel;
        w.colliders.byHandle.set(h, { ...c, voxel });
      }
      const legacy = snapshot(w);
      restore(w, legacy);
      expect(snapshot(w)).toEqual(legacy);
      const cast = [ball, v(-0.4, 0.23), v(0.8, 0), { slide: true, excludeBody: moving }] as const;
      expect(shapeCast(w, ...cast)).toBeDefined();
      setPosition(w, left, v(-1, 0));
      expect(shapeCast(w, ...cast)).toBeUndefined();
      expect(createQueryIndex(w).shapeCast(...cast)).toBeUndefined();
      const contacts = findContacts(w);
      expect(contacts).toHaveLength(1);
      expect(contacts[0]!.normal[0]).toBeCloseTo(0, 10);

      const serial = structuredClone(w);
      step(serial, 0.01);
      const parallel = createParallelStepper([worker(), worker()], { minPairs: 1 });
      const report = await parallel(w, 0.01);
      expect(report.collisionJobs).toBe(2);
      expect(checksum(w)).toBe(checksum(serial));
      expect(w.solver.manifolds?.size ?? 0).toBe(0);

      for (const advance of [step, createWasmStepper()]) {
        restore(w, legacy);
        for (const owner of [left, right]) {
          setBodyType(w, owner, 'kinematic-velocity');
          setLinearVelocity(w, owner, v(5, 0));
        }
        setPosition(w, left, v(-1, 0));
        setPosition(w, moving, v(-0.4, 0.25));
        setLinearVelocity(w, moving, v(85, 0));
        expect(stepContinuous(w, 0.01, { advance })).toBe(1);
        expect(getPosition(w, moving)[0]).toBeCloseTo(0.45, 7);
      }
    }
  );
  it('sweeps over a covered ' + dims + 'D seam and detects the exposed edge', () => {
    const { w, left, a, b, moving } = pair();
    combineVoxelStates(w, a, b);
    setPosition(w, moving, v(-0.4, 0.25));
    setLinearVelocity(w, moving, v(80, 0));
    expect(stepContinuous(w, 0.01)).toBe(1);
    expect(getPosition(w, moving)[0]).toBeCloseTo(0.4, 7);
    setBodyEnabled(w, left, false);
    setPosition(w, moving, v(-0.4, 0.23));
    expect(stepContinuous(w, 0.01)).toBeGreaterThan(1);
    expect(getLinearVelocity(w, moving)[0]).toBeLessThan(80);
    expect(getLinearVelocity(w, moving)[1]).toBeGreaterThan(0);
  });

  it('exposes a ' + dims + 'D face on pose changes, filtering, disabling or owner deletion', () => {
    const { w, left, right, a, b, moving } = pair();
    const vertical = () => {
      const hits = findContacts(w);
      expect(hits).toHaveLength(1);
      expect(hits[0]!.normal[1]).toBeCloseTo(hits[0]!.bodyA === left ? 1 : -1, 8);
    };
    const opts = { slide: true, excludeBody: moving };
    const args = [ball, v(-0.4, 0.23), v(0.8, 0)] as const;
    const handle = getVoxelColliders(w, b)[0]!;
    const exposed = () => {
      expect(findContacts(w).some((m) => m.normal[0] < -0.1)).toBe(true);
      expect(shapeCast(w, ...args, opts)?.collider).toBe(handle);
    };
    expect(findContacts(w)).toHaveLength(2);
    combineVoxelStates(w, a, b);
    vertical();
    expect(overlap(w, ball, v(-0.05, 0.23), undefined, opts)).toHaveLength(2);
    const index = createQueryIndex(w);
    expect(index.shapeCast(...args, opts)).toBeUndefined();
    const filter = { ...opts, excludeCollider: getVoxelColliders(w, a)[0]! };
    expect(shapeCast(w, ...args, filter)?.collider).toBe(handle);
    expect(index.shapeCast(...args, filter)?.collider).toBe(handle);
    expect(
      shapeCast(w, ...args, { ...opts, predicate: (_, c) => c.body === right })?.collider
    ).toBe(handle);
    setBodyEnabled(w, left, false);
    exposed();
    expect(index.shapeCast(...args, opts)).toBeUndefined();
    index.refresh();
    expect(index.shapeCast(...args, opts)?.collider).toBe(handle);
    setBodyEnabled(w, left, true);
    vertical();
    setPosition(w, left, v(-2, 0));
    exposed();
    setVoxel(w, a, v(0, -1), false);
    setVoxel(w, a, v(0, -1), true);
    exposed();
    setPosition(w, left, v(-1, 0));
    vertical();
    setRotation(w, left, rotation);
    exposed();
    setRotation(w, left, dims === 2 ? [0] : [1, 0, 0, 0]);
    vertical();
    setVoxel(w, a, v(0, -1), false);
    exposed();
    setVoxel(w, a, v(0, -1), true);
    vertical();
    removeBody(w, left);
    addBody(w, { type: 'static', position: v(-1, 0) });
    exposed();
    expect(getVoxelGrid(w, b)!.neighbors).toEqual([]);
    expect(getVoxelGrid(w, b)!.neighborShifts).toBeUndefined();
    expect(getCollider(w, handle)!.voxel?.adjacent).toBeUndefined();
  });
  it(
    'validates rotated ' + dims + 'D lattices before linking and accepts opposite quaternion signs',
    () => {
      const { w, left, right, a, b, moving } = pair();
      setRotation(w, left, rotation);
      const old = checksum(w);
      expect(() => combineVoxelStates(w, a, b)).toThrow(/axes/);
      expect(checksum(w)).toBe(old);
      setRotation(w, right, dims === 2 ? rotation : rotation.map((x) => -x));
      setPosition(w, left, v(0, -1.1));
      expect(() => combineVoxelStates(w, a, b)).toThrow(/whole/);
      setPosition(w, left, v(0, -1));
      expect(() => combineVoxelStates(w, a, b, v(0, 1))).toThrow(/shift/);
      setPosition(w, moving, v(-0.23, -0.05));
      combineVoxelStates(w, a, b, v(1, 0));
      expect(findContacts(w)).toHaveLength(1);
      expect(findContacts(w)[0]!.normal[0]).toBeCloseTo(-1, 8);
      separateVoxelStates(w, b, a);
      expect(findContacts(w)).toHaveLength(2);
    }
  );
  it('keeps ' + dims + 'D mass, owner contacts and failed edits independent', () => {
    const w = createWorld({ dims, gravity: zero });
    const left = addBody(w, { type: 'dynamic' }),
      right = addBody(w, { type: 'dynamic', position: v(1, 0) });
    const attach = (owner: typeof left, density: number) =>
      addVoxelGrid(w, owner, [zero], unit, { origin: v(-0.5, -0.5, -0.5), density });
    const a = attach(left, 2),
      b = attach(right, 3);
    combineVoxelStates(w, a, b);
    expect(findContacts(w)).toHaveLength(1);
    expect(getMass(w, left)).toBe(2);
    expect(getMass(w, right)).toBe(3);
    setVoxelGridSettings(w, b, { density: 4 });
    expect(getMass(w, left)).toBe(2);
    expect(getMass(w, right)).toBe(4);
    const old = checksum(w);
    expect(() => setVoxel(w, a, v(-1, 0), true)).toThrow(/centre of mass/);
    expect(() => setVoxel(w, a, v(1, 0), true)).toThrow(/overlap/);
    expect(checksum(w)).toBe(old);
  });
  it(
    'rebuilds ' + dims + 'D second neighbors after repacking and preserves worker results',
    async () => {
      const { w, attach, a, b, right } = pair();
      const third = addBody(w, { type: 'static', position: v(1, 0) });
      const c = attach(third);
      combineVoxelStates(w, a, b);
      combineVoxelStates(w, b, c);
      setVoxel(w, a, v(-1, -1), true);
      const mover = addBody(w, { type: 'dynamic', position: v(1.05, 0.23) });
      addCollider(w, mover, { shape: ball, density: 1 });
      expect(findContacts(w)).toHaveLength(2);
      const serial = structuredClone(w);
      const parallel = createParallelStepper([worker(), worker()], { minPairs: 1 });
      step(serial, 0.01);
      const report = await parallel(w, 0.01);
      expect(report.collisionJobs).toBe(2);
      expect(checksum(w)).toBe(checksum(serial));
      removeBody(w, right);
      for (const id of [a, c]) expect(getVoxelGrid(w, id)!.neighbors).toEqual([]);
    }
  );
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

it('round trips live terrain links through YAML, JSON and checkpoint replay on both steppers', () => {
  const source = readFileSync(
    new URL('../../examples/voxel-terrain.yaml', import.meta.url),
    'utf8'
  );
  const scene = loadScenario(source, 'yaml');
  const replay = loadScenario(serializeScenario(scene.scenario));
  expect(checksum(replay.world)).toBe(checksum(scene.world));
  const east = getScenarioVoxelGrid(scene, 'east', 'ground'),
    west = getScenarioVoxelGrid(scene, 'west', 'ground');
  expect(getVoxelGrid(scene.world, east)!.neighborShifts?.get(west)).toEqual([-2, 0]);
  const slider = scene.bodies.get('slider')!;
  const wasm = createWasmStepper();
  for (let i = 0; i < 30; i++) step(scene.world, 1 / 60);
  const copy = restoreScenario(snapshotScenario(scene));
  for (let i = 0; i < 30; i++) {
    step(scene.world, 1 / 60);
    wasm(copy.world, 1 / 60);
  }
  expect(checksum(scene.world)).toBe(checksum(copy.world));
  expect(getPosition(copy.world, slider)[0]).toBeCloseTo(1.75, 6);
  expect(getPosition(copy.world, slider)[1]).toBeCloseTo(0.25, 6);
  const damaged = restoreScenario(snapshotScenario(copy));
  const collider = getVoxelColliders(damaged.world, east)[0]!;
  const record = damaged.world.colliders.byHandle.get(collider)!;
  damaged.world.colliders.byHandle.set(collider, {
    ...record,
    voxel: { ...record.voxel!, adjacent: [] },
  });
  expect(() => snapshotScenario(damaged)).toThrow(/voxel face/);
  for (const change of ['gridB: missing', 'gridB: ground, extra: true', 'gridB: ground, shiftX: 2'])
    expect(() => loadScenario(source.replace('gridB: ground', change), 'yaml')).toThrow();
  expect(() => loadScenario(source.replace('shift: [2, 0]', 'shift: [3, 0]'), 'yaml')).toThrow();
});
