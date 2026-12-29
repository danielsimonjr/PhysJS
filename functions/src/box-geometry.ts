/** Geometry records for Box2D 3.2.0 and Box3D 0.1.0 (float, little endian). */
import { massProperties, type MassPropertyShape } from '@danielsimonjr/mathts-functions';
import type { ColliderDescriptor } from '@danielsimonjr/physjs-core';
import { chain2d, triangleMesh } from './collision/terrain';
import { roundedPolygon } from './collision/shapes';

type Geometry = Pick<
  ColliderDescriptor,
  'shape' | 'offset' | 'rotation' | 'ghostBefore' | 'ghostAfter' | 'oneSided'
>;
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

/** Registry IDs are zero-based. Ignore the optional query-tag table after the last object. */
export function boxRegistry(source: DataView, offset: number): BlobEntry[] {
  const entries: BlobEntry[] = [];
  if (offset === source.byteLength) return entries;
  const count = source.getUint32(offset, true);
  offset += 4;
  if (count > (source.byteLength - offset) / 5) throw new RangeError('invalid Box geometry count');
  for (let i = 0; i < count; i++) {
    const kind = source.getUint8(offset),
      size = source.getUint32(offset + 1, true);
    offset += 5;
    if (size > source.byteLength - offset) throw new RangeError('truncated Box geometry');
    entries.push({ kind, data: new DataView(source.buffer, source.byteOffset + offset, size) });
    offset += size;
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
  const offset = origin.map((x, i) => x + centroid[i]!);
  return { shape: { type, vertices: local.map((v) => v.map((x, i) => x - centroid[i]!)) }, offset };
}

function capsule(r: Reader): Geometry {
  const a = r.vec(),
    b = r.vec(),
    radius = r.number();
  const offset = a.map((x, i) => (x + b[i]!) / 2);
  const delta = a.map((x, i) => b[i]! - x);
  const length = Math.hypot(...delta);
  if (length === 0) return { shape: { type: r.dims === 2 ? 'circle' : 'sphere', radius }, offset };
  const shape = {
    type: r.dims === 2 ? 'capsule2d' : 'capsule',
    radius,
    halfHeight: length / 2,
  } as const;
  // The two ends are interchangeable. Choose the direction in the +Y hemisphere
  // to keep the shortest-arc quaternion well conditioned even on vertical axes.
  const sign = delta[1]! < 0 ? -1 : 1;
  const rotation =
    r.dims === 2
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
];

function spatial(r: Reader, kind: number, registry: readonly BlobEntry[]): Geometry[] {
  const entry = registry[r.int()],
    layout = layouts[kind];
  if (!entry || entry.kind !== kind || !layout) throw new RangeError('invalid geometry reference');
  const { data } = entry;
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
  if (kind === 0) {
    const count = int(100),
      start = checked(int(108), count, 12);
    if (count < 4 || count > 255) throw new RangeError('invalid hull vertex count');
    return [
      centered(
        Array.from({ length: count }, (_, i) => vector(start + 12 * i)),
        3
      ),
    ];
  }
  if (kind === 1) {
    const count = int(64),
      faces = int(72);
    const start = checked(int(60), count, 12),
      triangles = checked(int(68), faces, 12);
    const scale = r.vec();
    if (scale.some((x) => x <= 0)) throw new RangeError('nonpositive mesh scale');
    const vertices = Array.from({ length: count }, (_, i) =>
      vector(start + 12 * i).map((x, k) => x * scale[k]!)
    );
    return triangleMesh(
      vertices,
      Array.from({ length: 3 * faces }, (_, i) => int(triangles + 4 * i))
    );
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
  const indices: number[] = [];
  for (let z = 0; z < rows - 1; z++)
    for (let x = 0; x < columns - 1; x++) {
      if (data.getUint8(materials + z * (columns - 1) + x) === 255) continue;
      const a = z * columns + x,
        b = a + 1,
        c = a + columns,
        d = c + 1;
      if (clockwise) indices.push(a, b, c, d, c, b);
      else indices.push(a, c, b, d, b, c);
    }
  if (!indices.length) throw new RangeError('empty height field');
  return triangleMesh(vertices, indices);
}

export function boxGeometry(r: Reader, op: number, registry: readonly BlobEntry[]): Geometry[] {
  if (op === 0x40)
    return [
      { offset: r.vec(), shape: { type: r.dims === 2 ? 'circle' : 'sphere', radius: r.number() } },
    ];
  if (op === 0x41) return [capsule(r)];
  return r.dims === 2 ? [planar(r, op)] : spatial(r, op - 0x42, registry);
}
