/** Geometry records for Box2D 3.2.0 and Box3D 0.1.0 (float, little endian). */
import {
  quaternionNormalize,
  quaternionRotate,
  massProperties,
  type MassPropertyShape,
} from '@danielsimonjr/mathts-functions';
import type { Aabb, ColliderDescriptor } from '@danielsimonjr/physjs-core';
import { chain2d, triangleMesh } from './collision/terrain';
import type { BoxHostPosition } from './box-host-edits';
import type { BoxShapeFilter } from './box-filters';
import {
  boxSurface,
  withUnusedSlotZero,
  type NativeMaterial,
  type BoxSurface,
} from './box-material';
import { roundedPolygon } from './collision/shapes';

type Geometry = Pick<
  ColliderDescriptor,
  | 'shape'
  | 'offset'
  | 'rotation'
  | 'ghostBefore'
  | 'ghostAfter'
  | 'oneSided'
  | 'friction'
  | 'restitution'
  | 'rollingResistance'
> & { surface?: BoxSurface };
interface Reader {
  readonly dims: 2 | 3;
  readonly view: DataView;
  int(): number;
  vec(): number[];
  number(): number;
  skip(size: number): number;
}
interface BlobEntry {
  kind: number;
  data: DataView;
}

/** Identifiers for a shape in a recorded Box query. */
export interface BoxQueryTag {
  readonly key: bigint;
  readonly id: bigint;
  readonly name: string;
}

/** Registry IDs are zero-based. A Box3D recording may append a query-tag table. */
export function boxRegistry(
  source: DataView,
  offset: number,
  tags?: Map<bigint, BoxQueryTag>
): BlobEntry[] {
  const entries: BlobEntry[] = [];
  if (offset === source.byteLength) return entries;
  const count = source.getUint32(offset, true);
  offset += 4;
  if (count > (source.byteLength - offset) / 5) throw new RangeError('invalid Box geometry count');
  for (let i = 0; i < count; i++) {
    const kind = source.getUint8(offset),
      size = source.getUint32(offset + 1, true);
    if (kind === 3 && source.getUint8(8) !== 8)
      throw new RangeError('expected a 64-bit Box3D compound');
    offset += 5;
    if (size > source.byteLength - offset) throw new RangeError('truncated Box geometry');
    entries.push({ kind, data: new DataView(source.buffer, source.byteOffset + offset, size) });
    offset += size;
  }
  if (tags && offset < source.byteLength) {
    const decoder = new TextDecoder();
    const count = source.getUint32(offset, true);
    offset += 4;
    for (let i = 0; i < count; i++) {
      const key = source.getBigUint64(offset, true);
      const id = source.getBigUint64(offset + 8, true);
      const length = source.getUint16(offset + 16, true);
      offset += 18;
      if (!key || tags.has(key) || length > source.byteLength - offset)
        throw new RangeError('invalid Box query tag');
      const name = decoder.decode(
        new Uint8Array(source.buffer, source.byteOffset + offset, length)
      );
      offset += length;
      tags.set(key, { key, id, name });
    }
    if (offset !== source.byteLength) throw new RangeError('unexpected Box tag table length');
  }
  return entries;
}

function centered(vertices: number[][], dims: 2 | 3, radius = 0): Geometry {
  if (radius < 0) throw new RangeError('negative polygon radius');
  if (vertices.some((v) => !v.every(Number.isFinite)))
    throw new RangeError('invalid geometry vertex');
  const type = dims === 2 ? 'polygon' : 'convexPolyhedron';
  const origin = vertices[0]!;
  const local = vertices.map((v) => v.map((x, i) => x - origin[i]!));
  if (radius > 0) {
    const shape = roundedPolygon(local, radius);
    return { shape, offset: origin.map((x, i) => x - shape.vertices[0]![i]!) };
  }
  const { centroid } = massProperties({ type, vertices: local } as MassPropertyShape, 1);
  // Translation to the first vertex and back can leave an apparent first
  // moment even on symmetric solids exactly centred at the body origin.
  const tolerance = local.reduce((s, v) => Math.max(s, ...v.map(Math.abs)), 0) * 1e-14;
  const offset = origin.map((x, i) => {
    const center = x + centroid[i]!;
    return Math.abs(center) <= tolerance ? 0 : center;
  });
  return { shape: { type, vertices: local.map((v) => v.map((x, i) => x - centroid[i]!)) }, offset };
}

function capsule(a: number[], b: number[], radius: number): Geometry {
  const offset = a.map((x, i) => (x + b[i]!) / 2);
  const delta = a.map((x, i) => b[i]! - x);
  const length = Math.hypot(...delta);
  if (length === 0)
    return { shape: { type: a.length === 2 ? 'circle' : 'sphere', radius }, offset };
  const shape = {
    type: a.length === 2 ? 'capsule2d' : 'capsule',
    radius,
    halfHeight: length / 2,
  } as const;
  // The two ends are interchangeable. Choose the direction in the +Y hemisphere
  // to keep the shortest-arc quaternion well conditioned even on vertical axes.
  const sign = delta[1]! < 0 ? -1 : 1;
  const rotation =
    a.length === 2
      ? [Math.atan2(-delta[0]!, delta[1]!)]
      : [length + Math.abs(delta[1]!), sign * delta[2]!, 0, -sign * delta[0]!];
  return { shape, offset, rotation };
}

function planar(r: Reader, op: number): Geometry {
  if (op === 0x43) {
    // b2Polygon stores eight slots each for vertices and precomputed normals.
    const start = r.skip(8 * 8 + 8 * 8 + 8);
    const radius = r.number(),
      count = r.int();
    if (count < 3 || count > 8) throw new RangeError('invalid polygon count');
    // Slots beyond count may contain arbitrary bytes.
    const vertices = Array.from({ length: count }, (_, i) => [
      r.view.getFloat32(start + i * 8, true),
      r.view.getFloat32(start + i * 8 + 4, true),
    ]);
    return centered(vertices, 2, radius);
  }
  const before = op === 0x44 ? r.vec() : undefined;
  const { shape, offset } = chain2d([r.vec(), r.vec()])[0]!;
  if (!before) return { shape, offset: offset! };
  const after = r.vec();
  r.skip(4); // Native owner index.
  const relative = (p: number[]) => p.map((x, i) => x - offset![i]!);
  return {
    shape,
    offset: offset!,
    oneSided: true,
    ghostBefore: relative(before),
    ghostAfter: relative(after),
  };
}

// Magic versions and field offsets in b3HullData, b3MeshData and b3HeightFieldData.
const layouts = [
  { version: 0x9d4716ce3793900en, header: 136 },
  { version: 0xabd11ab62a6e886dn, header: 88 },
  { version: 0x8b18cbd138a6bc84n, header: 88 },
  { version: 0x267cdb2b85267d9dn, header: 144 },
];

interface Instance {
  transform?: (point: number[]) => number[];
  material: (index: number) => NativeMaterial;
}

// Flattened colliders usually carry the full material table needed for
// replacement. A palette whose triangles never select zero needs one extra entry.
function keepSlotZero(parts: Geometry[], zero: NativeMaterial) {
  if (parts.length && parts.every((p) => p.surface?.materialIndex)) {
    const first = parts[0]!;
    first.surface = withUnusedSlotZero(first.surface!, zero);
  }
  return parts;
}

function spatial(
  data: DataView,
  kind: number,
  scaleMesh?: number[],
  instance?: Instance,
  heightTriangles?: number[]
): Geometry[] {
  const layout = layouts[kind];
  if (!layout) throw new RangeError('invalid geometry kind');
  const int = (offset: number) => data.getInt32(offset, true);
  const scalar = (offset: number) => data.getFloat32(offset, true);
  const vector = (offset: number) => [scalar(offset), scalar(offset + 4), scalar(offset + 8)];
  if (
    data.byteLength < layout.header ||
    data.getBigUint64(0, true) !== layout.version ||
    int(8) !== data.byteLength
  )
    throw new RangeError('invalid geometry version or size');
  function checked(start: number, count: number, stride: number) {
    if (
      start < layout!.header ||
      !Number.isSafeInteger(count) ||
      count < 1 ||
      count > (data.byteLength - start) / stride
    )
      throw new RangeError('invalid geometry array');
    return start;
  }
  if (kind === 3) {
    const result: Geometry[] = [];
    const materialCount = int(100),
      materials = checked(int(96), materialCount, 40);
    function material(index: number) {
      if (index < 0 || index >= materialCount) throw new RangeError('invalid compound material');
      // Recorded compound creation takes its own table from the blob. A
      // snapshot also stores a live, potentially edited copy of that table.
      if (instance) return instance.material(index);
      const start = materials + index * 40;
      return {
        surface: boxSurface(data.getBigUint64(start + 24, true), vector(start + 12), index),
        friction: scalar(start),
        restitution: scalar(start + 4),
        rollingResistance: scalar(start + 8),
      };
    }
    function children(field: number, stride: number, read: (offset: number) => void) {
      const count = int(field + 4);
      if (count === 0) return;
      const start = checked(int(field), count, stride);
      for (let i = 0; i < count; i++) read(start + i * stride);
    }
    // Child hull and mesh data use compound-relative offsets and may be shared.
    function addInstance(start: number, type: 0 | 1) {
      const ref = start + (type === 0 ? 28 : 40);
      const offset = int(ref);
      checked(offset, 12, 1);
      const size = int(offset + 8);
      checked(offset, size, 1);
      const child = new DataView(data.buffer, data.byteOffset + offset, size);
      const p = vector(start),
        q = [scalar(start + 24), ...vector(start + 12)];
      if (!q.every(Number.isFinite) || Math.abs(Math.hypot(...q) - 1) > 1e-4)
        throw new RangeError('invalid compound rotation');
      const rotation = quaternionNormalize(q);
      const parts = spatial(child, type, type === 1 ? vector(start + 28) : undefined, {
        transform(point) {
          const v = quaternionRotate(rotation, point);
          return p.map((x, i) => x + v[i]!);
        },
        material(index) {
          if (index >= 4) throw new RangeError('invalid compound mesh material');
          return material(int(ref + 4 * (index + 1)));
        },
      });
      // A native contact belongs to one compound child, including when two
      // meshes reference the same geometry and palette.
      const compoundChild = Object.freeze({
        ordinal: childOrdinal++,
        rotation: Object.freeze([...rotation]),
      });
      for (const part of parts) {
        part.surface = Object.freeze({ ...part.surface!, compoundChild });
        result.push(part);
      }
    }
    children(104, 32, (o) =>
      result.push({
        ...capsule(vector(o), vector(o + 12), scalar(o + 24)),
        ...material(int(o + 28)),
      })
    );
    let childOrdinal = result.length; // Capsule children precede hulls and meshes.
    children(112, 36, (o) => addInstance(o, 0));
    children(124, 60, (o) => addInstance(o, 1));
    children(136, 20, (o) =>
      result.push({
        shape: { type: 'sphere', radius: scalar(o + 12) },
        offset: vector(o),
        ...material(int(o + 16)),
      })
    );
    if (!result.length) throw new RangeError('empty compound');
    return keepSlotZero(result, material(0));
  }
  if (kind === 0) {
    const count = int(100),
      start = checked(int(108), count, 12);
    if (count < 4 || count > 255) throw new RangeError('invalid hull vertex count');
    const points = Array.from({ length: count }, (_, i) => vector(start + 12 * i));
    return [
      {
        ...centered(instance?.transform ? points.map(instance.transform) : points, 3),
        ...instance?.material(0),
      },
    ];
  }
  if (kind === 1) {
    const count = int(64),
      faces = int(72);
    const start = checked(int(60), count, 12),
      triangles = checked(int(68), faces, 12);
    const scale = scaleMesh!;
    if (scale.some((x) => !Number.isFinite(x) || x === 0))
      throw new RangeError('invalid mesh scale');
    const vertices = Array.from({ length: count }, (_, i) =>
      vector(start + 12 * i).map((x, k) => x * scale[k]!)
    );
    const reversed = scale[0]! * scale[1]! * scale[2]! < 0;
    const indices = Array.from({ length: 3 * faces }, (_, i) => int(triangles + 4 * i));
    if (reversed)
      for (let i = 0; i < indices.length; i += 3)
        [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
    const parts = triangleMesh(
      instance?.transform ? vertices.map(instance.transform) : vertices,
      indices
    );
    if (!instance) return parts;
    const materials = checked(int(76), faces, 1);
    return parts.map((part, i) => ({
      ...part,
      ...instance.material(data.getUint8(materials + i)),
    }));
  }
  const columns = int(64),
    rows = int(68),
    min = scalar(40),
    spacing = scalar(48),
    scale = vector(52);
  const clockwise = data.getUint8(84);
  if (columns < 2 || rows < 2 || clockwise > 1 || spacing < 0 || scale.some((x) => x <= 0))
    throw new RangeError('invalid height field');
  const heights = checked(int(72), columns * rows, 2);
  const materials = checked(int(76), (columns - 1) * (rows - 1), 1);
  const vertices = Array.from({ length: columns * rows }, (_, i) => [
    scale[0]! * (i % columns),
    scale[1]! * (min + spacing * data.getUint16(heights + 2 * i, true)),
    scale[2]! * Math.floor(i / columns),
  ]);
  const indices: number[] = [],
    cells: number[] = [];
  for (let z = 0; z < rows - 1; z++)
    for (let x = 0; x < columns - 1; x++) {
      const material = data.getUint8(materials + z * (columns - 1) + x);
      if (material === 255) continue;
      // Height-field holes consume two native triangle IDs, but no collider.
      if (heightTriangles) {
        const first = 2 * (z * (columns - 1) + x);
        heightTriangles[first] = indices.length / 3;
        heightTriangles[first + 1] = indices.length / 3 + 1;
      }
      if (instance) cells.push(material);
      const a = z * columns + x,
        b = a + 1,
        c = a + columns,
        d = c + 1;
      if (clockwise) indices.push(a, b, c, d, c, b);
      else indices.push(a, c, b, d, b, c);
    }
  if (!indices.length) throw new RangeError('empty height field');
  const parts = triangleMesh(vertices, indices);
  if (!instance) return parts;
  return parts.map((part, i) => ({ ...part, ...instance.material(cells[Math.floor(i / 2)]!) }));
}

/** A compound serializes its child array by shape family and its query order
 * in a separate immutable tree. An overlap query can skip branches but never
 * reverses sibling order. Read each leaf once, ignoring all native pointers. */
function readCompoundOrder(data: DataView, order: number[], boxes?: Aabb[]) {
  const int = (at: number) => data.getInt32(at, true);
  const children = int(108) + int(116) + int(128) + int(140);
  const start = int(12),
    count = int(36),
    capacity = int(40);
  const stride = 48;
  if (
    data.getBigUint64(16, true) !== 0x93edaf889fd30b4an ||
    start < layouts[3]!.header ||
    capacity < count ||
    capacity > (int(96) - start) / stride ||
    children < 1 ||
    int(44) !== children ||
    count !== 2 * children - 1
  )
    throw new RangeError('invalid Box compound tree layout');
  const seen = new Set<number>();
  const stack = [{ node: int(32), parent: -1 }];
  let rank = 0;
  while (stack.length) {
    const { node, parent } = stack.pop()!;
    if (node < 0 || node >= capacity || seen.has(node) || seen.size >= count)
      throw new RangeError('invalid Box compound tree index');
    seen.add(node);
    const at = start + node * stride;
    const flags = data.getUint16(at + 46, true);
    if (!(flags & 1) || int(at + 40) !== parent)
      throw new RangeError('invalid Box compound tree node');
    if (flags & 4) {
      const child = int(at + 32);
      if (child < 0 || child >= children || int(at + 36) !== 0 || order[child] !== undefined)
        throw new RangeError('invalid Box compound tree child');
      order[child] = rank++;
      if (boxes) boxes[child] = readBounds(data, at);
    } else {
      // b3DynamicTree_Query visits the second branch first.
      stack.push({ node: int(at + 32), parent: node }, { node: int(at + 36), parent: node });
    }
  }
  if (rank !== children || seen.size !== count)
    throw new RangeError('incomplete Box compound tree');
}

/** Keep the native per-shape indices when one geometry expands to many colliders.
 * The height lookup is sparse and runs in the opposite direction for contact restoration. */
export function boxPartFilters(
  filter: BoxShapeFilter,
  geometry: readonly Geometry[],
  heightTriangles?: readonly number[],
  compoundOrder?: readonly number[],
  outer?: BoxSensorGeometry
): BoxShapeFilter[] {
  if (!geometry.length) return [filter]; // Planar chain segment restored separately.
  const heightIds: number[] = [];
  heightTriangles?.forEach((slot, face) => {
    heightIds[slot] = face;
  });
  let previous = -1,
    triangle = 0;
  return geometry.map((part, i) => {
    const child = filter.compound
      ? (part.surface?.compoundChild?.ordinal ?? previous + 1)
      : undefined;
    const childBounds =
      child !== undefined && child !== previous ? outer?.children?.[child] : undefined;
    if (child !== undefined && child !== previous) {
      previous = child;
      triangle = 0;
    }
    const parent = i === 0 && outer?.bounds ? { ...filter, sensorBounds: outer.bounds } : filter;
    const binding =
      child === undefined
        ? parent
        : {
            ...parent,
            childIndex: child,
            ...(childBounds && { childBounds }),
            ...(compoundOrder && { childOrder: compoundOrder[child]! }),
          };
    if (part.shape.type !== 'triangle') return binding;
    return { ...binding, triangleIndex: heightIds[i] ?? triangle++ };
  });
}

/** Registry geometry stores a local outer box separately from the collision
 * primitives. A height field can include holes, and a compound's root spans
 * empty space between children. The compound tree must already be validated. */
function localBounds(data: DataView, kind: number, scale?: number[]): Aabb {
  const start = kind === 3 ? data.getInt32(12, true) + 48 * data.getInt32(32, true) : 16;
  return readBounds(data, start, scale);
}
function readBounds(data: DataView, start: number, scale?: number[]): Aabb {
  const min: [number, number, number] = [0, 0, 0],
    max: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const lo = data.getFloat32(start + 4 * i, true);
    const hi = data.getFloat32(start + 12 + 4 * i, true);
    const s = scale?.[i] ?? 1;
    const x = Math.fround(lo * s),
      y = Math.fround(hi * s);
    if (lo > hi || !Number.isFinite(x) || !Number.isFinite(y))
      throw new RangeError('invalid Box sensor bounds');
    min[i] = Math.min(x, y);
    max[i] = Math.max(x, y);
  }
  return { min, max };
}

export interface BoxSensorGeometry {
  bounds?: Aabb;
  children?: Aabb[];
}

/** Read the shape geometry from the binary box representation. */
export function boxGeometry(
  r: Reader,
  op: number,
  registry: readonly BlobEntry[],
  materials: readonly NativeMaterial[],
  restored = false,
  heightTriangles?: number[],
  compoundOrder?: number[],
  sensor?: BoxSensorGeometry
): Geometry[] {
  if (op === 0x40)
    return [
      { offset: r.vec(), shape: { type: r.dims === 2 ? 'circle' : 'sphere', radius: r.number() } },
    ];
  if (op === 0x41) return [capsule(r.vec(), r.vec(), r.number())];
  if (r.dims === 2) return [planar(r, op)];
  const kind = op - 0x42;
  const entry = registry[r.int()];
  if (!entry || entry.kind !== kind) throw new RangeError('invalid geometry reference');
  const instance = (kind === 3 ? restored && materials.length > 0 : materials.length > 1)
    ? { material: (i: number) => materials[Math.min(i, materials.length - 1)]! }
    : undefined;
  const scale = kind === 1 ? r.vec() : undefined;
  const parts = spatial(entry.data, kind, scale, instance, heightTriangles);
  if (kind === 3 && (compoundOrder || sensor))
    readCompoundOrder(entry.data, compoundOrder ?? [], sensor?.children);
  if (sensor) sensor.bounds = localBounds(entry.data, kind, scale);
  return kind !== 3 && materials.length > 1 ? keepSlotZero(parts, materials[0]!) : parts;
}

/** A host-only b3Shape_SetHull or b3Shape_SetMesh call. Data contains
 * byteCount bytes starting at the native geometry header, without pointers. */
export type BoxGeometryEdit = BoxHostPosition & { readonly data: Uint8Array } & (
    { readonly kind: 'hull' } | { readonly kind: 'mesh'; readonly scale: readonly number[] }
  );

// Box3D's data checksum uses little-endian word pairs followed by byte
// tails. The baked header field at bytes 12..15 was zero during capture.
function verifyGeometryData(data: DataView) {
  if (data.byteLength < 16 || data.getInt32(8, true) !== data.byteLength)
    throw new RangeError('invalid Box3D replacement size');
  let hash = 5381;
  const words = data.byteLength - (data.byteLength % 8);
  for (let i = 0; i < words; i += 4)
    hash = (hash * 33 + (i === 12 ? 0 : data.getUint32(i, true))) >>> 0;
  for (let i = words; i < data.byteLength; i++) hash = (hash * 33 + data.getUint8(i)) >>> 0;
  if ((hash || 1) !== data.getUint32(12, true))
    throw new RangeError('invalid Box3D replacement checksum');
}

export function readBoxGeometryEdit(
  edit: BoxGeometryEdit,
  material: (index: number) => NativeMaterial
) {
  if (!(edit.data instanceof Uint8Array) || (edit.kind !== 'hull' && edit.kind !== 'mesh'))
    throw new TypeError('invalid Box3D geometry edit');
  const data = new DataView(edit.data.buffer, edit.data.byteOffset, edit.data.byteLength);
  verifyGeometryData(data);
  const kind = edit.kind === 'mesh' ? 1 : 0;
  let scale: number[] | undefined;
  if (edit.kind === 'mesh') {
    if (!Array.isArray(edit.scale) || edit.scale.length !== 3 || !edit.scale.every(Number.isFinite))
      throw new RangeError('invalid Box3D mesh scale');
    // b3SafeScale replaces zero with the positive minimum.
    scale = Array.from(edit.scale, (value: number) => {
      const x = Math.fround(value);
      return Math.fround((x < 0 ? -1 : 1) * Math.max(Math.abs(x), 0.01));
    });
  }
  const parts = spatial(data, kind, scale, { material });
  return { parts: keepSlotZero(parts, material(0)), bounds: localBounds(data, kind, scale) };
}
