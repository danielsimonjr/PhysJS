[PhysJS Reference](../../index.md) / [Poses](index.md) / syncFourTransform

# syncFourTransform

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/poses.ts:11`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/poses.ts#L11)

**Usage**

```ts
syncFourTransform(world, body, target)
```

Retain binary64 precision and trigger fourJS dirty hooks.

## Import

```ts
import { syncFourTransform } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function syncFourTransform(world: World, body: BodyHandle, target: FourTransform): void
```

## See Also

[`FourTransform`](FourTransform.md) · [`packPoses`](packPoses.md) · [`PoseBuffer`](PoseBuffer.md) · [`PoseChannel`](PoseChannel.md) · [`receivePoses`](receivePoses.md) · [`sendPoses`](sendPoses.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L11`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/poses.ts#L11)

<!-- END GENERATED -->
