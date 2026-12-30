import { eigh, svd } from '@danielsimonjr/mathts-functions';
import { cross, dot } from '../collision/vector';

// Use a proper orthogonal basis on both sides, putting the sign of the
// determinant on the smallest stretch. No inverse is needed at collapse.
function axes(A: number[][]) {
  const x = A.map((row) => row[0]!);
  if (A.length === 2) return [x, [-x[1]!, x[0]!]];
  const y = A.map((row) => row[1]!);
  return [x, y, cross(x, y)];
}

export function neoCell(F: number[][], G: number[][], volume: number, mu: number, lambda: number) {
  const d = F.length;
  const { U, V } = svd(F) as { U: number[][]; V: number[][] };
  const left = axes(U),
    right = axes(V);
  const sigma = left.map((a, i) =>
    dot(
      a,
      F.map((row) => dot(row, right[i]!))
    )
  );
  const J = sigma.reduce((p, q) => p * q, 1);
  const k = lambda + mu;
  const pressure = k * (J - 1) - mu;
  const cof = sigma.map((_, i) => sigma.reduce((p, s, j) => (i === j ? p : p * s), 1));
  const pi = sigma.map((s, i) => mu * s + pressure * cof[i]!);
  const energy =
    volume * (0.5 * mu * (dot(sigma, sigma) - d) - mu * (J - 1) + 0.5 * k * (J - 1) ** 2);
  const tensor = (diagonal: number[], basis: number[][]) =>
    F.map((row, a) =>
      row.map((_, b) => diagonal.reduce((s, v, i) => s + left[i]![a]! * v * basis[i]![b]!, 0))
    );
  const firstPiola = tensor(pi, right);
  const stress = tensor(
    pi.map((v, i) => v * sigma[i]!),
    left
  );
  const strain = tensor(
    sigma.map((x) => 0.5 * (x * x - 1)),
    left
  );
  const forces = G.map((g) => firstPiola.map((row) => -volume * dot(row, g)));

  // The force uses the complete energy gradient. For the implicit step
  // project the stretch Hessian onto its principal modes and keep at least
  // the rest-state stiffness in each. Symmetric shear uses the same floor.
  // Infinitesimal spins remain free as in the rotating linear element.
  const other = (i: number, j: number) => (d === 2 ? 1 : sigma[3 - i - j]!);
  const H = cof.map((p, i) =>
    cof.map((q, j) => k * p * q + (i === j ? mu : pressure * other(i, j)))
  );
  const { values, vectors } = eigh(H);
  const modes: { gradient: number[][]; weight: number }[] = [];
  const basis = G.map((g) => right.map((v) => dot(v, g)));
  for (const [i, v] of values.entries()) {
    const direction = vectors.map((row) => row[i]!);
    const trace = direction.reduce((s, t) => s + t, 0);
    const gradient = basis.map((g) =>
      sigma.map((_, a) => direction.reduce((s, x, j) => s + x * g[j]! * left[j]![a]!, 0))
    );
    modes.push({ gradient, weight: volume * Math.max(v, 2 * mu + lambda * trace * trace) });
    for (let j = 0; j < i; j++) {
      const shear = basis.map((g) =>
        sigma.map((_, a) => g[j]! * left[i]![a]! + g[i]! * left[j]![a]!)
      );
      modes.push({
        gradient: shear,
        weight: volume * Math.max(mu, (mu - pressure * other(i, j)) / 2),
      });
    }
  }
  const stiffness = (i: number, a: number, j: number, b: number) =>
    modes.reduce((v, m) => v + m.weight * m.gradient[i]![a]! * m.gradient[j]![b]!, 0);
  return { energy, forces, firstPiola, strain, stress, stiffness };
}
