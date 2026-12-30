/** Explicitly supplied URDF collision geometry. No file access or URL resolution. */
import { massProperties } from '@danielsimonjr/mathts-functions';
import type { ColliderDescriptor, NumericInput } from '@danielsimonjr/physjs-core';
import { decomposeMesh } from './collision/decomposition';
import { triangleMesh } from './collision/terrain';
import { readValue, requireRecord, rejectUnknownKeys } from './world/validate';
import { add, sub } from './collision/vector';

/** Vertex and face data for a mesh in a robot description. */
export interface UrdfMesh {
  readonly vertices: readonly NumericInput[];
  /** Flat zero-based triples. Required for triangles and decomposition. */
  readonly indices?: NumericInput;
  /** Surface triangle soup (default), solid hull, closed solid partition or sphere cloud. */
  readonly mode?: 'triangles' | 'convexHull' | 'decompose' | 'points';
  /** Sphere radius after mesh scaling in metres. Only for points. Default 0.002. */
  readonly pointRadius?: number;
}

/** Convert a scaled URDF mesh into collider descriptors. */
export function meshParts(mesh: UrdfMesh, factors: number[]): ColliderDescriptor[] {
  requireRecord('URDF mesh', mesh);
  rejectUnknownKeys('URDF mesh', mesh, new Set(['vertices', 'indices', 'mode', 'pointRadius']));
  if (!Array.isArray(mesh.vertices) || mesh.vertices.length === 0)
    throw new RangeError('empty URDF mesh');
  if (factors.some((x) => x === 0)) throw new RangeError('zero URDF mesh scale');
  const points = mesh.vertices.map((v, i) =>
    readValue('mesh vertex ' + i, v, { components: 3, rule: 'finite' }).map(
      (x, k) => x * factors[k]!
    )
  );
  if (!points.every((p) => p.every(Number.isFinite)))
    throw new RangeError('non-finite scaled mesh vertex');
  const { mode = 'triangles', indices } = mesh;
  if (mode === 'points') {
    const radius =
      mesh.pointRadius === undefined
        ? 0.002
        : readValue('pointRadius', mesh.pointRadius, {
            components: 1,
            scalar: true,
            rule: 'positive',
          })[0]!;
    return points.map((offset) => ({
      shape: { type: 'sphere', radius },
      offset,
      density: 1,
      contributesMass: false,
    }));
  }
  if (mesh.pointRadius !== undefined) throw new RangeError('pointRadius requires points');
  if (mode === 'convexHull') {
    // Translate into a nearby frame before taking moments, including
    // for meshes authored far from the link origin.
    const first = points[0]!;
    const local = points.map((p) => sub(p, first));
    const { centroid } = massProperties({ type: 'convexPolyhedron', vertices: local }, 1);
    const center = Array.from(centroid);
    return [
      {
        shape: { type: 'convexPolyhedron', vertices: local.map((p) => sub(p, center)) },
        offset: add(first, center),
        density: 1,
        contributesMass: false,
      },
    ];
  }
  if (mode !== 'triangles' && mode !== 'decompose') throw new TypeError('unknown URDF mesh mode');
  if (!indices) throw new RangeError('URDF mesh requires triangle indices');
  const faces = Array.from(indices);
  // Odd reflections reverse source winding. Reorder complete triples only.
  if (factors.filter((x) => x < 0).length % 2)
    for (let i = 0; i + 2 < faces.length; i += 3)
      [faces[i + 1], faces[i + 2]] = [faces[i + 2]!, faces[i + 1]!];
  return mode === 'triangles'
    ? triangleMesh(points, faces)
    : decomposeMesh(points, faces, { fixInternalEdges: true, contributesMass: false });
}

type TriangleData = { vertices: number[][]; indices: number[] };
function number(text: string) {
  const value = Number(text);
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text) || !Number.isFinite(value))
    throw new TypeError('invalid mesh coordinate ' + text);
  return value;
}
/** Read a triangulated Wavefront OBJ string. Ignore visual, UV and normal data. */
export function parseUrdfObj(text: string): TriangleData {
  const vertices: number[][] = [],
    indices: number[] = [];
  for (const line of text.split(/\r\n?|\n/)) {
    const [key, ...args] = line.split('#', 1)[0]!.trim().split(/\s+/);
    if (!key) continue;
    if (key === 'v') {
      if (args.length !== 3) throw new TypeError('expected OBJ vertex xyz');
      vertices.push(args.map(number));
    } else if (key === 'f') {
      if (args.length !== 3) throw new TypeError('expected triangulated OBJ faces');
      for (const token of args) {
        const m = /^([+-]?\d+)(?:\/[+-]?\d+|\/(?:[+-]?\d+)?\/[+-]?\d+)?$/.exec(token);
        if (!m) throw new TypeError('invalid OBJ face index');
        const value = Number(m[1]),
          index = value < 0 ? vertices.length + value : value - 1;
        if (!Number.isSafeInteger(index) || index < 0 || index >= vertices.length)
          throw new RangeError('OBJ face index out of range');
        indices.push(index);
      }
    } else if (!['vt', 'vn', 'g', 'o', 's', 'mtllib', 'usemtl'].includes(key))
      throw new TypeError('unsupported OBJ record ' + key);
  }
  if (!indices.length) throw new RangeError('empty OBJ surface');
  return { vertices, indices };
}

/** Read one ASCII or binary STL mesh and weld exactly matching vertices.
 * Binary detection uses the triangle count, even if the header begins with "solid". */
export function parseUrdfStl(source: string | Uint8Array | ArrayBuffer): TriangleData {
  const vertices: number[][] = [],
    indices: number[] = [],
    ids = new Map<string, number>();
  function insert(p: number[]) {
    if (!p.every(Number.isFinite)) throw new RangeError('invalid STL vertex');
    const key = p.join(',');
    let id = ids.get(key);
    if (id === undefined) {
      id = vertices.length;
      vertices.push(p);
      ids.set(key, id);
    }
    indices.push(id);
  }
  let text: string;
  if (typeof source === 'string') text = source;
  else {
    const bytes = source instanceof Uint8Array ? source : new Uint8Array(source);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (view.byteLength >= 84 && 84 + 50 * view.getUint32(80, true) === view.byteLength) {
      for (let at = 84; at < view.byteLength; at += 50)
        for (let i = 12; i <= 36; i += 12)
          insert([0, 4, 8].map((k) => view.getFloat32(at + i + k, true)));
      if (!indices.length) throw new RangeError('empty STL surface');
      return { vertices, indices };
    }
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  const lines = text
    .split(/\r\n?|\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!/^solid(?:\s|$)/i.test(lines[0] ?? '') || !/^endsolid(?:\s|$)/i.test(lines.at(-1) ?? ''))
    throw new TypeError('invalid STL envelope');
  let at = 1;
  function consume(key: string, n = 0) {
    const parts = (lines[at++] ?? '').split(/\s+/);
    const words = key.split(' ');
    if (
      parts.length !== words.length + n ||
      words.some((word, i) => parts[i]?.toLowerCase() !== word)
    )
      throw new TypeError('expected STL ' + key);
    return parts.slice(words.length).map(number);
  }
  while (at < lines.length - 1) {
    consume('facet normal', 3);
    consume('outer loop');
    for (let i = 0; i < 3; i++) insert(consume('vertex', 3));
    consume('endloop');
    consume('endfacet');
  }
  if (!indices.length) throw new RangeError('empty STL surface');
  return { vertices, indices };
}
