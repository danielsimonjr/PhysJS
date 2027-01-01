[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodySceneJoint

# MultibodySceneJoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-joints.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/scene-joints.ts#L39)

**Usage**

```ts
interface MultibodySceneJoint
```

Reuse this handle on each shared step. Its endpoints are bound by model identity.

## Import

```ts
import type { MultibodySceneJoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodySceneJoint
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-type"></a>
- `readonly type: "point" | "fixed" | "distance" | "rope" | "angular" | "pulley" | "gear" | "revolute" | "prismatic"` — *Unverified: no doc comment*
<a id="member-linka"></a>
- `readonly linkA: string` — *Unverified: no doc comment*
<a id="member-linkb"></a>
- `readonly linkB: string` — *Unverified: no doc comment*
<a id="member-collideconnected"></a>
- `readonly collideConnected: boolean` — *Unverified: no doc comment*

## See Also

[`createMultibodySceneJoint`](createMultibodySceneJoint.md) · [`multibodySceneJointState`](multibodySceneJointState.md) · [`setMultibodySceneJointDrive`](setMultibodySceneJointDrive.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-joints.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/scene-joints.ts#L39)

<!-- END GENERATED -->
