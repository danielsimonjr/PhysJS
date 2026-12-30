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
| `assets` | Array of objects with `id`, a `body` descriptor and optional `colliders`, `chains`, `voxelGrids`, `axisLocks` and `solver` |
| `instances` | Array of objects with `id`, an `asset` ID and optional initial state overrides |
| `voxelLinks` | Optional [voxel grid links](#named-voxel-grids) between named instances |
| `joints` | Optional array of joint descriptors with an `id` and instance IDs in `bodyA` and `bodyB` |
| `planetaries` | Optional [three-shaft differentials or reducers](TRANSMISSIONS.md#planetary-gears-and-open-differentials) with an `id` and three rotary joint IDs in `ports`. One port may be `{ fixed: true }`. Optional [`mesh`](TRANSMISSIONS.md#tooth-compliance-damping-and-backlash) sets tooth compliance and backlash |
| `torqueConverters` | Optional [hydrodynamic converters](TRANSMISSIONS.md#hydrodynamic-torque-converters) with `id`, pump, turbine and stator joint IDs in `ports`, `capacityFactor` and `torqueRatio` maps. One port may be `{ fixed: true }` |
| `clutches` | Optional [shaft clutches and brakes](TRANSMISSIONS.md#shaft-clutches-and-brakes) with an `id`, two rotary joint IDs in `ports`, `torqueLimit`, optional `modulation` and optional [`thermal` settings](TRANSMISSIONS.md#clutch-heat-fade-and-wear). One port may be `{ fixed: true }` |
| `hydraulics` | Optional [hydraulic actuators](HYDRAULICS.md) with an ID, two instance names, local anchors, reference length, circuit options and initial state |
| `fluid` | Optional [SPH domain](FLUID_BOUNDARIES.md) with `options` and a list of `boundaries` attached to named rigid instances |
| `soils` | Optional [named soil beds](#named-soil-beds) with terrain options and loads attached to instances |
| `softBodies` | Optional [named deformable bodies](#named-deformable-bodies) with meshes, material and particle attachments |
| `softSkins` | Optional [named collision and display meshes](#named-deformable-skins) bound to soft bodies |
| `softClusters` | Optional [particle selections and local collision meshes](#named-soft-body-clusters) on soft bodies |
| `softClusterJoints` | Optional [joints between clusters or a cluster and a rigid body](#named-cluster-joints) |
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

A hinge, revolute or prismatic joint can follow another scalar joint by ID. On the follower set `mimic: { joint: "driver", multiplier: -2, offset: 0.375 }`. An optional finite nonnegative `mimic.backlash` gives free travel on each side of the ideal coordinate in follower units. The [URDF guide](URDF.md#mimic-joints) describes the signed relation and backdriving. The loader enables continuous angles on participating rotary joints. Explicitly setting `continuousAngle: false` on one raises an error. The optional `initialAngle` gives its signed coordinate in radians at the supplied body poses. For a slider, the projection of `anchorB - anchorA` along the axis determines its initial displacement. Author consistent initial poses and speeds. A manually authored scenario retains those poses and corrects any mismatch during the solve. The URDF importer computes and saves compatible poses automatically.

## Named voxel grids

The [voxel bridge](../../examples/voxel-bridge.yaml) loads two copies of one bridge, each made of two editable chunks. Add `voxelGrids` beside `body` on a 2D or 3D asset. Each entry has a local `id`, `voxelSize`, signed integer coordinate rows in `cells` and optional [grid settings](COLLIDERS.md#editable-voxel-grids). Coordinates are relative to the grid's body-local `origin`. Use `neighbors` to link disjoint, aligned chunks within an instance. A single declaration links both directions and can name a grid defined later.

```ts
const scene = loadScenario(source, 'yaml');
const deck = getScenarioVoxelGrid(scene, 'lower', 'west');
setVoxel(scene.world, deck, [0, -1], false);
const resumed = restoreScenario(snapshotScenario(scene));
```

The upper bridge retains its original cells. A checkpoint preserves edits, shared boundaries and named handles. Serializing the scenario definition alone reproduces its initial cells. A dynamic grid must keep a centered mass frame with principal inertia axes after each edit. Use a batch of symmetric edits or explicit body mass and inertia with `contributesMass: false` for arbitrary changes.

The [moving terrain](../../examples/voxel-terrain.yaml) uses a root-level link between two copies of a tile. The loader resolves both grid names after instantiation and checks the optional shift in integer cells. Omitting the shift computes it from the initial poses. The link stays in the checkpoint even when the tiles move apart. The default `mode: lattice` updates shared faces at whole-cell offsets and exposes them when the grids lose alignment.

```yaml
voxelLinks:
  - { instanceA: west, gridA: ground, instanceB: east, gridB: ground, shift: [2, 0] }
```

Use `mode: surface` without `shift` to link [different cell pitches or rotated tiles](COLLIDERS.md#fractional-offsets-and-rotated-surfaces). The [two-tile example](../../examples/voxel-surfaces.yaml) places two distinct assets on one level floor. Their shared patch follows the current poses. Scene checkpoints preserve the mode and live edits.

```yaml
voxelLinks:
  - { instanceA: west, gridA: deck, instanceB: east, gridB: deck, mode: surface }
```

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
- Both return the initial `scenario`, a live `world` and maps named `bodies`, `chains`, `voxelGrids`, `joints`, `soils`, `softBodies`, `softSkins`, `softClusters`, `softClusterJoints` and `controllers` for lookup by ID. Handles belong to that world.
- `serializeScenario(scenario, format)` validates and encodes the initial document. Use `snapshot(world)` and `restore` to continue a rigid world after stepping. Use [`snapshotScenario` and `restoreScenario`](VEHICLE_SCENARIOS.md#running-and-replaying) for a complete checkpoint including vehicle and soil state.

## Named soil beds

Each entry in `soils` has an `id`, [grid and material options](SOIL.md) in `options` and an array of `loads`. Use an instance ID in `body`. Select its full collider set with `colliders: all` or describe a body-local rectangular pad with `center`, `width` and `length`. Use one batch per bed per step. The [roller](../../examples/soil-roller.yaml) demonstrates sampled contact and erosion.

```ts
for (const { soil, loads } of scene.soils.values()) {
  applySoil(scene.world, soil, loads, dt);
}
step(scene.world, dt);
```

Use `snapshotScenario` and `restoreScenario` to recover bed elevations, permanent ruts, pressure, shear, active cells and clocks. `serializeScenario` preserves initial conditions. A tracked controller's private bed remains independent of the named beds.

## Named deformable bodies

Use `softBodies` for [deformable particle lattices](SOFT_BODIES.md). The [suspended load](../../examples/soft-suspension.yaml) uses a rope attached to a rigid body above a cloth net. The [planar sheet](../../examples/soft-sheet.json) uses a triangular grid with plastic springs and an inflated ring.

Each entry has a unique `id`, a `mesh`, optional attachments and the material, mass, pin, self-contact and collider options of `addSoftBody`. Mesh coordinates are in world space. `particleRadius` on the entry overrides the generated radius. An attachment such as `{ particle: 8, body: payload }` creates a spherical joint at the free particle's position with the named rigid instance. Particle indices start at zero.

| `mesh.type` | Fields | Dimensions |
| --- | --- | --- |
| `rope` | `start`, `end`, `particles` | 2 or 3 |
| `cloth` | `origin`, increment vectors `du`, `dv` and counts `nu`, `nv` | 3 |
| `grid` | `center`, `halfExtents`, `counts` | 2 or 3 |
| `clothAnisotropic` | Same grid as `cloth`, with `warp`, `weft` and `shear` each specifying `hertz` and `dampingRatio` | 3 |
| `clothTube` | `origin`, displacement `axis`, `radiusStart`, `radiusEnd`, `numAround`, `numAlong` | 3 |
| `sphere` | `center`, `radius`, icosphere `subdivisions` starting at zero | 3 |
| `trimesh` | `vertices`, `triangles` with zero-based indices | 3 |
| `disk` | `center`, `radius`, `particles` | 2 |
| `mesh` | `positions` and optional `edges`, `bendEdges`, `edgeOverrides`, `dihedrals` (3D), `cells`, `surface`, `particleRadius` | 2 or 3 |

```ts
import {
  createWasmSoftStepper, loadScenario, restoreScenario, snapshotScenario,
  stepSoftBodies, tearSoftEdges,
} from '@danielsimonjr/physjs';

const scene = loadScenario(yamlText, 'yaml');
stepSoftBodies(scene.world, [...scene.softBodies.values()], 1 / 120);
tearSoftEdges(scene.softBodies.get('tether')!, [3]);
const saved = snapshotScenario(scene);
const resumed = restoreScenario(saved);
const advance = createWasmSoftStepper();
advance(resumed.world, [...resumed.softBodies.values()], 1 / 120);
```

A coupled step advances the whole world once. Submit the complete set in insertion order. The portable document represents the initial scene. For a trusted binary checkpoint, `snapshotScenario` retains the active particle, collider and joint handles, pending targets, live material and per-edge overrides, impulses, plastic rest lengths, removed springs and topology version. Restore recreates the original mesh, reapplies the removed edges to derive the exposed surface and remaining cells, and verifies the restored bindings. Removing a named particle or its collider invalidates that binding. A world-only snapshot omits the separate deformable history.

## Named deformable skins

Each entry in `softSkins` has a unique `id`, a soft `body` ID and a `binding`. Supply [skin options](SOFT_SKINS.md#bind-once-and-refresh-after-motion) for cell, direct or nearest binding. A binding such as `{ mode: refine, subdivisions: 3 }` refines each edge of the initial boundary into three intervals. Multiple meshes can share one body. Serializing a cell binding with a Float32 vertex buffer adds `precision: float32` to retain the vertex rounding allowance when reopening a JSON or YAML array.

Use `scene.softSkins.get(id)` for rendering, queries, loads, or [rigid collision](SOFT_SKINS.md#collision-with-rigid-bodies). Choose at most one ordinary skin per owner in the step options. You can also supply collision meshes on clusters. The initial document retains every binding. Restore reconstructs skins before applying lattice cuts. Retrieve fresh skin objects from the restored scene. Run `node examples/skin-impact.mjs` after building for a complete [YAML case](../../examples/skin-impact.yaml).

## Named soft-body clusters

Use `softClusters` to select particles on a named lattice and bind [collision meshes](SOFT_CLUSTERS.md) to those particles. A body can have overlapping selections, each with its own materials and masks. Run `bun run build` and `node examples/cluster-replay.mjs` to replay a [3D press and ball](../../examples/cluster-press.yaml) and [2D strips above linked voxel grids](../../examples/cluster-fold.json). The example compares TypeScript and WebAssembly contact reports and checkpoint bytes.

Each cluster requires an `id`, a soft `body` ID and a nonempty `particles` list of parent particle indices. The following selection assumes a planar soft body named `strips` with particles 2 and 3.

```yaml
softClusters:
  - id: upper
    body: strips
    particles: [2, 3]
    pinned: true
    target: { position: [0, -0.3], rotation: [0] }
    meshes:
      - id: edge
        binding: { mode: direct, particles: [2, 3], indices: [0, 1] }
        radius: 0.05
        friction: 0
        selfContacts: true
```

- `pinned` optionally pins or releases all members. The loader applies these overrides in cluster order before assigning any targets. A `target` requires all members to be pinned after the overrides. Supply a world-space `position` for the cluster's center of mass and optionally a `rotation` for its rest shape. The target applies over the first step. For overlapping selections the last pin override and last target for a shared particle each take precedence.
- `meshes` is optional. A mesh requires a locally unique `id` and a `binding`. The `direct` mode uses parent particle indices. The `nearest` and `cells` modes use vertices relative to the cluster's rest center of mass. Cell embedding requires all nodes of each supporting cell in the selection. Mesh settings include `enabled`, `selfContacts`, `radius`, `friction`, `restitution`, `collisionGroups` and `solverGroups`.
- `scene.softClusters.get(id)` returns the cluster. `getScenarioSoftClusterMesh(scene, clusterId, meshId)` returns a live mesh, including a disabled mesh. Use its `skin` for queries and display. The same mesh ID can occur in different selections.

Pass the chosen clusters explicitly to each step, including after restoring. Their meshes replace those bodies' default boundaries unless `includeBoundary` is enabled. An explicitly selected ordinary skin remains active alongside the cluster meshes. The step's cluster array determines the `cluster` indices in contact reports. Mesh indices follow the declaration order within each group.

```ts
const scene = loadScenario(yamlText, 'yaml');
const panel = getScenarioSoftClusterMesh(scene, 'press', 'panel');
setSoftClusterMeshEnabled(panel, true);
const copy = restoreScenario(snapshotScenario(scene));
const report = stepSoftBodies(copy.world, [...copy.softBodies.values()], 1 / 240, {
  surfaceContacts: { clusters: [...copy.softClusters.values()], deformable: true },
});
```

`serializeScenario` preserves initial declarations. A scenario checkpoint retains live pin changes, pending targets, mesh activation and removed mesh slots. Restore reconstructs the original bindings before applying cuts and returns independent handles. A removed mesh leaves its slot vacant and named lookup throws. Removing a named cluster, adding undeclared meshes to a named cluster, or changing the original definitions invalidates the checkpoint bindings. Declare optional meshes up front with `enabled: false` to activate them during a replay. Documents without clusters retain the previous version 1 checkpoint layout.

## Named cluster joints

Add a `softClusterJoints` entry for each [cluster joint](SOFT_CLUSTERS.md#joints-on-selected-particles). Give it a unique `id`, a `cluster` from `softClusters`, and either a rigid instance `body` or a second selection `targetCluster`. Anchors and axes use the two local frames. The loader resolves all groups before validating the joints. Each declaration uses the same options and dimensional restrictions as `addSoftClusterJoint`.

```yaml
softClusterJoints:
  - id: left
    cluster: support
    targetCluster: platform
    type: spring
    anchorA: [-0.5, 0]
    anchorB: [-0.5, 0]
    restLength: 1
    stiffness: 150
    damping: 25
  - id: hook
    cluster: platform
    body: payload
    type: revolute
    anchorA: [0.2, 0]
```

Set [`continuousAngle: true`](SOFT_CLUSTERS.md#tracking-turns) for a multi-turn revolute joint or hinge, or [`warmStart: true`](SOFT_CLUSTERS.md#joint-warm-starts) for any cluster joint. A checkpoint preserves the angle and the previous step’s reusable impulses. See [cluster-turns.yaml](../../examples/cluster-turns.yaml).

Submit the chosen joints explicitly on every soft step. Reactions follow the array order. A checkpoint preserves removal through `removeSoftClusterJoint` and restores fresh bindings to the resumed scene. The original ID stays in the map so a caller can inspect its state. Filter out removed joints before stepping. Changes to definitions, reordered bindings and removed named endpoints invalidate the checkpoint. Runtime-only joints must be recreated after restore. `serializeScenario` always writes the initial document, including the original joints.

```ts
const resumed = restoreScenario(snapshotScenario(scene));
const clusterJoints = [...resumed.softClusterJoints.values()].filter(isSoftClusterJointLive);
const report = stepSoftBodies(resumed.world, [...resumed.softBodies.values()], 1 / 120, {
  clusterJoints,
});
```

Run `bun run build` and `node examples/cluster-suspension.mjs` for the complete [two-spring suspension](../../examples/cluster-suspension.yaml). The bar and off-center payload have a total mass of 3 kg. After 3 s the two springs support about 12.753 and 16.677 N, totaling 29.43 N. The hook carries 9.81 N. The example releases the payload, saves the scene and compares resumed WebAssembly reactions and checkpoint bytes with the continuing TypeScript simulation.

### Powered cluster joints

Use `motor` and `limits` on the joint itself. See [motors and limits](SOFT_CLUSTERS.md#motors-and-limits) for speed commands, position gains and cap units. A checkpoint persists the active settings even when controls were added or removed after loading. The initial document stays unchanged. Retrieve the current settings from `getSoftClusterJointControl` on the restored joint.

```yaml
softClusterJoints:
  - id: slide
    type: prismatic
    cluster: rail
    body: carriage
    axis: [1, 0, 0]
    limits: [-0.2, 0.2]
    motor: { speed: 1, maxEffort: 100 }
```

Run `node examples/cluster-stage.mjs` after building to load the complete [slider and rotating disk](../../examples/cluster-stage.yaml). The carriage travels to 0.2 m and the disk reaches its angular stop at a relative twist of 0.5 rad. The stops balance the 100 N slider and 20 N m hinge commands. The example reverses the slider, disengages the hinge motor and stops, then checks replay through the opposite end of travel.

### Persistent body loads

Set `persistentLoad` on a dynamic asset or an instance. The value on an instance replaces the complete asset load, and `{}` clears it. A `force` is a world vector in N. A `torque` is a world vector in N m, with one z component in a planar scene. An optional world `point` requires a force. The moment arm is measured once after collider mass updates. See the [three rotor example](../../examples/persistent-loads.yaml) and [runtime controls](MOTION.md#persistent-forces-and-torques).
