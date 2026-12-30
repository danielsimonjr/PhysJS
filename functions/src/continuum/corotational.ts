/** Finite rotations of solids, with a local Biot strain law
 * or the single element frame used by Chrono 10. */
import { det, mat3Inverse } from '@danielsimonjr/mathts-functions';
import { cross, dot, sub, scale, length, type Vec } from '../collision/vector';
import { InvalidDeformation } from './nonlinear';

const axes = [0, 1, 2];
type Matrix = readonly Vec[];
const tensor = (f: (i: number, j: number) => number) => axes.map((i) => axes.map((j) => f(i, j)));
const apply = (a: Matrix, b: Vec) => a.map((row) => dot(row, b));
const transpose = (a: Matrix) => tensor((i, j) => a[j]![i]!);
const trace = (a: Matrix) => a[0]![0]! + a[1]![1]! + a[2]![2]!;
const multiply = (a: Matrix, b: Matrix) => {
  const t = transpose(b);
  return tensor((i, j) => dot(a[i]!, t[j]!));
};
function inverse(a: Matrix) {
  // Reading row-major storage as columns inverts the transpose. Reading
  // the output as rows gives the inverse in the original convention.
  const out = new Float64Array(9);
  mat3Inverse(out, Float64Array.from(a.flat()));
  if (!out.every(Number.isFinite)) throw new InvalidDeformation('Singular polar factor');
  return tensor((i, j) => out[3 * i + j]!);
}

// Scaled Newton iteration for the right polar decomposition F=RU.
// In particular this is continuous at repeated singular values and π turns.
function polar(f: Matrix) {
  let rotation = f;
  for (let step = 0; step < 20; step++) {
    const invT = transpose(inverse(rotation));
    const gamma = Math.sqrt(Math.hypot(...invT.flat()) / Math.hypot(...rotation.flat()));
    let delta = 0;
    const next = tensor((i, j) => {
      const current = rotation[i]![j]!;
      const x = 0.5 * (gamma * current + invT[i]![j]! / gamma);
      delta = Math.max(delta, Math.abs(x - current));
      return x;
    });
    if (delta < 1e-14) {
      const stretch = multiply(transpose(next), f);
      const tr = trace(stretch);
      const spin = inverse(tensor((i, j) => (i === j ? tr : 0) - stretch[i]![j]!));
      return { rotation: next, stretch, spin };
    }
    rotation = next;
  }
  throw new InvalidDeformation('Polar iteration failed');
}

/** Stress and strain diagnostics in the unrotated axes. */
export interface CorotationalStress {
  /** Proper rotation from rest to world axes. */
  readonly rotation: number[][];
  /** Biot strain in pointwise mode, local small strain in the Chrono 10 frame. */
  readonly strain: number[][];
  /** Local linear-elastic stress in Pa. */
  readonly stress: number[][];
}

function isotropic(strain: Matrix, lambda: number, mu: number) {
  const pressure = lambda * trace(strain);
  return tensor((i, j) => 2 * mu * strain[i]![j]! + (i === j ? pressure : 0));
}
function response(rotation: number[][], strain: number[][], lambda: number, mu: number) {
  const stress = isotropic(strain, lambda, mu);
  return {
    corotational: { rotation, strain, stress },
    piola: multiply(rotation, stress),
    energy: dot(strain.flat(), stress.flat()) / 2,
  };
}

// For δF=e_j ⊗ g, the local infinitesimal spin satisfies
// (tr(U) I − U) ω = g × (Rᵀ e_j). Thus δR = R [ω]×.
function spins(frame: ReturnType<typeof polar>, gradients: Matrix) {
  const rhs = gradients.map((g) => frame.rotation.map((r) => cross(g, r)));
  return { rhs, angular: rhs.map((block) => block.map((v) => apply(frame.spin, v))) };
}

function frozen(x: Vec, y: Vec, lambda: number, mu: number) {
  const diagonal = mu * dot(x, y);
  return tensor((i, j) => (i === j ? diagonal : 0) + lambda * x[i]! * y[j]! + mu * x[j]! * y[i]!);
}

/** Independent rotation at each integration point. P=2μF+(λ tr(E)−2μ)R. */
export function pointLaw(
  f: Matrix,
  gradients: Matrix,
  lambda: number,
  mu: number,
  freeze: boolean
) {
  const frame = polar(f);
  const { rotation, stretch } = frame;
  const strain = tensor((i, j) => 0.5 * (stretch[i]![j]! + stretch[j]![i]!) - Number(i === j));
  const coefficient = lambda * trace(strain) - 2 * mu;
  const rotated = gradients.map((g) => apply(rotation, g));
  const { rhs, angular } = spins(frame, gradients);
  function block(a: number, b: number) {
    const x = rotated[a]!,
      y = rotated[b]!;
    if (freeze) return frozen(x, y, lambda, mu);
    const diagonal = 2 * mu * dot(gradients[a]!, gradients[b]!);
    // [R(ω × gₐ)]ᵢ = (gₐ × Rᵀeᵢ) ⋅ ω. Both factors were
    // computed above, so each tangent entry needs just one dot product.
    return tensor(
      (i, j) =>
        (i === j ? diagonal : 0) +
        lambda * x[i]! * y[j]! +
        coefficient * dot(rhs[a]![i]!, angular[b]![j]!)
    );
  }
  return { ...response(rotation, strain, lambda, mu), block };
}

function gradient(x: Matrix, gradients: Matrix) {
  return tensor((i, j) => x.reduce((sum, p, a) => sum + p[i]! * gradients[a]![j]!, 0));
}

/** Subtract the center displacement gradient before differentiating the
 * quadratic remainder. The identity Σ Xₐ ⊗ ∇Nₐ = I preserves the physical F
 * while avoiding cancellation of large terms on thin, rotated cells. */
export function rotatingCell(rest: Matrix, u: Matrix, center: Matrix, native: boolean) {
  // Three additional vector slots in a curvature brick transform as
  // derivatives of position. A rigid translation leaves these unchanged.
  const physical = rest.length === 11 ? 8 : rest.length;
  const relative = u.map((v, i) => (i < physical ? sub(v, u[0]!) : v));
  const affine = gradient(relative, center);
  const residual = relative.map((v, i) =>
    i < physical ? sub(v, apply(affine, sub(rest[i]!, rest[0]!))) : v
  );
  const corner = !native
    ? undefined
    : physical === 8 || physical === 20
      ? faceFrame(rest, u)
      : cornerFrame(rest, u);
  return { affine, residual, corner };
}

const tSigns = [-1, -1, -1, -1, 1, 1, 1, 1];
const sSigns = [-1, -1, 1, 1, -1, -1, 1, 1];

// The first axis joins the centroids of the ±t faces. The second lies
// in the plane of the first and the ±s centroid difference.
function brickAxes(x: Matrix) {
  const direction = (signs: number[]) =>
    axes.map((k) => x.reduce((s, v, i) => s + signs[i]! * v[k]!, 0));
  const u = direction(tSigns),
    v = direction(sSigns);
  const L = length(u),
    a = scale(u, 1 / L);
  const normal = cross(a, v);
  const h = length(normal),
    c = scale(normal, 1 / h),
    b = cross(c, a);
  if (!(L > 0 && h > 64 * Number.EPSILON * length(v)))
    throw new InvalidDeformation('Degenerate brick frame');
  return { basis: [a, b, c], L, h, d: dot(v, a), b, c };
}

function faceFrame(rest: Matrix, u: Matrix) {
  const X = rest.slice(0, rest.length === 20 ? 20 : 8).map((p) => sub(p, rest[0]!));
  const x = X.map((p, i) => axes.map((k) => p[k]! + (u[i]![k]! - u[0]![k]!)));
  const reference = brickAxes(X.slice(0, 8)).basis;
  const { basis, L, h, d, b, c } = brickAxes(x.slice(0, 8));
  const rotation = multiply(transpose(basis), reference),
    rt = transpose(rotation);
  const local = x.map((p) => apply(rt, p));
  // u=L a and v=d a+h b. The b,c projections of δu and c projection
  // of δv determine the frame spin in its moving axes. Express that
  // spin in the original material axes to reuse the local stress law.
  const toRest = transpose(reference);
  const angular = x.slice(0, 8).map((_, i) =>
    axes.map((j) => {
      const wb = (-tSigns[i]! * c[j]!) / L;
      const wc = (tSigns[i]! * b[j]!) / L;
      const wa = (sSigns[i]! * c[j]! + d * wb) / h;
      return apply(toRest, [wa, wb, wc]);
    })
  );
  // The centroid frame uses only the eight corners. Rotate curvature
  // vectors into it without subtracting the translated origin.
  for (const v of u.slice(X.length)) local.push(apply(rt, v));
  return {
    rotation,
    angular,
    local,
    displacement: local.map((p, i) => (i < X.length ? sub(p, X[i]!) : p)),
  };
}

/** The native ten-node tetrahedron extracts one polar factor from its
 * four corners. Express relative positions in that frame before applying K. */
function cornerFrame(rest: Matrix, u: Matrix) {
  const X = rest.map((x) => sub(x, rest[0]!));
  const x = X.map((point, i) => axes.map((k) => point[k]! + (u[i]![k]! - u[0]![k]!)));
  const edge = X.slice(1, 4);
  const scale = Math.max(...edge.map((v) => Math.hypot(...v)));
  if (Math.abs(det(edge) as number) <= 64 * Number.EPSILON * scale ** 3)
    throw new InvalidDeformation('Degenerate corner map');
  const gradients = transpose(inverse(edge));
  gradients.unshift(axes.map((k) => -gradients.reduce((sum, g) => sum + g[k]!, 0)));
  const f = gradient(x.slice(0, 4), gradients);
  const J = det(f) as number;
  if (!(Number.isFinite(J) && J > 1e-12)) throw new InvalidDeformation('Inverted corner frame');
  const frame = polar(f);
  const rt = transpose(frame.rotation);
  const local = x.map((point) => apply(rt, point));
  return {
    rotation: frame.rotation,
    angular: spins(frame, gradients).angular,
    local,
    displacement: local.map((p, a) => sub(p, X[a]!)),
  };
}
const spinBasis = axes.map((k) =>
  transpose(
    axes.map((j) =>
      cross(
        axes.map((i) => Number(i === k)),
        axes.map((i) => Number(i === j))
      )
    )
  )
);

/** Rotate the local linear force. The consistent derivative also varies the
 * frame itself, unlike the symmetric frozen-frame stiffness approximation. */
export function cornerLaw(
  frame: ReturnType<typeof cornerFrame>,
  gradients: Matrix,
  lambda: number,
  mu: number,
  freeze: boolean
) {
  const { rotation, local, displacement, angular } = frame;
  const G = gradient(displacement, gradients);
  const strain = tensor((i, j) => 0.5 * (G[i]![j]! + G[j]![i]!));
  const state = response(rotation, strain, lambda, mu);
  const rotated = gradients.map((g) => apply(rotation, g));
  const H = gradient(local, gradients);
  // δP from a local spin Ω is R {Ω S − C:sym(Ω H)}. Precompute its
  // three independent components once at the point for all node pairs.
  const correction = freeze
    ? []
    : spinBasis.map((omega) => {
        const A = multiply(omega, H);
        const spinStress = isotropic(
          tensor((i, j) => 0.5 * (A[i]![j]! + A[j]![i]!)),
          lambda,
          mu
        );
        const stress = multiply(omega, state.corotational.stress);
        const dp = multiply(
          rotation,
          tensor((i, j) => stress[i]![j]! - spinStress[i]![j]!)
        );
        return gradients.map((g) => apply(dp, g));
      });
  function block(a: number, b: number) {
    const k = frozen(rotated[a]!, rotated[b]!, lambda, mu);
    if (!freeze && b < angular.length)
      for (const i of axes)
        for (const j of axes)
          for (const l of axes) k[i]![j]! += correction[l]![a]![i]! * angular[b]![j]![l]!;
    return k;
  }
  return { ...state, block };
}
