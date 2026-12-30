import { expect, it } from 'bun:test';
import { det, lusolve } from '@danielsimonjr/mathts-functions';
import { gjk } from '../src/collision/gjk';
import { pointProxy, type Proxy } from '../src/collision/proxy';
import { add, dot, scale, sub, type Vec } from '../src/collision/vector';

function segment(a: number[], b: number[]): Proxy {
  return {
    core: 'segment',
    radius: 0,
    center: scale(add(a, b), 0.5),
    support: (d) => (dot(d, a) > dot(d, b) ? a : b),
    feature: () => [a, b],
  };
}

// Keep a matrix reference independent of the scalar projection. Match the
// original accumulation order, including the initial zero and signed zeroes.
function combine(a: Vec, b: Vec, t: number) {
  return add(add([0, 0, 0], scale(a, 1 - t)), scale(b, t));
}

it('projects spatial edges bit for bit like a MathTS Gram solve at and around the unit pivot', () => {
  for (const size of [1e-5, 0.25, 1 - Number.EPSILON, 1, 1 + Number.EPSILON, 1e3]) {
    for (const fraction of [0.125, 0.319, 0.75]) {
      for (const axial of [true, false]) {
        const origin = axial ? [0, 0, 0] : scale([3.1, -1.2, 0.7], size);
        const edge = scale(axial ? [1, 0, 0] : [0.9, -1.2, 2.4], size);
        const foot = add(origin, scale(axial ? [0, 0.3, 0] : [1.6, 0, -0.6], size));
        const line = segment(
          sub(foot, scale(edge, fraction)),
          add(foot, scale(edge, 1 - fraction))
        );
        const point = pointProxy(origin);
        for (const [a, b] of [
          [line, point],
          [point, line],
        ] as const) {
          const result = gjk(a, b);
          expect(result.overlap).toBe(false);
          expect(result.simplex).toHaveLength(2);
          const first = result.simplex[0]!;
          const last = result.simplex[1]!;
          const u = sub(last.w, first.w);
          const gram = [[dot(u, u)]];
          expect(det(gram) as number).toBeGreaterThan(0);
          const t = (lusolve(gram, [-dot(u, first.w)]) as number[][])[0]![0]!;
          const expected = combine(first.w, last.w, t);
          expect(result.distance).toBe(Math.sqrt(dot(expected, expected)));
          const pointA = combine(first.a, last.a, t);
          const pointB = combine(first.b, last.b, t);
          for (const i of [0, 1, 2]) {
            expect(result.pointA[i]).toBe(pointA[i]);
            expect(result.pointB[i]).toBe(pointB[i]);
          }
        }
      }
    }
  }
});

it('keeps the endpoint for a repeated support or an exterior projection', () => {
  const a = [0.5, -1, 2];
  for (const b of [a, [0.5 + 1e-11, -1, 2], [2, -2, 3]]) {
    const result = gjk(segment(a, b), pointProxy([0, 0, 0]));
    expect(result.simplex).toHaveLength(1);
    expect(result.pointA).toEqual(a);
    expect(result.distance).toBe(Math.sqrt(dot(a, a)));
  }
});
