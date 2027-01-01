[PhysJS Reference](../../index.md) / [Core Types](index.md) / HitEvent

# HitEvent

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/events.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/core/src/types/events.ts#L19)

**Usage**

```ts
interface HitEvent
```

A solved impact, reported at the fastest approaching point of a manifold.

## Import

```ts
import type { HitEvent } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HitEvent
```

## Public Members

<a id="member-type"></a>
- `readonly type: "hit"` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: readonly [number, number, number]` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `readonly normal: readonly [number, number, number]` — Unit normal from collider A toward B.
<a id="member-approachspeed"></a>
- `readonly approachSpeed: number` — Closing velocity measured before the velocity solve, m/s.
<a id="member-normalimpulse"></a>
- `readonly normalImpulse: number` — *Unverified: no doc comment*
<a id="member-collidera"></a>
- `readonly colliderA: ColliderHandle` — Lower collider handle of the pair.
<a id="member-colliderb"></a>
- `readonly colliderB: ColliderHandle` — Higher collider handle of the pair.
<a id="member-bodya"></a>
- `readonly bodyA: BodyHandle` — Body of `colliderA`.
<a id="member-bodyb"></a>
- `readonly bodyB: BodyHandle` — Body of `colliderB`.

## See Also

[`BodyEvent`](BodyEvent.md) · [`ContactForceEvent`](ContactForceEvent.md) · [`PairEvent`](PairEvent.md) · [`PhysicsEvent`](PhysicsEvent.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/events.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/core/src/types/events.ts#L19)

<!-- END GENERATED -->
