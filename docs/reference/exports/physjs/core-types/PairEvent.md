[PhysJS Reference](../../index.md) / [Core Types](index.md) / PairEvent

# PairEvent

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`core/src/types/events.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/events.ts#L41)

**Usage**

```ts
type PairEvent
```

An overlap transition, impact or contact force.

## Import

```ts
import type { PairEvent } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type PairEvent =
  | (PairHandles & { readonly type: Exclude<PairEventName, 'contactForce' | 'hit'> })
  | ContactForceEvent
  | HitEvent;
```

## See Also

[`BodyEvent`](BodyEvent.md) · [`ContactForceEvent`](ContactForceEvent.md) · [`HitEvent`](HitEvent.md) · [`JointThresholdEvent`](JointThresholdEvent.md) · [`PhysicsEvent`](PhysicsEvent.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/events.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/events.ts#L41)

<!-- END GENERATED -->
