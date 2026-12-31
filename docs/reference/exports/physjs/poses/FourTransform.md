[PhysJS Reference](../../index.md) / [Poses](index.md) / FourTransform

# FourTransform

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/poses.ts:5`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/poses.ts#L5)

**Usage**

```ts
interface FourTransform
```

Structural subset of fourJS scene.Transform. Use an identity parent and zero pivot.

## Import

```ts
import type { FourTransform } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FourTransform
```

## Public Members

<a id="member-position"></a>
- `position: { set(x: number, y: number, z: number): void; }` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `rotation: { set(x: number, y: number, z: number, w: number): void; }` — *Unverified: no doc comment*

## See Also

[`packPoses`](packPoses.md) · [`PoseBuffer`](PoseBuffer.md) · [`PoseChannel`](PoseChannel.md) · [`receivePoses`](receivePoses.md) · [`sendPoses`](sendPoses.md) · [`syncFourTransform`](syncFourTransform.md)

## Reference

- [Public API index](../../../API.md)
- [Poses category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/poses.ts#L5`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/poses.ts#L5)

<!-- END GENERATED -->
