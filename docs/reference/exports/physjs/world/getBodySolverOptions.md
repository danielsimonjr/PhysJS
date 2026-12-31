[PhysJS Reference](../../index.md) / [World](index.md) / getBodySolverOptions

# getBodySolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/body-solver.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/body-solver.ts#L35)

**Usage**

```ts
getBodySolverOptions(world, body)
```

Return a copy. Bodies without overrides use group zero and the world's sweep count.

## Import

```ts
import { getBodySolverOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getBodySolverOptions(world: World, body: BodyHandle): Required<BodySolverOptions>
```

## See Also

[`setBodySolverOptions`](setBodySolverOptions.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md) · [`addCollider`](addCollider.md) · [`addColliders`](addColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/body-solver.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/body-solver.ts#L35)

<!-- END GENERATED -->
