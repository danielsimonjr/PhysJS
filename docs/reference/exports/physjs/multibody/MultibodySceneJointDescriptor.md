[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodySceneJointDescriptor

# MultibodySceneJointDescriptor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-rows.ts:37`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scene-rows.ts#L37)

**Usage**

```ts
interface MultibodySceneJointDescriptor
```

Input description of a scene joint.

## Import

```ts
import type { MultibodySceneJointDescriptor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodySceneJointDescriptor
```

## Public Members

<a id="member-type"></a>
- `readonly type: "angular" | "distance" | "fixed" | "gear" | "point" | "prismatic" | "pulley" | "revolute" | "rope"` — *Unverified: no doc comment*
<a id="member-linkb"></a>
- `readonly linkB: string` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length?: number` — Target separation for a distance or maximum total path length for a rope, in metres.
<a id="member-maxlength"></a>
- `readonly maxLength?: number` — Alias for a rope's length. An elastic rope can have zero rest length.
<a id="member-stiffness"></a>
- `readonly stiffness?: number` — Rope stiffness in N/m. Omit for a hard upper bound.
<a id="member-damping"></a>
- `readonly damping?: number` — Damping of positive extension, N s/m. Requires stiffness.
<a id="member-guides"></a>
- `readonly guides?: readonly MultibodyCableGuide[]` — Optional ordered frictionless points along a rope, from A to B.
<a id="member-ratio"></a>
- `readonly ratio?: number` — Positive gear pitch-radius ratio A/B.
<a id="member-radiusa"></a>
- `readonly radiusA?: number` — Positive pulley pitch radii, metres.
<a id="member-radiusb"></a>
- `readonly radiusB?: number` — *Unverified: no doc comment*
<a id="member-referencerotation"></a>
- `readonly referenceRotation?: NumericInput` — Zero displacement orientation of B in A axes, [w,x,y,z]. Captured by default.
<a id="member-axis"></a>
- `readonly axis?: NumericInput` — In A axes for revolute (+Z) and prismatic (+X). For a gear or pulley the initial common shaft axis is in world coordinates (+Z).
<a id="member-limits"></a>
- `readonly limits?: NumericInput` — Revolute or prismatic travel [minimum,maximum] in radians or metres.
<a id="member-drive"></a>
- `readonly drive?: MultibodyDrive` — *Unverified: no doc comment*
<a id="member-collideconnected"></a>
- `readonly collideConnected?: boolean` — Include collisions between these two links. Defaults to false.
<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-linka"></a>
- `readonly linkA: string` — *Unverified: no doc comment*
<a id="member-anchora"></a>
- `readonly anchorA?: NumericInput` — Offsets in each link's COM frame, defaulting to the origin. Disallowed for angular loops.
<a id="member-anchorb"></a>
- `readonly anchorB?: NumericInput` — *Unverified: no doc comment*
<a id="member-stabilization"></a>
- `readonly stabilization?: number` — Fraction of closure error to remove per substep, in [0,1]. Defaults to 0.25.

## See Also

[`MultibodySceneJointState`](MultibodySceneJointState-interface-2.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md) · [`createMultibodySceneJoint`](createMultibodySceneJoint.md) · [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-rows.ts#L37`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scene-rows.ts#L37)

<!-- END GENERATED -->
