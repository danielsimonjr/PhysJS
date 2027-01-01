[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxSweepState

# BoxSweepState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-sensors.ts:26`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/box-sensors.ts#L26)

**Usage**

```ts
interface BoxSweepState
```

Native sweep traversal for deferred continuous collision detection.

## Import

```ts
import type { BoxSweepState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxSweepState
```

## Public Members

<a id="member-dims"></a>
- `readonly dims: 2 | 3` — *Unverified: no doc comment*
<a id="member-sleep"></a>
- `readonly sleep?: BoxIslandState` — Component and sleeping set order for frame-wide sleep decisions.
<a id="member-shapeslots"></a>
- `readonly shapeSlots?: BoxShapeSlots` — Box2D child IDs, generations and reusable slots.
<a id="member-bodies"></a>
- `readonly bodies?: ReadonlyMap<bigint, BodyHandle>` — Native body IDs at the checkpoint, including disabled and sleeping bodies.
<a id="member-safetyfactors"></a>
- `readonly safetyFactors?: ReadonlyMap<bigint, number>` — Motion settings by native body ID for restores after slot reuse.
<a id="member-fastrotation"></a>
- `readonly fastRotation?: ReadonlySet<bigint>` — *Unverified: no doc comment*
<a id="member-awakebodies"></a>
- `readonly awakeBodies?: readonly BodyHandle[]` — Bound PhysJS handles in dense native awake-set order, including kinematic targets.
<a id="member-bodyshapes"></a>
- `readonly bodyShapes?: ReadonlyMap<BodyHandle, readonly bigint[]>` — Source shape IDs, newest first. Only bodies with multiple bound shapes appear here. Older sensor checkpoints use binding insertion order.
<a id="member-launchbounds"></a>
- `readonly launchBounds?: ReadonlyMap<ColliderHandle, Aabb>` — Recorded shape launch boxes, including unpadded endpoints after a free sweep. Keyed by each native dynamic shape's first collider. Older checkpoints reconstruct speculative launch boxes from the current body poses.
<a id="member-discovery"></a>
- `readonly discovery: { readonly trees: { root: number; readonly free: number[]; readonly nodes: Map<number, { parent: number; bounds: Aabb; enlarged?: boolean; children?: [number, number]; collider?: ColliderHandle; }>; }[]; readonly moves: ColliderHandle[]; }` — Target proxy traversal for callbacks and the bounded sensor hit buffer.

## See Also

[`BoxSensorEvent`](BoxSensorEvent.md) · [`BoxSensorState`](BoxSensorState.md) · [`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-sensors.ts#L26`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/box-sensors.ts#L26)

<!-- END GENERATED -->
