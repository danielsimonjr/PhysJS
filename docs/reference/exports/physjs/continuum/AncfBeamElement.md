[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfBeamElement

# AncfBeamElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam-material.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-beam-material.ts#L21)

**Usage**

```ts
interface AncfBeamElement
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfBeamElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfBeamElement
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-layers"></a>
- `readonly layers?: never` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length?: number` — Nominal material length, defaulting to the initial chord.
<a id="member-width"></a>
- `readonly width: number` — Nominal full section dimensions along material Y and Z in m.
<a id="member-height"></a>
- `readonly height: number` — *Unverified: no doc comment*
<a id="member-young"></a>
- `readonly young: number` — *Unverified: no doc comment*
<a id="member-orthotropic"></a>
- `readonly orthotropic?: never` — *Unverified: no doc comment*
<a id="member-poisson"></a>
- `readonly poisson: number` — *Unverified: no doc comment*
<a id="member-density"></a>
- `readonly density: number` — *Unverified: no doc comment*
<a id="member-shearfactory"></a>
- `readonly shearFactorY?: number` — Multipliers on 12 and 13 shear stiffness. Defaults are one.
<a id="member-shearfactorz"></a>
- `readonly shearFactorZ?: number` — *Unverified: no doc comment*
<a id="member-materialframe"></a>
- `readonly materialFrame?: "chrono-10" | "section"` — Apply shear factors and selective integration in the local reference section frame (default) or fixed reference xyz axes like Chrono 10.
<a id="member-materialrotation"></a>
- `readonly materialRotation?: readonly number[]` — Unit [w,x,y,z] rotation of material axes within the selected frame.
<a id="member-integration"></a>
- `readonly integration?: "full" | "selective"` — Selective 3 by 2 by 2 with a centerline correction (default) or a full constitutive law at 5 by 3 by 3 points.
<a id="member-alphadamp"></a>
- `readonly alphaDamp?: number` — Material time constant for Green strain-rate damping, in seconds.

## See Also

[`AncfBeamDefinition`](AncfBeamDefinition.md) · [`AncfBeamLayer`](AncfBeamLayer.md) · [`AncfBeamLayerState`](AncfBeamLayerState.md) · [`AncfBeamOrthotropy`](AncfBeamOrthotropy.md) · [`AncfLayeredBeamElement`](AncfLayeredBeamElement.md) · [`AncfOrthotropicBeamElement`](AncfOrthotropicBeamElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam-material.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-beam-material.ts#L21)

<!-- END GENERATED -->
