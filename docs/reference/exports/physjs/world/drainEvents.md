[PhysJS Reference](../../index.md) / [World](index.md) / drainEvents

# drainEvents

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/events.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/events.ts#L25)

**Usage**

```ts
drainEvents(world)
```

Returns the events queued since the last call, oldest first, and clears the queue.

## Import

```ts
import { drainEvents } from '@danielsimonjr/physjs';
```

## Details

- ```ts step(world, 1 / 60); for (const event of drainEvents(world)) if (event.type === 'contactBegin') play(event); ```

## TypeScript Signatures

```ts
function drainEvents(world: World): PhysicsEvent[]
```

## See Also

[`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md) · [`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`addVoxelGrid`](addVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/events.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/events.ts#L25)

<!-- END GENERATED -->
