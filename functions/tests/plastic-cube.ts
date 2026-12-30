import { createSparseFinitePlastic, type FinitePlasticOptions } from '../src/continuum';

/** A 1 m cube with prescribed corners and an optional free center. */
export function cube(
  fixedCenter: boolean,
  material: FinitePlasticOptions['elements'][number],
  forceVolume: 'reference' | 'current'
) {
  const nodes = Array.from({ length: 9 }, (_, i) => ({
    position: i === 8 ? [0.5, 0.5, 0.5] : [i & 1, (i >> 1) & 1, (i >> 2) & 1],
    fixed: [0, 1, 2].map(() => fixedCenter || i !== 8),
  }));
  const elements = [];
  // Connect each boundary triangle to the center.
  for (const [a, b, c] of [
    [1, 2, 4],
    [2, 4, 1],
    [4, 1, 2],
  ] as const)
    for (const k of [0, c])
      for (const d of [a, b]) elements.push({ ...material, nodes: [k, k + d, k + a + b, 8] });
  return createSparseFinitePlastic({ nodes, elements, forceVolume });
}
