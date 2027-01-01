[PhysJS Reference](../../index.md) / [Collision](index.md) / castMover

# castMover

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:1078`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/queries.ts#L1078)

**Usage**

```ts
castMover(world, shape, origin, translation, options?)
```

Cast a finite mover along `translation` with Box2D/Box3D mover slop and sliding initial-contact semantics. Ignores sensors unless `excludeSensors: false`. Returns `{ fraction: maxFraction }` when unobstructed.

## Import

```ts
import { castMover } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function castMover(world: World, shape: ShapeDescriptor, origin: NumericInput, translation: NumericInput, options?: MoverCastOptions): MoverCastResult
```

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L1078`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/queries.ts#L1078)

<!-- END GENERATED -->
