[PhysJS Reference](../../index.md) / [Continuum](index.md) / BoundCableFrame

# BoundCableFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-frame-binding.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-frame-binding.ts#L35)

**Usage**

```ts
interface BoundCableFrame
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { BoundCableFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoundCableFrame
```

## Public Members

<a id="member-mode"></a>
- `readonly mode: "position" | "both" | "direction"` — *Unverified: no doc comment*
<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-node"></a>
- `readonly node: number` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset?: readonly number[]` — Body-local attachment position, in m.
<a id="member-guide"></a>
- `readonly guide?: AncfCableGuide` — Body-local sliding guide through the attachment point.
<a id="member-direction"></a>
- `readonly direction?: readonly number[]` — Body-local tangent axis. Only parallelism is imposed.

## See Also

[`AncfCableFrameBinding`](AncfCableFrameBinding.md) · [`AncfCableLinkReaction`](AncfCableLinkReaction.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-frame-binding.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-frame-binding.ts#L35)

<!-- END GENERATED -->
