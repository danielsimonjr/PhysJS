[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodySceneOptions

# MultibodySceneOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/scene.ts:50`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/multibody/scene.ts#L50)

**Usage**

```ts
interface MultibodySceneOptions
```

Settings for a single multibody scene.

## Import

```ts
import type { MultibodySceneOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodySceneOptions
```

## Public Members

<a id="member-rigidstepper"></a>
- `readonly rigidStepper?: (world: World, dt: number, hooks?: StepHooks) => void` — Use step (default) or createWasmStepper() for the rigid phases and independent constraint pairs.
<a id="member-continuous"></a>
- `readonly continuous?: boolean | MultibodyContinuousOptions` — Split at swept link impacts. Defaults to discrete detection.
<a id="member-couplerigidbodies"></a>
- `readonly coupleRigidBodies?: boolean` — Alternate link sweeps with the rigid contact and joint islands they touch. Defaults to false.
<a id="member-efforts"></a>
- `readonly efforts?: NumericInput` — External generalized forces and torques, ordered like multibody.velocity.
<a id="member-iterations"></a>
- `readonly iterations?: number` — Contact sweeps. Defaults to the world solver iteration count.
<a id="member-selfcollision"></a>
- `readonly selfCollision?: "all" | "none" | "nonAdjacent"` — By default skip direct parent-child and loop-connected pairs.

## See Also

[`createMultibodyScene`](createMultibodyScene.md) · [`MultibodyScene`](MultibodyScene.md) · [`MultibodySceneContact`](MultibodySceneContact.md) · [`MultibodySceneEntry`](MultibodySceneEntry.md) · [`MultibodyScenesOptions`](MultibodyScenesOptions.md) · [`stepMultibodyScene`](stepMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene.ts#L50`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/multibody/scene.ts#L50)

<!-- END GENERATED -->
