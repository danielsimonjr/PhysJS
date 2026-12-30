import { expect, it } from 'bun:test';
import {
  quaternionConjugate,
  quaternionNormalize,
  quaternionToRotationMatrix,
} from '@danielsimonjr/mathts-functions';
import { addBody, createWorld, setPosition, setRotation } from '../src/index';
import { makePose, bodyPose } from '../src/collision/pose';
function compare(rotation: number[]) {
  const actual = makePose([-0.5, 0, -0], rotation);
  const q = quaternionNormalize(rotation);
  const matrix = quaternionToRotationMatrix(q);
  const expected = [...q, ...quaternionConjugate(q), ...matrix.flat()];
  const got = [...actual.rotation, ...actual.inverse, ...actual.matrix.flat()];
  expect(got).toHaveLength(expected.length);
  for (let i = 0; i < got.length; i++) expect(Object.is(got[i], expected[i])).toBe(true);
  expect(Object.is(actual.position[2], -0)).toBe(true);
}
it('retains the exact MathTS sign bits of identity and nearby orientations', () => {
  for (let i = 0; i < 8; i++) {
    const zero = [1, 2, 4].map((bit) => (i & bit ? -0 : 0));
    compare([1, ...zero]);
    compare([-1, ...zero]);
  }
  compare([2, 0, 0, 0]);
  compare([1, 1e-15, 0, 0]);
  compare([0.7, 0.3, -0.1, -0.4]);
  expect(() => makePose([0, 0, 0], [0, 0, 0, 0])).toThrow();
});
it('keeps pose copies independent of the caller, sibling bodies and the original columns', () => {
  const p = [1, 2, 3],
    q = [1, 0, 0, 0];
  const first = makePose(p, q);
  const w = createWorld({ dims: 3 });
  const b = addBody(w, { type: 'static', position: p, rotation: q });
  const fromBody = bodyPose(w, b);
  p[1] = 12;
  q[0] = -1;
  expect(first).toEqual(fromBody);
  expect(first.position).toEqual([1, 2, 3]);
  expect(first.rotation).toEqual([1, 0, 0, 0]);
  for (const field of ['position', 'rotation', 'inverse', 'matrix'] as const)
    expect(first[field]).not.toBe(fromBody[field]);
  for (let i = 0; i < 3; i++) expect(first.matrix[i]).not.toBe(fromBody.matrix[i]);
  setPosition(w, b, [3, 4, 5]);
  setRotation(w, b, [0, 0, 1, 0]);
  expect(first).toEqual(fromBody);
  expect(bodyPose(w, b)).not.toEqual(fromBody);
});
