[PhysJS Reference](../../index.md) / [Continuum](index.md) / PlanarBeamNode

# PlanarBeamNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/planar-beam.ts:17`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/planar-beam.ts#L17)

**Usage**

```ts
interface PlanarBeamNode
```

Node of a beam in the plane.

## Import

```ts
import type { PlanarBeamNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PlanarBeamNode
```

## Public Members

<a id="member-position"></a>
- `readonly position: readonly number[]` — Reference x and y coordinates in metres.
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Restrain x, y and counterclockwise rotation, respectively.
<a id="member-prescribed"></a>
- `readonly prescribed?: readonly number[]` — Fixed-axis targets in m, m and rad.
<a id="member-load"></a>
- `readonly load?: readonly number[]` — Global force components in N and out-of-plane moment in N m.
<a id="member-mass"></a>
- `readonly mass?: number` — Additional point mass in kg and rotational inertia in kg m².
<a id="member-inertia"></a>
- `readonly inertia?: number` — *Unverified: no doc comment*

## See Also

[`createPlanarBeam`](createPlanarBeam.md) · [`createSparsePlanarBeam`](createSparsePlanarBeam.md) · [`PlanarBeam`](PlanarBeam.md) · [`PlanarBeamElement`](PlanarBeamElement.md) · [`PlanarBeamOptions`](PlanarBeamOptions.md) · [`planarBeamResponse`](planarBeamResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/planar-beam.ts#L17`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/planar-beam.ts#L17)

<!-- END GENERATED -->
