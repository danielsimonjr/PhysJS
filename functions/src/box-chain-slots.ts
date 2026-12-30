/** Box2D records a chain identifier, but only exposes its child shape IDs
 * through subsequent API calls. Recreate those IDs from the native pool. */
import type { BodyHandle, ChainHandle, ColliderHandle, World } from '@danielsimonjr/physjs-core';

export interface BoxShapeSlots {
  /** Zero-based native world slot. */
  readonly worldIndex: number;
  /** Last issued ID in each free slot, next allocation at the end. */
  readonly free: readonly bigint[];
  /** Oldest to newest attachment order within each body. */
  readonly live: ReadonlyMap<bigint, ColliderHandle>;
  readonly chains: ReadonlyMap<bigint, ChainHandle>;
}

type Parts = ReadonlyMap<bigint, readonly ColliderHandle[]>;
const invalid = () => new RangeError('invalid Box2D shape slot state or bindings');

export function initialShapeSlots(
  worldIndex: number,
  free: bigint[],
  parts: Parts,
  chains: ReadonlyMap<bigint, ChainHandle>,
  newest: ReadonlyMap<BodyHandle, readonly bigint[]>
): BoxShapeSlots {
  // The image lists ordinary shapes and owned segments separately. Use
  // the native body lists when reconstructing their joint attachment order.
  const live = new Map<bigint, ColliderHandle>();
  for (const ids of newest.values())
    for (let i = ids.length - 1; i >= 0; i--) {
      const id = ids[i]!;
      live.set(id, parts.get(id)![0]!);
    }
  for (const [id, handles] of parts) if (!live.has(id)) live.set(id, handles[0]!);
  return { worldIndex, free, live, chains: new Map(chains) };
}

export class PlanarShapePool {
  private readonly free: bigint[];
  private readonly live: Map<bigint, ColliderHandle>;
  private readonly worldTag: bigint;
  private saved: BoxShapeSlots | undefined;
  constructor(
    private readonly world: World,
    private readonly initial: BoxShapeSlots,
    parts: Parts,
    private readonly chains: ReadonlyMap<bigint, ChainHandle>
  ) {
    if (
      world.dims !== 2 ||
      !Number.isInteger(initial.worldIndex) ||
      initial.worldIndex < 0 ||
      initial.worldIndex > 65535 ||
      !(initial.live instanceof Map) ||
      !Array.isArray(initial.free) ||
      !(initial.chains instanceof Map) ||
      initial.live.size !== parts.size ||
      initial.chains.size !== chains.size
    )
      throw invalid();
    this.worldTag = BigInt(initial.worldIndex) << 16n;
    const seen = new Set<bigint>();
    const end = BigInt(parts.size + initial.free.length);
    function claim(id: bigint, tag: bigint) {
      if (
        typeof id !== 'bigint' ||
        (id & 0xffff0000n) !== tag ||
        id >> 32n < 1n ||
        id >> 32n > end ||
        seen.has(id >> 32n)
      )
        throw invalid();
      seen.add(id >> 32n);
    }
    for (const id of initial.free) claim(id, this.worldTag);
    for (const [id, h] of initial.live) {
      claim(id, this.worldTag);
      const handles = parts.get(id);
      if (handles?.length !== 1 || handles[0] !== h) throw invalid();
    }
    for (const [id, h] of initial.chains) if (chains.get(id) !== h) throw invalid();
    this.free = [...initial.free];
    this.live = new Map(initial.live);
  }
  take(h: ColliderHandle, supplied?: bigint) {
    const prior = this.free.pop();
    const id =
      prior === undefined
        ? (BigInt(this.live.size + 1) << 32n) | this.worldTag | 1n
        : (prior & ~0xffffn) | ((prior + 1n) & 0xffffn);
    if (supplied !== undefined && supplied !== id) throw invalid();
    this.live.set(id, h);
    this.saved = undefined;
    return id;
  }
  drop(id: bigint) {
    if (!this.live.delete(id)) throw invalid();
    this.free.push(id);
    this.saved = undefined;
  }
  destroyBody(body: BodyHandle) {
    // Body destruction frees the linked list from its head. DestroyChain
    // instead walks the segments from the first authored edge to the last.
    for (const [id, h] of [...this.live].reverse())
      if (this.world.colliders.byHandle.get(h)?.body === body) this.drop(id);
  }
  checkpoint(): BoxShapeSlots {
    return (this.saved ??= {
      worldIndex: this.initial.worldIndex,
      free: [...this.free],
      live: new Map(this.live),
      chains: new Map(this.chains),
    });
  }
}
