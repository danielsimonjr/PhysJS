import { expect, it } from 'bun:test';
import {
  addBody,
  addChain,
  addCollider,
  chain2d,
  checksum,
  createQueryIndex,
  createWorld,
  drainEvents,
  findContacts,
  getBodyChains,
  getChain,
  getChainMaterial,
  getChainSegments,
  getCollider,
  getLinearVelocity,
  getMass,
  getParentChain,
  getPosition,
  hasChain,
  isSleeping,
  overlap,
  pointQuery,
  raycast,
  removeBody,
  removeChain,
  removeCollider,
  removeColliders,
  restore,
  setChainMaterial,
  setChainVertices,
  setColliderMaterial,
  setColliderShape,
  setPosition,
  setSensor,
  setTerrainGeometry,
  shapeCast,
  sleepBody,
  snapshot,
  spliceChainVertices,
  step,
  stepContinuous,
  type AttachedChainOptions,
} from '../src/index';
import native from './fixtures/box2d-chain.json';

const circle = { type: 'circle', radius: native.radius } as const;
const floor = [
  [2, 0],
  [0, 0],
  [-2, 0],
];
const ghosts = { ghostBefore: [4, 0], ghostAfter: [-4, 0] };

for (const sample of native.chains) {
  it(`matches the distinct Box2D ${native.version} contact normals and casts on the ${sample.name} chain`, () => {
    const w = createWorld({ dims: 2 });
    const frame = addBody(w, { type: 'static' });
    const chain = addChain(w, frame, sample.vertices, {
      closed: sample.name !== 'open',
      ...(sample.ghostBefore && { ghostBefore: sample.ghostBefore }),
      ...(sample.ghostAfter && { ghostAfter: sample.ghostAfter }),
      materials: sample.friction.map((_, i) => ({ friction: (i + 1) * 0.1 })),
    });
    const handles = getChainSegments(w, chain);
    expect(handles.length).toBe(sample.friction.length);
    for (const [i, h] of handles.entries()) {
      expect(getParentChain(w, h)).toBe(chain);
      expect(getChainMaterial(w, chain, i).friction).toBeCloseTo(sample.friction[i]!, 7);
    }
    const sign = sample.front;
    const ray = raycast(w, [1, sign], [0, -2 * sign], 2)!;
    const cast = shapeCast(w, circle, [1, sign], [0, -2 * sign])!;
    expect(ray.distance / 2).toBeCloseTo(native.rayFraction, 7);
    expect(cast.normal[1]).toBeCloseTo(sign, 7);
    expect(cast.distance).toBeCloseTo(1 - native.radius, 7);
    // Box2D casts advance 5 mm past first touch on this specimen.
    expect(2 * native.castFraction - cast.distance).toBeCloseTo(0.005, 7);
    expect(raycast(w, [1, -sign], [0, 2 * sign], 2)).toBeUndefined();
    expect(shapeCast(w, circle, [1, -sign], [0, 2 * sign])).toBeUndefined();
    for (const p of sample.misses) expect(overlap(w, circle, p)).toEqual([]);
    const body = addBody(w, { type: 'dynamic' });
    addCollider(w, body, { shape: circle, density: 1 });
    for (const p of sample.misses) {
      setPosition(w, body, p);
      expect(findContacts(w)).toHaveLength(0);
    }
    for (const { center, contacts } of sample.hits) {
      setPosition(w, body, center);
      const manifolds = findContacts(w);
      const unique = new Set(contacts.map(([, x, y]) => [x, y].join(',')));
      expect(manifolds.length).toBe(unique.size);
      for (const m of manifolds) {
        const hit = contacts.find(([i]) => handles[i!] === m.colliderA)!;
        expect(m.normal[0]).toBeCloseTo(hit[1]!, 6);
        expect(m.normal[1]).toBeCloseTo(hit[2]!, 6);
        expect(m.points[0]!.depth).toBeCloseTo(native.depth, 7);
        unique.delete(hit.slice(1).join(','));
      }
      expect(unique.size).toBe(0);
    }
    removeChain(w, chain);
    expect(hasChain(w, chain)).toBe(false);
    for (const h of handles) expect(getCollider(w, h)).toBeUndefined();
  });
}

it('keeps segment settings with start vertices through insertions, deletions and a loop conversion', () => {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'dynamic', mass: 7, inertia: [3] });
  const points = floor.map((p) => Float64Array.from(p));
  const chain = addChain(w, b, points, {
    ...ghosts,
    friction: 0.1,
    materials: [{}, { friction: 0.4 }],
    surfaceVelocity: [2, 0],
  });
  points[0]!.fill(9);
  const copy = getChain(w, chain)!;
  (copy.vertices[0] as number[]).fill(8);
  expect(getChain(w, chain)!.vertices).toEqual(floor);
  const [first, last] = getChainSegments(w, chain);
  setSensor(w, last!, true);
  setColliderMaterial(w, last!, { restitution: 0.2 });
  setChainMaterial(w, chain, { rollingFriction: 0.03 });
  setChainMaterial(w, chain, { friction: 0.25 }, 0);
  spliceChainVertices(w, chain, 1, 0, [[1, -0.5]]);
  const middle = getChainSegments(w, chain)[1]!;
  expect(getChainSegments(w, chain)).toEqual([first!, middle, last!]);
  expect(getChainMaterial(w, chain, 1)).toEqual(getChainMaterial(w, chain, 0));
  expect(getChainMaterial(w, chain, 2)).toEqual({
    friction: 0.4,
    restitution: 0.2,
    rollingResistance: 0,
    rollingFriction: 0.03,
    spinningFriction: 0,
  });
  expect(getCollider(w, middle)?.surfaceVelocity).toEqual([2, 0, 0]);
  expect(getCollider(w, last!)?.sensor).toBe(true);
  expect(getCollider(w, last!)?.previousTurn).not.toBe(0);
  spliceChainVertices(w, chain, 1, 1, [[1, 0]]);
  expect(getChainSegments(w, chain)).toEqual([first!, middle, last!]);
  expect(Math.abs(getCollider(w, last!)!.previousTurn!)).toBe(0);
  spliceChainVertices(w, chain, 1, 1);
  expect(getParentChain(w, middle)).toBeUndefined();
  expect(getChainSegments(w, chain)).toEqual([first!, last!]);
  setChainVertices(
    w,
    chain,
    [
      [2, 0],
      [0, 0],
      [0, -2],
    ],
    { closed: true }
  );
  const closing = getChainSegments(w, chain)[2]!;
  expect(getChain(w, chain)!.ghostAfter).toBeUndefined();
  expect(getCollider(w, closing)!.nextTurn).toBeGreaterThan(0);
  expect(getCollider(w, closing)!.sensor).toBe(true);
  setChainVertices(w, chain, floor, { closed: false, ...ghosts });
  expect(getCollider(w, closing)).toBeUndefined();
  expect(getChainSegments(w, chain)).toEqual([first!, last!]);
  expect(getChain(w, chain)!.ghostBefore).toEqual(ghosts.ghostBefore);
  setChainVertices(w, chain, floor, { ghostBefore: null, ghostAfter: null });
  expect(getCollider(w, first!)!.previousTurn).toBeUndefined();
  expect(getCollider(w, last!)!.nextTurn).toBeUndefined();
  expect(getMass(w, b)).toBe(7);
});

it('rejects invalid topology, malformed materials and direct segment edits without partial changes', () => {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'static' });
  const initial = checksum(w);
  for (const options of [
    { closed: true, ...ghosts },
    { materials: [] },
    { materials: [{ friction: 1 }, { friction: -1 }] },
    { materials: [{}, {}, {}] },
    { materials: [{ sensor: true }] },
    { oneSided: false },
    { ghostBefore: [2, 0] },
    { ghostAfter: [-1, 0] },
  ] as AttachedChainOptions[]) {
    expect(() => addChain(w, b, floor, options)).toThrow();
    expect(checksum(w)).toBe(initial);
  }
  const chain = addChain(w, b, floor, { materials: [{ friction: 0.2 }] });
  const loose = addCollider(w, b, { shape: circle, density: 1 });
  const handles = getChainSegments(w, chain);
  const before = snapshot(w);
  const handle = handles[0]!;
  for (const invalid of [
    () => removeCollider(w, handle),
    () => removeColliders(w, [loose, handle]),
    () => setColliderShape(w, handle, circle),
    () => setTerrainGeometry(w, handles, chain2d(floor)),
    () =>
      setChainVertices(w, chain, [
        [0, 0],
        [1, 0],
        [1, 0],
      ]),
    () =>
      setChainVertices(w, chain, [
        [0, 0],
        [2, 0],
        [1, 0],
      ]),
    () =>
      setChainVertices(w, chain, [
        [0, 0],
        [1, 1],
        [0, 1],
        [1, 0],
      ]),
    () =>
      setChainVertices(w, chain, [
        [0, 0],
        [2, 0],
        [2, 1],
        [1, 0],
      ]),
    () =>
      setChainVertices(
        w,
        chain,
        [
          [0, 0],
          [1, 0],
        ],
        { closed: true }
      ),
    () =>
      setChainVertices(
        w,
        chain,
        [
          [0, 0],
          [1, 0],
          [1, 1],
        ],
        { closed: true, ghostBefore: [-1, 0] }
      ),
    () => spliceChainVertices(w, chain, -1, 1),
    () => spliceChainVertices(w, chain, 3, 1),
    () => spliceChainVertices(w, chain, 0, 2),
    () => spliceChainVertices(w, chain, 2, 0, [[2, NaN]]),
    () => setChainMaterial(w, chain, { friction: -1 }),
    () => setChainMaterial(w, chain, { restitution: 2 }),
    () => setChainMaterial(w, chain, { friction: 0.2 }, 2),
  ]) {
    expect(invalid).toThrow();
    expect(snapshot(w)).toEqual(before);
  }
  expect(getParentChain(w, loose)).toBeUndefined();
  const d = createWorld({ dims: 3 });
  const other = addBody(d, { type: 'static' });
  expect(() => addChain(d, other, floor)).toThrow();
  expect(getBodyChains(d, other)).toEqual([]);
});

it('removes an entire chain or body and restores all ownership and fresh handles from a snapshot', () => {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'static' });
  const other = addBody(w, { type: 'static' });
  const a = addChain(w, b, floor);
  const c = addChain(w, b, [
    [3, 0],
    [2, 0],
  ]);
  const d = addChain(w, other, floor);
  expect(getBodyChains(w, b)).toEqual([a, c]);
  const snapshot0 = snapshot(w);
  const edit = () => {
    spliceChainVertices(w, c, 2, 0, [
      [1, 0],
      [0, 0],
    ]);
    const handles = getChainSegments(w, c);
    removeChain(w, a);
    expect(getChain(w, a)).toBeUndefined();
    expect(getBodyChains(w, b)).toEqual([c]);
    expect(() => removeChain(w, a)).toThrow();
    expect(() => setChainVertices(w, a, floor)).toThrow();
    removeBody(w, b);
    expect(hasChain(w, c)).toBe(false);
    for (const h of handles) expect(getCollider(w, h)).toBeUndefined();
    expect(getBodyChains(w, other)).toEqual([d]);
    expect(() => getBodyChains(w, b)).toThrow();
    expect(() => addChain(w, b, floor)).toThrow();
    const next = addChain(w, addBody(w, { type: 'static' }), floor);
    expect(next).toBeGreaterThan(d);
    expect(getChainSegments(w, next)[0]!).toBeGreaterThan(Math.max(...handles));
    return checksum(w);
  };
  const after = edit();
  restore(w, snapshot0);
  expect(getBodyChains(w, b)).toEqual([a, c]);
  expect(edit()).toBe(after);
});

for (const broadphase of ['sweep', 'tree'] as const)
  it(`refreshes contacts, wakes changed supports and replays chain edits with ${broadphase}`, () => {
    const w = createWorld({
      dims: 2,
      gravity: [0, 0],
      solver: { broadphase, recycleContacts: true },
    });
    const chain = addChain(w, addBody(w, { type: 'static' }), floor);
    const bodies = [-1, 4].map((x) => {
      const b = addBody(w, { type: 'dynamic', position: [x, 0.2] });
      addCollider(w, b, { shape: circle, density: 1 });
      return b;
    });
    const initial = snapshot(w);
    const replay = () => {
      step(w, 0.01);
      expect(w.solver.cache.size).toBe(1);
      expect(w.solver.manifolds!.size).toBe(1);
      for (const b of bodies) sleepBody(w, b);
      drainEvents(w);
      const prior = snapshot(w);
      expect(() => spliceChainVertices(w, chain, 1, 1, [[2, 0]])).toThrow();
      expect(snapshot(w)).toEqual(prior);
      // Delete the old support and add a new segment over a second sleeper.
      spliceChainVertices(w, chain, 2, 1);
      spliceChainVertices(w, chain, 0, 0, [[5, 0]]);
      expect(bodies.map((b) => isSleeping(w, b))).toEqual([false, false]);
      expect(w.solver.cache.size).toBe(0);
      expect(w.solver.manifolds!.size).toBe(0);
      expect(w.solver.touching.size).toBe(1);
      drainEvents(w);
      step(w, 0.01);
      expect(
        drainEvents(w)
          .map((e) => e.type)
          .sort()
      ).toEqual(['contactBegin', 'contactEnd']);
      removeChain(w, chain);
      expect(w.solver.cache.size).toBe(0);
      expect(w.solver.manifolds!.size).toBe(0);
      step(w, 0.01);
      expect(drainEvents(w).map((e) => e.type)).toEqual(['contactEnd']);
      return checksum(w);
    };
    const after = replay();
    restore(w, initial);
    expect(replay()).toBe(after);
  });

it('updates rotated sensor geometry between steps and refreshes a captured query index explicitly', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0], solver: { broadphase: 'tree' } });
  const frame = addBody(w, { type: 'static', position: [3, 2], rotation: [Math.PI / 2] });
  const chain = addChain(
    w,
    frame,
    [
      [2, 0],
      [-2, 0],
    ],
    { sensor: true }
  );
  const b = addBody(w, { type: 'dynamic', position: [2.8, 3] });
  addCollider(w, b, { shape: circle, density: 1 });
  step(w, 0.01);
  sleepBody(w, b);
  drainEvents(w);
  const index = createQueryIndex(w);
  const [h] = getChainSegments(w, chain);
  setChainVertices(w, chain, [
    [2, -1],
    [-2, -1],
  ]);
  expect(index.pointQuery([3, 2.25])).toEqual([h!]);
  expect(pointQuery(w, [3, 2.25])).toEqual([]);
  expect(pointQuery(w, [4, 2.25])).toEqual([h!]);
  index.refresh();
  expect(index.raycast([2, 2.25], [1, 0])?.distance).toBeCloseTo(2, 8);
  expect(index.shapeCast(circle, [2, 2.25], [4, 0])?.distance).toBeCloseTo(1.75, 7);
  expect(index.shapeCast(circle, [5, 2.25], [-4, 0])).toBeUndefined();
  step(w, 0.01);
  expect(drainEvents(w).map((e) => e.type)).toEqual(['sensorEnd']);
  setChainVertices(w, chain, floor);
  step(w, 0.01);
  expect(drainEvents(w).map((e) => e.type)).toEqual(['sensorBegin']);
  expect(isSleeping(w, b)).toBe(true);
});

it('keeps one physical seam contact and stops high-speed front impacts after subdivision', () => {
  for (const sign of [-1, 1]) {
    const w = createWorld({ dims: 2, gravity: [0, 0], solver: { broadphase: 'tree' } });
    const b = addBody(w, {
      type: 'dynamic',
      position: [0, sign * 2],
      linearVelocity: [0, -100 * sign],
    });
    addCollider(w, b, { shape: circle, density: 1 });
    const chain = addChain(w, addBody(w, { type: 'static' }), [
      [2, 0],
      [-2, 0],
    ]);
    spliceChainVertices(w, chain, 1, 0, [[0, 0]]);
    const first = getChainSegments(w, chain)[0]!;
    expect(pointQuery(w, [0, 0])).toHaveLength(2);
    expect(overlap(w, circle, [0, 0.2])).toEqual([first]);
    expect(shapeCast(w, circle, [0, 1], [0, -2])?.collider).toBe(first);
    expect(stepContinuous(w, 0.04)).toBe(sign > 0 ? 2 : 1);
    expect(getPosition(w, b)[1]).toBeCloseTo(sign > 0 ? 0.25 : 2, 6);
  }
});

it('allows frictionless travel across an edited seam in both directions', () => {
  for (const sign of [-1, 1]) {
    const w = createWorld({ dims: 2, gravity: [0, -10] });
    const frame = addBody(w, { type: 'static' });
    const chain = addChain(
      w,
      frame,
      [
        [2, 0],
        [-2, 0],
      ],
      { friction: 0 }
    );
    const b = addBody(w, {
      type: 'dynamic',
      position: [-sign, 0.25],
      linearVelocity: [sign * 2, 0],
    });
    addCollider(w, b, {
      shape: { type: 'rectangle', halfExtents: [0.25, 0.25] },
      density: 1,
      friction: 0,
    });
    for (let i = 0; i < 100; i++) {
      if (i === 40) spliceChainVertices(w, chain, 1, 0, [[0, 0]]);
      step(w, 0.01);
    }
    expect(getLinearVelocity(w, b)[0]).toBeCloseTo(sign * 2, 6);
    expect(getPosition(w, b)[1]).toBeCloseTo(0.25, 3);
  }
});

it('retains distant supports and cached impulses across a local splice', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0], solver: { recycleContacts: true } });
  const chain = addChain(w, addBody(w, { type: 'static' }), floor);
  const b = addBody(w, { type: 'dynamic', position: [1, 0.2] });
  addCollider(w, b, { shape: circle, density: 1 });
  step(w, 0.01);
  sleepBody(w, b);
  const first = getChainSegments(w, chain)[0]!;
  const old = getCollider(w, first);
  spliceChainVertices(w, chain, 2, 0, [[-1, 0]]);
  expect(getCollider(w, first)).toBe(old);
  expect(w.solver.cache.size).toBe(1);
  expect(w.solver.manifolds!.size).toBe(1);
  expect(isSleeping(w, b)).toBe(true);
});

it('assigns exactly one flat segment across the tolerance band around a shared vertex', () => {
  const w = createWorld({ dims: 2 });
  const chain = addChain(w, addBody(w, { type: 'static' }), floor);
  const [first, second] = getChainSegments(w, chain);
  for (const x of [-1e-8, -1e-9, -5e-10, -1e-11, -1e-13, 0, 1e-13, 1e-11, 5e-10, 1e-9, 1e-8]) {
    const expected = x < 0 ? second! : first!;
    expect(overlap(w, circle, [x, 0.2])).toEqual([expected]);
    expect(shapeCast(w, circle, [x, 1], [0, -2])?.collider).toBe(expected);
  }
});

it('keeps incoming ownership when unequal segments rotate around different local centres', () => {
  for (let i = 0; i < 128; i++) {
    const angle = (i * Math.PI) / 64;
    const w = createWorld({ dims: 2 });
    const b = addBody(w, { type: 'static', position: [3, 2], rotation: [angle] });
    const chain = addChain(w, b, [
      [2, 0],
      [0, 0],
      [-3, 0],
    ]);
    const center = [3 - 0.2 * Math.sin(angle), 2 + 0.2 * Math.cos(angle)];
    expect(overlap(w, circle, center)).toEqual([getChainSegments(w, chain)[0]!]);
  }
});
