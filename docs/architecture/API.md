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

## Query two shapes

Use [shapeDistance(a, b)](../../functions/src/collision/shape-pair.ts) to measure the gap between two shapes at their supplied poses.
The query needs no world. Set `useRadii` to `false` to measure the shape cores.

For moving shapes, pass both motions to `timeOfImpact(a, b)`.
The result gives the fraction of the supplied motion at the first hit.
The function returns `undefined` if the shapes miss throughout the search interval.

## Choose a save format

| To keep | Write | Read |
| --- | --- | --- |
| Portable initial conditions | `serializeScenario(scene.scenario, format)` | `loadScenario(text, format)` |
| Current world state | `snapshot(scene.world)` | `restore(world, bytes)` updates a compatible world |
| Current scene and its named objects | `snapshotScenario(scene)` | `restoreScenario(bytes)` returns a new scene |

Use binary checkpoints only with trusted data.
The [scenario checkpoint](../../functions/src/scenario-snapshot.ts) includes the world snapshot, hydraulic state, soil grids and soft cluster history.
After restoring a scene, look up named objects in the new scene.
See the [cluster replay example](../../examples/cluster-replay.mjs) for a complete round trip.

The graph totals below include internal modules and tests.
Use the [package surfaces](package-export-surfaces.json) for public import decisions.

## Verification

| Claim | Value | Source |
| --- | ---: | --- |
| totalExports | generated | dependency-graph.json |
| totalReExports | generated | dependency-graph.json |
