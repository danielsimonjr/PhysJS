import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  moveCharacter,
  moveCharacterAndPush,
} from '../src/index';

const unitVec = (v: number[]) => {
  const len = Math.hypot(...v);
  return v.map((x) => x / len);
};

describe('Character controller multi-plane crease sliding, normal-noise guards, descending surfaces and oblique pushes', () => {
  it('stops cleanly at 2D acute concave wedges without oscillation or backtracking', () => {
    for (const nudge of [0, 0.0001]) {
      const world = createWorld({ dims: 2, gravity: [0, 0] });
      // 60-degree V-wedge opening toward -X with apex at x = 1.0.
      const n0 = [-0.5, Math.sqrt(0.75)];
      const n1 = [-0.5, -Math.sqrt(0.75)];
      for (const normal of [n0, n1]) {
        const wall = addBody(world, { type: 'static', position: [1, 0] });
        addCollider(world, wall, { shape: { type: 'halfSpace2d', normal }, density: 1 });
      }
      const move = moveCharacter(world, { type: 'circle', radius: 0.5 }, [-0.5, 0], [3, 0.05], {
        skin: 0.01,
        normalNudge: nudge,
        maxSlides: 10,
      });
      // Circle of radius 0.5 + skin 0.01 fits to x <= 1 - 0.51 / 0.5 = -0.02.
      expect(move.position[0]).toBeLessThanOrEqual(-0.019);
      expect(move.position[0]).toBeGreaterThan(-0.15);
      expect(move.hits.length).toBeLessThanOrEqual(4);
      expect(move.translation[0]).toBeGreaterThan(0);
    }
  });

  it('slides cleanly along 3D acute V-trough creases without stalling', () => {
    for (const nudge of [0, 0.0001]) {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      // Two vertical walls meeting along the +Y axis at x = 1, 60-deg wedge opening toward -X.
      const n0 = [-0.5, 0, Math.sqrt(0.75)];
      const n1 = [-0.5, 0, -Math.sqrt(0.75)];
      for (const normal of [n0, n1]) {
        const wall = addBody(world, { type: 'static', position: [1, 0, 0] });
        addCollider(world, wall, { shape: { type: 'halfSpace', normal }, density: 1 });
      }
      const move = moveCharacter(
        world,
        { type: 'sphere', radius: 0.5 },
        [-0.02, 0, 0],
        [1, 1, 0.02],
        {
          skin: 0.01,
          normalNudge: nudge,
          maxSlides: 5,
        }
      );
      expect(move.translation[1]).toBeCloseTo(1, 2);
      expect(move.hits.length).toBeLessThanOrEqual(3);
    }
  });

  it('slides along a 3D floor + overhanging wall crease while staying grounded', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const floor = addBody(world, { type: 'static', position: [0, 0, 0] });
    addCollider(world, floor, { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1 });
    const overhang = addBody(world, { type: 'static', position: [1, 0, 0] });
    addCollider(world, overhang, {
      shape: { type: 'halfSpace', normal: [-Math.SQRT1_2, -Math.SQRT1_2, 0] },
      density: 1,
    });
    const move = moveCharacter(
      world,
      { type: 'sphere', radius: 0.5 },
      [0.2, 0.51, 0],
      [0.5, -0.1, 1.0],
      { skin: 0.01, maxSlides: 6 }
    );
    expect(move.translation[2]).toBeCloseTo(1.0, 2);
    expect(move.grounded).toBe(true);
    expect(move.hits.length).toBeLessThanOrEqual(4);
  });

  it('prevents tiny normal perturbations from cancelling tangential motion', () => {
    for (const dims of [2, 3] as const) {
      const world = createWorld({ dims, gravity: dims === 2 ? [0, 0] : [0, 0, 0] });
      const normal = unitVec(dims === 2 ? [-1e-6, 1] : [-1e-6, 1, 0]);
      const floor = addBody(world, { type: 'static', position: dims === 2 ? [0, 0] : [0, 0, 0] });
      addCollider(world, floor, {
        shape: dims === 2 ? { type: 'halfSpace2d', normal } : { type: 'halfSpace', normal },
        density: 1,
      });
      const shape =
        dims === 2
          ? { type: 'circle' as const, radius: 0.5 }
          : { type: 'sphere' as const, radius: 0.5 };
      const start = dims === 2 ? [0, 0.51] : [0, 0.51, 0];

      // Flat floor with maxSlope = 0: 1e-6 normal noise must not block horizontal travel.
      const flatMove = moveCharacter(world, shape, start, dims === 2 ? [1, 0] : [1, 0, 0], {
        skin: 0.01,
        maxSlope: 0,
      });
      expect(flatMove.translation[0]).toBeCloseTo(1, 4);
      expect(flatMove.grounded).toBe(true);

      // Gentle floor with minSlideSlope = pi/4 and downward+tangential input: tangential travel survives.
      const slideMove = moveCharacter(world, shape, start, dims === 2 ? [1, -0.2] : [1, -0.2, 0], {
        skin: 0.01,
        minSlideSlope: Math.PI / 4,
      });
      expect(slideMove.translation[0]).toBeCloseTo(1, 3);
      expect(slideMove.grounded).toBe(true);
    }
  });

  it('prevents repeated zero-fraction stalls on descending kinematic platforms when carryStanding is true', () => {
    for (const dims of [2, 3] as const) {
      const world = createWorld({ dims, gravity: dims === 2 ? [0, 0] : [0, 0, 0] });
      const platform = addBody(world, {
        type: 'kinematic-velocity',
        position: dims === 2 ? [0, -0.25] : [0, -0.25, 0],
        linearVelocity: dims === 2 ? [0.15, -0.25] : [0.15, -0.25, 0],
      });
      addCollider(world, platform, {
        shape:
          dims === 2
            ? { type: 'rectangle', halfExtents: [4, 0.25] }
            : { type: 'box', halfExtents: [4, 0.25, 4] },
        density: 1,
      });
      const dt = 1 / 60;
      const shape =
        dims === 2
          ? { type: 'circle' as const, radius: 0.5 }
          : { type: 'sphere' as const, radius: 0.5 };
      const start = dims === 2 ? [0.35, 0.51] : [0.35, 0.51, 0.4];
      const move = moveCharacter(world, shape, start, dims === 2 ? [0.1, -0.2] : [0.1, -0.2, 0], {
        skin: 0.01,
        platformDt: dt,
        carryStanding: true,
        normalNudge: 0.0001,
        maxSlides: 20,
      });
      expect(move.hits.length).toBeLessThanOrEqual(2);
      expect(move.translation[0]).toBeCloseTo(0.1 + 0.15 * dt, 3);
      expect(move.grounded).toBe(true);
    }
  });

  it('slides across overlapping coplanar floor boxes without stalling', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    for (const x of [-1, 1]) {
      const tile = addBody(world, { type: 'static', position: [x, -0.5, 0] });
      addCollider(world, tile, { shape: { type: 'box', halfExtents: [1.2, 0.5, 2] }, density: 1 });
    }
    const move = moveCharacter(
      world,
      { type: 'sphere', radius: 0.5 },
      [-0.5, 0.51, 0],
      [1, -0.1, 0],
      {
        skin: 0.01,
        maxSlides: 10,
      }
    );
    expect(move.translation[0]).toBeCloseTo(1, 3);
    expect(move.grounded).toBe(true);
    expect(move.hits.length).toBeLessThanOrEqual(3);
  });

  it('keeps grounded across grazing coplanar seams and clears it after leaving support', () => {
    const makeTiles = (thirdY?: number) => {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      for (const x of [-1, 1]) {
        const tile = addBody(world, { type: 'static', position: [x, -0.5, 0] });
        addCollider(world, tile, {
          shape: { type: 'box', halfExtents: [1.2, 0.5, 2] },
          density: 1,
        });
      }
      if (thirdY !== undefined) {
        const tile3 = addBody(world, { type: 'static', position: [3.2, thirdY - 0.5, 0] });
        addCollider(world, tile3, {
          shape: { type: 'box', halfExtents: [1.2, 0.5, 2] },
          density: 1,
        });
      }
      return world;
    };

    const sphere = { type: 'sphere' as const, radius: 0.5 };

    // Near-edge start produces a larger grazing normal tilt across the tile seam.
    const nearEdge = moveCharacter(makeTiles(), sphere, [-0.201, 0.51, 0], [1, -0.1, 0], {
      skin: 0.01,
      maxSlides: 10,
    });
    expect(nearEdge.translation[0]).toBeCloseTo(1, 3);
    expect(nearEdge.grounded).toBe(true);
    expect(nearEdge.supported).toBe(true);

    // Outward normalNudge crossing from tile 1 onto coplanar tile 2 stays grounded.
    const nudged = moveCharacter(makeTiles(), sphere, [-0.5, 0.51, 0], [1, -0.1, 0], {
      skin: 0.01,
      normalNudge: 0.0001,
      maxSlides: 10,
    });
    expect(nudged.translation[0]).toBeCloseTo(1, 3);
    expect(nudged.grounded).toBe(true);
    expect(nudged.supported).toBe(true);

    // Crossing tile 1 -> tile 2 -> coplanar tile 3 stays grounded even when tile 3 is never hit.
    const threeTiles = moveCharacter(makeTiles(0), sphere, [-0.5, 0.51, 0], [3.5, -0.1, 0], {
      skin: 0.01,
      maxSlides: 10,
    });
    expect(threeTiles.translation[0]).toBeCloseTo(3.5, 3);
    expect(threeTiles.grounded).toBe(true);
    expect(threeTiles.supported).toBe(true);

    // Walking off the trailing edge into open air clears grounded and supported.
    const offLedge = moveCharacter(makeTiles(), sphere, [-0.5, 0.51, 0], [3.5, -0.1, 0], {
      skin: 0.01,
      maxSlides: 10,
    });
    expect(offLedge.grounded).toBe(false);
    expect(offLedge.supported).toBe(false);

    // Walking onto a 1 mm lower tile without snapToGround clears grounded and supported.
    const lowerTile = moveCharacter(makeTiles(-0.001), sphere, [-0.5, 0.51, 0], [3.5, -0.1, 0], {
      skin: 0.01,
      maxSlides: 10,
    });
    expect(lowerTile.grounded).toBe(false);
    expect(lowerTile.supported).toBe(false);
  });

  it('preserves deterministic oblique push response for compound-rotated boxes and non-box convex movers', () => {
    const makeWorld = (yaw: number) => {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const c = Math.cos(yaw / 2);
      const s = Math.sin(yaw / 2);
      const q = [c, 0, s, 0];
      const rotate = (v: [number, number, number]): [number, number, number] => [
        Math.cos(yaw) * v[0] + Math.sin(yaw) * v[2],
        v[1],
        -Math.sin(yaw) * v[0] + Math.cos(yaw) * v[2],
      ];
      const target = addBody(world, {
        type: 'dynamic',
        position: rotate([1.1, 0.25, 0]),
        rotation: q,
      });
      addCollider(world, target, {
        shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
        density: 1,
      });
      const move = moveCharacterAndPush(
        world,
        { type: 'roundedBox', halfExtents: [0.45, 0.45, 0.45], borderRadius: 0.05 },
        rotate([0, 0, 0]),
        rotate([0.3, 0, 0]),
        {
          rotation: q,
          mass: 5,
          dt: 1 / 60,
          skin: 0.01,
        }
      );
      const lin = getLinearVelocity(world, target);
      const ang = getAngularVelocity(world, target);
      return {
        speed: Math.hypot(...lin),
        spin: Math.hypot(...ang),
        pushCount: move.pushes.length,
      };
    };

    const a = makeWorld(0);
    const b = makeWorld(0.73);
    expect(a.pushCount).toBeGreaterThan(0);
    expect(b.pushCount).toBe(a.pushCount);
    expect(b.speed).toBeCloseTo(a.speed, 4);
    expect(b.spin).toBeCloseTo(a.spin, 4);
  });
});
