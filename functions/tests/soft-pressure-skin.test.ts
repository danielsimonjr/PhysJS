import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  checksum,
  createWorld,
  createWasmSoftStepper,
  softState,
  stepSoftBodies,
  type SoftRecoveryOptions,
} from '../src/index';

const trials = readFileSync(new URL('./fixtures/rapier-pressure-skin.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((line) => {
    const [dim, normal, x, mode, surface, radius, keep, prediction, length, skin, ...expected] =
      line.split(',').map(Number);
    return {
      dim,
      normal,
      x: x!,
      mode,
      surface,
      radius: radius!,
      keep: keep!,
      prediction: prediction!,
      length: length!,
      skin: skin!,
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
    for (const radius of [0, 0.025]) {
      for (const [group, distances] of [
        [0.82],
        [0.92, 0.985],
        [1.005, 1.025],
        [1.045, 1.06, 1.095],
      ].entries()) {
        it(
          name +
            ' ' +
            dims +
            'D changes the area of the pressure patch at radius ' +
            radius +
            ' in group ' +
            group,
          () => {
            const subset = trials.filter(
              (row) => row.dim === dims && row.radius === radius && distances.includes(row.x)
            );
            expect(subset.length).toBe([48, 96, 96, 72][group]!);
            for (const {
              normal,
              x,
              mode,
              surface,
              keep,
              prediction,
              length,
              skin,
              expected,
            } of subset) {
              const w = world();
              // Particle radius contributes to pressure. A collider's contact
              // skin remains an independent material property.
              const options = { ...mesh, particleRadius: radius, collider: { contactSkin: skin } };
              const a = addSoftBody(w, { ...options, positions: box(0, 0.5) });
              const b = addSoftBody(w, { ...options, positions: box(x, 0.3) });
              const pairResponse = normal ? 'rapier-normal' : 'rapier-gradient';
              const patchConstraints = mode === 1 ? 'stand-down' : 'along-normal';
              const result = step(w, [a, b], 1 / 120, {
                iterations: 1,
                surfaceContacts: {
                  recovery: {
                    pairResponse,
                    patchConstraints,
                    overlapSkinVolume: !!surface,
                    overlapKeptDepth: keep,
                    overlapPredictionDistance: prediction * length,
                    maxPatchSpeed: 3 * length,
                  },
                },
              });
              expect(result.recovery!.overlaps.length).toBe(x < 1 ? 1 : 0);
              const actual = [...softState(a).velocities.flat(), ...softState(b).velocities.flat()];
              expect(actual.length).toBe(expected.length);
              expect(Math.max(...actual.map((u, j) => Math.abs(u - expected[j]!)))).toBeLessThan(
                2e-6
              );
            }
          }
        );
      }
    }
  }
  it(dims + 'D validates recovery depth and prediction before stepping', () => {
    const w = world();
    const a = addSoftBody(w, { ...mesh, positions: box(0, 0.5) });
    const before = checksum(w);
    for (const options of [
      { overlapSkinVolume: 2 },
      ...[-0.01, 1.1, NaN, Infinity].map((overlapKeptDepth) => ({ overlapKeptDepth })),
      ...[-1, NaN, Infinity].map((overlapPredictionDistance) => ({ overlapPredictionDistance })),
    ]) {
      expect(() =>
        stepSoftBodies(w, [a], 1 / 120, {
          surfaceContacts: { recovery: options as SoftRecoveryOptions },
        })
      ).toThrow();
      expect(checksum(w)).toBe(before);
    }
  });
}
