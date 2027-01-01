[PhysJS Reference](../../index.md) / [Collision](index.md) / BodyCastHit

# BodyCastHit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:94`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/body-queries.ts#L94)

**Usage**

```ts
interface BodyCastHit
```

Swept hit produced by `castBody` or `castBodyAll`.

## Import

```ts
import type { BodyCastHit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BodyCastHit
```

## Public Members

<a id="member-sourcecollider"></a>
- `readonly sourceCollider: ColliderHandle` — Handle of the moving body's collider that struck `collider`.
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

[`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`bodyPartCastOptions`](bodyPartCastOptions.md) · [`BodyPoseOverride`](BodyPoseOverride.md) · [`BodyProjectionOptions`](BodyProjectionOptions.md) · [`BodyQueryFrame`](BodyQueryFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/body-queries.ts#L94`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/body-queries.ts#L94)

<!-- END GENERATED -->
