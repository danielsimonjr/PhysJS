[PhysJS Reference](../../index.md) / [Poses](index.md) / packPoses

# packPoses

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/poses.ts:22`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/poses.ts#L22)

**Usage**

```ts
packPoses(world, bodies, out)
```

Two vec4s per instance in caller-supplied order. Never feed this lossy view back into dynamics.

## Import

```ts
import { packPoses } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function packPoses(world: World, bodies: readonly BodyHandle[], out?: PoseBuffer): PoseBuffer
```

## See Also

[`FourTransform`](FourTransform.md) · [`PoseBuffer`](PoseBuffer.md) · [`PoseChannel`](PoseChannel.md) · [`receivePoses`](receivePoses.md) · [`sendPoses`](sendPoses.md) · [`syncFourTransform`](syncFourTransform.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L22`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/poses.ts#L22)

<!-- END GENERATED -->
