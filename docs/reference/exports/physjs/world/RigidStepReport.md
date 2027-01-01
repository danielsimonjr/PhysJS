[PhysJS Reference](../../index.md) / [World](index.md) / RigidStepReport

# RigidStepReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:29`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/observations.ts#L29)

**Usage**

```ts
interface RigidStepReport
```

Body motion and event data from one rigid step.

## Import

```ts
import type { RigidStepReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RigidStepReport
```

## Public Members

<a id="member-moves"></a>
- `readonly moves: readonly BodyMoveEvent[]` — Final poses of enabled awake non-static bodies, including bodies just put to sleep.
<a id="member-events"></a>
- `readonly events: readonly PhysicsEvent[]` — Newly queued events, also available to drainEvents.
<a id="member-contacts"></a>
- `readonly contacts: readonly SolvedContact[]` — Each solved point, including substeps. Independent of warm starting.

## See Also

[`ActiveContact`](ActiveContact.md) · [`BodyMoveEvent`](BodyMoveEvent.md) · [`BodySensorOverlap`](BodySensorOverlap.md) · [`getBodyContacts`](getBodyContacts.md) · [`getBodySensorOverlaps`](getBodySensorOverlaps.md) · [`getColliderContacts`](getColliderContacts.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L29`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/observations.ts#L29)

<!-- END GENERATED -->
