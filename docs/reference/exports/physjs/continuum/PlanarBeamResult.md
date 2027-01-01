[PhysJS Reference](../../index.md) / [Continuum](index.md) / PlanarBeamResult

# PlanarBeamResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/planar-beam.ts:83`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/planar-beam.ts#L83)

**Usage**

```ts
interface PlanarBeamResult
```

Result of a planar beam calculation.

## Import

```ts
import type { PlanarBeamResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PlanarBeamResult
```

## Public Members

<a id="member-length"></a>
- `length: number` — Current chord length in m and unwrapped rotation from its reference direction in rad.
<a id="member-rotation"></a>
- `rotation: number` — *Unverified: no doc comment*
<a id="member-strain"></a>
- `strain: number` — Chord strain and tensile force in N.
<a id="member-axialforce"></a>
- `axialForce: number` — *Unverified: no doc comment*
<a id="member-shearforce"></a>
- `shearForce: number` — Positive in the left normal direction at the first node, in N.
<a id="member-moments"></a>
- `moments: [number, number]` — Section bending moments at each end in N m, positive for increasing tangent angle.
<a id="member-curvatures"></a>
- `curvatures: [number, number]` — Section curvatures at each end in 1/m.

## See Also

[`createPlanarBeam`](createPlanarBeam.md) · [`createSparsePlanarBeam`](createSparsePlanarBeam.md) · [`PlanarBeam`](PlanarBeam.md) · [`PlanarBeamElement`](PlanarBeamElement.md) · [`PlanarBeamNode`](PlanarBeamNode.md) · [`PlanarBeamOptions`](PlanarBeamOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/planar-beam.ts#L83`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/planar-beam.ts#L83)

<!-- END GENERATED -->
