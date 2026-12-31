[PhysJS Reference](../../index.md) / [Dynamics](index.md) / clearPersistentLoad

# clearPersistentLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/persistent-loads.ts:100`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/persistent-loads.ts#L100)

**Usage**

```ts
clearPersistentLoad(world, body, component, wake)
```

Clear both components or just one without consuming any one-step accumulators.

## Import

```ts
import { clearPersistentLoad } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function clearPersistentLoad(world: World, body: BodyHandle, component?: "force" | "torque" | "both", wake?: boolean): void
```

## See Also

[`addPersistentLoad`](addPersistentLoad.md) · [`getPersistentLoad`](getPersistentLoad.md) · [`PersistentLoad`](PersistentLoad.md) · [`setPersistentLoad`](setPersistentLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/persistent-loads.ts#L100`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/persistent-loads.ts#L100)

<!-- END GENERATED -->
