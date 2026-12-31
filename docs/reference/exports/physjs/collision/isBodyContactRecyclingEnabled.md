[PhysJS Reference](../../index.md) / [Collision](index.md) / isBodyContactRecyclingEnabled

# isBodyContactRecyclingEnabled

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/recycle.ts:65`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/recycle.ts#L65)

**Usage**

```ts
isBodyContactRecyclingEnabled(world, body)
```

Check whether a body can reuse its previous contacts.

## Import

```ts
import { isBodyContactRecyclingEnabled } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function isBodyContactRecyclingEnabled(world: World, body: BodyHandle): boolean
```

## See Also

[`getContactRecycleDistance`](getContactRecycleDistance.md) · [`setBodyContactRecycling`](setBodyContactRecycling.md) · [`setContactRecycleDistance`](setContactRecycleDistance.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`CastOptions`](CastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/recycle.ts#L65`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/recycle.ts#L65)

<!-- END GENERATED -->
