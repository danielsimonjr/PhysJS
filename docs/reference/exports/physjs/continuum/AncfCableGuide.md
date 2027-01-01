[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableGuide

# AncfCableGuide

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable-frame.ts:13`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-cable-frame.ts#L13)

**Usage**

```ts
type AncfCableGuide
```

A line permits motion along its axis. A plane permits motion perpendicular to its normal. Both pass through the frame's position.

## Import

```ts
import type { AncfCableGuide } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type AncfCableGuide =
  | { readonly type: 'line'; readonly axis: readonly number[] }
  | { readonly type: 'plane'; readonly normal: readonly number[] };
```

## See Also

[`AncfCableFrame`](AncfCableFrame.md) · [`AncfCableFrameReaction`](AncfCableFrameReaction.md) · [`ancfCableFrameReactions`](ancfCableFrameReactions.md) · [`setAncfCableFrames`](setAncfCableFrames.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable-frame.ts#L13`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-cable-frame.ts#L13)

<!-- END GENERATED -->
