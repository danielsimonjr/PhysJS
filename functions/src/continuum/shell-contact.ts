/** Two-sided contact of thickened bilinear midsurfaces. */
import { cross } from '../collision/vector';
import { capsuleMotion, type CapsuleWitness } from './shell-capsule';
import { fields, scalar } from './common';
import type { CohesiveResponse, Panel } from './cohesive';
import { InvalidDeformation } from './nonlinear';
import {
  checkPanelSweep,
  closestPanel,
  closestTriangles,
  inner,
  type PanelFoot,
} from './shell-distance';
import { corners, shape } from './shell';
import { normalResponse, shearResponse, type ShellContactShear } from './shell-friction';
import { weighted } from './shell-reference';
import type { SpatialAdd } from './spatial-linear';

/** Automatic two-sided contact across nonincident panels of a shell model. */
export interface ShellSelfContact {
  /** Hooke is linear in depth. Hertz multiplies the rate and
   * stiffness coefficients by the square root of depth in metres. */
  readonly law?: 'hooke' | 'hertz';
  /** Normal coefficient in Pa/m for Hooke or Pa/m^(3/2) for Hertz. */
  readonly normalStiffness: number;
  /** Normal dashpot in Pa s/m for Hooke or Pa s/m^(3/2) for Hertz. */
  readonly normalDamping?: number;
  /** Nonnegative Coulomb coefficient, default zero. */
  readonly friction?: number;
  /** Tangential spring in Pa/m. Hertz scaling applies only to one-step memory. */
  readonly shearStiffness?: number;
  /** Tangential dashpot for one-step memory, in the same units as normalDamping. */
  readonly shearDamping?: number;
  /** Transport elastic slip between increments (default for a spring) or
   * use only the current displacement and rate (default with shear damping). */
  readonly memory?: 'elastic' | 'one-step';
  /** Contact integration cells per natural axis, integer 1–32. Default 1. */
  readonly subdivisions?: number;
  /** Limit on overlap as a fraction of the two half thicknesses, in (0,1). Default 0.9. */
  readonly maxPenetrationFraction?: number;
  /** Additional unordered panel pairs to ignore, using zero-based element indices. */
  readonly exclude?: readonly (readonly number[])[];
}

/** A load-bearing sample in the two-pass shell contact integral. */
export interface ShellContactPoint {
  source: number;
  target: number;
  /** Zero-based station, in cell then corner order. */
  station: number;
  /** Nodal weights in source and target corner order, respectively. */
  sourceWeights: number[];
  targetWeights: number[];
  /** Natural coordinates on the target, between −1 and 1. */
  coordinates: number[];
  feature: 'face' | 'edge' | 'corner';
  /** Signed separation in m. Negative in compression. */
  gap: number;
  /** Unit vector from the target to the source midsurface. */
  normal: number[];
  /** Pressure in Pa and half the reference quadrature area in m². */
  pressure: number;
  area: number;
  /** Physical force in N on the source. The opposite force acts on the target. */
  force: number[];
  /** Friction force and two couples. Absent on the increment completing cohesive rupture. */
  shear?: ShellContactShear;
  /** World positions on the source and target midsurfaces, in m. */
  sourcePoint: number[];
  targetPoint: number[];
}
export interface ShellContactResponse {
  /** Panel pairs passing the box and topology filters. */
  candidates: number;
  /** Stored normal and tangential energy in J, included in shell elastic energy. */
  elastic: number;
  /** Cumulative loss in J including this trial and released stations. */
  frictionDissipation: number;
  dampingDissipation: number;
  points: ShellContactPoint[];
}

export function readSelfContact(input: ShellSelfContact, count: number): ShellSelfContact {
  fields('shell selfContact', input, [
    'law',
    'normalDamping',
    'friction',
    'shearStiffness',
    'shearDamping',
    'memory',
    'normalStiffness',
    'maxPenetrationFraction',
    'subdivisions',
    'exclude',
  ]);
  const { normalStiffness, maxPenetrationFraction = 0.9, subdivisions = 1, exclude = [] } = input;
  scalar('normalStiffness', normalStiffness);
  const {
    law = 'hooke',
    normalDamping = 0,
    friction = 0,
    shearStiffness = 0,
    shearDamping = 0,
    memory = shearDamping ? 'one-step' : 'elastic',
  } = input;
  if (law !== 'hooke' && law !== 'hertz')
    throw new RangeError('Expected hooke or hertz shell contact');
  if (memory !== 'elastic' && memory !== 'one-step')
    throw new RangeError('Expected elastic or one-step shell contact memory');
  for (const [key, x] of Object.entries({ normalDamping, friction, shearStiffness, shearDamping }))
    scalar(key, x, 'nonNegative');
  if (friction && !shearStiffness && !shearDamping)
    throw new RangeError('Shell friction requires shear stiffness or damping');
  if (!friction && (shearStiffness || shearDamping || input.memory !== undefined))
    throw new RangeError('Shear settings require positive shell friction');
  if (memory === 'elastic' && shearDamping)
    throw new RangeError('Shear damping requires one-step memory');
  if (!Number.isInteger(subdivisions) || subdivisions < 1 || subdivisions > 32)
    throw new RangeError('Expected shell contact subdivisions between 1 and 32');
  if (scalar('maxPenetrationFraction', maxPenetrationFraction) >= 1)
    throw new RangeError('Shell maxPenetrationFraction must be below one');
  if (!Array.isArray(exclude)) throw new TypeError('Expected shell exclusion pairs');
  const seen = new Set<number>();
  const pairs = Array.from(exclude, (pair: readonly number[]) => {
    if (
      !Array.isArray(pair) ||
      pair.length !== 2 ||
      !Array.from(pair).every((i) => Number.isInteger(i) && i >= 0 && i < count) ||
      pair[0] === pair[1]
    )
      throw new RangeError('Expected two distinct panel indices in a shell exclusion');
    const i = Math.min(pair[0]!, pair[1]!),
      j = Math.max(pair[0]!, pair[1]!);
    if (seen.has(i * count + j)) throw new RangeError('Duplicate shell exclusion');
    seen.add(i * count + j);
    return [i, j];
  });
  return {
    normalStiffness,
    maxPenetrationFraction,
    subdivisions,
    exclude: pairs,
    ...(law === 'hertz' && { law }),
    ...(normalDamping && { normalDamping }),
    ...(friction && { friction, shearStiffness, shearDamping, memory }),
  };
}

type V = number[];
type Model = {
  rest: Float64Array;
  displacement: Float64Array;
  rotation: Float64Array;
  lastContact?: ShellContactResponse;
  interfaces: readonly { failure: number }[];
  separationHistory: Float64Array;
  elements: readonly Panel[];
};
const xyz = [0, 1, 2];
export function relative(corners: V[], point: V) {
  return corners.map((y) => xyz.map((k) => y[k]! - point[k]!));
}

/** Current, previous and swept bounds with a shared translating origin. */
export function contactBox<P extends { nodes: number[] }>(
  s: Pick<Model, 'rest' | 'displacement'>,
  panel: P,
  i: number,
  radius: number,
  u: Float64Array,
  swept: boolean,
  history: boolean
) {
  // Use the same moving origin on both sides to retain precision in common translation.
  const positions = (v: Float64Array) =>
    panel.nodes.map((node) =>
      xyz.map((k) => s.rest[3 * node + k]! - s.rest[k]! + (v[3 * node + k]! - v[k]!))
    );
  const x = positions(u),
    start = swept ? positions(s.displacement) : x;
  const min = xyz.map((k) => Math.min(...x.map((a) => a[k]!), ...start.map((a) => a[k]!)) - radius);
  const max = xyz.map((k) => Math.max(...x.map((a) => a[k]!), ...start.map((a) => a[k]!)) + radius);
  const previous = !swept && history ? positions(s.displacement) : start;
  return { i, panel, radius, x, start, previous, min, max, neighbors: [] as number[] };
}
function broadphase(
  s: Model,
  opt: ShellSelfContact,
  u: Float64Array,
  interfaces: CohesiveResponse[],
  swept: boolean
) {
  const count = s.elements.length;
  const skip = new Set<number>();
  for (const [i, j] of opt.exclude ?? []) skip.add(i! * count + j!);
  for (const c of interfaces)
    if (!c.detached) skip.add(Math.min(c.lower, c.upper) * count + Math.max(c.lower, c.upper));
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  const boxes = s.elements.map((panel, i) => {
    const box = contactBox(
      s,
      panel,
      i,
      -panel.section.layers[0]!.bottom,
      u,
      swept,
      !!(opt.friction || opt.normalDamping)
    );
    const { min, max } = box;
    for (const k of xyz) {
      lo[k] = Math.min(lo[k]!, min[k]!);
      hi[k] = Math.max(hi[k]!, max[k]!);
    }
    return box;
  });
  const axis = xyz.reduce((a, b) => (hi[a]! - lo[a]! >= hi[b]! - lo[b]! ? a : b));
  const ordered = boxes.slice().sort((a, b) => a.min[axis]! - b.min[axis]!);
  let candidates = 0;
  for (const [j, a] of ordered.entries())
    for (let k = j + 1; k < count; k++) {
      const b = ordered[k]!;
      if (b.min[axis]! > a.max[axis]!) break;
      if (xyz.some((d) => b.min[d]! > a.max[d]! || b.max[d]! < a.min[d]!)) continue;
      if (a.panel.nodes.some((n) => b.panel.nodes.includes(n))) continue;
      if (skip.has(Math.min(a.i, b.i) * count + Math.max(a.i, b.i))) continue;
      a.neighbors.push(b.i);
      b.neighbors.push(a.i);
      candidates++;
    }
  return { boxes, candidates };
}

type Box = ReturnType<typeof contactBox>;
export interface Hit {
  target: Box;
  foot: PanelFoot;
  gap: number;
}

type Sample = { n: number[]; jacobian: number };
// Subdivide only contact integration, and only on broadphase candidates.
// Use the reference midsurface area even on a warped panel.
function samples(s: Model, panel: Panel, divisions = 1): Sample[] {
  if (divisions === 1) return panel.gauss;
  const x = panel.nodes.map((i) =>
    xyz.map((k) => s.rest[3 * i + k]! - s.rest[3 * panel.nodes[0]! + k]!)
  );
  const points: Sample[] = [];
  for (let j = 0; j < divisions; j++)
    for (let i = 0; i < divisions; i++)
      for (const [r, t] of corners) {
        const { n, dr, ds } = shape(
          panel.section,
          (2 * i + 1 + r / Math.sqrt(3)) / divisions - 1,
          (2 * j + 1 + t / Math.sqrt(3)) / divisions - 1
        );
        const a = weighted(dr, x),
          b = weighted(ds, x);
        const jacobian =
          Math.hypot(
            ...xyz.map((k) => {
              const l = (k + 1) % 3,
                m = (k + 2) % 3;
              return a[l]! * b[m]! - a[m]! * b[l]!;
            })
          ) /
          (divisions * divisions);
        points.push({ n, jacobian });
      }
  return points;
}

// Envelope Hessian of min_{u,v} |q(u,v)-p|²/2. The two parameter
// derivatives are eliminated by a Schur complement. On an edge only the
// free coordinate contributes, and at a vertex both are fixed.
export function contactStation(
  source: Box,
  station: number,
  sample: Sample,
  origin: V,
  { target, foot, gap }: Hit,
  opt: ShellSelfContact,
  prior: Pick<ShellContactPoint, 'gap' | 'shear'> | undefined,
  releasing: boolean,
  dt: number,
  oldQ: Float64Array,
  q: Float64Array,
  internal: Float64Array,
  add: SpatialAdd,
  witness?: CapsuleWitness
) {
  const { u, v, weights, delta, distance: d } = foot;
  const thickness = source.radius + target.radius;
  if (!(d > 1e-12 * thickness))
    throw new InvalidDeformation('Coincident shell contact midsurfaces');
  const area = 0.5 * sample.jacobian;
  const previousGap =
    prior?.gap ??
    (opt.friction || opt.normalDamping
      ? (foot.linear ? closestTriangles : closestPanel)(
          relative(
            target.previous,
            sample.n.length === 1 ? source.previous[0]! : weighted(sample.n, source.previous)
          )
        ).distance - thickness
      : 0);
  const law = normalResponse(opt, -gap, previousGap, dt, area);
  const { pressure } = law;
  const normal = delta.map((x) => -x / d),
    force = normal.map((x) => area * pressure * x);
  const freeU = foot.linear ? foot.linear.du.some(Boolean) : u > 0 && u < 1,
    freeV = foot.linear ? foot.linear.dv.some(Boolean) : v > 0 && v < 1;
  const nu = foot.linear?.du ?? [v - 1, 1 - v, v, -v],
    nv = foot.linear?.dv ?? [u - 1, -u, u, 1 - u];
  const a = weighted(nu, target.x),
    b = weighted(nv, target.x);
  const aa = inner(a, a),
    bb = inner(b, b),
    ab = inner(a, b) + (foot.linear ? 0 : inner(delta, weighted([1, -1, 1, -1], target.x)));
  const det = aa * bb - ab * ab;
  if (freeU && freeV && !(det > 1e-12 * aa * bb))
    throw new InvalidDeformation('Degenerate shell contact projection');
  const invU = freeU ? (freeV ? bb / det : 1 / aa) : 0;
  const invV = freeV ? (freeU ? aa / det : 1 / bb) : 0;
  const invUV = freeU && freeV ? -ab / det : 0;
  const motion = witness && capsuleMotion(witness, delta, weights, a, b, nu, nv, invU, invV, invUV);
  const cols = [];
  for (const side of [source, target])
    for (const [i, id] of side.panel.nodes.entries()) {
      const targetSide = side === target;
      const w = targetSide ? weights[i]! : -sample.n[i]!;
      for (const axis of xyz) {
        const index = 6 * id + axis;
        internal[index]! += w * force[axis]!;
        const ru = w * a[axis]! + (targetSide ? nu[i]! * delta[axis]! : 0);
        const rv = w * b[axis]! + (targetSide ? nv[i]! * delta[axis]! : 0);
        cols.push({ index, axis, w, ru, rv });
      }
    }
  const du: number[] = [],
    dv: number[] = [];
  if (motion) {
    // Force on the capsule at the selected material point along the
    // spine. The generalized moment includes the moving lever arm.
    const nodes = [...source.panel.nodes, ...target.panel.nodes];
    const base = 6 * nodes[0]! + 3;
    const moment = cross(motion.arm, force);
    for (const k of xyz) internal[base + k]! -= moment[k]!;
    for (const [j, { U, V, dr, dArm }] of motion.cols.entries()) {
      const column = 6 * nodes[Math.floor(j / 6)]! + (j % 6);
      const depth = -inner(normal, dr);
      const dforce = xyz.map(
        (k) =>
          area * (normal[k]! * law.slope * depth + (pressure * (dr[k]! + normal[k]! * depth)) / d)
      );
      const rotate = cross(dArm, force),
        turn = cross(motion.arm, dforce);
      for (const k of xyz) add(base + k, column, -rotate[k]! - turn[k]!);
      for (const [i, node] of nodes.entries()) {
        const w = i ? weights[i - 1]! : -1;
        const dw = i ? nu[i - 1]! * U + nv[i - 1]! * V : 0;
        for (const k of xyz) {
          const value = w * dforce[k]! + dw * force[k]!;
          if (value !== 0) add(6 * node + k, column, value);
        }
      }
    }
  } else
    for (const i of cols) {
      const su = invU * i.ru + invUV * i.rv,
        sv = invUV * i.ru + invV * i.rv;
      if (opt.friction) {
        du.push(-su);
        dv.push(-sv);
      }
      for (const j of cols) {
        const h = (i.axis === j.axis ? i.w * j.w : 0) - su * j.ru - sv * j.rv;
        const axial = normal[i.axis]! * normal[j.axis]! * i.w * j.w;
        const value = area * ((pressure / d) * (axial - h) + law.slope * axial);
        if (value !== 0) add(i.index, j.index, value);
      }
    }
  const sourcePoint = (sample.n.length === 1 ? source.x[0]! : weighted(sample.n, source.x)).map(
    (x, j) => x + origin[j]!
  );
  const point: ShellContactPoint = {
    source: source.i,
    target: target.i,
    station,
    sourceWeights: sample.n.slice(),
    targetWeights: weights,
    coordinates: [2 * u - 1, 2 * v - 1],
    feature: freeU && freeV ? 'face' : freeU || freeV ? 'edge' : 'corner',
    gap,
    normal,
    pressure,
    area,
    force,
    sourcePoint,
    targetPoint: sourcePoint.map((x, j) => x + delta[j]!),
  };
  // Shear during cohesive rupture belongs to the cohesive law. The
  // first frictional increment starts from the newly detached state.
  if (opt.friction && !releasing) {
    point.shear = shearResponse(
      opt,
      point,
      prior,
      previousGap,
      law,
      dt,
      source,
      target,
      { nu, nv, a, b, du, dv, motion },
      oldQ,
      q,
      internal,
      add
    );
    for (const k of xyz) point.force[k]! += point.shear.force[k]!;
  }
  return { point, law };
}

export function assembleSelfContact(
  s: Model,
  opt: ShellSelfContact,
  u: Float64Array,
  interfaces: CohesiveResponse[],
  q: Float64Array,
  dt: number,
  internal: Float64Array,
  add: SpatialAdd
): ShellContactResponse {
  const { boxes, candidates } = broadphase(s, opt, u, interfaces, false);
  const origin = xyz.map((k) => s.rest[k]! + u[k]!);
  const points: ShellContactPoint[] = [];
  let elastic = 0;
  let frictionDissipation = s.lastContact?.frictionDissipation ?? 0;
  let dampingDissipation = s.lastContact?.dampingDissipation ?? 0;
  // A station can touch multiple sheets. Match each previous contact at
  // most once, preferring the same target over a neighbor across a seam.
  const released = new Set<number>();
  if (opt.friction)
    for (const [i, link] of interfaces.entries())
      if (
        link.detached &&
        s.separationHistory
          .subarray(4 * i, 4 * i + 4)
          .some((value) => value < s.interfaces[i]!.failure)
      ) {
        released.add(link.lower * s.elements.length + link.upper);
        released.add(link.upper * s.elements.length + link.lower);
      }
  const history = new Map<number, ShellContactPoint[]>();
  if (![frictionDissipation, dampingDissipation].every((v) => Number.isFinite(v) && v >= 0))
    throw new RangeError('Invalid shell contact dissipation history');
  const count = 4 * (opt.subdivisions ?? 1) ** 2;
  for (const previous of s.lastContact?.points ?? []) {
    if (
      ![previous.source, previous.target].every(
        (i) => Number.isInteger(i) && i >= 0 && i < s.elements.length
      ) ||
      previous.source === previous.target ||
      !Number.isInteger(previous.station) ||
      previous.station < 0 ||
      previous.station >= count ||
      !Number.isFinite(previous.gap) ||
      (previous.shear &&
        (!Number.isFinite(previous.shear.elastic) ||
          previous.shear.elastic < 0 ||
          previous.shear.elasticSlip.length !== 3 ||
          !Array.from(previous.shear.elasticSlip).every(Number.isFinite)))
    )
      throw new RangeError('Invalid shell contact history');
    const id = previous.source * count + previous.station;
    const entries = history.get(id) ?? [];
    entries.push(previous);
    history.set(id, entries);
  }
  for (const source of boxes)
    if (source.neighbors.length)
      for (const [station, sample] of samples(s, source.panel, opt.subdivisions).entries()) {
        const p = weighted(sample.n, source.x);
        const hits: Hit[] = [];
        for (const id of source.neighbors) {
          const target = boxes[id]!,
            h = source.radius + target.radius;
          const foot = closestPanel(relative(target.x, p));
          const gap = foot.distance - h;
          if (gap < -1e-13 * h) hits.push({ target, foot, gap });
        }
        // A projection on a seam belongs to one local patch only. Distinct
        // layers can still contact the same sample from opposite sides.
        hits.sort((a, b) => a.gap - b.gap || a.target.i - b.target.i);
        const used = new Set<number>();
        for (const hit of hits) {
          if (hit.target.panel.nodes.some((i) => used.has(i))) continue;
          for (const node of hit.target.panel.nodes) used.add(node);
          const entries = history.get(source.i * count + station);
          let previous: ShellContactPoint | undefined;
          if (entries) {
            let i = entries.findIndex((p) => p.target === hit.target.i);
            if (i < 0)
              i = entries.findIndex((p) =>
                s.elements[p.target]!.nodes.some((n) => hit.target.panel.nodes.includes(n))
              );
            if (i >= 0) previous = entries.splice(i, 1)[0];
          }
          const { point, law } = contactStation(
            source,
            station,
            sample,
            origin,
            hit,
            opt,
            previous,
            released.has(source.i * s.elements.length + hit.target.i),
            dt,
            s.rotation,
            q,
            internal,
            add
          );
          elastic += law.elastic + (point.shear?.elastic ?? 0);
          dampingDissipation += law.loss;
          frictionDissipation += point.shear?.loss ?? 0;
          points.push(point);
        }
      }
  for (const entries of history.values())
    for (const previous of entries) frictionDissipation += previous.shear?.elastic ?? 0;
  return { points, elastic, candidates, frictionDissipation, dampingDissipation };
}

/** Reject unconstrained crossings only for converged increments. Intermediate
 * Newton iterates do not define physical motion. */
export function validateContactSweep(
  s: Model,
  opt: ShellSelfContact,
  u: Float64Array,
  interfaces: CohesiveResponse[]
) {
  const { boxes } = broadphase(s, opt, u, interfaces, true);
  for (const source of boxes)
    if (source.neighbors.length)
      for (const sample of samples(s, source.panel, opt.subdivisions)) {
        const from = weighted(sample.n, source.start),
          to = weighted(sample.n, source.x);
        for (const id of source.neighbors) {
          const target = boxes[id]!;
          checkPanelSweep(
            relative(target.start, from),
            relative(target.x, to),
            source.radius + target.radius,
            opt.maxPenetrationFraction ?? 0.9
          );
        }
      }
}
