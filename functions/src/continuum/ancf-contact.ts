/** Large sliding contact between a sphere and a curved Hermite cable. */
import { add, sub, cross, scale, dot, length } from '../collision/vector';
import type { AncfCable, SparseAncfCable } from './ancf-cable';
import { shape, blend } from './ancf-shape';
import { fields, scalar, vector, finite } from './common';
import { InvalidDeformation, type TrialRate } from './nonlinear';
import { roots, checkPanelSweep, inner } from './shell-distance';
import { weighted } from './shell-reference';
import type { SpatialAdd } from './spatial-linear';

type Model = AncfCable | SparseAncfCable;
type Element = Model['elements'][number];
type V = number[];
const xyz = [0, 1, 2];
const zero = [0, 0, 0];

/** One contact per sphere against its nearest selected span, including shared nodes. */
export interface AncfCableSphere {
  /** Disable this probe while retaining its prescribed motion. */
  readonly enabled?: boolean;
  readonly center: readonly number[];
  readonly radius: number;
  /** Prescribed linear and angular speed for dynamics, in m/s and rad/s. */
  readonly velocity?: readonly number[];
  readonly angularVelocity?: readonly number[];
  /** Limit the search to specific zero-based element indices. */
  readonly elements?: readonly number[];
}

/** Penalty parameters for a cable with a circular collision envelope. */
export interface AncfCableContact {
  readonly cableRadius: number;
  readonly spheres: readonly AncfCableSphere[];
  readonly law?: 'hooke' | 'hertz';
  readonly normalStiffness: number;
  readonly normalDamping?: number;
  readonly friction?: number;
  readonly shearDamping?: number;
  /** One-step tangential stiffness. Its force is proportional to step size. */
  readonly shearStiffness?: number;
  /** Sweep and endpoint overlap limit relative to the sum of the radii. Default 0.9. */
  readonly maxPenetrationFraction?: number;
}

export interface AncfCableContactPoint {
  readonly sphere: number;
  readonly element: number;
  readonly parameter: number;
  readonly center: V;
  readonly position: V;
  readonly point: V;
  /** Unit vector from the cable toward the sphere. */
  readonly normal: V;
  readonly depth: number;
  readonly normalForce: number;
  readonly slipSpeed: number;
  readonly sliding: boolean;
  /** Resultant on the sphere and moment about its center. */
  readonly force: V;
  readonly torque: V;
  /** Additional bending moment at the centerline, excluding moment of the point force. */
  readonly cableMoment: V;
  readonly pressureEnergy: number;
  readonly dampingPower: number;
  readonly frictionPower: number;
}
export interface AncfCableContactReport {
  readonly points: readonly AncfCableContactPoint[];
  /** Resulting external force and generalized slope loads on the cable. */
  readonly load: Float64Array;
  readonly pressureEnergy: number;
  readonly dampingPower: number;
  readonly frictionPower: number;
}

export function subset(input: readonly number[] | undefined, n: number, label = 'cable') {
  if (input === undefined) return Array.from({ length: n }, (_, i) => i);
  if (
    !Array.isArray(input) ||
    !input.length ||
    new Set(input).size !== input.length ||
    !Array.from(input).every((i) => Number.isSafeInteger(i) && i >= 0 && i < n)
  )
    throw new RangeError('Expected distinct ' + label + ' element indices');
  return [...input].sort((a, b) => a - b);
}

export function validateContact(
  contact: Omit<AncfCableContact, 'spheres'>,
  field: 'spheres' | 'pairs' | 'automatic'
) {
  fields('cable contact', contact, [
    'cableRadius',
    field,
    'law',
    'normalStiffness',
    'normalDamping',
    'friction',
    'shearStiffness',
    'shearDamping',
    'maxPenetrationFraction',
  ]);
  scalar('cableRadius', contact.cableRadius);
  scalar('normalStiffness', contact.normalStiffness);
  if (contact.law !== undefined && contact.law !== 'hooke' && contact.law !== 'hertz')
    throw new RangeError('Unknown cable contact law');
  for (const key of ['normalDamping', 'friction', 'shearDamping', 'shearStiffness'] as const)
    if (contact[key] !== undefined) scalar(key, contact[key], 'nonNegative');
  const friction = !!contact.friction;
  if (friction !== !!(contact.shearDamping || contact.shearStiffness))
    throw new RangeError('Cable friction requires friction and a shear coefficient');
  if (
    contact.maxPenetrationFraction !== undefined &&
    scalar('maxPenetrationFraction', contact.maxPenetrationFraction) >= 1
  )
    throw new RangeError('Expected maxPenetrationFraction below one');
}

export function contactInput(contact: AncfCableContact, count: number): AncfCableContact {
  validateContact(contact, 'spheres');
  if (!Array.isArray(contact.spheres) || !contact.spheres.length)
    throw new RangeError('Expected cable contact spheres');
  const spheres = Array.from(contact.spheres, (p: AncfCableSphere) => {
    fields('cable sphere', p, [
      'center',
      'radius',
      'velocity',
      'angularVelocity',
      'elements',
      'enabled',
    ]);
    scalar('radius', p.radius);
    if (p.enabled !== undefined && typeof p.enabled !== 'boolean')
      throw new TypeError('Expected a boolean cable sphere flag');
    scalar('combined radius', p.radius + contact.cableRadius);
    return {
      radius: p.radius,
      enabled: p.enabled ?? true,
      center: vector('center', p.center),
      velocity: p.velocity === undefined ? [...zero] : vector('velocity', p.velocity),
      angularVelocity:
        p.angularVelocity === undefined ? [...zero] : vector('angularVelocity', p.angularVelocity),
      elements: subset(p.elements, count),
    };
  });
  return { ...contact, spheres };
}

// Bézier convex hull relative to the sphere. Its four controls move
// linearly with both the positions and the slopes during one sweep.
export function controls(m: Model, u: Float64Array, e: Element, center: readonly number[]) {
  const groups = [0, 3, 6, 9].map((base) =>
    xyz.map((k) => {
      const i = e.dofs[base + k]!;
      return m.rest[i]! - (base % 6 ? 0 : center[k]!) + u[i]!;
    })
  );
  return [
    groups[0]!,
    add(groups[0]!, scale(groups[1]!, e.length / 3)),
    sub(groups[2]!, scale(groups[3]!, e.length / 3)),
    groups[2]!,
  ];
}
export function cubic(p: V[]) {
  const [a, b, c, d] = p as [V, V, V, V];
  const coefficients = [
    a,
    scale(sub(b, a), 3),
    scale(add(sub(c, scale(b, 2)), a), 3),
    add(sub(d, a), scale(sub(b, c), 3)),
  ];
  // A stationary squared distance satisfies r(t)·r'(t)=0, a quintic.
  const poly = Array<number>(6).fill(0);
  for (let i = 0; i < 4; i++)
    for (let j = 1; j < 4; j++) poly[i + j - 1]! += j * inner(coefficients[i]!, coefficients[j]!);
  if (!poly.every(Number.isFinite)) throw new InvalidDeformation('Non-finite cable projection');
  let parameter = 0,
    delta = a,
    distance = length(a);
  for (const t of [...roots(poly), 1]) {
    const s = 1 - t;
    const r = weighted([s ** 3, 3 * s * s * t, 3 * s * t * t, t ** 3], p);
    const dist = length(r);
    if (dist < distance) {
      parameter = t;
      distance = dist;
      delta = r;
    }
  }
  return { parameter, delta, distance };
}

function nearest(m: Model, u: Float64Array, center: readonly number[], indices: readonly number[]) {
  let best: (ReturnType<typeof cubic> & { element: number }) | undefined;
  for (const element of indices) {
    const trial = cubic(controls(m, u, m.elements[element]!, center));
    if (!best || trial.distance < best.distance) best = { ...trial, element };
  }
  if (!best) throw new RangeError('No candidate cable elements');
  return best;
}

/** Find the global nearest centerline point on the chosen cubic spans. */
export function closestAncfCable(m: Model, point: readonly number[], elements?: readonly number[]) {
  const c = vector('point', point);
  const result = nearest(m, m.displacement, c, subset(elements, m.elements.length));
  return {
    element: result.element,
    parameter: result.parameter,
    distance: result.distance,
    position: add(c, result.delta),
  };
}

export interface CableContactHistory {
  readonly displacement: Float64Array;
  readonly config: AncfCableContact;
  readonly report?: AncfCableContactReport;
}
export function advanceContact(
  m: Model,
  previous: CableContactHistory,
  u: Float64Array,
  rate?: TrialRate
): AncfCableContact {
  const config = previous.config;
  const spheres = config.spheres.map((p) => {
    const center = rate ? add(p.center, scale(p.velocity!, 1 / rate.inverseStep)) : p.center;
    if (p.enabled !== false)
      for (const i of p.elements!) {
        const e = m.elements[i]!;
        checkPanelSweep(
          controls(m, previous.displacement, e, p.center),
          controls(m, u, e, center),
          p.radius + config.cableRadius,
          config.maxPenetrationFraction ?? 0.9,
          cubic,
          'cable'
        );
      }
    return { ...p, center };
  });
  return { ...config, spheres };
}

// Shared constitutive law and directional derivative on a smooth
// contact branch. A zero step selects the static force.
export function cableLaw(
  config: Omit<AncfCableContact, 'spheres' | 'cableRadius'>,
  normal: V,
  depth: number,
  relative: V,
  dt: number,
  inverseStep: number
) {
  const speed = dot(relative, normal);
  const slip = sub(relative, scale(normal, speed));
  const slipSpeed = length(slip);
  const hertz = config.law === 'hertz';
  const factor = hertz ? Math.sqrt(depth) : 1;
  const cn = dt ? (config.normalDamping ?? 0) : 0;
  const ct = dt ? (config.shearDamping ?? 0) + dt * (config.shearStiffness ?? 0) : 0;
  const k = config.normalStiffness;
  const elastic = factor * k * depth;
  // During the first compressive increment, damp only the part of
  // the closure that has actually penetrated the collision envelope.
  const limited = inverseStep > 0 && speed < -depth * inverseStep;
  const normalSpeed = limited ? -depth * inverseStep : speed;
  const normalForce = Math.max(0, elastic - factor * cn * normalSpeed);
  const limit = (config.friction ?? 0) * normalForce;
  const sliding = ct * factor * slipSpeed > limit;
  const tau = sliding ? limit / slipSpeed : ct * factor;
  const force = sub(scale(normal, normalForce), scale(slip, tau));
  const energy = (elastic * depth) / (hertz ? 2.5 : 2);
  const loss = (elastic - normalForce) * speed,
    slipLoss = tau * slipSpeed ** 2;
  function derivative(dn: V, dDepth: number, dRelative: V) {
    const dSpeed = dot(dRelative, normal) + dot(relative, dn);
    const dSlip = sub(dRelative, add(scale(normal, dSpeed), scale(dn, speed)));
    const dFactor = hertz ? (0.5 * dDepth) / factor : 0;
    const dForce =
      factor * (k * dDepth - cn * (limited ? -dDepth * inverseStep : dSpeed)) +
      (dFactor * normalForce) / factor;
    const dTau = sliding
      ? (config.friction! * dForce - (tau * dot(slip, dSlip)) / slipSpeed) / slipSpeed
      : ct * dFactor;
    return sub(
      add(scale(dn, normalForce), scale(normal, dForce)),
      add(scale(dSlip, tau), scale(slip, dTau))
    );
  }
  return { force, normalForce, slipSpeed, sliding, energy, loss, slipLoss, derivative };
}

/** Evaluate the external cable load and add its negative derivative to
 * the internal-force tangent. Velocity changes by inverseStep times
 * the displacement variation during an implicit stage. */
export function cableContact(
  m: Model,
  u: Float64Array,
  config: AncfCableContact,
  velocity: Float64Array | undefined,
  dt: number,
  inverseStep: number,
  addEntry: SpatialAdd
) {
  const load = new Float64Array(u.length);
  const points: AncfCableContactPoint[] = [];
  let pressureEnergy = 0,
    dampingPower = 0,
    frictionPower = 0;
  for (const [sphere, p] of config.spheres.entries()) {
    if (p.enabled === false) continue;
    const hit = nearest(m, u, p.center, p.elements!);
    const { element, parameter, distance, delta } = hit;
    const radius = p.radius + config.cableRadius;
    const depth = radius - distance;
    if (depth <= 0) continue;
    if (depth > radius * (config.maxPenetrationFraction ?? 0.9))
      throw new InvalidDeformation('Excessive cable sphere penetration');
    const e = m.elements[element]!;
    const { N, T, R } = shape(parameter, e.length);
    const coords = e.dofs.map((id, j) => m.rest[id]! + u[id]! - (j % 6 < 3 ? p.center[j % 3]! : 0));
    const rates = e.dofs.map((id) => velocity?.[id] ?? 0);
    const s = blend(coords, T),
      b = blend(coords, R);
    const v = blend(rates, N),
      w = blend(rates, T),
      w2 = blend(rates, R);
    const ss = dot(s, s);
    const normal = scale(delta, -1 / distance);
    const denominator = ss + dot(delta, b);
    const interior = parameter > 0 && parameter < 1;
    if (!(ss > 1e-20) || (interior && !(denominator > 1e-12 * ss)))
      throw new InvalidDeformation('Singular closest cable coordinate');
    // The rigid surface sets the common application point. Clamp
    // to the centerline if penetration consumes the entire cable radius.
    const offset = distance > p.radius ? scale(normal, -p.radius) : delta;
    const arm = sub(offset, delta);
    const spin = dt ? p.angularVelocity! : zero;
    // Contact does not read the optional twist coordinate, so the axial spin is
    // unobserved here. Match it to that of the contacting sphere. This places the conjugate
    // torsional couple on the sphere and leaves pure cable bending.
    const twist = dot(s, spin);
    const omega = scale(add(cross(s, w), scale(s, twist)), 1 / ss);
    const relative = sub(
      add(dt ? p.velocity! : zero, cross(spin, offset)),
      add(v, cross(omega, arm))
    );
    const { force, normalForce, slipSpeed, sliding, energy, loss, slipLoss, derivative } = cableLaw(
      config,
      normal,
      depth,
      relative,
      dt,
      inverseStep
    );
    const moment = cross(force, arm);
    const g = scale(cross(moment, s), 1 / ss);
    const torque = add(cross(offset, force), scale(s, dot(s, moment) / ss));
    pressureEnergy += energy;
    dampingPower += loss;
    frictionPower += slipLoss;
    points.push({
      sphere,
      element,
      parameter,
      center: [...p.center],
      position: add(p.center, delta),
      point: add(p.center, offset),
      normal,
      depth,
      normalForce,
      slipSpeed,
      sliding,
      force,
      torque,
      cableMoment: cross(s, g),
      pressureEnergy: energy,
      dampingPower: loss,
      frictionPower: slipLoss,
    });
    if (!normalForce) continue;
    // Project the force and the work-conjugate bending couple with
    // the position and slope shape functions, respectively.
    for (const [i, id] of e.dofs.entries()) {
      const n = Math.floor(i / 3),
        axis = i % 3;
      load[id]! += -N[n]! * force[axis]! + T[n]! * g[axis]!;
    }
    for (const [j, col] of e.dofs.entries()) {
      const n = Math.floor(j / 3),
        axis = j % 3;
      const direction = xyz.map((k) => Number(k === axis));
      // Implicit derivative of (r - c)·r' = 0, in metres of material length.
      const dX = interior ? -(N[n]! * s[axis]! + T[n]! * delta[axis]!) / denominator : 0;
      const dr = add(scale(direction, N[n]!), scale(s, dX));
      const ds = add(scale(direction, T[n]!), scale(b, dX));
      const dv = add(scale(direction, N[n]! * inverseStep), scale(w, dX));
      const dw = add(scale(direction, T[n]! * inverseStep), scale(w2, dX));
      const dDepth = dot(normal, dr);
      const dn = scale(sub(scale(normal, dDepth), dr), 1 / distance);
      const dOffset = distance > p.radius ? scale(dn, -p.radius) : dr;
      const dArm = sub(dOffset, dr);
      const dss = 2 * dot(s, ds);
      const dOmega = scale(
        sub(
          add(add(cross(ds, w), cross(s, dw)), add(scale(ds, twist), scale(s, dot(ds, spin)))),
          scale(omega, dss)
        ),
        1 / ss
      );
      const dRelative = sub(
        sub(cross(spin, dOffset), dv),
        add(cross(dOmega, arm), cross(omega, dArm))
      );
      const df = derivative(dn, dDepth, dRelative);
      const dMoment = add(cross(df, arm), cross(force, dArm));
      const dg = scale(sub(add(cross(dMoment, s), cross(moment, ds)), scale(g, dss)), 1 / ss);
      for (const [i, id] of e.dofs.entries()) {
        const q = Math.floor(i / 3),
          k = i % 3;
        const value = N[q]! * df[k]! - T[q]! * dg[k]! + dX * (T[q]! * force[k]! - R[q]! * g[k]!);
        if (!Number.isFinite(value))
          throw new InvalidDeformation('Non-finite cable contact tangent');
        addEntry(id, col, value);
      }
    }
  }
  return {
    points,
    load: finite(load),
    pressureEnergy: scalar('contact energy', pressureEnergy, 'nonNegative'),
    dampingPower: scalar('contact loss', dampingPower, 'nonNegative'),
    frictionPower: scalar('sliding loss', frictionPower, 'nonNegative'),
  };
}
