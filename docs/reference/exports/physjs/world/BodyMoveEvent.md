[PhysJS Reference](../../index.md) / [World](index.md) / BodyMoveEvent

# BodyMoveEvent

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/observations.ts#L21)

**Usage**

```ts
interface BodyMoveEvent
```

Final pose and sleep transition of a body in a rigid step.

## Import

```ts
import type { BodyMoveEvent } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BodyMoveEvent
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation: readonly number[]` — *Unverified: no doc comment*
<a id="member-fellasleep"></a>
- `readonly fellAsleep: boolean` — *Unverified: no doc comment*

## See Also

[`ActiveContact`](ActiveContact.md) · [`getBodyContacts`](getBodyContacts.md) · [`getColliderContacts`](getColliderContacts.md) · [`getSensorOverlaps`](getSensorOverlaps.md) · [`querySensorOverlaps`](querySensorOverlaps.md) · [`RigidStepReport`](RigidStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/observations.ts#L21)

<!-- END GENERATED -->
