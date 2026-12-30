import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  addSoftBody,
  createWorld,
  createWasmSoftStepper,
  getAngularVelocity,
  getLinearVelocity,
  setAxisLocks,
  softState,
  stepSoftBodies,
  type ShapeDescriptor,
} from '../src/index';

const trials = readFileSync(new URL('./fixtures/rapier-rigid-skin.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((line) => {
    const [shape, ...data] = line.split(',');
    const [dim, x, dynamic, radius, skin, surface, keep, ...expected] = data.map(Number);
    return {
      shape,
      dim,
      x: x!,
      dynamic: !!dynamic,
      radius: radius!,
      skin: skin!,
      useSkin: !!surface,
      keep: keep!,
      expected,
    };
  });
const wasm = createWasmSoftStepper();
for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const world = (integrator: 'semi-implicit-euler' | 'angular-momentum' = 'semi-implicit-euler') =>
    createWorld({ dims, gravity: v(0, 0), integrator });
  const square = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const vertices = dims === 2 ? square : [-1, 1].flatMap((z) => square.map((p) => [...p, z]));
  const surface =
    dims === 2
      ? [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 0],
        ]
      : [
          [0, 3, 2],
          [0, 2, 1],
          [4, 5, 6],
          [4, 6, 7],
          [0, 1, 5],
          [0, 5, 4],
          [2, 3, 7],
          [2, 7, 6],
          [0, 4, 7],
          [0, 7, 3],
          [1, 2, 6],
          [1, 6, 5],
        ];

  const box = (x: number, r: number, half = 0.5) =>
    vertices.map((p) => p.map((u, i) => (i === 0 ? x + u * half : r * u)));
  const mesh = { surface, particleRadius: 0, linearDamping: 0, material: { edgeHertz: 0 } };

  for (const [name, step] of [
    ['TS', stepSoftBodies],
    ['WASM', wasm],
  ] as const) {
    for (const shape of ['plane', 'box', 'ball']) {
      for (const dynamic of [false, true]) {
        it(
          name + ' ' + dims + 'D pressure near a ' + (dynamic ? 'moving' : 'fixed') + ' ' + shape,
          () => {
            const cases = trials.filter(
              (t) => t.shape === shape && t.dim === dims && t.dynamic === dynamic
            );
            expect(cases.length).toBe(72);
            for (const { x, radius, skin, useSkin, keep, expected } of cases) {
              const w = world();
              // Surface radius is the stand-off used by the reference patch.
              // Independent particle colliders would generate additional rows.
              const s = addSoftBody(w, { ...mesh, positions: box(x, 0.3) });
              const mass = vertices.length;
              const I = mass * (shape === 'ball' ? 0.25 * (dims === 3 ? 0.4 : 0.5) : 1 / 6);
              const inertia = dims === 2 ? [I] : [I, I, I];
              const h = addBody(w, { type: dynamic ? 'dynamic' : 'static', mass, inertia });
              const geometry: ShapeDescriptor =
                shape === 'box'
                  ? { type: dims === 2 ? 'rectangle' : 'box', halfExtents: v(0.5, 0.5, 0.5) }
                  : shape === 'plane'
                    ? { type: dims === 2 ? 'halfSpace2d' : 'halfSpace', normal: v(1, 0) }
                    : { type: dims === 2 ? 'circle' : 'sphere', radius: 0.5 };
              // Rapier gives the plane translational mass without rotary mobility.
              if (shape === 'plane' && dynamic) setAxisLocks(w, h, { rotation: true });
              addCollider(w, h, {
                shape: geometry,
                density: 1,
                offset: v(shape === 'plane' ? 0.5 : 0, 0),
                contactSkin: skin,
                ...(shape === 'plane' && dynamic
                  ? { massOverride: { mass, centroid: v(-0.5, 0), inertia } }
                  : { contributesMass: false }),
              });
              const result = step(w, [s], 1 / 120, {
                iterations: 1,
                surfaceContacts: {
                  radius,
                  friction: 0,
                  restitution: 0,
                  recovery: {
                    rigidResponse: 'rapier-normal',
                    overlapSkinVolume: useSkin,
                    overlapKeptDepth: keep,
                  },
                },
              });
              const actual = [
                ...getLinearVelocity(w, h),
                ...getAngularVelocity(w, h),
                ...softState(s).velocities.flat(),
              ];
              expect(actual.length).toBe(expected.length);
              expect(Math.max(...actual.map((u, j) => Math.abs(u - expected[j]!)))).toBeLessThan(
                2e-6
              );
              const overlaps = result.recovery!.rigidOverlaps;
              if (x > 1) {
                const pressure =
                  shape !== 'ball' && useSkin && (radius + skin) * (1 - keep) > x - 1;
                expect(overlaps.length).toBe(pressure ? 1 : 0);
                if (pressure) {
                  expect(overlaps[0]!.measure).toBe(0);
                  expect(overlaps[0]!.depth).toBe(0);
                  expect(overlaps[0]!.point[0]).toBeCloseTo(x - 0.5, 10);
                }
              } else {
                expect(overlaps.length).toBe(1);
                expect(overlaps[0]!.measure).toBeGreaterThan(0);
              }
            }
          }
        );
      }
    }
  }
}
