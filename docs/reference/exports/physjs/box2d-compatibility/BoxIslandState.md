[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxIslandState

# BoxIslandState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-islands.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/box-islands.ts#L19)

**Usage**

```ts
interface BoxIslandState
```

Native body ordering in each awake island and sleeping solver set.

## Import

```ts
import type { BoxIslandState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxIslandState
```

## Public Members

<a id="member-extents"></a>
- `readonly extents?: ReadonlyMap<BodyHandle, readonly number[]>` — Radius in 2D, three native-axis extents in 3D. May predate the current shapes when a mass update was deferred.
<a id="member-speculative"></a>
- `readonly speculative?: readonly (readonly [ColliderHandle, ColliderHandle])[]` — Solid ordered manifolds outside the geometric touch cache, including pairs temporarily absent from the graph while both endpoints sleep.
<a id="member-wakecontacts"></a>
- `readonly wakeContacts?: BoxContactState` — Planar resident contact order for WakeTouching, when the solver graph and creation-time subscriptions are both disabled.
<a id="member-islands"></a>
- `readonly islands: readonly (readonly BodyHandle[])[]` — *Unverified: no doc comment*
<a id="member-sleeping"></a>
- `readonly sleeping: ReadonlyMap<number, readonly BodyHandle[]>` — *Unverified: no doc comment*
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-topology"></a>
- `readonly topology?: { readonly slots: ReadonlyMap<BodyHandle, number>; readonly free: readonly number[]; readonly dirty: readonly number[]; readonly pending?: number; }` — Solver-independent native island slots, keyed by the first member.
<a id="member-statics"></a>
- `readonly statics?: ReadonlyMap<BodyHandle, { readonly canSleep: boolean; readonly threshold: number; }>` — *Unverified: no doc comment*
<a id="member-kinematics"></a>
- `readonly kinematics: ReadonlyMap<BodyHandle, { readonly canSleep: boolean; readonly threshold: number; }>` — *Unverified: no doc comment*

## See Also

[`BoxBodyEvent`](BoxBodyEvent.md) · [`BoxSleepEvent`](BoxSleepEvent.md) · [`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-islands.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/box-islands.ts#L19)

<!-- END GENERATED -->
