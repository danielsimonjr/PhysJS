[PhysJS Reference](../../index.md) / [Collision](index.md) / characterContactPatches

# characterContactPatches

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:707`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/queries.ts#L707)

**Usage**

```ts
characterContactPatches(world, shape, position, options, margin)
```

Gather all contact witnesses on nearby obstacles for a translating convex mover. Normals point toward the obstacle. Each point is in the world's coordinates.

## Import

```ts
import { characterContactPatches } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function characterContactPatches(world: World, shape: ShapeDescriptor, position: NumericInput, options: MoverOptions, margin: number): { body: BodyHandle; collider: ColliderHandle; normal: number[]; contacts: { point: number[]; gap: number; }[]; }[]
```

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L707`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/queries.ts#L707)

<!-- END GENERATED -->
