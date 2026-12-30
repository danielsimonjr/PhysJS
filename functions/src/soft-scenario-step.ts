import { scenarioCollisionSkins, type ScenarioSkinPiece } from './soft-skin-scenario';
export { scenarioCollisionSkins, type ScenarioSkinPiece } from './soft-skin-scenario';
import type { LoadedScenario } from './scenario';
import { stepSoftBodies, type SoftStepOptions, type SoftStepReport } from './continuum/soft-step';
import type { SoftPiece } from './continuum/soft-pieces';
import type { ScenarioClusterPiece } from './soft-cluster-scenario';
export type { ScenarioClusterPiece } from './soft-cluster-scenario';
import { isSoftClusterJointLive } from './continuum/soft-cluster-joint';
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
  readonly skinPieces?: readonly ScenarioSkinPiece[];
  readonly clusterPieces: readonly ScenarioClusterPiece[];
}

export interface ScenarioSoftStepOptions extends SoftStepOptions {
  /** Transfer named mesh and refined surface bindings to separated bodies. */
  readonly splitSkins?: boolean;
  readonly advance?: typeof stepSoftBodies;
  /** Rebind particle subsets, cluster meshes and eligible joints on fracture.
   * Use 'joint-frames' to transfer orientation constraints and live axis controls too. */
  readonly splitClusters?: boolean | 'joint-frames';
}

/** Step every named lattice and its joints. Promote separated material to
 * independent owners after the solve, before returning to the caller. */
export function stepScenarioSoftBodies(
  scene: LoadedScenario,
  dt: number,
  options: ScenarioSoftStepOptions = {}
): ScenarioSoftStepReport {
  const {
    advance = stepSoftBodies,
    splitClusters = false,
    splitSkins = false,
    ...settings
  } = options;
  if (typeof splitClusters !== 'boolean' && splitClusters !== 'joint-frames')
    throw new TypeError('expected splitClusters flag');
  if (typeof splitSkins !== 'boolean') throw new TypeError('expected splitSkins flag');
  const skinPieces = splitSkins ? ([] as ScenarioSkinPiece[]) : undefined;
  const contacts = settings.surfaceContacts;
  if (contacts && (contacts === true || contacts.skins === undefined) && scene.softSkins.size) {
    const skins = scenarioCollisionSkins(scene);
    if (skins.length) settings.surfaceContacts = { ...(contacts === true ? {} : contacts), skins };
  }
  const clusterPieces: ScenarioClusterPiece[] = [];
  const bodyNames = [...scene.softBodies.keys()];
  const joints = [...scene.softClusterJoints.values()].filter(isSoftClusterJointLive);
  const report = advance(scene.world, [...scene.softBodies.values()], dt, {
    ...(joints.length && { clusterJoints: joints }),
    ...settings,
  });
  const pending = new Map<number, [number, number][]>();
  function mark(index: number, source: number, copy: number) {
    const seeds = pending.get(index) ?? [];
    seeds.push([source, copy]);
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
    const pieces = divideAfterStep(scene, parent, seeds, splitClusters, clusterPieces, skinPieces);
    if (pieces === null) retained.push(parent);
    else if (pieces) divisions.push({ parent, pieces });
  }
  return {
    ...report,
    bodyNames,
    divisions,
    retained,
    clusterPieces,
    ...(skinPieces && { skinPieces }),
  };
}
