[PhysJS Reference](../../index.md) / [Poses](index.md) / receivePoses

# receivePoses

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/poses.ts:106`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/poses.ts#L106)

**Usage**

```ts
receivePoses(data, count, lastSequence)
```

Reject malformed frames before exposing data to a renderer. Ignore late packets.

## Import

```ts
import { receivePoses } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function receivePoses(data: ArrayBuffer, count: number, lastSequence?: number): { sequence: number; poses: PoseBuffer; } | undefined
```

## See Also

[`FourTransform`](FourTransform.md) · [`packPoses`](packPoses.md) · [`PoseBuffer`](PoseBuffer.md) · [`PoseChannel`](PoseChannel.md) · [`sendPoses`](sendPoses.md) · [`syncFourTransform`](syncFourTransform.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L106`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/poses.ts#L106)

<!-- END GENERATED -->
