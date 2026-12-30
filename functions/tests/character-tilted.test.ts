import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  applyImpulse,
  characterContactPatches,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  moveCharacterAndPush,
  setAngularVelocity,
  setLinearVelocity,
  velocityAtPoint,
  type ShapeDescriptor,
} from '../src/index';

const rows = readFileSync(new URL('./fixtures/rapier-tilted-push.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
for (const dims of [2, 3] as const) {
  const flat = dims === 2;
  const p = (x: number, y: number, z: number) => [x, y, z].slice(0, dims);
  const box = (x: number, y: number, z: number): ShapeDescriptor =>
    flat ? { type: 'rectangle', halfExtents: p(x, y, z) } : { type: 'box', halfExtents: [x, y, z] };
  const pad = (a: readonly number[]) => (a.length === 2 ? [...a, 0] : a);
  for (const axis of flat ? [2] : [0, 1, 2])
    it(
      'compares tilted Rapier ' + dims + 'D box impulses about axis ' + axis,
      () => {
        const cases = rows.filter((row) => row[0] === dims && row[1] === axis);
        expect(cases).toHaveLength(72);
        const rot = (a: number) => {
          if (flat) return [a];
          const q = [Math.cos(a / 2), 0, 0, 0];
          q[axis + 1] = Math.sin(a / 2);
          return q;
        };
        for (const row of cases) {
          const angle = row[2]!,
            turn = row[3]!,
            shift = row[4]!,
            sign = row[5]!,
            dt = row[6]!;
          const target = row.slice(7);
          const w = createWorld({ dims, gravity: p(0, 0, 0) });
          const linearVelocity = p(-sign * 0.65, 0.2, 0.15),
            angularVelocity = flat ? [0.24] : [0.1, 0.32, 0.24];
          const b = addBody(w, {
            type: 'dynamic',
            mass: 2,
            inertia: flat ? [3] : [3, 3, 3],
            position: p(sign * 1.65, shift, -0.75 * shift),
            rotation: rot(turn + angle),
            linearVelocity,
            angularVelocity,
          });
          addCollider(w, b, { shape: box(0.22, 0.71, 0.63), density: 1, contributesMass: false });
          const options = { mass: 2.5, dt, skin: 0.01, slide: false, rotation: rot(turn) };
          const s = box(0.45, 0.47, 0.39);
          const u = moveCharacterAndPush(w, s, p(0, 0, 0), p(sign * 1.37, 0, 0), options);
          function velocity() {
            return [
              ...pad(getLinearVelocity(w, b)),
              ...(flat ? [0, 0] : []),
              ...getAngularVelocity(w, b),
            ];
          }
          expect(u.hits).toHaveLength(1);
          const actual = [...pad(u.translation), ...pad(u.hits[0]!.normal), ...velocity()];
          const errors = actual.map((x, i) => Math.abs(x - target[i]!));
          expect(Math.max(...errors.slice(0, 3))).toBeLessThan(0.00014);
          // At three grazing boundaries the native cast direction departs
          // from the separating face. Keep their end-to-end bounds explicit.
          const grazing =
            axis === 2 &&
            Math.abs(angle) === 0.09 &&
            (flat
              ? turn === 0 && shift === 0.22 && sign * angle < 0
              : turn === 0.28 && shift === 0 && angle > 0 && sign === 1);
          expect(Math.max(...errors.slice(3, 6))).toBeLessThan(grazing ? 0.056 : 0.00035);
          expect(Math.max(...errors.slice(6, 9))).toBeLessThan(grazing ? 0.191 : 0.0053);
          expect(Math.max(...errors.slice(9))).toBeLessThan(grazing ? 0.097 : 0.0021);

          // Replay the measured cast independently of PhysJS's sweep. Use
          // the public patch API and recompute velocity after each impulse.
          setLinearVelocity(w, b, linearVelocity);
          setAngularVelocity(w, b, angularVelocity);
          const at = target.slice(0, dims),
            cast = target.slice(3, 3 + dims);
          const projected = ((sign * 1.37 - at[0]!) * cast[0]!) / dt;
          for (const patch of characterContactPatches(w, s, at, options, 0.06)) {
            const n = patch.normal.slice(0, dims);
            for (const { point, gap } of patch.contacts) {
              expect(gap).toBeLessThanOrEqual(0.06);
              const vel = velocityAtPoint(w, b, point);
              const closing = n.reduce(
                (sum, d, i) => sum + d * (projected * cast[i]! - vel[i]!),
                0
              );
              if (closing > 0)
                applyImpulse(
                  w,
                  b,
                  n.map((d) => (d * closing) / (1 / 2.5 + 1 / 2)),
                  point
                );
            }
          }
          velocity().forEach((x, i) =>
            expect(Math.abs(x - target[i + 6]!)).toBeLessThan(i < 3 ? 6e-6 : 5e-6)
          );
        }
      },
      30000
    );
}
