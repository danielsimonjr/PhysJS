[PhysJS Reference](../../index.md) / [Collision](index.md) / FeatureProjection

# FeatureProjection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:898`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/queries.ts#L898)

**Usage**

```ts
interface FeatureProjection
```

Nearest surface point and local feature on a scene collider.

## Import

```ts
import type { FeatureProjection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FeatureProjection
```

## Public Members

<a id="member-inside"></a>
- `readonly inside: boolean` — *Unverified: no doc comment*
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
<a id="member-feature"></a>
- `readonly feature: ShapeFeature` — *Unverified: no doc comment*
<a id="member-localpoint"></a>
- `readonly localPoint: Triple` — Same boundary point in the local shape frame.
<a id="member-signeddistance"></a>
- `readonly signedDistance: number` — Negative in the interior.

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L898`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/queries.ts#L898)

<!-- END GENERATED -->
