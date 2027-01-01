[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyScene

# MultibodyScene

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/scene.ts:40`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/scene.ts#L40)

**Usage**

```ts
interface MultibodyScene
```

Multibody model and its connection to the scene.

## Import

```ts
import type { MultibodyScene } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyScene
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

## See Also

[`createMultibodyScene`](createMultibodyScene.md) · [`MultibodySceneContact`](MultibodySceneContact.md) · [`MultibodySceneEntry`](MultibodySceneEntry.md) · [`MultibodySceneOptions`](MultibodySceneOptions.md) · [`MultibodyScenesOptions`](MultibodyScenesOptions.md) · [`stepMultibodyScene`](stepMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene.ts#L40`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/scene.ts#L40)

<!-- END GENERATED -->
