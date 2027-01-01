[PhysJS Reference](../../index.md) / [Collision](index.md) / ShapeCastHit

# ShapeCastHit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:1021`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/queries.ts#L1021)

**Usage**

```ts
interface ShapeCastHit
```

Contact information from a swept shape query.

## Import

```ts
import type { ShapeCastHit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShapeCastHit
```

## Public Members

<a id="member-distance"></a>
- `readonly distance: number` — Length travelled by the pivot up to impact, including any reversal.
<a id="member-shapepoint"></a>
- `readonly shapePoint: readonly [number, number, number]` — World-space witness on the swept shape. The obstacle witness is point.
<a id="member-fraction"></a>
- `readonly fraction: number` — Fraction of the supplied time interval, from 0 to 1.
<a id="member-initialoverlap"></a>
- `readonly initialOverlap: boolean` — *Unverified: no doc comment*
<a id="member-collider"></a>
- `readonly collider: ColliderHandle` — Collider hit.
<a id="member-body"></a>
- `readonly body: BodyHandle` — Body of the collider.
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
- Source [`functions/src/collision/queries.ts#L1021`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/queries.ts#L1021)

<!-- END GENERATED -->
