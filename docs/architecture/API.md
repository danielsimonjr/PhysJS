# Public API guide

Use [the engine entry point](../../functions/src/index.ts) for operations and [the core entry point](../../core/src/index.ts) for shared declarations.
The [export report](package-export-surfaces.json) lists the names that the graph resolves.

## Create, advance and restore a world

```ts
import {
  addBody, createWorld, drainEvents, getPosition, restore, snapshot, step,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
const body = addBody(world, {
  type: 'dynamic',
  mass: 1,
  inertia: [0.1, 0.1, 0.1],
  position: [0, 5, 0],
});
const saved = snapshot(world);
step(world, 1 / 60);
const afterStep = getPosition(world, body);
const events = drainEvents(world);
restore(world, saved);
```

The example reads position before restore. The saved state includes the body.
The [body accessors](../../functions/src/world/bodies.ts) resolve the handle on each call.

## Contracts

| Call | What the caller receives |
| --- | --- |
| [createWorld(options)](../../functions/src/world/create-world.ts) | A new world with its own stores and solver state |
| [addBody(world, descriptor)](../../functions/src/world/bodies.ts) | A generation-tagged body handle |
| [step(world, dt, hooks?)](../../functions/src/world/step.ts) | An in-place update with optional reporting callbacks |
| [drainEvents(world)](../../functions/src/world/events.ts) | The pending events, removed from the queue |
| [snapshot(world)](../../functions/src/world/snapshot.ts) | An `ArrayBuffer` with the header and runtime state |
| [restore(world, data)](../../functions/src/world/snapshot.ts) | An in-place restore from an `ArrayBuffer` or `Uint8Array` |
| [loadScenario(text, format)](../../functions/src/scenario.ts) | A loaded scene from JSON by default or from YAML |

Restore throws a `RangeError` for incompatible headers.
Check the dimension, integrator and body layout when a saved world fails to load.

The graph totals below include internal modules and tests.
Use the [package surfaces](package-export-surfaces.json) for public import decisions.

## Verification

| Claim | Value | Source |
| --- | ---: | --- |
| totalExports | 1562 | dependency-graph.json |
| totalReExports | 477 | dependency-graph.json |
