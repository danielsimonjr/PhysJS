[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellHydrostaticLoad

# ShellHydrostaticLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-surface.ts:34`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/spatial-surface.ts#L34)

**Usage**

```ts
interface ShellHydrostaticLoad
```

Still fluid pressure vanishes at the plane through point normal to gravity.

## Import

```ts
import type { ShellHydrostaticLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellHydrostaticLoad
```

## Public Members

<a id="member-density"></a>
- `readonly density: number` — Fluid density in kg/m³.
<a id="member-point"></a>
- `readonly point: readonly number[]` — Any point on the free surface, in world metres.
<a id="member-gravity"></a>
- `readonly gravity: readonly number[]` — Nonzero world acceleration toward increasing depth in m/s².
<a id="member-integration"></a>
- `readonly integration?: "clipped" | "gauss"` — Clip to the immersed region by default. Fixed Gauss sampling is available for native comparison and reference-area loads.

## See Also

[`setSpatialShellSurfaceScale`](setSpatialShellSurfaceScale.md) · [`sparseSpatialShellSurfaceResponse`](sparseSpatialShellSurfaceResponse.md) · [`SparseSpatialSurfaceResponse`](SparseSpatialSurfaceResponse.md) · [`SpatialShellSurfaceLoad`](SpatialShellSurfaceLoad.md) · [`spatialShellSurfaceResponse`](spatialShellSurfaceResponse.md) · [`SpatialSurfaceResponse`](SpatialSurfaceResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-surface.ts#L34`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/spatial-surface.ts#L34)

<!-- END GENERATED -->
