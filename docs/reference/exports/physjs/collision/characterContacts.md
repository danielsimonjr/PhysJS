[PhysJS Reference](../../index.md) / [Collision](index.md) / characterContacts

# characterContacts

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:378`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/queries.ts#L378)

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

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md) · [`MoverOptions`](MoverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L378`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/queries.ts#L378)

<!-- END GENERATED -->
