/** Axial springs and dashpots between cubic ANCF material points. */
import { dot, scale, sub } from '../collision/vector';
import { fields, finite, scalar, vector } from './common';
import { shape } from './ancf-shape';
import { InvalidDeformation, type TrialRate } from './nonlinear';
import type { AncfCable, SparseAncfCable } from './ancf-cable';
import type { SpatialAdd } from './spatial-linear';

/** A node, a material fraction along a span, or a stationary world point. */
export type AncfCableSpringPoint =
  | { readonly node: number }
  | { readonly element: number; readonly parameter: number }
  | { readonly position: readonly number[] };

export interface AncfCableSpring {
  readonly a: AncfCableSpringPoint;
  readonly b: AncfCableSpringPoint;
  /** Axial stiffness in N/m. */
  readonly stiffness: number;
  /** Axial viscous damping in N s/m. */
  readonly damping?: number;
  /** Neutral length in m. Defaults to the initial endpoint distance. */
  readonly restLength?: number;
}

/** Signed tension is positive in extension, negative in compression.
 * Point loads act on the endpoints in world coordinates. */
export interface AncfCableSpringResult {
  readonly pointA: number[];
  readonly pointB: number[];
  readonly length: number;
  readonly extension: number;
  readonly speed: number;
  readonly tension: number;
  readonly forceOnA: number[];
  readonly forceOnB: number[];
  readonly energy: number;
  readonly dampingPower: number;
}

type Cable = AncfCable | SparseAncfCable;
interface Weight {
  readonly base: number;
  readonly weight: number;
}
interface Attachment {
  readonly reference: readonly number[];
  readonly weights: readonly Weight[];
}
export interface CableSpringData {
  readonly a: Attachment;
  readonly b: Attachment;
  readonly weights: readonly Weight[];
  readonly stiffness: number;
  readonly damping: number;
  readonly restLength: number;
}

function weights(base: number, weight: number) {
  return Object.freeze({ base, weight });
}
const xyz = [0, 1, 2];
function attachment(
  rest: Float64Array,
  elements: Cable['elements'],
  p: AncfCableSpringPoint,
  dofsPerNode: 6 | 7 = 6
): Attachment {
  fields('cable spring point', p, ['node', 'element', 'parameter', 'position']);
  let entries: Weight[], reference: number[];
  if ('node' in p) {
    fields('cable spring node', p, ['node']);
    if (!Number.isSafeInteger(p.node) || p.node < 0 || dofsPerNode * p.node >= rest.length)
      throw new RangeError('Invalid cable spring node');
    entries = [weights(dofsPerNode * p.node, 1)];
    reference = Array.from(rest.slice(dofsPerNode * p.node, dofsPerNode * p.node + 3));
  } else if ('position' in p) {
    fields('cable spring anchor', p, ['position']);
    reference = vector('cable spring anchor', p.position);
    entries = [];
  } else {
    fields('cable spring material point', p, ['element', 'parameter']);
    if (
      !Number.isSafeInteger(p.element) ||
      p.element < 0 ||
      p.element >= elements.length ||
      scalar('cable spring parameter', p.parameter, 'nonNegative') > 1
    )
      throw new RangeError('Invalid cable spring material point');
    const e = elements[p.element]!,
      N = shape(p.parameter, e.length).N;
    entries = N.flatMap((w, i) => (w ? [weights(e.dofs[3 * i]!, w)] : []));
    // Use differences of positions for a short span far from the origin.
    reference = xyz.map((k) => {
      if (p.parameter === 1) return rest[e.dofs[6 + k]!]!;
      const x = rest[e.dofs[k]!]!;
      return (
        x +
        entries.reduce(
          (d, { base, weight }) => d + weight * (rest[base + k]! - (base % dofsPerNode ? 0 : x)),
          0
        )
      );
    });
  }
  return Object.freeze({
    reference: Object.freeze(vector('spring reference', reference)),
    weights: Object.freeze(entries),
  });
}

export function springInput(
  rest: Float64Array,
  elements: Cable['elements'],
  list: readonly AncfCableSpring[],
  dofsPerNode: 6 | 7 = 6
) {
  if (!Array.isArray(list)) throw new TypeError('Expected cable springs');
  return Object.freeze(
    Array.from(list, (spring: AncfCableSpring): CableSpringData => {
      fields('cable spring', spring, ['a', 'b', 'restLength', 'stiffness', 'damping']);
      const a = attachment(rest, elements, spring.a, dofsPerNode),
        b = attachment(rest, elements, spring.b, dofsPerNode);
      if (!a.weights.length && !b.weights.length)
        throw new RangeError('Expected at least one cable spring attachment');
      const stiffness = scalar('spring stiffness', spring.stiffness, 'nonNegative');
      const damping = scalar(
        'spring damping',
        spring.damping === undefined ? 0 : spring.damping,
        'nonNegative'
      );
      if (!stiffness && !damping) throw new RangeError('Expected a nonzero spring or dashpot');
      const length = scalar(
        'cable spring separation',
        Math.hypot(...sub(b.reference, a.reference))
      );
      const restLength =
        spring.restLength === undefined ? length : scalar('spring rest length', spring.restLength);
      const coefficients = new Map<number, number>();
      for (const { base, weight } of a.weights) coefficients.set(base, -weight);
      for (const { base, weight } of b.weights)
        coefficients.set(base, (coefficients.get(base) ?? 0) + weight);
      const rows = Array.from(coefficients, ([i, w]) => weights(i, w)).filter(
        (r) => r.weight !== 0
      );
      return Object.freeze({ a, b, stiffness, damping, restLength, weights: Object.freeze(rows) });
    })
  );
}

function weighted(entries: readonly Weight[], a: Float64Array, k: number) {
  return entries.reduce((sum, { base, weight }) => sum + weight * a[base + k]!, 0);
}
function evaluate(s: CableSpringData, u: Float64Array, velocity?: Float64Array) {
  const d = xyz.map((k) => s.b.reference[k]! - s.a.reference[k]! + weighted(s.weights, u, k));
  const length = Math.hypot(...d);
  if (!(length > 0 && Number.isFinite(1 / length) && Number.isFinite(length)))
    throw new InvalidDeformation('Cable spring has no resolved axial direction');
  const axis = scale(d, 1 / length);
  const v = xyz.map((k) => (velocity ? weighted(s.weights, velocity, k) : 0));
  const speed = dot(axis, v),
    extension = length - s.restLength;
  const rate = velocity ? s.damping : 0,
    viscous = rate * speed;
  const tension = s.stiffness * extension + viscous;
  const point = (r: Attachment) => xyz.map((k) => r.reference[k]! + weighted(r.weights, u, k));
  const report: AncfCableSpringResult = {
    pointA: point(s.a),
    pointB: point(s.b),
    length,
    extension,
    speed,
    tension,
    forceOnA: scale(axis, tension),
    forceOnB: scale(axis, -tension),
    energy: 0.5 * s.stiffness * extension ** 2,
    dampingPower: rate * speed ** 2,
  };
  if (
    ![...report.pointA, ...report.pointB, report.energy, report.dampingPower, tension, speed].every(
      Number.isFinite
    )
  )
    throw new InvalidDeformation('Non-finite cable spring force or energy');
  return { axis, v, rate, viscous, report };
}

/** Evaluate just the spring loads and energy at the current position
 * and velocity, without mutating the cable. */
export function ancfCableSpringForces(c: Cable): AncfCableSpringResult[] {
  finite(c.displacement);
  finite(c.velocity);
  return (c.springs ?? []).map((s) => evaluate(s, c.displacement, c.velocity).report);
}

export function springContributions(
  springs: readonly CableSpringData[],
  u: Float64Array,
  internal: Float64Array,
  dampingForce: Float64Array,
  add: SpatialAdd,
  rate?: TrialRate,
  addDamping?: SpatialAdd
) {
  return springs.map((s) => {
    const { axis, v, rate: c, viscous, report } = evaluate(s, u, rate?.velocity);
    const { length, speed, tension } = report;
    // Differentiate t n, including rotation of the axis in the scalar
    // dashpot speed. Transverse speed makes the position block asymmetric.
    for (const i of xyz) {
      const n = axis[i]!;
      for (const { base, weight } of s.weights) {
        internal[base + i]! += weight * tension * n;
        dampingForce[base + i]! += weight * viscous * n;
      }
      for (const j of xyz) {
        const nn = n * axis[j]!;
        const D = c * nn;
        const K =
          s.stiffness * nn +
          (tension * ((i === j ? 1 : 0) - nn) + c * n * (v[j]! - speed * axis[j]!)) / length +
          D * (rate?.inverseStep ?? 0);
        if (!Number.isFinite(K)) throw new InvalidDeformation('Non-finite cable spring tangent');
        for (const a of s.weights)
          for (const b of s.weights) {
            const w = a.weight * b.weight;
            if (K) add(a.base + i, b.base + j, w * K);
            if (D && addDamping) addDamping(a.base + i, b.base + j, w * D);
          }
      }
    }
    return report;
  });
}
