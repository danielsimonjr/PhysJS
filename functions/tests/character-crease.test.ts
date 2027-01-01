import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  characterContactPatches,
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

  const halfSpaces = (dims: 2 | 3, ...planes: { normal: number[]; position: number[] }[]) => {
    const world = createWorld({ dims, gravity: dims === 2 ? [0, 0] : [0, 0, 0] });
    for (const { normal, position } of planes) {
      const body = addBody(world, { type: 'static', position });
      addCollider(world, body, {
        shape: { type: dims === 2 ? 'halfSpace2d' : 'halfSpace', normal },
        density: 1,
      });
    }
    return world;
  };
  const ball = { type: 'sphere' as const, radius: 0.5 };
  const disc = { type: 'circle' as const, radius: 0.5 };

  it('slides along a crease when the motion into a touching plane is tiny', () => {
    const world = halfSpaces(
      3,
      { normal: [0, 1, 0], position: [0, 0, 0] },
      { normal: [1, 0, 0], position: [0, 0, 0] }
    );
    const move = moveCharacter(world, ball, [0.51, 0.51, 0], [-0.1, -5e-8, 1], { skin: 0.01 });
    expect(move.translation[0]).toBeCloseTo(0, 6);
    expect(move.translation[1]).toBeCloseTo(0, 6);
    expect(move.translation[2]).toBeCloseTo(1, 6);
  });

  it('keeps the free direction between two nearly opposite walls', () => {
    const world = halfSpaces(
      3,
      { normal: [1, 0, 0], position: [0, 0, 0] },
      { normal: unitVec([-1, 5e-7, 0]), position: [1.02, 0, 0] }
    );
    const move = moveCharacter(world, ball, [0.51, 0, 0], [0, -1, 1], { skin: 0.01 });
    expect(move.translation[2]).toBeCloseTo(1, 5);
  });

  it('does not report a vertical wall or a slope above the limit as ground', () => {
    const wall = halfSpaces(2, { normal: [-1, 0], position: [1, 0] });
    const jump = moveCharacter(wall, disc, [0, 0], [1, 0.5], { skin: 0.01, maxSlope: Math.PI / 2 });
    expect(jump.hits.length).toBeGreaterThan(0);
    expect(jump.grounded).toBe(false);
    expect(jump.supported).toBe(false);

    const normal = [-Math.sin(0.001), Math.cos(0.001)];
    const incline = halfSpaces(2, { normal, position: [0, 0] });
    const start = normal.map((x) => 0.51 * x);
    const climb = moveCharacter(incline, disc, start, [1, 0], { skin: 0.01, maxSlope: 0 });
    expect(climb.translation[1]!).toBeLessThan(1e-6);
    expect(climb.grounded).toBe(false);
  });

  it('applies the same slope tolerance with and without ground prediction', () => {
    const normal = unitVec([-1e-6, 1]);
    const world = halfSpaces(2, { normal, position: [0, 0] });
    for (const groundPrediction of [0, 0.01]) {
      const options = { skin: 0.01, maxSlope: 0, groundPrediction };
      expect(moveCharacter(world, disc, [0, 0.51], [0.1, -0.1], options).grounded).toBe(true);
    }
  });

  it('keeps the slope limits on two planes in either order', () => {
    const touching = (...normals: number[][]) =>
      normals.map((normal) => ({ normal, position: normal.map((x) => -0.51 * x) }));
    const both = <T>(planes: T[]) => [planes, planes.slice().reverse()];

    // An 84 degree face and an overhang must not lift a horizontal push.
    const steep = touching(
      unitVec([-0.5, -Math.SQRT1_2, 0.5]),
      unitVec([-Math.sqrt(0.99), 0.1, 0])
    );
    for (const order of both(steep)) {
      const move = moveCharacter(halfSpaces(3, ...order), ball, [0, 0, 0], [1, 0, 0.4], {
        skin: 0.01,
      });
      expect(move.translation[1]!).toBeLessThan(1e-6);
      expect(move.translation[0]!).toBeLessThan(1e-6);
    }

    // Two walls turn an uphill push along the slope. It must not become a downhill step.
    const turned = touching(
      unitVec([-0.72967, 0.49952, 0.46698]),
      unitVec([-0.84663, -0.29766, 0.44116]),
      unitVec([-0.09686, 0.99316, 0.06514])
    );
    for (const order of both(turned)) {
      const move = moveCharacter(halfSpaces(3, ...order), ball, [0, 0, 0], [0.67015, 0, 0.42401], {
        skin: 0.01,
        minSlideSlope: Math.PI / 4,
      });
      expect(move.translation[1]!).toBeGreaterThan(-1e-6);
    }

    // A push along a 30 degree slope under an overhang must not slide down.
    const gentle = touching([0.5, Math.sqrt(0.75), 0], [0, -0.6, -0.8]);
    for (const order of both(gentle)) {
      const world = halfSpaces(3, ...order);
      const options = { skin: 0.01, minSlideSlope: Math.PI / 4 };
      const held = moveCharacter(world, ball, [0, 0, 0], [0, -0.2, 1], options);
      expect(held.translation[1]!).toBeGreaterThan(-1e-6);
      // A requested downhill step still moves.
      const down = moveCharacter(world, ball, [0, 0, 0], [0.5, -0.5, 0], options);
      expect(down.translation[1]!).toBeLessThan(-0.1);
    }
  });

  it('does not lift a character that a gentle slope holds beside a wall', () => {
    const slope = [-0.6, 0.8, 0],
      wall = [-0.8, 0, 0.6];
    const at = (normal: number[]) => ({ normal, position: normal.map((x) => -0.51 * x) });
    const options = { skin: 0.01, minSlideSlope: Math.PI / 4 };
    const input = [0.1, -0.05, -1];
    const [slopeFirst, wallFirst] = [
      [slope, wall],
      [wall, slope],
    ].map((order) =>
      moveCharacter(halfSpaces(3, ...order.map(at)), ball, [0, 0, 0], input, options)
    );
    // The wall closes the only level direction along the slope.
    expect(Math.hypot(...slopeFirst!.translation)).toBeLessThan(1e-6);
    expect(wallFirst!.translation).toEqual(slopeFirst!.translation);
    // Without the wall the push along X walks up the slope: input - (input . slope) slope.
    const alone = moveCharacter(halfSpaces(3, at(slope)), ball, [0, 0, 0], input, options);
    for (const [k, x] of [0.04, 0.03, -1].entries()) expect(alone.translation[k]).toBeCloseTo(x, 6);
  });

  it('gives the same motion on a steep face and an overhang in either order', () => {
    const face = unitVec([-0.995, 0.1, 0]),
      overhang = unitVec([0, -0.707, -0.707]);
    const planes = [face, overhang].map((normal) => ({
      normal,
      position: normal.map((x) => -0.51 * x),
    }));
    // The crease direction is [-a, -1, 1] with a = 0.1 / 0.995.
    const a = 0.1 / 0.995;
    const along = (1 - a) / (2 + a * a);
    const moves = [planes, planes.slice().reverse()].map((order) =>
      moveCharacter(halfSpaces(3, ...order), ball, [0, 0, 0], [1, 0, 1], { skin: 0.01 })
    );
    expect(moves[1]!.translation).toEqual(moves[0]!.translation);
    for (const move of moves) {
      expect(move.translation[0]).toBeCloseTo(-a * along, 6);
      expect(move.translation[1]).toBeCloseTo(-along, 6);
      expect(move.translation[2]).toBeCloseTo(along, 6);
      expect(move.hits).toHaveLength(2);
    }
  });

  it('keeps a steep face as an obstacle while its slope rule applies', () => {
    const normals = [unitVec([0.7103, -0.1552, -0.6866]), unitVec([0.2153, 0.4594, -0.8617])];
    const planes = normals.map((normal) => ({ normal, position: normal.map((x) => -0.51 * x) }));
    for (const order of [planes, planes.slice().reverse()]) {
      const move = moveCharacter(
        halfSpaces(3, ...order),
        ball,
        [0, 0, 0],
        [0.0281, -0.1203, 0.624],
        { skin: 0.01 }
      );
      for (const n of normals)
        expect(n.reduce((sum, x, k) => sum + x * move.translation[k]!, 0)).toBeGreaterThan(-1e-7);
      // A motion into the face would need another sweep.
      expect(move.hits).toHaveLength(2);
    }
  });

  it('slides down a steep face under a push into it, alone and beside a wall', () => {
    const face = [-Math.sqrt(0.75), 0.5, 0],
      wall = [0, 0, 1];
    const at = (normal: number[]) => ({ normal, position: normal.map((x) => -0.51 * x) });
    // The push along X stops. The downward part 0.3 slides along the 60 degree face.
    const down = [-0.15 * Math.sqrt(0.75), -0.225];
    for (const normals of [[face], [face, wall], [wall, face]]) {
      const world = halfSpaces(3, ...normals.map(at));
      const input = [1, -0.3, normals.length > 1 ? -0.1 : 0];
      const move = moveCharacter(world, ball, [0, 0, 0], input, { skin: 0.01 });
      expect(move.translation[0]).toBeCloseTo(down[0]!, 6);
      expect(move.translation[1]).toBeCloseTo(down[1]!, 6);
      expect(move.translation[2]).toBeCloseTo(0, 6);
    }
  });

  it('continues a slide at a corner that turns it against the input, in either order', () => {
    const at = (normal: number[], [x, y]: number[]) => ({
      normal,
      position: [x! - 0.51 * normal[0]!, y! - 0.51 * normal[1]!],
    });
    const ramp = [-Math.sqrt(0.75), 0.5];
    // The ramp turns the input [2, 0] into [0.5, sqrt(0.75)]. The corner is halfway along it.
    const corner = [0.25, Math.sqrt(0.75) / 2];
    const first = [-Math.sqrt(0.75), -0.5],
      last = [-Math.cos((40 * Math.PI) / 180), -Math.sin((40 * Math.PI) / 180)];
    const inward = corner[0]! * last[0]! + corner[1]! * last[1]!;
    const expected = corner.map((x, k) => 2 * x - inward * last[k]!);
    for (const order of [
      [first, last],
      [last, first],
    ]) {
      const world = halfSpaces(2, at(ramp, [0, 0]), ...order.map((n) => at(n, corner)));
      const move = moveCharacter(world, disc, [0, 0], [2, 0], {
        skin: 0.01,
        maxSlope: Math.PI / 2,
      });
      expect(move.translation[0]).toBeCloseTo(expected[0]!, 5);
      expect(move.translation[1]).toBeCloseTo(expected[1]!, 5);
    }
  });

  it('projects on two simultaneous planes in either order', () => {
    const planes = [
      [1, 0],
      [Math.sqrt(0.75), 0.5],
    ].map((normal) => ({ normal, position: normal.map((x) => -0.51 * x) }));
    const input = [-0.1, -1];
    const n = planes[1]!.normal;
    const inward = input[0]! * n[0]! + input[1]! * n[1]!;
    for (const order of [planes, planes.slice().reverse()]) {
      const move = moveCharacter(halfSpaces(2, ...order), disc, [0, 0], input, { skin: 0.01 });
      expect(move.translation[0]).toBeCloseTo(input[0]! - inward * n[0]!, 6);
      expect(move.translation[1]).toBeCloseTo(input[1]! - inward * n[1]!, 6);
    }
  });

  it('keeps its support after nudges away from a floor and a wall', () => {
    const wall = { normal: [-1, 0, 0], position: [1, 0, 0] };
    const level = halfSpaces(3, { normal: [0, 1, 0], position: [0, 0, 0] }, wall);
    const floorFirst = moveCharacter(level, ball, [0, 0.51, 0], [1, -0.1, 0.3], {
      skin: 0.01,
      normalNudge: 0.0001,
    });
    expect(floorFirst.grounded).toBe(true);
    expect(floorFirst.supported).toBe(true);

    // The ball meets the wall 4 mm above a 30 degree floor.
    const normal = [0.5, Math.sqrt(0.75), 0];
    const center = [0.44, 0.1, 0.0];
    const gap = 0.51 + 0.05 * (Math.sqrt(0.75) - 0.5) + 0.004;
    const position = center.map((x, k) => x - gap * normal[k]!);
    const inclined = halfSpaces(3, wall, { normal, position });
    const wallFirst = moveCharacter(inclined, ball, center, [0.2, -0.2, 0.3], {
      skin: 0.01,
      normalNudge: 0.0001,
    });
    expect(wallFirst.hits.length).toBeGreaterThan(1);
    expect(wallFirst.grounded).toBe(true);
    expect(wallFirst.supported).toBe(true);
  });

  it('follows moving walls and ceilings in the same way with carryStanding', () => {
    for (const speed of [0.3, -0.3])
      for (const normal of [
        [-1, 0],
        [0, -1],
      ]) {
        const results = [false, true].map((carryStanding) => {
          const world = createWorld({ dims: 2, gravity: [0, 0] });
          const body = addBody(world, {
            type: 'kinematic-velocity',
            position: normal.map((x) => -1 * x),
            linearVelocity: normal.map((x) => -speed * x),
          });
          addCollider(world, body, {
            shape: { type: 'rectangle', halfExtents: [0.2, 0.2] },
            density: 1,
          });
          const heading = normal.map((x) => -0.5 * x);
          return moveCharacter(world, disc, [0, 0], heading, {
            skin: 0.01,
            platformDt: 0.1,
            carryStanding,
          });
        });
        expect(results[0]!.hits.length).toBeGreaterThan(0);
        expect(results[1]!.translation).toEqual(results[0]!.translation);
      }
  });

  it('keeps the full contact polygon of two boxes with a small compound rotation', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const [y, z] = [2e-4, 3e-4];
    const rotation = unitVec([1, 0, y / 2, z / 2]);
    const target = addBody(world, { type: 'dynamic', position: [1.01, 0.1, 0.2], rotation });
    addCollider(world, target, {
      shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
      density: 1,
    });
    const mover = { type: 'box' as const, halfExtents: [0.5, 0.5, 0.5] as const };
    const [patch] = characterContactPatches(world, mover, [0, 0, 0], {}, 0.02);
    // The faces overlap in [-0.4, 0.5] x [-0.3, 0.5].
    const corners = patch!.contacts.map(({ point }) => point.slice(1));
    expect(corners).toHaveLength(4);
    for (const corner of [
      [-0.4, -0.3],
      [-0.4, 0.5],
      [0.5, -0.3],
      [0.5, 0.5],
    ])
      expect(corners.some((c) => Math.hypot(c[0]! - corner[0]!, c[1]! - corner[1]!) < 1e-3)).toBe(
        true
      );
    const move = moveCharacterAndPush(world, mover, [0, 0, 0], [0.3, 0, 0], {
      mass: 5,
      dt: 1 / 60,
      skin: 0.005,
    });
    expect(move.pushes.length).toBeGreaterThan(1);
    expect(getLinearVelocity(world, target)[0]!).toBeGreaterThan(0);
  });

  it('starts clear of the overhang and slides along the crease on the floor', () => {
    const world = halfSpaces(
      3,
      { normal: [0, 1, 0], position: [0, 0, 0] },
      { normal: [-Math.SQRT1_2, -Math.SQRT1_2, 0], position: [1, 0, 0] }
    );
    const move = moveCharacter(world, ball, [-0.24, 0.51, 0], [0.5, -0.1, 1], {
      skin: 0.01,
      maxSlides: 6,
    });
    expect(move.translation[2]).toBeCloseTo(1, 2);
    expect(move.translation[1]).toBeCloseTo(0, 6);
    expect(move.grounded).toBe(true);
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
