/** Construct reusable collider arrays for addColliders or scenario assets. */
import {
  COLLISION_DEFAULTS,
  type BodyHandle,
  type ChainCornerPolicy,
  type ColliderDescriptor,
  type ColliderHandle,
  type HeightfieldMaterial,
  type NumericInput,
  type World,
} from '@danielsimonjr/physjs-core';
import { readValue, requireRecord } from '../world/validate';
import {
  addColliders,
  getCollider,
  readMaterial,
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
  | 'userData'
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
/** Per-cell material overrides for terrain heightfields. */
export type TerrainMaterial = HeightfieldMaterial;

/** Grid and sampling settings for a 3D height field. */
export interface HeightfieldOptions extends TriangleMeshOptions {
  /** Local [x,y,z] of the grid origin. Heights are displacements along +y. */
  readonly origin?: NumericInput;
  /** Grid cell sizes [dx,dz] in metres. */
  readonly spacing?: NumericInput;
  /** Optional (rows - 1) × (cols - 1) boolean mask; true omits that cell's triangles. */
  readonly holes?: readonly (readonly boolean[])[];
  /** Optional material palette applied over the shared surface defaults. */
  readonly materials?: readonly TerrainMaterial[];
  /** Optional (rows - 1) × (cols - 1) indices into `materials`. */
  readonly materialIds?: readonly NumericInput[];
  /** Use the alternate cell diagonal while preserving +Y upward winding. */
  readonly clockwise?: boolean;
}

/** Settings for a 2D height field polyline along +x with heights along +y. */
export interface Heightfield2dOptions extends SurfaceOptions {
  /** Local [x, y] of the first vertex. Defaults to `[0, 0]`. */
  readonly origin?: NumericInput;
  /** Horizontal spacing `dx` between adjacent samples, in metres (> 0). Defaults to `1`. */
  readonly spacing?: number;
  /** Keep only the upward (+Y) side of each segment with automatic ghost vertices across intact joints. */
  readonly oneSided?: boolean;
  /** Discrete contact ownership at shared vertices when `oneSided` is true. */
  readonly cornerPolicy?: ChainCornerPolicy;
  /** Optional (cols - 1) boolean mask; true omits that segment. */
  readonly holes?: readonly boolean[];
  /** Optional material palette applied over the shared surface defaults. */
  readonly materials?: readonly TerrainMaterial[];
  /** Optional (cols - 1) indices into `materials`. */
  readonly materialIds?: NumericInput;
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
      ? vertices[0]!.length === 2
        ? { type: 'segment2d' as const, vertices: [centered[0]!, centered[1]!] as const }
        : { type: 'segment' as const, vertices: [centered[0]!, centered[1]!] as const }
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

/** A 3-D polyline of zero-thickness `segment` colliders. Supply flat index pairs in `indices`
 * or omit `indices` to connect consecutive vertices (optionally closed). */
export function polyline3d(
  vertices: readonly NumericInput[],
  options: SurfaceOptions & { readonly closed?: boolean; readonly indices?: NumericInput } = {}
): ColliderDescriptor[] {
  const { closed = false, indices, ...surface } = options;
  if (typeof closed !== 'boolean') throw new TypeError('closed must be boolean');
  if (closed && indices !== undefined)
    throw new RangeError('closed cannot be combined with explicit indices');
  const p = points(vertices, 3, closed ? 3 : 2);
  if (indices !== undefined) {
    if (!Number.isSafeInteger(indices.length) || indices.length <= 0 || indices.length % 2 !== 0)
      throw new RangeError('expected complete segment index pairs');
    const out: ColliderDescriptor[] = [];
    const at = (i: number) => {
      const k = indices[i]!;
      if (!Number.isSafeInteger(k) || k < 0 || k >= p.length)
        throw new RangeError(`invalid vertex index at ${i}`);
      return p[k]!;
    };
    for (let i = 0; i < indices.length; i += 2) out.push(face([at(i), at(i + 1)], surface));
    return out;
  }
  return Array.from({ length: closed ? p.length : p.length - 1 }, (_, i) =>
    face([p[i]!, p[(i + 1) % p.length]!], surface)
  );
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

function readHeightSample(label: string, value: unknown): number {
  if (typeof value !== 'number' || (!Number.isFinite(value) && !Number.isNaN(value)))
    throw new RangeError(`${label} must be a finite number or NaN`);
  return value;
}

function readHeightPalette(
  materials: readonly TerrainMaterial[] | undefined,
  hasIds: boolean
): readonly TerrainMaterial[] | undefined {
  if (materials === undefined) {
    if (hasIds) throw new RangeError('materialIds requires materials');
    return undefined;
  }
  if (!Array.isArray(materials) || materials.length === 0)
    throw new RangeError('materials must be a non-empty array');
  if (materials.length > 1 && !hasIds)
    throw new RangeError('materialIds is required when multiple materials are supplied');
  return Array.from(materials, readMaterial);
}

function readMaterialIndex(label: string, value: unknown, paletteLength: number): number {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value >= paletteLength
  )
    throw new RangeError(`${label} must be an integer in [0, ${paletteLength - 1}]`);
  return value;
}

/**
 * Construct 2D terrain segments from a 1D height sample array along +x.
 * `NaN` heights and `holes[i] === true` omit the affected segment(s).
 * When `oneSided: true`, segments are wound right-to-left so their solid front faces +Y,
 * and intact interior vertices receive ghost neighbours (broken cleanly at holes).
 */
export function heightfield2d(
  heights: NumericInput,
  options: Heightfield2dOptions = {}
): ColliderDescriptor[] {
  const {
    origin = [0, 0],
    spacing = 1,
    oneSided = false,
    cornerPolicy,
    holes,
    materials,
    materialIds,
    ...surface
  } = options;
  if (typeof oneSided !== 'boolean') throw new TypeError('oneSided must be boolean');
  checkCornerPolicy(cornerPolicy, oneSided);
  const base = readValue('origin', origin, { components: 2, rule: 'finite' });
  const dx = readValue('spacing', spacing, { components: 1, scalar: true, rule: 'positive' })[0]!;
  if (!heights || !Number.isSafeInteger(heights.length) || heights.length < 2)
    throw new RangeError('expected at least 2 height samples');
  const cols = heights.length;
  const cells = cols - 1;
  const ys = new Float64Array(cols);
  for (let i = 0; i < cols; i++) ys[i] = readHeightSample(`heights[${i}]`, heights[i]);
  if (holes !== undefined) {
    if (!Array.isArray(holes) || holes.length !== cells)
      throw new RangeError(`expected holes array of length ${cells}`);
    for (let i = 0; i < cells; i++)
      if (typeof holes[i] !== 'boolean') throw new TypeError(`holes[${i}] must be boolean`);
  }
  const palette = readHeightPalette(materials, materialIds !== undefined);
  if (materialIds !== undefined) {
    if (!Number.isSafeInteger(materialIds.length) || materialIds.length !== cells)
      throw new RangeError(`expected materialIds of length ${cells}`);
  }
  const solid = new Uint8Array(cells);
  const cellMat = new Uint32Array(cells);
  for (let i = 0; i < cells; i++) {
    const isHole = holes?.[i] === true || Number.isNaN(ys[i]!) || Number.isNaN(ys[i + 1]!);
    solid[i] = isHole ? 0 : 1;
    if (palette) {
      cellMat[i] =
        materialIds !== undefined
          ? readMaterialIndex(`materialIds[${i}]`, materialIds[i], palette.length)
          : 0;
    }
  }
  const pt = (i: number) => [base[0]! + i * dx, base[1]! + ys[i]!];
  const out: ColliderDescriptor[] = [];
  for (let i = 0; i < cells; i++) {
    if (!solid[i]) continue;
    const mat = palette ? palette[cellMat[i]!] : undefined;
    const opts = mat ? { ...surface, ...mat } : surface;
    if (!oneSided) {
      out.push(face([pt(i), pt(i + 1)], opts));
      continue;
    }
    // Front faces right of v0->v1; right-to-left winding puts the solid face on +Y.
    const a = pt(i + 1);
    const b = pt(i);
    const seg = face([a, b], opts);
    const off = seg.offset!;
    const local = (p: number[]) => [p[0]! - off[0]!, p[1]! - off[1]!];
    const hasBefore = i + 1 < cells && solid[i + 1] === 1;
    const hasAfter = i > 0 && solid[i - 1] === 1;
    // Avoid collinearity tolerance issues only if points are distinct (spacing > 0 guarantees distinct x).
    const before = hasBefore && dx > COLLISION_DEFAULTS.tolerance ? local(pt(i + 2)) : undefined;
    const after = hasAfter && dx > COLLISION_DEFAULTS.tolerance ? local(pt(i - 1)) : undefined;
    out.push({
      ...seg,
      oneSided: true,
      ...(cornerPolicy !== undefined && { cornerPolicy }),
      ...(before !== undefined && { ghostBefore: before }),
      ...(after !== undefined && { ghostAfter: after }),
    });
  }
  return out;
}

/** Triangulate a rectangular row-major grid. Columns run along +x, rows along +z.
 * `NaN` samples and `holes[z][x] === true` omit the affected cell(s). */
export function heightfield(
  heights: readonly NumericInput[],
  options: HeightfieldOptions = {}
): ColliderDescriptor[] {
  const {
    origin = [0, 0, 0],
    spacing = [1, 1],
    holes,
    materials,
    materialIds,
    clockwise = false,
    ...surface
  } = options;
  if (typeof clockwise !== 'boolean') throw new TypeError('clockwise must be boolean');
  const base = readValue('origin', origin, { components: 3, rule: 'finite' });
  const size = readValue('spacing', spacing, { components: 2, rule: 'positive' });
  if (!Array.isArray(heights) || heights.length < 2 || !(heights[0]?.length >= 2))
    throw new RangeError('expected a rectangular grid at least 2 by 2');
  const rows = heights.length;
  const cols = heights[0]!.length;
  const cellRows = rows - 1;
  const cellCols = cols - 1;
  const grid = new Float64Array(rows * cols);
  for (let z = 0; z < rows; z++) {
    const row = heights[z];
    if (!row || !Number.isSafeInteger(row.length) || row.length !== cols)
      throw new RangeError(`heights[${z}] must have length ${cols}`);
    for (let x = 0; x < cols; x++)
      grid[z * cols + x] = readHeightSample(`heights[${z}][${x}]`, row[x]);
  }
  if (holes !== undefined) {
    if (!Array.isArray(holes) || holes.length !== cellRows)
      throw new RangeError(`expected holes with ${cellRows} rows`);
    for (let z = 0; z < cellRows; z++) {
      const row = holes[z];
      if (!Array.isArray(row) || row.length !== cellCols)
        throw new RangeError(`holes[${z}] must have length ${cellCols}`);
      for (let x = 0; x < cellCols; x++)
        if (typeof row[x] !== 'boolean') throw new TypeError(`holes[${z}][${x}] must be boolean`);
    }
  }
  const palette = readHeightPalette(materials, materialIds !== undefined);
  if (materialIds !== undefined) {
    if (!Array.isArray(materialIds) || materialIds.length !== cellRows)
      throw new RangeError(`expected materialIds with ${cellRows} rows`);
    for (let z = 0; z < cellRows; z++) {
      const row = materialIds[z];
      if (!row || !Number.isSafeInteger(row.length) || row.length !== cellCols)
        throw new RangeError(`materialIds[${z}] must have length ${cellCols}`);
    }
  }

  const vertex = (z: number, x: number) => [
    base[0]! + x * size[0]!,
    base[1]! + grid[z * cols + x]!,
    base[2]! + z * size[1]!,
  ];
  const out: ColliderDescriptor[] = [];
  for (let z = 0; z < cellRows; z++) {
    for (let x = 0; x < cellCols; x++) {
      const h00 = grid[z * cols + x]!;
      const h10 = grid[z * cols + x + 1]!;
      const h01 = grid[(z + 1) * cols + x]!;
      const h11 = grid[(z + 1) * cols + x + 1]!;
      const matIdx = palette
        ? materialIds !== undefined
          ? readMaterialIndex(`materialIds[${z}][${x}]`, materialIds[z]![x], palette.length)
          : 0
        : -1;
      if (
        holes?.[z]?.[x] === true ||
        Number.isNaN(h00) ||
        Number.isNaN(h10) ||
        Number.isNaN(h01) ||
        Number.isNaN(h11)
      )
        continue;
      const mat = matIdx >= 0 ? palette![matIdx] : undefined;
      const opts = mat ? { ...surface, ...mat } : surface;
      const a = vertex(z, x);
      const b = vertex(z, x + 1);
      const c = vertex(z + 1, x);
      const d = vertex(z + 1, x + 1);
      if (clockwise) {
        out.push(face([a, c, b], opts), face([b, c, d], opts));
      } else {
        out.push(face([a, c, d], opts), face([a, d, b], opts));
      }
    }
  }
  return out;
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
      (old.shape.type !== 'triangle' &&
        old.shape.type !== 'segment' &&
        old.shape.type !== 'segment2d') ||
      old.shape.type !== d.shape.type
    )
      throw new RangeError('expected live matching terrain on one body');
    const segment2d = d.shape.type === 'segment2d';
    return {
      handle,
      shape: d.shape,
      offset: d.offset !== undefined ? d.offset : segment2d ? [0, 0] : [0, 0, 0],
      rotation: d.rotation !== undefined ? d.rotation : segment2d ? [0] : [1, 0, 0, 0],
      ...(segment2d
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
