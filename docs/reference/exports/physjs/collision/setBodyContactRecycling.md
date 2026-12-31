[PhysJS Reference](../../index.md) / [Collision](index.md) / setBodyContactRecycling

# setBodyContactRecycling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/recycle.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/recycle.ts#L41)

**Usage**

```ts
setBodyContactRecycling(world, body, enabled)
```

Per-body permission, independent of the global threshold. Applies on the next detection.

## Import

```ts
import { setBodyContactRecycling } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function setBodyContactRecycling(world: World, body: BodyHandle, enabled: boolean): void
```

## See Also

[`getContactRecycleDistance`](getContactRecycleDistance.md) · [`isBodyContactRecyclingEnabled`](isBodyContactRecyclingEnabled.md) · [`setContactRecycleDistance`](setContactRecycleDistance.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`CastOptions`](CastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/recycle.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/recycle.ts#L41)

<!-- END GENERATED -->
