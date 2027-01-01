[PhysJS Reference](../../index.md) / [FMI](index.md) / chronoFmiFrameValues

# chronoFmiFrameValues

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/frames.ts:94`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/frames.ts#L94)

**Usage**

```ts
chronoFmiFrameValues(name, frame)
```

Pack a ChFrame or ChFrameMoving into scalar inputs for either FMI version.

## Import

```ts
import { chronoFmiFrameValues } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function chronoFmiFrameValues(name: string, frame: (Pick<FmiMovingFrame, "position" | "rotation"> & { readonly linearVelocity?: never; readonly angularVelocity?: never; }) | FmiMovingFrame): Record<string, number>
```

## See Also

[`chronoFmiQuaternion`](chronoFmiQuaternion.md) · [`chronoFmiVector`](chronoFmiVector.md) · [`fmiBodyFrame`](fmiBodyFrame.md) · [`FmiMarker`](FmiMarker.md) · [`FmiMovingFrame`](FmiMovingFrame.md) · [`readChronoFmiFrame`](readChronoFmiFrame.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/frames.ts#L94`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/frames.ts#L94)

<!-- END GENERATED -->
