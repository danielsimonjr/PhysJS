[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfLayeredBeamElement

# AncfLayeredBeamElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam-material.ts:65`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/ancf-beam-material.ts#L65)

**Usage**

```ts
interface AncfLayeredBeamElement
```

Plies stack along reference Z. Height is the sum of their thicknesses.

## Import

```ts
import type { AncfLayeredBeamElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfLayeredBeamElement
```

## Public Members

<a id="member-layers"></a>
- `readonly layers: readonly AncfBeamLayer[]` — *Unverified: no doc comment*
<a id="member-height"></a>
- `readonly height?: never` — *Unverified: no doc comment*
<a id="member-young"></a>
- `readonly young?: never` — *Unverified: no doc comment*
<a id="member-poisson"></a>
- `readonly poisson?: never` — *Unverified: no doc comment*
<a id="member-density"></a>
- `readonly density?: never` — *Unverified: no doc comment*
<a id="member-orthotropic"></a>
- `readonly orthotropic?: never` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length?: number` — Nominal material length, defaulting to the initial chord.
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-width"></a>
- `readonly width: number` — Nominal full section dimensions along material Y and Z in m.
<a id="member-materialframe"></a>
- `readonly materialFrame?: "chrono-10" | "section"` — Apply shear factors and selective integration in the local reference section frame (default) or fixed reference xyz axes like Chrono 10.
<a id="member-integration"></a>
- `readonly integration?: "full" | "selective"` — Selective 3 by 2 by 2 with a centerline correction (default) or a full constitutive law at 5 by 3 by 3 points.

## See Also

[`AncfBeamDefinition`](AncfBeamDefinition.md) · [`AncfBeamElement`](AncfBeamElement.md) · [`AncfBeamLayer`](AncfBeamLayer.md) · [`AncfBeamLayerState`](AncfBeamLayerState.md) · [`AncfBeamOrthotropy`](AncfBeamOrthotropy.md) · [`AncfOrthotropicBeamElement`](AncfOrthotropicBeamElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam-material.ts#L65`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/ancf-beam-material.ts#L65)

<!-- END GENERATED -->
