[PhysJS Reference](../../index.md) / Multibody

# Multibody

<!-- BEGIN GENERATED (api-docs-gen) -->

75 public exports in category **Multibody**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyMultibodyImpulse`](applyMultibodyImpulse.md) | function | Apply a world-space impulse at a point and an optional angular impulse. |
| [`createMultibody`](createMultibody.md) | function | Compile a parent-before-child tree and copy all inputs. |
| [`createMultibodyScene`](createMultibodyScene.md) | function | Attach body-local collider lists to selected link COM frames in an existing world. |
| [`createMultibodySceneJoint`](createMultibodySceneJoint.md) | function | Connect multibody scene participants with a joint. |
| [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md) | function | Bind the same named device descriptors used by scenarios to revolute links. Assembly fixes the tooth phases. Reuse the result on each shared |
| [`createUrdfMultibodyScene`](createUrdfMultibodyScene.md) | function | Use the URDF collision geometry in a fresh world without duplicating the joints. |
| [`forwardDynamics`](forwardDynamics.md) | function | Acceleration with loop reactions, excluding servo efforts and stop impulses. |
| [`forwardKinematics`](forwardKinematics.md) | function | Recursive spatial kinematics. Omitted joint accelerations default to zero. |
| [`inverseDynamics`](inverseDynamics.md) | function | Generalized forces and torques required for the specified joint accelerations. |
| [`inverseKinematics`](inverseKinematics.md) | function | Damped Gauss–Newton fit with simultaneous pose tasks and bound-constrained joint changes. |
| [`InverseKinematicsOptions`](InverseKinematicsOptions.md) | interface | Controls for the inverse kinematics iteration. |
| [`InverseKinematicsResult`](InverseKinematicsResult.md) | interface | Solution and status from inverse kinematics. |
| [`LoadedReduced`](LoadedReduced.md) | interface | *Unverified: no doc comment* |
| [`Multibody`](Multibody.md) | interface | Topology and dynamic state of a linked system. |
| [`MultibodyBase`](MultibodyBase.md) | interface | An optional unconstrained root. All velocities are world-frame vectors. |
| [`MultibodyCableGuide`](MultibodyCableGuide.md) | type | A fixed world point or a guide attached to a link at a local COM offset. |
| [`MultibodyCableState`](MultibodyCableState.md) | interface | Cable slack, span lengths and pulley geometry at the current pose. |
| [`MultibodyCheckpointOptions`](MultibodyCheckpointOptions.md) | interface | *Unverified: no doc comment* |
| [`MultibodyClosure`](MultibodyClosure.md) | interface | Compiled loop and the last step's world reaction on endpoint B. |
| [`multibodyClutchState`](multibodyClutchState.md) | function | Read port motion and reactions over the most recent accepted step. |
| [`MultibodyContact`](MultibodyContact.md) | interface | A positive normal impulse acts on B along contact.normal. The other side receives its opposite. |
| [`multibodyContactFeedback`](multibodyContactFeedback.md) | function | Optional postSolve hook. Feeds solved proxy reactions into the *next* multibody step. |
| [`MultibodyContinuousOptions`](MultibodyContinuousOptions.md) | type | All active, responding pairs involving a mapped link are swept. |
| [`MultibodyDescriptor`](MultibodyDescriptor.md) | interface | Description of a linked multibody system. |
| [`MultibodyDrive`](MultibodyDrive.md) | interface | Joint-space PD servo. Target and speed use radians or metres. |
| [`multibodyEnergy`](multibodyEnergy.md) | function | Kinetic, gravitational and optional planetary tooth energies in joules. Gravity uses the world origin. |
| [`MultibodyFrame`](MultibodyFrame.md) | interface | World-space motion of the principal frame at a link's centre of mass. |
| [`multibodyFromUrdf`](multibodyFromUrdf.md) | function | Build from the imported home pose, independent of the current state of the URDF world. |
| [`multibodyGeneralizedForce`](multibodyGeneralizedForce.md) | function | Transfer a world force at a point and an optional free couple to joint space. |
| [`multibodyJacobian`](multibodyJacobian.md) | function | Six by DOF matrix, world linear rows followed by angular rows, default point at COM. |
| [`MultibodyLink`](MultibodyLink.md) | interface | A principal-axis rigid body and its joint to an earlier link or the fixed base. |
| [`MultibodyLoop`](MultibodyLoop.md) | interface | A bilateral constraint between two link points or a link point and the world. |
| [`multibodyLoopState`](multibodyLoopState.md) | function | Read the closure state of the named loop. |
| [`MultibodyLoopState`](MultibodyLoopState-interface-2.md) | interface | Current measurements of a multibody loop closure. |
| [`multibodyMassMatrix`](multibodyMassMatrix.md) | function | Symmetric joint-space mass matrix H(q). |
| [`MultibodyMimic`](MultibodyMimic.md) | interface | Scalar coupling with optional backlash. A is the source link and B the follower. The one-element reaction arrays refer to the follower's coo |
| [`multibodyMimicState`](multibodyMimicState.md) | function | Signed residuals and mean coupling efforts from the previous accepted step. |
| [`MultibodyNode`](MultibodyNode.md) | interface | Node in the multibody topology. |
| [`multibodyPlanetaryState`](multibodyPlanetaryState.md) | function | Read the current phase, shaft speeds and signed reactions in port order. |
| [`MultibodyScene`](MultibodyScene.md) | interface | Multibody model and its connection to the scene. |
| [`MultibodySceneContact`](MultibodySceneContact.md) | interface | Scene indices disambiguate repeated link IDs. Ordinary rigid bodies have no index. |
| [`MultibodySceneEntry`](MultibodySceneEntry.md) | interface | One participant in a shared world step. Inputs apply only to this mechanism. |
| [`MultibodySceneJoint`](MultibodySceneJoint.md) | interface | Reuse this handle on each shared step. Its endpoints are bound by model identity. |
| [`MultibodySceneJointDescriptor`](MultibodySceneJointDescriptor.md) | interface | Input description of a scene joint. |
| [`multibodySceneJointState`](multibodySceneJointState.md) | function | Read the state of a joint in the scene. |
| [`MultibodySceneJointState`](MultibodySceneJointState-interface-2.md) | interface | Measured state of a scene joint. |
| [`MultibodySceneOptions`](MultibodySceneOptions.md) | interface | Settings for a single multibody scene. |
| [`MultibodyScenesOptions`](MultibodyScenesOptions.md) | interface | Settings shared by a set of multibody scenes. |
| [`MultibodyShaftDevices`](MultibodyShaftDevices.md) | type | Named shaft devices shared by local models and multi-tree transmissions. |
| [`multibodyShaftEngineState`](multibodyShaftEngineState.md) | function | *Unverified: no doc comment* |
| [`multibodyShaftGearboxState`](multibodyShaftGearboxState.md) | function | *Unverified: no doc comment* |
| [`MultibodyShaftNetwork`](MultibodyShaftNetwork.md) | interface | *Unverified: no doc comment* |
| [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md) | function | Device states, summed network reactions on each named link, and instantaneous mesh and bearing losses. Converter and clutch states report se |
| [`MultibodyShaftNetworkState`](MultibodyShaftNetworkState-type-2.md) | type | *Unverified: no doc comment* |
| [`MultibodySphericalDrive`](MultibodySphericalDrive.md) | interface | Quaternion PD drive with independent torque bounds along the parent axes. |
| [`MultibodyTarget`](MultibodyTarget.md) | interface | Target for the inverse kinematics solve. |
| [`multibodyTorqueConverterState`](multibodyTorqueConverterState.md) | function | Current fluid map and signed torques from the last accepted step. |
| [`restoreMultibodyScenes`](restoreMultibodyScenes.md) | function | Restore trusted bytes into matching preassembled objects. Rejects topology changes before updating the world, any mechanism or shared reacti |
| [`ScenarioReduced`](ScenarioReduced.md) | interface | Named reduced mechanisms, their collision geometry and optional couplings. |
| [`ScenarioReducedStepOptions`](ScenarioReducedStepOptions.md) | interface | *Unverified: no doc comment* |
| [`setMultibodyClutch`](setMultibodyClutch.md) | function | Change clutch capacity for subsequent steps without changing shaft angles or rates. |
| [`setMultibodyDrive`](setMultibodyDrive.md) | function | Replace a joint's controller, or omit the drive to switch it off. |
| [`setMultibodySceneJointDrive`](setMultibodySceneJointDrive.md) | function | Replace a hinge or rail drive between steps. Omit to disconnect the actuator. |
| [`setMultibodyShaftClutch`](setMultibodyShaftClutch.md) | function | Change clutch limits or modulation between accepted steps. |
| [`setMultibodyShaftEngine`](setMultibodyShaftEngine.md) | function | *Unverified: no doc comment* |
| [`setMultibodyShaftGearbox`](setMultibodyShaftGearbox.md) | function | *Unverified: no doc comment* |
| [`setMultibodyShaftNetworkEngine`](setMultibodyShaftNetworkEngine.md) | function | *Unverified: no doc comment* |
| [`setMultibodyShaftNetworkGearbox`](setMultibodyShaftNetworkGearbox.md) | function | *Unverified: no doc comment* |
| [`setMultibodySphericalDrive`](setMultibodySphericalDrive.md) | function | Replace a spherical servo, or omit the last argument to disable it. |
| [`setMultibodyTargets`](setMultibodyTargets.md) | function | Queue the current COM poses for kinematic-position bodies on the next world step. |
| [`snapshotMultibodyScenes`](snapshotMultibodyScenes.md) | function | Store the complete rigid world with a coordinated reduced state. Pass all mechanisms in stable order and the same active joints and shaft ne |
| [`stepMultibody`](stepMultibody.md) | function | Advance by dt seconds with constant external generalized efforts. Updates state, mean motor efforts and total stop impulses only on a succes |
| [`stepMultibodyScene`](stepMultibodyScene.md) | function | Advance one mechanism and its rigid surroundings. |
| [`stepMultibodyScenes`](stepMultibodyScenes.md) | function | Advance all listed mechanisms and their common world once, atomically. |
| [`stepScenarioReduced`](stepScenarioReduced.md) | function | Advance all named mechanisms and their common world exactly once. |

<!-- END GENERATED -->
