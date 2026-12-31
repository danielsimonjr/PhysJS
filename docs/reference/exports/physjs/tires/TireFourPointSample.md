[PhysJS Reference](../../index.md) / [Tires](index.md) / TireFourPointSample

# TireFourPointSample

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tire-four-point.ts:23`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/tire-four-point.ts#L23)

**Usage**

```ts
interface TireFourPointSample
```

One contributing projection. These are geometric samples, with no separate load.

## Import

```ts
import type { TireFourPointSample } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TireFourPointSample
```

## Public Members

<a id="member-probe"></a>
- `readonly probe: "forward" | "backward" | "positiveAxle" | "negativeAxle"` — *Unverified: no doc comment*
<a id="member-depth"></a>
- `readonly depth: number` — *Unverified: no doc comment*
<a id="member-hit"></a>
- `readonly hit: RayHit` — *Unverified: no doc comment*

## See Also

[`sampleTireFourPoint`](sampleTireFourPoint.md) · [`TireFourPointContact`](TireFourPointContact.md) · [`TireFourPointOptions`](TireFourPointOptions.md) · [`applyShellTire`](applyShellTire.md) · [`ChronoFialaModel`](ChronoFialaModel.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tire-four-point.ts#L23`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/tire-four-point.ts#L23)

<!-- END GENERATED -->
