[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfBeamNode

# AncfBeamNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-beam.ts#L41)

**Usage**

```ts
interface AncfBeamNode
```

Position and three initial material gradients, all in world axes.

## Import

```ts
import type { AncfBeamNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfBeamNode
```

## Public Members

<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-slope"></a>
- `readonly slope: readonly number[]` — *Unverified: no doc comment*
<a id="member-directory"></a>
- `readonly directorY: readonly number[]` — *Unverified: no doc comment*
<a id="member-directorz"></a>
- `readonly directorZ: readonly number[]` — *Unverified: no doc comment*
<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Twelve entries, in position, slope, Y, Z order.
<a id="member-prescribed"></a>
- `readonly prescribed?: readonly number[]` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load?: readonly number[]` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass?: number` — Additional translational mass in kg.

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamOptions`](AncfBeamOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-beam.ts#L41)

<!-- END GENERATED -->
