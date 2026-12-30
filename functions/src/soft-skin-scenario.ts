import type { LoadedScenario, ScenarioSoftSkin } from './scenario';
import { refineSoftSurface, type SoftSkin } from './continuum/soft-binding';
import type { SoftBody } from './continuum/soft-body';
import type { SoftPiece } from './continuum/soft-pieces';
import type { Copy } from './continuum/soft-cluster-pieces';
import { restrictSkin } from './continuum/soft-mesh-transfer';

interface Binding {
  readonly owner: string;
  readonly skin: SoftSkin;
  readonly source: ScenarioSoftSkin;
  readonly collision: boolean;
}
type SkinMap = ReadonlyMap<string, SoftSkin>;
// Keep a separate identity check for overlapping skins on one body.
// Replaying the ordered fracture log recreates this table.
const definitions = new WeakMap<SkinMap, string[]>();
const bindings = new WeakMap<SkinMap, Map<string, Binding>>();

export function registerSkin(skins: SkinMap, source: ScenarioSoftSkin) {
  if (source.collision !== undefined && typeof source.collision !== 'boolean')
    throw new TypeError('expected skin collision flag');
  const list = bindings.get(skins) ?? new Map<string, Binding>();
  const collision = source.collision ?? false;
  const owner = source.body;
  if (collision && [...list.values()].some((b) => b.owner === owner && b.collision))
    throw new RangeError('duplicate collision skin for soft body');
  list.set(source.id, { source, owner, collision, skin: skins.get(source.id)! });
  bindings.set(skins, list);
  const specs = definitions.get(skins) ?? [];
  specs.push(JSON.stringify(source));
  definitions.set(skins, specs);
}

export function checkSkinBindings(scene: LoadedScenario, checkpoint = false) {
  const list = bindings.get(scene.softSkins);
  if (!list && !scene.softSkins.size && !scene.scenario.softSkins?.length) return;
  if (!list || list.size !== scene.softSkins.size)
    throw new RangeError('checkpoint skin bindings changed');
  if (checkpoint) {
    const specs = definitions.get(scene.softSkins)!;
    if (
      specs.length !== scene.scenario.softSkins?.length ||
      specs.some((json, i) => JSON.stringify(scene.scenario.softSkins![i]) !== json)
    )
      throw new RangeError('checkpoint skin bindings changed');
  }
  const order = scene.softSkins.keys();
  for (const [id, b] of list) {
    if (
      order.next().value !== id ||
      scene.softSkins.get(id) !== b.skin ||
      b.skin.body !== scene.softBodies.get(b.owner)
    )
      throw new RangeError('checkpoint skin bindings changed');
  }
}

/** Named skins selected for contact when no explicit skin list is supplied. */
export function scenarioCollisionSkins(scene: LoadedScenario): SoftSkin[] {
  checkSkinBindings(scene);
  const result: SoftSkin[] = [];
  for (const b of bindings.get(scene.softSkins)?.values() ?? [])
    if (b.collision) result.push(b.skin);
  return result;
}

/** Names after a tear. The original ID follows the first surviving region. */
export interface ScenarioSkinPiece {
  readonly source: string;
  readonly id: string;
  readonly owner: string;
  readonly collision: boolean;
}

export function prepareSkinTransfer(
  scene: LoadedScenario,
  body: SoftBody,
  copies: readonly Copy[]
) {
  checkSkinBindings(scene);
  const list = bindings.get(scene.softSkins);
  const skins = scene.softSkins;
  if (!list || !(skins instanceof Map)) throw new RangeError('invalid skin transfer');
  const affected = [...list].filter(([, b]) => b.skin.body === body);
  const reserved = new Set([...skins.keys(), ...(scene.scenario.softSkins ?? []).map((s) => s.id)]);
  return (pieces: SoftPiece[], owners: string[]) => {
    const result: ScenarioSkinPiece[] = [];
    const regions = pieces.map((piece) => ({
      piece,
      particles: piece.particleIndices.map((_, i) => i),
    }));
    for (const [source, old] of affected) {
      const binding = old.source.binding;
      const parts =
        binding.mode === 'refine'
          ? pieces.map(({ body }) =>
              body.surface.length ? refineSoftSurface(body, binding.subdivisions) : null
            )
          : restrictSkin(old.skin, regions, copies);
      let first = true;
      let n = 1;
      for (const [i, skin] of parts.entries()) {
        if (!skin) continue;
        let id = source;
        if (!first) {
          while (reserved.has(source + '#' + n)) n++;
          id = source + '#' + n++;
          reserved.add(id);
        }
        first = false;
        const owner = owners[i]!;
        const collision = old.collision && !!parts[0];
        list.set(id, { owner, skin, source: old.source, collision });
        skins.set(id, skin);
        result.push({ source, id, owner, collision });
      }
      if (first) {
        list.delete(source);
        skins.delete(source);
      }
    }
    return result;
  };
}
