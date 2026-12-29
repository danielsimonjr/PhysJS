# PhysJS scenario format v1

A scenario describes the initial conditions for a simulation. As in [Project Chrono](https://github.com/projectchrono/chrono), a scene can be assembled from reusable assets. This schema follows PhysJS descriptors and has no Chrono file importer.

[Two falling spheres](../../examples/drop.yaml) uses the same ball at two heights. [Planar spring](../../examples/spring.json) attaches a mass to a fixed support. Both files run in the test suite.

```ts
import { getPosition, loadScenario, serializeScenario, step } from '@danielsimonjr/physjs';

const source = await (await fetch('/examples/drop.yaml')).text();
const { world, bodies, scenario } = loadScenario(source, 'yaml');
const left = bodies.get('left')!;
for (let i = 0; i < 120; i++) step(world, 1 / 120);
console.log(getPosition(world, left));
const initialJSON = serializeScenario(scenario);
```

## Document contract

A document is a single JSON object or YAML mapping. The root accepts only the following fields.

| Field | Meaning |
| --- | --- |
| `version` | Integer 1 |
| `world` | Required `dims` (2 or 3), optional `gravity`, [`solver`](CONSTRAINTS.md) and `integrator` per `createWorld` |
| `assets` | Array of objects with `id`, a `body` descriptor and optional `colliders`, `chains`, `axisLocks` and `solver` |
| `instances` | Array of objects with `id`, an `asset` ID and optional initial state overrides |
| `joints` | Optional array of joint descriptors with an `id` and instance IDs in `bodyA` and `bodyB` |
| `controllers` | Optional [wheeled and tracked controllers](VEHICLE_SCENARIOS.md) with a chassis instance ID |

IDs are case-sensitive strings with at least one non-whitespace character, unique within each array. Array order fixes insertion order. An instance may override `position`, `rotation`, `linearVelocity` and `angularVelocity`. These fields replace the corresponding values on the template. Each instance gets independent body and collider storage.

The optional [body solver settings](MOTION.md#body-dominance-and-extra-solver-iterations) on a dynamic asset are defaults for every instance. Each instance can override individual fields. For example, [dominance.yaml](../../examples/dominance.yaml) gives one ball priority during contact. The world's `solver` continues to set the base iteration count and global options.

A dynamic asset may include [`axisLocks`](MOTION.md#world-axis-locks) beside `body`. An instance can replace that object or use `axisLocks: {}` to release all axes. Initial velocities respect the selected locks. For example, the first rotor below spins only about world Y and the second retains its full initial angular velocity.

```yaml
version: 1
world: { dims: 3, gravity: [0, 0, 0] }
assets:
  - id: rotor
    body: { type: dynamic, mass: 2, inertia: [1, 2, 3], angularVelocity: [1, 2, 3] }
    axisLocks: { rotation: [true, false, true] }
instances:
  - { id: guided, asset: rotor }
  - { id: free, asset: rotor, axisLocks: {} }
```

Use SI units and finite numbers. In 3D, orientations are quaternions in `[w, x, y, z]` order. In 2D, use two-component positions and velocities and a one-component angle in radians. Joint anchors are world coordinates. A dynamic body requires a positive mass or at least one mass-bearing collider. [Colliders](COLLIDERS.md) supply density and shape, and their derived mass and inertia take precedence over explicit values. See the [shape](../../core/src/catalog/shapes.ts) and [joint](../../core/src/catalog/joints.ts) catalogs for dimensions and parameters.

## Named chains in 2D assets

[Two adjoining lanes](../../examples/chain.yaml) reuse an asset with an open floor and a closed obstacle. Add `chains` beside `body` and `colliders` on a 2D asset. Each entry needs a local `id` and body-local `vertices`. Supply [one-sided chain options](COLLIDERS.md#one-sided-chains) directly on the entry. For instance, the following floor has two friction coefficients and neighbours at the ends of the adjoining sections.

```yaml
chains:
  - id: floor
    vertices: [[4, 0], [0, 0], [-4, 0]]
    ghostBefore: [8, 0]
    ghostAfter: [-8, 0]
    materials: [{ friction: 0.2 }, { friction: 0.7 }]
```

Set `closed: true` for a loop and omit endpoint ghosts and the repeated start vertex. Chains are always one-sided and massless. Provide mass or a mass-bearing collider for a dynamic parent. Existing independent `segment2d` colliders remain independent.

Each asset's chain IDs must be unique within that asset. Instantiating the same asset twice creates independent chain and segment handles. Lookup uses two keys, so names can contain punctuation. `scene.chains.get('west')?.get('floor')` reads the original binding. `getScenarioChain` also checks that the live chain still belongs to the named body and throws on a missing or expired binding.

```ts
import {
  getChainSegments, getScenarioChain, loadScenario, restoreScenario,
  serializeScenario, snapshotScenario, spliceChainVertices,
} from '@danielsimonjr/physjs';

const source = await (await fetch('/examples/chain.yaml')).text();
const scene = loadScenario(source, 'yaml');
const west = getScenarioChain(scene, 'west', 'floor');
spliceChainVertices(scene.world, west, 1, 0, [[1, 0.25]]);

const initial = loadScenario(serializeScenario(scene.scenario, 'json'));
const resumed = restoreScenario(snapshotScenario(scene));
for (const state of [initial, resumed]) {
  const handle = getScenarioChain(state, 'west', 'floor');
  console.log(getChainSegments(state.world, handle).length); // 2, then 3
}
```

JSON and YAML preserve the initial definitions. A scenario checkpoint includes the current topology, bindings, segment handles and materials. Edits may open or close a chain or change its point count. Removing a named chain invalidates that binding, even if another chain takes its place. Additional chains created at runtime remain in the world without acquiring scenario names. Files and checkpoints without named chains keep their original version 1 representation.

## Loading and saving

- `loadScenario(text, format)` accepts `'json'` (default) or `'yaml'`. YAML aliases, parser warnings and multiple documents are rejected. Omit optional fields instead of supplying null. No file references, scripts or network requests are evaluated. Bound the input size when accepting external files.
- `createScenario(data)` accepts a typed `Scenario`, copying typed vectors into ordinary arrays. Both entry points validate every asset, including unused ones, build a fresh world and resolve joint and controller references after body creation. If validation fails, no partial world is returned.
- Both return the initial `scenario`, a live `world` and maps named `bodies`, `chains`, `joints` and `controllers` for lookup by ID. Handles belong to that world.
- `serializeScenario(scenario, format)` validates and encodes the initial document. Use `snapshot(world)` and `restore` to continue a rigid world after stepping. Use [`snapshotScenario` and `restoreScenario`](VEHICLE_SCENARIOS.md#running-and-replaying) for a complete checkpoint including vehicle and soil state.
