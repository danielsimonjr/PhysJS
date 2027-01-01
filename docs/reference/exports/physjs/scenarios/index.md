[PhysJS Reference](../../index.md) / Scenarios

# Scenarios

<!-- BEGIN GENERATED (api-docs-gen) -->

26 public exports in category **Scenarios**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyScenarioHydraulic`](applyScenarioHydraulic.md) | function | `applyScenarioHydraulic(scene, id, command, dt)` advances one standalone named hydraulic actuator in `scene` for valve command `command` ove |
| [`createScenario`](createScenario.md) | function | `createScenario(scenario)` validates a declarative version-1 `Scenario` object, normalizes typed array vectors into plain JSON-portable copi |
| [`getScenarioChain`](getScenarioChain.md) | function | `getScenarioChain(scene, instance, id)` resolves the live `ChainHandle` for a named one-sided planar chain `id` declared on `instance` in `s |
| [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) | function | `getScenarioVoxelGrid(scene, instance, id)` resolves the live `VoxelGridHandle` for a named voxel grid `id` declared on `instance` in `scene |
| [`LoadedController`](LoadedController.md) | type | Runtime state is separate from the initial document. Advance explicitly before stepping the world. |
| [`LoadedHydraulic`](LoadedHydraulic.md) | interface | Actuator attachment and mutable hydraulic state in a loaded scene. |
| [`LoadedScenario`](LoadedScenario.md) | interface | Runtime objects created from a scenario. |
| [`LoadedSoil`](LoadedSoil.md) | interface | Soil instance restored from a scenario. |
| [`loadScenario`](loadScenario.md) | function | `loadScenario(text, format?)` parses a serialized JSON (default) or YAML scenario string and builds a validated `LoadedScenario` with all na |
| [`restoreScenario`](restoreScenario.md) | function | `restoreScenario(data)` decodes a binary `PHYSJS-SCENARIO` checkpoint produced by `snapshotScenario` (as an `ArrayBuffer` or `Uint8Array`) i |
| [`Scenario`](Scenario.md) | interface | Portable description of the simulation scene. |
| [`ScenarioAsset`](ScenarioAsset.md) | interface | Reusable asset in a scenario description. |
| [`ScenarioChain`](ScenarioChain.md) | interface | One named, one-sided planar chain in the asset's local coordinates. |
| [`ScenarioController`](ScenarioController.md) | type | Controller configuration stored in a scenario. |
| [`ScenarioFormat`](ScenarioFormat.md) | type | Supported serialization format for a scenario. |
| [`ScenarioHydraulic`](ScenarioHydraulic.md) | interface | Named actuator with body references, settings and initial state. |
| [`ScenarioInstance`](ScenarioInstance.md) | interface | Placement of an asset in a scenario. |
| [`ScenarioJoint`](ScenarioJoint.md) | interface | Connection between scenario bodies. |
| [`ScenarioShellTire`](ScenarioShellTire.md) | interface | A deformable tire attached to a named rim body. |
| [`ScenarioSoftSkin`](ScenarioSoftSkin.md) | interface | Surface binding saved with a soft body. |
| [`ScenarioSoil`](ScenarioSoil.md) | interface | Serialized soil configuration. |
| [`ScenarioSoilLoad`](ScenarioSoilLoad.md) | type | Select instance-local pads or a body's complete evolving collider set. |
| [`ScenarioVoxelGrid`](ScenarioVoxelGrid.md) | interface | `interface ScenarioVoxelGrid` describes one voxel grid of a scenario asset. Each instance of the asset gets its own grid. |
| [`ScenarioVoxelLink`](ScenarioVoxelLink.md) | interface | Join grids after their instance poses have been resolved. |
| [`serializeScenario`](serializeScenario.md) | function | `serializeScenario(scenario, format?)` validates a `Scenario` object (including unused assets) and encodes its portable initial conditions a |
| [`snapshotScenario`](snapshotScenario.md) | function | `snapshotScenario(scene)` serializes the initial `Scenario` document, binary `World` snapshot, and all live named scenario subsystem states  |

<!-- END GENERATED -->
