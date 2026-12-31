/** Vertical material profiles, inter-layer mixing and loading/unloading laws for a column. */
import { fields, scalar } from './continuum/common';
import { readValue } from './world/validate';
import type { Soil, SoilMaterial, SoilOptions } from './soil';

/** Controls for vertical inter-layer mixing and horizontal spoil composition transport. */
export interface SoilMixingOptions {
  /** Additional vertical disturbance depth per unit of horizontal shear displacement (>= 0). Default 0.5. */
  readonly shearMixingFactor?: number;
  /** Minimum initial active mixed zone thickness at the surface in m (>= 0). Default 0.02. */
  readonly initialDepth?: number;
  /** Maximum active mixed zone thickness in m (> 0). Defaults to Infinity. */
  readonly maxDepth?: number;
}

/** Validate and freeze soil mixing controls. */
export function checkMixing(input: SoilMixingOptions): Required<SoilMixingOptions> {
  fields('layerMixing', input, ['shearMixingFactor', 'initialDepth', 'maxDepth']);
  const shearMixingFactor =
    input.shearMixingFactor === undefined
      ? 0.5
      : scalar('shearMixingFactor', input.shearMixingFactor, 'nonNegative');
  const initialDepth =
    input.initialDepth === undefined
      ? 0.02
      : scalar('initialDepth', input.initialDepth, 'nonNegative');
  const maxDepth =
    input.maxDepth === undefined
      ? Infinity
      : input.maxDepth === Infinity
        ? Infinity
        : scalar('maxDepth', input.maxDepth);
  if (maxDepth < initialDepth) throw new RangeError('layerMixing maxDepth must be >= initialDepth');
  return Object.freeze({ shearMixingFactor, initialDepth, maxDepth });
}

/** A boundary in metres below the local reference elevation. The deeper
 * material applies at the boundary and down to the next boundary. */
export type SoilLayer = { readonly depth: number } & (
  | { readonly materialIndex: number; readonly materialIndices?: never }
  | { readonly materialIndices: readonly number[]; readonly materialIndex?: never }
);

/** Validate a soil material index against the palette size. */
export function checkMaterialIndex(i: number, size: number) {
  if (!Number.isInteger(i) || i < 0 || i >= size)
    throw new RangeError('Invalid soil material index');
  return i;
}

/** Validate and freeze the material index for each soil column. */
export function materialMap(values: readonly number[], count: number, size: number) {
  const indices = readValue('materialIndices', values, { components: count, rule: 'nonNegative' });
  for (const i of indices) checkMaterialIndex(i, size);
  return Object.freeze(indices);
}

/** Validate layer depths, material selections and the response model. */
export function checkLayers({ layers, layerResponse }: SoilOptions, count: number, size: number) {
  if (!layers && layerResponse !== undefined)
    throw new TypeError('layerResponse requires soil layers');
  if (layers === undefined) return;
  if (layerResponse !== undefined && layerResponse !== 'integrated' && layerResponse !== 'local')
    throw new TypeError('expected integrated or local soil layer response');
  if (!Array.isArray(layers) || !layers.length)
    throw new TypeError('expected non-empty soil layers');
  let previous = 0;
  return Object.freeze(
    Array.from(layers, (layer: SoilLayer): SoilLayer => {
      fields('soil layer', layer, ['depth', 'materialIndex', 'materialIndices']);
      const depth = scalar('layer depth', layer.depth);
      if (depth <= previous) throw new RangeError('expected strictly increasing layer depths');
      previous = depth;
      if ((layer.materialIndex === undefined) === (layer.materialIndices === undefined))
        throw new TypeError('expected one layer material index or map');
      if (layer.materialIndices !== undefined)
        return Object.freeze({
          depth,
          materialIndices: materialMap(layer.materialIndices, count, size),
        });
      return Object.freeze({ depth, materialIndex: checkMaterialIndex(layer.materialIndex, size) });
    })
  );
}

// The upper material has index zero in the stack, even when its palette
// entry varies horizontally. Exactly at an interface choose the lower bed.
function stratum(layers: readonly SoilLayer[] | undefined, depth: number) {
  if (!layers) return 0;
  let lo = 0,
    hi = layers.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (depth < layers[mid]!.depth) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

// At nonzero elevation the subtraction (rest - y) can round a contact
// exactly on an interface into the shallower material. Compare the original
// elevations for that tie, without widening the interface by a tolerance.
/** Measure depth below the reference elevation and preserve exact layer boundaries. */
export function contactDepth(soil: Soil, k: number, y: number) {
  const rest = soil.rest[k]!;
  const d = rest - y;
  const { layers } = soil.options;
  if (layers && d > 0) {
    const next = layers[stratum(layers, d)];
    if (next && y === rest - next.depth) return next.depth;
  }
  return d;
}

function paletteIndex(options: SoilOptions, k: number, i: number) {
  if (!i) return options.materialIndices?.[k] ?? 0;
  const layer = options.layers![i - 1]!;
  return layer.materialIndex ?? layer.materialIndices[k]!;
}

/** Find the material index at a given depth in a soil column. */
export function materialAt(soil: Soil, k: number, depth: number) {
  return paletteIndex(soil.options, k, stratum(soil.options.layers, depth));
}

/** Integrate undisturbed strata thicknesses per material index across [topDepth, bottomDepth]. */
export function integrateStrata(
  options: SoilOptions,
  k: number,
  topDepth: number,
  bottomDepth: number,
  materialCount: number
): number[] {
  const volumes = new Array<number>(materialCount).fill(0);
  if (!(bottomDepth > topDepth)) return volumes;
  const { layers } = options;
  if (!layers || !layers.length) {
    volumes[paletteIndex(options, k, 0)]! += bottomDepth - topDepth;
    return volumes;
  }
  let cursor = topDepth;
  for (let i = 0; i <= layers.length && cursor < bottomDepth; i++) {
    const next = i < layers.length ? layers[i]!.depth : Infinity;
    if (next <= cursor) continue;
    const end = Math.min(bottomDepth, next);
    volumes[paletteIndex(options, k, i)]! += end - cursor;
    cursor = end;
  }
  return volumes;
}

/** Evaluate the volume-fraction weighted blended material for column k's mixed zone. */
export function blendedMaterial(soil: Soil, k: number): SoilMaterial {
  const { materials, composition } = soil;
  const count = materials.length;
  if (!composition || count === 1) return materials[0]!;
  const offset = k * count;
  let bekkerKc = 0,
    bekkerKphi = 0,
    exponent = 0,
    elasticStiffness = 0,
    damping = 0,
    cohesion = 0,
    frictionAngle = 0,
    shearLength = 0;
  for (let m = 0; m < count; m++) {
    const w = composition[offset + m]!;
    if (w === 0) continue;
    if (w === 1) return materials[m]!;
    const mat = materials[m]!;
    bekkerKc += w * mat.bekkerKc;
    bekkerKphi += w * mat.bekkerKphi;
    exponent += w * mat.exponent;
    elasticStiffness += w * mat.elasticStiffness;
    damping += w * (mat.damping ?? 0);
    cohesion += w * mat.cohesion;
    frictionAngle += w * mat.frictionAngle;
    shearLength += w * mat.shearLength;
  }
  return {
    bekkerKc,
    bekkerKphi,
    exponent,
    elasticStiffness,
    damping,
    cohesion,
    frictionAngle,
    shearLength,
  };
}

// Width zero denotes a degenerate sampled patch with no cohesive contribution.
const modulus = (m: SoilMaterial, b: number) => (b > 0 ? m.bekkerKc / b : 0) + m.bekkerKphi;

function pressure(m: SoilMaterial, support: number, v: number) {
  return scalar('pressure', Math.max(0, support - (m.damping ?? 0) * v), 'nonNegative');
}

/** Evaluate the pressure response of one soil material. */
export function localResponse(m: SoilMaterial, d: number, b: number, rut: number, v: number) {
  if (d <= rut) return { material: m, pressure: 0, rut };
  const support = Math.min(m.elasticStiffness * (d - rut), modulus(m, b) * d ** m.exponent);
  return {
    material: m,
    pressure: pressure(m, support, v),
    rut: Math.max(rut, d - support / m.elasticStiffness),
  };
}

/** Integrate the tangent Bekker law over the crossed layers. Subtract
 * elastic recovery along the same depth coordinate, working up from the
 * tool to find the permanent rut. The dashpot does no plastic work. */
export function columnResponse(
  soil: Soil,
  k: number,
  d: number,
  b: number,
  rut: number,
  v: number
) {
  const { options, materials, mixDepth } = soil;
  const { layers, layerResponse } = options;
  const mixH = mixDepth ? mixDepth[k]! : 0;

  if (mixH > 0) {
    const mixed = blendedMaterial(soil, k);
    if (d <= mixH || d <= rut) return localResponse(mixed, d, b, rut, v);
    const last = stratum(layers, d);
    const bottomMat = materials[paletteIndex(options, k, last)]!;
    if (layerResponse === 'local') return localResponse(bottomMat, d, b, rut, v);
    // Integrate mixed zone [0, mixH] followed by undisturbed strata [mixH, d].
    const segments: { top: number; bottom: number; mat: SoilMaterial }[] = [
      { top: 0, bottom: mixH, mat: mixed },
    ];
    let cursor = mixH;
    const startLayer = stratum(layers, mixH);
    for (let i = startLayer; i <= last && cursor < d; i++) {
      const end = i === last ? d : Math.min(d, layers![i]!.depth);
      if (end > cursor) {
        segments.push({ top: cursor, bottom: end, mat: materials[paletteIndex(options, k, i)]! });
        cursor = end;
      }
    }
    let cap = 0;
    for (const seg of segments)
      cap += modulus(seg.mat, b) * (seg.bottom ** seg.mat.exponent - seg.top ** seg.mat.exponent);
    scalar('layer yield pressure', cap, 'nonNegative');
    let elastic = 0;
    let bottom = d;
    for (let i = segments.length - 1; i >= 0 && bottom > rut; i--) {
      const seg = segments[i]!;
      const top = Math.max(rut, seg.top);
      const stiffness = seg.mat.elasticStiffness;
      const increment = stiffness * (bottom - top);
      if (elastic + increment >= cap) {
        const next = Math.max(top, bottom - (cap - elastic) / stiffness);
        return { material: bottomMat, pressure: pressure(bottomMat, cap, v), rut: next };
      }
      elastic += increment;
      bottom = top;
    }
    return { material: bottomMat, pressure: pressure(bottomMat, elastic, v), rut };
  }

  const last = stratum(layers, d);
  const m = materials[paletteIndex(options, k, last)]!;
  if (!layers || !last || layerResponse === 'local' || d <= rut)
    return localResponse(m, d, b, rut, v);

  let cap = 0,
    top = 0;
  for (let i = 0; i <= last; i++) {
    const bottom = i === last ? d : layers[i]!.depth;
    const layer = materials[paletteIndex(options, k, i)]!;
    cap += modulus(layer, b) * (bottom ** layer.exponent - top ** layer.exponent);
    top = bottom;
  }
  scalar('layer yield pressure', cap, 'nonNegative');
  let elastic = 0,
    bottom = d;
  for (let i = last; i >= 0 && bottom > rut; i--) {
    const top = i === 0 ? rut : Math.max(rut, layers[i - 1]!.depth);
    const stiffness = materials[paletteIndex(options, k, i)]!.elasticStiffness;
    const increment = stiffness * (bottom - top);
    if (elastic + increment >= cap) {
      const next = Math.max(top, bottom - (cap - elastic) / stiffness);
      return { material: m, pressure: pressure(m, cap, v), rut: next };
    }
    elastic += increment;
    bottom = top;
  }
  return { material: m, pressure: pressure(m, elastic, v), rut };
}
