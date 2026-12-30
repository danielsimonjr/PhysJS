import { fields, scalar } from './common';

/** Physical properties at end B of a tapered sectorial mode. */
export interface WarpingEndSection {
  /** Physical sectorial second moment at B, m⁶. */
  readonly warpingConstant: number;
  /** Physical sectorial mass moment at B, kg m³. Defaults to retaining
   * the A ratio of warping mass to sectorial second moment. */
  readonly warpingMass?: number;
  /** Young's modulus in Pa of the sectorial mode alone. Defaults to the A value. */
  readonly young?: number;
  /** Ratio of sectorial coordinates ωB / ωA on corresponding fibers.
   * Positive and constant across the section. Defaults to one. */
  readonly modeScale?: number;
}

/** Linear variation of mode amplitude and properties relative to unit amplitude. */
export interface SectorialTaper {
  readonly scale: number;
  readonly gradient: number;
  readonly young: readonly number[];
  readonly moment: readonly number[];
  readonly inertia: readonly number[];
}

export interface WarpingStation {
  /** Physical sectorial quantities in SI at this station. */
  readonly young: number;
  readonly warpingConstant: number;
  readonly warpingMass: number;
  readonly modeScale: number;
  /** Derivative of the physical amplitude times the twist rate (1/m²). */
  readonly modeGradient: number;
  /** Torque conjugate to θ′ arising from the variation of mode amplitude. */
  readonly modeTorque: number;
}

export function sectorialTaper(
  end: WarpingEndSection | undefined,
  E: number,
  C: number,
  mass: number,
  L: number
): SectorialTaper | undefined {
  if (end === undefined) return;
  fields('endWarping', end, ['warpingConstant', 'warpingMass', 'young', 'modeScale']);
  const scale = scalar('warping modeScale', end.modeScale === undefined ? 1 : end.modeScale);
  const square = scalar('squared warping modeScale', scale * scale);
  const B = scalar('end warpingConstant', end.warpingConstant);
  const mu = scalar(
    'end warpingMass',
    end.warpingMass === undefined ? (mass / C) * B : end.warpingMass,
    'nonNegative'
  );
  const Y = scalar('end warping young', end.young === undefined ? E : end.young);
  scalar('end warping rigidity', Y * B);
  return {
    scale,
    gradient: scalar('warping amplitude gradient', (scale - 1) / L, 'finite'),
    young: [E, Y],
    moment: [C, scalar('normalized end warpingConstant', B / square)],
    inertia: [mass, scalar('normalized end warpingMass', mu / square, 'nonNegative')],
  };
}
const at = (p: readonly number[], t: number) => p[0]! * (1 - t) + p[1]! * t;
function properties(e: SectorialTaper, t: number) {
  const E = at(e.young, t),
    C = at(e.moment, t),
    s = 1 - t + t * e.scale,
    H = E * C;
  return { E, C, H, s, mass: at(e.inertia, t) * s * s };
}

// w = -ωA s θ′, so dw/dx uses the full product derivative. H refers
// to unit amplitude, while mass includes the square of the amplitude.
export function sectorialShapes(e: SectorialTaper, t: number, rate: number[], curvature: number[]) {
  const { s, H, mass } = properties(e, t);
  return { H, mass, gradient: curvature.map((b, i) => s * b + e.gradient * rate[i]!) };
}

export function sectorialResponse(
  e: SectorialTaper,
  L: number,
  t: number,
  k: number,
  dk: number,
  ddk: number
) {
  const { E, C, H, s, mass } = properties(e, t);
  const dH = ((e.young[1]! - e.young[0]!) * C + E * (e.moment[1]! - e.moment[0]!)) / L;
  const g = s * dk + e.gradient * k;
  const bimoment = H * s * g;
  // The generalized torque is ∂U/∂k − dB/dx. Cancel the two identical
  // terms H s′ g before subtraction for an accurate zero-gradient limit.
  const torque = -s * (dH * g + H * (s * ddk + 2 * e.gradient * dk));
  const station: WarpingStation = {
    young: E,
    warpingConstant: C * s * s,
    warpingMass: mass,
    modeScale: s,
    modeGradient: g,
    modeTorque: H * e.gradient * g,
  };
  const energy = H * g * g;
  if (![bimoment, torque, energy, ...Object.values(station)].every(Number.isFinite))
    throw new RangeError('Non-finite sectorial result');
  return { station, bimoment, torque, energy };
}
