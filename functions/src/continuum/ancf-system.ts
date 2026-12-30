/** Consistent inertia, constrained coordinates and implicit integration for
 * absolute nodal coordinate elements with translational and gradient DOFs. */
import type { CsrMatrix } from '@danielsimonjr/mathts-functions';
import { readValue } from '../world/validate';
import { fields, finite, scalar, vector } from './common';
import { solveNonlinear, type TrialRate } from './nonlinear';
import { Triplets } from './sparse-solver';
import { solveSparseLU } from './sparse-lu';
import { denseTangent, type SpatialAdd, type SparseSpatialSolverOptions } from './spatial-linear';
import type { SolidSolverOptions } from './solid';
import type { Structure } from './structure';
const xyz = [0, 1, 2];

interface GeneralizedNode {
  readonly mass?: number;
  readonly velocity?: readonly number[];
  readonly prescribed?: readonly number[];
  readonly load?: readonly number[];
  readonly fixed?: readonly boolean[];
}
interface AbsoluteModel extends Omit<Structure, 'type' | 'stiffness' | 'elements'> {
  readonly previousLoad: Float64Array;
  readonly prescribed: Float64Array;
  readonly massMatrix: CsrMatrix;
}
type Assembly<T> = (
  model: T,
  u: Float64Array,
  add: SpatialAdd,
  rate?: TrialRate
) => { internal: Float64Array; strainEnergy: number };
/** Prescribed or inertial spherical probes. Their three rotation coordinates
 * integrate spatial spin and carry no orientation-dependent properties. */
export interface AbsoluteSphere {
  readonly center: number[];
  readonly mass: number;
  readonly inertia: number;
  readonly velocity: number[];
  readonly fixed: boolean[];
  readonly load: number[];
  readonly prescribed: number[];
}
export function absoluteNodes(
  options: {
    readonly nodes: readonly GeneralizedNode[];
    readonly gravity?: readonly number[];
    readonly damping?: number;
  },
  keys: readonly string[],
  kind: 'beam' | 'shell' | 'brick',
  spheres: readonly AbsoluteSphere[] = []
) {
  const { nodes } = options;
  const dofsPerNode = 3 * keys.length;
  const block = (name: string, x: unknown) =>
    readValue(name, x, { components: dofsPerNode, rule: 'finite' });
  const gravity = options.gravity === undefined ? [0, 0, 0] : vector('gravity', options.gravity);
  const damping =
    options.damping === undefined ? 0 : scalar('damping', options.damping, 'nonNegative');
  const baseSize = dofsPerNode * nodes.length;
  const n = baseSize + 6 * spheres.length;
  const rest = new Float64Array(n),
    velocity = new Float64Array(n),
    prescribed = new Float64Array(n),
    load = new Float64Array(n);
  const free: number[] = [];
  const matrix = new Triplets(n);
  let totalMass = 0;
  for (const [i, node] of nodes.entries()) {
    fields('ANCF ' + kind + ' node', node, [
      ...keys,
      'fixed',
      'prescribed',
      'load',
      'velocity',
      'mass',
    ]);
    const base = dofsPerNode * i;
    for (const [j, key] of keys.entries())
      rest.set(vector(key, (node as Record<string, unknown>)[key]), base + 3 * j);
    if (
      node.fixed !== undefined &&
      (!Array.isArray(node.fixed) ||
        node.fixed.length !== dofsPerNode ||
        !Array.from(node.fixed).every((v) => typeof v === 'boolean'))
    )
      throw new TypeError('Expected ' + dofsPerNode + ' ANCF ' + kind + ' restraints');
    if (node.velocity !== undefined) velocity.set(block('velocity', node.velocity), base);
    if (node.load !== undefined) load.set(block('load', node.load), base);
    if (node.prescribed !== undefined) prescribed.set(block('prescribed', node.prescribed), base);
    for (let k = 0; k < dofsPerNode; k++)
      if (!node.fixed?.[k]) {
        if (prescribed[base + k])
          throw new RangeError('Motion requires fixed ANCF ' + kind + ' coordinates');
        free.push(base + k);
      }
    if (node.mass !== undefined) {
      const mass = scalar('point mass', node.mass, 'nonNegative');
      totalMass += mass;
      for (const k of xyz) {
        matrix.add(base + k, base + k, mass);
        load[base + k]! += mass * gravity[k]!;
      }
    }
  }
  for (const [i, p] of spheres.entries()) {
    const base = baseSize + 6 * i;
    rest.set(p.center, base);
    load.set(p.load, base);
    prescribed.set(p.prescribed, base);
    velocity.set(p.velocity, base);
    totalMass += p.mass;
    for (let k = 0; k < 6; k++) {
      if (!p.fixed[k]) {
        if (p.prescribed[k]) throw new RangeError('Motion requires fixed sphere coordinates');
        free.push(base + k);
      }
      const m = k < 3 ? p.mass : p.inertia;
      matrix.add(base + k, base + k, m);
      if (k < 3) load[base + k]! += m * gravity[k]!;
    }
  }
  function addMass(
    dofs: readonly number[],
    inertia: { total: number; mass: number[][]; gravity: number[] }
  ) {
    totalMass += scalar('element mass', inertia.total);
    for (let i = 0; i < inertia.gravity.length; i++)
      for (const k of xyz) {
        const row = dofs[3 * i + k]!;
        load[row]! += inertia.gravity[i]! * gravity[k]!;
        for (let j = 0; j < inertia.gravity.length; j++)
          matrix.add(row, dofs[3 * j + k]!, inertia.mass[i]![j]!);
      }
  }
  function finish() {
    const massMatrix = matrix.finish(),
      mass = Float64Array.from({ length: n }, (_, i) => massMatrix.get(i, i));
    if (mass.some((x, i) => i < baseSize && !(x > 0)))
      throw new RangeError('Every ANCF ' + kind + ' node must belong to an element');
    return {
      rest,
      displacement: new Float64Array(n),
      velocity,
      reaction: new Float64Array(n),
      load: finite(load),
      free,
      prescribed,
      previousLoad: new Float64Array(n),
      massMatrix,
      mass,
      totalMass: scalar('total mass', totalMass),
      damping,
      time: 0,
    };
  }
  return { rest, addMass, finish };
}

/** Optional distributed loads modify the residual and use the same
 * committed fraction for all trials of a continuation increment. */
type SurfaceAssembly = (
  u: Float64Array,
  internal: Float64Array,
  add: SpatialAdd,
  fraction: number
) => ((to: Float64Array) => number) | undefined;

type ContactAssembly = (
  u: Float64Array,
  prior: Float64Array,
  internal: Float64Array,
  add: SpatialAdd,
  rate?: TrialRate
) => number;
export function solveAbsolute<T extends AbsoluteModel>(
  s: T,
  assemble: Assembly<T>,
  options: SolidSolverOptions,
  dt?: number,
  loads?: SurfaceAssembly,
  contact?: ContactAssembly
) {
  finite(s.load);
  finite(s.previousLoad);
  const { report } = solveNonlinear(
    s,
    {
      initial: { step: 0, u: s.displacement },
      previousLoad: s.previousLoad,
      prescribed: s.prescribed,
      rateDependent: true,
      massPerDof: true,
      evaluate(u, prior, rate) {
        const matrix = denseTangent(s.rest.length);
        const result = assemble(s, u, matrix.add, rate);
        const pressureEnergy = contact?.(u, prior.u, result.internal, matrix.add, rate) ?? 0;
        const followerWork = loads?.(
          u,
          result.internal,
          matrix.add,
          rate ? 1 : (prior.step + 1) / (options.steps ?? 1)
        );
        return {
          internal: result.internal,
          history: { step: prior.step + 1, u },
          ...(followerWork && { followerWork }),
          tangent: matrix.finish(),
          ...(rate ? {} : { strainEnergy: result.strainEnergy + pressureEnergy }),
        };
      },
    },
    options,
    dt
  );
  s.previousLoad.set(s.load);
  return report;
}
export function solveSparseAbsolute<T extends AbsoluteModel>(
  s: T,
  assemble: Assembly<T>,
  options: SparseSpatialSolverOptions,
  dt?: number,
  loads?: SurfaceAssembly,
  contact?: ContactAssembly
) {
  finite(s.load);
  finite(s.previousLoad);
  const { report } = solveSparseLU(
    s,
    { step: 0, u: s.displacement },
    (u, prior, add, rate) => {
      const result = assemble(s, u, add, rate);
      const pressureEnergy = contact?.(u, prior.u, result.internal, add, rate) ?? 0;
      const followerWork = loads?.(
        u,
        result.internal,
        add,
        rate ? 1 : (prior.step + 1) / (options.steps ?? 1)
      );
      return {
        internal: result.internal,
        elements: { step: prior.step + 1, u },
        ...(followerWork && { followerWork }),
        ...(rate ? {} : { staticPotential: result.strainEnergy + pressureEnergy }),
      };
    },
    options,
    dt,
    true,
    true
  );
  s.previousLoad.set(s.load);
  return report;
}
