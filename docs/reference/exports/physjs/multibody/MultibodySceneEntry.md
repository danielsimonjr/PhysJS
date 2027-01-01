[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodySceneEntry

# MultibodySceneEntry

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/scene.ts:177`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/scene.ts#L177)

**Usage**

```ts
interface MultibodySceneEntry
```

One participant in a shared world step. Inputs apply only to this mechanism.

## Import

```ts
import type { MultibodySceneEntry } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodySceneEntry
```

## Public Members

<a id="member-world"></a>
- `readonly world: World` — *Unverified: no doc comment*
<a id="member-multibody"></a>
- `readonly multibody: Multibody` — *Unverified: no doc comment*
<a id="member-bodies"></a>
- `readonly bodies: ReadonlyMap<string, BodyHandle>` — A kinematic-position collision proxy for each participating link ID.
<a id="member-root"></a>
- `readonly root?: BodyHandle` — URDF base handle. A static base participates in self-contact filtering.
<a id="member-efforts"></a>
- `readonly efforts?: NumericInput` — External generalized forces and torques, ordered like multibody.velocity.
<a id="member-selfcollision"></a>
- `readonly selfCollision?: "all" | "nonAdjacent" | "none"` — By default skip direct parent-child and loop-connected pairs.

## See Also

[`createMultibodyScene`](createMultibodyScene.md) · [`MultibodyScene`](MultibodyScene.md) · [`MultibodySceneContact`](MultibodySceneContact.md) · [`MultibodySceneOptions`](MultibodySceneOptions.md) · [`MultibodyScenesOptions`](MultibodyScenesOptions.md) · [`stepMultibodyScene`](stepMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene.ts#L177`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/scene.ts#L177)

<!-- END GENERATED -->
