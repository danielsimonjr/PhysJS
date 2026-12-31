[PhysJS Reference](../../index.md) / [Dynamics](index.md) / setPersistentLoad

# setPersistentLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/persistent-loads.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/persistent-loads.ts#L80)

**Usage**

```ts
setPersistentLoad(world, body, load, wake)
```

Replace both persistent components. Missing values are zero.

## Import

```ts
import { setPersistentLoad } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function setPersistentLoad(world: World, body: BodyHandle, load: PersistentLoad, wake?: boolean): void
```

## See Also

[`addPersistentLoad`](addPersistentLoad.md) · [`clearPersistentLoad`](clearPersistentLoad.md) · [`getPersistentLoad`](getPersistentLoad.md) · [`PersistentLoad`](PersistentLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/persistent-loads.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/persistent-loads.ts#L80)

<!-- END GENERATED -->
