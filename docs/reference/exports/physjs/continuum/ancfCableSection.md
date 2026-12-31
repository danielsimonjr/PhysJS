[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfCableSection

# ancfCableSection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:417`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/ancf-cable.ts#L417)

**Usage**

```ts
ancfCableSection(s, index, t)
```

Section state at fraction t of the element's material length, from node A to B.

## Import

```ts
import { ancfCableSection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfCableSection(s: Model, index: number, t: number): { position: number[]; velocity: number[]; slope: number[]; tangent: number[]; stretch: number; strain: number; curvatureVector: number[]; curvature: number; strainRate: number; curvatureRate: number; referenceStrain: number; referenceCurvature: number; axialForce: number; bendingMoment: number; viscousAxialForce: number; viscousBendingMoment: number; }
```

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`AncfCableReference`](AncfCableReference.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L417`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/ancf-cable.ts#L417)

<!-- END GENERATED -->
