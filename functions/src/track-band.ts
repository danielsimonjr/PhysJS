/** Geometry of a continuous track assembled from elastic web segments. */
import type { BodyHandle, NumericInput } from '@danielsimonjr/physjs-core';
import { fields, scalar } from './continuum/common';
import { readValue } from './world/validate';
import type { ArticulatedTrackOptions } from './articulated-track';

/** Compliant belt between neighboring tread bodies, sharing their backing thickness. */
export interface TrackBandOptions {
  /** Straight web length between the two tread bodies (m), less than one pitch. */
  readonly length: number;
  /** Number of web bodies per pitch, at least one. */
  readonly segments: number;
  /** Total mass of one web in kg, shared equally between its segments. */
  readonly mass: number;
  /** Principal moments of one web segment in local XYZ order (kg m²). */
  readonly segmentInertia: NumericInput;
  /** Principal moments of one complete tread body in local XYZ order (kg m²). */
  readonly shoeInertia: NumericInput;
  /** Size of the outer contact pad along and normal to the belt (m). */
  readonly padLength: number;
  readonly padThickness: number;
}

/** Web bodies follow each shoe in belt order, including the closing web. */
export interface TrackBand {
  readonly length: number;
  readonly segmentsPerShoe: number;
  readonly segments: readonly BodyHandle[];
}

export function bandGeometry(o: ArticulatedTrackOptions) {
  const config = o.band;
  if (config === undefined) return;
  fields('track band', config, [
    'length',
    'segments',
    'mass',
    'segmentInertia',
    'shoeInertia',
    'padLength',
    'padThickness',
  ]);
  if (o.doublePin !== undefined)
    throw new RangeError('cannot combine a continuous band with double pins');
  if (!o.pinBushing || !o.pinBending || o.pinBending.integration === 'sampled')
    throw new RangeError('band requires pin bushings and implicit pin bending');
  const count = config.segments;
  if (!Number.isSafeInteger(count) || count < 1)
    throw new RangeError('expected a positive web segment count');
  const span = scalar('web length', config.length);
  const shoeSpan = scalar('tread body span', o.pitch - span);
  const segmentLength = scalar('web segment length', span / count);
  if (shoeSpan <= 0.44 * o.pitch) throw new RangeError('tread body too short for guide lug');
  const padLength = scalar('pad length', config.padLength);
  const padThickness = scalar('pad thickness', config.padThickness);
  if (padLength >= o.pitch || padLength > shoeSpan + 2 * segmentLength)
    throw new RangeError('pad overlaps a neighboring shoe or remote web segment');
  const mass = scalar('web segment mass', scalar('web mass', config.mass) / count);
  const inertia = readValue('segment inertia', config.segmentInertia, {
    components: 3,
    rule: 'positive',
  });
  const shoeInertia = readValue('tread inertia', config.shoeInertia, {
    components: 3,
    rule: 'positive',
  });
  // The combined chord angles must fill exactly one tooth. Solve for
  // p/(2R), bounded by the single-chord and continuous arc limits.
  const halfAngle = Math.PI / o.teeth;
  let low = Math.sin(halfAngle),
    high = halfAngle;
  for (let i = 0; i < 54; i++) {
    const x = (low + high) / 2;
    const angles =
      Math.asin(x * (shoeSpan / o.pitch)) + count * Math.asin(x * (segmentLength / o.pitch));
    if (angles < halfAngle) low = x;
    else high = x;
  }
  const pitchRadius = scalar('band pitch radius', o.pitch / (low + high));
  const turn = 2 * Math.asin(segmentLength / (2 * pitchRadius));
  return {
    count,
    span,
    shoeSpan,
    segmentLength,
    mass,
    inertia,
    shoeInertia,
    padLength,
    padThickness,
    pitchRadius,
    turn,
  };
}
