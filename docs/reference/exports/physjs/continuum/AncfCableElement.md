[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableElement

# AncfCableElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:107`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/ancf-cable.ts#L107)

**Usage**

```ts
interface AncfCableElement
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfCableElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableElement
```

## Public Members

<a id="member-reference"></a>
- `readonly reference?: AncfCableReference` — Select the element's elastic reference. Defaults to straight.
<a id="member-alphadamp"></a>
- `readonly alphaDamp?: number` — Material time constant (seconds) for axial strain and curvature rates.
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — Start and end nodes, oriented with the material coordinate.
<a id="member-length"></a>
- `readonly length?: number` — Material coordinate length in m, defaulting to the initial chord.
<a id="member-young"></a>
- `readonly young: number` — *Unverified: no doc comment*
<a id="member-density"></a>
- `readonly density: number` — *Unverified: no doc comment*
<a id="member-area"></a>
- `readonly area: number` — *Unverified: no doc comment*
<a id="member-inertia"></a>
- `readonly inertia: number` — Geometric second moment of area for either bending axis, in m⁴.
<a id="member-lineload"></a>
- `readonly lineLoad?: readonly number[]` — Dead force per unit unstretched length in world N/m.

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`AncfCableReference`](AncfCableReference.md) · [`ancfCableResponse`](ancfCableResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L107`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/ancf-cable.ts#L107)

<!-- END GENERATED -->
