import { prepareSkinTransfer, type ScenarioSkinPiece } from './soft-skin-scenario';
import {
  mayTransferClusters,
  planClusterTransfer,
  type ScenarioClusterPiece,
  type JointTransfer,
} from './soft-cluster-scenario';
import type { Copy } from './continuum/soft-cluster-pieces';
import type { LoadedScenario } from './scenario';
import { packSoftBodies, unpackSoftBodies, type SoftHistory } from './soft-scenario';
import { softPieces } from './continuum/soft-cut';
import { fractureGroups, transferSoftPieces, type SoftPiece } from './continuum/soft-pieces';

interface Separation {
  readonly parent: string;
  readonly names: readonly string[];
  readonly state: SoftHistory;
  readonly seeds?: readonly number[];
  readonly removedMeshes?: readonly (readonly [string, string])[];
  readonly jointFrames?: true;
  readonly splitSkins?: true;
  readonly transfers?: readonly JointTransfer[];
  readonly clusterCopies?: readonly Copy[];
}

// Capture connectivity before local renumbering. The current checkpoint
// holds the live properties and joint bindings of each individual piece.
const history = new WeakMap<LoadedScenario, Separation[]>();

function parentBody(
  scene: LoadedScenario,
  parent: string,
  names: readonly string[],
  withClusters = false,
  jointFrames = false,
  splitSkins = false,
  restoring = false
) {
  const body = scene.softBodies.get(parent);
  if (!body || body.world !== scene.world || !(scene.softBodies instanceof Map))
    throw new RangeError('unknown soft parent');
  if (
    !Array.isArray(names) ||
    new Set(names).size !== names.length ||
    names.some((id) => typeof id !== 'string' || !id.trim() || scene.softBodies.has(id))
  )
    throw new RangeError('invalid soft piece name');
  if (
    (!splitSkins && [...scene.softSkins.values()].some((s) => s.body === body)) ||
    (withClusters
      ? !mayTransferClusters(scene, body, jointFrames, restoring)
      : [...scene.softClusters.values()].some((s) => s.body === body))
  )
    throw new RangeError('cannot separate named skins or clusters');
  return body;
}

function apply(
  scene: LoadedScenario,
  entry: Separation,
  output?: ScenarioClusterPiece[],
  restoring = false,
  skinOutput?: ScenarioSkinPiece[]
) {
  const { parent, names } = entry;
  if (entry.jointFrames !== undefined && (entry.jointFrames !== true || !entry.clusterCopies))
    throw new RangeError('invalid joint frame transfer');
  if (entry.splitSkins !== undefined && (entry.splitSkins !== true || !entry.clusterCopies))
    throw new RangeError('invalid skin transfer');
  const b = parentBody(
    scene,
    parent,
    names,
    entry.clusterCopies !== undefined,
    entry.jointFrames,
    entry.splitSkins,
    restoring
  );
  const groups = entry.seeds === undefined ? softPieces(b) : fractureGroups(b, entry.seeds);
  if (names.length !== groups.length - 1) throw new RangeError('soft piece count mismatch');
  if ((entry.transfers !== undefined || entry.removedMeshes !== undefined) && !entry.clusterCopies)
    throw new RangeError('unexpected transfer');
  const plan =
    entry.clusterCopies === undefined
      ? undefined
      : planClusterTransfer(
          scene,
          b,
          [parent, ...names],
          groups,
          entry.clusterCopies,
          restoring ? (entry.transfers ?? []) : undefined,
          restoring ? (entry.removedMeshes ?? []) : undefined,
          entry.jointFrames
        );
  if (plan === null) return null;
  const skins = entry.splitSkins ? prepareSkinTransfer(scene, b, entry.clusterCopies!) : undefined;
  const pieces = transferSoftPieces(b, groups, entry.seeds === undefined, plan?.moving);
  if (!pieces.length) return pieces;
  if (scene.softBodies instanceof Map)
    for (const [i, name] of names.entries()) scene.softBodies.set(name, pieces[i + 1]!.body);
  if (skins) for (const child of skins(pieces, [parent, ...names])) skinOutput?.push(child);
  if (plan) {
    const changed = plan.rebind(pieces);
    if (output) for (const c of changed) output.push(c);
  }
  const log = history.get(scene) ?? [];
  log.push({
    ...entry,
    ...(plan?.moves.length && { transfers: plan.moves }),
    ...(plan?.dropped.length && { removedMeshes: plan.dropped }),
  });
  history.set(scene, log);
  return pieces;
}

/** Assign names to every additional disconnected piece in descending
 * mass order. The original name follows the heaviest piece. */
export function separateScenarioSoftBody(
  scene: LoadedScenario,
  parent: string,
  names: readonly string[]
): SoftPiece[] {
  return separate(scene, parent, names)!;
}

function separate(
  scene: LoadedScenario,
  parent: string,
  names: readonly string[],
  seeds?: readonly number[],
  copies?: readonly Copy[],
  output?: ScenarioClusterPiece[],
  jointFrames = false,
  skinOutput?: ScenarioSkinPiece[]
) {
  const body = parentBody(scene, parent, names, copies !== undefined, jointFrames, !!skinOutput);
  const before = packSoftBodies(scene.world, new Map([[parent, body]])).get(parent)!;
  // Former joints can be removed after separation. Final states are the
  // only authority for current attachment handles.
  const state = structuredClone({ ...before, attachments: new Map() });
  return apply(
    scene,
    {
      parent,
      names: names.slice(),
      state,
      ...(seeds && { seeds: seeds.slice() }),
      ...(copies && { clusterCopies: structuredClone(copies) }),
      ...(copies && jointFrames && { jointFrames: true }),
      ...(skinOutput && { splitSkins: true }),
    },
    output,
    false,
    skinOutput
  );
}

export function packSeparations(scene: LoadedScenario) {
  const log = history.get(scene);
  const ids = (scene.scenario.softBodies ?? []).map((s) => s.id);
  for (const entry of log ?? []) ids.push(...entry.names);
  if (scene.softBodies.size !== ids.length || ids.some((id) => !scene.softBodies.has(id)))
    throw new RangeError('checkpoint soft bindings changed');
  return log;
}

export function restoreSeparations(scene: LoadedScenario, log: Separation[]) {
  if (!Array.isArray(log)) throw new RangeError('invalid separation log');
  for (const entry of log) {
    if (!entry?.names?.length) throw new RangeError('invalid separation');
    const body = parentBody(
      scene,
      entry.parent,
      entry.names,
      entry.clusterCopies !== undefined,
      entry.jointFrames,
      entry.splitSkins,
      true
    );
    unpackSoftBodies(
      scene.world,
      new Map([[entry.parent, body]]),
      new Map([[entry.parent, entry.state]])
    );
    if (!apply(scene, entry, undefined, true)) throw new RangeError('unresolvable joint transfer');
  }
  const handles = [...scene.softBodies.values()].flatMap((b) => b.particles);
  if (new Set(handles).size !== handles.length)
    throw new RangeError('duplicate soft piece binding');
}

/** The parent this name was split from, or null for an original body. */
export function scenarioSoftOrigin(scene: LoadedScenario, id: string): string | null {
  if (!scene.softBodies.has(id)) throw new RangeError('unknown soft body');
  return history.get(scene)?.find((e) => e.names.includes(id))?.parent ?? null;
}

/** All direct children of one body in creation order. */
export function scenarioSoftPieces(scene: LoadedScenario, id: string): string[] {
  if (!scene.softBodies.has(id)) throw new RangeError('unknown soft body');
  return (history.get(scene) ?? []).flatMap((e) => (e.parent === id ? e.names : []));
}

export function divideAfterStep(
  scene: LoadedScenario,
  parent: string,
  copies: readonly Copy[],
  splitClusters: boolean | 'joint-frames',
  output: ScenarioClusterPiece[],
  skinOutput?: ScenarioSkinPiece[]
) {
  const seeds = [...new Set(copies.flat())];
  const body = scene.softBodies.get(parent)!;
  const groups = fractureGroups(body, seeds);
  if (!groups.length) return;
  const skinned = [...scene.softSkins.values()].some((s) => s.body === body);
  if (skinned && !skinOutput) return null;
  const jointFrames = splitClusters === 'joint-frames';
  const clustered = [...scene.softClusters.values()].some((s) => s.body === body);
  if (clustered && (!splitClusters || !mayTransferClusters(scene, body, jointFrames))) return null;
  const names: string[] = [];
  for (let n = 1; names.length < groups.length - 1; n++) {
    const name = parent + '#' + n;
    if (!scene.softBodies.has(name)) names.push(name);
  }
  const ids = [parent, ...names];
  return (
    separate(
      scene,
      parent,
      names,
      seeds,
      clustered || skinned ? copies : undefined,
      output,
      jointFrames,
      skinned ? skinOutput : undefined
    )?.map((part, i) => ({ ...part, id: ids[i]! })) ?? null
  );
}
