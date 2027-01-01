[PhysJS Reference](../../index.md) / [Poses](index.md) / syncFourTransform

# syncFourTransform

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/poses.ts:11`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/poses.ts#L11)

**Usage**

```ts
syncFourTransform(world, body, target)
```

Retain binary64 precision and trigger fourJS dirty hooks.

## Import

```ts
import { syncFourTransform } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function syncFourTransform(world: World, body: BodyHandle, target: FourTransform): void
```

## See Also

[`FourTransform`](FourTransform.md) · [`packPoses`](packPoses.md) · [`PoseBuffer`](PoseBuffer.md) · [`PoseChannel`](PoseChannel.md) · [`receivePoses`](receivePoses.md) · [`sendPoses`](sendPoses.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L11`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/poses.ts#L11)

<!-- END GENERATED -->
