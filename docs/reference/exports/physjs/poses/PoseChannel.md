[PhysJS Reference](../../index.md) / [Poses](index.md) / PoseChannel

# PoseChannel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/poses.ts:74`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/poses.ts#L74)

**Usage**

```ts
interface PoseChannel
```

Channel for exchanging pose samples.

## Import

```ts
import type { PoseChannel } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PoseChannel
```

## Public Members

<a id="member-readystate"></a>
- `readonly readyState: string` — *Unverified: no doc comment*
<a id="member-bufferedamount"></a>
- `readonly bufferedAmount: number` — *Unverified: no doc comment*
<a id="member-send"></a>
- `send(data: ArrayBuffer): void` — *Unverified: no doc comment*

## See Also

[`FourTransform`](FourTransform.md) · [`packPoses`](packPoses.md) · [`PoseBuffer`](PoseBuffer.md) · [`receivePoses`](receivePoses.md) · [`sendPoses`](sendPoses.md) · [`syncFourTransform`](syncFourTransform.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L74`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/poses.ts#L74)

<!-- END GENERATED -->
