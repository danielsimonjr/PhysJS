[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableGuide

# AncfCableGuide

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable-frame.ts:13`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-cable-frame.ts#L13)

**Usage**

```ts
type AncfCableGuide
```

A line permits motion along its axis. A plane permits motion perpendicular to its normal. Both pass through the frame's position.

## Import

```ts
import type { AncfCableGuide } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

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
- Source [`functions/src/continuum/ancf-cable-frame.ts#L13`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-cable-frame.ts#L13)

<!-- END GENERATED -->
