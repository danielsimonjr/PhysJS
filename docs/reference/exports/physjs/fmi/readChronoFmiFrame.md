[PhysJS Reference](../../index.md) / [FMI](index.md) / readChronoFmiFrame

# readChronoFmiFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/frames.ts:128`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/fmi/frames.ts#L128)

**Usage**

```ts
readChronoFmiFrame(session, name)
```

Read a ChFrame or ChCoordsys. The sign of the reported quaternion is preserved.

## Import

```ts
import { readChronoFmiFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function readChronoFmiFrame(session: Pick<Fmi3Session, "real">, name: string): { position: number[]; rotation: number[]; }
```

## See Also

[`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`chronoFmiQuaternion`](chronoFmiQuaternion.md) · [`chronoFmiVector`](chronoFmiVector.md) · [`fmiBodyFrame`](fmiBodyFrame.md) · [`FmiMarker`](FmiMarker.md) · [`FmiMovingFrame`](FmiMovingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/frames.ts#L128`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/fmi/frames.ts#L128)

<!-- END GENERATED -->
