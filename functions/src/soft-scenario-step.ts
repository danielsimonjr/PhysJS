import type { LoadedScenario } from './scenario';
import { stepSoftBodies, type SoftStepOptions, type SoftStepReport } from './continuum/soft-step';
import type { SoftPiece } from './continuum/soft-pieces';
import { divideAfterStep } from './soft-separation';

/** All named bodies advance together. The report's indices use the order at entry. */
export interface ScenarioSoftStepReport extends SoftStepReport {
  readonly bodyNames: readonly string[];
  /** Owners created by material-preserving fracture. The parent is listed first. */
  readonly divisions: readonly {
    parent: string;
    pieces: readonly (SoftPiece & { id: string })[];
  }[];
  /** Disconnected particles still share an owner because a skin or cluster is bound. */
  readonly retained: readonly string[];
}

export interface ScenarioSoftStepOptions extends SoftStepOptions {
  readonly advance?: typeof stepSoftBodies;
}

/** Step every named lattice and its joints. Promote separated material to
 * independent owners after the solve, before returning to the caller. */
export function stepScenarioSoftBodies(
  scene: LoadedScenario,
  dt: number,
  options: ScenarioSoftStepOptions = {}
): ScenarioSoftStepReport {
  const { advance = stepSoftBodies, ...settings } = options;
  const bodyNames = [...scene.softBodies.keys()];
  const joints = [...scene.softClusterJoints.values()];
  const report = advance(scene.world, [...scene.softBodies.values()], dt, {
    ...(joints.length && { clusterJoints: joints }),
    ...settings,
  });
  const pending = new Map<number, Set<number>>();
  function mark(index: number, source: number, copy: number) {
    const seeds = pending.get(index) ?? new Set<number>();
    seeds.add(source);
    seeds.add(copy);
    pending.set(index, seeds);
  }
  for (const event of report.ropeSplits ?? []) mark(event.body, event.source, event.copy);
  for (const event of report.fractures ?? [])
    for (const [source, copy] of event.copies) mark(event.body, source, copy);
  const divisions: { parent: string; pieces: (SoftPiece & { id: string })[] }[] = [];
  const retained: string[] = [];
  for (const [i, parent] of bodyNames.entries()) {
    const seeds = pending.get(i);
    if (!seeds) continue;
    const pieces = divideAfterStep(scene, parent, [...seeds]);
    if (pieces === null) retained.push(parent);
    else if (pieces) divisions.push({ parent, pieces });
  }
  return { ...report, bodyNames, divisions, retained };
}
