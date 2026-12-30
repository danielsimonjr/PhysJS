// Mixed Vlasov–Timoshenko element. For prescribed cubic twist, equilibrate
// the five other resultants and condense them by end compatibility.
import { multiply, transpose } from '@danielsimonjr/mathts-functions';
import { principal } from './cosserat-matrix';
import { matrixBlend } from './beam-fpm';
import { type BeamProfile, apply, sectionResponse, sectionRule, transfer } from './tapered-beam';
import { sectorialShapes, type SectorialTaper } from './warping-taper';
import { scalar } from './common';

export const torsion = [3, 6, 10, 13];
// DOFs [theta_A, theta'_A, theta_B, theta'_B]. All derivatives below
// are with respect to physical distance along the member.
export function shapes(t: number, L: number) {
  const a = 1 - t;
  return {
    angle: [a * a * (1 + 2 * t), L * t * a * a, t * t * (3 - 2 * t), -L * t * t * a],
    rate: [(-6 * t * a) / L, a * (1 - 3 * t), (6 * t * a) / L, t * (3 * t - 2)],
    curvature: [(12 * t - 6) / (L * L), (6 * t - 4) / L, (6 - 12 * t) / (L * L), (6 * t - 2) / L],
    third: [12 / L ** 3, 6 / (L * L), -12 / L ** 3, 6 / (L * L)],
  };
}
type Matrix = number[][];
const active = [0, 1, 2, 4, 5];
const centers = [0, 0, 0, 0];
const zeros = (n = 6, m = 14) => Array.from({ length: n }, () => Array<number>(m).fill(0));
const block = (a: Matrix, b: Matrix) => multiply(a, b) as Matrix;
const transposed = (a: Matrix) => transpose(a) as Matrix;

export interface WarpingProfile {
  profile: BeamProfile;
  L: number;
  prismatic: boolean;
  // Maps all fourteen end coordinates to the five end-B resultants
  // (slot 3 is unused). The torsion law is imposed by virtual work.
  wrench: Matrix;
}

function rigidity(p: BeamProfile, t: number) {
  return matrixBlend(p.start.rigidityMatrix!, p.end.rigidityMatrix!, t);
}

export function warpingProfile(profile: BeamProfile, L: number): WarpingProfile {
  const flexibility = zeros(6, 6),
    compatibility = zeros();
  for (const i of active) {
    compatibility[i]![i] = -1;
    compatibility[i]![i + 7] = 1;
  }
  compatibility[1]![5] = -L;
  compatibility[2]![4] = L;
  // With axial/shear/bending block A, torsion coupling c and end wrench
  // f, e = A^-1(T f - c θ'). Integrate Tᵀe to find the end displacement.
  sectionRule(profile.start, profile.end, 1, false, (t, w) => {
    const C = rigidity(profile, t),
      solve = principal(C, active);
    const rows = transposed(transfer((1 - t) * L, centers));
    const solved = rows.map(solve),
      coupling = solve(C[3]!);
    const { rate } = shapes(t, L);
    for (const i of active) {
      let u = 0;
      for (const k of active) {
        const x = L * w * rows[i]![k]!;
        for (const j of active) flexibility[i]![j]! += x * solved[j]![k]!;
        u += x * coupling[k]!;
      }
      for (const [j, d] of torsion.entries()) compatibility[i]![d]! += u * rate[j]!;
    }
  });
  const condense = principal(flexibility, active, 'warping flexibility');
  const prismatic = profile.start.rigidityMatrix!.every((r, i) =>
    r.every((x, j) => x === profile.end.rigidityMatrix![i]![j])
  );
  return { profile, L, prismatic, wrench: transposed(transposed(compatibility).map(condense)) };
}

// B is the compatible section strain operator. Its twist row is evaluated
// independently, including the two extra slope degrees of freedom.
function strainAt(e: WarpingProfile, t: number, C: Matrix) {
  const { L, wrench } = e;
  const solve = principal(C, active);
  const s = transposed(wrench),
    arm = (1 - t) * L;
  for (const v of s) {
    v[4]! -= arm * v[2]!;
    v[5]! += arm * v[1]!;
  }
  const { rate } = shapes(t, L);
  for (const [i, d] of torsion.entries()) {
    for (const k of active) s[d]![k]! -= C[k]![3]! * rate[i]!;
  }
  const B = transposed(s.map(solve));
  for (const [i, d] of torsion.entries()) B[3]![d] = rate[i]!;
  return B;
}

function shapeAt(e: WarpingProfile, t: number) {
  const { profile, L } = e;
  const N = zeros();
  if (t === 0 || t === 1) {
    for (const i of active) N[i]![i + 7 * t] = 1;
  } else {
    // Integrate the real strain against a virtual unit wrench at the cut.
    // Interior axial and flexural motion responds to both warping slopes.
    for (const i of active) N[i]![i] = 1;
    N[1]![5] = t * L;
    N[2]![4] = -t * L;
    const integrate = (x: number, w: number) => {
      const B = strainAt(e, x, rigidity(profile, x)),
        arm = (t - x) * L;
      for (const i of active)
        for (let j = 0; j < 14; j++) {
          const drift = i === 1 ? arm * B[5]![j]! : i === 2 ? -arm * B[4]![j]! : 0;
          N[i]![j]! += L * w * (B[i]![j]! + drift);
        }
    };
    if (e.prismatic) {
      // For constant C, B is quadratic and the virtual arm is affine.
      const m = t / 2;
      integrate(m - m / Math.sqrt(3), m);
      integrate(m + m / Math.sqrt(3), m);
    } else sectionRule(profile.start, profile.end, t, false, integrate);
  }
  const { angle } = shapes(t, L);
  for (const [i, d] of torsion.entries()) N[3]![d] = angle[i]!;
  return N;
}

interface Station {
  t: number;
  weight: number;
  shape: Matrix;
}
const cache = new WeakMap<WarpingProfile, Station[]>();

export function warpingMatrices(
  e: WarpingProfile,
  ECw: number,
  mu: number,
  sectorial?: SectorialTaper
) {
  const {
    profile: { start, end },
    L,
  } = e;
  const mass = zeros(14),
    stiffness = zeros(14);
  function add(out: Matrix, U: Matrix, C: Matrix, w: number) {
    const term = block(transposed(U), block(C, U));
    for (let i = 0; i < 14; i++)
      for (let j = 0; j <= i; j++) out[j]![i] = out[i]![j]! += w * term[i]![j]!;
  }
  const stations: Station[] = [];
  sectionRule(start, end, 1, true, (t, w) => {
    const weight = L * w;
    const C = rigidity(e.profile, t),
      M = matrixBlend(start.massMatrix!, end.massMatrix!, t);
    const N = shapeAt(e, t),
      B = strainAt(e, t, C);
    const { rate, curvature } = shapes(t, L);
    const mode = sectorial && sectorialShapes(sectorial, t, rate, curvature);
    const H = mode?.H ?? ECw,
      gradient = mode?.gradient ?? curvature,
      m = mode?.mass ?? mu;
    add(stiffness, B, C, weight);
    add(mass, N, M, weight);
    for (const [i, a] of torsion.entries())
      for (const [j, b] of torsion.entries()) {
        stiffness[a]![b]! += weight * H * (gradient[i]! * gradient[j]!);
        mass[a]![b]! += weight * m * (rate[i]! * rate[j]!);
      }
    stations.push({ t, weight, shape: N });
  });
  cache.set(e, stations);
  return { mass, stiffness };
}

export function warpingLoads(e: WarpingProfile, at: (t: number) => number[]) {
  const f = new Float64Array(14);
  function add({ t, weight, shape }: Station) {
    const load = at(t);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 14; j++) f[j]! += weight * shape[i]![j]! * load[i]!;
    const { rate } = shapes(t, e.L);
    for (const [i, d] of torsion.entries()) f[d]! += weight * rate[i]! * load[6]!;
  }
  const cached = cache.get(e);
  if (cached) cached.forEach(add);
  else
    sectionRule(e.profile.start, e.profile.end, 1, true, (t, w) =>
      add({ t, weight: e.L * w, shape: shapeAt(e, t) })
    );
  return f;
}

export function warpingCut(
  e: WarpingProfile,
  t: number,
  origin: number[],
  basis: Matrix,
  u: Float64Array
) {
  if (!Number.isFinite(t) || t < 0 || t > 1)
    throw new RangeError('Expected beam section parameter in [0,1]');
  const C = rigidity(e.profile, t);
  const q = apply(shapeAt(e, t), u),
    strain = apply(strainAt(e, t, C), u),
    s = apply(C, strain);
  return sectionResponse(
    origin,
    basis,
    e.L,
    t,
    q,
    strain,
    s,
    strain.slice(0, 3),
    s.slice(0, 3),
    s.slice(3)
  );
}

// Recover B from B' = T_section - T_equilibrated. Use integrated line loads
// for all five other resultants, including eccentric weight and moments.
// Replacing T_section by the diagonal stiffness times θ' would lose the
// first moments of the axial, shear and bending coupling terms.
export function warpingTorqueIntegral(
  e: WarpingProfile,
  t: number,
  u: Float64Array,
  actions: (x: number) => number[]
) {
  let total = 0;
  sectionRule(e.profile.start, e.profile.end, t, false, (x, w) => {
    const C = rigidity(e.profile, x),
      solve = principal(C, active);
    const { rate } = shapes(x, e.L);
    const twist = torsion.reduce((v, d, i) => v + rate[i]! * u[d]!, 0);
    const strain = solve(actions(x).map((s, i) => s - C[i]![3]! * twist));
    strain[3] = twist;
    total += e.L * w * C[3]!.reduce((v, c, i) => v + c * strain[i]!, 0);
  });
  return scalar('coupled torque integral', total, 'finite');
}
