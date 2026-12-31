import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addChain,
  addCollider,
  castMover,
  clipVector,
  collideMover,
  createQueryIndex,
  createWorld,
  solvePlanes,
  type ShapeDescriptor,
} from '../src/index';

describe('castMover', () => {
  for (const dims of [2, 3] as const) {
    const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
    const box = (hx: number, hy: number, hz = 2): ShapeDescriptor =>
      dims === 2
        ? { type: 'rectangle', halfExtents: [hx, hy] }
        : { type: 'box', halfExtents: [hx, hy, hz] };
    const capsule: ShapeDescriptor =
      dims === 2
        ? { type: 'capsule2d', radius: 0.4, halfHeight: 0.5 }
        : { type: 'capsule', radius: 0.4, halfHeight: 0.5 };

    it(`slides along a floor without snagging and hits a wall with mover slop (${dims}D)`, () => {
      const world = createWorld({ dims, gravity: v(0, 0) });
      const floor = addBody(world, { type: 'static', position: v(0, -0.5) });
      addCollider(world, floor, { shape: box(10, 0.5), density: 1 });
      const wall = addBody(world, { type: 'static', position: v(2.5, 1) });
      const wallCol = addCollider(world, wall, { shape: box(0.5, 2), density: 1 });
      // Sensor directly in front of the capsule should be ignored by default.
      const trigger = addBody(world, { type: 'static', position: v(1.0, 0.9) });
      const triggerCol = addCollider(world, trigger, {
        shape: box(0.1, 1),
        density: 1,
        sensor: true,
      });

      const origin = v(0, 0.9); // bottom of capsule touches y = 0 floor
      const index = createQueryIndex(world);

      const res = castMover(world, capsule, origin, v(3, 0));
      expect(index.castMover(capsule, origin, v(3, 0))).toEqual(res);
      expect(res.hit?.collider).toBe(wallCol);
      expect(res.hit?.body).toBe(wall);
      // Wall left face is at x = 2.0, capsule radius = 0.4 -> free travel is 1.6 m,
      // with default moverSlop = 0.005 m and canEncroach = true, travel is within [1.59, 1.605].
      expect(res.fraction * 3).toBeGreaterThan(1.59);
      expect(res.fraction * 3).toBeLessThanOrEqual(1.605);
      expect(res.hit!.normal[0]).toBeCloseTo(-1, 6);

      // Unobstructed cast returns fraction = 1 and no hit.
      const miss = castMover(world, capsule, origin, v(-3, 0));
      expect(miss).toEqual({ fraction: 1 });
      expect(index.castMover(capsule, origin, v(-3, 0))).toEqual(miss);

      // Respects maxFraction cap.
      const capped = castMover(world, capsule, origin, v(3, 0), { maxFraction: 0.4 });
      expect(capped).toEqual({ fraction: 0.4 });
      expect(index.castMover(capsule, origin, v(3, 0), { maxFraction: 0.4 })).toEqual(capped);

      // Opting into sensors detects the trigger before the wall.
      const withSensor = castMover(world, capsule, origin, v(3, 0), { excludeSensors: false });
      expect(withSensor.hit?.collider).toBe(triggerCol);
      expect(withSensor.fraction).toBeLessThan(res.fraction);
    });

    it(`completes a Box mover slide loop into a 90-degree corner (${dims}D)`, () => {
      const world = createWorld({ dims, gravity: v(0, 0) });
      const wallX = addBody(world, { type: 'static', position: v(2.5, 0) });
      addCollider(world, wallX, { shape: box(0.5, 5), density: 1 });
      const wallY = addBody(world, { type: 'static', position: v(0, 2.5) });
      addCollider(world, wallY, { shape: box(5, 0.5), density: 1 });

      let pos = v(0, 0);
      let vel = v(4, 3);
      const dt = 0.5;
      // Two iterations of Box2D/Box3D mover loop: castMover -> advance -> collideMover -> solvePlanes -> clipVector
      for (let iter = 0; iter < 3; iter++) {
        const move = vel.map((x) => x * dt);
        const cast = castMover(world, capsule, pos, move);
        pos = pos.map((x, k) => x + move[k]! * cast.fraction);
        const planes = collideMover(world, capsule, pos, { excludeSensors: true });
        if (planes.length > 0) {
          const solved = solvePlanes(v(0, 0), planes);
          pos = pos.map((x, k) => x + solved.delta[k]!);
          vel = clipVector(vel, solved.planes);
        }
      }
      // Capsule radius = 0.4, halfHeight = 0.5 -> must stay clear of x = 2.0 and y = 2.0.
      expect(pos[0]!).toBeLessThanOrEqual(1.61);
      expect(pos[1]!).toBeLessThanOrEqual(1.11);
      // Should have slid into the corner rather than stopping far away.
      expect(pos[0]!).toBeGreaterThan(1.5);
      expect(pos[1]!).toBeGreaterThan(1.0);
    });
  }

  it('respects one-sided 2D chains and validates options', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const ground = addBody(world, { type: 'static' });
    // One-sided chain front faces right of v0 -> v1; [4, 0] -> [-4, 0] faces +Y.
    addChain(
      world,
      ground,
      [
        [4, 0],
        [-4, 0],
      ],
      {
        ghostBefore: [6, 0],
        ghostAfter: [-6, 0],
      }
    );
    const ball: ShapeDescriptor = { type: 'circle', radius: 0.5 };
    // Moving downward onto the front side hits; moving upward through the back side passes through.
    const down = castMover(world, ball, [0, 1], [0, -2]);
    expect(down.hit).toBeDefined();
    expect(down.fraction).toBeLessThan(0.5);

    const up = castMover(world, ball, [0, -1], [0, 2]);
    expect(up).toEqual({ fraction: 1 });

    // Validation checks
    expect(() =>
      castMover(world, { type: 'halfSpace2d', normal: [0, 1] }, [0, 0], [1, 0])
    ).toThrow();
    expect(() => castMover(world, ball, [0, 1], [1, 0], { maxFraction: 0 })).toThrow();
    expect(() => castMover(world, ball, [0, 1], [1, 0], { maxFraction: 1.5 })).toThrow();
    expect(() => castMover(world, ball, [0, 1], [1, 0], { maxFraction: Number.NaN })).toThrow();
    expect(() => castMover(world, ball, [0, 1], [1, 0], { linearSlop: -0.01 })).toThrow();
  });
});
