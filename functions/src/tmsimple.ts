import { fields, scalar } from './continuum/common';
import { checkedTread, checkTireRadius, type TMsimpleCurve } from './tmeasy';

/** Estimate a TMsimple tire from its rated load and section dimensions. */
export interface TMsimpleEstimateOptions {
  /** Passenger 70-series or truck 80-series reference curve family. */
  readonly category: 'passenger' | 'truck';
  /** Force in N at rated inflation pressure. */
  readonly ratedLoad: number;
  /** Tire mass in kg, used for the vertical damping estimate. */
  readonly mass: number;
  /** Section width in m. */
  readonly width: number;
  /** Section height divided by width, e.g. 0.7 for a 70-series tire. */
  readonly aspectRatio: number;
  /** Rim diameter in m. */
  readonly rimDiameter: number;
  /** Actual pressure divided by rated pressure. Defaults to 1. */
  readonly pressureRatio?: number;
  /** Fraction of critical damping. Defaults to 0.5. */
  readonly dampingRatio?: number;
}

// Per-unit-load slopes, peak and sliding forces at one and two times
// nominal load, normalized from the independent Chrono 10 estimate captures.
const curves = {
  passenger: {
    longitudinal: [19.9774, 20.8424, 1.1404, 1.1045, 0.84482, 0.82041],
    lateral: [16.7895, 12.9866, 1.0107, 0.91902, 0.84864, 0.78702],
  },
  truck: {
    longitudinal: [19.1677, 15.1285, 0.91432, 0.79538, 0.52273, 0.48517],
    lateral: [6.8392, 6.4235, 0.75948, 0.72714, 0.68739, 0.65594],
  },
} as const;

/** Static estimate. Use radius and tire on the vehicle, and tireDamping
 * (N s/m) on its physical suspension if present. */
export function estimateTMsimpleTire(options: TMsimpleEstimateOptions) {
  fields('TMsimple estimate', options, [
    'category',
    'ratedLoad',
    'mass',
    'width',
    'aspectRatio',
    'rimDiameter',
    'pressureRatio',
    'dampingRatio',
  ]);
  const { category } = options;
  if (category !== 'passenger' && category !== 'truck')
    throw new RangeError('TMsimple category must be passenger or truck');
  const rated = scalar('ratedLoad', options.ratedLoad),
    mass = scalar('mass', options.mass),
    width = scalar('width', options.width),
    section = width * scalar('aspectRatio', options.aspectRatio),
    rim = 0.5 * scalar('rimDiameter', options.rimDiameter),
    pressure = scalar(
      'pressureRatio',
      options.pressureRatio === undefined ? 1 : options.pressureRatio
    ),
    damping = scalar(
      'dampingRatio',
      options.dampingRatio === undefined ? 0.5 : options.dampingRatio,
      'nonNegative'
    );
  const radius = scalar('radius', rim + section);
  const nominalLoad = 0.5 * rated * pressure ** 0.8;
  const radialStiffness = rated / (0.16 * section);
  const tireDamping = scalar(
    'tireDamping',
    2 * damping * Math.sqrt(mass * radialStiffness),
    'nonNegative'
  );
  const fit = ([k1, k2, p1, p2, f1, f2]: readonly [
    number,
    number,
    number,
    number,
    number,
    number,
  ]): TMsimpleCurve => ({
    stiffness: [k1 * nominalLoad, k2 * 2 * nominalLoad],
    peakForce: [p1 * nominalLoad, p2 * 2 * nominalLoad],
    slidingForce: [f1 * nominalLoad, f2 * 2 * nominalLoad],
  });
  const tire = checkedTread({
    model: 'tmsimple',
    width,
    nominalLoad,
    maxLoad: 3.5 * nominalLoad,
    referenceFriction: 0.8,
    radialStiffness,
    rollingResistance: 0.015,
    bottoming: { radius: rim + 0.01, stiffness: 5 * radialStiffness },
    longitudinal: fit(curves[category].longitudinal),
    lateral: fit(curves[category].lateral),
  });
  checkTireRadius(tire, radius);
  return { radius, tire, tireDamping };
}
