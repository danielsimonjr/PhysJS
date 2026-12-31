[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / SoilLayer

# SoilLayer

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/soil-layers.ts:8`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/soil-layers.ts#L8)

**Usage**

```ts
type SoilLayer
```

A boundary in metres below the local reference elevation. The deeper material applies at the boundary and down to the next boundary.

## Import

```ts
import type { SoilLayer } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
type SoilLayer = { readonly depth: number } & (
  | { readonly materialIndex: number; readonly materialIndices?: never }
  | { readonly materialIndices: readonly number[]; readonly materialIndex?: never }
);
```

## See Also

[`applySoil`](applySoil.md) · [`BulldozingOptions`](BulldozingOptions.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil-layers.ts#L8`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/soil-layers.ts#L8)

<!-- END GENERATED -->
