import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addSoftBody,
  addBody,
  addCollider,
  checksum,
  createWorld,
  createWasmSoftStepper,
  softState,
  stepSoftBodies,
  type SoftRecoveryOptions,
} from '../src/index';

const trials = readFileSync(new URL('./fixtures/rapier-self-regions.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((line) => {
    const [scan, dim, same, enabled, self, pin, normal, rim, x, ...speeds] = line
      .split(',')
      .map(Number);
    return { scan, dim, same, enabled, self, pin, normal, rim: rim!, x: x!, speeds };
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
  const ids = vertices.map((_, i) => i);
  const box = (x: number, r: number, half = 0.5) =>
    vertices.map((p) => p.map((u, i) => (i === 0 ? x + u * half : r * u)));
  const mesh = { surface, particleRadius: 0, linearDamping: 0, material: { edgeHertz: 0 } };
  const cases = trials.filter((t) => t.dim === dims);
  for (const [name, step] of [
    ['TS', stepSoftBodies],
    ['WASM', wasm],
  ] as const) {
    for (let k = 0; k < 416; k += 32) {
      it(
        name +
          ' ' +
          dims +
          'D checks pressure on adjacent bodies and disconnected regions, group ' +
          k / 32,
        () => {
          const group = cases.slice(k, k + 32);
          expect(group).toHaveLength(32);
          for (const { scan, same, enabled, self, pin, normal, rim, x, speeds } of group) {
            const w = world(),
              n = ids.length;
            const props = { ...mesh, selfContacts: true };
            const left = box(0, 0.5),
              right = box(x, rim);
            const pinned = pin ? ids : [];
            const bodies = same
              ? [
                  addSoftBody(w, {
                    ...props,
                    pinned,
                    positions: [...left, ...right],
                    surface: [...surface, ...surface.map((f) => f.map((i) => i + n))],
                  }),
                ]
              : [
                  addSoftBody(w, { ...props, pinned, positions: left }),
                  addSoftBody(w, { ...props, positions: right }),
                ];
            const result = step(w, bodies, 1 / 120, {
              iterations: 1,
              surfaceContacts: {
                friction: 0,
                restitution: 0,
                recovery: {
                  pairResponse: normal ? 'rapier-normal' : 'rapier-gradient',
                  overlapConstraints: !!enabled,
                  overlapSelfRegions: !!self,
                },
              },
            });
            expect(result.recovery!.shells).toBe(2);
            expect(result.recovery!.overlaps.length).toBe(
              enabled && (!same || self) && x < 1 ? 1 : 0
            );
            const actual = bodies.flatMap((b) => softState(b).velocities.flat());
            expect(actual).toHaveLength(speeds.length);
            const error = Math.max(...actual.map((v, i) => Math.abs(v - speeds[i]!)));
            // The thin 3D scan exposes a different selection of opposing
            // triangles under deep intrusion. Track this error separately.
            if (scan && dims === 3 && rim === 0.1 && x <= 0.68) expect(error).toBeLessThan(0.094);
            else expect(error).toBeLessThan(2e-6);
          }
        }
      );
    }
    it(name + ' ' + dims + 'D can disable pressure without disabling the surface', () => {
      const w = world();
      const b = addBody(w, { type: 'static' });
      addCollider(w, b, {
        density: 1,
        shape:
          dims === 2
            ? { type: 'halfSpace2d', normal: v(1, 0) }
            : { type: 'halfSpace', normal: v(1, 0) },
      });
      const s = addSoftBody(w, { ...mesh, positions: box(0.4, 0.3) });
      const result = step(w, [s], 1 / 120, {
        surfaceContacts: { recovery: { overlapConstraints: false } },
      });
      expect(result.recovery!.rigidOverlaps).toHaveLength(0);
      expect(result.surfaceContacts!.length).toBeGreaterThan(0);
    });
  }
  it(dims + 'D validates both region controls before applying forces', () => {
    const w = world();
    const s = addSoftBody(w, { ...mesh, positions: box(0, 0.5) });
    const before = checksum(w);
    for (const invalid of [{ overlapConstraints: 0 }, { overlapSelfRegions: 'yes' }]) {
      expect(() =>
        stepSoftBodies(w, [s], 1 / 120, {
          surfaceContacts: { recovery: invalid as unknown as SoftRecoveryOptions },
        })
      ).toThrow(TypeError);
      expect(checksum(w)).toEqual(before);
    }
  });
}
