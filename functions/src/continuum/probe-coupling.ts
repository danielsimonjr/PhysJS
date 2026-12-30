/** Relaxed force iteration shared by finite-element probe bindings. */
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { sub, length } from '../collision/vector';
import { applyForce, applyTorque } from '../dynamics/loads';
import { getBodyType, isBodyEnabled } from '../world/bodies';
import { snapshot, restore } from '../world/snapshot';
import { step } from '../world/step';
import { fields, scalar } from './common';
import type { ShellBodyLoad, ShellCouplingOptions, ShellCouplingReport } from './shell-coupling';

/** A force iteration or excessive angular increment may recover on a smaller step. */
export class ProbeCouplingFailure extends RangeError {}

/** Recreate the unconsumed rigid and structural states for every trial.
 * Commit the matching states only when all dynamic body loads agree. */
export function coupleProbes(
  kind: 'shell' | 'cable',
  world: World,
  bindings: readonly { readonly body: BodyHandle }[],
  dt: number,
  options: Omit<ShellCouplingOptions, 'newton'>,
  trial: (w: World, active: Set<BodyHandle>, byBody: Map<BodyHandle, ShellBodyLoad>) => () => void,
  advance: typeof step = step
): ShellCouplingReport {
  fields(kind + ' coupling', options, [
    'maxIterations',
    'relativeTolerance',
    'forceTolerance',
    'torqueTolerance',
    'relaxation',
    'newton',
  ]);
  const {
    maxIterations = 24,
    relativeTolerance = 1e-7,
    forceTolerance = 1e-7,
    torqueTolerance = 1e-8,
    relaxation = 1,
  } = options;
  scalar('dt', dt);
  if (
    !Number.isSafeInteger(maxIterations) ||
    maxIterations <= 0 ||
    scalar('relaxation', relaxation) > 1 ||
    scalar('relativeTolerance', relativeTolerance, 'nonNegative') >= 1
  )
    throw new RangeError('Invalid ' + kind + ' coupling iteration controls');
  scalar('forceTolerance', forceTolerance);
  scalar('torqueTolerance', torqueTolerance);
  const bodies = [...new Set(bindings.map((b) => b.body))];
  const active = new Set(bodies.filter((body) => isBodyEnabled(world, body)));
  const dynamic = new Set(
    bodies.filter((body) => active.has(body) && getBodyType(world, body) === 'dynamic')
  );
  const zero = () => bodies.map((body) => ({ body, force: [0, 0, 0], torque: [0, 0, 0] }));
  const guess = zero();
  for (let iteration = 1; iteration <= maxIterations; iteration++) {
    // Start every pass with the same unconsumed loads, support targets
    // and histories. Never integrate an unsuccessful iterate forward.
    const w = structuredClone(world);
    for (const { body, force, torque } of guess)
      if (dynamic.has(body)) {
        if (force.some(Boolean)) applyForce(w, body, force);
        if (torque.some(Boolean)) applyTorque(w, body, torque);
      }
    advance(w, dt);

    const loads = zero();
    const commit = trial(w, active, new Map(loads.map((load) => [load.body, load])));
    for (const { force, torque } of loads)
      if (![...force, ...torque].every(Number.isFinite))
        throw new RangeError('Non-finite ' + kind + ' body load');
    let forceResidual = 0,
      torqueResidual = 0,
      converged = true;
    for (const [i, load] of loads.entries())
      if (dynamic.has(load.body)) {
        for (const key of ['force', 'torque'] as const) {
          const old = guess[i]![key],
            value = load[key],
            residual = length(sub(value, old));
          const tolerance = key === 'force' ? forceTolerance : torqueTolerance;
          if (key === 'force') forceResidual = Math.max(forceResidual, residual);
          else torqueResidual = Math.max(torqueResidual, residual);
          if (residual > tolerance + relativeTolerance * Math.max(length(value), length(old)))
            converged = false;
          for (let k = 0; k < 3; k++) old[k]! += relaxation * (value[k]! - old[k]!);
        }
      }
    if (converged) {
      restore(world, snapshot(w));
      commit();
      return { iterations: iteration, forceResidual, torqueResidual, loads };
    }
  }
  throw new ProbeCouplingFailure(
    (kind === 'shell' ? 'Shell' : 'Cable') +
      ' coupling did not converge. Reduce the time step or use relaxation.'
  );
}
