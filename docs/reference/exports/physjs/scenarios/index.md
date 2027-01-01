[PhysJS Reference](../../index.md) / Scenarios

# Scenarios

<!-- BEGIN GENERATED (api-docs-gen) -->

26 public exports in category **Scenarios**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyScenarioHydraulic`](applyScenarioHydraulic.md) | function | Queue one named actuator load and retain its pressure and spool state. |
| [`createScenario`](createScenario.md) | function | Normalize typed vectors and keep an independent copy of the initial conditions. |
| [`getScenarioChain`](getScenarioChain.md) | function | Resolve an instance-local chain ID, rejecting unknown or removed bindings. |
| [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) | function | Resolve a named grid after cell, neighbor or material edits. |
| [`LoadedController`](LoadedController.md) | type | Runtime state is separate from the initial document. Advance explicitly before stepping the world. |
| [`LoadedHydraulic`](LoadedHydraulic.md) | interface | Actuator attachment and mutable hydraulic state in a loaded scene. |
| [`LoadedScenario`](LoadedScenario.md) | interface | Runtime objects created from a scenario. |
| [`LoadedSoil`](LoadedSoil.md) | interface | Soil instance restored from a scenario. |
| [`loadScenario`](loadScenario.md) | function | Parse a single document and resolve its named references. |
| [`restoreScenario`](restoreScenario.md) | function | Resume a trusted checkpoint into a fresh world and independent controller buffers. |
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
| [`serializeScenario`](serializeScenario.md) | function | Encode validated initial conditions, including unused assets. |
| [`snapshotScenario`](snapshotScenario.md) | function | Record the initial document, world and every named controller in one binary envelope. The initial document and named body and chain bindings |

<!-- END GENERATED -->
