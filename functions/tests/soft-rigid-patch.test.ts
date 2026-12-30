import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  addSoftBody,
  createWorld,
  softState,
  stepSoftBodies,
  createWasmSoftStepper,
  getLinearVelocity,
  getAngularVelocity,
  checksum,
} from '../src/index';
const samples = ['rapier-rigid-patch.csv', 'rapier-axial-patch.csv']
  .map((file) => readFileSync(new URL('./fixtures/' + file, import.meta.url), 'utf8'))
  .join('')
  .trim()
  .split('\n')
  .map((row) => {
    const [dimension, kind, shape, normal, x, rim, offset, speed, ...expected] = row.split(',');
    return {
      dim: Number(dimension),
      kind,
      shape,
      normal: normal === '1',
      x: Number(x),
      rim: Number(rim),
      offset: Number(offset),
      speed: Number(speed),
      radius: 0.5,
      angle: 0,
      expected: expected.map(Number),
    };
  });
const rotated = readFileSync(new URL('./fixtures/rapier-sphere-sites.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((row) => {
    const [kind, normal, x, rim, offset, speed, radius, angle, ...expected] = row.split(',');
    return {
      dim: 3,
      kind,
      shape: 'ball',
      normal: normal === '1',
      x: Number(x),
      rim: Number(rim),
      offset: Number(offset),
      speed: Number(speed),
      radius: Number(radius),
      angle: Number(angle),
      expected: expected.map(Number),
    };
  });
const wasm = createWasmSoftStepper();
const dt = 1 / 120;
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
  const ids = vertices.map((_, i) => i);
  const box = (x: number, r: number, half = 0.5) =>
    vertices.map((p) => p.map((u, i) => (i === 0 ? x + u * half : r * u)));
  const mesh = { surface, particleRadius: 0, linearDamping: 0, material: { edgeHertz: 0 } };
  // Remaining 3D differences are counted and bounded separately. In particular,
  // probe the complete velocity arrays, not only averages on the soft body.
  for (const normal of [true, false])
    for (const label of dims === 3
      ? ['box', 'plane', 'ball', 'rotated sphere', 'capsule', 'cylinder', 'cone']
      : ['box', 'plane', 'ball', 'capsule']) {
      const tilted = label === 'rotated sphere';
      const shape = tilted ? 'ball' : label;
      const axial = shape === 'capsule' || shape === 'cylinder' || shape === 'cone';
      const group = (tilted ? rotated : samples).filter(
        (t) => t.normal === normal && t.shape === shape && t.dim === dims
      );
      const rigidResponse = normal ? 'rapier-normal' : 'rapier-gradient';
      const options = {
        iterations: 1,
        surfaceContacts: {
          deformable: true,
          friction: 0,
          restitution: 0,
          recovery: { rigidResponse },
        },
      } as const;
      const limits =
        dims === 3 && axial
          ? shape === 'capsule'
            ? ([4, 0.250001] as const)
            : shape === 'cylinder'
              ? normal
                ? ([6, 0.219] as const)
                : ([14, 0.364] as const)
              : ([13, normal ? 2.059 : 2.11] as const)
          : tilted
            ? ([3, normal ? 0.194 : 0.22] as const)
            : dims === 2 || shape === 'plane'
              ? ([0, 2e-6] as const)
              : shape === 'box'
                ? normal
                  ? ([3, 1.558] as const)
                  : ([12, 1.936] as const)
                : normal
                  ? ([2, 0.250001] as const)
                  : ([3, 0.250001] as const);
      for (const [name, advance] of [
        ['TS', stepSoftBodies],
        ['Wasm', wasm],
      ] as const) {
        it(
          name +
            ' ' +
            dims +
            'D ' +
            label +
            ' compares ' +
            rigidResponse +
            ' with all Rapier support velocities',
          () => {
            expect(group.length).toBe(axial ? 36 : tilted ? 96 : shape === 'plane' ? 48 : 72);
            let residuals = 0;
            for (const { x, rim, offset, speed, radius, angle, kind, expected } of group) {
              const w = world();
              const co = Math.cos(angle),
                si = Math.sin(angle);
              const positions = box(x, rim).map(([px, y, z = 0]) =>
                v(px!, co * y! - si * z + offset, si * y! + co * z)
              );
              const s = addSoftBody(w, { ...mesh, positions });
              const I =
                ids.length *
                (shape === 'ball' ? radius * radius * (dims === 2 ? 0.5 : 0.4) : 1 / 6);
              const h = addBody(w, {
                type:
                  kind === 'fixed'
                    ? 'static'
                    : kind === 'dynamic'
                      ? 'dynamic'
                      : 'kinematic-velocity',
                mass: ids.length,
                inertia: dims === 2 ? [I] : [I, I, I],
                linearVelocity: v(kind === 'kinematicVelocityBased' ? speed : 0, 0),
              });
              const geom = axial
                ? ({
                    type: dims === 2 ? ('capsule2d' as const) : shape,
                    radius,
                    halfHeight: 0.33,
                  } as const)
                : shape === 'box'
                  ? {
                      type: dims === 2 ? ('rectangle' as const) : ('box' as const),
                      halfExtents: v(0.5, 0.5, 0.5),
                    }
                  : shape === 'ball'
                    ? { type: dims === 2 ? ('circle' as const) : ('sphere' as const), radius }
                    : {
                        type: dims === 2 ? ('halfSpace2d' as const) : ('halfSpace' as const),
                        normal: v(1, 0),
                      };
              addCollider(w, h, {
                shape: geom,
                density: 1,
                // Both bodies use an inertia about the origin. The native cone
                // is centered on its height, the PhysJS cone on its mass.
                offset: v(shape === 'plane' ? 0.5 : 0, shape === 'cone' ? -0.165 : 0),
                contributesMass: false,
              });
              const report = advance(w, [s], dt, options);
              // The widest cone section in the box is at its lower end.
              // For a separated pair verify the undisturbed motion too.
              if (shape === 'cone' && x - 0.5 > 0.5 * Math.min(1, (0.33 - offset + rim) / 0.66)) {
                expect(report.recovery!.rigidOverlaps).toHaveLength(0);
                expect(report.surfaceContacts).toHaveLength(0);
                const actual = [
                  ...getLinearVelocity(w, h),
                  ...getAngularVelocity(w, h),
                  ...softState(s).velocities.flat(),
                ];
                expect(actual).toHaveLength(expected.length);
                for (const [i, value] of actual.entries())
                  expect(value).toBeCloseTo(expected[i]!, 6);
                continue;
              }
              const hit = report.recovery!.rigidOverlaps[0]!;
              expect(hit.pairResponse).toBe(rigidResponse);
              const velocities = softState(s).velocities;
              const linear = Array.from(getLinearVelocity(w, h));
              const angular = Array.from(getAngularVelocity(w, h));
              const actual = [...linear, ...angular, ...velocities.flat()];
              expect(actual.length).toBe(expected.length);
              const error = Math.max(...actual.map((u, i) => Math.abs(u - expected[i]!)));
              if (
                (tilted || shape === 'capsule' || (normal && shape === 'cylinder')) &&
                kind !== 'kinematicVelocityBased'
              )
                expect(error).toBeLessThan(2e-6);
              if (error >= 2e-6) residuals++;
              expect(error).toBeLessThan(limits[1]);
              // Surface reports carry the complementary approach reactions. The
              // patch and all local rows must account for the same change of momentum.
              for (const [axis, value] of linear.entries()) {
                const particles = velocities.reduce((a, p) => a + p[axis]!, 0);
                const reaction = report.surfaceContacts!.reduce(
                  (v, c) => v + c.impulse[axis]!,
                  hit.impulse[axis]!
                );
                expect(particles + reaction).toBeCloseTo(0, 10);
                if (kind === 'dynamic') expect(reaction).toBeCloseTo(ids.length * value, 10);
              }
              if (kind === 'dynamic')
                for (const [j, omega] of angular.entries()) {
                  const a = dims === 2 ? 0 : (j + 1) % 3,
                    b = dims === 2 ? 1 : (j + 2) % 3;
                  const spin = velocities.reduce(
                    (sum, v, i) => sum + positions[i]![a]! * v[b]! - positions[i]![b]! * v[a]!,
                    0
                  );
                  expect(spin + omega * I).toBeCloseTo(0, 9);
                }
            }
            expect(residuals).toBeLessThanOrEqual(limits[0]);
          }
        );
      }
    }
  it(dims + 'D rejects invalid rigid patch modes without mutation', () => {
    const w = world(),
      body = addSoftBody(w, { ...mesh, positions: box(0, 0.5) });
    const before = checksum(w);
    expect(() =>
      stepSoftBodies(w, [body], dt, {
        surfaceContacts: { recovery: { rigidResponse: 'invalid' as never } },
      })
    ).toThrow();
    expect(checksum(w)).toEqual(before);
  });
}
