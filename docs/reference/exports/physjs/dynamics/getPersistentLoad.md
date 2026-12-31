[PhysJS Reference](../../index.md) / [Dynamics](index.md) / getPersistentLoad

# getPersistentLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/persistent-loads.ts:33`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/persistent-loads.ts#L33)

**Usage**

```ts
getPersistentLoad(world, body)
```

Read independent copies of the persistent components, excluding gravity and one-step loads.

## Import

```ts
import { getPersistentLoad } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getPersistentLoad(world: World, body: BodyHandle): { force: number[]; torque: number[]; }
```

## See Also

[`addPersistentLoad`](addPersistentLoad.md) · [`clearPersistentLoad`](clearPersistentLoad.md) · [`PersistentLoad`](PersistentLoad.md) · [`setPersistentLoad`](setPersistentLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/persistent-loads.ts#L33`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/persistent-loads.ts#L33)

<!-- END GENERATED -->
