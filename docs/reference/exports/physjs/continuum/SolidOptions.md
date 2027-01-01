[PhysJS Reference](../../index.md) / [Continuum](index.md) / SolidOptions

# SolidOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/solid.ts:57`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/solid.ts#L57)

**Usage**

```ts
interface SolidOptions
```

Mesh and material inputs for a solid.

## Import

```ts
import type { SolidOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SolidOptions
```

## Public Members

<a id="member-elements"></a>
- `readonly elements: readonly ((TetraElement | QuadraticTetraElement | HexaElement | TrussElement) & { readonly secondInvariantFraction?: number; })[]` — For Mooney–Rivlin, specify C01/(C10+C01) on each volume element. Use mooneyRivlin(c10,c01,bulkModulus?) to derive the input fields.
<a id="member-material"></a>
- `readonly material?: SolidMaterial` — Compressible neo-Hookean (default), Saint Venant–Kirchhoff, Mooney–Rivlin or corotational solids.
<a id="member-corotation"></a>
- `readonly corotation?: SolidCorotation` — Only for corotational materials. The Chrono convention uses its own linear quadrature and default lumped mass.
<a id="member-damping"></a>
- `readonly damping?: number` — Mass-proportional damping coefficient in 1/s.
<a id="member-massmodel"></a>
- `readonly massModel?: "consistent" | "lumped"` — Consistent inertia is required with curvature and selected automatically in that case. Other meshes default to lumped inertia.
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — Body acceleration in m/s². Defaults to zero for load cases.
<a id="member-nodes"></a>
- `readonly nodes: readonly StructureNode[]` — *Unverified: no doc comment*

## See Also

[`chronoHexaEASForces`](chronoHexaEASForces.md) · [`createSolid`](createSolid.md) · [`createSparseSolid`](createSparseSolid.md) · [`Solid`](Solid.md) · [`SolidCorotation`](SolidCorotation.md) · [`SolidElementResponse`](SolidElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/solid.ts#L57`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/solid.ts#L57)

<!-- END GENERATED -->
