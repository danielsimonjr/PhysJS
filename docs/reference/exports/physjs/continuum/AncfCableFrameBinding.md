[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableFrameBinding

# AncfCableFrameBinding

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-frame-binding.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/ancf-frame-binding.ts#L24)

**Usage**

```ts
interface AncfCableFrameBinding
```

Bind components in the original authored body frame. Omitted coordinates are captured from the current pose of the node and the rigid body.

## Import

```ts
import type { AncfCableFrameBinding } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableFrameBinding
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-node"></a>
- `readonly node: number` — *Unverified: no doc comment*
<a id="member-mode"></a>
- `readonly mode?: "position" | "both" | "direction"` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset?: readonly number[]` — Body-local attachment position, in m.
<a id="member-guide"></a>
- `readonly guide?: AncfCableGuide` — Body-local sliding guide through the attachment point.
<a id="member-direction"></a>
- `readonly direction?: readonly number[]` — Body-local tangent axis. Only parallelism is imposed.

## See Also

[`AncfCableLinkReaction`](AncfCableLinkReaction.md) · [`BoundCableFrame`](BoundCableFrame.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-frame-binding.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/ancf-frame-binding.ts#L24)

<!-- END GENERATED -->
