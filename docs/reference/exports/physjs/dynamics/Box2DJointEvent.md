[PhysJS Reference](../../index.md) / [Dynamics](index.md) / Box2DJointEvent

# Box2DJointEvent

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/box-planar.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/dynamics/box-planar.ts#L131)

**Usage**

```ts
interface Box2DJointEvent
```

Magnitudes sampled before removing the positional correction.

## Import

```ts
import type { Box2DJointEvent } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Box2DJointEvent
```

## Public Members

<a id="member-step"></a>
- `readonly step: number` — *Unverified: no doc comment*
<a id="member-substep"></a>
- `readonly substep?: number` — First qualifying pass, one-based. Present for multi-substep frames.
<a id="member-joint"></a>
- `readonly joint: JointHandle` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: number` — *Unverified: no doc comment*
<a id="member-torque"></a>
- `readonly torque: number` — *Unverified: no doc comment*

## See Also

[`box2DContactHooks`](box2DContactHooks.md) · [`Box2DContactOptions`](Box2DContactOptions.md) · [`box2DJointEvents`](box2DJointEvents.md) · [`Box2DJointThreshold`](Box2DJointThreshold.md) · [`Box3DJointEvent`](Box3DJointEvent.md) · [`box3DJointEvents`](box3DJointEvents.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/box-planar.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/dynamics/box-planar.ts#L131)

<!-- END GENERATED -->
