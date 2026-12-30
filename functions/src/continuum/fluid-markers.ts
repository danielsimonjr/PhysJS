/** Cartesian boundary markers for the SPH solver. Dimensions are full lengths. */
import { fields, scalar, vector } from './common';

type Lattice = {
  /** Nominal centre spacing in metres. Adjusted to fit each dimension. */
  readonly spacing: number;
  /** Number of solid layers, default three. */
  readonly layers?: number;
};

/** Samples in the local frame of an SPH boundary. Plates face +Z, cylinders run along Z. */
export type FluidMarkerShape =
  | { readonly type: 'points'; readonly points: readonly (readonly number[])[] }
  | (Lattice & { readonly type: 'plate'; readonly size: readonly number[] })
  | (Lattice & {
      readonly type: 'box';
      readonly size: readonly number[];
      readonly exterior?: boolean;
      /** Retain repeats on intersecting face grids for a native marker comparison. */
      readonly preserveDuplicates?: boolean;
    })
  | (Lattice & {
      readonly type: 'sphere';
      readonly radius: number;
      readonly exterior?: boolean;
      /** Emulate fused subtraction in r² − z², including the sign at the poles. */
      readonly fusedSections?: boolean;
      /** Retain both copies of the equator. */
      readonly preserveDuplicates?: boolean;
    })
  | (Lattice & { readonly type: 'cylinder'; readonly radius: number; readonly height: number });

function divisions(size: number, spacing: number) {
  const n = Math.round(scalar('dimension', size) / spacing);
  if (!Number.isSafeInteger(n) || n < 1)
    throw new RangeError('Invalid marker spacing for dimension');
  return n;
}

function capacity(count: number) {
  if (!Number.isSafeInteger(count) || count > 0xffffffff / 3)
    throw new RangeError('Marker grid exceeds addressable particle storage');
}

// Dekker splitting recovers the low bits of z² that round away in a
// separate multiply. They decide which side of a sphere the pole lies on
// when the native compiler contracts r*r - z*z to fma(-z,z,r*r).
function sectionSquared(r: number, z: number, fused: boolean) {
  const value = r * r - z * z;
  if (!fused) return value;
  const t = 134217729 * z;
  const high = t - (t - z),
    low = z - high;
  const error = high * high - z * z + 2 * high * low + low * low;
  return value - error;
}

/** Generate Cartesian samples without requiring a world or a GPU. */
export function createFluidMarkers(shape: FluidMarkerShape): number[][] {
  if (shape.type === 'points') {
    fields('markers', shape, ['type', 'points']);
    if (!Array.isArray(shape.points) || !shape.points.length)
      throw new TypeError('Expected at least one fluid marker');
    return Array.from(shape.points, (p) => vector('marker', p));
  }
  const base = ['type', 'spacing', 'layers'];
  const spacing = scalar('spacing', shape.spacing);
  const layers = shape.layers === undefined ? 3 : scalar('layers', shape.layers);
  if (!Number.isSafeInteger(layers)) throw new RangeError('Expected integer marker layers');
  if (shape.type === 'sphere' || shape.type === 'box') {
    for (const flag of [shape.preserveDuplicates, shape.exterior])
      if (flag !== undefined && typeof flag !== 'boolean')
        throw new TypeError('Expected marker flag');
    base.push('preserveDuplicates', 'exterior');
  }
  const points: number[][] = [];
  if (shape.type === 'plate') {
    fields('plate', shape, [...base, 'size']);
    if (!Array.isArray(shape.size) || shape.size.length !== 2)
      throw new RangeError('Expected plate width and length');
    const a = scalar('width', shape.size[0]) / 2;
    const b = scalar('length', shape.size[1]) / 2;
    const m = divisions(a, spacing),
      n = divisions(b, spacing);
    capacity((2 * m + 1) * (2 * n + 1) * layers);
    for (let z = 0; z < layers; z++)
      for (let i = -m; i <= m; i++)
        for (let j = -n; j <= n; j++) points.push([i * (a / m), j * (b / n), -z * spacing]);
  } else if (shape.type === 'box') {
    fields('box', shape, [...base, 'size']);
    const size = vector('size', shape.size);
    const n = size.map((x) => divisions(x, spacing));
    const delta = size.map((x, i) => x / n[i]!);
    const pad = shape.exterior ? layers - 1 : 0;
    const last = n.map((x) => x + 2 * pad);
    const filled = !shape.exterior && n.some((x) => x + 1 <= 2 * layers);
    const coord = (i: number, k: number) => (k - pad) * delta[i]! - size[i]! / 2;
    if (filled) {
      capacity(last.reduce((v, x) => v * (x + 1), 1));
      for (let i = 0; i <= last[0]!; i++)
        for (let j = 0; j <= last[1]!; j++)
          for (let k = 0; k <= last[2]!; k++) points.push([coord(0, i), coord(1, j), coord(2, k)]);
      return points;
    }
    // Visit faces directly, even for a thin skin around a large empty volume.
    for (let axis = 0; axis < 3; axis++) {
      const a = (axis + 1) % 3,
        b = (axis + 2) % 3;
      capacity((last[a]! + 1) * (last[b]! + 1) * layers * 2);
      // Exterior face strips meet on the original box edges. A retained
      // sample may repeat there, but it never extends beyond the strip.
      const trim = shape.preserveDuplicates ? pad : layers;
      const earlierFace = (i: number, k: number) => i < axis && (k < trim || last[i]! - k < trim);
      for (let j = 0; j <= last[a]!; j++) {
        if (earlierFace(a, j)) continue;
        for (let k = 0; k <= last[b]!; k++) {
          if (earlierFace(b, k)) continue;
          for (let z = 0; z < layers; z++)
            for (const side of [z, last[axis]! - z]) {
              const p = [0, 0, 0];
              p[axis] = coord(axis, side);
              p[a] = coord(a, j);
              p[b] = coord(b, k);
              points.push(p);
            }
        }
      }
    }
  } else if (shape.type === 'cylinder') {
    fields('cylinder', shape, [...base, 'radius', 'height']);
    const r = shape.radius,
      h = shape.height;
    const n = divisions(r, spacing),
      m = divisions(h, spacing),
      d = r / n;
    const inner = Math.max(0, r - layers * d);
    capacity((2 * n + 1) ** 2 * (m + 1));
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const x = i * d,
          y = j * d,
          u = x * x + y * y;
        if (u > r * r) continue;
        for (let k = 0; k <= m; k++)
          if (u >= inner * inner || k < layers || k > m - layers)
            points.push([x, y, k * (h / m) - h / 2]);
      }
  } else if (shape.type === 'sphere') {
    fields('sphere', shape, [...base, 'radius', 'fusedSections']);
    if (shape.fusedSections !== undefined && typeof shape.fusedSections !== 'boolean')
      throw new TypeError('Expected fusedSections flag');
    const m = divisions(shape.radius, spacing),
      d = shape.radius / m;
    const pad = shape.exterior ? layers : 0;
    const n = m + pad,
      r = shape.radius + pad * d;
    capacity((2 * n + 1) ** 3);
    if (!(r * r > 0 && Number.isFinite(r * r))) throw new RangeError('Invalid sphere scale');
    for (let k = 0; k <= n; k++) {
      const z = k === n && !shape.fusedSections ? r : k * d,
        section = sectionSquared(r, z, shape.fusedSections === true);
      if (section < 0) continue;
      const radial = Math.sqrt(Math.max(0, section));
      const inner = k >= n - layers ? 0 : Math.max(0, radial - layers * d);
      const width = shape.exterior ? n : Math.round(radial / spacing);
      const outer2 = shape.exterior ? section : radial * radial;
      for (let i = -width; i <= width; i++)
        for (let j = -width; j <= width; j++) {
          const x = i * d,
            y = j * d,
            u = x * x + y * y;
          if (u < inner * inner || u > outer2) continue;
          points.push([x, y, z]);
          if (k || shape.preserveDuplicates) points.push([x, y, -z]);
        }
    }
  } else throw new RangeError('Unknown fluid marker shape');
  if (!points.length || points.some((p) => !p.every(Number.isFinite)))
    throw new RangeError('Invalid marker geometry');
  return points;
}
