import { gravity as standardGravity } from '@danielsimonjr/mathts-functions';
import type { ValueRule } from '@danielsimonjr/physjs-core';
import { readValue, rejectUnknownKeys, requireRecord } from '../world/validate';

export const scalar = (name: string, x: unknown, rule: ValueRule = 'positive'): number =>
  readValue(name, x, { scalar: true, components: 1, rule })[0]!;

export const vector = (name: string, x: unknown): number[] =>
  readValue(name, x, { components: 3, rule: 'finite' });

/** Validate the field names of a configuration record. */
export function fields(name: string, value: unknown, keys: string[]): void {
  requireRecord(name, value);
  rejectUnknownKeys(name, value, new Set(keys));
}

/** Read a gravity vector or use the default. */
export function gravity(value: unknown): number[] {
  if (value !== undefined) return vector('gravity', value);
  const g = standardGravity.toNumeric('m/s^2');
  if (typeof g !== 'number') throw new TypeError('Expected gravity in m/s^2');
  return [0, -g, 0];
}

/** Reject nonfinite entries in the result buffer. */
export function finite(data: Float64Array): Float64Array {
  if (!data.every(Number.isFinite)) throw new RangeError('Non-finite simulation result');
  return data;
}
