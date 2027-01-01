[PhysJS Reference](../../index.md) / [Collision](index.md) / timeOfImpact

# timeOfImpact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:421`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shape-pair.ts#L421)

**Usage**

```ts
timeOfImpact(a, b, options)
```

Earliest approach of two independently translating and rotating shapes. Returns undefined if the supplied motions miss over [0,maxFraction].

## Import

```ts
import { timeOfImpact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function timeOfImpact(a: ShapeMotion, b: ShapeMotion, options?: ImpactOptions): ShapeImpact | undefined
```

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L421`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shape-pair.ts#L421)

<!-- END GENERATED -->
