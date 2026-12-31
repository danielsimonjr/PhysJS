[PhysJS Reference](../../index.md) / [Poses](index.md) / sendPoses

# sendPoses

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/poses.ts:83`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/poses.ts#L83)

**Usage**

```ts
sendPoses(channel, sequence, poses, budget)
```

One unordered, disposable WebRTC data-channel message per frame.

## Import

```ts
import { sendPoses } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sendPoses(channel: PoseChannel, sequence: number, poses: PoseBuffer, budget?: number): boolean
```

## See Also

[`FourTransform`](FourTransform.md) · [`packPoses`](packPoses.md) · [`PoseBuffer`](PoseBuffer.md) · [`PoseChannel`](PoseChannel.md) · [`receivePoses`](receivePoses.md) · [`syncFourTransform`](syncFourTransform.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L83`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/poses.ts#L83)

<!-- END GENERATED -->
