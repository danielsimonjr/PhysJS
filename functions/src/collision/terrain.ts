/** Construct reusable collider arrays for addColliders or scenario assets. */
import type {
  BodyHandle,
  ChainCornerPolicy,
  ColliderDescriptor,
  ColliderHandle,
  NumericInput,
  World,
} from '@danielsimonjr/physjs-core';
import { readValue, requireRecord } from '../world/validate';
import {
  addColliders,
  getCollider,
  setColliderShapes,
  type ColliderShapeEdit,
} from '../world/colliders';
import { checkCornerPolicy } from './chain';
import { validateShape } from './shapes';

/** Shared settings for collision surfaces. */
export type SurfaceOptions = Omit<
  ColliderDescriptor,
  | 'shape'
  | 'offset'
  | 'rotation'
  | 'density'
  | 'contributesMass'
  | 'ghostBefore'
  | 'ghostAfter'
  | 'oneSided'
  | 'cornerPolicy'
>;
/** Settings for a chain of connected segments. */
export interface ChainOptions extends SurfaceOptions {
  /** Keep the right side of each directed edge and suppress internal seam contacts. */
  readonly oneSided?: boolean;
  /** Discrete contact ownership at shared vertices. Defaults to 'unique'. */
  readonly cornerPolicy?: ChainCornerPolicy;
  /** Add a segment from the final vertex back to the first. */
  readonly closed?: boolean;
  /** Optional body-space neighbours beyond the ends of an open one-sided chain. */
  readonly ghostBefore?: NumericInput;
  readonly ghostAfter?: NumericInput;
}
/** Settings for an indexed 3D triangle mesh. */
export interface TriangleMeshOptions extends SurfaceOptions {
  /** Keep only the front side of each triangle, facing `(v1 - v0) × (v2 - v0)`. */
  readonly oneSided?: boolean;
}
/** Grid and sampling settings for a height field. */
export interface HeightfieldOptions extends TriangleMeshOptions {
  /** Local [x,y,z] of the grid origin. Heights are displacements along +y. */
  readonly origin?: NumericInput;
  /** Grid cell sizes [dx,dz] in metres. */
  readonly spacing?: NumericInput;
}

function points(vertices: readonly NumericInput[], dims: number, min: number): number[][] {
  if (!Array.isArray(vertices) || vertices.length < min)
    throw new RangeError(`expected at least ${min} vertices`);
  return Array.from(vertices, (v, i) =>
    readValue(`vertices[${i}]`, v, { components: dims, rule: 'finite' })
  );
}

function face(
  vertices: number[][],
  options: SurfaceOptions | TriangleMeshOptions
): ColliderDescriptor {
  const { oneSided, ...rest } = options as TriangleMeshOptions;
  if (oneSided !== undefined && typeof oneSided !== 'boolean')
    throw new TypeError('oneSided must be boolean');
  const offset = vertices[0]!.map((_, k) =>
    vertices.reduce((sum, v) => sum + v[k]! / vertices.length, 0)
  );
  const centered = vertices.map((v) => v.map((x, k) => x - offset[k]!));
  const shape =
    vertices.length === 2
      ? { type: 'segment2d' as const, vertices: [centered[0]!, centered[1]!] as const }
      : {
          type: 'triangle' as const,
          vertices: [centered[0]!, centered[1]!, centered[2]!] as const,
        };
  validateShape(shape);
  return {
    ...rest,
    ...(shape.type === 'triangle' && oneSided !== undefined && { oneSided }),
    shape,
    offset,
    density: 1,
    contributesMass: false,
  };
}

/** An open polyline by default. Supply each vertex once when closed. */
export function chain2d(
  vertices: readonly NumericInput[],
  options: ChainOptions = {}
): ColliderDescriptor[] {
  const { closed = false, oneSided = false, ghostBefore, ghostAfter, ...surface } = options;
  if ((ghostBefore !== undefined || ghostAfter !== undefined) && (closed || !oneSided))
    throw new RangeError('endpoint ghosts require an open one-sided chain');
  checkCornerPolicy(options.cornerPolicy, oneSided);
  if (typeof oneSided !== 'boolean') throw new TypeError('oneSided must be boolean');
  if (typeof closed !== 'boolean') throw new TypeError('closed must be boolean');
  const p = points(vertices, 2, closed ? 3 : 2);
  const at = (i: number) => {
    if (i < 0 && ghostBefore !== undefined)
      return readValue('ghostBefore', ghostBefore, { components: 2, rule: 'finite' });
    if (i === p.length && ghostAfter !== undefined)
      return readValue('ghostAfter', ghostAfter, { components: 2, rule: 'finite' });
    return p[(i + p.length) % p.length]!;
  };
  return Array.from({ length: closed ? p.length : p.length - 1 }, (_, i) => {
    const segment = face([at(i), at(i + 1)], surface);
    if (!oneSided) return segment;
    const local = (index: number) => at(index).map((x, k) => x - segment.offset![k]!);
    return {
      ...segment,
      oneSided,
      ...((closed || i > 0 || ghostBefore !== undefined) && { ghostBefore: local(i - 1) }),
      ...((closed || i + 2 < p.length || ghostAfter !== undefined) && { ghostAfter: local(i + 2) }),
    };
  });
}

/** An indexed triangle soup. Indices are flat zero-based triples. */
export function triangleMesh(
  vertices: readonly NumericInput[],
  indices: NumericInput,
  options: TriangleMeshOptions = {}
): ColliderDescriptor[] {
  const p = points(vertices, 3, 3);
  if (!Number.isSafeInteger(indices.length) || indices.length <= 0 || indices.length % 3 !== 0)
    throw new RangeError('expected complete triangle index triples');
  const out: ColliderDescriptor[] = [];
  function at(i: number) {
    const k = indices[i]!;
    if (!Number.isSafeInteger(k) || k < 0 || k >= p.length)
      throw new RangeError(`invalid vertex index at ${i}`);
    return p[k]!;
  }
  for (let i = 0; i < indices.length; i += 3)
    out.push(face([at(i), at(i + 1), at(i + 2)], options));
  return out;
}

/** Triangulate a rectangular row-major grid. Columns run along +x, rows along +z. */
export function heightfield(
  heights: readonly NumericInput[],
  options: HeightfieldOptions = {}
): ColliderDescriptor[] {
  const { origin = [0, 0, 0], spacing = [1, 1], ...surface } = options;
  const base = readValue('origin', origin, { components: 3, rule: 'finite' });
  const size = readValue('spacing', spacing, { components: 2, rule: 'positive' });
  if (!Array.isArray(heights) || heights.length < 2 || !(heights[0]?.length >= 2))
    throw new RangeError('expected a rectangular grid at least 2 by 2');
  const width = heights[0]!.length;
  const vertices: number[][] = [];
  const indices: number[] = [];
  for (let z = 0; z < heights.length; z++) {
    const row = readValue(`heights[${z}]`, heights[z], { components: width, rule: 'finite' });
    for (let x = 0; x < width; x++) {
      const i = vertices.length;
      vertices.push([base[0]! + x * size[0]!, base[1]! + row[x]!, base[2]! + z * size[1]!]);
      if (z > 0 && x > 0) indices.push(i - width - 1, i - 1, i, i - width - 1, i, i - width);
    }
  }
  return triangleMesh(vertices, indices, surface);
}

/**
 * Replace an ordered set of triangle or segment geometries on one body.
 * Retain per-face material, mass mode, masks, sensors and enabled flags.
 * Regenerate the descriptors with triangleMesh, heightfield or chain2d.
 */
export function setTerrainGeometry(
  world: World,
  handles: readonly ColliderHandle[],
  descriptors: readonly ColliderDescriptor[]
): void {
  if (
    !Array.isArray(handles) ||
    !Array.isArray(descriptors) ||
    handles.length !== descriptors.length
  )
    throw new RangeError('expected one terrain descriptor per handle');
  if (!handles.length) return;
  const owner = getCollider(world, handles[0]!)?.body;
  const edits = Array.from(handles, (handle, i): ColliderShapeEdit => {
    const old = getCollider(world, handle);
    const d: ColliderDescriptor = descriptors[i]!;
    requireRecord('terrain descriptor', d);
    if (
      !old ||
      old.body !== owner ||
      (old.shape.type !== 'triangle' && old.shape.type !== 'segment2d') ||
      old.shape.type !== d.shape.type
    )
      throw new RangeError('expected live matching terrain on one body');
    const segment = d.shape.type === 'segment2d';
    return {
      handle,
      shape: d.shape,
      offset: d.offset !== undefined ? d.offset : segment ? [0, 0] : [0, 0, 0],
      rotation: d.rotation !== undefined ? d.rotation : segment ? [0] : [1, 0, 0, 0],
      ...(segment
        ? { oneSided: d.oneSided !== undefined ? d.oneSided : false }
        : d.oneSided !== undefined && { oneSided: d.oneSided }),
      ...(d.cornerPolicy !== undefined && { cornerPolicy: d.cornerPolicy }),
      ...(d.ghostBefore !== undefined && { ghostBefore: d.ghostBefore }),
      ...(d.ghostAfter !== undefined && { ghostAfter: d.ghostAfter }),
    };
  });
  setColliderShapes(world, edits);
}

/** Fixed index triples and face handles of an attached triangle mesh. */
export interface TriangleMeshBinding {
  readonly body: BodyHandle;
  readonly handles: readonly ColliderHandle[];
  readonly indices: readonly number[];
  readonly vertexCount: number;
}

/** Attach an indexed mesh and retain a private copy of the connectivity for vertex edits. */
export function addTriangleMesh(
  world: World,
  body: BodyHandle,
  vertices: readonly NumericInput[],
  indices: NumericInput,
  options: TriangleMeshOptions = {}
): TriangleMeshBinding {
  const faces = triangleMesh(vertices, indices, options);
  const connectivity = Object.freeze(Array.from(indices));
  const handles = addColliders(world, body, faces);
  return Object.freeze({
    body,
    handles: Object.freeze(handles),
    indices: connectivity,
    vertexCount: vertices.length,
  });
}

/** Move the vertices of a bound mesh in body coordinates, preserving topology and face IDs. */
export function setTriangleMeshVertices(
  world: World,
  mesh: TriangleMeshBinding,
  vertices: readonly NumericInput[]
): void {
  requireRecord('triangle mesh binding', mesh);
  if (!Array.isArray(vertices) || vertices.length !== mesh.vertexCount)
    throw new RangeError('mesh vertex count must be unchanged');
  if (
    !Array.isArray(mesh.handles) ||
    !Array.isArray(mesh.indices) ||
    mesh.handles.length * 3 !== mesh.indices.length
  )
    throw new RangeError('invalid triangle mesh connectivity');
  for (const h of mesh.handles) {
    const c = getCollider(world, h);
    if (!c || c.body !== mesh.body || c.shape.type !== 'triangle')
      throw new RangeError('expected live mesh triangles on the original body');
  }
  setTerrainGeometry(world, mesh.handles, triangleMesh(vertices, mesh.indices));
}
