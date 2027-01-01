[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfQuadraticBeamOptions

# AncfQuadraticBeamOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:69`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-beam.ts#L69)

**Usage**

```ts
interface AncfQuadraticBeamOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfQuadraticBeamOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfQuadraticBeamOptions
```

## Public Members

<a id="member-interpolation"></a>
- `readonly interpolation: "quadratic"` — Each element lists three nodes in start, end, midpoint order.
<a id="member-nodes"></a>
- `readonly nodes: readonly AncfQuadraticBeamNode[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly AncfBeamDefinition[]` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — *Unverified: no doc comment*

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L69`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-beam.ts#L69)

<!-- END GENERATED -->
