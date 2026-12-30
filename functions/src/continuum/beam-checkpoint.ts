import { validateFaceTies } from './spatial-face-tie';
import { validateSliderPose } from './beam-slider';
import { fields, scalar } from './common';
import { readValue } from '../world/validate';
import { validateCosseratHistory } from './cosserat';
import { validateSpatial } from './spatial-system';
import type { SpatialBeam, SparseSpatialBeam } from './spatial-beam';

type Model = SpatialBeam | SparseSpatialBeam;
const buffers = [
  'displacement',
  'rotation',
  'velocity',
  'reaction',
  'plasticHistory',
  'load',
  'previousLoad',
  'prescribed',
  'previousTarget',
  'localTorque',
  'previousTorque',
] as const;

type Values = { readonly [K in (typeof buffers)[number]]: readonly number[] };
/** JSON-safe state of a spatial beam. Fixed geometry is checked on restore. */
export interface SpatialBeamCheckpoint extends Values {
  readonly version: 1;
  readonly reference: string;
  readonly time: number;
  /** Independent centroidal gravity fields for members with mass offsets. */
  readonly gravity?: readonly number[];
  readonly previousGravity?: readonly number[];
  readonly sliderTarget?: readonly number[];
  readonly previousSlider?: readonly number[];
  readonly faceMultipliers?: readonly number[];
  readonly sliderMultipliers?: readonly number[];
}

// Keep a canonical representation of the immutable assembly. Both dense
// and sparse models have the same local data and history ordering.
function reference(s: Model) {
  return JSON.stringify([
    Array.from(s.rest),
    s.free,
    s.elements,
    s.damping,
    Array.from(s.mass),
    s.rotaryProducts && Array.from(s.rotaryProducts),
    s.eccentric && Array.from(s.eccentric.firstMoments),
    ...(s.bushings?.length ? [s.bushings] : []),
    ...(s.rotaryRule === 'chrono-10' ? [s.rotaryRule] : []),
    ...(s.faceState ? [s.faceState.ties] : []),
    ...(s.sliderState ? [s.sliderState.guides] : []),
  ]);
}

/** Capture the accepted state, including current and previous load targets. */
export function spatialBeamCheckpoint(s: Model): SpatialBeamCheckpoint {
  const data = Object.fromEntries(buffers.map((k) => [k, Array.from(s[k])])) as unknown as Values;
  const checkpoint = {
    version: 1 as const,
    reference: reference(s),
    time: s.time,
    ...data,
    ...(s.faceState && { faceMultipliers: Array.from(s.faceState.multipliers) }),
    ...(s.sliderState && {
      sliderTarget: Array.from(s.sliderState.target),
      previousSlider: Array.from(s.sliderState.previous),
      sliderMultipliers: Array.from(s.sliderState.multipliers),
    }),
    ...(s.eccentric && {
      gravity: Array.from(s.eccentric.gravity),
      previousGravity: Array.from(s.eccentric.previousGravity),
    }),
  };
  validate(s, checkpoint, checkpoint.reference);
  return checkpoint;
}

function validate(s: Model, c: SpatialBeamCheckpoint, expected: string) {
  fields('beam checkpoint', c, [
    'version',
    'reference',
    'time',
    ...buffers,
    ...(s.faceState ? ['faceMultipliers'] : []),
    ...(s.sliderState ? ['sliderTarget', 'previousSlider', 'sliderMultipliers'] : []),
    ...(s.eccentric ? ['gravity', 'previousGravity'] : []),
  ]);
  if (c.version !== 1 || c.reference !== expected)
    throw new RangeError('Incompatible spatial beam checkpoint');
  scalar('time', c.time, 'nonNegative');
  const read = (key: keyof SpatialBeamCheckpoint, n: number) =>
    Float64Array.from(readValue(key, c[key], { components: n, rule: 'finite' }));
  const data = Object.fromEntries(buffers.map((k) => [k, read(k, s[k].length)])) as Record<
    (typeof buffers)[number],
    Float64Array
  >;
  validateSpatial(s, data.displacement, data.rotation);
  validateCosseratHistory(data.plasticHistory, s.elements);
  const free = new Set(s.free);
  for (const i of free) {
    const start = i - (i % 6) + 3;
    for (let j = i % 6 < 3 ? i : start; j <= (i % 6 < 3 ? i : start + 2); j++)
      if (data.prescribed[j] || data.previousTarget[j])
        throw new RangeError('Checkpoint prescribed motion requires fixed axes');
  }
  const sliders = s.sliderState && {
    previous: read('previousSlider', s.sliderState.previous.length),
    target: read('sliderTarget', s.sliderState.target.length),
    multipliers: read('sliderMultipliers', s.sliderState.multipliers.length),
  };
  if (s.faceState) validateFaceTies(s, s.faceState, data.displacement);
  if (sliders) validateSliderPose(s, data.displacement, data.rotation, sliders.previous);
  return {
    data,
    sliders,
    faces: s.faceState && read('faceMultipliers', s.faceState.multipliers.length),
    gravity: s.eccentric && read('gravity', 3),
    previousGravity: s.eccentric && read('previousGravity', 3),
  };
}

/** Restore a same-reference checkpoint atomically, allowing dense/sparse transfer. */
export function restoreSpatialBeam(s: Model, checkpoint: SpatialBeamCheckpoint): void {
  const { data, gravity, previousGravity, sliders, faces } = validate(s, checkpoint, reference(s));
  for (const key of buffers) s[key].set(data[key]);
  if (s.eccentric && gravity && previousGravity) {
    s.eccentric.gravity.set(gravity);
    s.eccentric.previousGravity.set(previousGravity);
  }
  if (faces && s.faceState) s.faceState.multipliers.set(faces);
  if (sliders && s.sliderState) {
    s.sliderState.previous.set(sliders.previous);
    s.sliderState.target.set(sliders.target);
    s.sliderState.multipliers.set(sliders.multipliers);
  }
  s.time = checkpoint.time;
}
