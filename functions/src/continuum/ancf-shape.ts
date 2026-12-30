/** Shared cubic Hermite interpolation and material-coordinate derivatives. */
type V = number[];
const xyz = [0, 1, 2];
export function shape(t: number, L: number) {
  const s = 1 - t;
  return {
    N: [s * s * (1 + 2 * t), L * t * s * s, t * t * (1 + 2 * s), -L * t * t * s],
    T: [(-6 * t * s) / L, s * (1 - 3 * t), (6 * t * s) / L, t * (3 * t - 2)],
    R: [(12 * t - 6) / (L * L), (6 * t - 4) / L, (6 - 12 * t) / (L * L), (6 * t - 2) / L],
  };
}
export function blend(x: V, a: V) {
  return xyz.map((k) => a[0]! * x[k]! + a[1]! * x[k + 3]! + a[2]! * x[k + 6]! + a[3]! * x[k + 9]!);
}
