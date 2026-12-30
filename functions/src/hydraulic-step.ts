/** End-of-step coupling of hydraulic ports to constrained rigid motion. */
import { lusolve } from '@danielsimonjr/mathts-functions';
import type { World } from '@danielsimonjr/physjs-core';
import { add, dot, length, neg, scale, sub } from './collision/vector';
import { fields, scalar } from './continuum/common';
import { PendingLoads } from './dynamics/pending-loads';
import {
  getHydraulicMotion,
  hydraulicResponse,
  stepHydraulicNetwork,
  type HydraulicLink,
  type HydraulicRailDrive,
  type HydraulicAttachment,
  type HydraulicOptions,
  type HydraulicState,
} from './hydraulics';
import { checkRailDrive } from './hydraulic-rail';
import { linkEdges, resolveHydraulicLinks } from './hydraulic-links';
import type { LoadedScenario } from './scenario';
import { getBodyType, isBodyEnabled } from './world/bodies';
import { step } from './world/step';

/** Actuator attachment and control inputs for a coupled step. */
export interface HydraulicDrive {
  readonly attachment: HydraulicAttachment;
  readonly options: HydraulicOptions;
  readonly state: HydraulicState;
  readonly command: number;
}

/** Convergence controls for the coupled hydraulic solve. */
export interface HydraulicSolveOptions {
  /** Passive connections between chambers, indexed by drive. */
  readonly links?: readonly HydraulicLink[];
  /** Optional compliant common inlet shared by all drives. */
  readonly rail?: HydraulicRailDrive;
  /** Absolute tolerance on the largest axial force mismatch, N. Default 1e-7. */
  readonly forceTolerance?: number;
  /** Newton updates allowed before the entire step is rejected. Default 16. */
  readonly maxIterations?: number;
  /** Synchronous, repeatable rigid step on a trial world. Defaults to step. */
  readonly advance?: typeof step;
}

/** Advance all cylinders and the rigid world together once. Neither a trial
 * nor a failed solve consumes a pending load, event, target or fluid state.
 * Retain results[i].next and, if present, rail.next for the next step.
 * Input states are immutable. */
export function stepHydraulicWorld(
  world: World,
  drives: readonly HydraulicDrive[],
  dt: number,
  options: HydraulicSolveOptions = {}
) {
  scalar('hydraulic timestep', dt);
  fields('hydraulic solver', options, [
    'forceTolerance',
    'maxIterations',
    'advance',
    'links',
    'rail',
  ]);
  const { forceTolerance = 1e-7, maxIterations = 16, advance = step, links = [] } = options;
  scalar('hydraulic force tolerance', forceTolerance);
  if (!Number.isSafeInteger(maxIterations) || maxIterations < 1 || typeof advance !== 'function')
    throw new RangeError('invalid hydraulic solver settings');
  if (!Array.isArray(drives) || !drives.length)
    throw new RangeError('expected at least one hydraulic drive');
  // Reject malformed cross-connections before invoking a user stepper.
  if (options.links !== undefined) linkEdges(links, drives.length);
  const bindings = Array.from(drives, (drive: HydraulicDrive) => {
    fields('hydraulic drive', drive, ['attachment', 'options', 'state', 'command']);
    const { attachment, options, state, command } = drive;
    const { stroke, speed, pointA, pointB, axis } = getHydraulicMotion(world, attachment);
    const { bodyA, bodyB } = attachment;
    if (!isBodyEnabled(world, bodyA) || !isBodyEnabled(world, bodyB))
      throw new RangeError('disabled hydraulic actuator body');
    const { force } = hydraulicResponse(options, state, { stroke, speed, command });
    return { ...drive, pointA, pointB, axis, force, stroke };
  });
  if (options.rail !== undefined) checkRailDrive(bindings, options.rail);
  let evaluations = 0;
  // Freeze the line of action and the moment arms at the start of the step.
  // Applying each pair at its pins then preserves total force and moment.
  function evaluate(forces: number[]) {
    const trial = structuredClone(world);
    const loads = new PendingLoads(trial, { planar: true });
    const vectors = bindings.map(({ axis, pointA, pointB, attachment }, i) => {
      const force = scale(axis, forces[i]!);
      const { bodyA, bodyB } = attachment;
      if (getBodyType(trial, bodyA) === 'dynamic') loads.atPoint(bodyA, neg(force), pointA);
      if (getBodyType(trial, bodyB) === 'dynamic') loads.atPoint(bodyB, force, pointB);
      return force.slice(0, world.dims);
    });
    loads.commit();
    ++evaluations;
    advance(trial, dt);
    if (trial.steps !== world.steps + 1 || trial.time !== world.time + dt)
      throw new RangeError('expected one synchronous rigid step');
    const motions = bindings.map(({ attachment }) => getHydraulicMotion(trial, attachment));
    for (const [i, b] of bindings.entries()) {
      const depths = b.options.lengths ?? [0.15, 0.15],
        stroke = motions[i]!.stroke;
      if (stroke <= -depths[0]! || stroke >= depths[1]!) return;
      // A linear pin sweep can pass through full compression and emerge
      // apparently valid on the opposite side. Test its closest approach.
      const start = sub(b.pointB, b.pointA);
      const sweep = sub(sub(motions[i]!.pointB, motions[i]!.pointA), start);
      const approach = -dot(start, sweep),
        square = dot(sweep, sweep);
      if (approach > 0 && approach < square) {
        const minimum = length(add(start, scale(sweep, approach / square)));
        if (minimum <= Math.max(0, b.attachment.referenceLength - depths[0]!)) return;
      }
    }
    const cylinders = bindings.map(({ options, state, command, attachment, stroke: start }, i) => {
      // Base swept volume on actual pin travel. Prescribed targets, rotation
      // and contact relaxation can make it differ from dt times the final
      // speed. For a translating backward-Euler step use the equivalent
      // end speed to avoid subtractive cancellation in very short travels.
      const { stroke, speed: terminalSpeed } = motions[i]!;
      const travel = stroke - start;
      const roundoff =
        32 * Number.EPSILON * (attachment.referenceLength + Math.abs(stroke) + Math.abs(start));
      const speed = Math.abs(travel - terminalSpeed * dt) <= roundoff ? terminalSpeed : travel / dt;
      return { options, state, motion: { stroke, speed, command } };
    });
    const network = stepHydraulicNetwork(cylinders, links, dt, options.rail);
    const results = network.results.map((result, i) => ({
      ...result,
      stroke: cylinders[i]!.motion.stroke,
      speed: cylinders[i]!.motion.speed,
      terminalSpeed: motions[i]!.speed,
      forceOnB: vectors[i]!,
    }));
    const residuals = results.map((result, i) => forces[i]! - result.force);
    const residual = residuals.reduce((max, r) => Math.max(max, Math.abs(r)), 0);
    if (!Number.isFinite(residual)) throw new RangeError('nonfinite hydraulic force residual');
    return {
      trial,
      forces,
      results,
      residuals,
      residual,
      links: network.links,
      rail: network.rail,
    };
  }
  // A zero-load trial also accounts for gravity, queued loads, contacts and
  // prescribed targets. Try the initial pressure force if free motion overtravels.
  let current = evaluate(bindings.map(() => 0)) ?? evaluate(bindings.map((b) => b.force));
  if (!current) throw new RangeError('hydraulic chamber travel exceeded');
  let iterations = 0;
  while (current.residual > forceTolerance) {
    if (iterations++ >= maxIterations) throw new RangeError('hydraulic iteration limit exceeded');
    const { forces, residuals } = current;
    const jacobian = bindings.map(() => new Array<number>(bindings.length));
    // Perturb one axial force per column. Each trial starts at the original
    // world, including the original contact warm starts and joint limits.
    for (const [j, f] of forces.entries()) {
      let h = 1e-5 * Math.max(1e3, Math.abs(f));
      const probe = forces.slice();
      probe[j] = f + h;
      let tested = evaluate(probe);
      if (!tested) {
        h = -h;
        probe[j] = f + h;
        tested = evaluate(probe);
      }
      if (!tested) throw new RangeError('hydraulic chamber travel exceeded');
      for (const [i, r] of tested.residuals.entries()) jacobian[i]![j] = (r - residuals[i]!) / h;
    }
    const correction =
      bindings.length === 1
        ? [residuals[0]! / jacobian[0]![0]!]
        : (lusolve(jacobian, residuals) as number[][]).map((row) => row[0]!);
    if (!correction.every(Number.isFinite)) throw new RangeError('singular hydraulic coupling');
    let accepted;
    for (let fraction = 1; fraction >= 2 ** -20; fraction *= 0.5) {
      const candidate = evaluate(forces.map((f, i) => f - fraction * correction[i]!));
      if (candidate && candidate.residual < current.residual) {
        accepted = candidate;
        break;
      }
    }
    if (!accepted) throw new RangeError('hydraulic step failed to reduce force residual');
    current = accepted;
  }
  // Publish only the converged trial. A consumed kinematic target may no
  // longer have an entry on that world.
  delete world.targets;
  Object.assign(world, current.trial);
  return {
    iterations,
    evaluations,
    residual: current.residual,
    results: current.results,
    links: current.links,
    ...(current.rail && { rail: current.rail }),
  };
}

export interface ScenarioHydraulicSolveOptions extends Omit<
  HydraulicSolveOptions,
  'links' | 'rail'
> {
  /** Signed inlet spool command. Required only when the scenario has a rail. */
  readonly railCommand?: number;
}

/** Advance a loaded world's named cylinders together. Supply one signed
 * command per cylinder, including zero for valves commanded closed. For
 * scenes with a shared supply pass its command in options.railCommand. */
export function stepScenarioHydraulics(
  scene: LoadedScenario,
  commands: Readonly<Record<string, number>>,
  dt: number,
  options: ScenarioHydraulicSolveOptions = {}
) {
  fields('scenario hydraulic solver', options, [
    'forceTolerance',
    'maxIterations',
    'advance',
    'railCommand',
  ]);
  const { railCommand, ...settings } = options;
  if ((scene.hydraulicRail !== undefined) !== (railCommand !== undefined))
    throw new RangeError('rail command must match the presence of a hydraulic rail');
  const named = [...scene.hydraulics];
  fields(
    'hydraulic commands',
    commands,
    named.map(([id]) => id)
  );
  const drives = named.map(([id, binding]) => {
    if (!Object.hasOwn(commands, id)) throw new RangeError('missing hydraulic command ' + id);
    return { ...binding, command: commands[id]! };
  });
  const specs = scene.scenario.hydraulicLinks;
  const links =
    specs === undefined
      ? []
      : resolveHydraulicLinks(
          specs,
          named.map(([id]) => id)
        );
  const { results, ...report } = stepHydraulicWorld(scene.world, drives, dt, {
    ...settings,
    links,
    ...(scene.hydraulicRail && { rail: { ...scene.hydraulicRail, command: railCommand! } }),
  });
  if (report.rail) scene.hydraulicRail!.state = report.rail.next;
  const outputs = new Map<string, (typeof results)[number]>();
  for (const [i, [id, binding]] of named.entries()) {
    const output = results[i]!;
    binding.state = output.next;
    outputs.set(id, output);
  }
  return { ...report, results: outputs };
}
