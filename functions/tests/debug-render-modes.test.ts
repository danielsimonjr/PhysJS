import { describe, expect, test } from 'vitest';
import {
  addBody,
  addCollider,
  addJoint,
  createWorld,
  debugRender,
  DebugRenderMode,
} from '../src/index';

describe('DebugRenderMode flags on debugRender', () => {
  test('DEFAULT preserves exact legacy output and individual layer flags isolate axes, shapes, joints, AABBs and contacts in 2D and 3D', () => {
    for (const dims of [2, 3] as const) {
      const world = createWorld({ dims, gravity: [0, 0, 0].slice(0, dims) });
      const a = addBody(world, { type: 'dynamic', position: dims === 2 ? [0, 0] : [0, 0, 0] });
      const b = addBody(world, { type: 'dynamic', position: dims === 2 ? [0.8, 0] : [0.8, 0, 0] });
      addCollider(world, a, {
        shape:
          dims === 2
            ? { type: 'rectangle', halfExtents: [0.5, 0.5] }
            : { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
        density: 1,
      });
      addCollider(world, b, {
        shape:
          dims === 2
            ? { type: 'rectangle', halfExtents: [0.5, 0.5] }
            : { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
        density: 1,
      });
      addJoint(world, {
        type: 'distance',
        bodyA: a,
        bodyB: b,
        anchorA: dims === 2 ? [0, 0] : [0, 0, 0],
        anchorB: dims === 2 ? [0, 0] : [0, 0, 0],
        collideConnected: true,
      });

      const legacy = debugRender(world);
      const explicitDefault = debugRender(world, { mode: DebugRenderMode.DEFAULT });
      expect(explicitDefault).toEqual(legacy);

      const none = debugRender(world, { mode: DebugRenderMode.NONE });
      expect(none.vertices.length).toBe(0);
      expect(none.colors.length).toBe(0);

      const axesOnly = debugRender(world, { mode: DebugRenderMode.RIGID_BODY_AXES });
      // 2 bodies * dims axes * 2 endpoints * dims coordinates
      expect(axesOnly.vertices.length).toBe(2 * dims * 2 * dims);

      const shapesOnly = debugRender(world, { mode: DebugRenderMode.COLLIDER_SHAPES });
      // 2D rectangle: 4 edges; 3D box: 12 edges
      const edgesPerBox = dims === 2 ? 4 : 12;
      expect(shapesOnly.vertices.length).toBe(2 * edgesPerBox * 2 * dims);

      const jointsOnly = debugRender(world, { mode: DebugRenderMode.JOINTS });
      // 1 joint -> 3 segments (originA->x, x->y, y->originB)
      expect(jointsOnly.vertices.length).toBe(3 * 2 * dims);

      expect(
        axesOnly.vertices.length + shapesOnly.vertices.length + jointsOnly.vertices.length
      ).toBe(legacy.vertices.length);

      const aabbsOnly = debugRender(world, { mode: DebugRenderMode.COLLIDER_AABBS });
      expect(aabbsOnly.vertices.length).toBe(2 * edgesPerBox * 2 * dims);
      expect(aabbsOnly.colors.length).toBe(2 * edgesPerBox * 2 * 4);

      const contactsOnly = debugRender(world, { mode: DebugRenderMode.CONTACTS });
      expect(contactsOnly.vertices.length).toBeGreaterThan(0);
      expect(contactsOnly.colors.length).toBe((contactsOnly.vertices.length / dims) * 4);

      const all = debugRender(world, { mode: DebugRenderMode.ALL });
      expect(all.vertices.length).toBe(
        legacy.vertices.length + aabbsOnly.vertices.length + contactsOnly.vertices.length
      );
    }
  });

  test('skips infinite half-space AABBs, respects query filters on contacts/AABBs and rejects invalid mode masks', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const ground = addBody(world, { type: 'static' });
    addCollider(world, ground, {
      shape: { type: 'halfSpace', normal: [0, 1, 0] },
      density: 1,
    });
    const ball = addBody(world, { type: 'dynamic', position: [0, 0.4, 0] });
    addCollider(world, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });

    // Half-space has infinite bounds so only the sphere's AABB (12 edges) is emitted.
    const aabbs = debugRender(world, { mode: DebugRenderMode.COLLIDER_AABBS });
    expect(aabbs.vertices.length).toBe(12 * 2 * 3);

    // Contacts between ground and ball are emitted when both are selected, omitted when ball is excluded.
    const contacts = debugRender(world, { mode: DebugRenderMode.CONTACTS });
    expect(contacts.vertices.length).toBeGreaterThan(0);
    const filteredContacts = debugRender(world, {
      mode: DebugRenderMode.CONTACTS,
      excludeBody: ball,
    });
    expect(filteredContacts.vertices.length).toBe(0);

    // Invalid mode values throw.
    expect(() => debugRender(world, { mode: -1 })).toThrow(RangeError);
    expect(() => debugRender(world, { mode: 1 << 20 })).toThrow(RangeError);
    expect(() => debugRender(world, { mode: 'all' as unknown as number })).toThrow(TypeError);
  });
});
