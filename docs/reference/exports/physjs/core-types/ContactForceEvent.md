[PhysJS Reference](../../index.md) / [Core Types](index.md) / ContactForceEvent

# ContactForceEvent

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/events.ts:31`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/events.ts#L31)

**Usage**

```ts
interface ContactForceEvent
```

Normal forces acting on collider B over one solver step, in newtons.

## Import

```ts
import type { ContactForceEvent } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ContactForceEvent
```

## Public Members

<a id="member-type"></a>
- `readonly type: "contactForce"` — *Unverified: no doc comment*
<a id="member-totalforce"></a>
- `readonly totalForce: readonly [number, number, number]` — *Unverified: no doc comment*
<a id="member-totalforcemagnitude"></a>
- `readonly totalForceMagnitude: number` — *Unverified: no doc comment*
<a id="member-maxforcedirection"></a>
- `readonly maxForceDirection: readonly [number, number, number]` — *Unverified: no doc comment*
<a id="member-maxforcemagnitude"></a>
- `readonly maxForceMagnitude: number` — *Unverified: no doc comment*
<a id="member-pointcount"></a>
- `readonly pointCount: number` — *Unverified: no doc comment*
<a id="member-collidera"></a>
- `readonly colliderA: ColliderHandle` — Lower collider handle of the pair.
<a id="member-colliderb"></a>
- `readonly colliderB: ColliderHandle` — Higher collider handle of the pair.
<a id="member-bodya"></a>
- `readonly bodyA: BodyHandle` — Body of `colliderA`.
<a id="member-bodyb"></a>
- `readonly bodyB: BodyHandle` — Body of `colliderB`.

## See Also

[`BodyEvent`](BodyEvent.md) · [`HitEvent`](HitEvent.md) · [`JointThresholdEvent`](JointThresholdEvent.md) · [`PairEvent`](PairEvent.md) · [`PhysicsEvent`](PhysicsEvent.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/events.ts#L31`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/events.ts#L31)

<!-- END GENERATED -->
