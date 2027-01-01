[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableFrame

# AncfCableFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable-frame.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-cable-frame.ts#L19)

**Usage**

```ts
interface AncfCableFrame
```

Absolute attachment targets. Any subset of position, direction and twist (7-DOF) may be specified. Parallelism leaves the magnitude of the material slope unconstrained.

## Import

```ts
import type { AncfCableFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableFrame
```

## Public Members

<a id="member-node"></a>
- `readonly node: number` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position?: readonly number[]` — *Unverified: no doc comment*
<a id="member-guide"></a>
- `readonly guide?: AncfCableGuide` — Optional frictionless guide through position, in world coordinates.
<a id="member-direction"></a>
- `readonly direction?: readonly number[]` — *Unverified: no doc comment*
<a id="member-twist"></a>
- `readonly twist?: number` — Absolute target twist angle in rad (7-DOF torsional cables only).

## See Also

[`AncfCableFrameReaction`](AncfCableFrameReaction.md) · [`ancfCableFrameReactions`](ancfCableFrameReactions.md) · [`AncfCableGuide`](AncfCableGuide.md) · [`setAncfCableFrames`](setAncfCableFrames.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable-frame.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/ancf-cable-frame.ts#L19)

<!-- END GENERATED -->
