[PhysJS Reference](../../index.md) / [FMI](index.md) / readChronoFmiMovingFrame

# readChronoFmiMovingFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/frames.ts:139`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/fmi/frames.ts#L139)

**Usage**

```ts
readChronoFmiMovingFrame(session, name)
```

Convert the parent-space quaternion derivative to a world angular velocity.

## Import

```ts
import { readChronoFmiMovingFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function readChronoFmiMovingFrame(session: Pick<Fmi3Session, "real">, name: string): FmiMovingFrame
```

## See Also

[`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`chronoFmiQuaternion`](chronoFmiQuaternion.md) · [`chronoFmiVector`](chronoFmiVector.md) · [`fmiBodyFrame`](fmiBodyFrame.md) · [`FmiMarker`](FmiMarker.md) · [`FmiMovingFrame`](FmiMovingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/frames.ts#L139`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/fmi/frames.ts#L139)

<!-- END GENERATED -->
