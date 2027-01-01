[PhysJS Reference](../../index.md) / [Dynamics](index.md) / CharacterHit

# CharacterHit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:71`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/dynamics/controller.ts#L71)

**Usage**

```ts
interface CharacterHit
```

Contact detected during character motion.

## Import

```ts
import type { CharacterHit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CharacterHit
```

## Public Members

<a id="member-applied"></a>
- `readonly applied: number[]` — Displacement of this segment up to impact.
<a id="member-remaining"></a>
- `readonly remaining: number[]` — Displacement left on this segment, before projection.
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

[`applyRayWheel`](applyRayWheel.md) · [`CharacterAutostep`](CharacterAutostep.md) · [`CharacterMove`](CharacterMove.md) · [`CharacterOptions`](CharacterOptions.md) · [`CharacterProposal`](CharacterProposal.md) · [`CharacterPush`](CharacterPush.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L71`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/dynamics/controller.ts#L71)

<!-- END GENERATED -->
