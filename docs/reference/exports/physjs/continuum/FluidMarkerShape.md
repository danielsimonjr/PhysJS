[PhysJS Reference](../../index.md) / [Continuum](index.md) / FluidMarkerShape

# FluidMarkerShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/fluid-markers.ts:12`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/fluid-markers.ts#L12)

**Usage**

```ts
type FluidMarkerShape
```

Samples in the local frame of an SPH boundary. Plates face +Z, cylinders run along Z.

## Import

```ts
import type { FluidMarkerShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type FluidMarkerShape =
  | { readonly type: 'points'; readonly points: readonly (readonly number[])[] }
  | (Lattice & { readonly type: 'plate'; readonly size: readonly number[] })
  | (Lattice & {
      readonly type: 'box';
      readonly size: readonly number[];
      readonly exterior?: boolean;
      /** Retain repeats on intersecting face grids for a native marker comparison. */
      readonly preserveDuplicates?: boolean;
    })
  | (Lattice & {
      readonly type: 'sphere';
      readonly radius: number;
      readonly exterior?: boolean;
      /** Emulate fused subtraction in r² ...
```

## See Also

[`createFluidMarkers`](createFluidMarkers.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/fluid-markers.ts#L12`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/fluid-markers.ts#L12)

<!-- END GENERATED -->
