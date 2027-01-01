[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepFrame

# stepFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/frame.ts:273`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/frame.ts#L273)

**Usage**

```ts
stepFrame(frame, dt, method)
```

Reactions are sampled at the midpoint or end of the step, respectively.

## Import

```ts
import { stepFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepFrame(frame: Frame, dt: number, method?: StructureIntegrator): void
```

## See Also

[`BeamElement`](BeamElement.md) · [`BeamSectionProperties`](BeamSectionProperties.md) · [`createFrame`](createFrame.md) · [`fpmShapeFunctions`](fpmShapeFunctions.md) · [`Frame`](Frame.md) · [`FrameBeamElement`](FrameBeamElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/frame.ts#L273`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/frame.ts#L273)

<!-- END GENERATED -->
