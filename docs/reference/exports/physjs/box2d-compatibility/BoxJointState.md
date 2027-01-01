[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxJointState

# BoxJointState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-joint-image.ts:15`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/box-joint-image.ts#L15)

**Usage**

```ts
interface BoxJointState
```

Joint state in a box image.

## Import

```ts
import type { BoxJointState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxJointState
```

## Public Members

<a id="member-settings"></a>
- `readonly settings?: BoxJointSettings` — *Unverified: no doc comment*
<a id="member-nativereaction"></a>
- `readonly nativeReaction?: { readonly force: readonly number[]; readonly torque: readonly number[]; readonly linearSeparation?: number; readonly angularSeparation?: number; readonly motorForce?: number; readonly motorTorque?: number; readonly springForce?: number; }` — Signed world vectors using Box2D 3.2.0 and Box3D 0.1.0 getter conventions. Planar vectors have two force and one torque component.
<a id="member-bearingframes"></a>
- `readonly bearingFrames?: readonly number[]` — Ordered Box3D diagnostic state. Prepared world joint frames for the two bearings.
<a id="member-weldimpulses"></a>
- `readonly weldImpulses?: readonly number[]` — Previous relaxed weld impulse on B in world axes. Three linear components in N s, then three angular components in N m s.
<a id="member-axisimpulses"></a>
- `readonly axisImpulses?: { readonly guide: readonly number[]; readonly spring: number; readonly motor: number; readonly lower: number; readonly upper: number; }` — Ordered replay only. Relaxed impulses in native joint coordinates. A rigid distance uses the spring channel. Both stops store magnitudes.
<a id="member-driveimpulses"></a>
- `readonly driveImpulses?: readonly number[]` — Relaxed drive impulses in the family's native coordinates. See DIAGNOSTICS for component order. Zero padding keeps planar and spatial motor and wheel checkpoints in the same coordinate layout.
<a id="member-unitrotations"></a>
- `readonly unitRotations?: true` — Replay checkpoints preserve exact normalized quaternions, including in 2D.
<a id="member-tuned"></a>
- `readonly tuned?: true` — Explicit tuning remains active even when reset to the creation defaults.
<a id="member-handle"></a>
- `readonly handle: JointHandle` — *Unverified: no doc comment*
<a id="member-bodya"></a>
- `readonly bodyA: BodyHandle` — *Unverified: no doc comment*
<a id="member-bodyb"></a>
- `readonly bodyB: BodyHandle` — *Unverified: no doc comment*
<a id="member-collideconnected"></a>
- `readonly collideConnected: boolean` — *Unverified: no doc comment*
<a id="member-opcode"></a>
- `readonly opcode: number` — *Unverified: no doc comment*
<a id="member-values"></a>
- `readonly values: readonly number[]` — *Unverified: no doc comment*
<a id="member-switches"></a>
- `readonly switches: readonly boolean[]` — *Unverified: no doc comment*

## See Also

[`BoxJointSettings`](BoxJointSettings.md) · [`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-joint-image.ts#L15`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/box-joint-image.ts#L15)

<!-- END GENERATED -->
