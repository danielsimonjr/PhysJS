[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBeamLayerPoint

# ancfBeamLayerPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:261`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-beam.ts#L261)

**Usage**

```ts
ancfBeamLayerPoint(s, element, layer, t, eta?, zeta?)
```

Query a layer by zero-based index from the negative Z face. The local zeta ranges from -1 at its lower face to 1 at its upper face.

## Import

```ts
import { ancfBeamLayerPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBeamLayerPoint(s: Model, element: number, layer: number, t: number, eta?: number, zeta?: number): { layer: number; z: number; weights: V; basis: V[]; deformation: number[][]; jacobian: number; cauchy: number[][]; strain: number[][]; strainRate: number[][]; stress: number[][]; vonMises: number; position: number[]; velocity: number[]; }
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md) · [`AncfBeamOptions`](AncfBeamOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L261`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-beam.ts#L261)

<!-- END GENERATED -->
