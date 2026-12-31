[PhysJS Reference](../../index.md) / [Core Types](index.md) / BodyEvent

# BodyEvent

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/events.ts:46`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/core/src/types/events.ts#L46)

**Usage**

```ts
interface BodyEvent
```

A body fell asleep or woke up.

## Import

```ts
import type { BodyEvent } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface BodyEvent
```

## Public Members

<a id="member-type"></a>
- `readonly type: "sleep" | "wake"` — Event type.
<a id="member-body"></a>
- `readonly body: BodyHandle` — The body.

## See Also

[`ContactForceEvent`](ContactForceEvent.md) · [`HitEvent`](HitEvent.md) · [`PairEvent`](PairEvent.md) · [`PhysicsEvent`](PhysicsEvent.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/events.ts#L46`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/core/src/types/events.ts#L46)

<!-- END GENERATED -->
