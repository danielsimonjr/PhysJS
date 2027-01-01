[PhysJS Reference](../../index.md) / [Continuum](index.md) / StructureOptions

# StructureOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/structure.ts:119`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/structure.ts#L119)

**Usage**

```ts
interface StructureOptions
```

Geometry, materials and loads for the structure.

## Import

```ts
import type { StructureOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface StructureOptions
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly StructureNode[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly (TetraElement | QuadraticTetraElement | HexaElement | TrussElement)[]` — *Unverified: no doc comment*
<a id="member-quadraticconvention"></a>
- `readonly quadraticConvention?: "chrono-10" | "isoparametric"` — Chrono 10 uses a distinct stiffness geometry and corner volume on ten-node tetrahedra. It uses the quadrature volume for lumped inertia on reduced twenty-node hexahedra.
<a id="member-massmodel"></a>
- `readonly massModel?: "consistent" | "lumped"` — Consistent inertia is required with curvature and selected automatically in that case. Other meshes default to lumped inertia.
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — Body acceleration in m/s². Defaults to zero for load cases.
<a id="member-damping"></a>
- `readonly damping?: number` — Mass-proportional damping coefficient in 1/s.

## See Also

[`createSparseStructure`](createSparseStructure.md) · [`createStructure`](createStructure.md) · [`elementStress`](elementStress.md) · [`ElementStress`](ElementStress-type-2.md) · [`HexaCurvature`](HexaCurvature-interface-2.md) · [`HexaElement`](HexaElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/structure.ts#L119`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/structure.ts#L119)

<!-- END GENERATED -->
