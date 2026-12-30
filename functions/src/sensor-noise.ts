/** Independent seeded channels with a persistent Brownian bias and per-reading white noise. */
import { defaultRng } from '@danielsimonjr/mathts-functions';
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { fields, scalar, vector } from './continuum/common';

/** Noise controls for a sensor reading. */
export interface SensorNoise<T = number | NumericInput> {
  /** Constant additive offset in measurement units. */
  readonly bias?: T;
  /** Independent Gaussian noise standard deviation per reading. */
  readonly standardDeviation?: T;
  /** Brownian bias standard deviation in measurement units per sqrt(second). */
  readonly randomWalk?: T;
}

/** Resolved noise settings for a measurement channel. */
export interface Channel {
  readonly bias: number[];
  readonly standardDeviation: number[];
  readonly randomWalk: number[];
}

/** Build a scalar or three-component noise channel. */
export function channel(noise: SensorNoise | undefined, width: 1 | 3): Channel | undefined {
  if (noise === undefined) return;
  fields('noise', noise, ['bias', 'standardDeviation', 'randomWalk']);
  function values(name: string, value: number | NumericInput = 0) {
    const numbers =
      typeof value === 'number' || width === 1
        ? Array<number>(width).fill(scalar(name, value, 'finite'))
        : vector(name, value);
    if (name !== 'bias' && numbers.some((x) => x < 0)) throw new RangeError('negative noise scale');
    return numbers;
  }
  return {
    bias: values('bias', noise.bias),
    standardDeviation: values('standardDeviation', noise.standardDeviation),
    randomWalk: values('randomWalk', noise.randomWalk),
  };
}

/** Generate one channel of readings. Each beam has a white draw, even on misses.
 * Ranging instruments share one drifting calibration error across a whole frame. */
export function errors(
  config: Channel | undefined,
  drift: number[],
  seed: number,
  channelIndex: number,
  sequence: number,
  dt: number,
  count: number
): Float64Array | undefined {
  if (!config) return;
  const width = config.bias.length;
  const white = config.standardDeviation.some(Boolean);
  const draws =
    config.randomWalk.some(Boolean) || white
      ? (defaultRng([
          seed,
          channelIndex,
          sequence >>> 0,
          Math.floor(sequence / 4294967296),
        ]).standardNormal(width + (white ? count : 0)) as Float64Array)
      : undefined;
  for (let k = 0; k < width; k++)
    drift[k] = scalar(
      'sensor drift',
      drift[k]! + config.randomWalk[k]! * Math.sqrt(dt) * (draws?.[k] ?? 0),
      'finite'
    );
  const offsets = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const k = i % width;
    offsets[i] =
      config.bias[k]! + drift[k]! + config.standardDeviation[k]! * (draws?.[width + i] ?? 0);
    if (!Number.isFinite(offsets[i])) throw new RangeError('non-finite sensor noise');
  }
  return offsets;
}
