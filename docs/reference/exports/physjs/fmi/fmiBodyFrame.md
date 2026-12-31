[PhysJS Reference](../../index.md) / [FMI](index.md) / fmiBodyFrame

# fmiBodyFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/frames.ts:61`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/fmi/frames.ts#L61)

**Usage**

```ts
fmiBodyFrame(world, body, marker)
```

Sample a moving marker, accounting for mass offsets and prescribed platform velocities.

## Import

```ts
import { fmiBodyFrame } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function fmiBodyFrame(world: World, body: BodyHandle, marker?: FmiMarker): FmiMovingFrame
```

## See Also

[`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`chronoFmiQuaternion`](chronoFmiQuaternion.md) · [`chronoFmiVector`](chronoFmiVector.md) · [`FmiMarker`](FmiMarker.md) · [`FmiMovingFrame`](FmiMovingFrame.md) · [`readChronoFmiFrame`](readChronoFmiFrame.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/frames.ts#L61`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/fmi/frames.ts#L61)

<!-- END GENERATED -->
