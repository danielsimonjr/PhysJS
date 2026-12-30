import type { LoadedScenario } from './scenario';
import { packSoftBodies, unpackSoftBodies, type SoftHistory } from './soft-scenario';
import { softPieces } from './continuum/soft-cut';
import { separateSoftPieces, type SoftPiece } from './continuum/soft-pieces';

interface Separation {
  readonly parent: string;
  readonly names: readonly string[];
  readonly state: SoftHistory;
}

// Capture connectivity before local renumbering. The current checkpoint
// holds the live properties and joint bindings of each individual piece.
const history = new WeakMap<LoadedScenario, Separation[]>();

function parentBody(scene: LoadedScenario, parent: string, names: readonly string[]) {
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
    [...scene.softSkins.values()].some((s) => s.body === body) ||
    [...scene.softClusters.values()].some((s) => s.body === body)
  )
    throw new RangeError('cannot separate named skins or clusters');
  return body;
}

function apply(scene: LoadedScenario, entry: Separation) {
  const { parent, names } = entry;
  const b = parentBody(scene, parent, names);
  if (names.length !== softPieces(b).length - 1) throw new RangeError('soft piece count mismatch');
  const pieces = separateSoftPieces(b);
  if (!pieces.length) return pieces;
  if (scene.softBodies instanceof Map)
    for (const [i, name] of names.entries()) scene.softBodies.set(name, pieces[i + 1]!.body);
  const log = history.get(scene) ?? [];
  log.push(entry);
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
  const body = parentBody(scene, parent, names);
  const before = packSoftBodies(scene.world, new Map([[parent, body]])).get(parent)!;
  // Former joints can be removed after separation. Final states are the
  // only authority for current attachment handles.
  const state = structuredClone({ ...before, attachments: new Map() });
  return apply(scene, { parent, names: names.slice(), state });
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
    const body = parentBody(scene, entry.parent, entry.names);
    unpackSoftBodies(
      scene.world,
      new Map([[entry.parent, body]]),
      new Map([[entry.parent, entry.state]])
    );
    apply(scene, entry);
  }
  const handles = [...scene.softBodies.values()].flatMap((b) => b.particles);
  if (new Set(handles).size !== handles.length)
    throw new RangeError('duplicate soft piece binding');
}
