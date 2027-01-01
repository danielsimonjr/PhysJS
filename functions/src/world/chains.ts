/** One-sided, body-owned polylines and loops. The individual colliders stay
 * available for queries, event subscriptions and segment-specific materials. */
import {
  COLLISION_DEFAULTS,
  MATERIAL_FIELDS,
  type BodyHandle,
  type ChainCornerPolicy,
  type ChainHandle,
  type ChainRecord,
  type ColliderHandle,
  type MaterialFieldName,
  type NumericInput,
  type World,
} from '@danielsimonjr/physjs-core';
import { createDynamicTree } from '../collision/dynamic-tree';
import { chain2d, type SurfaceOptions } from '../collision/terrain';
import { commitChainSegments, getCollider, readMaterial, setColliderMaterial } from './colliders';
import { requireSlot } from './handles';
import { readValue, rejectUnknownKeys, requireRecord } from './validate';

/** Material properties shared by chain segments. */
export type ChainMaterial = Partial<Record<MaterialFieldName, number>> & {
  /** Optional non-negative integer application material identifier (0 clears). */
  readonly userMaterialId?: number;
};
/** Options for a chain attached to a body. */
export interface AttachedChainOptions extends SurfaceOptions {
  readonly closed?: boolean;
  /** Use independent Box2D-style segment contacts or unique radial ownership. */
  readonly cornerPolicy?: ChainCornerPolicy;
  /** Optional body-space neighbours for the first and last open endpoints. */
  readonly ghostBefore?: NumericInput;
  readonly ghostAfter?: NumericInput;
  /** Optional default non-negative integer application material identifier for chain segments. */
  readonly userMaterialId?: number;
  /** One shared patch or one patch per segment, applied over the surface defaults. */
  readonly materials?: readonly ChainMaterial[];
}

/** Connectivity of the segments in a chain. */
export interface ChainTopology {
  /** Closing a chain removes previously configured endpoint ghosts. */
  readonly closed?: boolean;
  /** Use independent Box2D-style segment contacts or unique radial ownership. */
  readonly cornerPolicy?: ChainCornerPolicy;
  /** Omit to preserve an open endpoint's neighbour, or pass null to clear it. */
  readonly ghostBefore?: NumericInput | null;
  readonly ghostAfter?: NumericInput | null;
}

const topologyKeys = new Set(['closed', 'cornerPolicy', 'ghostBefore', 'ghostAfter']);
const optionKeys = new Set([
  ...topologyKeys,
  ...Object.keys(MATERIAL_FIELDS),
  'userMaterialId',
  'materials',
  'combine',
  'surfaceVelocity',
  'sensor',
  'contactSkin',
  'enabled',
  'activeCollisionTypes',
  'activeEvents',
  'activeHooks',
  'collisionGroups',
  'solverGroups',
  'contactForceThreshold',
  'hitSpeedThreshold',
]);

function checkOptions(label: string, value: unknown, keys: ReadonlySet<string>): void {
  requireRecord(label, value);
  rejectUnknownKeys(label, value, keys);
}

function live(world: World, handle: ChainHandle) {
  const chain = world.colliders.chains?.byHandle.get(handle);
  if (!chain) throw new RangeError(`chain handle ${handle} is not live in this world`);
  return chain;
}

/** Returns an independent copy of the topology, or undefined for a stale handle. */
export function getChain(world: World, handle: ChainHandle): ChainRecord | undefined {
  const chain = world.colliders.chains?.byHandle.get(handle);
  return chain && structuredClone(chain);
}

/** Check whether a chain handle is live. */
export function hasChain(world: World, handle: ChainHandle): boolean {
  return world.colliders.chains?.byHandle.has(handle) ?? false;
}

/** Find the chain that owns a segment collider. */
export function getParentChain(world: World, segment: ColliderHandle): ChainHandle | undefined {
  return getCollider(world, segment)?.parentChain;
}

/** List the collider handles of a live chain. */
export function getChainSegments(world: World, handle: ChainHandle): ColliderHandle[] {
  return [...live(world, handle).handles];
}

/** List the chains attached to a body. */
export function getBodyChains(world: World, body: BodyHandle): ChainHandle[] {
  requireSlot(world.bodies, body);
  const result: ChainHandle[] = [];
  const store = world.colliders.chains;
  if (store) for (const [id, chain] of store.byHandle) if (chain.body === body) result.push(id);
  return result;
}

function point(name: string, value: NumericInput) {
  return readValue(name, value, { components: 2, rule: 'finite' });
}

function side(a: number[], b: number[], p: number[]) {
  return Math.sign((b[0]! - a[0]!) * (p[1]! - a[1]!) - (b[1]! - a[1]!) * (p[0]! - a[0]!));
}

/** Crossing and non-adjacent touching make the ghost topology ambiguous.
 * The tree restricts orientation tests to edges with overlapping bounds. */
function checkEdges(vertices: number[][], closed: boolean) {
  const tree = createDynamicTree();
  const n = vertices.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = vertices[i]!,
      b = vertices[(i + 1) % n]!;
    const squared = (b[0]! - a[0]!) ** 2 + (b[1]! - a[1]!) ** 2;
    if (!Number.isFinite(squared) || squared <= COLLISION_DEFAULTS.tolerance ** 2)
      throw new RangeError('chain edge length is out of range');
    const box = {
      min: [Math.min(a[0]!, b[0]!), Math.min(a[1]!, b[1]!), 0],
      max: [Math.max(a[0]!, b[0]!), Math.max(a[1]!, b[1]!), 0],
    } as const;
    for (const j of tree.query(box)) {
      if (j === i - 1 || (closed && i === n - 1 && j === 0)) continue;
      const c = vertices[j]!,
        d = vertices[j + 1]!;
      if (side(a, b, c) * side(a, b, d) <= 0 && side(c, d, a) * side(c, d, b) <= 0)
        throw new RangeError('chain edges must not intersect');
    }
    tree.upsert(i, box);
  }
}

function readChainUserMaterialId(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new RangeError('userMaterialId must be a non-negative safe integer');
  return value;
}

function readChainMaterial(material: ChainMaterial): ChainMaterial {
  requireRecord('material', material);
  const hasId = 'userMaterialId' in material;
  const id = hasId ? readChainUserMaterialId(material.userMaterialId!) : undefined;
  const { userMaterialId: _id, ...coeffs } = material;
  const patch = readMaterial(coeffs);
  return hasId ? { ...patch, userMaterialId: id! } : patch;
}

function writeChain(
  world: World,
  body: BodyHandle,
  handle: ChainHandle,
  input: readonly NumericInput[],
  options: AttachedChainOptions,
  old?: ChainRecord,
  keep: readonly (ColliderHandle | undefined)[] = old?.handles ?? []
) {
  if (!Array.isArray(input)) throw new TypeError('expected an array of vertices');
  const vertices = Array.from(input, (v, i) => point(`vertices[${i}]`, v));
  const {
    closed = false,
    ghostBefore,
    ghostAfter,
    userMaterialId,
    materials,
    cornerPolicy,
    ...surface
  } = options;
  const defaultId =
    userMaterialId !== undefined ? readChainUserMaterialId(userMaterialId) : undefined;
  const topology = {
    closed,
    ...(cornerPolicy !== undefined && { cornerPolicy }),
    ...(ghostBefore !== undefined && { ghostBefore: point('ghostBefore', ghostBefore) }),
    ...(ghostAfter !== undefined && { ghostAfter: point('ghostAfter', ghostAfter) }),
  };
  const parts = chain2d(vertices, { ...surface, ...topology, oneSided: true });
  checkEdges(vertices, closed);
  if (defaultId !== undefined && defaultId > 0) {
    for (const [i, part] of parts.entries()) parts[i] = { ...part, userMaterialId: defaultId };
  }
  if (materials !== undefined) {
    if (!Array.isArray(materials) || (materials.length !== 1 && materials.length !== parts.length))
      throw new RangeError('expected one material or one per segment');
    const patches = Array.from(materials, readChainMaterial);
    for (const [i, part] of parts.entries()) {
      const patch = patches[materials.length === 1 ? 0 : i]!;
      const merged = { ...part, ...patch };
      if (merged.userMaterialId === 0) {
        const { userMaterialId: _drop, ...rest } = merged;
        parts[i] = rest;
      } else {
        parts[i] = merged;
      }
    }
  }
  const handles = commitChainSegments(world, body, handle, old?.handles ?? [], parts, keep);
  const store = (world.colliders.chains ??= { next: 1, byHandle: new Map() });
  store.byHandle.set(handle, { ...topology, body, vertices, handles });
  if (!old) store.next++;
}

/** Attach a massless chain. Vertices are body-local and the right side is solid. */
export function addChain(
  world: World,
  body: BodyHandle,
  vertices: readonly NumericInput[],
  options: AttachedChainOptions = {}
): ChainHandle {
  checkOptions('chain options', options, optionKeys);
  const id = (world.colliders.chains?.next ?? 1) as ChainHandle;
  writeChain(world, body, id, vertices, options);
  return id;
}

/** Replace any number of vertices. Handles and collider settings follow segment
 * indices. Extra segments inherit the final segment's settings. */
export function setChainVertices(
  world: World,
  handle: ChainHandle,
  vertices: readonly NumericInput[],
  topology: ChainTopology = {}
): void {
  const old = live(world, handle);
  checkOptions('chain topology', topology, topologyKeys);
  const closed = topology.closed === undefined ? old.closed : topology.closed;
  const cornerPolicy =
    topology.cornerPolicy === undefined ? old.cornerPolicy : topology.cornerPolicy;
  const before =
    topology.ghostBefore === undefined && !closed ? old.ghostBefore : topology.ghostBefore;
  const after = topology.ghostAfter === undefined && !closed ? old.ghostAfter : topology.ghostAfter;
  writeChain(
    world,
    old.body,
    handle,
    vertices,
    {
      closed,
      ...(cornerPolicy !== undefined && { cornerPolicy }),
      ...(before != null && { ghostBefore: before }),
      ...(after != null && { ghostAfter: after }),
    },
    old
  );
}

/** Splice a contiguous vertex range. A surviving start vertex keeps its outgoing
 * segment handle. Replacements reuse deleted slots and insertions inherit the
 * preceding segment's settings (the first segment's at index zero). */
export function spliceChainVertices(
  world: World,
  handle: ChainHandle,
  start: number,
  deleteCount: number,
  inserted: readonly NumericInput[] = []
): void {
  const old = live(world, handle);
  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(deleteCount) ||
    start < 0 ||
    deleteCount < 0 ||
    start + deleteCount > old.vertices.length
  )
    throw new RangeError('invalid chain splice range');
  if (!Array.isArray(inserted)) throw new TypeError('expected an array of vertices');
  const vertices = [
    ...old.vertices.slice(0, start),
    ...inserted,
    ...old.vertices.slice(start + deleteCount),
  ];
  const keep = old.vertices.map((_, i) => old.handles[i]);
  const keys = [
    ...keep.slice(0, start),
    ...inserted.map((_, i) => (i < deleteCount ? keep[start + i] : undefined)),
    ...keep.slice(start + deleteCount),
  ];
  const { closed, ghostBefore, ghostAfter, cornerPolicy } = old;
  writeChain(
    world,
    old.body,
    handle,
    vertices,
    {
      closed,
      ...(cornerPolicy !== undefined && { cornerPolicy }),
      ...(ghostBefore && { ghostBefore }),
      ...(ghostAfter && { ghostAfter }),
    },
    old,
    keys
  );
}

function segmentAt(chain: ChainRecord, index: number) {
  if (!Number.isSafeInteger(index) || index < 0 || index >= chain.handles.length)
    throw new RangeError('invalid chain segment index');
  return chain.handles[index]!;
}

/** Return the current numeric coefficients for one segment. */
export function getChainMaterial(
  world: World,
  handle: ChainHandle,
  index: number
): {
  friction: number;
  restitution: number;
  rollingResistance: number;
  rollingFriction: number;
  spinningFriction: number;
  youngModulus?: number;
  poissonRatio?: number;
  adhesion?: number;
  userMaterialId?: number;
} {
  const segment = getCollider(world, segmentAt(live(world, handle), index))!;
  return {
    friction: segment.friction,
    restitution: segment.restitution,
    rollingResistance: segment.rollingResistance ?? 0,
    rollingFriction: segment.rollingFriction ?? 0,
    spinningFriction: segment.spinningFriction ?? 0,
    ...(segment.youngModulus !== undefined && { youngModulus: segment.youngModulus }),
    ...(segment.poissonRatio !== undefined && { poissonRatio: segment.poissonRatio }),
    ...(segment.adhesion !== undefined && { adhesion: segment.adhesion }),
    ...(segment.userMaterialId !== undefined && { userMaterialId: segment.userMaterialId }),
  };
}

/** Patch one segment, or the entire chain when the index is omitted. */
export function setChainMaterial(
  world: World,
  handle: ChainHandle,
  material: ChainMaterial,
  index?: number
): void {
  const chain = live(world, handle);
  const handles = index === undefined ? chain.handles : [segmentAt(chain, index)];
  const patch = readChainMaterial(material);
  for (const h of handles) setColliderMaterial(world, h, patch);
}

/** Detach all segments without disturbing other chains or colliders. */
export function removeChain(world: World, handle: ChainHandle): void {
  const chain = live(world, handle);
  commitChainSegments(world, chain.body, handle, chain.handles, [], []);
  world.colliders.chains!.byHandle.delete(handle);
}
