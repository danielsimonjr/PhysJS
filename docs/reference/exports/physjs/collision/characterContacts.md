[PhysJS Reference](../../index.md) / [Collision](index.md) / characterContacts

# characterContacts

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:655`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L655)

**Usage**

```ts
characterContacts(world, shape, position, options, margin)
```

Distance and obstacle witness for each nearby support. Keep the signed gap and physical point here, including when a character's core is inside a collider.

## Import

```ts
import { characterContacts } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function characterContacts(world: World, shape: ShapeDescriptor, position: NumericInput, options: MoverOptions, margin: number): any[]
```

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`collideMover`](collideMover.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L655`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L655)

<!-- END GENERATED -->
