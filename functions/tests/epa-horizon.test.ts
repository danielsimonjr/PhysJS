import { expect, it } from 'bun:test';
import { shapeDistance } from '../src/index';
import { epa, gjk } from '../src/collision/gjk';
import { directionToWorld, makePose, pointToLocal, pointToWorld } from '../src/collision/pose';
import { shapeProxy, type Proxy } from '../src/collision/proxy';

it('keeps one convex horizon for a grazing cylinder and box corner', () => {
  // The nearly parallel edge produces a flipped triangle at expansion 11
  // when a face just below the visibility tolerance is incorrectly kept.
  const cylinder = makePose(
    [1.0195058760767794, 0.4599745862466967, -1.2794560606776015],
    [0.7072713725473389, 0.00816303408335136, -0.007226161557225257, 0.7068580855014014]
  );
  const box = makePose(
    [1.077252836776764, 0.13718131584293533, -1.3123076425214328],
    [0.9911267240284738, 0.13291774472829695, 0.0007114566592132241, -0.0004288150545498482]
  );
  const radius = 0.305,
    halfHeight = 0.0325;
  const a = shapeProxy({ type: 'cylinder', radius, halfHeight }, cylinder);
  const b = shapeProxy({ type: 'box', halfExtents: [0.09, 0.015, 0.05] }, box);
  // The contact is interior to the cylinder's lateral surface. Its depth
  // follows from the radial distance of the closest corner to the axis.
  const corner = pointToWorld(box, [-0.09, 0.015, -0.05]);
  const [x, y, z] = pointToLocal(cylinder, corner);
  expect(Math.abs(y!)).toBeLessThan(halfHeight);
  const rho = Math.hypot(x!, z!);
  const normal = directionToWorld(cylinder, [x! / rho, 0, z! / rho]);
  expect(radius - rho).toBeCloseTo(1.96737217e-6, 12);
  for (const [first, second, sign] of [
    [a, b, 1],
    [b, a, -1],
  ] as const) {
    const seed = gjk(first, second);
    expect(seed.overlap).toBeTrue();
    let calls = 0;
    // Keep a regression bounded even if the old expansion bug returns.
    const bounded: Proxy = {
      ...first,
      support(d) {
        if (++calls > 20)
          throw new Error('EPA did not converge in the expected number of expansions');
        return first.support(d);
      },
    };
    const hit = epa(bounded, second, seed.simplex)!;
    expect(Math.abs(hit.depth - (radius - rho))).toBeLessThan(1e-9);
    const witness = sign === 1 ? hit.pointB : hit.pointA;
    for (let k = 0; k < 3; k++) {
      expect(Math.abs(hit.normal[k]! - sign * normal[k]!)).toBeLessThan(1e-4);
      expect(Math.abs(witness[k]! - corner[k]!)).toBeLessThan(1e-7);
      expect(hit.pointA[k]! - hit.pointB[k]!).toBeCloseTo(hit.normal[k]! * hit.depth, 9);
    }
  }
});

it('preserves valid axial and radial contacts, separation and shape order', () => {
  const block = { shape: { type: 'box' as const, halfExtents: [1, 1, 1] } };
  const shape = { type: 'cylinder' as const, radius: 0.35, halfHeight: 0.12 };
  for (const gap of [-0.08, -1e-5, 1e-4, 0.02]) {
    for (const [k, extent] of [shape.radius, shape.halfHeight, shape.radius].entries()) {
      const position = [0, 0, 0];
      position[k] = 1 + extent + gap;
      const a = shapeDistance(block, { shape, position });
      const b = shapeDistance({ shape, position }, block);
      expect(a.separation).toBeCloseTo(gap, 7);
      expect(b.separation).toBeCloseTo(gap, 7);
      expect(a.normal[k]!).toBeCloseTo(1, 6);
      expect(b.normal[k]!).toBeCloseTo(-1, 6);
      expect(a.pointA[k]!).toBeCloseTo(1, 7);
      expect(a.pointB[k]!).toBeCloseTo(1 + gap, 7);
    }
  }
});
