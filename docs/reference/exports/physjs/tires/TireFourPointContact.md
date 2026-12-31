[PhysJS Reference](../../index.md) / [Tires](index.md) / TireFourPointContact

# TireFourPointContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tire-four-point.ts:29`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/tire-four-point.ts#L29)

**Usage**

```ts
interface TireFourPointContact
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TireFourPointContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TireFourPointContact
```

## Public Members

<a id="member-center"></a>
- `readonly center: Vec` — Solved hub centre and rolling frame in world coordinates.
<a id="member-forward"></a>
- `readonly forward: Vec` — *Unverified: no doc comment*
<a id="member-lateral"></a>
- `readonly lateral: Vec` — *Unverified: no doc comment*
<a id="member-camber"></a>
- `readonly camber: number` — *Unverified: no doc comment*
<a id="member-depth"></a>
- `readonly depth: number` — Mean of the accepted penetration distances (m).
<a id="member-hit"></a>
- `readonly hit: RayHit` — One contact at the average horizontal projection onto the terrain.
<a id="member-samples"></a>
- `readonly samples: readonly TireFourPointSample[]` — Up to four accepted probes in projection order.

## See Also

[`sampleTireFourPoint`](sampleTireFourPoint.md) · [`TireFourPointOptions`](TireFourPointOptions.md) · [`TireFourPointSample`](TireFourPointSample.md) · [`applyShellTire`](applyShellTire.md) · [`ChronoFialaModel`](ChronoFialaModel.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tire-four-point.ts#L29`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/tire-four-point.ts#L29)

<!-- END GENERATED -->
