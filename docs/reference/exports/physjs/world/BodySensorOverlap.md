[PhysJS Reference](../../index.md) / [World](index.md) / BodySensorOverlap

# BodySensorOverlap

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:137`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/observations.ts#L137)

**Usage**

```ts
interface BodySensorOverlap
```

Active sensor overlap pair involving a queried body.

## Import

```ts
import type { BodySensorOverlap } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BodySensorOverlap
```

## Public Members

<a id="member-sensor"></a>
- `readonly sensor: ColliderHandle` — *Unverified: no doc comment*
<a id="member-sensorbody"></a>
- `readonly sensorBody: BodyHandle` — *Unverified: no doc comment*
<a id="member-visitor"></a>
- `readonly visitor: ColliderHandle` — *Unverified: no doc comment*
<a id="member-visitorbody"></a>
- `readonly visitorBody: BodyHandle` — *Unverified: no doc comment*

## See Also

[`ActiveContact`](ActiveContact.md) · [`BodyMoveEvent`](BodyMoveEvent.md) · [`getBodyContacts`](getBodyContacts.md) · [`getBodySensorOverlaps`](getBodySensorOverlaps.md) · [`getColliderContacts`](getColliderContacts.md) · [`getSensorOverlaps`](getSensorOverlaps.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L137`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/observations.ts#L137)

<!-- END GENERATED -->
