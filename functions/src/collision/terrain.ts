/** Construct reusable collider arrays for addColliders or scenario assets. */
import type { ColliderDescriptor, NumericInput } from '@danielsimonjr/physjs-core';
import { readValue } from '../world/validate';
import { validateShape } from './shapes';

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
>;
export interface ChainOptions extends SurfaceOptions {
  /** Keep the right side of each directed edge and suppress internal seam contacts. */
  readonly oneSided?: boolean;
  /** Add a segment from the final vertex back to the first. */
  readonly closed?: boolean;
}
export interface HeightfieldOptions extends SurfaceOptions {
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

function face(vertices: number[][], options: SurfaceOptions): ColliderDescriptor {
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
  return { ...options, shape, offset, density: 1, contributesMass: false };
}

/** An open polyline by default. Supply each vertex once when closed. */
export function chain2d(
  vertices: readonly NumericInput[],
  options: ChainOptions = {}
): ColliderDescriptor[] {
  const { closed = false, oneSided = false, ...surface } = options;
  if (typeof oneSided !== 'boolean') throw new TypeError('oneSided must be boolean');
  if (typeof closed !== 'boolean') throw new TypeError('closed must be boolean');
  const p = points(vertices, 2, closed ? 3 : 2);
  const at = (i: number) => p[(i + p.length) % p.length]!;
  return Array.from({ length: closed ? p.length : p.length - 1 }, (_, i) => {
    const segment = face([at(i), at(i + 1)], surface);
    if (!oneSided) return segment;
    const local = (index: number) => at(index).map((x, k) => x - segment.offset![k]!);
    return {
      ...segment,
      oneSided,
      ...((closed || i > 0) && { ghostBefore: local(i - 1) }),
      ...((closed || i + 2 < p.length) && { ghostAfter: local(i + 2) }),
    };
  });
}

/** An indexed triangle soup. Indices are flat zero-based triples. */
export function triangleMesh(
  vertices: readonly NumericInput[],
  indices: NumericInput,
  options: SurfaceOptions = {}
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
