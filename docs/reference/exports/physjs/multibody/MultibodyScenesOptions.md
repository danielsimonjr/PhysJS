[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyScenesOptions

# MultibodyScenesOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/scene.ts:181`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scene.ts#L181)

**Usage**

```ts
interface MultibodyScenesOptions
```

Settings shared by a set of multibody scenes.

## Import

```ts
import type { MultibodyScenesOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyScenesOptions
```

## Public Members

<a id="member-rigidstepper"></a>
- `readonly rigidStepper?: (world: World, dt: number, hooks?: StepHooks) => void` — Use step (default) or createWasmStepper() for the rigid phases and independent constraint pairs.
<a id="member-continuous"></a>
- `readonly continuous?: boolean | MultibodyContinuousOptions` — Split at swept link impacts. Defaults to discrete detection.
<a id="member-couplerigidbodies"></a>
- `readonly coupleRigidBodies?: boolean` — Alternate link sweeps with the rigid contact and joint islands they touch. Defaults to false.
<a id="member-shaftnetwork"></a>
- `readonly shaftNetwork?: MultibodyShaftNetwork` — Coupled shaft devices sharing rotary links across trees.
<a id="member-joints"></a>
- `readonly joints?: readonly MultibodySceneJoint[]` — Active joints between the submitted mechanisms.
<a id="member-iterations"></a>
- `readonly iterations?: number` — Common contact sweeps, defaulting to the world solver iteration count.

## See Also

[`createMultibodyScene`](createMultibodyScene.md) · [`MultibodyScene`](MultibodyScene.md) · [`MultibodySceneContact`](MultibodySceneContact.md) · [`MultibodySceneEntry`](MultibodySceneEntry.md) · [`MultibodySceneOptions`](MultibodySceneOptions.md) · [`stepMultibodyScene`](stepMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene.ts#L181`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scene.ts#L181)

<!-- END GENERATED -->
