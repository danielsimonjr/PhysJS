[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxHitEvent

# BoxHitEvent

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-hits.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/box-hits.ts#L21)

**Usage**

```ts
interface BoxHitEvent
```

A subscribed impact in Box endpoint order. A contact slot can be reused.

## Import

```ts
import type { BoxHitEvent } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxHitEvent
```

## Public Members

<a id="member-frame"></a>
- `readonly frame: number` — *Unverified: no doc comment*
<a id="member-contactslot"></a>
- `readonly contactSlot?: number` — Zero-based broadphase slot when allocated. This is not a durable contact ID.
<a id="member-usermaterialida"></a>
- `readonly userMaterialIdA?: bigint` — Box3D material IDs at the selected manifold point.
<a id="member-usermaterialidb"></a>
- `readonly userMaterialIdB?: bigint` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: readonly [number, number, number]` — World position reconstructed from the final centers and the original anchors.
<a id="member-normal"></a>
- `readonly normal: readonly [number, number, number]` — Direction from A to B at detection.
<a id="member-approachspeed"></a>
- `readonly approachSpeed: number` — Initial approach along the normal in m/s.
<a id="member-collidera"></a>
- `readonly colliderA: ColliderHandle` — *Unverified: no doc comment*
<a id="member-colliderb"></a>
- `readonly colliderB: ColliderHandle` — *Unverified: no doc comment*
<a id="member-bodya"></a>
- `readonly bodyA: BodyHandle` — *Unverified: no doc comment*
<a id="member-bodyb"></a>
- `readonly bodyB: BodyHandle` — *Unverified: no doc comment*
<a id="member-shapeida"></a>
- `readonly shapeIdA?: bigint` — *Unverified: no doc comment*
<a id="member-shapeidb"></a>
- `readonly shapeIdB?: bigint` — *Unverified: no doc comment*

## See Also

[`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md) · [`BoxBodyEvent`](BoxBodyEvent.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-hits.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/box-hits.ts#L21)

<!-- END GENERATED -->
