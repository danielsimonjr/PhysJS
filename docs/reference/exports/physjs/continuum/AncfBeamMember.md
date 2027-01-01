[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfBeamMember

# AncfBeamMember

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam-element.ts:32`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-beam-element.ts#L32)

**Usage**

```ts
interface AncfBeamMember
```

Constitutive aliases refer to the layer at the section center.

## Import

```ts
import type { AncfBeamMember } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfBeamMember
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-dofs"></a>
- `readonly dofs: readonly number[]` — *Unverified: no doc comment*
<a id="member-initial"></a>
- `readonly initial: V[]` — *Unverified: no doc comment*
<a id="member-points"></a>
- `readonly points: GaussPoint[]` — *Unverified: no doc comment*
<a id="member-layers"></a>
- `readonly layers: readonly AncfBeamLayerState[]` — *Unverified: no doc comment*
<a id="member-interpolation"></a>
- `readonly interpolation: "hermite" | "quadratic"` — *Unverified: no doc comment*
<a id="member-integration"></a>
- `readonly integration: "full" | "selective"` — *Unverified: no doc comment*
<a id="member-materialframe"></a>
- `readonly materialFrame: "chrono-10" | "section"` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length: number` — *Unverified: no doc comment*
<a id="member-width"></a>
- `readonly width: number` — *Unverified: no doc comment*
<a id="member-height"></a>
- `readonly height: number` — *Unverified: no doc comment*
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

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md) · [`addSoftBody`](addSoftBody.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam-element.ts#L32`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-beam-element.ts#L32)

<!-- END GENERATED -->
