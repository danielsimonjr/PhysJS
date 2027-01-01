[PhysJS Reference](../../index.md) / Soft Bodies

# Soft Bodies

<!-- BEGIN GENERATED (api-docs-gen) -->

15 public exports in category **Soft Bodies**.

| Export | Kind | Description |
| --- | --- | --- |
| [`getScenarioSoftClusterMesh`](getScenarioSoftClusterMesh.md) | function | `getScenarioSoftClusterMesh(scene, cluster, id)` resolves a live `SoftClusterMesh` handle by scenario `cluster` ID and cluster-local mesh `i |
| [`ScenarioClusterPiece`](ScenarioClusterPiece.md) | interface | *Unverified: no doc comment* |
| [`scenarioCollisionSkins`](scenarioCollisionSkins.md) | function | `scenarioCollisionSkins(scene)` validates the soft-skin bindings of `scene` and returns the array of `SoftSkin` instances marked with `colli |
| [`ScenarioSkinPiece`](ScenarioSkinPiece.md) | interface | Names after a tear. The original ID follows the first surviving region. |
| [`ScenarioSoftBody`](ScenarioSoftBody.md) | interface | Soft body definition in a scenario. |
| [`ScenarioSoftCluster`](ScenarioSoftCluster.md) | interface | Particle selection and meshes for a named soft body cluster. |
| [`ScenarioSoftClusterJoint`](ScenarioSoftClusterJoint.md) | type | One end is a particle selection. The second is either a rigid instance or a selection. |
| [`ScenarioSoftClusterMesh`](ScenarioSoftClusterMesh.md) | interface | Named mesh definition within a scenario cluster. |
| [`ScenarioSoftMesh`](ScenarioSoftMesh.md) | type | Serialized geometry of a soft mesh. |
| [`scenarioSoftOrigin`](scenarioSoftOrigin.md) | function | `scenarioSoftOrigin(scene, id)` returns the immediate parent soft-body name from which `id` was separated in `scene`, or `null` if `id` is a |
| [`scenarioSoftPieces`](scenarioSoftPieces.md) | function | `scenarioSoftPieces(scene, id)` returns an array of all direct child soft-body IDs separated from `id` in `scene`, in creation order. |
| [`ScenarioSoftStepOptions`](ScenarioSoftStepOptions.md) | interface | *Unverified: no doc comment* |
| [`ScenarioSoftStepReport`](ScenarioSoftStepReport.md) | interface | All named bodies advance together. The report's indices use the order at entry. |
| [`separateScenarioSoftBody`](separateScenarioSoftBody.md) | function | `separateScenarioSoftBody(scene, parent, names)` promotes disconnected structural components of the named soft body `parent` in `scene` into |
| [`stepScenarioSoftBodies`](stepScenarioSoftBodies.md) | function | `stepScenarioSoftBodies(scene, dt, options?)` advances all named soft bodies and live soft-cluster joints in `scene` by `dt` seconds, automa |

<!-- END GENERATED -->
