import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import {
  addBody,
  addCollider,
  addColliders,
  addChain,
  chain2d,
  createWorld,
  createWasmStepper,
  findContacts,
  drainEvents,
  step,
  setChainVertices,
  spliceChainVertices,
  removeChain,
  setColliderEnabled,
  getChain,
  getChainSegments,
  getCollider,
  setTerrainGeometry,
  setPosition,
  setRotation,
  getPosition,
  getLinearVelocity,
  checksum,
  snapshot,
  restore,
  createParallelStepper,
  runPhysicsJob,
  getScenarioChain,
  loadScenario,
  serializeScenario,
  snapshotScenario,
  restoreScenario,
  overlap,
  shapeCast,
  setSensor,
  setColliderContactSkin,
  type ContactManifold,
  type ShapeDescriptor,
  type SolverWorker,
} from '../src/index';

const captured = readFileSync(new URL('./fixtures/box2d-corners.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
const shapes: readonly ShapeDescriptor[] = [
  { type: 'circle', radius: 0.25 },
  { type: 'capsule2d', halfHeight: 0.14, radius: 0.11 },
  { type: 'rectangle', halfExtents: [0.23, 0.15] },
  { type: 'roundedRectangle', halfExtents: [0.17, 0.09], borderRadius: 0.06 },
  {
    type: 'polygon',
    vertices: [
      [-0.25, -0.1],
      [0.25, -0.1],
      [0, 0.2],
    ],
  },
];
const margin = 0.02,
  dt = 0.001;
const wasm = createWasmStepper();
const corner = [
  [-2, 0],
  [0, 0],
  [0, 2],
];
const policy = { cornerPolicy: 'box2d' } as const;
const v = (x: number, y: number) => [x, y];
function scene(row: readonly number[], reverse = false) {
  const [, kind, x, y, px, py, angle] = row;
  const w = createWorld({
    dims: 2,
    gravity: [0, 0],
    solver: {
      broadphase: reverse ? 'tree' : 'sweep',
      contactMargin: margin,
      cacheContactSimplices: true,
      recycleContacts: true,
    },
  });
  const base = addBody(w, { type: 'static' });
  const moving = addBody(w, { type: 'dynamic', position: v(px!, py!), rotation: [angle!] });
  const add = () => addCollider(w, moving, { shape: shapes[kind!]!, density: 1 });
  const first = reverse ? add() : undefined;
  const chain = addChain(
    w,
    base,
    [
      [-2, 0],
      [0, 0],
      [x!, y!],
    ],
    { ...policy, ghostBefore: [-4, 0], ghostAfter: [2 * x!, 2 * y!] }
  );
  const other = first ?? add();
  const handles = getChainSegments(w, chain);
  return { w, base, moving, chain, handles, other };
}

for (const reverse of [false, true])
  it(
    'reproduces Box2D 3.2.0 segment contacts and witnesses with the chain ' +
      (reverse ? 'second' : 'first'),
    () => {
      expect(captured).toHaveLength(325);
      const advance = reverse ? wasm : step;
      let pairs = 0,
        points = 0,
        dual = 0,
        degenerate = 0,
        distant = 0,
        speculative = 0;
      for (const row of captured) {
        const { w, moving, handles } = scene(row, reverse);
        const hits = findContacts(w, { margin });
        expect(hits.length).toBe(row[7]!);
        pairs += hits.length;
        if (hits.length === 2) dual++;
        for (const [i, handle] of handles.entries()) {
          const k = 9 + 9 * i;
          const n = row[k]!,
            nx = row[k + 1]!,
            ny = row[k + 2]!;
          const hit = hits.find((m) => (reverse ? m.colliderB : m.colliderA) === handle);
          expect(hit?.points.length ?? 0).toBe(n);
          if (!hit) continue;
          points += n;
          if (hit.points[0]!.depth < -margin) distant++;
          const expected = Array.from({ length: n }, (_, j) =>
            row.slice(k + 3 + j * 3, k + 6 + j * 3)
          );
          if (nx === 0 && ny === 0) {
            // Centre exactly on the segment. Keep the depth and use the
            // segment's right normal so a solver row still has a unit axis.
            degenerate++;
            expect(Math.hypot(...hit.normal)).toBeCloseTo(1, 12);
            expect(hit.points[0]!.depth).toBeCloseTo(-expected[0]![2]!, 6);
            continue;
          }
          const sign = reverse ? -1 : 1;
          expect(
            Math.hypot(hit.normal[0] - sign * nx, hit.normal[1] - sign * ny, hit.normal[2])
          ).toBeLessThan(2e-6);
          for (const p of hit.points) {
            const j = expected.findIndex(
              ([x, y, d]) => Math.hypot(x! - p.position[0], y! - p.position[1], d! + p.depth) < 2e-6
            );
            expect(j).toBeGreaterThanOrEqual(0);
            expected.splice(j, 1);
          }
        }
        const solved: ContactManifold[] = [];
        advance(w, dt, {
          preSolve: (m) => {
            solved.push(m);
          },
        });
        expect(solved).toEqual(hits);
        expect(
          [...getPosition(w, moving), ...getLinearVelocity(w, moving)].every(Number.isFinite)
        ).toBe(true);
        const begins = drainEvents(w).filter((e) => e.type === 'contactBegin').length;
        expect(begins).toBe(hits.filter((m) => m.points[0]!.depth >= 0).length);
        expect(row[8]!).toBe(hits.length);
        speculative += row[8]! - begins;
      }
      expect([pairs, points, dual, degenerate, distant]).toEqual([287, 507, 51, 2, 4]);
      expect(speculative).toBe(50);
    },
    60000
  );

it('edits ownership without replacing handles and rebuilds active pairs after a restart', () => {
  const { w, chain, handles, moving, other } = scene(captured[0]!);
  setSensor(w, other, true);
  const eventTypes = () => {
    step(w, dt);
    return drainEvents(w).map((e) => e.type);
  };
  expect(eventTypes()).toEqual(['sensorBegin', 'sensorBegin']);
  expect(w.solver.manifolds!.size).toBe(2);
  const initial = snapshot(w);
  const update = () => {
    setChainVertices(w, chain, corner, { cornerPolicy: 'unique' });
    expect(getChainSegments(w, chain)).toEqual(handles);
    expect(w.solver.manifolds?.size).toBe(0);
    expect(eventTypes()).toEqual(['sensorEnd']);
    setChainVertices(w, chain, corner, policy);
    expect(eventTypes()).toEqual(['sensorBegin']);
    spliceChainVertices(w, chain, 1, 0, [[-1, 0]]);
    expect(getChain(w, chain)?.cornerPolicy).toBe('box2d');
    expect(
      getChainSegments(w, chain).every((h) => getCollider(w, h)?.cornerPolicy === 'box2d')
    ).toBe(true);
    expect(findContacts(w)).toHaveLength(2);
    expect(eventTypes().sort()).toEqual(['sensorBegin', 'sensorEnd']);
    setPosition(w, moving, [0.25, -0.25]);
    expect(eventTypes()).toEqual(['sensorEnd', 'sensorEnd']);
    return checksum(w);
  };
  const result = update();
  restore(w, initial);
  expect(update()).toBe(result);
  const before = checksum(w);
  expect(() => setChainVertices(w, chain, corner, { cornerPolicy: 'unknown' as never })).toThrow(
    /cornerPolicy/
  );
  expect(checksum(w)).toBe(before);
});

it('keeps default contacts and geometric query ownership, including on independent terrain segments', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const base = addBody(w, { type: 'static' });
  const ball = shapes[0]!;
  const moving = addBody(w, { type: 'dynamic', position: [0.12, -0.16] });
  addCollider(w, moving, { shape: ball, density: 1 });
  const unique = chain2d(corner, { oneSided: true });
  const segments = addColliders(w, base, unique);
  expect(findContacts(w)).toHaveLength(1);
  const cast = () => shapeCast(w, ball, [0.6, -0.8], [-0.6, 0.8], { excludeBody: moving });
  const before = cast();
  expect(before).toBeDefined();
  setTerrainGeometry(w, segments, chain2d(corner, { oneSided: true, ...policy }));
  expect(findContacts(w)).toHaveLength(2);
  expect(cast()).toEqual(before);
  expect(overlap(w, ball, [0.12, -0.16]).filter((h) => segments.includes(h))).toHaveLength(1);
  for (const h of segments) {
    setColliderEnabled(w, h, false);
    expect(findContacts(w)).toHaveLength(1);
    setColliderEnabled(w, h, true);
  }
  setTerrainGeometry(w, segments, unique);
  expect(findContacts(w)).toHaveLength(1);
  expect(() => chain2d(corner, policy)).toThrow(/cornerPolicy/);
  expect(() => addCollider(w, base, { ...policy, shape: ball, density: 1 })).toThrow(
    /cornerPolicy/
  );
});

it('retains the corner mode through JSON, YAML, a loop edit and a live checkpoint', () => {
  const source = JSON.stringify({
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [
      {
        id: 'track',
        body: { type: 'static' },
        chains: [{ id: 'curve', vertices: corner, ...policy }],
      },
      { id: 'ball', body: { type: 'dynamic' }, colliders: [{ shape: shapes[0], density: 1 }] },
    ],
    instances: [
      { id: 'frame', asset: 'track' },
      { id: 'payload', asset: 'ball', position: [0.12, -0.16] },
    ],
  });
  const s = loadScenario(source);
  for (const format of ['json', 'yaml'] as const) {
    const loaded = loadScenario(serializeScenario(s.scenario, format), format);
    const w = loaded.world;
    const chain = getScenarioChain(loaded, 'frame', 'curve');
    expect(getChain(w, chain)?.cornerPolicy).toBe('box2d');
    expect(findContacts(w)).toHaveLength(2);
    setChainVertices(
      w,
      chain,
      [
        [0, 0],
        [0, 2],
        [-2, 2],
        [-2, 0],
      ],
      { closed: true }
    );
    const hits = findContacts(w);
    expect(hits).toHaveLength(2);
    const restarted = restoreScenario(snapshotScenario(loaded));
    expect(getChain(restarted.world, chain)?.cornerPolicy).toBe('box2d');
    expect(findContacts(restarted.world)).toEqual(hits);
    const [segment] = getChainSegments(w, chain);
    Object.assign(w.colliders.byHandle.get(segment!)!, { cornerPolicy: 'unique' });
    expect(() => snapshotScenario(loaded)).toThrow(/segment/);
  }
});

it('rotates the fan, updates material-specific contact skins, and drops both contacts on removal', () => {
  const { w, base, moving, chain, handles } = scene(captured[0]!);
  for (const angle of [0, 0.7, 1.9, Math.PI, -0.73]) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    setPosition(w, base, [5, -3]);
    setRotation(w, base, [angle]);
    setPosition(w, moving, [5 + 0.12 * c + 0.16 * s, -3 + 0.12 * s - 0.16 * c]);
    const hits = findContacts(w);
    expect(hits).toHaveLength(2);
    for (const hit of hits) {
      expect(hit.normal[0]).toBeCloseTo(0.6 * c + 0.8 * s, 10);
      expect(hit.normal[1]).toBeCloseTo(0.6 * s - 0.8 * c, 10);
      expect(hit.points[0]!.depth).toBeCloseTo(0.05, 10);
    }
  }
  const original = findContacts(w);
  setColliderContactSkin(w, handles[0]!, 0.025);
  const after = findContacts(w);
  expect(after[0]!.points[0]!.position).toEqual(original[0]!.points[0]!.position);
  expect(after[0]!.points[0]!.depth).toBeCloseTo(0.075, 10);
  expect(after[1]!.points[0]!.depth).toBeCloseTo(0.05, 10);
  step(w, dt);
  expect(drainEvents(w).filter((e) => e.type === 'contactBegin')).toHaveLength(2);
  removeChain(w, chain);
  step(w, dt);
  expect(drainEvents(w).filter((e) => e.type === 'contactEnd')).toHaveLength(2);
});

it('merges duplicate and extended patches on real workers in serial order', async () => {
  const workers = Array.from(
    { length: 2 },
    () => new Worker(new URL('./fixtures/island-worker.ts', import.meta.url))
  );
  try {
    for (const reverse of [false, true]) {
      const parallel = createParallelStepper(workers, {
        wasm: reverse,
        minPairs: 1,
        timeoutMs: 45000,
      });
      for (const row of [0, 65, 143, 210, 275, 279]) {
        const { w } = scene(captured[row]!, reverse);
        const serial = structuredClone(w);
        const baseline = reverse ? wasm : step;
        baseline(serial, dt);
        const report = await parallel(w, dt);
        expect(report.collisionJobs).toBe(2);
        expect(checksum(w)).toBe(checksum(serial));
      }
    }
  } finally {
    await Promise.all(workers.map((work) => work.terminate()));
  }
}, 60000);

function local(edit?: (values: Float64Array) => void): SolverWorker {
  const listeners = new Set<(e: { data: unknown }) => void>();
  return {
    postMessage(original) {
      const job = structuredClone(original);
      const data = runPhysicsJob(job);
      if ('pairs' in job) edit?.(data.values);
      for (const fn of listeners) fn({ data });
    },
    addEventListener(_type, fn) {
      listeners.add(fn);
    },
    removeEventListener(_type, fn) {
      listeners.delete(fn);
    },
  };
}

it('rechecks fully separated patches and rejects inconsistent distant endpoints atomically', async () => {
  for (const [row, field] of [
    [210, 4],
    [275, 7],
    [143, 11],
  ] as const) {
    const { w } = scene(captured[row]!);
    const initial = checksum(w);
    const bad = local((values) => {
      values[field] = values[field]! - 0.1;
    });
    const parallel = createParallelStepper([bad, local()], { minPairs: 1 });
    await expect(parallel(w, dt)).rejects.toThrow(/invalid clipped contact/);
    expect(checksum(w)).toBe(initial);
  }
});

it('preserves polygon face selection and projected witnesses under a common rigid transform', () => {
  for (const id of [65, 67, 132, 133, 137, 198, 210, 275, 279]) {
    const row = captured[id]!,
      { w, base, moving } = scene(row);
    const cold = findContacts(w, { margin });
    const angle = 0.673,
      c = Math.cos(angle),
      s = Math.sin(angle);
    const rotate = (x: number, y: number) => [x * c - y * s, x * s + y * c];
    const move = (x: number, y: number) => rotate(x, y).map((a, i) => a + (i === 0 ? 3 : -4));
    setPosition(w, base, [3, -4]);
    setRotation(w, base, [angle]);
    setPosition(w, moving, move(row[4]!, row[5]!));
    setRotation(w, moving, [row[6]! + angle]);
    const transformed = findContacts(w, { margin });
    expect(transformed.length).toBe(cold.length);
    for (const [i, ref] of cold.entries()) {
      const hit = transformed[i]!;
      expect(hit.colliderA).toBe(ref.colliderA);
      const n = rotate(ref.normal[0], ref.normal[1]);
      expect(hit.normal[0]).toBeCloseTo(n[0]!, 8);
      expect(hit.normal[1]).toBeCloseTo(n[1]!, 8);
      expect(hit.points.length).toBe(ref.points.length);
      for (const p of ref.points) {
        const pos = move(p.position[0], p.position[1]);
        expect(
          hit.points.some(
            (q) =>
              Math.hypot(q.position[0] - pos[0]!, q.position[1] - pos[1]!, q.depth - p.depth) < 1e-8
          )
        ).toBe(true);
      }
    }
  }
});
