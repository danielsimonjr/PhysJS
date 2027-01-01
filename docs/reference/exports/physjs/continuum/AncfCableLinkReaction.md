[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableLinkReaction

# AncfCableLinkReaction

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-frame-binding.ts:38`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-frame-binding.ts#L38)

**Usage**

```ts
interface AncfCableLinkReaction
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { AncfCableLinkReaction } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableLinkReaction
```

## Public Members

<a id="member-binding"></a>
- `readonly binding: number` — Index into the coupling's frames array.
<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-node"></a>
- `readonly node: number` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: number[]` — *Unverified: no doc comment*
<a id="member-slope"></a>
- `readonly slope: number[]` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: number[]` — Force in N, zero for a direction-only constraint.
<a id="member-slopeforce"></a>
- `readonly slopeForce: number[]` — Generalized force in N m, conjugate to slope.
<a id="member-torque"></a>
- `readonly torque: number[]` — Couple in N m about the node, slope × slopeForce.
<a id="member-twisttorque"></a>
- `readonly twistTorque: number` — Axial twisting reaction torque in N m (nonzero only for twist frames on 7-DOF cables).

## See Also

[`AncfCableFrameBinding`](AncfCableFrameBinding.md) · [`BoundCableFrame`](BoundCableFrame.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-frame-binding.ts#L38`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-frame-binding.ts#L38)

<!-- END GENERATED -->
