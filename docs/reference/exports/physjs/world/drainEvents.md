[PhysJS Reference](../../index.md) / [World](index.md) / drainEvents

# drainEvents

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/events.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/events.ts#L25)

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

### TypeScript signatures

```ts
function drainEvents(world: World): PhysicsEvent[]
```

## See Also

[`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md) · [`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`addHeightfield`](addHeightfield.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/events.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/events.ts#L25)

<!-- END GENERATED -->
