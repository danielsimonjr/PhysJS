[PhysJS Reference](../../index.md) / [Collision](index.md) / RayCastHit

# RayCastHit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:256`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/queries.ts#L256)

**Usage**

```ts
interface RayCastHit
```

A hit on a finite segment, including its parameter along the original translation.

## Import

```ts
import type { RayCastHit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RayCastHit
```

## Public Members

<a id="member-fraction"></a>
- `readonly fraction: number` — *Unverified: no doc comment*
<a id="member-feature"></a>
- `readonly feature?: ShapeFeature` — *Unverified: no doc comment*
<a id="member-localpoint"></a>
- `readonly localPoint?: readonly [number, number, number]` — *Unverified: no doc comment*
<a id="member-collider"></a>
- `readonly collider: ColliderHandle` — Collider hit.
<a id="member-body"></a>
- `readonly body: BodyHandle` — Body of the collider.
<a id="member-distance"></a>
- `readonly distance: number` — Distance along the ray, metres.
<a id="member-point"></a>
- `readonly point: readonly [number, number, number]` — Hit point, metres.
<a id="member-normal"></a>
- `readonly normal: readonly [number, number, number]` — Unit surface normal at the hit, facing the ray origin.

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L256`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/queries.ts#L256)

<!-- END GENERATED -->
