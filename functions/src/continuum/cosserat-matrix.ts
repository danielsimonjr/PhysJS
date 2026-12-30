import type { CosseratLaw, CosseratResponse } from './cosserat';
import { readValue } from '../world/validate';
import { InvalidDeformation } from './nonlinear';

type V = number[];
type M = V[];
const all = [0, 1, 2, 3, 4, 5];
const zeros = () => new Array<number>(6).fill(0);
const dot = (a: V, b: V) => a.reduce((x, y, i) => x + y * b[i]!, 0);

// Equilibrate forces and moments independently before factoring the
// current principal block. Reuse the factor for the six tangent columns.
export function principal(A: M, active: V, label = 'Cosserat rigidity matrix') {
  const d = active.map((i) => Math.sqrt(A[i]![i]!));
  const L = active.map(() => zeros());
  for (const [i, a] of active.entries()) {
    for (let j = 0; j <= i; j++) {
      let v = A[a]![active[j]!]! / d[i]! / d[j]!;
      for (let k = 0; k < j; k++) v -= L[i]![k]! * L[j]![k]!;
      if (i === j && !(v > 128 * Number.EPSILON && Number.isFinite(v)))
        throw new RangeError('Expected a well-resolved positive definite ' + label);
      L[i]![j] = i === j ? Math.sqrt(v) : v / L[j]![j]!;
    }
  }
  return (rhs: V) => {
    const z = zeros(),
      x = zeros();
    for (const [i, a] of active.entries()) {
      let v = rhs[a]! / d[i]!;
      for (let j = 0; j < i; j++) v -= L[i]![j]! * z[j]!;
      z[i] = v / L[i]![i]!;
    }
    for (let i = active.length - 1; i >= 0; i--) {
      let v = z[i]!;
      for (let j = i + 1; j < active.length; j++) v -= L[j]![i]! * z[j]!;
      z[i] = v / L[i]![i]!;
      x[active[i]!] = z[i]! / d[i]!;
    }
    return x;
  };
}

export function rigidityMatrix(value: unknown, label = 'Cosserat rigidity matrix'): M {
  if (!Array.isArray(value) || value.length !== 6)
    throw new RangeError('Expected a 6 by 6 ' + label);
  const C = Array.from(value, (row) =>
    readValue('rigidity row', row, { components: 6, rule: 'finite' })
  );
  for (const i of all) {
    if (!(C[i]![i]! > 0)) throw new RangeError('Expected a positive definite ' + label);
    for (let j = 0; j < i; j++) {
      const a = C[i]![j]!,
        b = C[j]![i]!;
      if (Math.abs(a - b) > 64 * Number.EPSILON * Math.sqrt(C[i]![i]!) * Math.sqrt(C[j]![j]!))
        throw new RangeError('Expected a symmetric ' + label);
      C[i]![j] = C[j]![i] = a + 0.5 * (b - a);
    }
  }
  principal(C, all, label);
  return C;
}

function blend(C: M, D: M, t: number) {
  return C.map((row, i) => row.map((x, j) => (1 - t) * x + t * D[i]![j]!));
}

// Restrict the endpoint law to a particular nonempty knot interval.
export function spanLaw(law: CosseratLaw, interval: V, left: number, right: number) {
  if (!law.endRigidityMatrix) return law;
  const at = (x: number) =>
    blend(law.rigidityMatrix!, law.endRigidityMatrix!, (x - left) / (right - left));
  const start = at(interval[0]!);
  return {
    ...law,
    rigidityMatrix: start,
    endRigidityMatrix: at(interval[1]!),
    rigidity: start.map((r, i) => r[i]!),
  };
}

type Plastic = NonNullable<CosseratLaw['plasticity']>;

// Minimize 1/2 dᵀ A d − fᵀ d + Σ yᵢ |dᵢ| over the signed plastic
// increment. Add the most violated face, solve for every active channel
// together and stop at a sign change before releasing a face.
function update(C: M, e: V, m: Plastic, p: V, a: V) {
  const H = all.map((i) => m.hardening[i]! + m.kinematicHardening[i]!);
  const A = C.map((r, i) => r.map((x, j) => (i === j ? x + H[i]! : x)));
  const f = C.map((r, i) => dot(r, e) - m.kinematicHardening[i]! * p[i]!);
  const y = all.map((i) => m.yield[i]! + m.hardening[i]! * a[i]!);
  const sign = zeros();
  let d = zeros();
  let solve: ReturnType<typeof principal> | undefined;
  // At most 3^6 sign patterns. A failed local solve never commits history.
  for (let iter = 0; iter < 729; iter++) {
    let add = -1,
      direction = 0,
      largest = 0;
    for (const i of all) {
      if (sign[i]) continue;
      const r = f[i]! - dot(A[i]!, d);
      const scale = A[i]!.reduce(
        (s, x, j) =>
          s + Math.abs(x * d[j]!) + Math.abs(C[i]![j]!) * (Math.abs(e[j]!) + Math.abs(p[j]!)),
        Math.abs(m.kinematicHardening[i]! * p[i]!)
      );
      const excess = Math.abs(r) - y[i]!;
      const score = excess / Math.sqrt(A[i]![i]!);
      if (!Number.isFinite(scale) || !Number.isFinite(excess))
        throw new InvalidDeformation('Non-finite Cosserat yield equation');
      if (excess > 64 * Number.EPSILON * Math.max(scale, y[i]!) && score > largest) {
        largest = score;
        add = i;
        direction = Math.sign(r);
      }
    }
    if (add < 0) {
      const tangent = C.map((r) => r.slice());
      if (solve) {
        const dp = C.map(solve);
        for (const i of all)
          for (let j = 0; j <= i; j++) {
            // Differentiate active consistency directly. Subtracting two
            // nearly equal elastic terms loses small hardening slopes.
            tangent[i]![j] = tangent[j]![i] = sign[i]
              ? H[i]! * dp[j]![i]!
              : sign[j]
                ? H[j]! * dp[i]![j]!
                : C[i]![j]! - dot(C[i]!, dp[j]!);
          }
      }
      return { d, tangent };
    }
    sign[add] = direction;
    for (;;) {
      const active = all.filter((i) => sign[i]);
      solve = principal(A, active);
      const next = solve(f.map((x, i) => x - sign[i]! * y[i]!));
      let alpha = 1,
        drop = -1;
      for (const i of active)
        if (next[i]! * sign[i]! <= 0) {
          const t = d[i] === 0 ? 0 : d[i]! / (d[i]! - next[i]!);
          if (t <= alpha) {
            drop = i;
            alpha = t;
          }
        }
      if (drop < 0) {
        d = next;
        break;
      }
      d = d.map((x, i) => x + alpha * (next[i]! - x));
      d[drop] = sign[drop] = 0;
    }
  }
  throw new InvalidDeformation('Coupled Cosserat plastic update failed to converge');
}

export function matrixTrial(
  law: CosseratLaw,
  strain: V,
  history: Float64Array,
  station: number,
  t: number
): CosseratResponse {
  const C = law.endRigidityMatrix
    ? blend(law.rigidityMatrix!, law.endRigidityMatrix, t)
    : law.rigidityMatrix!;
  const m = law.plasticity;
  const plasticStrain = zeros(),
    accumulated = zeros(),
    increment = zeros();
  let hardening = 0,
    dissipated = 0,
    dissipation = 0;
  let tangentMatrix = C.map((r) => r.slice());
  if (m) {
    const offset = m.offset + 12 * station;
    for (const i of all) {
      plasticStrain[i] = history[offset + i]!;
      accumulated[i] = history[offset + 6 + i]!;
    }
    const e = strain.map((x, i) => x - plasticStrain[i]!);
    const result = update(C, e, m, plasticStrain, accumulated);
    tangentMatrix = result.tangent;
    for (const [i, d] of result.d.entries()) {
      const p = (plasticStrain[i]! += d);
      const a = (accumulated[i]! += Math.abs(d));
      increment[i] = Math.abs(d);
      hardening += 0.5 * (m.hardening[i]! * a * a + m.kinematicHardening[i]! * p * p);
      dissipated += m.yield[i]! * Math.abs(d);
      dissipation += m.yield[i]! * a;
    }
  }
  const elasticStrain = strain.map((v, i) => v - plasticStrain[i]!);
  const stress = C.map((r) => dot(r, elasticStrain));
  const elastic = 0.5 * dot(stress, elasticStrain);
  const tangent = tangentMatrix.map((row, i) => row[i]!);
  if (
    ![
      elastic,
      dissipated,
      dissipation,
      hardening,
      ...stress,
      ...plasticStrain,
      ...accumulated,
      ...tangentMatrix.flat(),
    ].every(Number.isFinite)
  )
    throw new InvalidDeformation('Non-finite coupled Cosserat response');
  return {
    strain,
    stress,
    tangent,
    tangentMatrix,
    elasticStrain,
    plasticStrain,
    accumulated,
    increment,
    elastic,
    hardening,
    dissipated,
    dissipation,
  };
}
