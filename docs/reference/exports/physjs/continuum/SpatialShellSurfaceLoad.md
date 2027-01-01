[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialShellSurfaceLoad

# SpatialShellSurfaceLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-surface.ts:48`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/spatial-surface.ts#L48)

**Usage**

```ts
interface SpatialShellSurfaceLoad
```

A field on one quadrilateral. Use uniform values or one value per corner in the same order as the element's nodes.

## Import

```ts
import type { SpatialShellSurfaceLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialShellSurfaceLoad
```

## Public Members

<a id="member-element"></a>
- `readonly element: number` — *Unverified: no doc comment*
<a id="member-zeta"></a>
- `readonly zeta?: number` — Position through the thickness from −1 to +1. Defaults to zero.
<a id="member-pressure"></a>
- `readonly pressure?: number | readonly number[]` — Signed pressure along the current positive normal in Pa.
<a id="member-hydrostatic"></a>
- `readonly hydrostatic?: ShellHydrostaticLoad` — *Unverified: no doc comment*
<a id="member-traction"></a>
- `readonly traction?: VectorField` — World force per unit area in N/m².
<a id="member-couple"></a>
- `readonly couple?: VectorField` — World couple density in N m/m².
<a id="member-area"></a>
- `readonly area?: "reference" | "current"` — *Unverified: no doc comment*
<a id="member-order"></a>
- `readonly order?: 1 | 2 | 3 | 4 | 5 | 7` — *Unverified: no doc comment*
<a id="member-convention"></a>
- `readonly convention?: "consistent" | "chrono-10"` — Chrono 10 Reissner4 nominal area, node-axis moments and active blocks. Applies only to midsurface fields.
<a id="member-scale"></a>
- `readonly scale?: number` — Multiplier on all components, initially one.

## See Also

[`setSpatialShellSurfaceScale`](setSpatialShellSurfaceScale.md) · [`ShellHydrostaticLoad`](ShellHydrostaticLoad.md) · [`sparseSpatialShellSurfaceResponse`](sparseSpatialShellSurfaceResponse.md) · [`SparseSpatialSurfaceResponse`](SparseSpatialSurfaceResponse.md) · [`spatialShellSurfaceResponse`](spatialShellSurfaceResponse.md) · [`SpatialSurfaceResponse`](SpatialSurfaceResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-surface.ts#L48`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/spatial-surface.ts#L48)

<!-- END GENERATED -->
