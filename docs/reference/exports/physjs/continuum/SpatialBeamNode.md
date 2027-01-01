[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialBeamNode

# SpatialBeamNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-beam.ts:162`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/spatial-beam.ts#L162)

**Usage**

```ts
interface SpatialBeamNode
```

Beam node in three dimensions.

## Import

```ts
import type { SpatialBeamNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialBeamNode
```

## Public Members

<a id="member-inertiatensor"></a>
- `readonly inertiaTensor?: readonly (readonly number[])[]` — Additional body inertia about the node in reference axes (kg m²). Supply either this symmetric positive definite tensor or scalar inertia.
<a id="member-inertia"></a>
- `readonly inertia?: number` — Extra isotropic lumped rotary inertia in kg m².
<a id="member-prescribed"></a>
- `readonly prescribed?: readonly number[]` — World displacement and rotation vector target in m and rad, on fixed axes.
<a id="member-localtorque"></a>
- `readonly localTorque?: readonly number[]` — Additional follower torque in the node frame, initially aligned with the world.
<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass?: number` — Optional point mass (kg) and principal moments about world axes (kg m²).
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Restrain translations x, y, z followed by rotations about x, y, z.
<a id="member-load"></a>
- `readonly load?: readonly number[]` — World force (N) followed by moment (N m).

## See Also

[`createSparseSpatialBeam`](createSparseSpatialBeam.md) · [`createSpatialBeam`](createSpatialBeam.md) · [`solveSparseSpatialBeam`](solveSparseSpatialBeam.md) · [`solveSpatialBeam`](solveSpatialBeam.md) · [`SparseSpatialBeam`](SparseSpatialBeam.md) · [`sparseSpatialBeamResponse`](sparseSpatialBeamResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-beam.ts#L162`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/spatial-beam.ts#L162)

<!-- END GENERATED -->
