[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / SoilLayer

# SoilLayer

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/soil-layers.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/soil-layers.ts#L39)

**Usage**

```ts
type SoilLayer
```

A boundary in metres below the local reference elevation. The deeper material applies at the boundary and down to the next boundary.

## Import

```ts
import type { SoilLayer } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type SoilLayer = { readonly depth: number } & (
  | { readonly materialIndex: number; readonly materialIndices?: never }
  | { readonly materialIndices: readonly number[]; readonly materialIndex?: never }
);
```

## See Also

[`SoilMixingOptions`](SoilMixingOptions.md) · [`applySoil`](applySoil.md) · [`BulldozingOptions`](BulldozingOptions.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil-layers.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/soil-layers.ts#L39)

<!-- END GENERATED -->
