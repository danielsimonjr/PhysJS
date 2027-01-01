[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialSurfaceResponse

# SpatialSurfaceResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-surface.ts:89`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/spatial-surface.ts#L89)

**Usage**

```ts
interface SpatialSurfaceResponse
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { SpatialSurfaceResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialSurfaceResponse
```

## Public Members

<a id="member-force"></a>
- `readonly force: Float64Array<ArrayBufferLike>` — Equivalent world forces and moments in global DOF order.
<a id="member-projected"></a>
- `readonly projected: Float64Array<ArrayBufferLike>` — Before active-control mapping, in the same world axes.
<a id="member-wetarea"></a>
- `readonly wetArea: Float64Array<ArrayBufferLike>` — Current wetted area in m² per field with a hydrostatic component.
<a id="member-tangent"></a>
- `readonly tangent: number[][]` — Derivative of force with respect to translations and left rotations.

## See Also

[`setSpatialShellSurfaceScale`](setSpatialShellSurfaceScale.md) · [`ShellHydrostaticLoad`](ShellHydrostaticLoad.md) · [`sparseSpatialShellSurfaceResponse`](sparseSpatialShellSurfaceResponse.md) · [`SparseSpatialSurfaceResponse`](SparseSpatialSurfaceResponse.md) · [`SpatialShellSurfaceLoad`](SpatialShellSurfaceLoad.md) · [`spatialShellSurfaceResponse`](spatialShellSurfaceResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-surface.ts#L89`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/spatial-surface.ts#L89)

<!-- END GENERATED -->
