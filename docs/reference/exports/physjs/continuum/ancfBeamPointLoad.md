[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBeamPointLoad

# ancfBeamPointLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:301`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-beam.ts#L301)

**Usage**

```ts
ancfBeamPointLoad(s, element, t, eta, zeta, force)
```

Generalized load from a concentrated world force on the reference material point, including its lever arm about the centerline.

## Import

```ts
import { ancfBeamPointLoad } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function ancfBeamPointLoad(s: Model, element: number, t: number, eta: number, zeta: number, force: readonly number[]): Float64Array<ArrayBufferLike>
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L301`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-beam.ts#L301)

<!-- END GENERATED -->
