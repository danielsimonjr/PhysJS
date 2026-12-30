import type { beamDifferential, Vector } from './beam-differential';
import type { CosseratResponse } from './cosserat';

type Differential = ReturnType<typeof beamDifferential>;

/** Kinematics valid only during this station's evaluation. The element
 * reuses its jet storage before visiting the next station. */
export type VisitSection = (
  D: Differential,
  shape: { weight: number; t: number; basis: number[]; gradient: number[] },
  axes: Vector[],
  strain: Vector,
  dr: Vector
) => void;

// First variation of resultants used in the independent moment transfer.
export function resultantJets(D: Differential, strain: Vector, section: CosseratResponse) {
  const { stress, tangent, tangentMatrix } = section;
  if (!tangentMatrix) return strain.map((x, i) => D.unary(x, stress[i]!, tangent[i]!, 0));
  return tangentMatrix.map((row, i) => {
    const v = D.variable(stress[i]!);
    for (const [j, x] of row.entries())
      for (let k = 1; k < D.offset; k++) v[k]! += x * strain[j]![k]!;
    return v;
  });
}

// Local incremental potential to second order. For i > j the product of
// the zero-valued strain increments adds both symmetric Hessian entries
// without modifying the current stress or its geometric stiffness.
export function sectionEnergy(
  D: Differential,
  strain: Vector,
  section: CosseratResponse,
  length: number
) {
  const { stress, tangent, tangentMatrix } = section;
  let potential = D.variable(0);
  for (const [i, v] of strain.entries())
    potential = D.linear(potential, D.unary(v, 0, length * stress[i]!, length * tangent[i]!));
  if (tangentMatrix) {
    const delta = strain.map((v) => D.unary(v, 0, 1, 0));
    for (const [i, row] of tangentMatrix.entries())
      for (let j = 0; j < i; j++)
        if (row[j])
          potential = D.linear(potential, D.product(delta[i]!, delta[j]!), length * row[j]!);
  }
  return potential;
}
