import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  createQueryIndex,
  createWorld,
  getPosition,
  moveCharacter,
  shapeCast,
  stepContinuous,
  type World,
} from '../src/index';
import { manifoldPoints, proximity } from '../src/collision/narrowphase';
import { makePose } from '../src/collision/pose';
import { shapeProxy } from '../src/collision/proxy';

function rectangle(x: number, y: number, angle: number, width: number, height: number) {
  const pose = makePose([x, y, 0], [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)]);
  return shapeProxy({ type: 'rectangle', halfExtents: [width, height] }, pose);
}

function supportGap(a: number[][], b: number[][], nx: number, ny: number) {
  const project = (p: number[]) => nx * p[0]! + ny * p[1]!;
  return Math.min(...b.map(project)) - Math.max(...a.map(project));
}

it('agrees with independent planar projections for rotated boxes, including parallel and near-parallel edges', () => {
  // For overlapping boxes, the greatest signed face gap is the negative
  // penetration depth. For separated boxes the separating direction may
  // also join two vertices. Check its witnesses against the supports.
  for (const angle of [0, Math.PI / 2, Math.PI, -0.23, 2.1]) {
    const a = rectangle(0, 0, angle, 1.7, 0.35);
    for (const delta of [0, 1e-6, 0.4, Math.PI / 2, Math.PI - 1e-6]) {
      for (const [x, y] of [
        [0.5, 0.2],
        [1.9, -0.5],
        [-0.6, 1.4],
        [2.8, 1.3],
      ] as const) {
        const b = rectangle(x, y, angle + delta, 0.5, 0.7);
        const near = proximity(a, b);
        const reversed = proximity(b, a);
        const normals = [angle, angle + delta].flatMap((theta) =>
          [0, 1, 2, 3].map((i) => theta + (i * Math.PI) / 2)
        );
        const gap = Math.max(
          ...normals.map((theta) =>
            supportGap(a.planar!, b.planar!, Math.cos(theta), Math.sin(theta))
          )
        );
        expect(near.separation <= 0).toBe(gap <= 0);
        expect(reversed.separation).toBeCloseTo(near.separation, 9);
        expect(Math.hypot(...near.normal)).toBeCloseTo(1, 9);
        expect(supportGap(a.planar!, b.planar!, near.normal[0]!, near.normal[1]!)).toBeCloseTo(
          near.separation,
          9
        );
        if (gap <= 0) {
          expect(near.separation).toBeCloseTo(gap, 9);
          const points = manifoldPoints(a, b, near, 0);
          expect(points[0]!.depth).toBeCloseTo(-gap, 9);
          expect(points.length).toBeLessThanOrEqual(2);
        }
      }
    }
  }
});

const satellite = { type: 'circle', radius: 0.1 } as const;
const orbit = { pivot: [0, 0], angularDisplacement: [2 * Math.PI] };
function obstacle(position: number[], radius: number) {
  const world = createWorld({ dims: 2 });
  const body = addBody(world, { type: 'static', position });
  addCollider(world, body, { shape: { type: 'circle', radius }, density: 1 });
  return world;
}

it('preserves narrow orbital clearance over a complete revolution', () => {
  const w = obstacle([0, 0], 1.8999);
  expect(shapeCast(w, satellite, [2, 0], [0, 0], orbit)).toBeUndefined();
  expect(createQueryIndex(w).shapeCast(satellite, [2, 0], [0, 0], orbit)).toBeUndefined();
});

function movingCircles(speed: number) {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const rotor = addBody(w, {
    type: 'kinematic-velocity',
    linearVelocity: [0.5, 0],
    angularVelocity: [2 * Math.PI],
  });
  addCollider(w, rotor, { shape: satellite, density: 1, offset: [2, 0] });
  const b = addBody(w, { type: 'dynamic', linearVelocity: [speed, 0] });
  addCollider(w, b, { shape: { type: 'circle', radius: 1.8999 }, density: 1 });
  return { w, b };
}

it('keeps relative translation when two moving circles have a narrow orbital clearance', () => {
  const { w, b } = movingCircles(0.50005);
  // Relative drift is 0.00005 m and the initial clearance is twice as large.
  stepContinuous(w, 1);
  expect(getPosition(w, b)[0]).toBeCloseTo(0.50005, 9);
  expect(getPosition(w, b)[1]).toBeCloseTo(0, 9);
});

it('resolves a near-grazing orbital impact without refining the same contact indefinitely', () => {
  const { w, b } = movingCircles(0.50015);
  // Unimpeded relative travel exceeds the radial clearance by 0.00005 m.
  stepContinuous(w, 1);
  expect(w.time).toBeCloseTo(1, 12);
  const [x, y] = getPosition(w, b);
  expect(Math.hypot(x! - 2.5, y!)).toBeGreaterThanOrEqual(1.9999 - 1e-6);
});

it('skips only the initial separating touch on a circular trajectory', () => {
  const w = obstacle([2, -0.2], 0.1);
  expect(shapeCast(w, satellite, [2, 0], [0, 0], orbit)?.fraction).toBe(0);
  const options = { ...orbit, slide: true };
  // The two intersections are symmetric about the ray to (2, -0.2).
  const hit = shapeCast(w, satellite, [2, 0], [0, 0], options);
  expect(hit?.fraction).toBeCloseTo(1 - Math.atan(0.1) / Math.PI, 7);
  expect(createQueryIndex(w).shapeCast(satellite, [2, 0], [0, 0], options)).toEqual(hit);
  expect(
    shapeCast(w, satellite, [2, 0], [0, 0], { ...options, angularDisplacement: [Math.PI] })
  ).toBeUndefined();
});

function platform(w: World, x: number, y: number, halfExtents: number[]) {
  addCollider(w, addBody(w, { type: 'static', position: [x, y] }), {
    shape: { type: 'rectangle', halfExtents },
    density: 1,
  });
}

for (const height of [0.05, 0.4])
  it('walks onto a ' + height + ' m tread without launching off its corner', () => {
    const world = createWorld({ dims: 2 });
    platform(world, 0, -1, [5, 1]);
    platform(world, 2, height / 2, [1, height / 2]);
    const move = moveCharacter(world, { type: 'circle', radius: 0.25 }, [0, 0.251], [1.75, 0], {
      autostep: { maxHeight: 0.4, minWidth: 0.35 },
    });
    expect(move.position[0]).toBeCloseTo(1.75, 6);
    expect(move.position[1]).toBeCloseTo(height + 0.251, 6);
    expect(move.grounded).toBe(true);
  });
