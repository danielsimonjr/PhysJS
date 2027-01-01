import { checkShellSurfaces, commitShellSurfaces } from './ancf-shell-surface';
import {
  stepAncfShell,
  stepSparseAncfShell,
  type AncfShell,
  type SparseAncfShell,
} from './ancf-shell';
import { checkTriangleTargets, commitTriangleTargets } from './triangle-boundary';
import {
  stepTriangleShell,
  stepSparseTriangleShell,
  type TriangleShell,
  type SparseTriangleShell,
} from './triangle-shell';
import { stepAncfBeam, stepSparseAncfBeam, type AncfBeam, type SparseAncfBeam } from './ancf-beam';
import {
  stepAncfCable,
  stepSparseAncfCable,
  type AncfCable,
  type SparseAncfCable,
} from './ancf-cable';
import { framePath } from './ancf-cable-frame';
import { adaptiveSpatial, isSpatial, type AdaptiveSpatialModel } from './adaptive-spatial';
import type { SparseSpatialSolverOptions } from './spatial-linear';
import { fields, finite, scalar } from './common';
import { InvalidDeformation, NewtonFailure } from './nonlinear';
import {
  stepPlanarBeam,
  stepSparsePlanarBeam,
  type PlanarBeam,
  type SparsePlanarBeam,
} from './planar-beam';
import {
  stepFinitePlastic,
  stepSparseFinitePlastic,
  type FinitePlastic,
  type FinitePlasticPointHistory,
  type SparseFinitePlastic,
} from './finite-plastic';
import {
  stepPlastic,
  stepSparsePlastic,
  type Plastic,
  type SparsePlastic,
  type TetraPlasticHistory,
  type HexaPlasticHistory,
} from './plastic';
import {
  stepSolid,
  stepSparseSolid,
  type Solid,
  type SparseSolid,
  type SparseSolidSolverOptions,
} from './solid';
import { SparseSolveError } from './sparse-solver';

/** Model that supports adaptive time steps. */
export type AdaptiveModel = AdaptiveSpatialModel | VectorModel;
type VectorModel =
  | TriangleShell
  | SparseTriangleShell
  | AncfShell
  | SparseAncfShell
  | AncfBeam
  | SparseAncfBeam
  | AncfCable
  | SparseAncfCable
  | Solid
  | SparseSolid
  | Plastic
  | SparsePlastic
  | FinitePlastic
  | SparseFinitePlastic
  | PlanarBeam
  | SparsePlanarBeam;
/** Integration method for an adaptive step. */
export type AdaptiveMethod = 'sdirk2' | 'backward-euler';

/** Error and step controls for adaptive integration. */
export interface AdaptiveStepOptions {
  /** Elastic models default to SDIRK2. Plasticity, cohesive damage and swept shell contact require backward Euler. */
  readonly method?: AdaptiveMethod;
  /** Proposed macro step and limits in seconds. */
  readonly initialStep?: number;
  readonly minStep?: number;
  readonly maxStep?: number;
  /** Maximum number of accepted and rejected macro steps together. */
  readonly maxAttempts?: number;
  /** Dimensionless local error tolerance. Defaults to 1e-3. */
  readonly relativeTolerance?: number;
  /** Absolute floors in m or rad, m/s or rad/s, and dimensionless plastic strain. */
  readonly displacementTolerance?: number;
  readonly velocityTolerance?: number;
  /** Plastic strains and non-associated deviatoric work divided by the initial yield stress. */
  readonly strainTolerance?: number;
  /** Spatial rotation geodesic and angular speed floors in rad and rad/s. */
  readonly rotationTolerance?: number;
  readonly angularVelocityTolerance?: number;
  /** Cohesive peak opening in m and dimensionless damage. */
  readonly separationTolerance?: number;
  readonly damageTolerance?: number;
  /** Absolute floor in J for shell contact stored energy and losses. */
  readonly contactEnergyTolerance?: number;
  /** Force equilibrium within each implicit stage. */
  readonly newton?: Omit<SparseSolidSolverOptions, 'steps'> &
    Omit<SparseSpatialSolverOptions, 'steps'>;
}

/** Outcome of an adaptive integration step. */
export interface AdaptiveStepReport {
  method: AdaptiveMethod;
  reason: 'completed' | 'minimum-step' | 'attempt-limit' | 'no-progress';
  accepted: number;
  rejected: number;
  /** Rejections caused by failed implicit solves or excessive angular increments, included in rejected. */
  solverFailures: number;
  /** Implicit stage solves attempted, including discarded trials. */
  solves: number;
  /** Interval covered by accepted trials in seconds, even when the call rolls back. */
  elapsed: number;
  minAcceptedStep: number;
  maxAcceptedStep: number;
  /** Largest accepted scaled local error. */
  maxError: number;
  /** Most recent trial error, or infinity if an implicit solve failed. */
  lastError: number;
  /** Proposed next macro step in seconds. */
  nextStep: number;
}

/** Failure to satisfy the adaptive step controls. */
export class AdaptiveStepError extends RangeError {
  constructor(
    readonly report: AdaptiveStepReport,
    cause?: unknown
  ) {
    super(
      `Adaptive step failed (${report.reason}) after ${report.accepted} accepted and ${report.rejected} rejected steps`,
      { cause }
    );
    this.name = 'AdaptiveStepError';
  }
}

function smallPlastic(s: AdaptiveModel): s is Plastic | SparsePlastic {
  return s.type === 'plastic' || s.type === 'sparse-plastic';
}
function finitePlastic(s: AdaptiveModel): s is FinitePlastic | SparseFinitePlastic {
  return s.type === 'finite-plastic' || s.type === 'sparse-finite-plastic';
}
function plasticModel(
  s: AdaptiveModel
): s is Plastic | SparsePlastic | FinitePlastic | SparseFinitePlastic {
  return smallPlastic(s) || finitePlastic(s);
}

// Geometry and material data are shared. The plastic driver replaces history
// with a fresh array on convergence and never writes through to earlier entries.
function fork(s: VectorModel): VectorModel {
  const motion = {
    displacement: s.displacement.slice(),
    velocity: s.velocity.slice(),
    reaction: s.reaction.slice(),
  };
  if (s.type === 'solid' || s.type === 'sparse-solid') return { ...s, ...motion };
  if (s.type === 'ancf-shell' || s.type === 'sparse-ancf-shell')
    return {
      ...s,
      ...motion,
      prescribed: s.prescribed.slice(),
      previousLoad: s.previousLoad.slice(),
      previousFollowerPressure: s.previousFollowerPressure.slice(),
      previousSurfaceScale: s.previousSurfaceScale.slice(),
    };
  if (s.type === 'triangle-shell' || s.type === 'sparse-triangle-shell')
    return {
      ...s,
      ...motion,
      prescribed: s.prescribed.slice(),
      previousLoad: s.previousLoad.slice(),
      slopeAngle: s.slopeAngle.slice(),
      previousSlopeAngle: s.previousSlopeAngle.slice(),
      previousEdgeScale: s.previousEdgeScale.slice(),
      previousFollowerPressure: s.previousFollowerPressure.slice(),
    };
  return {
    ...s,
    ...motion,
    prescribed: s.prescribed.slice(),
    previousLoad: s.previousLoad.slice(),
  };
}

interface Tolerances {
  relative: number;
  displacement: number;
  velocity: number;
  strain: number;
}

// A componentwise maximum avoids diluting a local yielding event in a large mesh.
function difference(coarse: VectorModel, fine: VectorModel, tol: Tolerances): number {
  let error = 0;
  function measure(a: number, b: number, absolute: number) {
    const scale = absolute + tol.relative * Math.max(Math.abs(a), Math.abs(b));
    error = Math.max(error, Math.abs(a - b) / scale);
  }
  for (const i of fine.free) {
    measure(coarse.displacement[i]!, fine.displacement[i]!, tol.displacement);
    measure(coarse.velocity[i]!, fine.velocity[i]!, tol.velocity);
  }
  function site(
    a: TetraPlasticHistory | HexaPlasticHistory | FinitePlasticPointHistory,
    b: TetraPlasticHistory | HexaPlasticHistory | FinitePlasticPointHistory,
    initial: number
  ) {
    measure(a.equivalentPlasticStrain, b.equivalentPlasticStrain, tol.strain);
    // Normalize the work density by the initial yield stress for a strain-scale error.
    if (a.deviatoricPlasticWork !== undefined && b.deviatoricPlasticWork !== undefined)
      measure(a.deviatoricPlasticWork / initial, b.deviatoricPlasticWork / initial, tol.strain);
    if (a.capPlasticStrain !== undefined && b.capPlasticStrain !== undefined)
      measure(a.capPlasticStrain, b.capPlasticStrain, tol.strain);
    if (a.capPlasticWork !== undefined && b.capPlasticWork !== undefined)
      measure(a.capPlasticWork / initial, b.capPlasticWork / initial, tol.strain);
    if (a.tensionPlasticStrain !== undefined && b.tensionPlasticStrain !== undefined)
      measure(a.tensionPlasticStrain, b.tensionPlasticStrain, tol.strain);
    if ('inversePlasticMetric' in a && 'inversePlasticMetric' in b) {
      for (let j = 0; j < 3; j++)
        for (let k = 0; k <= j; k++) {
          // Scale relative to the stress-free identity, not the unit diagonal.
          const identity = Number(j === k);
          measure(
            a.inversePlasticMetric[j]![k]! - identity,
            b.inversePlasticMetric[j]![k]! - identity,
            tol.strain
          );
        }
    } else if ('plasticStrain' in a && 'plasticStrain' in b) {
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 3; k++)
          measure(a.plasticStrain[j]![k]!, b.plasticStrain[j]![k]!, tol.strain);
    }
  }
  if (plasticModel(fine) && plasticModel(coarse)) {
    for (const [i, a] of fine.history.entries()) {
      const b = coarse.history[i]!;
      if ('type' in a && a.type === 'truss') {
        if ('type' in b && b.type === 'truss') {
          measure(a.equivalentPlasticStrain, b.equivalentPlasticStrain, tol.strain);
          measure(a.plasticStrain, b.plasticStrain, tol.strain);
        }
      } else if (!('type' in b) || b.type !== 'truss') {
        const initial = fine.materials[i]!.yieldStress;
        site(a, b, initial);
        a.points?.forEach((point, j) => site(point, b.points![j]!, initial));
      }
    }
  }
  return error;
}

const gamma = 1 - 1 / Math.SQRT2;

/** Adapt the time step of a nonlinear structure using step doubling. The
 * complete requested interval commits atomically, including plastic flow and cohesive damage. */
export function stepAdaptive(
  s: AdaptiveModel,
  dt: number,
  options: AdaptiveStepOptions = {}
): AdaptiveStepReport {
  if (
    !isSpatial(s) &&
    s.type !== 'triangle-shell' &&
    s.type !== 'sparse-triangle-shell' &&
    s.type !== 'solid' &&
    s.type !== 'sparse-solid' &&
    s.type !== 'ancf-shell' &&
    s.type !== 'sparse-ancf-shell' &&
    s.type !== 'ancf-beam' &&
    s.type !== 'sparse-ancf-beam' &&
    s.type !== 'ancf-cable' &&
    s.type !== 'sparse-ancf-cable' &&
    s.type !== 'planar-beam' &&
    s.type !== 'sparse-planar-beam' &&
    !plasticModel(s)
  )
    throw new TypeError(
      'Expected a solid, beam, ANCF cable, ANCF shell, triangle shell, spatial shell or plastic model'
    );
  scalar('dt', dt);
  const end = scalar('time', s.time + dt);
  if (end <= s.time) throw new RangeError('Time interval below clock resolution');
  fields('adaptive solver', options, [
    'method',
    'initialStep',
    'minStep',
    'maxStep',
    'maxAttempts',
    'relativeTolerance',
    'displacementTolerance',
    'velocityTolerance',
    'strainTolerance',
    ...(isSpatial(s)
      ? [
          'rotationTolerance',
          'angularVelocityTolerance',
          'separationTolerance',
          'damageTolerance',
          'contactEnergyTolerance',
        ]
      : []),
    'newton',
  ]);
  if (options.contactEnergyTolerance !== undefined)
    scalar('contactEnergyTolerance', options.contactEnergyTolerance);
  const cableContact =
    (s.type === 'ancf-cable' || s.type === 'sparse-ancf-cable') &&
    (s.sphereContact || s.selfContact) &&
    s;
  if (
    cableContact &&
    (cableContact.sphereContact?.shearStiffness || cableContact.selfContact?.shearStiffness)
  )
    throw new RangeError('One-step cable shear requires fixed time steps');
  const shellContact =
    (s.type === 'ancf-shell' || s.type === 'sparse-ancf-shell') && s.sphereContact;
  if (shellContact && shellContact.shearStiffness)
    throw new RangeError('One-step shell shear requires fixed time steps');
  const spatialPlastic = isSpatial(s) && s.plasticHistory.length > 0;
  const selfContact = isSpatial(s) && 'interfaces' in s && !!(s.selfContact || s.sphereContact);
  const cohesive = isSpatial(s) && 'interfaces' in s && s.interfaces.length > 0;
  const {
    method = plasticModel(s) ||
    spatialPlastic ||
    cohesive ||
    selfContact ||
    cableContact ||
    shellContact
      ? 'backward-euler'
      : 'sdirk2',
    maxStep = dt,
    minStep = Math.min(dt, maxStep) * 2 ** -24,
    initialStep = Math.min(dt, maxStep),
    maxAttempts = 10000,
    relativeTolerance = 1e-3,
    displacementTolerance = 1e-7,
    velocityTolerance = 1e-6,
    strainTolerance = 1e-8,
    newton = {},
  } = options;
  if (method !== 'sdirk2' && method !== 'backward-euler')
    throw new RangeError('Unknown adaptive method');
  if (method === 'sdirk2' && (plasticModel(s) || spatialPlastic))
    throw new RangeError('Plastic history requires backward Euler');
  if (method === 'sdirk2' && (selfContact || cableContact || shellContact))
    throw new RangeError(
      cableContact
        ? 'Swept cable contact requires backward Euler'
        : 'Swept shell contact requires backward Euler'
    );
  if (method === 'sdirk2' && cohesive)
    throw new RangeError('Cohesive history requires backward Euler');
  const sparse =
    s.type === 'sparse-triangle-shell' ||
    s.type === 'sparse-ancf-shell' ||
    s.type === 'sparse-ancf-beam' ||
    s.type === 'sparse-ancf-cable' ||
    s.type === 'sparse-planar-beam' ||
    s.type === 'sparse-spatial-beam' ||
    s.type === 'sparse-spatial-shell' ||
    s.type === 'sparse-solid' ||
    s.type === 'sparse-plastic' ||
    s.type === 'sparse-finite-plastic';
  fields('newton', newton, [
    'maxIterations',
    'relativeTolerance',
    'absoluteTolerance',
    ...(sparse ? ['linear'] : []),
  ]);
  scalar('minStep', minStep);
  scalar('maxStep', maxStep);
  scalar('initialStep', initialStep);
  if (minStep > maxStep) throw new RangeError('minStep exceeds maxStep');
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts <= 0)
    throw new RangeError('Invalid maxAttempts');
  scalar('relativeTolerance', relativeTolerance, 'nonNegative');
  if (relativeTolerance >= 1) throw new RangeError('Expected relativeTolerance < 1');
  const tol = {
    relative: relativeTolerance,
    displacement: scalar('displacementTolerance', displacementTolerance),
    velocity: scalar('velocityTolerance', velocityTolerance),
    strain: scalar('strainTolerance', strainTolerance),
  };
  finite(s.displacement);
  finite(s.velocity);
  finite(s.load);
  if (s.type === 'triangle-shell' || s.type === 'sparse-triangle-shell') checkTriangleTargets(s);
  if (s.type === 'ancf-shell' || s.type === 'sparse-ancf-shell') checkShellSurfaces(s);
  const fixed: number[] = [];
  const spatial = isSpatial(s) ? adaptiveSpatial(s, dt, method, options, tol, gamma) : undefined;
  if (!isSpatial(s) && 'prescribed' in s) {
    finite(s.prescribed);
    const free = new Set(s.free);
    for (let i = 0; i < s.displacement.length; i++) {
      if (!free.has(i)) fixed.push(i);
      else if (s.prescribed[i] !== 0)
        throw new RangeError('Prescribed displacement requires a fixed axis');
    }
  }
  const clamp = (h: number) => Math.min(maxStep, Math.max(minStep, h));
  const report: AdaptiveStepReport = {
    method,
    reason: 'completed',
    accepted: 0,
    rejected: 0,
    solverFailures: 0,
    solves: 0,
    elapsed: 0,
    minAcceptedStep: 0,
    maxAcceptedStep: 0,
    maxError: 0,
    lastError: 0,
    nextStep: clamp(initialStep),
  };

  // Every trial follows the same linear support path over the entire call.
  function stage(work: VectorModel, h: number, target: number) {
    if (
      (work.type === 'ancf-cable' || work.type === 'sparse-ancf-cable') &&
      (s.type === 'ancf-cable' || s.type === 'sparse-ancf-cable') &&
      s.frames?.length
    )
      work.frames = framePath(s, target / dt);
    if ('prescribed' in work && 'prescribed' in s) {
      const fraction = target / dt;
      for (const i of fixed)
        work.prescribed[i] = (1 - fraction) * s.displacement[i]! + fraction * s.prescribed[i]!;
    }
    if (
      (work.type === 'triangle-shell' || work.type === 'sparse-triangle-shell') &&
      (s.type === 'triangle-shell' || s.type === 'sparse-triangle-shell')
    ) {
      const fraction = target / dt;
      for (const i of work.slopeAngle.keys())
        work.slopeAngle[i] =
          (1 - fraction) * s.previousSlopeAngle[i]! + fraction * s.slopeAngle[i]!;
    }
    report.solves++;
    if (work.type === 'solid') stepSolid(work, h, newton);
    else if (work.type === 'sparse-solid') stepSparseSolid(work, h, newton);
    else if (work.type === 'sparse-plastic') stepSparsePlastic(work, h, newton);
    else if (work.type === 'finite-plastic') stepFinitePlastic(work, h, newton);
    else if (work.type === 'sparse-finite-plastic') stepSparseFinitePlastic(work, h, newton);
    else if (work.type === 'plastic') stepPlastic(work, h, newton);
    else if (work.type === 'triangle-shell') stepTriangleShell(work, h, newton);
    else if (work.type === 'sparse-triangle-shell') stepSparseTriangleShell(work, h, newton);
    else if (work.type === 'ancf-shell') stepAncfShell(work, h, newton);
    else if (work.type === 'sparse-ancf-shell') stepSparseAncfShell(work, h, newton);
    else if (work.type === 'ancf-beam') stepAncfBeam(work, h, newton);
    else if (work.type === 'sparse-ancf-beam') stepSparseAncfBeam(work, h, newton);
    else if (work.type === 'ancf-cable') stepAncfCable(work, h, newton);
    else if (work.type === 'sparse-ancf-cable') stepSparseAncfCable(work, h, newton);
    else if (work.type === 'sparse-planar-beam') stepSparsePlanarBeam(work, h, newton);
    else stepPlanarBeam(work, h, newton);
  }

  function integrate(start: AdaptiveModel, h: number, target: number) {
    if (isSpatial(start)) return spatial!.integrate(start, h, target, report);
    const work = fork(start);
    if (method === 'backward-euler') {
      stage(work, h, target);
    } else {
      // Alexander SDIRK2. Both diagonal stages are backward Euler solves
      // of duration γh. Stage two starts at y_n + (1−γ) h f(Y_1).
      const diagonal = gamma * h;
      stage(work, diagonal, target - (1 - gamma) * h);
      const ratio = (1 - gamma) / gamma;
      for (const i of start.free) {
        const u = start.displacement[i]!,
          v = start.velocity[i]!;
        work.displacement[i] = u + ratio * (work.displacement[i]! - u);
        work.velocity[i] = v + ratio * (work.velocity[i]! - v);
      }
      // The ramp imposes a constant physical velocity. Its first stage
      // may include an initial jump though, so the extrapolated *base*
      // must include that jump at the same ratio as the free velocities.
      // Otherwise M_fc changes the free momentum at the second stage.
      for (const i of fixed) {
        const u = start.displacement[i]!;
        work.displacement[i] = u + ratio * (work.displacement[i]! - u);
        if ('massMatrix' in work && work.massMatrix) {
          const v = start.velocity[i]!;
          work.velocity[i] = v + ratio * (work.velocity[i]! - v);
        }
      }
      stage(work, diagonal, target);
    }
    work.time = start.time + h;
    return work;
  }

  const order = method === 'sdirk2' ? 2 : 1;
  let accepted = s;
  let correction = 0;
  function fail(reason: AdaptiveStepReport['reason'], cause?: unknown): never {
    report.reason = reason;
    throw new AdaptiveStepError(report, cause);
  }
  while (report.elapsed < dt) {
    if (report.accepted + report.rejected >= maxAttempts) fail('attempt-limit');
    const remaining = dt - report.elapsed;
    const h = Math.min(report.nextStep, remaining);
    // Compensate accepted time sums and absorb a roundoff-sized final gap.
    // Otherwise ten nominal 0.1 s steps can trigger a singular 1e−16 s solve.
    const increment = h - correction;
    const sum = report.elapsed + increment;
    const target = dt - sum <= 4 * Number.EPSILON * dt ? dt : sum;
    if (target <= report.elapsed || (gamma * h) / 2 === 0) fail('no-progress');
    let fine: AdaptiveModel | undefined;
    let error = Infinity;
    let failure: unknown;
    try {
      const coarse = integrate(accepted, h, target);
      const mid = integrate(accepted, h / 2, report.elapsed + h / 2);
      fine = integrate(mid, h / 2, target);
      if (isSpatial(coarse) && isSpatial(fine) && isSpatial(accepted) && isSpatial(mid))
        error = spatial!.difference(coarse, fine, accepted, mid);
      else if (!isSpatial(coarse) && !isSpatial(fine)) error = difference(coarse, fine, tol);
      else throw new TypeError('Inconsistent adaptive model');
      error /= 2 ** order - 1;
    } catch (cause) {
      if (!(
        cause instanceof NewtonFailure ||
        cause instanceof InvalidDeformation ||
        cause instanceof SparseSolveError
      ))
        throw cause;
      report.solverFailures++;
      failure = cause;
    }
    report.lastError = error;
    if (fine && error <= 1) {
      accepted = fine;
      correction = sum - report.elapsed - increment;
      report.elapsed = target;
      report.accepted++;
      report.minAcceptedStep = Math.min(report.minAcceptedStep || h, h);
      report.maxAcceptedStep = Math.max(report.maxAcceptedStep, h);
      report.maxError = Math.max(report.maxError, error);
    } else {
      report.rejected++;
      if (h <= minStep) fail('minimum-step', failure);
    }
    const factor = failure ? 0.5 : Math.min(3, Math.max(0.1, 0.9 * error ** (-1 / (order + 1))));
    report.nextStep = clamp(h * factor);
  }
  s.displacement.set(accepted.displacement);
  s.velocity.set(accepted.velocity);
  s.reaction.set(accepted.reaction);
  if ('previousLoad' in s && 'previousLoad' in accepted) s.previousLoad.set(accepted.previousLoad);
  if (s.type === 'triangle-shell' || s.type === 'sparse-triangle-shell') commitTriangleTargets(s);
  if (s.type === 'ancf-shell' || s.type === 'sparse-ancf-shell') commitShellSurfaces(s);
  if (smallPlastic(s) && smallPlastic(accepted)) s.history = accepted.history;
  if (finitePlastic(s) && finitePlastic(accepted)) s.history = accepted.history;
  if (
    (s.type === 'ancf-cable' || s.type === 'sparse-ancf-cable') &&
    (accepted.type === 'ancf-cable' || accepted.type === 'sparse-ancf-cable')
  ) {
    if (accepted.sphereContact) {
      s.sphereContact = accepted.sphereContact;
      s.lastContact = accepted.lastContact!;
    }
    if (accepted.lastSelfContact) s.lastSelfContact = accepted.lastSelfContact;
  }
  if (isSpatial(accepted)) spatial!.commit(accepted);
  s.time = end;
  return report;
}
