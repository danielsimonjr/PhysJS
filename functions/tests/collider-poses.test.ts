import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  createWorld,
  getBodyOriginPose,
  getCollider,
  getColliderPlacement,
  getColliderPose,
  setColliderPoses,
  shapeContact,
  checksum,
  getMass,
  getPosition,
  createWasmStepper,
  step,
  snapshot,
  restore,
  createSimplexCache,
  drainEvents,
  isSleeping,
  sleepBody,
  type ShapeDescriptor,
} from '../src/index';

const data = readFileSync(new URL('./fixtures/rapier-poses.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
const delta = (a: readonly number[], b: readonly number[]) =>
  Math.max(...a.map((x, i) => Math.abs(x - b[i]!)));
function geometry(dims: 2 | 3, kind: number): ShapeDescriptor {
  const flat = dims === 2;
  switch (kind) {
    case 0:
      return { type: flat ? 'circle' : 'sphere', radius: 0.5 };
    case 1:
      return flat
        ? { type: 'rectangle', halfExtents: [0.5, 0.4] }
        : { type: 'box', halfExtents: [0.5, 0.4, 0.8] };
    case 2:
      return { type: flat ? 'capsule2d' : 'capsule', halfHeight: 0.45, radius: 0.5 };
    default:
      return flat
        ? { type: 'roundedRectangle', halfExtents: [0.43, 0.33], borderRadius: 0.07 }
        : { type: 'roundedBox', halfExtents: [0.43, 0.33, 0.73], borderRadius: 0.07 };
  }
}
for (const dims of [2, 3] as const)
  it('matches edited collider poses, mass centres and predicted contacts in ' + dims + 'D', () => {
    const flat = dims === 2;
    const v = (...x: number[]) => x.slice(0, dims);
    const rot = (t: number, y = false) =>
      flat ? [t] : [Math.cos(t / 2), 0, y ? Math.sin(t / 2) : 0, y ? 0 : Math.sin(t / 2)];
    for (const advance of [step, createWasmStepper({ simd: 'off' }), createWasmStepper()]) {
      let pose = 0,
        angle = 0,
        centre = 0,
        dist = 0,
        point = 0,
        normal = 0,
        hits = 0;
      for (let kind = 0; kind < 4; kind++) {
        const w = createWorld({ dims, gravity: v(0, 0, 0) });
        const body = addBody(w, {
          type: 'dynamic',
          massFrame: 'automatic',
          position: v(1, -0.8, 1.4),
          rotation: rot(0.63, true),
        });
        const props = { density: 1, collisionGroups: { membership: 0, filter: 0 } };
        const anchor = addCollider(w, body, {
          ...props,
          shape: { type: flat ? 'circle' : 'sphere', radius: 0.2 },
          massOverride: 1.5,
          offset: v(-0.5, 0.35, 0.75),
        });
        const edited = addCollider(w, body, {
          ...props,
          shape: geometry(dims, kind),
          massOverride: 2.5,
        });
        const target = addCollider(w, addBody(w, { type: 'static' }), {
          ...props,
          shape: { type: flat ? 'circle' : 'sphere', radius: 0.25 },
        });
        const cache = createSimplexCache();
        for (let i = 0; i < 8; i++) {
          const position = v(0.25 + 0.15 * i, -0.125 * i, -0.4 + 0.12 * i);
          const rotation = rot(i * 0.45 - 0.8, i % 2 === 1);
          setColliderPoses(w, [{ handle: edited, position, rotation, space: 'body' }]);
          advance(w, 0.01);
          expect(getMass(w, body)).toBeCloseTo(4, 12);
          expect(delta(getBodyOriginPose(w, body).position, v(1, -0.8, 1.4))).toBeLessThan(1e-12);
          const a = getColliderPose(w, edited);
          const qa = flat
            ? [Math.cos(a.rotation[0]! / 2), 0, 0, Math.sin(a.rotation[0]! / 2)]
            : a.rotation;
          const rows = data.filter((r) => r[0] === dims && r[1] === kind && r[2] === i);
          expect(rows).toHaveLength(9);
          const row = rows[0]!;
          pose = Math.max(
            pose,
            delta(a.position, row.slice(5)),
            delta(getColliderPose(w, anchor).position, row.slice(15))
          );
          angle = Math.max(
            angle,
            Math.min(
              delta(qa, row.slice(8)),
              delta(
                qa.map((x) => -x),
                row.slice(8)
              )
            )
          );
          centre = Math.max(centre, delta(getPosition(w, body), row.slice(12)));
          for (const r of rows) {
            const p = r.slice(18, 18 + dims);
            setColliderPoses(w, [{ handle: target, position: p }]);
            const b = getColliderPose(w, target);
            const hit = shapeContact(a, b, r[4]!, { cache });
            expect(!!hit).toBe(!!r[21]);
            if (!hit) continue;
            hits++;
            dist = Math.max(dist, Math.abs(hit.separation - r[22]!));
            point = Math.max(point, delta(hit.pointA, r.slice(23)), delta(hit.pointB, r.slice(26)));
            normal = Math.max(normal, delta(hit.normal, r.slice(29)));
            expect(hit.localPointA[0]).toBeCloseTo(0.5, 5);
            expect(hit.localNormalA[0]).toBeCloseTo(1, 5);
            expect(
              delta(
                hit.localNormalB,
                hit.normal.map((x) => -x)
              )
            ).toBeLessThan(1e-12);
            const reverse = shapeContact(b, a, r[4]!);
            expect(reverse!.separation).toBeCloseTo(hit.separation, 6);
          }
        }
      }
      expect(hits).toBe(192);
      expect(pose).toBeLessThan(4e-7);
      expect(angle).toBeLessThan(7e-8);
      expect(centre).toBeLessThan(2e-7);
      expect(dist).toBeLessThan(4.5e-5);
      expect(point).toBeLessThan(5.1e-5);
      expect(normal).toBeLessThan(1.35e-4);
    }
  });

it('updates both poses against a common authored frame, preserves omitted data and restores the batch', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const b = addBody(w, {
    type: 'dynamic',
    massFrame: 'automatic',
    position: [1, 2, 3],
    rotation: [0.5, 0.5, 0.5, 0.5],
  });
  const box = {
    density: 1,
    shape: { type: 'box' as const, halfExtents: [0.4, 0.3, 0.5] },
    massOverride: 2,
  };
  const a = addCollider(w, b, { ...box, offset: [1, 0, 0] });
  const c = addCollider(w, b, { ...box, offset: [0, -0.5, 0] });
  const saved = snapshot(w);
  function edit() {
    setColliderPoses(w, [
      { handle: a, position: [2, 3, 0] },
      { handle: c, rotation: [0, 0, 1, 0], position: [-1, 0, 1] },
    ]);
  }
  const start = getColliderPose(w, a);
  edit();
  const end = checksum(w);
  expect(delta(getPosition(w, b), [0.5, 1.5, 0.5])).toBeLessThan(1e-12);
  expect(delta(getColliderPose(w, a).position, [2, 3, 0])).toBeLessThan(1e-12);
  expect(delta(getColliderPose(w, c).position, [-1, 0, 1])).toBeLessThan(1e-12);
  expect(Math.abs(getColliderPose(w, c).rotation[2]!)).toBeCloseTo(1, 12);
  expect(Math.abs(getColliderPose(w, a).rotation[1]!)).toBeCloseTo(
    Math.abs(start.rotation[1]!),
    12
  );
  expect(delta(getColliderPlacement(w, a).offset, [1, -3, 1])).toBeLessThan(1e-12);
  restore(w, saved);
  edit();
  expect(checksum(w)).toBe(end);
  for (const space of ['world', 'body'] as const) {
    expect(() =>
      setColliderPoses(w, [
        { handle: a, position: [-2, 1, 0] },
        { handle: c, space, rotation: [0, 0, 0, 0] },
      ])
    ).toThrow('nonzero');
    expect(checksum(w)).toBe(end);
  }
  const exposed = getColliderPose(w, c);
  exposed.position[0] = 100;
  if (exposed.shape.type === 'box') Object.assign(exposed.shape.halfExtents, { 0: 23 });
  expect(checksum(w)).toBe(end);
  setColliderPoses(w, [{ handle: a, rotation: [1, 0, 0, 0] }]);
  expect(delta(getColliderPose(w, a).position, [2, 3, 0])).toBeLessThan(1e-12);
});

it('retains the old state on invalid or unbalanced moves and wakes new contacts', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const b = addBody(w, { type: 'dynamic' }),
    support = addBody(w, { type: 'static' });
  const disk = { shape: { type: 'circle' as const, radius: 0.5 }, density: 1 };
  const a = addCollider(w, b, disk);
  const c = addCollider(w, support, { ...disk, offset: [-5, 0] });
  sleepBody(w, b);
  const before = checksum(w);
  for (const bad of [
    { handle: a, position: [1, 0] },
    { handle: a, space: 'invalid' as never, rotation: [0] },
    { handle: a, rotation: [NaN] },
    { handle: c, rotation: [1] },
    { handle: a },
  ]) {
    expect(() => setColliderPoses(w, [{ handle: c, position: [-0.9, 0] }, bad])).toThrow();
    expect(checksum(w)).toBe(before);
  }
  setColliderPoses(w, [{ handle: c, position: [-0.9, 0] }]);
  expect(isSleeping(w, b)).toBe(false);
  step(w, 0.01);
  expect(drainEvents(w).some((e) => e.type === 'contactBegin')).toBe(true);
  expect(getCollider(w, c)!.body).toBe(support);
});

it('returns only pairs inside a closed nonnegative prediction interval and preserves local witnesses', () => {
  const a = { shape: { type: 'circle' as const, radius: 1 }, position: [1e10, 0] };
  const b = { ...a, position: [1e10 + 2.25, 0] };
  expect(shapeContact(a, b, 0.25)?.localPointB).toEqual([-1, 0]);
  expect(shapeContact(a, b, 0.24)).toBeUndefined();
  expect(shapeContact(a, b, 2.25, { useRadii: false })?.separation).toBe(2.25);
  for (const p of [NaN, -1, Infinity]) expect(() => shapeContact(a, b, p)).toThrow('prediction');
});
