/**
 * Use fixed-size MathTS kernels for spatial vectors. Some callers also pass
 * planar coordinates, quaternions or longer arrays to these helpers. Keep the
 * generic functions for those dimensions and for norm, whose rounding affects
 * narrowphase feature choices and warm starts.
 */

import {
  vec3Add,
  vec3Sub,
  vec3Dot,
  vec3Scale,
  vec3Cross,
  add as mathAdd,
  cross as mathCross,
  dot as mathDot,
  multiply as mathMultiply,
  norm as mathNorm,
} from '@danielsimonjr/mathts-functions';

/** A world- or local-frame 3-vector. */
export type Vec = readonly number[];

/** `a + b`. */
export const add = (a: Vec, b: Vec): number[] =>
  a.length === 3 && b.length === 3
    ? (vec3Add([0, 0, 0], a, b) as number[])
    : (mathAdd(a as number[], b as number[]) as number[]);
/** `a * s`. */
export const scale = (a: Vec, s: number): number[] =>
  a.length === 3
    ? (vec3Scale([0, 0, 0], a, s) as number[])
    : (mathMultiply(a as number[], s) as number[]);
/** `a - b`. */
export const sub = (a: Vec, b: Vec): number[] =>
  a.length === 3 && b.length === 3 ? (vec3Sub([0, 0, 0], a, b) as number[]) : add(a, scale(b, -1));
/** `-a`. */
export const neg = (a: Vec): number[] => scale(a, -1);
/** `a . b`. */
export const dot = (a: Vec, b: Vec): number =>
  a.length === 3 && b.length === 3
    ? vec3Dot(a, b)
    : (mathDot(a as number[], b as number[]) as number);
/** `a x b`. */
export const cross = (a: Vec, b: Vec): number[] =>
  a.length === 3 && b.length === 3
    ? (vec3Cross([0, 0, 0], a, b) as number[])
    : (mathCross(a as number[], b as number[]) as number[]);
/** Euclidean length. */
export const length = (a: Vec): number => mathNorm(a as number[]) as number;
/** `a / |a|`, or `undefined` when `|a|` is at most `tiny`. */
export function unit(a: Vec, tiny = 0): number[] | undefined {
  const l = length(a);
  return l > tiny ? scale(a, 1 / l) : undefined;
}
/** The world axes, used as fallback search directions. */
export const AXES: readonly Vec[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
