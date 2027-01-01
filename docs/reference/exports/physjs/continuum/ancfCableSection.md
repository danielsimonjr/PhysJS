[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfCableSection

# ancfCableSection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:528`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-cable.ts#L528)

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
function ancfCableSection(s: Model, index: number, t: number): { position: number[]; velocity: number[]; slope: number[]; tangent: number[]; stretch: number; strain: number; curvatureVector: number[]; curvature: number; strainRate: number; curvatureRate: number; referenceStrain: number; referenceCurvature: number; axialForce: number; bendingMoment: number; viscousAxialForce: number; viscousBendingMoment: number; twist: number; twistRate: number; torsionStrain: number; torsionStrainRate: number; referenceTorsion: number; torsionalMoment: number; viscousTorsionalMoment: number; }
```

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`ancfCablePointTorque`](ancfCablePointTorque.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L528`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-cable.ts#L528)

<!-- END GENERATED -->
