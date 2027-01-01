[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialBeamInertia

# SpatialBeamInertia

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-beam.ts:557`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/spatial-beam.ts#L557)

**Usage**

```ts
interface SpatialBeamInertia
```

The current nodal inertia and momentum. World components use the same translation-then-rotation order as the spatial load and velocity arrays.

## Import

```ts
import type { SpatialBeamInertia } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialBeamInertia
```

## Public Members

<a id="member-matrix"></a>
- `readonly matrix: number[][]` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset: number[]` — Vector from the node to its mass center, in world axes (m).
<a id="member-linearmomentum"></a>
- `readonly linearMomentum: number[]` — *Unverified: no doc comment*
<a id="member-angularmomentum"></a>
- `readonly angularMomentum: number[]` — Angular momentum about the node, in kg m²/s.
<a id="member-spin"></a>
- `readonly spin: number[]` — Angular momentum about the mass center, in kg m²/s.
<a id="member-kinetic"></a>
- `readonly kinetic: number` — *Unverified: no doc comment*

## See Also

[`createSparseSpatialBeam`](createSparseSpatialBeam.md) · [`createSpatialBeam`](createSpatialBeam.md) · [`solveSparseSpatialBeam`](solveSparseSpatialBeam.md) · [`solveSpatialBeam`](solveSpatialBeam.md) · [`SparseSpatialBeam`](SparseSpatialBeam.md) · [`sparseSpatialBeamResponse`](sparseSpatialBeamResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-beam.ts#L557`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/spatial-beam.ts#L557)

<!-- END GENERATED -->
