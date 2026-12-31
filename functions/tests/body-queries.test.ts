import { describe, expect, test } from 'vitest';
import {
  addBody,
  addCollider,
  addColliders,
  createQueryIndex,
  createWorld,
  getBodySensorOverlaps,
  getPosition,
  overlapBody,
  step,
} from '../src/index';

describe('getBodySensorOverlaps', () => {
  test('lists active sensor overlaps for both sensor owners and visiting bodies in 2D and 3D', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const zoneBody = addBody(world, { type: 'static', position: [0, 0, 0] });
    const zone = addCollider(world, zoneBody, {
      shape: { type: 'box', halfExtents: [2, 2, 2] },
      density: 1,
      sensor: true,
    });
    const player = addBody(world, { type: 'dynamic', position: [0.5, 0, 0] });
    const playerCol = addCollider(world, player, {
      shape: { type: 'sphere', radius: 0.5 },
      density: 1,
    });
    const distant = addBody(world, { type: 'dynamic', position: [10, 0, 0] });
    addCollider(world, distant, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });

    step(world, 1 / 60);

    expect(getBodySensorOverlaps(world, zoneBody)).toEqual([
      { sensor: zone, sensorBody: zoneBody, visitor: playerCol, visitorBody: player },
    ]);
    expect(getBodySensorOverlaps(world, player)).toEqual([
      { sensor: zone, sensorBody: zoneBody, visitor: playerCol, visitorBody: player },
    ]);
    expect(getBodySensorOverlaps(world, distant)).toEqual([]);

    expect(() => getBodySensorOverlaps(world, 9999 as never)).toThrow(RangeError);
  });
});

describe('overlapBody at current and hypothetical transforms', () => {
  test('tests compound bodies at current or overridden position and rotation without mutating the body', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const wallLeft = addBody(world, { type: 'static', position: [-5, 0] });
    const colLeft = addCollider(world, wallLeft, {
      shape: { type: 'rectangle', halfExtents: [0.5, 2] },
      density: 1,
    });
    const wallTop = addBody(world, { type: 'static', position: [0, 5] });
    const colTop = addCollider(world, wallTop, {
      shape: { type: 'rectangle', halfExtents: [2, 0.5] },
      density: 1,
    });

    // Horizontal barbell centered at [0, 0] with spheres at [-1.2, 0] and [+1.2, 0].
    const rover = addBody(world, { type: 'dynamic', position: [0, 0] });
    addColliders(world, rover, [
      { shape: { type: 'circle', radius: 0.5 }, offset: [-1.2, 0], density: 1 },
      { shape: { type: 'circle', radius: 0.5 }, offset: [1.2, 0], density: 1 },
    ]);

    // At current pose [0, 0], overlaps nothing (never reports itself).
    expect(overlapBody(world, rover)).toEqual([]);

    // Hypothetical shift to [-3.5, 0]: left disc is at -4.7 (r=0.5 reaches -5.2), overlaps wallLeft ([-5.5, -4.5]).
    expect(overlapBody(world, rover, { position: [-3.5, 0] })).toEqual([colLeft]);

    // Hypothetical shift to [0, 3.5]: horizontal barbell clears wallTop (y in [4.5, 5.5], max y is 4.0).
    expect(overlapBody(world, rover, { position: [0, 3.5] })).toEqual([]);

    // Rotate 90 degrees at [0, 3.5]: top disc reaches y = 3.5 + 1.2 + 0.5 = 5.2 -> hits wallTop!
    expect(overlapBody(world, rover, { position: [0, 3.5], rotation: [Math.PI / 2] })).toEqual([
      colTop,
    ]);

    // Respects QueryFilter (e.g. excludeBody) alongside self-exclusion.
    expect(
      overlapBody(world, rover, {
        position: [0, 3.5],
        rotation: [Math.PI / 2],
        excludeBody: wallTop,
      })
    ).toEqual([]);

    // QueryIndex supports overlapBody identically.
    const index = createQueryIndex(world);
    expect(index.overlapBody(rover, { position: [0, 3.5], rotation: [Math.PI / 2] })).toEqual([
      colTop,
    ]);

    // Body pose was never mutated.
    expect(getPosition(world, rover)).toEqual([0, 0]);
  });

  test('works in 3D with quaternion rotation override', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const obstacle = addBody(world, { type: 'static', position: [0, 2, 0] });
    const obsCol = addCollider(world, obstacle, {
      shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
      density: 1,
    });

    const beam = addBody(world, { type: 'dynamic', position: [0, 0, 0] });
    addCollider(world, beam, {
      shape: { type: 'box', halfExtents: [2, 0.25, 0.25] },
      density: 1,
    });

    // Horizontal beam along X clears obstacle at y = 2.
    expect(overlapBody(world, beam)).toEqual([]);

    // Rotating 90 deg around Z aligns beam along Y (reaches y = 2), hitting obstacle.
    const qz90 = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
    expect(overlapBody(world, beam, { rotation: qz90 })).toEqual([obsCol]);
  });
});
