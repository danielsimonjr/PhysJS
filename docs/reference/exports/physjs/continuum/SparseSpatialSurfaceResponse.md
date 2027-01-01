[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseSpatialSurfaceResponse

# SparseSpatialSurfaceResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-surface.ts:99`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/spatial-surface.ts#L99)

**Usage**

```ts
interface SparseSpatialSurfaceResponse
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { SparseSpatialSurfaceResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseSpatialSurfaceResponse
```

## Public Members

<a id="member-tangent"></a>
- `readonly tangent: CsrMatrix` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: Float64Array<ArrayBufferLike>` — Equivalent world forces and moments in global DOF order.
<a id="member-projected"></a>
- `readonly projected: Float64Array<ArrayBufferLike>` — Before active-control mapping, in the same world axes.
<a id="member-wetarea"></a>
- `readonly wetArea: Float64Array<ArrayBufferLike>` — Current wetted area in m² per field with a hydrostatic component.

## See Also

[`setSpatialShellSurfaceScale`](setSpatialShellSurfaceScale.md) · [`ShellHydrostaticLoad`](ShellHydrostaticLoad.md) · [`sparseSpatialShellSurfaceResponse`](sparseSpatialShellSurfaceResponse.md) · [`SpatialShellSurfaceLoad`](SpatialShellSurfaceLoad.md) · [`spatialShellSurfaceResponse`](spatialShellSurfaceResponse.md) · [`SpatialSurfaceResponse`](SpatialSurfaceResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-surface.ts#L99`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/spatial-surface.ts#L99)

<!-- END GENERATED -->
