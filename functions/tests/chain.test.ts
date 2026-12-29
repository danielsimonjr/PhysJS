import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  chain2d,
  checksum,
  createQueryIndex,
  createScenario,
  createWorld,
  findContacts,
  getCollider,
  getLinearVelocity,
  getPosition,
  loadScenario,
  overlap,
  pointQuery,
  raycast,
  restore,
  serializeScenario,
  setPosition,
  shapeCast,
  snapshot,
  step,
  stepContinuous,
} from '../src/index';

const circle = { type: 'circle', radius: 0.25 } as const;
const floor = () =>
  chain2d(
    [
      [3, 0],
      [0, 0],
      [-3, 0],
    ],
    { oneSided: true, friction: 0 }
  );

describe('one-sided planar chain edges', () => {
  it('retains front faces for rays, overlap, shape casts and indexed queries, including after rotation', () => {
    const w = createWorld({ dims: 2 });
    const body = addBody(w, { type: 'static', position: [3, 2], rotation: [Math.PI / 2] });
    const [right] = addColliders(w, body, floor());
    expect(raycast(w, [1, 3], [1, 0])?.collider).toBe(right!);
    expect(raycast(w, [1, 3], [1, 0])?.normal[0]).toBeCloseTo(-1, 10);
    expect(raycast(w, [5, 3], [-1, 0])).toBeUndefined();
    expect(shapeCast(w, circle, [1, 3], [4, 0])?.distance).toBeCloseTo(1.75, 7);
    expect(shapeCast(w, circle, [5, 3], [-4, 0])).toBeUndefined();
    expect(overlap(w, circle, [2.8, 3])).toEqual([right!]);
    expect(overlap(w, circle, [3.2, 3])).toEqual([]);
    const index = createQueryIndex(w);
    expect(index.raycast([5, 3], [-1, 0])).toBeUndefined();
    expect(index.shapeCast(circle, [5, 3], [-4, 0])).toBeUndefined();
    expect(index.shapeCast(circle, [1, 3], [4, 0])?.distance).toBeCloseTo(1.75, 7);
  });

  it('includes geometric point hits on the edge regardless of winding', () => {
    for (const sign of [-1, 1]) {
      const w = createWorld({ dims: 2 });
      const ground = addBody(w, { type: 'static' });
      const edges = addColliders(
        w,
        ground,
        chain2d(
          [
            [-sign, 0],
            [sign, 0],
          ],
          { oneSided: true }
        )
      );
      expect(pointQuery(w, [0, 0])).toEqual(edges);
      expect(pointQuery(w, [0, 0.1])).toEqual([]);
    }
  });

  it('suppresses false radial normals while crossing a flat seam from either direction', () => {
    for (const sign of [-1, 1]) {
      const world = createWorld({ dims: 2, gravity: [0, 0] });
      const ground = addBody(world, { type: 'static' });
      const body = addBody(world, { type: 'dynamic' });
      if (sign > 0) addColliders(world, ground, floor());
      addCollider(world, body, { shape: circle, density: 1 });
      if (sign < 0) addColliders(world, ground, floor());
      for (const x of [-0.1, 0, 0.1]) {
        setPosition(world, body, [x, 0.2]);
        const contacts = findContacts(world);
        expect(contacts).toHaveLength(1);
        expect(contacts[0]!.normal[0]).toBeCloseTo(0, 9);
        expect(contacts[0]!.normal[1]).toBeCloseTo(sign, 9);
      }
      setPosition(world, body, [0.1, -0.2]);
      expect(findContacts(world)).toHaveLength(0);
    }
  });

  it('shares a convex corner, preserving its outward radial normal exactly once', () => {
    const world = createWorld({ dims: 2 });
    const frame = addBody(world, { type: 'static' });
    const faces = addColliders(
      world,
      frame,
      chain2d(
        [
          [0, 0],
          [2, 0],
          [2, 2],
          [0, 2],
        ],
        { closed: true, oneSided: true }
      )
    );
    expect(getCollider(world, faces[0]!)!.previousTurn).toBeCloseTo(Math.PI / 2, 12);
    const b = addBody(world, { type: 'dynamic' });
    addCollider(world, b, { shape: circle, density: 1 });
    for (const angle of [0.1, Math.PI / 4, 1.4]) {
      setPosition(world, b, [-0.2 * Math.sin(angle), -0.2 * Math.cos(angle)]);
      const contacts = findContacts(world);
      expect(contacts).toHaveLength(1);
      expect(contacts[0]!.normal[0]).toBeCloseTo(-Math.sin(angle), 9);
      expect(contacts[0]!.normal[1]).toBeCloseTo(-Math.cos(angle), 9);
    }
    setPosition(world, b, [0.1, 0.1]);
    expect(findContacts(world)).toHaveLength(0);
  });

  it('keeps both useful contacts in a concave corner', () => {
    const w = createWorld({ dims: 2 });
    const frame = addBody(w, { type: 'static' });
    addColliders(
      w,
      frame,
      chain2d(
        [
          [2, 0],
          [0, 0],
          [0, 2],
        ],
        { oneSided: true }
      )
    );
    const b = addBody(w, { type: 'dynamic', position: [0.2, 0.2] });
    addCollider(w, b, { shape: circle, density: 1 });
    const contacts = findContacts(w);
    expect(contacts).toHaveLength(2);
    expect(contacts[0]!.normal[1]).toBeCloseTo(1, 10);
    expect(contacts[1]!.normal[0]).toBeCloseTo(1, 10);
  });

  it('does not catch a frictionless slider on the internal endpoint', () => {
    const w = createWorld({ dims: 2, gravity: [0, -10] });
    addColliders(w, addBody(w, { type: 'static' }), floor());
    const b = addBody(w, { type: 'dynamic', position: [-1, 0.25], linearVelocity: [2, 0] });
    addCollider(w, b, {
      shape: { type: 'rectangle', halfExtents: [0.25, 0.25] },
      density: 1,
      friction: 0,
    });
    for (let i = 0; i < 100; i++) step(w, 0.01);
    expect(getLinearVelocity(w, b)[0]).toBeCloseTo(2, 6);
    expect(getPosition(w, b)[1]).toBeCloseTo(0.25, 3);
  });

  it('stops fast front impacts, skips back faces and restores one-sidedness', () => {
    for (const side of [1, -1]) {
      const w = createWorld({ dims: 2, gravity: [0, 0] });
      const ground = addBody(w, { type: 'static' });
      const b = addBody(w, {
        type: 'dynamic',
        position: [1, side * 2],
        linearVelocity: [0, -side * 100],
      });
      if (side > 0) addColliders(w, ground, floor());
      addCollider(w, b, { shape: circle, density: 1 });
      if (side < 0) addColliders(w, ground, floor());
      const initial = snapshot(w);
      expect(stepContinuous(w, 0.04)).toBe(side > 0 ? 2 : 1);
      expect(getPosition(w, b)[1]).toBeCloseTo(side > 0 ? 0.25 : 2, 6);
      const after = checksum(w);
      restore(w, initial);
      stepContinuous(w, 0.04);
      expect(checksum(w)).toEqual(after);
    }
  });

  it('stores ghost geometry in scenarios and rejects malformed neighbors before insertion', () => {
    const parts = floor();
    const { scenario } = createScenario({
      version: 1,
      world: { dims: 2 },
      assets: [{ id: 'edge', body: { type: 'static' }, colliders: parts }],
      instances: [{ id: 'base', asset: 'edge' }],
    });
    const { world: w } = loadScenario(serializeScenario(scenario, 'json'), 'json');
    expect(raycast(w, [1, -1], [0, 1])).toBeUndefined();
    expect(raycast(w, [1, 1], [0, -1])?.distance).toBeCloseTo(1, 10);
    const f = addBody(w, { type: 'static' });
    const before = checksum(w);
    expect(() => addCollider(w, f, { shape: circle, density: 1, oneSided: true })).toThrow();
    expect(() => addCollider(w, f, { ...parts[0]!, oneSided: false })).toThrow();
    expect(() => addCollider(w, f, { ...parts[0]!, ghostAfter: [1, NaN] })).toThrow();
    expect(() =>
      addColliders(
        w,
        f,
        chain2d(
          [
            [0, 0],
            [1, 0],
            [0, 0],
          ],
          { oneSided: true }
        )
      )
    ).toThrow();
    expect(checksum(w)).toBe(before);
  });
});
