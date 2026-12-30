import { choFactor, choSolve, pcg, quaternionRotate, svd } from '@danielsimonjr/mathts-functions';
import { getPosition } from '../world/bodies';
import { dot, sub } from '../collision/vector';
import type { SoftBody, SoftCell } from './soft-body';
import { cellGradient, trialFlow } from './soft-plastic';
import { deformationFilter } from './soft-damping';
import { neoCell } from './soft-neo';
import { fit } from './soft-cluster-frame';
import { fields, scalar } from './common';
import { Triplets } from './sparse-solver';

/** Implicit isotropic elasticity on triangles and tetrahedra. */
export interface SoftElasticity {
  /** Rotating linear law (default) or stable neo-Hookean response through inversion. */
  readonly model?: 'corotational' | 'neo-hookean';
  /** Young's modulus in Pa. Planar triangles have unit thickness. */
  readonly youngModulus: number;
  /** Plane strain in two dimensions. Default 0.3. */
  readonly poissonRatio?: number;
  /** Stiffness-proportional damping coefficient, in seconds. */
  readonly stiffnessDamping?: number;
  /** Damping ratio using the mean frequency of mobile strain modes. */
  readonly elasticDampingRatio?: number;
  /** Exponential decay of the nonrigid velocity in reciprocal seconds. */
  readonly deformationDamping?: number;
  /** Deviatoric stretch threshold for isochoric flow. Zero disables flow. */
  readonly plasticYield?: number;
  /** Fractional relaxation per second. */
  readonly plasticCreep?: number;
  /** Cap on the Frobenius norm of the accumulated plastic increment before volume correction. */
  readonly plasticMax?: number;
  /** Use a sparse preconditioned conjugate gradient solve above this number of free coordinates. */
  readonly maxDenseDofs?: number;
  /** Maximum sparse iterations per sweep. */
  readonly maxIterations?: number;
  /** Relative residual for the iterative solve. */
  readonly tolerance?: number;
}

export function elasticity(value: SoftElasticity | false, cellCount: number) {
  if (value === false) return false as const;
  fields('soft elasticity', value, [
    'model',
    'youngModulus',
    'poissonRatio',
    'stiffnessDamping',
    'elasticDampingRatio',
    'deformationDamping',
    'plasticYield',
    'plasticCreep',
    'plasticMax',
    'maxDenseDofs',
    'maxIterations',
    'tolerance',
  ]);
  if (!cellCount) throw new RangeError('soft elasticity requires cells');
  const {
    youngModulus,
    model = 'corotational',
    poissonRatio = 0.3,
    stiffnessDamping = 0,
    elasticDampingRatio = 0,
    deformationDamping = 0,
    plasticYield = 0,
    plasticCreep = 0,
    plasticMax = 1,
    maxDenseDofs = 600,
    maxIterations = 20,
    tolerance = 1e-5,
  } = value;
  if (model !== 'corotational' && model !== 'neo-hookean')
    throw new RangeError('invalid soft cell model');
  scalar('youngModulus', youngModulus);
  scalar('poissonRatio', poissonRatio, 'finite');
  scalar('stiffnessDamping', stiffnessDamping, 'nonNegative');
  scalar('elasticDampingRatio', elasticDampingRatio, 'nonNegative');
  if (elasticDampingRatio && stiffnessDamping)
    throw new RangeError('choose one cell damping convention');
  scalar('deformationDamping', deformationDamping, 'nonNegative');
  scalar('plasticYield', plasticYield, 'nonNegative');
  scalar('plasticCreep', plasticCreep, 'nonNegative');
  scalar('plasticMax', plasticMax, 'nonNegative');
  scalar('tolerance', tolerance);
  if (
    poissonRatio <= -1 ||
    poissonRatio >= 0.5 ||
    !Number.isFinite(youngModulus / ((1 + poissonRatio) * (1 - 2 * poissonRatio)))
  )
    throw new RangeError('invalid Poisson ratio or modulus');
  if (
    tolerance >= 1 ||
    !Number.isSafeInteger(maxDenseDofs) ||
    maxDenseDofs < 0 ||
    !Number.isSafeInteger(maxIterations) ||
    maxIterations < 1
  )
    throw new RangeError('invalid soft linear solver settings');
  return Object.freeze({
    model,
    youngModulus,
    poissonRatio,
    stiffnessDamping,
    elasticDampingRatio,
    deformationDamping,
    plasticYield,
    plasticCreep,
    plasticMax,
    maxDenseDofs,
    maxIterations,
    tolerance,
  });
}

/** Enable or replace the finite-element solve. False restores the original edge and cell springs. */
export function setSoftElasticity(s: SoftBody, value: SoftElasticity | false) {
  s.elasticity = elasticity(value, s.cells.length);
}

/** Results of the last coupled finite-element sweep. */
export interface SoftElasticReport {
  readonly body: number;
  readonly method: 'dense' | 'pcg';
  readonly freeDofs: number;
  readonly iterations: number;
  readonly relativeResidual: number;
  readonly converged: boolean;
  /** Elastic energy at the beginning of the step in J. */
  readonly energy: number;
}

interface Node {
  position: number[];
  velocity: Float64Array | number[];
  inverse: number;
}
function element(s: SoftBody, c: SoftCell, x: number[][], options: SoftElasticity) {
  const d = s.world.dims;
  const { youngModulus: E, poissonRatio: nu = 0.3 } = options,
    mu = (E * c.stiffnessScale) / (2 * (1 + nu)),
    lambda = (2 * mu * nu) / (1 - 2 * nu);
  const axes = Array.from({ length: d }, (_, i) => i);
  const V = c.restVolume;
  const G = cellGradient(s, c).map((a) => a.map((v) => v / V));
  const u = x.map((v) => sub(v, x[0]!));
  const F = axes.map((a) => axes.map((b) => u.reduce((sum, p, k) => sum + p[a]! * G[k]![b]!, 0)));
  if (options.model === 'neo-hookean') return { F, ...neoCell(F, G, V, mu, lambda) };
  const rotation = fit(F, d === 2)?.rotation;
  // Freeze the polar frame within each time step. Rotated shape gradients
  // give the isotropic material tangent without differentiating the spin.
  const g = G.map((v) =>
    rotation ? quaternionRotate(rotation, [v[0]!, v[1]!, v[2] ?? 0]).slice(0, d) : v
  );
  const H = axes.map((a) =>
    axes.map((b) => u.reduce((sum, p, k) => sum + p[a]! * g[k]![b]!, 0) - Number(a === b))
  );
  const strain = H.map((row, i) => row.map((v, j) => (v + H[j]![i]!) / 2));
  const trace = strain.reduce((sum, row, i) => sum + row[i]!, 0);
  const stress = strain.map((row, i) =>
    row.map((e, j) => 2 * mu * e + (i === j ? lambda * trace : 0))
  );
  const energy = 0.5 * V * dot(strain.flat(), stress.flat());
  const forces = g.map((a) => stress.map((row) => -V * dot(a, row)));
  const stiffness = (i: number, a: number, j: number, b: number) => {
    const p = g[i]!,
      q = g[j]!;
    return V * (lambda * p[a]! * q[b]! + mu * (p[b]! * q[a]! + (a === b ? dot(p, q) : 0)));
  };
  const R = axes.map((a) =>
    rotation
      ? quaternionRotate(rotation, [Number(a === 0), Number(a === 1), Number(a === 2)]).slice(0, d)
      : axes.map((b) => Number(a === b))
  );
  const firstPiola = stress.map((row) => R.map((column) => dot(row, column)));
  return { F, strain, stress, energy, forces, stiffness, firstPiola };
}

/** Elastic nodal forces, energy and first Piola stress. For the stable law, stress is Kirchhoff and strain is half the left Cauchy-Green increment. */
export function softCellResponse(s: SoftBody, index: number) {
  const c = s.cells[index];
  if (!s.elasticity || !Number.isInteger(index) || !c?.active)
    throw new RangeError('expected active elastic cell');
  const { forces, energy, strain, stress, firstPiola } = element(
    s,
    c,
    c.nodes.map((i) => Array.from(getPosition(s.world, s.particles[i]!))),
    s.elasticity
  );
  return { model: s.elasticity.model, forces, energy, strain, stress, firstPiola };
}

// Match the mean natural frequency of the mobile normal and shear
// strain components. Fixed nodes contribute no inverse mass.
function damping(c: SoftCell, s: SoftBody, nodes: Node[], m: Required<SoftElasticity>) {
  if (!m.elasticDampingRatio) return m.stiffnessDamping;
  const { youngModulus: E, poissonRatio: nu } = m;
  const mu = (E * c.stiffnessScale) / (2 * (1 + nu)),
    lambda = (2 * mu * nu) / (1 - 2 * nu);
  const gradient = cellGradient(s, c);
  const axes = gradient[0]!.map(
    (_, a) =>
      gradient.reduce((sum, g, j) => sum + g[a]! ** 2 * nodes[c.nodes[j]!]!.inverse, 0) /
      c.restVolume
  );
  let count = 0,
    total = 0;
  for (let i = 0; i < axes.length; i++)
    for (let j = 0; j <= i; j++) {
      const w = Math.sqrt(i === j ? (lambda + 2 * mu) * axes[i]! : mu * (axes[i]! + axes[j]!));
      if (w) {
        total += w;
        count++;
      }
    }
  return total ? (2 * m.elasticDampingRatio * count) / total : 0;
}

// Solve (M + h(h+beta)K) dv = h f - h(h+beta)K v for the
// free coordinates only. Prescribed velocities contribute to the RHS.
// Remove our last increment on re-entry to retain just the other
// constraints' changes. Repeated sweeps never reapply an elastic load.
export function elasticSweep(s: SoftBody, nodes: Node[], dt: number, body: number) {
  const material = s.elasticity;
  if (!material || !s.cells.some((c) => c.active)) return;
  const d = s.world.dims;
  const free: number[] = [],
    map = nodes.map((node, i) => {
      if (!node.inverse) return -1;
      free.push(i);
      return (free.length - 1) * d;
    });
  const n = free.length * d;
  if (!n) return;

  const matrix = new Triplets(n),
    force = new Float64Array(n);
  const masses = free.map((i) => 1 / nodes[i]!.inverse);
  for (const [j, m] of masses.entries())
    for (let a = 0; a < d; a++) matrix.add(j * d + a, j * d + a, m);
  const updates: (() => void)[] = [];
  let energy = 0;
  for (const c of s.cells) {
    if (!c.active) continue;
    if (!c.stiffnessScale) {
      updates.push(() => {
        c.stress = 0;
      });
      continue;
    }
    const factor = dt * (dt + damping(c, s, nodes, material));
    const state = element(
      s,
      c,
      c.nodes.map((i) => nodes[i]!.position),
      material
    );
    if (material.plasticYield && material.plasticCreep && material.plasticMax) {
      const change = trialFlow(c, state.F, dt, material);
      if (change) updates.push(change);
    }
    const { tearStrain, tearSmoothing } = s.material;
    if (tearStrain || c.stress) {
      // The FEM diagnostic measures tensile stretch at the start of a step.
      // It is independent of the edge impulse and force channel.
      const peak = tearStrain ? (svd(state.F).S[0] ?? 0) : 0;
      const stress = tearStrain ? Math.max(0, peak - 1) / (tearStrain * c.tearResistance) : 0;
      const filtered = tearSmoothing
        ? c.stress + (stress - c.stress) * -Math.expm1(-dt / tearSmoothing)
        : stress;
      updates.push(() => {
        c.stress = filtered;
      });
    }
    energy += state.energy;
    for (const [i, id] of c.nodes.entries()) {
      if (map[id]! < 0) continue;
      for (let a = 0; a < d; a++) {
        const row = map[id]! + a;
        force[row]! += dt * state.forces[i]![a]!;
        for (const [j, other] of c.nodes.entries())
          for (let b = 0; b < d; b++) {
            const value = factor * state.stiffness(i, a, j, b);
            if (map[other]! < 0) force[row]! -= value * nodes[other]!.velocity[b]!;
            else matrix.add(row, map[other]! + b, value);
          }
      }
    }
  }
  const A = matrix.finish(),
    direct = n <= material.maxDenseDofs ? choFactor(A.toDense()) : undefined;
  const damp = material.deformationDamping
    ? deformationFilter(
        s,
        nodes.map((n) => n.position),
        map,
        material.deformationDamping,
        dt
      )
    : undefined;
  const report = {
    body,
    method: direct ? ('dense' as const) : ('pcg' as const),
    freeDofs: n,
    iterations: 0,
    relativeResidual: 0,
    converged: true,
    energy,
  };
  const v = new Array<number>(n),
    previous = new Float64Array(n);
  const sweep = () => {
    for (const [i, id] of free.entries())
      for (let a = 0; a < d; a++) v[i * d + a] = nodes[id]!.velocity[a]! - previous[i * d + a]!;
    const Av = A.matvec(v);
    const rhs = Array.from(force, (f, i) => f - Av[i]! + masses[Math.floor(i / d)]! * v[i]!);
    const norm = Math.sqrt(dot(rhs, rhs));
    const result =
      norm === 0
        ? { x: rhs, iterations: 0 }
        : direct
          ? { x: choSolve(direct, rhs) as number[], iterations: 1 }
          : pcg(A, rhs, {
              preconditioner: 'jacobi',
              maxIter: material.maxIterations,
              tol: material.tolerance,
            });
    const { x } = result;
    const Ax = A.matvec(x);
    report.iterations = result.iterations;
    report.relativeResidual = norm
      ? Math.sqrt(rhs.reduce((r, z, i) => r + (z - Ax[i]!) ** 2, 0)) / norm
      : 0;
    if (!Number.isFinite(report.relativeResidual))
      throw new RangeError('nonfinite elastic impulse');
    report.converged = report.relativeResidual <= material.tolerance;
    const output = damp ? v.map((z, i) => z + x[i]!) : undefined;
    if (output) damp!(output);
    for (const [i, id] of free.entries())
      for (let a = 0; a < d; a++) {
        const k = i * d + a;
        nodes[id]!.velocity[a] = output ? output[k]! : v[k]! + x[k]!;
        previous[k] = output ? output[k]! - v[k]! : x[k]!;
      }
  };
  return { sweep, report, updates };
}
