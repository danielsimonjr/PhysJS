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
  advance: typeof step = step,
  accelerate = false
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
  const update = accelerate && dynamic.size ? secant(dynamic, relaxation) : undefined;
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
          if (!update) for (let k = 0; k < 3; k++) old[k]! += relaxation * (value[k]! - old[k]!);
        }
      }
    if (converged) {
      restore(world, snapshot(w));
      commit();
      return { iterations: iteration, forceResidual, torqueResidual, loads };
    }
    if (update && iteration < maxIterations) update(guess, loads);
  }
  throw new ProbeCouplingFailure(
    (kind === 'shell' ? 'Shell' : 'Cable') +
      ' coupling did not converge. Reduce the time step or use relaxation.'
  );
}

// An attached flexible body's apparent mass can be larger than the rigid
// mass. Relaxed force substitution can then diverge even as dt tends to 0.
// Use Broyden's second inverse update H += (dx - H dy) dyᵀ / (dyᵀ dy),
// y = imposed - returned wrench. Keep a bounded number of rank-one
// corrections per time step. No derivative across a World step is needed.
function secant(dynamic: Set<BodyHandle>, relaxation: number) {
  const flatten = (a: ShellBodyLoad[]) =>
    a.flatMap(({ body, force, torque }) => (dynamic.has(body) ? [...force, ...torque] : []));
  const terms: { u: number[]; v: number[] }[] = [];
  let prior: { x: number[]; y: number[] } | undefined;
  function apply(y: number[]) {
    const z = y.map((x) => x * relaxation);
    for (const { u, v } of terms) {
      const d = v.reduce((s, x, i) => s + x * y[i]!, 0);
      for (let i = 0; i < z.length; i++) z[i]! += d * u[i]!;
    }
    return z;
  }
  return (guess: ShellBodyLoad[], loads: ShellBodyLoad[]) => {
    const x = flatten(guess),
      y = flatten(loads).map((v, i) => x[i]! - v);
    if (prior) {
      const prev = prior;
      if (terms.length >= 24) terms.length = 0;
      const v = y.map((r, i) => r - prev.y[i]!);
      const norm = v.reduce((s, r) => s + r * r, 0);
      if (Number.isFinite(norm) && norm > 1e-280) {
        const u = apply(v).map((h, i) => x[i]! - prev.x[i]! - h);
        terms.push({ u, v: v.map((r) => r / norm) });
      }
    }
    prior = { x, y };
    const dx = apply(y);
    let j = 0;
    for (const load of guess)
      if (dynamic.has(load.body))
        for (const target of [load.force, load.torque])
          for (let k = 0; k < 3; k++) {
            target[k] = scalar('coupling secant update', target[k]! - dx[j++]!, 'finite');
          }
  };
}
