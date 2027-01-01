[PhysJS Reference](../../index.md) / [Continuum](index.md) / frameSection

# frameSection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/frame.ts:306`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/frame.ts#L306)

**Usage**

```ts
frameSection(frame, element, t)
```

Sample the interpolated displacement, rotation, strains and elastic section forces. Use frameForces for reactions including self-weight.

## Import

```ts
import { frameSection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function frameSection(frame: Frame, element: number, t: number): BeamSectionResult
```

## See Also

[`BeamElement`](BeamElement.md) · [`BeamSectionProperties`](BeamSectionProperties.md) · [`createFrame`](createFrame.md) · [`fpmShapeFunctions`](fpmShapeFunctions.md) · [`Frame`](Frame.md) · [`FrameBeamElement`](FrameBeamElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/frame.ts#L306`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/frame.ts#L306)

<!-- END GENERATED -->
