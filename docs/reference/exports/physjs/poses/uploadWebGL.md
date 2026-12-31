[PhysJS Reference](../../index.md) / [Poses](index.md) / uploadWebGL

# uploadWebGL

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/poses.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/poses.ts#L54)

**Usage**

```ts
uploadWebGL(gl, poses)
```

The caller binds and allocates ARRAY_BUFFER before calling.

## Import

```ts
import { uploadWebGL } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function uploadWebGL(gl: { ARRAY_BUFFER: number; bufferSubData(target: number, offset: number, data: PoseBuffer): void; }, poses: PoseBuffer): void
```

## See Also

[`FourTransform`](FourTransform.md) · [`packPoses`](packPoses.md) · [`PoseBuffer`](PoseBuffer.md) · [`PoseChannel`](PoseChannel.md) · [`receivePoses`](receivePoses.md) · [`sendPoses`](sendPoses.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/poses.ts#L54)

<!-- END GENERATED -->
