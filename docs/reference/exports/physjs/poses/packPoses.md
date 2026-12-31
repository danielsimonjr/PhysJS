[PhysJS Reference](../../index.md) / [Poses](index.md) / packPoses

# packPoses

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/poses.ts:22`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/poses.ts#L22)

**Usage**

```ts
packPoses(world, bodies, out)
```

Two vec4s per instance in caller-supplied order. Never feed this lossy view back into dynamics.

## Import

```ts
import { packPoses } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function packPoses(world: World, bodies: readonly BodyHandle[], out?: PoseBuffer): PoseBuffer
```

## See Also

[`FourTransform`](FourTransform.md) · [`PoseBuffer`](PoseBuffer.md) · [`PoseChannel`](PoseChannel.md) · [`receivePoses`](receivePoses.md) · [`sendPoses`](sendPoses.md) · [`syncFourTransform`](syncFourTransform.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L22`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/poses.ts#L22)

<!-- END GENERATED -->
