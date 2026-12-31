[PhysJS Reference](../../index.md) / [Poses](index.md) / uploadWebGPU

# uploadWebGPU

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/poses.ts:65`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/poses.ts#L65)

**Usage**

```ts
uploadWebGPU(queue, buffer, poses)
```

The destination GPUBuffer needs COPY_DST and enough space for the whole view.

## Import

```ts
import { uploadWebGPU } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function uploadWebGPU<T>(queue: { writeBuffer(buffer: T, offset: number, data: PoseBuffer): void; }, buffer: T, poses: PoseBuffer): void
```

## See Also

[`FourTransform`](FourTransform.md) · [`packPoses`](packPoses.md) · [`PoseBuffer`](PoseBuffer.md) · [`PoseChannel`](PoseChannel.md) · [`receivePoses`](receivePoses.md) · [`sendPoses`](sendPoses.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L65`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/poses.ts#L65)

<!-- END GENERATED -->
