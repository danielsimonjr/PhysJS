[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableFrameReaction

# AncfCableFrameReaction

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable-frame.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-cable-frame.ts#L30)

**Usage**

```ts
interface AncfCableFrameReaction
```

Loads exerted on the cable, in world coordinates.

## Import

```ts
import type { AncfCableFrameReaction } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableFrameReaction
```

## Public Members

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

[`AncfCableFrame`](AncfCableFrame.md) · [`ancfCableFrameReactions`](ancfCableFrameReactions.md) · [`AncfCableGuide`](AncfCableGuide.md) · [`setAncfCableFrames`](setAncfCableFrames.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable-frame.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-cable-frame.ts#L30)

<!-- END GENERATED -->
