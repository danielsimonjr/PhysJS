[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfQuadraticBeamNode

# AncfQuadraticBeamNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:64`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/ancf-beam.ts#L64)

**Usage**

```ts
interface AncfQuadraticBeamNode
```

Nine coordinates: position followed by the Y and Z directors. The centerline tangent is interpolated from the three positions.

## Import

```ts
import type { AncfQuadraticBeamNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfQuadraticBeamNode
```

## Public Members

<a id="member-slope"></a>
- `readonly slope?: never` — *Unverified: no doc comment*
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Nine entries in position, Y and Z order.
<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass?: number` — Additional translational mass in kg.
<a id="member-load"></a>
- `readonly load?: readonly number[]` — *Unverified: no doc comment*
<a id="member-prescribed"></a>
- `readonly prescribed?: readonly number[]` — *Unverified: no doc comment*
<a id="member-directory"></a>
- `readonly directorY: readonly number[]` — *Unverified: no doc comment*
<a id="member-directorz"></a>
- `readonly directorZ: readonly number[]` — *Unverified: no doc comment*

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L64`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/ancf-beam.ts#L64)

<!-- END GENERATED -->
