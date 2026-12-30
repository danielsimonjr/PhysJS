import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  ActiveCollisionTypes,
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
  getBodyOriginPose,
  getLinearVelocity,
  getMass,
  getPosition,
  getScenarioVoxelGrid,
  getVoxelColliders,
  getVoxelGrid,
  linkVoxelSurfaces,
  loadScenario,
  removeBody,
  removeVoxelGrid,
  restore,
  restoreScenario,
  runPhysicsJob,
  separateVoxelStates,
  serializeScenario,
  setAxisLocks,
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
import native from './fixtures/rapier-voxel-surfaces.json';

const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const zero = v(0, 0),
    unit = v(1, 1, 1);
  const quarterTurn = dims === 2 ? [Math.PI / 2] : [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
  const ball: ShapeDescriptor = { type: dims === 2 ? 'circle' : 'sphere', radius: 0.25 };
  function track(turn = true, move = false) {
    const w = createWorld({
      dims,
      gravity: move ? zero : v(0, -10),
      solver: { recycleContacts: true, broadphase: turn ? 'tree' : 'sweep' },
    });
    const body = move
      ? { type: 'kinematic-velocity' as const, linearVelocity: v(5, 0) }
      : { type: 'static' as const };
    const left = addBody(w, {
      ...body,
      position: v(turn ? 0 : -3, -1.25, -1.25),
      ...(turn && { rotation: quarterTurn }),
    });
    const right = addBody(w, { ...body, position: v(0, -1, -1) });
    const a = addVoxelGrid(w, left, [zero], turn ? v(1.25, 3, 2.5) : v(3, 1.25, 2.5), {
      friction: 0,
    });
    const b = addVoxelGrid(w, right, [zero], v(3, 1, 2), { friction: 0 });
    linkVoxelSurfaces(w, a, b);
    return { w, left, right, a, b };
  }
  const samples = (kind: string) =>
    native.traces.find((r) => r.dims === dims && r.kind === kind)!.samples;
  for (const turn of [false, true]) {
    const kind = turn ? 'quarterTurn' : 'fractional';
    it(
      'crosses a ' +
        kind +
        ' seam in ' +
        dims +
        'D like an equivalent continuous Rapier voxel floor',
      () => {
        // Uncoupled chunks with unequal pitches stop the Rapier slider.
        expect(samples(kind).at(-1)![1]).toBeCloseTo(-0.25, 6);
        const references = [samples('lattice'), samples('single')];
        let end: string | undefined;
        for (const [run, advance] of steppers.entries()) {
          const { w } = track(turn);
          const moving = addBody(w, {
            type: 'dynamic',
            position: v(-0.75, 0.25),
            linearVelocity: v(2, 0),
          });
          addCollider(w, moving, {
            shape: { type: dims === 2 ? 'rectangle' : 'box', halfExtents: v(0.25, 0.25, 0.25) },
            friction: 0,
            density: 1,
          });
          setAxisLocks(w, moving, { rotation: true });
          for (let i = 1; i <= 45; i++) {
            if (run && i === 16) restore(w, snapshot(w));
            advance(w, 1 / 60);
            if (i % 5) continue;
            const [x, y] = getPosition(w, moving),
              [vx, vy] = getLinearVelocity(w, moving);
            for (const series of references) {
              const row = series[i / 5 - 1]!;
              expect(row[0]).toBe(i);
              for (const [j, value] of [x, y, vx, vy].entries())
                expect(Math.abs(value! - row[j + 1]!)).toBeLessThan(j === 1 ? 4e-5 : 1e-6);
            }
          }
          end ??= checksum(w);
          expect(checksum(w)).toBe(end);
        }
      },
      60000
    );
  }

  it(
    'matches the ' +
      dims +
      'D covered region measured by Rapier casts on an independently turned voxel',
    () => {
      const w = createWorld({ dims, gravity: zero });
      const rotation =
        dims === 2 ? quarterTurn : [Math.cos(Math.PI / 8), Math.sin(Math.PI / 8), 0, 0];
      const left = addBody(w, {
        type: 'static',
        position: dims === 2 ? [0, -0.3] : [-1, 0, -Math.SQRT1_2],
        rotation,
      });
      const right = addBody(w, { type: 'static', position: v(0, -0.5, -0.5) });
      const a = addVoxelGrid(w, left, [zero], v(dims === 2 ? 0.6 : 1, 1, 1));
      const b = addVoxelGrid(w, right, [zero], unit);
      linkVoxelSurfaces(w, a, b);
      const moving = addBody(w, { type: 'dynamic' });
      const probe = { ...ball, radius: 0.025 };
      addCollider(w, moving, { shape: probe, density: 1 });
      for (const [y, z, toi] of samples('footprint')) {
        // Isolate the left part for a native cast comparison. Then test
        // whether it covers the matching point on the right face.
        const cast = shapeCast(w, probe, v(0.5, y!, z!), v(-1, 0), {
          predicate: (_, c) => c.body === left,
        });
        if (toi === null) expect(cast).toBeUndefined();
        else expect(Math.abs(cast!.fraction - toi!)).toBeLessThan(2e-6);
        setPosition(w, moving, v(-0.02, y!, z!));
        const rightHit = findContacts(w).some((m) => m.bodyA === right || m.bodyB === right);
        expect(rightHit).toBe(toi === null);
      }
    }
  );

  it(
    'updates ' +
      dims +
      'D contact and filtered sweep coverage after motion, disabling and atomic edits',
    () => {
      const { w, left, right, a, b } = track();
      const moving = addBody(w, { type: 'dynamic', position: v(-0.05, 0.23) });
      addCollider(w, moving, { shape: ball, density: 1 });
      const opts = { slide: true, excludeBody: moving };
      const args = [ball, v(-0.4, 0.23), v(0.8, 0)] as const;
      const side = () => findContacts(w).some((m) => Math.abs(m.normal[0]) > 0.1);
      const index = createQueryIndex(w);
      expect(side()).toBe(false);
      expect(index.shapeCast(...args, opts)).toBeUndefined();
      expect(
        index.shapeCast(...args, { ...opts, excludeCollider: getVoxelColliders(w, a)[0]! })?.body
      ).toBe(right);
      const origin = v(0, -1.25, -1.25);
      setPosition(w, left, v(-0.00001, -1.25, -1.25));
      expect(side()).toBe(true);
      expect(shapeCast(w, ...args, opts)?.body).toBe(right);
      expect(index.shapeCast(...args, opts)).toBeUndefined();
      index.refresh();
      expect(index.shapeCast(...args, opts)?.body).toBe(right);
      setPosition(w, left, origin);
      expect(side()).toBe(false);
      setRotation(w, left, dims === 2 ? [Math.PI] : [0, 0, 0, 1]);
      expect(side()).toBe(true);
      setRotation(w, left, quarterTurn);
      expect(side()).toBe(false);
      setBodyEnabled(w, left, false);
      expect(side()).toBe(true);
      setBodyEnabled(w, left, true);
      const prior = checksum(w);
      expect(() => setVoxel(w, a, v(0, -1), true)).toThrow(/overlap/);
      expect(() => setVoxelGridSettings(w, b, { sensor: true })).toThrow(/interaction/);
      expect(() => combineVoxelStates(w, a, b)).toThrow(/separate/);
      expect(checksum(w)).toBe(prior);
      setVoxel(w, a, zero, false);
      expect(side()).toBe(true);
      setVoxel(w, a, zero, true);
      expect(side()).toBe(false);
      separateVoxelStates(w, a, b);
      expect(side()).toBe(true);
      expect(() => combineVoxelStates(w, a, b)).toThrow(/size/);
      linkVoxelSurfaces(w, b, a);
      expect(side()).toBe(false);
      removeBody(w, left);
      expect(side()).toBe(true);
      expect(getVoxelGrid(w, b)!.neighbors).toEqual([]);
      expect(getVoxelGrid(w, b)!.surfaceNeighbors).toBeUndefined();
    }
  );

  it('keeps ' + dims + 'D coverage while two independently turned owners translate', () => {
    for (const advance of steppers) {
      const { w } = track(true, true);
      const moving = addBody(w, {
        type: 'dynamic',
        position: v(-0.4, 0.25),
        linearVelocity: v(85, 0),
      });
      addCollider(w, moving, { shape: ball, density: 1 });
      expect(stepContinuous(w, 0.01, { advance })).toBe(1);
      expect(getPosition(w, moving)[0]).toBeCloseTo(0.45, 7);
    }
  });
  for (const link of [combineVoxelStates, linkVoxelSurfaces]) {
    it(
      'keeps ' + dims + 'D contacts and CCD when the adjacent owner is filtered in ' + link.name,
      () => {
        const w = createWorld({ dims, gravity: zero });
        const settings = { activeCollisionTypes: ActiveCollisionTypes.DYNAMIC_FIXED };
        const left = addBody(w, { type: 'static', position: v(-1, -1, -0.5) });
        const right = addBody(w, { type: 'static', position: v(0, -1, -0.5) });
        const a = addVoxelGrid(w, left, [zero], unit, settings);
        const b = addVoxelGrid(w, right, [zero], unit, settings);
        link(w, a, b);
        const moving = addBody(w, { type: 'dynamic', position: v(-0.05, 0.23) });
        addCollider(w, moving, { shape: ball, density: 1, ...settings });
        const side = () => findContacts(w).some((m) => m.bodyA === right || m.bodyB === right);
        expect(side()).toBe(false);
        setBodyType(w, left, 'kinematic-velocity');
        expect(side()).toBe(true);
        setPosition(w, moving, v(-0.4, 0.23));
        setLinearVelocity(w, moving, v(80, 0));
        expect(stepContinuous(w, 0.01)).toBeGreaterThan(1);
        expect(getLinearVelocity(w, moving)[0]).toBeLessThan(80);
      }
    );
  }

  it('retains a ' + dims + 'D fractional seam on one body, alongside a strict lattice link', () => {
    const w = createWorld({ dims, gravity: zero });
    const body = addBody(w, { type: 'static' });
    const a = addVoxelGrid(w, body, [zero], unit, { origin: v(-1, -0.625, -0.5) });
    const b = addVoxelGrid(w, body, [zero], unit, { origin: v(0, -1, -0.5) });
    const c = addVoxelGrid(w, body, [zero], unit, { origin: v(0, 0, -0.5) });
    const mark = checksum(w);
    expect(() => combineVoxelStates(w, a, b)).toThrow(/whole cells/);
    expect(() => linkVoxelSurfaces(w, a, a)).toThrow();
    expect(checksum(w)).toBe(mark);
    linkVoxelSurfaces(w, a, b);
    combineVoxelStates(w, b, c);
    expect(() => linkVoxelSurfaces(w, b, c)).toThrow(/separate/);
    expect(getVoxelGrid(w, b)!.neighbors).toEqual([a, c]);
    removeVoxelGrid(w, c);
    const moving = addBody(w, { type: 'dynamic', position: v(-0.05, -0.25) });
    addCollider(w, moving, { shape: ball, density: 1 });
    const right = getVoxelColliders(w, b)[0]!;
    const hasRight = () =>
      findContacts(w).some((m) => m.colliderA === right || m.colliderB === right);
    expect(hasRight()).toBe(false);
    setPosition(w, moving, v(-0.05, -0.8));
    expect(hasRight()).toBe(true);
    removeVoxelGrid(w, a);
    expect(getVoxelGrid(w, b)!.neighbors).toEqual([]);
  });

  it(
    'retains external ' +
      dims +
      'D normals at zero-area edge touches and across a noncoplanar turn',
    () => {
      const w = createWorld({ dims, gravity: zero });
      const left = addBody(w, { type: 'static', position: v(-1, 0, -0.5) });
      const right = addBody(w, { type: 'static', position: v(0, -1, -0.5) });
      const a = addVoxelGrid(w, left, [zero], unit);
      const b = addVoxelGrid(w, right, [zero], unit);
      linkVoxelSurfaces(w, a, b);
      const moving = addBody(w, { type: 'dynamic', position: v(-0.05, 0.02) });
      addCollider(w, moving, { shape: ball, density: 1 });
      const side = () => findContacts(w).some((m) => m.bodyA === right || m.bodyB === right);
      expect(side()).toBe(true);
      setPosition(w, left, v(-1, -1, -0.5));
      expect(side()).toBe(false);
      setRotation(w, left, dims === 2 ? [1e-5] : [Math.cos(5e-6), 0, 0, Math.sin(5e-6)]);
      expect(side()).toBe(true);
      setRotation(w, left, dims === 2 ? [0] : [1, 0, 0, 0]);
      expect(side()).toBe(false);
    }
  );

  it(
    'preserves ' +
      dims +
      'D owner motion and original grid coordinates across principal frame edits',
    () => {
      const w = createWorld({ dims, gravity: zero });
      const left = addBody(w, {
        type: 'dynamic',
        massFrame: 'automatic',
        position: v(0, -1.25, -1.25),
        rotation: quarterTurn,
      });
      const right = addBody(w, { type: 'static', position: v(0, -1, -1) });
      const a = addVoxelGrid(w, left, [zero], v(1.25, 3, 2.5), { density: 2 });
      const b = addVoxelGrid(w, right, [zero], v(3, 1, 2));
      const before = getMass(w, left);
      linkVoxelSurfaces(w, a, b);
      const moving = addBody(w, { type: 'dynamic', position: v(-0.05, 0.23) });
      addCollider(w, moving, { shape: ball, density: 1 });
      const side = () =>
        findContacts(w).some(
          (m) =>
            (m.bodyA === right && m.bodyB === moving) || (m.bodyB === right && m.bodyA === moving)
        );
      expect(side()).toBe(false);
      expect(findContacts(w).some((m) => m.bodyA === left && m.bodyB === right)).toBe(true);
      setVoxel(w, a, v(-1, 1), true);
      expect(getMass(w, left)).toBeCloseTo(before * 2, 10);
      getBodyOriginPose(w, left).position.forEach((x, i) =>
        expect(x).toBeCloseTo(v(0, -1.25, -1.25)[i]!, 10)
      );
      expect(side()).toBe(false);
      setVoxel(w, a, zero, false);
      expect(side()).toBe(true);
    }
  );

  it('uses live ' + dims + 'D surface patches in structured-clone collision jobs', async () => {
    const { w } = track();
    const moving = addBody(w, { type: 'dynamic', position: v(-0.05, 0.23) });
    addCollider(w, moving, { shape: ball, density: 1 });
    const expected = structuredClone(w);
    step(expected, 0.01);
    const run = createParallelStepper([worker(), worker()], { minPairs: 1 });
    const report = await run(w, 0.01);
    expect(report.collisionJobs).toBe(2);
    expect(checksum(w)).toBe(checksum(expected));
    expect(w.solver.manifolds?.size ?? 0).toBe(0);
    expect(getLinearVelocity(w, moving)[0]).toBeCloseTo(0, 10);
  });
}

function worker(): SolverWorker {
  const listeners = new Set<(e: { data: unknown }) => void>();
  return {
    postMessage(job) {
      const data = structuredClone(runPhysicsJob(structuredClone(job)));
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

it('round trips surface ownership through YAML, JSON and checkpoints and rejects invalid links', () => {
  const source = readFileSync(
    new URL('../../examples/voxel-surfaces.yaml', import.meta.url),
    'utf8'
  );
  const scene = loadScenario(source, 'yaml');
  const duplicate = loadScenario(serializeScenario(scene.scenario));
  expect(checksum(duplicate.world)).toBe(checksum(scene.world));
  const a = getScenarioVoxelGrid(scene, 'west', 'deck');
  const b = getScenarioVoxelGrid(scene, 'east', 'deck');
  const left = getVoxelGrid(scene.world, a)!;
  expect(left.surfaceNeighbors).toEqual([b]);
  setVoxel(scene.world, a, [0, 0], false);
  const restored = restoreScenario(snapshotScenario(scene));
  expect(getVoxelColliders(restored.world, a)).toEqual([]);
  expect(getVoxelGrid(restored.world, a)!.surfaceNeighbors).toEqual([b]);
  setVoxel(restored.world, a, [0, 0], true);
  for (let i = 0; i < 45; i++) step(restored.world, 1 / 60);
  expect(getPosition(restored.world, restored.bodies.get('mover')!)[0]).toBeCloseTo(0.75, 7);
  for (const mode of ['shift: [0, 0], mode: surface', 'mode: unknown', 'mode: lattice'])
    expect(() => loadScenario(source.replace('mode: surface', mode), 'yaml')).toThrow();
  const grid = getVoxelGrid(scene.world, b)!;
  scene.world.colliders.voxels!.byHandle.set(b, { ...grid, surfaceNeighbors: [a, a] });
  expect(() => snapshotScenario(scene)).toThrow(/voxel surface link/);
});
