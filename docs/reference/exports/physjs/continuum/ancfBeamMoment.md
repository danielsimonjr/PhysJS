[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBeamMoment

# ancfBeamMoment

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:318`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-beam.ts#L318)

**Usage**

```ts
ancfBeamMoment(s, node, load?)
```

Moment about the current node position from the generalized gradient loads. Pass model.reaction to read a support moment.

## Import

```ts
import { ancfBeamMoment } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBeamMoment(s: Model, node: number, load?: Float64Array<ArrayBufferLike>): number[]
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`AncfBeamNode`](AncfBeamNode.md) · [`AncfBeamOptions`](AncfBeamOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L318`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-beam.ts#L318)

<!-- END GENERATED -->
