[PhysJS Reference](../../index.md) / [World](index.md) / getBodySolverOptions

# getBodySolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/body-solver.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/body-solver.ts#L35)

**Usage**

```ts
getBodySolverOptions(world, body)
```

Return a copy. Bodies without overrides use group zero and the world's sweep count.

## Import

```ts
import { getBodySolverOptions } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getBodySolverOptions(world: World, body: BodyHandle): Required<BodySolverOptions>
```

## See Also

[`setBodySolverOptions`](setBodySolverOptions.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md) · [`addCollider`](addCollider.md) · [`addColliders`](addColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/body-solver.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/body-solver.ts#L35)

<!-- END GENERATED -->
