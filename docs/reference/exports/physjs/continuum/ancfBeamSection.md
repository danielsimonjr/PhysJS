[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfBeamSection

# ancfBeamSection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:247`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-beam.ts#L247)

**Usage**

```ts
ancfBeamSection(s, element, t)
```

World section force and moment on a positive-X cut about the current centerline. Integrates full point stresses in each layer.

## Import

```ts
import { ancfBeamSection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfBeamSection(s: Model, element: number, t: number): { force: number[]; moment: number[]; layers: { layer: number; force: number[]; moment: number[]; }[]; }
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L247`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-beam.ts#L247)

<!-- END GENERATED -->
