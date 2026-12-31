[PhysJS Reference](../../index.md) / [Collision](index.md) / sampleShapeMotion

# sampleShapeMotion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:402`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/shape-pair.ts#L402)

**Usage**

```ts
sampleShapeMotion(m, fraction)
```

Evaluate shape origin and orientation along the same path as timeOfImpact.

## Import

```ts
import { sampleShapeMotion } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function sampleShapeMotion(m: ShapeMotion, fraction: number): { position: number[]; rotation: number[]; }
```

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L402`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/shape-pair.ts#L402)

<!-- END GENERATED -->
