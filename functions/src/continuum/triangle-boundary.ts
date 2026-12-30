/** Boundary conditions and distributed loads for rotation-free triangles. */
import { AXES, add, cross, dot, scale, sub, type Vec } from '../collision/vector';
import { fields, finite, scalar, vector } from './common';
import { InvalidDeformation } from './nonlinear';
import type { SpatialAdd } from './spatial-linear';
import { triangleSlope, type TriangleSlope } from './triangle-curvature';
import type { TriangleShell, SparseTriangleShell, TriangleShellOptions } from './triangle-shell';

/** N/m at the two ends of a boundary edge, interpolated linearly along it. */
export interface TriangleShellEdgeLoad {
  readonly nodes: readonly number[];
  readonly traction: Vec;
  /** End traction defaults to the start traction. */
  readonly endTraction?: Vec;
  /** World axes (default), or edge tangent, normal × tangent and face normal. */
  readonly frame?: 'world' | 'edge';
  /** Integrate per metre of reference (default) or current length. */
  readonly length?: 'reference' | 'current';
  /** Dimensionless load multiplier, initially 1 by default. */
  readonly scale?: number;
}

/** Fixed tangent plane on a supported edge with optional prescribed rotation. */
export interface TriangleShellSlope {
  readonly nodes: readonly number[];
  /** Radians from the rest face about the directed edge, positive by the right hand rule. */
  readonly angle?: number;
}

type Model = TriangleShell | SparseTriangleShell;
type Triangle = TriangleShell['elements'][number];
interface Line {
  id: number;
  a: number;
  b: number;
  from: Vec;
  to: Vec;
  local: boolean;
  current: boolean;
  referenceLength: number;
}
export interface Boundary {
  slopes: TriangleSlope[];
  edges: Line[];
  referenceArea: boolean;
  /** Destination vertices for the three primary force blocks. */
  destinations: readonly number[];
}
type Trial = Pick<TriangleShell, 'followerPressure' | 'edgeScale' | 'slopeAngle'>;
const axes = [0, 1, 2];
const key = (a: number, b: number) => (a < b ? a + ',' + b : b + ',' + a);

export function triangleBoundaries(options: TriangleShellOptions, elements: Triangle[]) {
  const { edgeLoads = [], slopes = [], loadAssembly = 'consistent' } = options;
  if (loadAssembly !== 'consistent' && loadAssembly !== 'chrono-10')
    throw new TypeError('Unknown triangle shell load assembly');
  if (
    loadAssembly === 'chrono-10' &&
    options.nodes.some((n) => n.fixed?.some(Boolean) && !n.fixed.every(Boolean))
  )
    throw new RangeError('Chrono 10 load assembly requires whole-node supports');
  if (!Array.isArray(edgeLoads) || !Array.isArray(slopes))
    throw new TypeError('Expected triangle shell edge loads and slopes');
  const followerPressure = new Float64Array(elements.length);
  const edgeScale = new Float64Array(edgeLoads.length);
  const slopeAngle = new Float64Array(slopes.length);
  const links = new Map<string, { id: number; corner: number }>();
  const boundary: Boundary[] = elements.map((face, id) => {
    const source = options.elements[id]!;
    if (
      source.pressureArea !== undefined &&
      source.pressureArea !== 'reference' &&
      source.pressureArea !== 'current'
    )
      throw new TypeError('Unknown triangle shell pressure area');
    if (source.followerPressure !== undefined)
      followerPressure[id] = scalar('followerPressure', source.followerPressure, 'finite');
    for (const corner of axes)
      if (face.neighbours[corner] === -1) {
        const a = face.nodes[(corner + 1) % 3]!,
          b = face.nodes[(corner + 2) % 3]!;
        links.set(key(a, b), { id, corner });
      }
    let destinations = face.nodes.slice(0, 3);
    if (loadAssembly === 'chrono-10') {
      // ChLoad::LoadIntLoadResidual_F advances the local force index
      // only for active sub-blocks. Thus a free opposite vertex can
      // receive the force of a fixed corner. Recreate the full stencil
      // before filtering, since opposite nodes may repeat in a fan.
      const stencil = destinations.slice();
      for (const j of face.neighbours)
        if (j >= 0)
          stencil.push(options.elements[j]!.nodes.find((v) => !destinations.includes(v))!);
      destinations = stencil.filter((i) => !options.nodes[i]!.fixed?.[0]).slice(0, 3);
    }
    return {
      slopes: [],
      edges: [],
      destinations,
      referenceArea: source.pressureArea === 'reference',
    };
  });
  function boundaryAt(pair: readonly number[]) {
    if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(Number.isSafeInteger))
      throw new TypeError('Expected two boundary node indices');
    const link = links.get(key(pair[0]!, pair[1]!));
    if (!link) throw new RangeError('Expected an exterior triangle shell edge');
    const face = elements[link.id]!;
    return {
      face,
      group: boundary[link.id]!,
      i: link.corner,
      a: face.nodes.indexOf(pair[0]!),
      b: face.nodes.indexOf(pair[1]!),
    };
  }
  for (const [id, line] of edgeLoads.entries()) {
    fields('triangle shell edge load', line, [
      'nodes',
      'traction',
      'endTraction',
      'frame',
      'length',
      'scale',
    ]);
    const { face, group, a, b } = boundaryAt(line.nodes);
    const { frame = 'world', length = 'reference', scale = 1 } = line;
    if ((frame !== 'world' && frame !== 'edge') || (length !== 'reference' && length !== 'current'))
      throw new TypeError('Invalid triangle shell line load frame or length');
    const from = vector('traction', line.traction);
    const to = line.endTraction === undefined ? from : vector('endTraction', line.endTraction);
    group.edges.push({
      id,
      a,
      b,
      from,
      to,
      local: frame === 'edge',
      current: length === 'current',
      referenceLength: Math.hypot(...sub(face.reference[b]!, face.reference[a]!)),
    });
    edgeScale[id] = scalar('scale', scale, 'finite');
  }
  for (const [id, slope] of slopes.entries()) {
    fields('triangle shell slope', slope, ['nodes', 'angle']);
    const { face, group, a, b, i } = boundaryAt(slope.nodes);
    if (options.formulation === 'chrono-10')
      throw new RangeError('Boundary slopes require the variational formulation');
    if (group.slopes.some((s) => s.a === i)) throw new RangeError('Duplicate triangle shell slope');
    for (const k of [a, b]) {
      const node = options.nodes[face.nodes[k]!]!;
      if (!node.fixed?.every(Boolean))
        throw new RangeError('Boundary slopes require two fixed endpoints');
      if (node.prescribed?.some(Boolean))
        throw new RangeError('Boundary slopes require stationary endpoints');
    }
    group.slopes.push(
      triangleSlope(face.reference, i, face.gradients[i]!, a === (i + 1) % 3 ? 1 : -1, id)
    );
    slopeAngle[id] = scalar('angle', slope.angle === undefined ? 0 : slope.angle, 'finite');
  }
  return {
    boundary,
    loadAssembly,
    followerPressure,
    edgeScale,
    slopeAngle,
    previousFollowerPressure: new Float64Array(followerPressure.length),
    previousEdgeScale: new Float64Array(edgeScale.length),
    previousSlopeAngle: new Float64Array(slopeAngle.length),
  };
}

/** Check edits to live targets before starting a Newton solve. */
export function checkTriangleTargets(s: Model) {
  finite(s.followerPressure);
  finite(s.edgeScale);
  finite(s.slopeAngle);
  if (s.slopeAngle.length)
    for (const [i, group] of s.boundary.entries())
      for (const b of group.slopes) {
        for (const k of [b.b, b.c])
          for (const j of axes) {
            const dof = 3 * s.elements[i]!.nodes[k]! + j;
            if (s.prescribed[dof] !== 0 || s.displacement[dof] !== 0)
              throw new RangeError('Boundary slopes require stationary endpoints');
          }
      }
}
export function commitTriangleTargets(s: Model, source: Trial = s) {
  s.previousFollowerPressure.set(source.followerPressure);
  s.previousEdgeScale.set(source.edgeScale);
  s.previousSlopeAngle.set(source.slopeAngle);
}
const interpolate = (a: Float64Array, b: Float64Array, t: number) =>
  t === 1 ? b : b.map((v, i) => (1 - t) * a[i]! + t * v);
export function triangleTargets(s: Model, fraction: number, dynamic: boolean): Trial {
  return {
    followerPressure: dynamic
      ? s.followerPressure
      : interpolate(s.previousFollowerPressure, s.followerPressure, fraction),
    edgeScale: dynamic ? s.edgeScale : interpolate(s.previousEdgeScale, s.edgeScale, fraction),
    slopeAngle: interpolate(s.previousSlopeAngle, s.slopeAngle, fraction),
  };
}

export function triangleFollower(s: Model, loads: Trial) {
  if (loads.followerPressure.some(Boolean)) return true;
  if (loads.edgeScale.length)
    for (const group of s.boundary)
      for (const line of group.edges)
        if ((line.local || line.current) && loads.edgeScale[line.id]) return true;
  return false;
}

function addFaceLoad(
  face: Triangle,
  group: Boundary,
  pressure: number,
  edgeScale: Float64Array,
  u: Float64Array,
  force: Float64Array,
  insert?: SpatialAdd
) {
  const ids = face.nodes;
  const v = axes.map((i) =>
    axes.map((k) => face.reference[i]![k]! + (u[3 * ids[i]! + k]! - u[3 * ids[0]! + k]!))
  );
  const a = v[1]!,
    b = v[2]!,
    areaVector = cross(a, b),
    area2 = Math.hypot(...areaVector);
  if (!(area2 > 2e-12 * face.area && Number.isFinite(area2)))
    throw new InvalidDeformation('Collapsed loaded triangle');
  const n = scale(areaVector, 1 / area2);
  const scatter = (i: number, f: Vec, column?: number) => {
    const node = group.destinations[i];
    if (node === undefined) return;
    for (const k of axes) {
      const row = 3 * node + k;
      if (column === undefined) force[row]! += f[k]!;
      else insert!(row, column, f[k]!);
    }
  };
  // For a column at vertex i, δ(area vector) = δx_i × arm[i].
  const arm = [sub(a, b), b, scale(a, -1)];
  function distribute(d?: { i: number; k: number }) {
    const column = d ? 3 * ids[d.i]! + d.k : undefined;
    const da = d ? cross(AXES[d.k]!, arm[d.i]!) : undefined;
    const dn = da ? scale(sub(da, scale(n, dot(n, da))), 1 / area2) : undefined;
    if (pressure) {
      const vector = group.referenceArea ? scale(dn ?? n, 2 * face.area) : (da ?? areaVector);
      const f = scale(vector, pressure / 6);
      for (const i of axes) scatter(i, f, column);
    }
    for (const line of group.edges) {
      const multiplier = edgeScale[line.id]!;
      if (!multiplier || (d && !line.local && !line.current)) continue;
      const edge = sub(v[line.b]!, v[line.a]!);
      const length = Math.hypot(...edge),
        t = scale(edge, 1 / length);
      const factor = d?.i === line.b ? 1 : d?.i === line.a ? -1 : 0;
      const dLength = d ? factor * t[d.k]! : 0;
      const binormal = cross(n, t);
      const dt = d
        ? scale(sub(scale(AXES[d.k]!, factor), scale(t, dLength)), 1 / length)
        : undefined;
      const db = dt ? add(cross(dn!, t), cross(n, dt)) : undefined;
      const project = (q: Vec, x: Vec, y: Vec, z: Vec) =>
        axes.map((k) => q[0]! * x[k]! + q[1]! * y[k]! + q[2]! * z[k]!);
      for (const [row, p, q] of [
        [line.a, line.from, line.to],
        [line.b, line.to, line.from],
      ] as const) {
        // Analytical integral of each nodal shape times the linear line traction.
        const traction = scale(add(scale(p, 2), q), multiplier / 6);
        const f = line.local ? project(traction, t, binormal, n) : traction;
        const l = line.current ? length : line.referenceLength;
        if (!d) scatter(row, scale(f, l));
        else {
          const df = line.local ? project(traction, dt!, db!, dn!) : [0, 0, 0];
          scatter(row, add(scale(df, l), scale(f, line.current ? dLength : 0)), column);
        }
      }
    }
  }
  distribute();
  if (insert) for (const i of axes) for (const k of axes) distribute({ i, k });
}

export function surfaceForces(s: Model, loads: Trial, u: Float64Array, insert?: SpatialAdd) {
  if (u.length !== s.rest.length)
    throw new RangeError('Expected one displacement per degree of freedom');
  const force = new Float64Array(finite(u).length);
  for (const [i, face] of s.elements.entries()) {
    const group = s.boundary[i]!,
      p = loads.followerPressure[i]!;
    if (p || group.edges.length) addFaceLoad(face, group, p, loads.edgeScale, u, force, insert);
  }
  return finite(force);
}
