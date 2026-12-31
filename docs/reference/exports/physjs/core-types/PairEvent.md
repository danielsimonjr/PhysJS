[PhysJS Reference](../../index.md) / [Core Types](index.md) / PairEvent

# PairEvent

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`core/src/types/events.ts:40`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/core/src/types/events.ts#L40)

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

[`BodyEvent`](BodyEvent.md) · [`ContactForceEvent`](ContactForceEvent.md) · [`HitEvent`](HitEvent.md) · [`PhysicsEvent`](PhysicsEvent.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/events.ts#L40`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/core/src/types/events.ts#L40)

<!-- END GENERATED -->
