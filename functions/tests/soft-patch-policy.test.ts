import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  addSoftBody,
  checksum,
  createWorld,
  createWasmSoftStepper,
  getAngularVelocity,
  getLinearVelocity,
  softState,
  stepSoftBodies,
  type SoftRecoveryOptions,
} from '../src/index';

function samples(file: string) {
  return readFileSync(new URL('./fixtures/rapier-policy-' + file + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .map((row) => row.split(',').map(Number));
}

const pairCases = samples('pairs');
const rigidCases = samples('pace');
const policies = ['keep', 'stand-down', 'along-normal'] as const;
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
  const ids = vertices.map((_, i) => i);
  const box = (x: number, r: number, half = 0.5) =>
    vertices.map((p) => p.map((u, i) => (i === 0 ? x + u * half : r * u)));
  const mesh = { surface, particleRadius: 0, linearDamping: 0, material: { edgeHertz: 0 } };
  if (dims === 3)
    it('keeps material anchors when redirecting a buried cylinder cap contact', () => {
      const run = (patchConstraints: (typeof policies)[number], advance: typeof stepSoftBodies) => {
        const w = world();
        const positions = box(0.8, 0.28).map((p) => p.map((x, i) => (i === 1 ? x + 0.07 : x)));
        const body = addSoftBody(w, { ...mesh, positions });
        const h = addBody(w, { type: 'static' });
        addCollider(w, h, {
          shape: { type: 'cylinder', radius: 0.5, halfHeight: 0.33 },
          density: 1,
          contributesMass: false,
        });
        const report = advance(w, [body], 1 / 120, {
          iterations: 1,
          surfaceContacts: {
            friction: 0,
            restitution: 0,
            recovery: {
              rigidResponse: 'rapier-normal',
              patchConstraints,
              pace: 0.5,
              overlapConstraintPace: 2,
              maxPatchSpeed: 0.2,
            },
          },
        });
        const patch = report.recovery!.rigidOverlaps[0]!;
        expect(patch.targetSpeed).toBeCloseTo(0.2, 10);
        const cap = report.surfaceContacts!.filter((c) => c.face === 5);
        for (const contact of cap) {
          if (patchConstraints === 'along-normal') {
            for (const [i, n] of contact.normal.entries())
              expect(n).toBeCloseTo(patch.impulse[i]! / Math.hypot(...patch.impulse), 10);
          } else expect(contact.normal[1]).toBeCloseTo(1, 10);
        }
        return cap.map((c) => [c.nodes, c.weights, c.point]);
      };
      const kept = run('keep', stepSoftBodies);
      expect(kept.length).toBeGreaterThan(0);
      for (const advance of [stepSoftBodies, wasm]) {
        expect(run('stand-down', advance)).toHaveLength(0);
        expect(run('along-normal', advance)).toEqual(kept);
      }
    });
  for (const [index, patchConstraints] of policies.entries()) {
    const select = ([n, i]: number[]) => n === dims && i === index;
    for (const [name, advance] of [
      ['TS', stepSoftBodies],
      ['Wasm', wasm],
    ] as const) {
      it(
        name + ' ' + dims + 'D ' + patchConstraints + ' compares both sides of the pressure patch',
        () => {
          const subset = pairCases.filter(select);
          expect(subset.length).toBe(96);
          for (const [, , normal, x, pin, swap, rim, pace, ...expected] of subset) {
            const w = world();
            const a = addSoftBody(w, {
              ...mesh,
              positions: box(0, swap ? rim! : 0.5),
              pinned: pin ? ids : [],
            });
            const b = addSoftBody(w, { ...mesh, positions: box(x!, swap ? 0.5 : rim!) });
            const pairResponse = normal ? 'rapier-normal' : 'rapier-gradient';
            const report = advance(w, [a, b], 1 / 120, {
              iterations: 1,
              surfaceContacts: { recovery: { pace: pace!, patchConstraints, pairResponse } },
            });
            expect(report.recovery!.overlaps[0]!.targetSpeed).toBeLessThanOrEqual(
              (index ? 3 : pace!) + 1e-12
            );
            const actual = [...softState(a).velocities.flat(), ...softState(b).velocities.flat()];
            expect(actual.length).toBe(expected.length);
            expect(Math.max(...actual.map((x, i) => Math.abs(x - expected[i]!)))).toBeLessThan(
              2e-6
            );
          }
        }
      );
      it(
        name + ' ' + dims + 'D ' + patchConstraints + ' compares pace changes and reaction torque',
        () => {
          const subset = rigidCases.filter(select);
          expect(subset.length).toBe(96);
          let residual = 0;
          for (const [, , normal, x, mobile, pace, multiplier, ...expected] of subset) {
            const w = world();
            const positions = box(x!, 0.195).map((p) => p.map((u, i) => (i === 1 ? u + 0.055 : u)));
            const s = addSoftBody(w, { ...mesh, positions });
            const I = ids.length / 6;
            const h = addBody(w, {
              type: mobile ? 'dynamic' : 'static',
              mass: ids.length,
              inertia: dims === 2 ? [I] : [I, I, I],
            });
            addCollider(w, h, {
              shape: { type: dims === 2 ? 'rectangle' : 'box', halfExtents: v(0.5, 0.5, 0.5) },
              density: 1,
              contributesMass: false,
            });
            const rigidResponse = normal ? 'rapier-normal' : 'rapier-gradient';
            const report = advance(w, [s], 1 / 120, {
              iterations: 1,
              surfaceContacts: {
                friction: 0,
                restitution: 0,
                recovery: {
                  pace: pace!,
                  overlapConstraintPace: multiplier!,
                  rigidResponse,
                  patchConstraints,
                },
              },
            });
            const cap = index ? 3 : pace! * multiplier!;
            expect(report.recovery!.rigidOverlaps[0]!.targetSpeed).toBeLessThanOrEqual(cap + 1e-12);
            const linear = Array.from(getLinearVelocity(w, h)),
              spin = Array.from(getAngularVelocity(w, h));
            const velocities = softState(s).velocities;
            const actual = [...linear, ...spin, ...velocities.flat()];
            expect(actual.length).toBe(expected.length);
            const error = Math.max(...actual.map((u, i) => Math.abs(u - expected[i]!)));
            // The deeper spatial overlap also touches a side face. The order
            // and locations of those local reactions differ between solvers.
            if (dims === 2 || x! > 0.9 || (normal && (index !== 0 || !mobile)))
              expect(error).toBeLessThan(2e-6);
            if (error >= 2e-6) residual++;
            expect(error).toBeLessThan(index === 0 ? 0.757 : 0.792);
            if (mobile) {
              for (const [axis, speed] of linear.entries())
                expect(
                  velocities.reduce((u, p) => u + p[axis]!, 0) + ids.length * speed
                ).toBeCloseTo(0, 10);
              for (const [i, omega] of spin.entries()) {
                const a = dims === 2 ? 0 : (i + 1) % 3,
                  b = dims === 2 ? 1 : (i + 2) % 3;
                const moment = velocities.reduce(
                  (u, p, j) => u + positions[j]![a]! * p[b]! - positions[j]![b]! * p[a]!,
                  0
                );
                expect(moment + omega * I).toBeCloseTo(0, 9);
              }
            }
          }
          expect(residual).toBeLessThanOrEqual(dims === 2 ? 0 : index === 0 ? 28 : 24);
        }
      );
    }
  }
  it(dims + 'D validates pressure policy and derived cap before stepping', () => {
    const w = world();
    const s = addSoftBody(w, { ...mesh, positions: box(0, 0.5) });
    const before = checksum(w);
    for (const bad of [
      { patchConstraints: 'unknown' },
      { patchConstraints: null },
      { overlapConstraintPace: -1 },
      { overlapConstraintPace: Infinity },
      { patchConstraints: 'keep', pace: 1e305, overlapConstraintPace: 1e305 },
    ]) {
      expect(() =>
        stepSoftBodies(w, [s], 1 / 120, {
          surfaceContacts: { recovery: bad as SoftRecoveryOptions },
        })
      ).toThrow();
      expect(checksum(w)).toBe(before);
    }
  });
}
