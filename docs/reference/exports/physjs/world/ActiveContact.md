[PhysJS Reference](../../index.md) / [World](index.md) / ActiveContact

# ActiveContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:91`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/observations.ts#L91)

**Usage**

```ts
interface ActiveContact
```

Contact pair and solver data from the last detection pass.

## Import

```ts
import type { ActiveContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ActiveContact
```

## Public Members

<a id="member-key"></a>
- `readonly key: string` — Pair key used by the solver. Reused if the same colliders meet again.
<a id="member-impulses"></a>
- `readonly impulses: readonly CachedImpulse[]` — Last warm-start data if present. A filtered response may have no impulses.
<a id="member-silentstart"></a>
- `readonly silentStart?: true` — No begin event was emitted. Used to suppress an unmatched end on removal.
<a id="member-collidera"></a>
- `readonly colliderA: ColliderHandle` — Lower collider handle.
<a id="member-colliderb"></a>
- `readonly colliderB: ColliderHandle` — Higher collider handle.
<a id="member-bodya"></a>
- `readonly bodyA: BodyHandle` — Body of `colliderA`.
<a id="member-bodyb"></a>
- `readonly bodyB: BodyHandle` — Body of `colliderB`.

## See Also

[`BodyMoveEvent`](BodyMoveEvent.md) · [`BodySensorOverlap`](BodySensorOverlap.md) · [`getBodyContacts`](getBodyContacts.md) · [`getBodySensorOverlaps`](getBodySensorOverlaps.md) · [`getColliderContacts`](getColliderContacts.md) · [`getSensorOverlaps`](getSensorOverlaps.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L91`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/observations.ts#L91)

<!-- END GENERATED -->
