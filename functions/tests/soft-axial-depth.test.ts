import { expect, it } from 'bun:test';
import { makePose, pointToWorld } from '../src/collision/pose';
import { axialDepth } from '../src/continuum/soft-axial-overlap';

it('measures signed distances to rotated caps, rims, cone tip and capsule ends', () => {
  for (const q of [
    [1, 0, 0, 0],
    [1, 2, -3, 4],
  ]) {
    const pose = makePose([9, -4, 1], q);
    for (const size of [1e-3, 1, 1e3]) {
      const shape = { halfHeight: 2 * size, radius: 3 * size };
      const depth = (
        type: 'capsule2d' | 'capsule' | 'cylinder' | 'cone',
        x: number,
        y: number,
        z = 0
      ) =>
        axialDepth(pointToWorld(pose, [x * size, y * size, z * size]), { type, ...shape }, pose) /
        size;
      for (const kind of ['capsule2d', 'capsule'] as const) {
        expect(depth(kind, 0, 0)).toBeCloseTo(3, 10);
        expect(depth(kind, 3, -6)).toBeCloseTo(-2, 10);
        expect(depth(kind, 0, 5)).toBeCloseTo(0, 10);
      }
      expect(depth('cylinder', 0, 0)).toBeCloseTo(2, 10);
      expect(depth('cylinder', 0, -6, 6)).toBeCloseTo(-5, 10);
      expect(depth('cylinder', 0, 2, 3)).toBeCloseTo(0, 10);
      expect(depth('cylinder', -2.5, 0)).toBeCloseTo(0.5, 10);
      // In this meridian the sloping side has equation 4x + 3y = 9.
      expect(depth('cone', 0, 0)).toBeCloseTo(1, 10);
      expect(depth('cone', 1, 1)).toBeCloseTo(0.4, 10);
      expect(depth('cone', 2, 1)).toBeCloseTo(-0.4, 10);
      expect(depth('cone', 0, 4)).toBeCloseTo(-1, 10);
      expect(depth('cone', 6, -5)).toBeCloseTo(-5, 10);
      expect(depth('cone', 0, -1)).toBeCloseTo(0, 10);
    }
  }
});
