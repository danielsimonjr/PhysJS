import { eigSym3 } from '@danielsimonjr/mathts-functions';

/**
 * Invert a symmetric impulse response on its mobile subspace and, when
 * singular, return the projector onto that subspace. One to three angular
 * axes, padded to a 3 by 3 matrix for the spectral decomposition.
 */
export function invertResponse(response: number[], size: number) {
  const magnitude = Math.max(...response.map(Math.abs));
  const eigen = new Float64Array(3),
    basis = new Float64Array(9);
  if (magnitude > 0)
    eigSym3(
      eigen,
      basis,
      response.map((v) => v / magnitude)
    );
  const matrix = (inverse: boolean) =>
    Array.from({ length: size }, (_, i) =>
      Array.from({ length: size }, (_, j) =>
        eigen.reduce((sum, value, k) => {
          if (value <= 1e-12) return sum;
          const component = basis[3 * k + i]! * basis[3 * k + j]!;
          return sum + (inverse ? component / value / magnitude : component);
        }, 0)
      )
    );
  const singular = eigen.filter((v) => v > 1e-12).length < size;
  return { mass: matrix(true), ...(singular && { range: matrix(false) }) };
}
