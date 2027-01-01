[PhysJS Reference](../../index.md) / Multibody

# Multibody

<!-- BEGIN GENERATED (api-docs-gen) -->

75 public exports in category **Multibody**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyMultibodyImpulse`](applyMultibodyImpulse.md) | function | `applyMultibodyImpulse(model, id, impulse, point?, angularImpulse?)` applies an instantaneous world-space linear `impulse` (N s) at `point`  |
| [`createMultibody`](createMultibody.md) | function | `createMultibody(descriptor)` validates and compiles a reduced-coordinate articulated rigid-body tree (`Multibody`) with optional floating b |
| [`createMultibodyScene`](createMultibodyScene.md) | function | `createMultibodyScene(world, multibody, colliders)` attaches body-local `ColliderDescriptor[]` lists onto `kinematic-position` proxy bodies  |
| [`createMultibodySceneJoint`](createMultibodySceneJoint.md) | function | `createMultibodySceneJoint(sceneA, sceneB, descriptor)` creates a frozen cross-mechanism constraint (`MultibodySceneJoint`) connecting `link |
| [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md) | function | `createMultibodyShaftNetwork(ports, devices)` binds named 1-DOF rotary links across one or more `MultibodyScene` mechanisms in a common `wor |
| [`createUrdfMultibodyScene`](createUrdfMultibodyScene.md) | function | `createUrdfMultibodyScene(robot)` builds a fresh collision-ready `MultibodyScene` (`{ multibody, world, bodies, root }`) from an imported `U |
| [`forwardDynamics`](forwardDynamics.md) | function | `forwardDynamics(model, efforts)` solves for instantaneous generalized accelerations `qdd` (`Float64Array`) given applied generalized `effor |
| [`forwardKinematics`](forwardKinematics.md) | function | `forwardKinematics(model, accelerations?)` recursively computes world-space COM `position`, scalar-first unit quaternion `rotation`, joint ` |
| [`inverseDynamics`](inverseDynamics.md) | function | `inverseDynamics(model, accelerations)` runs recursive Newton–Euler backward wrench accumulation (`subtreeEfforts(model, forwardKinematics(m |
| [`inverseKinematics`](inverseKinematics.md) | function | `inverseKinematics(model, targets, options?)` solves a damped Gauss–Newton inverse kinematics problem over one or more simultaneous link pos |
| [`InverseKinematicsOptions`](InverseKinematicsOptions.md) | interface | Controls for the inverse kinematics iteration. |
| [`InverseKinematicsResult`](InverseKinematicsResult.md) | interface | Solution and status from inverse kinematics. |
| [`LoadedReduced`](LoadedReduced.md) | interface | *Unverified: no doc comment* |
| [`Multibody`](Multibody.md) | interface | Topology and dynamic state of a linked system. |
| [`MultibodyBase`](MultibodyBase.md) | interface | An optional unconstrained root. All velocities are world-frame vectors. |
| [`MultibodyCableGuide`](MultibodyCableGuide.md) | type | A fixed world point or a guide attached to a link at a local COM offset. |
| [`MultibodyCableState`](MultibodyCableState.md) | interface | Cable slack, span lengths and pulley geometry at the current pose. |
| [`MultibodyCheckpointOptions`](MultibodyCheckpointOptions.md) | interface | *Unverified: no doc comment* |
| [`MultibodyClosure`](MultibodyClosure.md) | interface | Compiled loop and the last step's world reactions on endpoint B. |
| [`multibodyClutchState`](multibodyClutchState.md) | function | `multibodyClutchState(model, id)` reads the live `ClutchState` (`status`, `limits`, `modulation`, `slipAngle`, `slipSpeed`, `positions`, `sp |
| [`MultibodyContact`](MultibodyContact.md) | interface | A positive normal impulse acts on B along contact.normal. The other side receives its opposite. |
| [`multibodyContactFeedback`](multibodyContactFeedback.md) | function | `multibodyContactFeedback(model, bodies)` returns a `postSolve` callback `(result: SolvedContact) => void` that feeds solved rigid-world con |
| [`MultibodyContinuousOptions`](MultibodyContinuousOptions.md) | type | All active, responding pairs involving a mapped link are swept. |
| [`MultibodyDescriptor`](MultibodyDescriptor.md) | interface | Description of a linked multibody system. |
| [`MultibodyDrive`](MultibodyDrive.md) | interface | Joint-space PD servo. Target and speed use radians or metres. |
| [`multibodyEnergy`](multibodyEnergy.md) | function | `multibodyEnergy(model)` computes the mechanical energy `{ kinetic, potential, elastic?, total }` in joules of a `Multibody` (`potential = - |
| [`MultibodyFrame`](MultibodyFrame.md) | interface | World-space motion of the principal frame at a link's centre of mass. |
| [`multibodyFromUrdf`](multibodyFromUrdf.md) | function | `multibodyFromUrdf(robot)` converts an imported `UrdfRobot` from its authored home pose into a reduced-coordinate `Multibody` (supporting `h |
| [`multibodyGeneralizedForce`](multibodyGeneralizedForce.md) | function | `multibodyGeneralizedForce(model, id, force, point?, torque?)` maps a world-space `force` (N) applied at world `point` (defaulting to link ` |
| [`multibodyJacobian`](multibodyJacobian.md) | function | `multibodyJacobian(model, id, point?)` computes the `6 x dof` world-space geometric Jacobian `[J_linear; J_angular]` for link `id` at world  |
| [`MultibodyLink`](MultibodyLink.md) | interface | A principal-axis rigid body and its joint to an earlier link or the fixed base. |
| [`MultibodyLoop`](MultibodyLoop.md) | interface | A bilateral constraint between two links or a link and the world. |
| [`multibodyLoopState`](multibodyLoopState.md) | function | `multibodyLoopState(model, id)` reads the live anchor positions (`pointA`, `pointB`), constraint `error` (m), relative `speed` (m/s), and la |
| [`MultibodyLoopState`](MultibodyLoopState-interface-2.md) | interface | Current measurements of a multibody loop closure. |
| [`multibodyMassMatrix`](multibodyMassMatrix.md) | function | `multibodyMassMatrix(model)` assembles the symmetric positive-definite joint-space inertia matrix `H(q)` (`number[][]` of size `dof x dof`)  |
| [`MultibodyMimic`](MultibodyMimic.md) | interface | Scalar coupling with optional backlash. A is the source link and B the follower. The one-element reaction arrays refer to the follower's coo |
| [`multibodyMimicState`](multibodyMimicState.md) | function | `multibodyMimicState(model, follower)` returns the signed coordinate residual, velocity residual, and last-step coupling impulse/efforts (`{ |
| [`MultibodyNode`](MultibodyNode.md) | interface | Node in the multibody topology. |
| [`multibodyPlanetaryState`](multibodyPlanetaryState.md) | function | `multibodyPlanetaryState(model, id)` reads the live `PlanetaryState` (ratios, assembly `phase`, phase `error`, residual `speed`, port `posit |
| [`MultibodyScene`](MultibodyScene.md) | interface | Multibody model and its connection to the scene. |
| [`MultibodySceneContact`](MultibodySceneContact.md) | interface | Scene indices disambiguate repeated link IDs. Ordinary rigid bodies have no index. |
| [`MultibodySceneEntry`](MultibodySceneEntry.md) | interface | One participant in a shared world step. Inputs apply only to this mechanism. |
| [`MultibodySceneJoint`](MultibodySceneJoint.md) | interface | Reuse this handle on each shared step. Its endpoints are bound by model identity. |
| [`MultibodySceneJointDescriptor`](MultibodySceneJointDescriptor.md) | interface | Input description of a scene joint. |
| [`multibodySceneJointState`](multibodySceneJointState.md) | function | `multibodySceneJointState(joint)` reads the live anchor geometry, constraint error/speed, coordinate/limit/motor reactions, and optional cab |
| [`MultibodySceneJointState`](MultibodySceneJointState-interface-2.md) | interface | Measured state of a scene joint. |
| [`MultibodySceneOptions`](MultibodySceneOptions.md) | interface | Settings for a single multibody scene. |
| [`MultibodyScenesOptions`](MultibodyScenesOptions.md) | interface | Settings shared by a set of multibody scenes. |
| [`MultibodyShaftDevices`](MultibodyShaftDevices.md) | type | Named shaft devices shared by local models and multi-tree transmissions. |
| [`multibodyShaftEngineState`](multibodyShaftEngineState.md) | function | `multibodyShaftEngineState(model, id)` reads the live `ShaftEngineState` (`enabled`, `command`, `running`, `opening`, `positions`, `speeds`, |
| [`multibodyShaftGearboxState`](multibodyShaftGearboxState.md) | function | `multibodyShaftGearboxState(model, id)` reads the live `ShaftGearboxState` (`enabled`, `selector`, `gear`, `ratio`, `target`, `phase`, `phas |
| [`MultibodyShaftNetwork`](MultibodyShaftNetwork.md) | interface | *Unverified: no doc comment* |
| [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md) | function | `multibodyShaftNetworkState(network)` returns per-device state maps (`planetaries`, `clutches`, `torqueConverters`, `shaftEngines`, `shaftGe |
| [`MultibodyShaftNetworkState`](MultibodyShaftNetworkState-type-2.md) | type | *Unverified: no doc comment* |
| [`MultibodySphericalDrive`](MultibodySphericalDrive.md) | interface | Quaternion PD drive with independent torque bounds along the parent axes. |
| [`MultibodyTarget`](MultibodyTarget.md) | interface | Target for the inverse kinematics solve. |
| [`multibodyTorqueConverterState`](multibodyTorqueConverterState.md) | function | `multibodyTorqueConverterState(model, id)` reads the live hydrodynamic map evaluation (`speedRatio`, `slippage`, `reverseFlow`, `wrongImpell |
| [`restoreMultibodyScenes`](restoreMultibodyScenes.md) | function | `restoreMultibodyScenes(scenes, data, options?)` validates a binary `"PHYSJS-MULTIBODY"` checkpoint (`ArrayBuffer` or `Uint8Array`) against  |
| [`ScenarioReduced`](ScenarioReduced.md) | interface | Named reduced mechanisms, their collision geometry and optional couplings. |
| [`ScenarioReducedStepOptions`](ScenarioReducedStepOptions.md) | interface | *Unverified: no doc comment* |
| [`setMultibodyClutch`](setMultibodyClutch.md) | function | `setMultibodyClutch(model, id, settings)` updates `torqueLimit` and/or `modulation` on a named clutch inside `model` for subsequent steps wi |
| [`setMultibodyDrive`](setMultibodyDrive.md) | function | `setMultibodyDrive(model, id, drive?)` sets or replaces the joint-space PD servo (`{ target, speed?, stiffness, damping, maxEffort }`) on a  |
| [`setMultibodySceneJointDrive`](setMultibodySceneJointDrive.md) | function | `setMultibodySceneJointDrive(joint, drive?)` sets or replaces the PD servo (`{ target, speed?, stiffness, damping, maxEffort }`) on a drivab |
| [`setMultibodyShaftClutch`](setMultibodyShaftClutch.md) | function | `setMultibodyShaftClutch(network, id, settings)` updates `torqueLimit` and/or `modulation` on a named clutch inside a `MultibodyShaftNetwork |
| [`setMultibodyShaftEngine`](setMultibodyShaftEngine.md) | function | `setMultibodyShaftEngine(model, id, command)` updates `throttle`, `ignition`, and/or `starter` controls on a named shaft engine inside `mode |
| [`setMultibodyShaftGearbox`](setMultibodyShaftGearbox.md) | function | `setMultibodyShaftGearbox(model, id, selector)` queues the next gear selection (`"auto"`, `-1`, `0`, or `1..gears.length`) on a named shaft  |
| [`setMultibodyShaftNetworkEngine`](setMultibodyShaftNetworkEngine.md) | function | `setMultibodyShaftNetworkEngine(network, id, command)` updates `throttle`, `ignition`, and/or `starter` controls on a named shaft engine ins |
| [`setMultibodyShaftNetworkGearbox`](setMultibodyShaftNetworkGearbox.md) | function | `setMultibodyShaftNetworkGearbox(network, id, selector)` queues the next gear selection (`"auto"`, `-1`, `0`, or `1..gears.length`) on a nam |
| [`setMultibodySphericalDrive`](setMultibodySphericalDrive.md) | function | `setMultibodySphericalDrive(model, id, drive?)` sets or replaces the quaternion PD servo (`{ target, speed?, stiffness, damping, maxEffort } |
| [`setMultibodyTargets`](setMultibodyTargets.md) | function | `setMultibodyTargets(world, model, bodies)` validates the link-to-body map and queues `setKinematicTarget` on each mapped `kinematic-positio |
| [`snapshotMultibodyScenes`](snapshotMultibodyScenes.md) | function | `snapshotMultibodyScenes(scenes, options?)` serializes the shared rigid `world` together with the complete reduced state of all `scenes`, ac |
| [`stepMultibody`](stepMultibody.md) | function | `stepMultibody(model, dt, efforts?, substeps?)` advances a standalone `Multibody` by `dt` seconds across `substeps` (default `1`) equal subs |
| [`stepMultibodyScene`](stepMultibodyScene.md) | function | `stepMultibodyScene(scene, dt, options?)` advances a single `MultibodyScene` and its surrounding rigid `world` together by `dt` seconds with |
| [`stepMultibodyScenes`](stepMultibodyScenes.md) | function | `stepMultibodyScenes(scenes, dt, options?)` advances one or more `MultibodySceneEntry` mechanisms sharing a common `world` together in one a |
| [`stepScenarioReduced`](stepScenarioReduced.md) | function | `stepScenarioReduced(scene, dt, options?)` advances all reduced-coordinate mechanisms, cross-mechanism joints, optional shaft network, and s |

<!-- END GENERATED -->
