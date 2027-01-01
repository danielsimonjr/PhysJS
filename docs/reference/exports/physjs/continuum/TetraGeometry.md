[PhysJS Reference](../../index.md) / [Continuum](index.md) / TetraGeometry

# TetraGeometry

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/quadratic-tetra.ts:27`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/quadratic-tetra.ts#L27)

**Usage**

```ts
interface TetraGeometry
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TetraGeometry } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TetraGeometry
```

## Public Members

<a id="member-maps"></a>
- `readonly maps: MapVertices` — Reference Jacobian columns at each corner, affine in barycentric coordinates.
<a id="member-stiffnessmaps"></a>
- `readonly stiffnessMaps?: MapVertices` — Alternate reference Jacobian columns for the Chrono 10 linear convention.
<a id="member-massvolume"></a>
- `readonly massVolume: number` — Reference volume in the selected mass calculation.
<a id="member-sign"></a>
- `readonly sign: number` — *Unverified: no doc comment*
<a id="member-integration"></a>
- `readonly integration: readonly { volume: number; coordinates?: Vec; gradients: Matrix; physicalGradients?: Matrix; }[]` — *Unverified: no doc comment*

## See Also

[`tetraFaceForces`](tetraFaceForces.md) · [`tetraPoint`](tetraPoint.md) · [`tetraVolume`](tetraVolume.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/quadratic-tetra.ts#L27`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/quadratic-tetra.ts#L27)

<!-- END GENERATED -->
