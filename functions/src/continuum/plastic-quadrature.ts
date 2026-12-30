import { plasticEnergy } from './drucker-prager';
import type { ResolvedPlasticMaterial } from './plastic';
import type { StructuralElement } from './structure';

type Cell = Extract<StructuralElement, { type: 'tetra' | 'hexa' }>;
type State = { equivalentPlasticStrain: number; deviatoricPlasticWork?: number };

export interface PlasticAssembly {
  internal: Float64Array;
  add: (row: number, column: number, value: number) => void;
  elastic: number;
  hardening: number;
  dissipated: number;
}

/** Allocate the center diagnostic and independent histories on the integration rule. */
export function initializeSites<H>(e: Cell, make: () => H) {
  const center = make();
  const geometry = e.hexa ?? e.quadratic;
  return geometry ? { ...center, points: geometry.integration.map(make) } : center;
}

/** Reduce an integrated cell into one local block before sparse assembly. The
 * additional center state follows the same loading path but has zero weight. */
export function integratePlastic<H extends State, R extends H>(
  e: Cell,
  material: ResolvedPlasticMaterial,
  prior: H & { readonly points?: readonly H[] },
  out: PlasticAssembly,
  evaluate: (cell: Cell, old: H, target?: PlasticAssembly) => R
): R & { readonly points?: readonly R[] } {
  if (!prior) throw new RangeError('Missing solid plastic history');
  const geometry = e.hexa ?? e.quadratic;
  if (!geometry) {
    if (prior.points !== undefined) throw new RangeError('Unexpected integration point history');
    const result = evaluate(e, prior, out);
    const energy = plasticEnergy(material, result, e.volume);
    out.hardening += energy.hardening;
    out.dissipated += energy.dissipated;
    return result;
  }
  const previous = prior.points;
  if (!Array.isArray(previous) || previous.length !== geometry.integration.length)
    throw new RangeError('Invalid integration point history');
  const indices = e.nodes.flatMap((n) => [3 * n, 3 * n + 1, 3 * n + 2]);
  const size = indices.length;
  const tangent = new Float64Array(size * size);
  const local: PlasticAssembly = {
    internal: new Float64Array(size),
    add(i, j, v) {
      tangent[size * i + j]! += v;
    },
    elastic: 0,
    hardening: 0,
    dissipated: 0,
  };
  const nodes = e.nodes.map((_, i) => i);
  const points = geometry.integration.map(({ gradients, volume }, i) => {
    const old = previous[i];
    if (!old || old.points !== undefined) throw new RangeError('Invalid integration point history');
    const result = evaluate({ ...e, nodes, gradients, volume }, old, local);
    const energy = plasticEnergy(material, result, volume);
    local.hardening += energy.hardening;
    local.dissipated += energy.dissipated;
    return result;
  });
  for (const [a, i] of indices.entries()) {
    out.internal[i]! += local.internal[a]!;
    for (const [b, j] of indices.entries()) out.add(i, j, tangent[size * a + b]!);
  }
  out.elastic += local.elastic;
  out.hardening += local.hardening;
  out.dissipated += local.dissipated;
  return { ...evaluate({ ...e, nodes }, prior), points };
}
