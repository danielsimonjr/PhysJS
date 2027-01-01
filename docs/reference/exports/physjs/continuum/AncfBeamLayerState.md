[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfBeamLayerState

# AncfBeamLayerState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam-material.ts:91`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-beam-material.ts#L91)

**Usage**

```ts
interface AncfBeamLayerState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfBeamLayerState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfBeamLayerState
```

## Public Members

<a id="member-index"></a>
- `readonly index: number` — Zero-based index from the negative Z face.
<a id="member-thickness"></a>
- `readonly thickness: number` — *Unverified: no doc comment*
<a id="member-bottom"></a>
- `readonly bottom: number` — Signed Z coordinates of the ply faces and center in metres.
<a id="member-top"></a>
- `readonly top: number` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset: number` — *Unverified: no doc comment*
<a id="member-shearcoupling"></a>
- `readonly shearCoupling?: number` — Off-diagonal modulus between 13 and 23 shears in 3443 replay.
<a id="member-orthotropic"></a>
- `readonly orthotropic?: AncfBeamOrthotropy & { readonly normalStiffness: number[][]; }` — *Unverified: no doc comment*
<a id="member-materialaxes"></a>
- `readonly materialAxes?: number[][]` — *Unverified: no doc comment*
<a id="member-young"></a>
- `readonly young: number` — E1, C12, G23, corrected G12 and corrected G13 in the orthotropic case.
<a id="member-lambda"></a>
- `readonly lambda: number` — *Unverified: no doc comment*
<a id="member-shear"></a>
- `readonly shear: number` — *Unverified: no doc comment*
<a id="member-sheary"></a>
- `readonly shearY: number` — *Unverified: no doc comment*
<a id="member-shearz"></a>
- `readonly shearZ: number` — *Unverified: no doc comment*
<a id="member-density"></a>
- `readonly density: number` — *Unverified: no doc comment*
<a id="member-alphadamp"></a>
- `readonly alphaDamp: number` — *Unverified: no doc comment*

## See Also

[`AncfBeamDefinition`](AncfBeamDefinition.md) · [`AncfBeamElement`](AncfBeamElement.md) · [`AncfBeamLayer`](AncfBeamLayer.md) · [`AncfBeamOrthotropy`](AncfBeamOrthotropy.md) · [`AncfLayeredBeamElement`](AncfLayeredBeamElement.md) · [`AncfOrthotropicBeamElement`](AncfOrthotropicBeamElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam-material.ts#L91`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-beam-material.ts#L91)

<!-- END GENERATED -->
