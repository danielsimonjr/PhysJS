/** Euclidean projection in coordinates weighted by inverse effective masses.
 * With a common tangential weight the projected tangent is radial. Reduce the
 * remaining minimization to a scalar on the line |jt| = mu * jn. */
export function projectFrictionCone(
  normal: number,
  radius: number,
  mu: number,
  normalMass: number,
  tangentMass: number
): { normal: number; shrink: number } {
  if (!radius) return { normal: Math.max(0, normal), shrink: 1 };
  if (!tangentMass || !mu) return { normal: Math.max(0, normal), shrink: 0 };
  if (radius <= mu * normal) return { normal, shrink: 1 };
  // Normalize the weights and use reciprocal friction above one to avoid overflow.
  const scale = Math.max(tangentMass, normalMass);
  const a = tangentMass / scale,
    b = normalMass / scale;
  const boundary =
    mu > 1
      ? ((a * normal) / mu + b * radius) / (a / mu / mu + b) / mu
      : (a * normal + b * mu * radius) / (a + b * mu * mu);
  const projected = Math.max(0, boundary);
  return { normal: projected, shrink: Math.min(1, (mu * projected) / radius) };
}
