[PhysJS Reference](../../index.md) / [Collision](index.md) / castShapePair

# castShapePair

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:304`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/shape-pair.ts#L304)

**Usage**

```ts
castShapePair(a, b, options?)
```

Sweep two fixed-orientation shapes with independent velocities. The sweep parameter is seconds, so a long horizon does not scale the velocities. Compute local witnesses in B's translating frame before adding a large world offset, preserving sub-coordinate features on distant bodies.

## Import

```ts
import { castShapePair } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function castShapePair(a: TranslatingShape, b: TranslatingShape, options?: PairCastOptions): PairCastHit | undefined
```

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md) · [`sampleShapeMotion`](sampleShapeMotion.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L304`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/shape-pair.ts#L304)

<!-- END GENERATED -->
