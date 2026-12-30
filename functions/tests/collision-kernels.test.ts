import { expect, it } from 'bun:test';
import * as math from '@danielsimonjr/mathts-functions';
import { add, cross, dot, scale, sub, length, unit } from '../src/collision/vector';
import { makePose, directionToWorld, directionToLocal } from '../src/collision/pose';

it('preserves general MathTS arithmetic and input ownership through the spatial fast paths', () => {
  const values = [
    [0, 0, 0],
    [-0, -0, -0],
    [0, -0, 0],
    [1, 2, 3],
    [-3.1, 0.65, -0.003],
    [1e120, -3e-125, 0.25],
  ];
  for (let i = 0; i < 32; i++) values.push([i / 3 - 6, 1 / (i + 1), 2 ** (i - 18)]);
  for (const a of values) {
    const before = [...a];
    expect(length(a)).toBe(math.norm(a) as number);
    const s = makePose([0, 0, 0], [1, -0.75, 0.125, 0.5]);
    expect(directionToWorld(s, a)).toEqual(math.quaternionRotate([...s.rotation], a));
    expect(directionToLocal(s, a)).toEqual(math.quaternionRotate([...s.inverse], a));
    for (const b of values) {
      expect(add(a, b)).toEqual(math.add(a, b) as number[]);
      expect(sub(a, b)).toEqual(math.add(a, math.multiply(b, -1) as number[]) as number[]);
      expect(scale(a, b[1]!)).toEqual(math.multiply(a, b[1]!) as number[]);
      expect(cross(a, b)).toEqual(math.cross(a, b) as number[]);
      expect(dot(a, b)).toBe(math.dot(a, b) as number);
    }
    expect(a).toEqual(before);
  }
});

it('retains the original norm rounding and dimensions outside spatial vector arithmetic', () => {
  expect(unit([0, 0, 0])).toBeUndefined();
  for (const a of [
    [0.3, 1.2],
    [0.5, 1, 2, 3],
    [3.1, 2.7, 1e-10, 0.65, -0.5, 2],
  ]) {
    const b = a.slice().reverse();
    expect(add(a, b)).toEqual(math.add(a, b) as number[]);
    expect(sub(a, b)).toEqual(math.add(a, math.multiply(b, -1) as number[]) as number[]);
    expect(scale(a, 2)).toEqual(math.multiply(a, 2) as number[]);
    expect(dot(a, b)).toBe(math.dot(a, b) as number);
    expect(length(a)).toBe(math.norm(a) as number);
  }
});
