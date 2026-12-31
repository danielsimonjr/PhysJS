# Component reference

## World and solver

| Component | Responsibility | Starting point |
| --- | --- | --- |
| Body fields | Define field roles, widths and defaults | [body-fields.ts](../../core/src/catalog/body-fields.ts) |
| World construction | Resolve gravity and solver options | [create-world.ts](../../functions/src/world/create-world.ts) |
| Body access | Add and remove bodies and expose field accessors | [bodies.ts](../../functions/src/world/bodies.ts) |
| Collider state | Attach shapes, set groups and change material properties | [colliders.ts](../../functions/src/world/colliders.ts) |
| Contact detection | Plan contact tests and construct manifolds | [contacts.ts](../../functions/src/collision/contacts.ts) |
| Joint configuration | Resolve travel limits, motors and springs | [settings.ts](../../functions/src/joints/settings.ts) |
| Constraint solver | Prepare and solve rows for a time step | [solver.ts](../../functions/src/dynamics/solver.ts) |
| Event delivery | Compare touching pairs and drain queued events | [events.ts](../../functions/src/world/events.ts) |

## Other entry points

- [Continuum models](../../functions/src/continuum/index.ts) select a model from a scenario and support JSON and YAML input.
- [Multibody motion](../../functions/src/multibody/step.ts) separates trial state from the accepted step.
- [Instruments](../../functions/src/instruments.ts) collect lidar and radar returns.
  [ROS 2 messages](../../functions/src/ros2/messages.ts) convert samples to message records.
- [Soil](../../functions/src/soil.ts) holds the terrain grid and supplies local height and state queries.
- [Scenario loading](../../functions/src/scenario.ts) resolves portable initial conditions.
  [Snapshots](../../functions/src/world/snapshot.ts) store runtime state.

## From input data to the solver

| Input | Where the engine uses the data |
| --- | --- |
| Articulated track | [Track assembly](../../functions/src/articulated-track.ts) connects pairs of wheels to pivoting bogies. See the [bogie example](../../examples/articulated-track-bogie.json). |
| Cable guides | [Cable geometry](../../functions/src/multibody/cable-pulley.ts) combines straight spans and pulley arcs. [Scene cables](../../functions/src/multibody/scene-cable.ts) report slack and tension. |
| Soft cluster joint | [Joint preparation](../../functions/src/continuum/soft-cluster-joint.ts) resolves the endpoints. The [constraint solver](../../functions/src/continuum/soft-cluster-constraint.ts) couples the cluster to a body or another cluster. |
| Layered terrain | [Soil layers](../../functions/src/soil-layers.ts) select the material at the contact depth. The deeper material applies at each boundary. |
| Robot description | The [URDF loader](../../functions/src/urdf.ts) uses [mesh conversion](../../functions/src/urdf-mesh.ts) for colliders. [Motor commands](../../functions/src/urdf-motor.ts) control the joints. |
| Hydraulic actuator | The [coupled step](../../functions/src/hydraulic-step.ts) solves for actuator loads and body motion together. |
| Finite plastic deformation | The [plasticity model](../../functions/src/continuum/finite-plastic.ts) keeps element history between steps and supports dense and sparse tangent matrices. |
| Native Box recording | [Replay](../../functions/src/box-recording.ts) uses [shape filters](../../functions/src/box-filters.ts) for contacts and queries. [Mass conversion](../../functions/src/box-mass.ts) relates the native origin to the center of mass. |

## Finding callers

Use [the inventory](FILE_INVENTORY.md) to locate a file and [the graph](DEPENDENCY_GRAPH.md) to trace its imports.
The [unused analysis](unused-analysis.md) lists static analysis candidates.
Check the build scripts before removing a file.
For example, [the assembly build](../../assembly/build.mjs) reads the kernel as input text.
The [duplicate report](duplicate-symbols.md) distinguishes shared names from module identity.

## Verification

| Claim | Value | Source |
| --- | ---: | --- |
| reachableFiles | generated | dependency-graph.json |
| orphanedFiles | generated | dependency-graph.json |
| totalInterfaces | generated | dependency-graph.json |
