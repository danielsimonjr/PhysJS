[PhysJS Reference](../../index.md) / [Collision](index.md) / findContacts

# findContacts

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/contacts.ts:112`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/contacts.ts#L112)

**Usage**

```ts
findContacts(world, options?)
```

Every contact in the world, one manifold per touching collider pair, sorted by collider handles.

## Import

```ts
import { findContacts } from '@danielsimonjr/physjs';
```

## Details

- ```ts const ground = addBody(world, { type: 'static' }); addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 }); const ball = addBody(world, { type: 'dynamic', position: [0, 1.4, 0] }); addCollider(world, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1000 }); findContacts(world); // one manifold, normal [0, 1, 0], depth 0.1 ```
- The configured broadphase excludes self-pairs and, by default, solid pairs of two prescribed bodies. ActiveCollisionTypes can admit these prescribed pairs. Normals point from `colliderA` to `colliderB`.

### TypeScript signatures

```ts
function findContacts(world: World, options?: ContactOptions): ContactManifold[]
```

## See Also

[`ContactOptions`](ContactOptions.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/contacts.ts#L112`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/contacts.ts#L112)

<!-- END GENERATED -->
