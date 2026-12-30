import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  addSoftBody,
  createWorld,
  createWasmSoftStepper,
  getAngularVelocity,
  getLinearVelocity,
  softState,
  stepSoftBodies,
} from '../src/index';

const samples = readFileSync(
  new URL('./fixtures/rapier-sphere-centers.csv', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .map((line) => {
    const [support, ...values] = line.split(',');
    const [normal, x, rim, offset, mode, radius, angle, ...expected] = values.map(Number);
    return {
      support,
      normal,
      x: x!,
      rim: rim!,
      offset: offset!,
      mode,
      radius: radius!,
      angle: angle!,
      expected,
    };
  });
const face = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
const surface = [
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
const supports = ['fixed', 'dynamic', 'kinematicVelocityBased'];
const policies = ['keep', 'stand-down', 'along-normal'] as const;
const wasm = createWasmSoftStepper();
for (const [backend, step] of [
  ['TS', stepSoftBodies],
  ['WASM', wasm],
] as const) {
  for (const [index, patchConstraints] of policies.entries()) {
    for (const [kind, support] of supports.entries()) {
      for (const normal of [0, 1]) {
        const rigidResponse = normal ? 'rapier-normal' : 'rapier-gradient';
        it(
          [
            backend,
            patchConstraints,
            support,
            rigidResponse,
            'checks enclosed and exterior sphere centers',
          ].join(' '),
          () => {
            const trials = samples.filter(
              (r) => r.mode === index && r.support === support && r.normal === normal
            );
            expect(trials.length).toBe(72);
            let enclosed = 0,
              residuals = 0;
            for (const { x, rim, offset, radius, angle, expected } of trials) {
              const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
              const co = Math.cos(angle),
                si = Math.sin(angle);
              const positions = [-1, 1].flatMap((z) =>
                face.map(([u, y]) => [
                  x + 0.5 * u!,
                  offset + rim * (co * y! - si * z),
                  rim * (si * y! + co * z),
                ])
              );
              const soft = addSoftBody(w, {
                surface,
                positions,
                particleRadius: 0,
                linearDamping: 0,
                material: { edgeHertz: 0 },
              });
              const I = 8 / 6;
              const h = addBody(w, {
                type: kind === 0 ? 'static' : kind === 1 ? 'dynamic' : 'kinematic-velocity',
                mass: 8,
                inertia: [I, I, I],
                linearVelocity: [kind === 2 ? 0.25 : 0, 0, 0],
              });
              addCollider(w, h, {
                shape: { type: 'sphere', radius },
                density: 1,
                contributesMass: false,
              });
              const report = step(w, [soft], 1 / 120, {
                iterations: 1,
                surfaceContacts: {
                  friction: 0,
                  restitution: 0,
                  recovery: {
                    rigidResponse,
                    patchConstraints,
                    pace: 0.5,
                    overlapConstraintPace: 1,
                  },
                },
              });
              const v = getLinearVelocity(w, h),
                omega = getAngularVelocity(w, h),
                particles = softState(soft).velocities;
              const actual = [...v, ...omega, ...particles.flat()];
              expect(actual.length).toBe(expected.length);
              const err = Math.max(...actual.map((value, i) => Math.abs(value - expected[i]!)));
              if (err > 2e-6) residuals++;
              if (x < 0.5 && Math.abs(offset) * Math.max(Math.abs(co), Math.abs(si)) < rim) {
                enclosed++;
                expect(report.surfaceContacts).toHaveLength(0);
                expect(err).toBeLessThan(2.1e-6);
              } else expect(err).toBeLessThan(normal ? 0.103 : index === 0 ? 0.388 : 1.512);
              if (support === 'dynamic')
                for (const [i, linear] of v.entries()) {
                  const a = (i + 1) % 3,
                    b = (i + 2) % 3;
                  expect(particles.reduce((p, u) => p + u[i]!, 8 * linear)).toBeCloseTo(0, 10);
                  const angular = particles.reduce(
                    (s, u, j) => s + positions[j]![a]! * u[b]! - positions[j]![b]! * u[a]!,
                    I * omega[i]!
                  );
                  expect(angular).toBeCloseTo(0, 9);
                }
            }
            expect(enclosed).toBe(45);
            const limits = normal
              ? [
                  [0, 3, 1],
                  [0, 2, 1],
                  [0, 2, 1],
                ]
              : [
                  [14, 16, 16],
                  [15, 17, 17],
                  [14, 17, 16],
                ];
            expect(residuals).toBeLessThanOrEqual(limits[index]![kind]!);
          }
        );
      }
    }
  }
}
