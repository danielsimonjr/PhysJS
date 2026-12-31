[PhysJS Reference](../../index.md) / Soft Bodies

# Soft Bodies

<!-- BEGIN GENERATED (api-docs-gen) -->

15 public exports in category **Soft Bodies**.

| Export | Kind | Description |
| --- | --- | --- |
| [`getScenarioSoftClusterMesh`](getScenarioSoftClusterMesh.md) | function | Resolve a live mesh, including a disabled one. Removed slots are rejected. |
| [`ScenarioClusterPiece`](ScenarioClusterPiece.md) | interface | *Unverified: no doc comment* |
| [`scenarioCollisionSkins`](scenarioCollisionSkins.md) | function | Named skins selected for contact when no explicit skin list is supplied. |
| [`ScenarioSkinPiece`](ScenarioSkinPiece.md) | interface | Names after a tear. The original ID follows the first surviving region. |
| [`ScenarioSoftBody`](ScenarioSoftBody.md) | interface | Soft body definition in a scenario. |
| [`ScenarioSoftCluster`](ScenarioSoftCluster.md) | interface | Particle selection and meshes for a named soft body cluster. |
| [`ScenarioSoftClusterJoint`](ScenarioSoftClusterJoint.md) | type | One end is a particle selection. The second is either a rigid instance or a selection. |
| [`ScenarioSoftClusterMesh`](ScenarioSoftClusterMesh.md) | interface | Named mesh definition within a scenario cluster. |
| [`ScenarioSoftMesh`](ScenarioSoftMesh.md) | type | Serialized geometry of a soft mesh. |
| [`scenarioSoftOrigin`](scenarioSoftOrigin.md) | function | The parent this name was split from, or null for an original body. |
| [`scenarioSoftPieces`](scenarioSoftPieces.md) | function | All direct children of one body in creation order. |
| [`ScenarioSoftStepOptions`](ScenarioSoftStepOptions.md) | interface | *Unverified: no doc comment* |
| [`ScenarioSoftStepReport`](ScenarioSoftStepReport.md) | interface | All named bodies advance together. The report's indices use the order at entry. |
| [`separateScenarioSoftBody`](separateScenarioSoftBody.md) | function | Assign names to every additional disconnected piece in descending mass order. The original name follows the heaviest piece. |
| [`stepScenarioSoftBodies`](stepScenarioSoftBodies.md) | function | Step every named lattice and its joints. Promote separated material to independent owners after the solve, before returning to the caller. |

<!-- END GENERATED -->
