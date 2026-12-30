/** Symmetric normal contact of thickened bilinear midsurfaces. */
import { fields, scalar } from './common';
import type { CohesiveResponse, Panel } from './cohesive';
import { InvalidDeformation } from './nonlinear';
import { checkPanelSweep, closestPanel, inner, type PanelFoot } from './shell-distance';
import { corners, shape } from './shell';
import { weighted } from './shell-reference';
import type { SpatialAdd } from './spatial-linear';

/** Automatic two-sided contact across nonincident panels of a shell model. */
export interface ShellSelfContact {
  /** Normal pressure in Pa per metre of thickness overlap. */
  readonly normalStiffness: number;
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
  /** World positions on the source and target midsurfaces, in m. */
  sourcePoint: number[];
  targetPoint: number[];
}
export interface ShellContactResponse {
  /** Panel pairs passing the box and topology filters. */
  candidates: number;
  /** Normal penalty energy in J, included in the shell's elastic energy. */
  elastic: number;
  points: ShellContactPoint[];
}

export function readSelfContact(input: ShellSelfContact, count: number): ShellSelfContact {
  fields('shell selfContact', input, [
    'normalStiffness',
    'maxPenetrationFraction',
    'subdivisions',
    'exclude',
  ]);
  const { normalStiffness, maxPenetrationFraction = 0.9, subdivisions = 1, exclude = [] } = input;
  scalar('normalStiffness', normalStiffness);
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
  return { normalStiffness, maxPenetrationFraction, subdivisions, exclude: pairs };
}

type V = number[];
type Model = { rest: Float64Array; displacement: Float64Array; elements: readonly Panel[] };
const xyz = [0, 1, 2];
function relative(corners: V[], point: V) {
  return corners.map((y) => xyz.map((k) => y[k]! - point[k]!));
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
    const radius = -panel.section.layers[0]!.bottom;
    // Use the same moving origin on both sides to retain precision in common translation.
    const positions = (v: Float64Array) =>
      panel.nodes.map((node) =>
        xyz.map((k) => s.rest[3 * node + k]! - s.rest[k]! + (v[3 * node + k]! - v[k]!))
      );
    const x = positions(u),
      start = swept ? positions(s.displacement) : x;
    const min = xyz.map(
      (k) => Math.min(...x.map((a) => a[k]!), ...start.map((a) => a[k]!)) - radius
    );
    const max = xyz.map(
      (k) => Math.max(...x.map((a) => a[k]!), ...start.map((a) => a[k]!)) + radius
    );
    for (const k of xyz) {
      lo[k] = Math.min(lo[k]!, min[k]!);
      hi[k] = Math.max(hi[k]!, max[k]!);
    }
    return { i, panel, radius, x, start, min, max, neighbors: [] as number[] };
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

type Box = ReturnType<typeof broadphase>['boxes'][number];
interface Hit {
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
function scatter(
  source: Box,
  station: number,
  sample: Sample,
  origin: V,
  { target, foot, gap }: Hit,
  kn: number,
  internal: Float64Array,
  add: SpatialAdd
): ShellContactPoint {
  const { u, v, weights, delta, distance: d } = foot;
  const thickness = source.radius + target.radius;
  if (!(d > 1e-12 * thickness))
    throw new InvalidDeformation('Coincident shell contact midsurfaces');
  const area = 0.5 * sample.jacobian;
  const k = kn * area,
    pressure = -kn * gap;
  const normal = delta.map((x) => -x / d),
    force = normal.map((x) => area * pressure * x);
  const freeU = u > 0 && u < 1,
    freeV = v > 0 && v < 1;
  const nu = [v - 1, 1 - v, v, -v],
    nv = [u - 1, -u, u, 1 - u];
  const a = weighted(nu, target.x),
    b = weighted(nv, target.x);
  const aa = inner(a, a),
    bb = inner(b, b),
    ab = inner(a, b) + inner(delta, weighted([1, -1, 1, -1], target.x));
  const det = aa * bb - ab * ab;
  if (freeU && freeV && !(det > 1e-12 * aa * bb))
    throw new InvalidDeformation('Degenerate shell contact projection');
  const invU = freeU ? (freeV ? bb / det : 1 / aa) : 0;
  const invV = freeV ? (freeU ? aa / det : 1 / bb) : 0;
  const invUV = freeU && freeV ? -ab / det : 0;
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
  for (const i of cols) {
    const su = invU * i.ru + invUV * i.rv,
      sv = invUV * i.ru + invV * i.rv;
    for (const j of cols) {
      const h = (i.axis === j.axis ? i.w * j.w : 0) - su * j.ru - sv * j.rv;
      const axial = (thickness / d) * normal[i.axis]! * normal[j.axis]! * i.w * j.w;
      const value = k * ((gap / d) * h + axial);
      if (value !== 0) add(i.index, j.index, value);
    }
  }
  const sourcePoint = weighted(sample.n, source.x).map((x, j) => x + origin[j]!);
  return {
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
}

export function assembleSelfContact(
  s: Model,
  opt: ShellSelfContact,
  u: Float64Array,
  interfaces: CohesiveResponse[],
  internal: Float64Array,
  add: SpatialAdd
): ShellContactResponse {
  const { boxes, candidates } = broadphase(s, opt, u, interfaces, false);
  const origin = xyz.map((k) => s.rest[k]! + u[k]!);
  const points: ShellContactPoint[] = [];
  let elastic = 0;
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
          const point = scatter(
            source,
            station,
            sample,
            origin,
            hit,
            opt.normalStiffness,
            internal,
            add
          );
          elastic -= 0.5 * point.area * point.pressure * point.gap;
          points.push(point);
        }
      }
  return { points, elastic, candidates };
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
