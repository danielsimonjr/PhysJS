import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  debugRender,
  createWorld,
  addBody,
  addCollider,
  addJoint,
  sleepBody,
  setColliderEnabled,
  setBodyEnabled,
  checksum,
  step,
  createWasmStepper,
  snapshot,
  restore,
  type ShapeDescriptor,
  type QueryFilter,
} from '../src/index';

const native: Record<2 | 3, { samples: { tag: string; order: number[] }[]; segments: number[][] }> =
  JSON.parse(readFileSync(new URL('./fixtures/rapier-debug.json', import.meta.url), 'utf8'));
for (const dims of [2, 3] as const) {
  it(
    'matches the ordered Rapier ' +
      dims +
      'D line and colour buffers over 32 masks, a mixed predicate and geometry edits',
    () => {
      let pos = 0,
        color = 0,
        total = 0;
      const flat = dims === 2;
      const vec = (x = 0, y = 0, z = 0) => (flat ? [x, y] : [x, y, z]);
      const world = () => createWorld({ dims, gravity: vec() });
      const s = world();
      const rotation = flat ? [0.46] : [Math.cos(0.23), 0, 0, Math.sin(0.23)];
      const bodies = (
        ['dynamic', 'static', 'kinematic-velocity', 'kinematic-position', 'dynamic'] as const
      ).map((type, i) =>
        addBody(s, {
          type,
          rotation,
          position: vec(2 * i, 1, 3),
          ...(type === 'dynamic' && { mass: 1, inertia: flat ? [1] : [1, 1, 1] }),
        })
      );
      const colliders = bodies
        .slice(0, 4)
        .map((b, i) =>
          addCollider(s, b, {
            shape: { type: flat ? 'rectangle' : 'box', halfExtents: vec(0.6, 0.3, 0.1) },
            offset: vec(i === 0 ? 0.2 : 0),
            sensor: i === 2,
            density: 1,
            contributesMass: false,
          })
        );
      const second = addCollider(s, bodies[0]!, {
        shape: { type: flat ? 'circle' : 'sphere', radius: 0.25 },
        sensor: true,
        offset: vec(-0.1, 0.5),
        density: 1,
        contributesMass: false,
      });
      const x = 0.5 * Math.cos(0.46),
        y = 0.5 * Math.sin(0.46);
      addJoint(s, {
        type: 'rope',
        bodyA: bodies[0]!,
        bodyB: bodies[1]!,
        maxLength: 3,
        anchorA: vec(x, 1 + y, 3),
        anchorB: vec(2 - x, 1 - y, 3),
      });
      const shapes: Record<string, ShapeDescriptor> = {
        ball: { type: flat ? 'circle' : 'sphere', radius: 1 },
        capsule: { type: flat ? 'capsule2d' : 'capsule', halfHeight: 1, radius: 0.5 },
        roundCuboid: {
          type: flat ? 'roundedRectangle' : 'roundedBox',
          halfExtents: vec(1, 2, 3),
          borderRadius: 0.1,
        },
        triangle: flat
          ? {
              type: 'polygon',
              vertices: [
                [-1 / 3, -1 / 3],
                [2 / 3, -1 / 3],
                [-1 / 3, 2 / 3],
              ],
            }
          : { type: 'triangle', vertices: [vec(), vec(1), vec(0, 1)] },
        segment: { type: 'segment2d', vertices: [vec(-1, -2), vec(1, 2)] },
        cylinder: { type: 'cylinder', halfHeight: 1, radius: 0.5 },
        cone: { type: 'cone', halfHeight: 1, radius: 0.5 },
      };
      for (const { tag, order } of native[dims].samples) {
        const vertices = order.flatMap((i) => native[dims].segments[i]!.slice(0, 2 * dims));
        const colors = order.flatMap((i) => native[dims].segments[i]!.slice(2 * dims));
        let w = s,
          filter: QueryFilter = {};
        if (tag.startsWith('flags')) filter = { flags: +tag.slice(5) };
        else if (tag === 'pred') filter = { predicate: (h) => h !== second };
        else if (tag === 'asleep') sleepBody(s, bodies[0]!);
        else if (tag === 'hidden') {
          setColliderEnabled(s, colliders[0]!, false);
          sleepBody(s, bodies[0]!);
        } else if (tag === 'disabled') setBodyEnabled(s, bodies[0]!, false);
        else {
          w = world();
          addCollider(w, addBody(w, { type: 'static' }), {
            shape: shapes[tag]!,
            density: 1,
            contributesMass: false,
            offset:
              tag === 'cone'
                ? vec(0, -0.5)
                : flat && tag === 'triangle'
                  ? vec(1 / 3, 1 / 3)
                  : vec(),
          });
        }
        const before = checksum(w);
        const b = debugRender(w, filter);

        expect(checksum(w)).toBe(before);
        expect(b.vertices).toBeInstanceOf(Float32Array);
        expect(b.colors).toBeInstanceOf(Float32Array);
        expect(b.vertices.length).toBe(vertices.length);
        expect(b.colors.length).toBe(colors.length);
        total += order.length;
        for (const [i, a] of vertices.entries()) pos = Math.max(pos, Math.abs(a - b.vertices[i]!));
        for (const [i, a] of colors.entries()) color = Math.max(color, Math.abs(a - b.colors[i]!));
      }
      expect(total).toBe(flat ? 695 : 1865);
      expect(pos).toBeLessThan(1.5e-6);
      expect(color).toBeLessThan(1.1e-7);
    }
  );
  it('returns independent ' + dims + 'D buffers across snapshots and backend changes', () => {
    const w = createWorld({ dims, gravity: [0, 0, 0].slice(0, dims) });
    const b = addBody(w, {
      type: 'dynamic',
      position: [2, 0, 0].slice(0, dims),
      linearVelocity: [1, 0, 0].slice(0, dims),
      mass: 2,
      inertia: dims === 2 ? [1] : [1, 1, 1],
    });
    const h = addCollider(w, b, {
      shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.5 },
      density: 1,
    });
    const saved = snapshot(w);
    let n = 0;
    const v = debugRender(w, {
      predicate: (c) => {
        n++;
        return c === h;
      },
    });
    expect(n).toBe(1);
    const initial = debugRender(w);
    v.vertices.fill(NaN);
    v.colors.fill(0);
    expect(debugRender(w)).toEqual(initial);
    expect(debugRender(w, { excludeBody: b }).vertices.length).toBe(0);
    expect(debugRender(w, { excludeCollider: h }).colors.length).toBe(0);
    step(w, 0.01);
    const moved = debugRender(w);
    expect(moved.vertices[0]).toBeGreaterThan(initial.vertices[0]!);
    restore(w, saved);
    createWasmStepper()(w, 0.01);
    expect(debugRender(w)).toEqual(moved);
  });
}
