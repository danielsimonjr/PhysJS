/** Convex parts in the source frame, ready for addColliders, principalCompound
 * or a scenario asset. Each individual shape is centred on its own mass. */
import { massProperties } from '@danielsimonjr/mathts-functions';
import {
  MATERIAL_FIELDS,
  type ColliderDescriptor,
  type NumericInput,
} from '@danielsimonjr/physjs-core';
import { readValue, rejectUnknownKeys, requireRecord } from '../world/validate';
import { EPS, partitionLoops } from './decompose-planar';
import { closedMesh, partitionMesh, sampleMesh } from './decompose-volume';
import { validateShape } from './shapes';
import type { SurfaceOptions } from './terrain';

/** Vertex data accepted by the decomposition routines. */
export type DecompositionVertices = readonly NumericInput[] | NumericInput;
/** Shared controls for convex decomposition. */
export interface DecompositionOptions extends SurfaceOptions {
  /** Filter internal face normals against compatible parts on the same body. */
  readonly fixInternalEdges?: boolean;
  readonly density?: number;
  readonly contributesMass?: boolean;
  /** Fail instead of overfilling a gap when a partition needs more pieces. */
  readonly maxConvexHulls?: number;
}
/** Controls for splitting a polygon into convex pieces. */
export interface PolygonDecompositionOptions extends DecompositionOptions {
  /** Disjoint holes strictly inside the outer boundary. Either winding is accepted. */
  readonly holes?: readonly DecompositionVertices[];
}
/** Controls for decomposing a mesh. */
export interface MeshDecompositionOptions extends DecompositionOptions {
  /** Supply 1–512 samples across the longest axis for approximate box packing.
   * Omit for geometric partitioning along the original mesh planes. */
  readonly resolution?: number;
}
/** Input options for the supported convex decomposition paths. */
export type ConvexDecompositionOptions =
  (DecompositionOptions & { readonly dims: 2 }) | (MeshDecompositionOptions & { readonly dims: 3 });

const keys = new Set([
  ...Object.keys(MATERIAL_FIELDS),
  'density',
  'contributesMass',
  'fixInternalEdges',
  'contactSkin',
  'combine',
  'surfaceVelocity',
  'enabled',
  'sensor',
  'activeCollisionTypes',
  'activeEvents',
  'activeHooks',
  'collisionGroups',
  'solverGroups',
  'hitSpeedThreshold',
  'contactForceThreshold',
  'maxConvexHulls',
]);
function settings(options: DecompositionOptions) {
  rejectUnknownKeys('decomposition options', options, keys);
  if (options.fixInternalEdges !== undefined && typeof options.fixInternalEdges !== 'boolean')
    throw new TypeError('fixInternalEdges must be boolean');
  const { maxConvexHulls: limit = 4096, density = 1, ...rest } = options;
  if (!Number.isSafeInteger(limit) || limit < 1)
    throw new RangeError('maxConvexHulls must be a positive integer');
  readValue('density', density, { components: 1, scalar: true, rule: 'positive' });
  return { limit, material: { ...rest, density } };
}

function rows(vertices: DecompositionVertices, dims: number) {
  if (Array.isArray(vertices) && vertices.length && typeof vertices[0] !== 'number')
    return Array.from(vertices, (p, i) =>
      readValue('vertex ' + i, p, { components: dims, rule: 'finite' })
    );
  if (!Array.isArray(vertices) && !ArrayBuffer.isView(vertices))
    throw new TypeError('expected vertex rows or packed coordinates');
  if (!vertices.length || vertices.length % dims)
    throw new RangeError('incomplete vertex coordinates');
  const flat = readValue('vertices', vertices, { components: vertices.length, rule: 'finite' });
  return Array.from({ length: flat.length / dims }, (_, i) => flat.slice(i * dims, (i + 1) * dims));
}

/** Remap repeated coordinate triples before checking manifold adjacency.
 * Scale only referenced vertices, including distant translated meshes. */
function normalize(vertices: number[][], input: NumericInput, dims: number) {
  if (!Array.isArray(input) && !ArrayBuffer.isView(input))
    throw new TypeError('expected flat indices');
  if (!input.length || input.length % dims)
    throw new RangeError('incomplete decomposition indices');
  const ids = new Map<string, number>(),
    used: number[][] = [];
  const indices = Array.from(input, (i) => {
    if (!Number.isSafeInteger(i) || i < 0 || i >= vertices.length)
      throw new RangeError('invalid decomposition index');
    const p = vertices[i]!,
      key = p.join(',');
    let id = ids.get(key);
    if (id === undefined) {
      id = used.length;
      ids.set(key, id);
      used.push(p);
    }
    return id;
  });
  const origin = [...used[0]!],
    upper = [...origin];
  for (const p of used)
    for (let k = 0; k < dims; k++) {
      origin[k] = Math.min(origin[k]!, p[k]!);
      upper[k] = Math.max(upper[k]!, p[k]!);
    }
  const scale = Math.max(...origin.map((x, k) => upper[k]! - x));
  if (!Number.isFinite(scale) || scale <= 0) throw new RangeError('invalid decomposition bounds');
  const max = origin.map((x, k) => (upper[k]! - x) / scale);
  if (max.some((x) => x <= EPS)) throw new RangeError('flat or degenerate input');
  const points = used.map((p) => p.map((x, k) => (x - origin[k]!) / scale));
  return { indices, points, origin, scale, max };
}

type Frame = ReturnType<typeof normalize>;
type Settings = ReturnType<typeof settings>;

function box(
  frame: Frame,
  material: Settings['material'],
  min: number[],
  max: number[]
): ColliderDescriptor {
  const halfExtents = min.map((x, k) => ((max[k]! - x) * frame.scale) / 2);
  const offset = min.map((x, k) => frame.origin[k]! + (frame.scale * (x + max[k]!)) / 2);
  return {
    ...material,
    shape: { type: min.length === 2 ? 'rectangle' : 'box', halfExtents },
    offset,
  };
}

/** Translate the MathTS centroid back to the source frame while keeping
 * local vertices near zero. Use analytic boxes for aligned rectangular cells. */
function centered(
  frame: Frame,
  { limit, material }: Settings,
  { parts, measure }: { parts: number[][][]; measure: number }
) {
  if (parts.length > limit) throw new RangeError('maxConvexHulls exceeded');
  const dims = frame.origin.length;
  let total = 0;
  const out = parts.map((p): ColliderDescriptor => {
    if (p.length < dims + 1) throw new RangeError('degenerate convex part');
    const min = [...p[0]!],
      max = [...min];
    for (const q of p)
      for (let k = 0; k < dims; k++) {
        min[k] = Math.min(min[k]!, q[k]!);
        max[k] = Math.max(max[k]!, q[k]!);
      }
    if (
      p.length === 2 ** dims &&
      p.every((q) => q.every((x, k) => x - min[k]! <= EPS || max[k]! - x <= EPS))
    ) {
      total += min.reduce((v, x, k) => v * (max[k]! - x), 1);
      return box(frame, material, min, max);
    }
    const vertices = p.map((q) => q.map((x, k) => x - min[k]!));
    const type = dims === 2 ? 'polygon' : 'convexPolyhedron';
    const props = massProperties({ type, vertices }, 1);
    total += props.mass;
    const offset = min.map((x, k) => frame.origin[k]! + frame.scale * (x + props.centroid[k]!));
    const shape = {
      type,
      vertices: vertices.map((q) => q.map((x, k) => frame.scale * (x - props.centroid[k]!))),
    } as const;
    validateShape(shape);
    return { ...material, shape, offset };
  });
  if (!(measure > 0) || !Number.isFinite(total) || Math.abs(total - measure) > 1e-7 * measure)
    throw new RangeError('convex parts do not preserve source measure');
  return out;
}

function planar(frame: Frame, options: DecompositionOptions, rings?: number[]) {
  const { points, indices } = frame;
  const edges: [number[], number[]][] = [];
  for (let i = 0; i < indices.length; i += 2)
    edges.push([points[indices[i]!]!, points[indices[i + 1]!]!]);
  let cursor = 0;
  const loops = rings?.map((n) => {
    const start = cursor;
    cursor += n;
    return edges.slice(start, cursor).map(([a]) => a);
  });
  return centered(frame, settings(options), partitionLoops(edges, loops));
}

/** Split a simple polygon and optional holes into convex pieces. Consecutive
 * vertices form the edges. The closing vertex may be omitted or repeated. */
export function decomposePolygon(
  vertices: DecompositionVertices,
  options: PolygonDecompositionOptions = {}
): ColliderDescriptor[] {
  requireRecord('polygon options', options);
  const { holes = [], ...rest } = options;
  if (!Array.isArray(holes)) throw new TypeError('expected an array of holes');
  const points: number[][] = [],
    indices: number[] = [],
    rings: number[] = [];
  for (const data of [vertices, ...holes]) {
    const ring = rows(data, 2);
    if (ring.length > 1 && ring[0]!.every((x, k) => x === ring.at(-1)![k])) ring.pop();
    if (ring.length < 3) throw new RangeError('expected at least three polygon vertices');
    const start = points.length;
    rings.push(ring.length);
    for (let i = 0; i < ring.length; i++) {
      points.push(ring[i]!);
      indices.push(start + i, start + ((i + 1) % ring.length));
    }
  }
  return planar(normalize(points, indices, 2), rest, rings);
}

/** Indexed closed triangle mesh, including cavities and disconnected solids. */
export function decomposeMesh(
  vertices: DecompositionVertices,
  indices: NumericInput,
  options: MeshDecompositionOptions = {}
): ColliderDescriptor[] {
  requireRecord('mesh options', options);
  const { resolution, ...rest } = options;
  const config = settings(rest);
  if (
    resolution !== undefined &&
    (typeof resolution !== 'number' ||
      !Number.isInteger(resolution) ||
      resolution < 1 ||
      resolution > 512)
  )
    throw new RangeError('resolution must be an integer in [1, 512]');
  const frame = normalize(rows(vertices, 3), indices, 3);
  const mesh = closedMesh(frame.points, frame.indices);
  if (resolution === undefined)
    return centered(frame, config, partitionMesh(mesh, frame.max, config.limit));
  const { blocks, widths } = sampleMesh(mesh, frame.max, resolution, config.limit);
  const position = (p: number[]) => p.map((x, k) => x * widths[k]!);
  return blocks.map(({ min, max }) => box(frame, config.material, position(min), position(max)));
}

/** Accept packed vertices and indexed segment pairs in 2D or triangle triples
 * in 3D. Interprets nested shells and loops by even-odd filling. */
export function convexDecomposition(
  vertices: DecompositionVertices,
  indices: NumericInput,
  options: ConvexDecompositionOptions
): ColliderDescriptor[] {
  requireRecord('decomposition options', options);
  const { dims, ...rest } = options;
  if (dims === 2) return planar(normalize(rows(vertices, 2), indices, 2), rest);
  if (dims === 3) return decomposeMesh(vertices, indices, rest);
  throw new RangeError('expected dims 2 or 3');
}
