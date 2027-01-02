# @danielsimonjr/physjs

## 0.30.0

### Minor Changes

- 5e7d02d: Add `setJointEnabled` / `isJointEnabled` (and `enabled` in `JointDescriptor`) to toggle joints without losing handles, add implicit backward-Euler `springModel: 'force' | 'acceleration'` support to `spring` joints, and allow `setJointSpring` to retune `type: 'spring'` joints at runtime.
- 72095b6: Add hydraulic cavitation and entrained-air bulk-modulus compliance (`effectiveBulkModulus`, `cavitation` on cylinders, rails, and hoses), laminar-to-turbulent Darcy-Weisbach pipe friction (`darcyFrictionFactor`, `turbulent` and `roughness` on `HydraulicHoseOptions`), and lumped circuit thermal balance with viscosity-temperature feedback (`thermal` on `HydraulicRailOptions`/`HydraulicRailState`/`HydraulicRailReport`).
- 48c1319: Preserve raw symmetrized 3x3 inertia tensors for readback via `getBodyMassProperties(world, body).rawInertiaTensor` (even when `singular: 'zero'` collapses solver inverse inertia) and add opt-in `preserveLocks` on `setBodyType` and `allowPrescribed` on `setAxisLocks`.
- fec34fd: Coordinate live rigid-body sleeping by connected contact and joint islands and export `wakeTouching` to wake sleeping neighbors and their connected islands.
- c823609: Add optional 7-DOF Saint-Venant torsion to ANCF cables (`shear`, `torsion`, `polarInertia`, `torsionDamp`, `lineTorque`, nodal `twist` and `rotaryInertia`, `dofsPerNode: 6 | 7`, `ancfCablePointTorque`, torsional fields on `ancfCableResponse`/`ancfCableSection`, and optional `twist` targets on `AncfCableFrame`), preserving exact 6-DOF layout and behavior when omitted.
- 7a49ef0: Add per-collider Chrono Smooth Contact (SMC) material properties (`youngModulus`, `poissonRatio`, `adhesion`) and world SMC options (`contactForceModel: 'hertz' | 'hooke' | 'flores'`, `tangentialDisplacementModel: 'none' | 'oneStep' | 'multiStep'`, `adhesionModel: 'constant' | 'dmt'`, `characteristicImpactVelocity`, `characteristicRadius`) with Hertz/Hooke/Flores normal laws, Tsuji/Flores viscoelastic damping, constant/DMT adhesion, and persistent Mindlin tangential elastic stick-slip history.
- 87ada66: Add live deferred mass rebuild controls matching Box2D/Box3D: export `applyMassFromShapes(world, body)` and accept `{ updateMass?: boolean }` on `addCollider`, `addColliders`, `removeCollider`, `removeColliders`, and `setDensity` so procedural multi-shape edits can rebuild mass, inertia, and automatic mass frames once after all changes.
- 1fe307c: Add general N x M URDF transmission networks (`createTransmissionNetwork`, `composeTransmissionNetworks`, `transmissionNetworkFromSimple`, `transmissionNetworkFromCoupled`, `transmissionNetworkToJoints`, `transmissionNetworkToActuators`, `getUrdfTransmissionNetworkState`, `commandUrdfTransmissionNetwork`) supporting square coupled drives, over-actuated tendon networks with nullspace pre-tension, multi-stage composition and atomic live URDF robot control.
- 64cc4ec: Export `applyExplosion` for Box2D/Box3D-style surface-proximity, projected-cross-section blast impulses with inner `radius`, outer `falloff`, query filtering, occlusion and off-center spin.
- 9095729: Add V-HACD fitted convex hull decomposition (`mode: 'vhacd'`, `concavity`, `alpha`, `beta`, `planeDownsampling`, `convexHullDownsampling`, `maxVerticesPerHull`, `fillMode: 'flood' | 'surface' | 'raycast'`) to `decomposeMesh` and `convexDecomposition`, supporting both closed meshes and open triangle soups.
- b2e3194: Add live per-joint force/torque threshold events (`jointThreshold` in `EVENT_TYPES`, `drainEvents`, and `stepWithReports`) and stored soft constraint tuning (`constraintHertz`, `constraintDampingRatio`) with `setJointEventThresholds`, `setJointForceThreshold`, `setJointTorqueThreshold`, and `setJointConstraintTuning` across ordinary, WASM, parallel, island-substep and ordered Box2D/Box3D steps.
- f2f2672: Accelerate live scene queries (`raycast`, `raycastAll`, `visitRayHits`, `shapeCast`, `shapeCastAll`, `visitShapeHits`, `overlap`, `visitOverlaps`, `pointQuery`, `visitPointHits`, `queryAabb`, `visitAabb`, `projectPoint`, `projectPointAndGetFeature`, `collideMover`, and `moveCharacter`) with a lazy, incrementally synchronized `DynamicTree` BVH, and add `visitRay`, `queryRay`, and `visitNearest` methods to `DynamicTree`.
- 5b0bb2a: Add compressive cap hardening (`capPressure`, `capHardening`, `capEccentricity`) and hydrostatic tension cutoff (`tensionCutoff`, including zero-dilation perfect-plastic tensile apex returns) to small- and finite-strain Drucker–Prager plasticity with exact consistent tangents.
- bb85ede: Add live host contact material mixing hooks (`materialMixHooks`, `withMaterialMix`) supporting `frictionCallback`, `restitutionCallback` (keyed by numeric `userMaterialId`) and Box2D-style 2D normal-following `tangentSpeeds`, plus `userMaterialId` support on live 2D chains (`addChain`, `setChainMaterial`, `getChainMaterial`).
- 1f19272: Allow ordinary `world.joints` (`fixed`, `hinge`, `spherical`, `distance`, and `rope` via `addJoint`) to connect mapped multibody links to dynamic, static, kinematic, or other multibody bodies in `stepMultibodyScene` / `stepMultibodyScenes`, solved in the tangent-space multibody constraint solver with reaction readback, breakage, wake propagation, `coupleRigidBodies` stack coupling, compression-mode rebound, and checkpoint support.
- f6b5527: Export `castMover` on live worlds and `QueryIndex` to complete the Box2D/Box3D four-primitive character mover pipeline (`castMover`, `collideMover`, `solvePlanes`, `clipVector`).
- 355fb2c: Add GNSS satellite signal simulation (`createWalkerConstellation`, `propagateSatelliteEcef`, `readGnssSignal` with Keplerian ephemeris, raycast occlusion/NLOS, ionosphere, troposphere, multipath, DOP metrics and 4-state WLS fix) and local magnetic interference (`worldMagneticAnomalyField`, `applyMagneticInterference`, `compensateMagnetometer` covering hard/soft iron, world and body-attached magnetic dipoles, and vehicle currents), integrated into `readMagnetometer`, `readGeomagneticField` and `createSensorManager`.
- 85e9b52: Add Foxglove WebSocket v1 ROS 2 service hosting (`createRos2ServiceHost`) and XCDR1 codecs for `std_srvs` (`Empty`, `Trigger`, `SetBool`) and `lifecycle_msgs` server responses.
- 99e3584: Add Box2D-parity body vector transforms (`worldVector`, `localVector`, `velocityAtLocalPoint`), body-level world bounding box query (`getBodyAabb`), and enriched read-only `worldCounters` fields (`static`, `kinematic`, `awake`, `disabled`, `islands`, `chains`, `heightfields`, `voxelGrids`, `broadphaseTreeHeight`, `queryTreeHeight`) with exported `WorldCounters` type.
- e984801: Generalize thermal conduction (`createThermal` / `createSparseThermal`) to 10-node quadratic tetrahedra (`tet10`), 8-node and 20-node hexahedra (`hex8`, `hex20`), and 1D axial `truss` elements with consistent capacity matrices (default and required whenever order-2 `tet10`/`hex20` elements are present; linear-only meshes keep the `'lumped'` default) and `tri6`/`quad4`/`quad8`/1-node end-cap boundaries (rejecting linear faces on quadratic volumes and bow-tie `quad4` faces). Note: `ThermalElement` is now a union of `ThermalTetraElement | ThermalHexaElement | ThermalTrussElement`, and `Thermal.elements` / `SparseThermal.elements` entries are a discriminated union requiring narrowing (`truss` elements have no `gradients`). Generalize thermoelasticity (`thermalExpansionLoad`, `thermoelasticStress`, `thermoelasticElementStress`, `solveThermoelastic`, `stepThermoelastic`) across all of those element families, add Gough–Joule dissipation (`thermoelasticDissipation`) and Aitken-accelerated two-way coupling requiring explicit positive `absoluteTemperature` in K, and add `thermoelastic` / `sparse-thermoelastic` continuum scenario factories whose stored `coupling` and `absoluteTemperature` are read by `stepThermoelastic(model, dt, options?)`.
- 7a93729: Extend `exportFmi3Scenario` to export wheeled, tracked and ray vehicles, hydraulic actuators/rails/machines, SCM soil grids with probes, SPH fluids, shell tires and soft bodies as FMI 3.0 co-simulation FMUs with `Float64`/`Int32`/`Boolean` variables, `snapshotScenario` rollback and cached telemetry serialization.
- 4e83218: Add live support for full symmetric positive-semidefinite 3x3 inertia tensors (`BodyDescriptor.inertiaTensor` and 9-element `setMassProperties`), rank-deficient/singular inertia (`singular: 'pseudoinverse' | 'zero'`), manual `centerOfMass` reframing, and zero-mass spin-only dynamic bodies with gravity gated on `inverseMass === 0` in both TS and WASM steppers.
- 0573621: Add first-class Chrono mechanical joints (`screw`, `rackPinion`, `planar`, `pointOnLine`, `pointOnPlane`) and dual-actuated linear + rotary controls (`angularLimits`, `angularMotorSpeed`, `angularMotorTarget`, `angularHertz`, `setCylindricalAngularMotor`, `setCylindricalAngularLimits`, `setCylindricalAngularServo`, `setCylindricalAngularSpring`, `getCylindricalState`, `getScrewState`) on `cylindrical` joints.
- 8354c30: Add live swept sensor crossing detection (`sweepSensors`, `sensorCrossingMode: 'immediate' | 'frame-end'`) and deferred Box2D/Box3D frame-end CCD (`mode: 'deferred'`, `toiRefinement: 'box'`, `safetyFactors`) to `stepContinuous`.
- 5ecbbac: Add `importChronoVehicleJson` to parse Chrono::Vehicle 10 JSON templates (`WheeledVehicle`, `RigidChassis`, `DoubleWishbone`, `MacPhersonStrut`, `SemiTrailingArm`, `LeafspringAxle`, `SolidAxle`, `SolidThreeLinkAxle`, `AntirollBarRSD`, `RackPinion`, `PitmanArm`, `Wheel`, `BrakeSimple`/`BrakeShafts`, `FialaTire`/`TMeasyTire`/`TMsimpleTire`/`Pac89Tire`/`Pac02Tire`, `SimpleDriveline`/`ShaftsDriveline*`, `EngineSimpleMap`/`EngineShafts`, and `AutomaticTransmission*`/`ManualTransmissionShafts`) directly into PhysJS chassis descriptors and `VehicleOptions`.
- facdf96: Support `fixInternalEdges` ghost-normal filtering and `oneSided` front-face filtering on 3D `triangle`, `triangleMesh`, and `heightfield` colliders across discrete steps, continuous sweeps, character movement, rays, and parallel workers. Live 3D heightfields from `addHeightfield` also accept `fixInternalEdges`, and seams follow later height, hole and collision filter edits. Sensor pairs ignore internal edges, and a `oneSided` triangle reports only sensors on its front side.
- 3493097: Add opt-in `persistMovingPatches` (co-rotating support normals beyond 10 degrees and per-cluster recycling) and `splitResponse` (`'merged' | 'cluster' | 'material'`) to `box3DContactHooks`.
- b5aa909: Support native 64-bit `bigint` bitmasks and signed 32-bit `groupIndex` overrides on `InteractionGroups` (`collisionGroups`, `solverGroups`, and scene query filters), with folded BVH masking and format-1 snapshot `bigint` serialization.
- 9095ebf: Add live `setJointFrames` for in-place joint anchor, axis and reference retargeting (including Box2D 3.2.0 `motor` joint dragging and `massFrame: 'automatic'` bodies) and `getJointSeparation` for instantaneous linear and angular constraint gauges.
  
  When a world-space axis or axle edit has no explicit reference and the current pose does not match the stored reference, the joint zero is re-based to the current relative pose, which shifts the zero for limits and motor targets after the edit.
- 6c64c09: Extend `MultibodyLoop` closures beyond `point` and `distance` to support `angular`, `fixed`, `revolute`, `prismatic`, and `cylindrical` loop constraints with exact rotating-frame Coriolis and precession acceleration bias, `angularError`/`angularSpeed`/`angularImpulse`/`torque` on `MultibodyLoopState`, rotation-error tracking in `inverseKinematics`, and scene checkpoint round-trip support. Checkpoints saved before this change still load, with zero angular loop reactions.
- c1226b0: Add event-bearing FMI 3.0 Model Exchange export (`exportFmi3ModelExchange`) with `<EventIndicator>` XML generation, `getEventIndicators`, `updateDiscreteStates`, and `completedIntegratorStep`, supporting rigid contacts with restitution, Zeno arrest, resting contact, and Coulomb sticking/sliding/rolling friction, 2D/3D axis locks, bilateral rigid joints (`fixed`, `revolute`, `hinge`, `prismatic`, `cylindrical`, `spherical`, `distance`, `rope`, `spring`, `planar`, `pointOnLine`, `pointOnPlane`, `universal`, `screw`, `filter`), joint limits/stops, reduced multibody scalar link `limits`, and atomic discrete-mode FMU state snapshots.
- af2dc26: Evaluate live sensor pairs against one-sided 2-D chains and heightfields using two-sided geometry across discrete steps and `stepContinuous({ sweepSensors: true })` (both default adaptive and deferred CCD modes), matching Box2D 3.2.0 sensor visitors while keeping solid contacts, solid CCD, and scene queries one-sided.
- f826c90: Add opaque `userData` storage on bodies, colliders, and joints (`getBodyUserData`/`setBodyUserData`, `getColliderUserData`/`setColliderUserData`, `getJointUserData`/`setJointUserData`), live handle enumeration helpers (`colliderHandles`, `getBodyColliders`, `jointHandles`, `getBodyJoints`), and runtime gravity, damping, gravity-scale, and accumulated load inspection/reset helpers (`getGravity`, `getDamping`, `getGravityScale`, `getForce`, `getTorque`, `resetForces`, `resetTorques`).
- 9482e64: Improve Rapier character controller multi-plane crease sliding, normal-noise guards, descending-platform stall handling under `carryStanding`, and oblique push ordering while preserving all 3,060 Rapier 0.21 reference controls.
- efb14c2: Add runtime `getWorldSolverOptions` / `setWorldSolverOptions`, world-level `maxLinearSpeed` and `hitSpeedThreshold` defaults, `maxLinearSpeed` in `box2DContactHooks` / `box3DContactHooks`, and export `resetBroadphaseTree`.
- d3710d8: Add live `userMaterialId` on colliders (`addCollider` and `setColliderMaterial`), custom `frictionCallback` and `restitutionCallback` mixers on `box3DContactHooks`, and full patch clipping/recycling support for `roundedBox` and `roundedConvexPolyhedron` shapes.
- 2622674: Add 2D `heightfield2d`, `NaN` and boolean-masked heightfield holes, per-cell material palettes (`materials` / `materialIds`), and live editable heightfields (`addHeightfield`, `setHeightfieldHeights`, `setHeightfieldHoles`, `setHeightfieldMaterial`, `getHeightfield`, `hasHeightfield`, `getHeightfieldColliders`, `getParentHeightfield`, `getBodyHeightfields`, `removeHeightfield`) with handle stability and snapshot compatibility.
- 04f8ffc: Add `carryStanding` option to `CharacterOptions` so standing or horizontally moving characters ride supporting kinematic platforms automatically when `platformDt > 0`, while preserving default Rapier 0.21 blocking-hit-only behavior.
- f79ed0d: Add optional inter-layer soil mixing and conservative spoil composition transport (`layerMixing` on `SoilOptions`, `mixDepth` and `composition` on `Soil`/`SoilSample`, `soilComposition` helper, blended `columnResponse`, bulldozing/erosion composition advection, and `snapshotScenario`/`restoreScenario` support).
- 20fc000: Add live body-level sensor and overlap queries matching Box2D/Box3D: export `getBodySensorOverlaps(world, body)` for inspecting all active sensor overlap pairs involving a body, and export `overlapBody(world, body, options?)` (plus `QueryIndex.overlapBody`) for testing a compound body's enabled colliders at its current or a hypothetical transform without mutating or waking the body.
- ddaed8c: Add `stopAtPenetration` option to scene `shapeCast`, `shapeCastAll`, `visitShapeHits`, and `QueryIndex` casts (ignoring separating or stationary initial overlaps when `false` while still stopping on deepening penetration), extend rotating/curved sweep separation tracking so `shapeCast({ slide: true })` and `timeOfImpact({ stopAtPenetration: false })` also keep ignoring an initially separating overlap until it clears or turns back to closing, and export unrounded `convexPolygon` and `convexHull` shape constructors that compute and centre convex hulls from arbitrary 2D or 3D point clouds.
- 49f03d5: Extend Chrono-style granular DEM (`createGranular` / `stepGranular`) with Hertz-Mindlin contact (Tsuji damping), constant and DMT cohesion, rolling and spinning resistance, polydisperse radii/masses and per-species material palettes, `granularTimeStep`, and two-way rigid-body coupling (`coupleGranular` and `stepCoupledGranular`).
- badee6e: Add live body-level queries (`castBody`, `castBodyAll`, `raycastBody`, `shapeCastBody`, `projectPointOnBody`, `collideMoverBody`) on `World` and `QueryIndex` with optional hypothetical solver/origin transforms and disabled-body target inspection.
- 399c4c8: Add multi-axle wheeled vehicles (`axles` for 6×6, 8×8, and arbitrary N-axle layouts), multi-axle Ackermann/4WS/counter-steer/crab steering (`rearSteerRatio`, `steeringMode`, `steeringCenterZ`), per-axle limited-slip torque bias, and physical 6-wheel rocker-bogie rover suspensions (`rockerBogie`, `getVehicleRockerBogieState`) with bilateral differential bar pitch averaging and load equalization.
- f02a989: Add the 3-D zero-thickness `segment` shape and `polyline3d` collider builder with full narrowphase, raycast, point projection, shape cast, CCD, debug rendering, snapshot and scenario support, and fix off-origin segment proxy midpoints for analytic contacts.
- 954eedb: Add `DebugRenderMode` bitmask flags (`NONE`, `RIGID_BODY_AXES`, `COLLIDER_SHAPES`, `JOINTS`, `COLLIDER_AABBS`, `CONTACTS`, `DEFAULT`, `ALL`) and `DebugRenderOptions.mode` to `debugRender` for per-layer wireframe toggling while keeping `DEFAULT` output bit-identical.
- 692fe3a: Extend nonlinear Wagner warping frames (`createWagnerFrame`, `createSparseWagnerFrame`) to eccentric, rotated and asymmetric cross-sections with independent `elasticCenter`, `shearCenter`, `massCenter`, `elasticAngle`, `massAngle`, `iyz`, `shearCoupling`, `polarThirdMoment` and `wagnerSectorialMoment` coupling.

### Patch Changes

- fc89581: Generate the architecture reports in CI instead of storing them in Git. The written guides keep the word generated in place of each changing verification count.
- e185246: Return `rawInertiaTensor` in body coordinates when `setMassProperties` receives singular principal moments on a body with a turned mass frame. Omit it when a moment about a turned axis is infinite. Clear it when Box replay applies a recorded mass command. Document that stored axis locks also stop a `kinematic-velocity` body.
- 83d2005: Deduplicate and reclaim orphaned heightfield material palette entries in `setHeightfieldMaterial` across per-cell and whole-heightfield edits.
- e961388: Word missing-handle errors accurately: a body, collider or joint handle is reported as not live in the receiving world. See #258.
- Updated dependencies [5e7d02d]
- Updated dependencies [48c1319]
- Updated dependencies [7a49ef0]
- Updated dependencies [b2e3194]
- Updated dependencies [4e83218]
- Updated dependencies [0573621]
- Updated dependencies [facdf96]
- Updated dependencies [b5aa909]
- Updated dependencies [f826c90]
- Updated dependencies [efb14c2]
- Updated dependencies [d3710d8]
- Updated dependencies [2622674]
- Updated dependencies [f02a989]
  - @danielsimonjr/physjs-core@0.27.0

## 0.29.0

### Minor Changes

- 7d35e05: Add independently suspended road wheels with torsion bars, allow pure viscous distance dampers and support eight-node ANCF shells with thickness curvature. Carry named particle selections across automatic tears and restore Box3D sweep bounds across restarts.
- f8dee09: Tie a point mass to a deforming face, sample material at mesh seams and remove competing pressure on enclosed spheres.
- 30a2f34: Apply distributed tractions and clipped water pressure to shell elements, retain flat chain support and sample deformable pressure on contact skins.
- b949856: Add non-smooth contact sweeps and an explicit spin diagnostic, beam corotation options, geometry replacement during replay and limits for volume correction.
- 8110da4: Separate simplex meshes with a blade and restore cut surfaces from checkpoints. Apply simultaneous contact forces to several patches of an ANCF shell. Replay directional sensor filters and sweep callbacks in Box order. Add single-point tire contact, spindle moments, longitudinal drivelines and independently controlled differential locks.
- 710309c: Add anisotropic cloth, cloth tubes, pressure shells, triangular bending constraints and filtered tear loads. Visit and clip scene casts, group Box3D hits by native shape and read child and triangle IDs. Simulate free curvature and enhanced strain in solid bricks, import Chrono Fiala tires and model transient PAC02 slip.
- 1f50c4f: Couple rigid bodies to deformable ANCF panels, model torsion between the transmission and differential, and transfer disconnected soft meshes to independent bodies. Preserve named divisions in scene checkpoints. Reduce the cost of writing snapshots and constructing collision poses.
- 3bea81a: Add coupled plasticity in spatial beams, elastic segmented track bands, suspension ray recovery on embedded wheels and Box contact retention during short separations.
- 42cafe5: Apply forces and impulses through a particle selection, prescribe moving cable supports, couple pivoted idlers to suspension arms and retain both moment arms as Box contacts slide and roll.
- 49dd896: Project joint rows alongside non-smooth contacts and configure track pin layouts. Vary the warping amplitude along a beam, retain sleeping islands across narrow gaps and remove duplicate sphere reactions at internal edges.
- 5a81681: Drive wheeled vehicles with physical shafts and account for spinning wheel momentum in turns. Track heat, cooling and wear separately for each synchronized gear. Restore Box sleeping sets, move events and bullet order against moving targets. Integrate distributed spline mass and eccentric inertia. Call ROS 2 lifecycle services and exchange Chrono body, driver and rover messages with URDF and vehicle controllers.
- 6ffc374: Transfer character motion and impulses across clipped contact faces, preserve locked wheel response, replay island splits, segment identities and compound sensors, integrate TMsimple tires and shared converter cooling, and solve coupled beam sections with graded materials and yielding fibers.
- f6b4ecc: Couple axial strain and twist in restrained beams, retain ordered wake-up on body edits and apply pressure and torque to rigid supports.
- 099ad31: Slide spline beams through a moving guide, configure box contact margins, retain Box2D wake order and distribute pressure on cylinders, cones and capsules.
- 7c8947a: Add sliding cable guides, circular sprocket pockets, sampled track brakes, transfer of rigid proxy colliders on fracture and Box3D broad-phase leaf reuse.
- 6aa6d93: Match consistent mass for aligned beams with reversed principal inertias, preserve simultaneous Box3D contact order and report particle damage and surface membership across fractures.
- fca5da4: Add transient and steady heat conduction and transfer thermal expansion to tetrahedral solids. Open partial cracks while preserving connected material, apply chassis acceleration feedback to shaft drives and reduce the cost of spatial collision queries.
- 9dc8da1: Connect cable branches at hinges, add compound shoe pads and split rims, bound polytope growth for shallow contacts, reproduce Box sleep timers and support per-body pauses for soft bodies.
- 3cf2805: Add automatic and requested tensile fracture, localize tool impacts on ANCF panels and support compliant half-shafts with inboard or wheel brakes. Improve directional sensor queries on rotated and compound shapes in Box replay mode.
- 25c205e: Measure free approach speeds before applying cached impulses. Add per-particle and distributed loads, connect cable points through axial springs and retain Box3D contact permissions during deferred filter edits.
- 52d3148: Transfer standalone skins across soft-body fractures, preserve contact admission in Box replay, add track pin bushings and resolve moving beam inertia and damping.
- 8a20a72: Apply suspension and tire impulses with a ray vehicle controller. Replay ordered Box sensor visits and multi-shape bullet sweeps. Model mapped shaft engines, synchronized gear changes and yielding Cosserat beams with higher-order splines. Use WebAssembly rigid phases with articulated mechanisms and export reduced scenes through FMI 3.
- 39a323c: Integrate angular motion in beam node frames, replay static compound updates and set extra soft iteration counts by connected group.
- be6bf89: Interpolate finite shell rotations in moving frames, track Box pre-solve subscriptions and apply rigid contact skins to soft pressure.
- 7aeafae: Couple spline guides to rotating bodies, match fresh Box3D sphere callbacks and control pressure limits on overlapping surfaces.
- 916e77f: Model eccentric beam bushings, support group sleep on soft bodies and retain Box3D compound child contact lifetimes.
- f2c6365: Export rigid and articulated equations for FMI 3 integrators, read joint reactions in Box recordings, and generate filtered line and colour buffers. Simulate PAC89 and PAC02 tires, import TIR coefficients, apply viscous beam damping and solve elastic and plastic eight-node bricks.
- d91a248: Measure roller contact on narrow pads, apply follower loads to spline beams, retain Box3D seam materials and distribute pressure across a tangent grid.
- 09cbf28: Split soft ropes while preserving mass and particle handles. Match rest shapes, track directional permanent strain and distinguish applied from retained impulses. Query a Box3D body at a supplied transform and report ordered Box2D and Box3D hits. Core records optional spatial endpoint order for replay. Simulate Mooney–Rivlin rubber, laminated triangular shells, semi-trailing arms and a shared leaf-sprung axle.
- 8b75e79: Preserve joint anchors when fragments separate, select corotated frames for single solid elements and carry the result through checkpoints. Add curved ANCF bricks, right-angle track reductions, brake steering and continuous sensor capacity replay.
- abacf64: Optionally retain and transport up to four rounded roller contacts with per-point normals, force reporting and snapshot support. Retain chain contact order over bends, select material frames and rotary inertia cells on distorted panels, and support moving planes with explicit mass properties.
- 9b51998: Transfer separated bodies by original material measure, preserve parent names across repeated tears and distribute strand mass by adjoining length. Add twenty-node bricks, tracked pivot steering, torque bias and rotated parent bounds for Box3D sensor callbacks.
- f45b706: Transfer collision meshes with fractured clusters and keep their slots through checkpoints. Model double-pin tracks and four-node ANCF shells. Account for remaining flight time in Box2D replay after a clipped impact.
- aef7944: Add sampled pin bending and paired track connectors, fully coupled tapered beam sections, joint-frame transfers on fracture and static target margin tracking in Box replay.
- b8e62ea: Support dense and sparse dielectric electrostatics, a continuously variable transmission and collision-only steps in Box recording replay. Queue strand or mesh tears in JSON and YAML, preserve pending requests in checkpoints and limit automatic strand damage per step.
- 79f71aa: Solve corotational and stable neo-Hookean soft triangles and tetrahedra with dense or sparse MathTS systems. Apply follower pressure, line traction and prescribed edge slopes to laminated shell triangles. Simulate a three-link rear axle. Report ordered Box2D and Box3D contact transitions and refine rotating impact times.
- 3070ceb: Solve track idler guides and offset tensioners, support tapered stiffness and inertia in restrained warping, retain contact materials across short separations and improve character pushes on tilted boxes.
- be6bf89: Carry an optional initial cylinder search direction across rotated world frames. Accept bilinear warped panels, replay empty round contacts and configure pressure on distinct regions in a single lattice.
- 9308aa8: Attach ordinary rigid colliders to soft clusters, route independent tracks on a moving vehicle, couple cable endpoints to dynamic bodies and preserve Box motion locks across body type changes.
- 978a1dc: Assign local stiffness and tear resistance to soft cells. Damp elastic motion, retain permanent strain and restore per-cell history. Model MacPherson struts and Pitman steering. Load laminated ANCF shells with pressure and distributed couples. Refine Box sweeps on segments, triangles and compound children and expose impact feature indices. Bound penetration recovery across impact slices and keep rotating edge sweeps conservative through close passes.
- 69fdcc7: Add finite strain in fiber sections, wake connected bodies in recorded edit order and distribute pressure across overlapping deformable surfaces.

### Patch Changes

- Updated dependencies [7d35e05]
- Updated dependencies [3bea81a]
- Updated dependencies [42cafe5]
- Updated dependencies [5a81681]
- Updated dependencies [6ffc374]
- Updated dependencies [7c8947a]
- Updated dependencies [52d3148]
- Updated dependencies [8a20a72]
- Updated dependencies [09cbf28]
- Updated dependencies [abacf64]
- Updated dependencies [aef7944]
- Updated dependencies [3070ceb]
- Updated dependencies [be6bf89]
- Updated dependencies [9308aa8]
  - @danielsimonjr/physjs-core@0.26.0

## 0.28.0

### Minor Changes

- 8f1aba4: Export rigid JSON and YAML scenarios as FMI 3 co-simulation units. Connect and checkpoint shaft networks across mechanisms. Solve restrained torsion with eccentric load lines and coupled inertia. Transfer character impulses to dynamic contact patches. Replay simultaneous Box pair allocation, serial contact overflow and per-point impulse histories.

### Patch Changes

- Updated dependencies [8f1aba4]
  - @danielsimonjr/physjs-core@0.25.0

## 0.27.0

### Minor Changes

- db1cf48: Track connected pairs across live joint edits and ordered replay, including removal and serial joint overflow. Transfer kinematic platform motion to characters and recover stationary overlaps. Model shaft-driven hydraulic machines and pressure waves in delivery hoses. Rotate beam stiffness and inertia axes independently. Exchange moving body frames and loads at fixed markers, request FMI derivatives and assemble Jacobians.

### Patch Changes

- Updated dependencies [db1cf48]
  - @danielsimonjr/physjs-core@0.24.0

## 0.26.0

### Minor Changes

- d9b5fb9: Drive offset platforms in authored coordinates and inspect their motion. Restore recorded Box joint impulses and improve stop handling. Exchange FMI 3 intermediate values in native and WebAssembly co-simulation. Add cross-linked cylinders and shared hydraulic pressure, tapered beams and independent elastic, shear and mass centers. Couple translational and rotational motion and apply gravity at the moving mass center. Use fixed-size MathTS kernels for spatial vectors and quaternion rotations.

### Patch Changes

- Updated dependencies [d9b5fb9]
  - @danielsimonjr/physjs-core@0.23.0

## 0.25.0

### Minor Changes

- 18e06de: Filter solid and sensor pairs before collision detection, edit collider poses together and query predicted contacts. Preserve loaded welds and graph ordering in Box recordings. Support FMI 3 early returns and co-simulation events. Add automatic cable contact, shear-flexible beams and rotating wheels with suspension on mixed pavement and deformable soil.

### Patch Changes

- Updated dependencies [18e06de]
  - @danielsimonjr/physjs-core@0.22.0

## 0.24.0

### Minor Changes

- abf3118: Support FMI 3 arrays, vector ports and synchronous scheduled execution. Cast independently moving shapes in seconds with local witnesses. Preserve Box contact subscriptions through replay and improve spatial steering and cold contact tracking. Add layered and three-node ANCF beams, compliant bogies, paired track drives and automatic shifting with mapped engine torque.

### Patch Changes

- Updated dependencies [abf3118]
  - @danielsimonjr/physjs-core@0.21.0

## 0.23.0

### Minor Changes

- 3cbb493: Add ordered Box3D contact and joint substeps, load events and solid contact reuse. Inspect locked inertia and effective point mass, combine body and collider masses and retain forces and torques across steps. Model flexible cable crossings, torsion and directional elasticity in beams. Sample the width of a tire with tread strips or four terrain probes and couple driver loads through a telescoping steering shaft.

### Patch Changes

- Updated dependencies [3cbb493]
  - @danielsimonjr/physjs-core@0.20.0

## 0.22.0

### Minor Changes

- 05a29eb: Add gyroscopic Euler stepping, velocity waypoints, coplanar voxel links and universal joints. Solve all nine ordered planar joint families and use the AssemblyScript kernels for independent constraints, torque loads and spinning bodies. Model large cable deformation, curved references, material damping and two-way cable contact. Couple tire spindles, phased steering shafts, yielding bushings and progressive stops to vehicles.

### Patch Changes

- Updated dependencies [05a29eb]
  - @danielsimonjr/physjs-core@0.19.0

## 0.21.0

### Minor Changes

- 5b8219f: Order mixed planar constraints and report joint loads during compression. Retain live spatial mesh contacts across moving supports. Reuse continuous collision searches and select normalized Box rotations during replay. Cast along cubic and user-defined trajectories. Couple steering assist and pressurized shell tires to rigid vehicles. Add damped frictional contact between moving shells and two-way coupling to rigid spheres and capsules.

### Patch Changes

- Updated dependencies [5b8219f]
  - @danielsimonjr/physjs-core@0.18.0

## 0.20.0

### Minor Changes

- 73f6da2: Add compliant double wishbones, anti-roll bars, offset shocks and rack steering. Solve plastic shell plies, finite-rotation Reissner shells and two-sided contact between flexible panels. Cast parametric rays against individual shapes and preserve indexed convex feature order. Replay ordered welds and retain Box3D mesh and compound contact impulses across frames and checkpoints.

### Patch Changes

- Updated dependencies [73f6da2]
  - @danielsimonjr/physjs-core@0.17.0

## 0.19.0

### Minor Changes

- ad10544: Reuse validated contact simplices in scene and worker queries. Select independent Box2D corner contacts on live and recorded chains. Restore Box3D proxy discovery and apply host-supplied palette edits. Add compliant planetary gearing with backlash, clutch heating, fade and wear, and consistent truss and tetrahedron inertia. Integrate nonlinear plasticity through curved ten-node tetrahedra.

### Patch Changes

- Reuse prepared angular responses and MathTS vector kernels for constraint sweeps.
- Use consistent matrix inputs for principal inertia and finite plasticity to avoid non-finite eigenvalues on Bun during long simulations.
- Updated dependencies [ad10544]
  - @danielsimonjr/physjs-core@0.16.0

## 0.18.0

### Minor Changes

- e580326: Add hydrodynamic torque converters for rigid and reduced shafts, frictional sliding between released shell faces, and nearest surface projections with local feature IDs. Drive FMI 2 co-simulation units and integrate FMI 2 and 3 models with localized events and restart support.

### Patch Changes

- Updated dependencies [e580326]
  - @danielsimonjr/physjs-core@0.15.0

## 0.17.0

### Minor Changes

- 75d1530: Filter body-type pairs and scene queries and subscribe to collision events per collider. Import paired URDF transmissions and model optional backlash in mimic joints. Couple FMI 3 co-simulation units to rigid worlds through named scalar ports, with coordinated rollback for failed steps. Add corotational elasticity for four- and ten-node solid elements.

### Patch Changes

- Updated dependencies [75d1530]
  - @danielsimonjr/physjs-core@0.14.0

## 0.16.0

### Minor Changes

- 0ae31d7: Exchange ROS 2 topics over a Foxglove WebSocket and control kinematic bodies with expiring velocity commands. Interpolate endpoint rotations during convex sweeps and use Box-style target distances in casts and replay.

  Add unsprung wheel carriers, implicit suspension forces, travel limits and TMeasy startup. Model curved solids with ten-node tetrahedra, integrate pressure loads over their faces and sample internal stress.

## 0.15.0

### Minor Changes

- df9f78a: Couple a 3D SPH fluid to rigid surfaces using moving boundary markers. Evaluate pressure and viscous reactions on the CPU or WebGPU, apply their forces and moments to the TypeScript or WASM rigid solver, and restore named fluid scenarios from checkpoints.
- df9f78a: Reuse a validated simplex between convex distance or time-of-impact queries. Model camber, radial bottoming and optional TMeasy disc contact over terrain. Specify an independent Drucker–Prager dilation angle for dense and sparse solids.

## 0.14.0

### Minor Changes

- 74be033: Opt into automatic mass frames to edit offset solids, density and inertia while preserving the original body pose, collider placements and joint attachments. Read or move the original pose separately from the solver's centre of mass.
- 74be033: Detect covered faces when linked voxel owners line up at a different whole-cell offset. Use realignVoxelStates to adopt the current offset for subsequent grid edits.
- 6450db2: Connect three rotary joints as a differential or planetary gear set in a rigid world or reduced mechanism. Inspect shaft speeds and reaction torques and restore the coupling from named scenarios.

  Solve sparse planar beams and frames under static and transient loads, including adaptive timesteps and moving supports. Preserve material slot zero when replacing a Box3D mesh, height field or compound shape with a primitive during recording replay.
- 74be033: Add torque-limited clutches and brakes with adjustable engagement to rigid and reduced mechanisms. Read the slip, status and signed torque at each port.

  Simulate pressure-dependent yielding, hardening and permanent volume change in dense and sparse tetrahedral solids. Finite-strain models can opt into current-volume forces for comparison with Chrono brick reactions.

  Average contact materials across retained triangle patches during Box3D recording replay and apply rolling resistance using the relaxed contact load.

### Patch Changes

- 364f9c7: Document the engine operations, model inputs and shared types used by the architecture guides.
- 6450db2: Sample linked voxel owners at the time of impact so a turning neighbor can expose a corner and return within one continuous step.
- 74be033: Restore worlds and scenarios from Node buffers even when a saved numeric field starts at an unaligned byte. Restored arrays remain independent when the caller reuses the input buffer.

  Keep neighboring voxel grids linked when loading earlier snapshots. Clear only the released clutch or gear contributions after a bearing breaks. Validate consistent compound child rotations when restarting a Box3D replay.
- Updated dependencies [364f9c7]
- Updated dependencies [74be033]
- Updated dependencies [6450db2]
- Updated dependencies [74be033]
  - @danielsimonjr/physjs-core@0.13.0

## 0.13.0

### Minor Changes

- 83cd69e: Compute distances and times of impact between two moving convex shapes. Find exit hits with hollow rays on live worlds and captured query indexes. Improve collinear capsule witnesses and endpoint casts.
- 83cd69e: Model stress-free curved shell panels with bilinear surfaces, optional corner directors and cohesive offsets. Apply wind, drag and lift to live colliders and inspect the force application points.
- 83cd69e: Record subscribed sensor visitors for retained frames. Optionally sample sensors after integration and include fast crossings up to the first solid impact in deferred Box replay.
- 83cd69e: Solve spatial beams and shells with sparse LU and residual checks. Add load-dependent TMeasy wheel forces, rolling and aligning moments and restartable low-speed tread history.
- 83cd69e: Hold collider mass or local principal inertia fixed across geometry edits. Add an optional first-vertex polar moment for planar triangles.
- 83cd69e: Query mover planes, project translations and clip velocities in 2D and 3D. Collect pose and sleep notifications, events and solver results on rigid steps, including workers. Inspect accepted contacts and sensor visitors, or test a sensor at its current pose.
- 83cd69e: Add sweep vetoes to continuous stepping and Box replay. Allow deferred impacts and default Box contact tuning to reproduce frame-end clipping, velocity retention and next-frame impulse response.
- 83cd69e: Couple cylinder pressures and relief flow to constrained rigid motion. Solve finite-strain J2 plasticity on dense and sparse tetrahedral meshes with hardening, adaptive time stepping and reversible trial history.
- 83cd69e: Track multiple turns on soft-cluster hinges, reuse joint impulses and checkpoint drive state. Import ROS SimpleTransmission bindings from URDF and read or control joint motion in actuator units.
- 83cd69e: Couple URDF mimic joints with signed ratios and offsets in rigid and reduced systems. Integrate spatial beams and shells adaptively, including sparse systems and cohesive damage. Retry zero-time collisions in deferred Box replay using the moving shape and the target geometry.
- 83cd69e: Replay moving Box2D and Box3D surfaces with 64-bit material IDs, optional friction and restitution callbacks, surface history and Box3D ray hit IDs. Allow contact hooks to add relative surface velocity.
- 83cd69e: Replay singular Box3D rotational inertia and apply cached world inertia to joint and contact constraints until the end of the frame.

### Patch Changes

- Updated dependencies [83cd69e]
- Updated dependencies [83cd69e]
  - @danielsimonjr/physjs-core@0.12.0

## 0.12.0

### Minor Changes

- 91c4812: Support depth-dependent soil layers, tracked shoe loads and elastic recovery at material boundaries. Drive cluster hinges and sliders with capped motors and limits, including live edits and checkpoint replay. Assign URDF contact materials by body and query live collision bounds.
- 91c4812: Give rounded colliders a core-only mass option. Keep rounded collision geometry while computing the centre of mass and inertia of the inner shape, including asymmetric and rotated compounds.
- 91c4812: Join a soft particle cluster to another cluster or a rigid body with two-way forces. Load named joints in JSON and YAML and preserve removal state across scenario restarts.
- 91c4812: Support belt, gear and elastic rope connections between articulated systems. Load named soft-body clusters and their meshes through JSON and YAML, and restore their live state. Replay wind, event subscriptions, waking and safety-factor commands from Box recordings.
- 91c4812: Keep all 64 category and mask bits in native Box recordings and preserve signed collision groups. Support custom filtering and retained shape filters across replay, queries, explosions and swept impacts.
- 91c4812: Persist bounded rolling and twisting impulses across rigid and articulated steps. Replay recorded explosions and world controls, expose speed and normal response settings, and bind multiple contact meshes to overlapping soft-body clusters.
- 91c4812: Route cables over moving and fixed circular pulleys. Recover intersections with capsules, cylinders and cones. Preserve native Box body origins, centre shifts and full spatial inertia during command replay.
- 91c4812: Sweep articulated link trajectories during shared scene steps and solve deformable surface pairs, self contact and skin impacts. Replay Box2D and Box3D spatial queries, target transforms, mass changes and geometry replacements.
- 91c4812: Add external gear and open belt pulley joints with pitch geometry, line speeds and shaft reactions. Support tension-only stiffness and damping on ropes.
- 91c4812: Import URDF planar and floating joints, multi-turn limits, massless fixed frames and mesh collisions with optional OBJ and STL readers. Preserve the root pose in reduced mechanisms and compute tight triangle bounds.
- 91c4812: Add paired rocker bogies for articulated tracks, optional recovery for overlapping convex deformable shells and local integration substeps for connected rigid bodies.
- 91c4812: Restore deferred Box2D and Box3D mass edits in populated recordings, including bodies with zero inverse mass. Keep pending world inertia for Box3D loads and support restarting with the saved mass history.
- 91c4812: Detect articulated collisions and joint stops during reversals with optional accelerated sweeps. Command URDF speed, position, force and torque with rated limits or select Chrono motor axes at import.
- 91c4812: Link editable voxel grids on separate bodies in 2D and 3D. Recheck shared faces as bodies move, expose them on separation and preserve the links in JSON and YAML scenarios and checkpoints.
- 91c4812: Support joint response tuning, force and torque threshold reporting in native Box2D and Box3D recordings and expose joint recovery settings for rigid steps.
- 91c4812: Add optional internal face filtering for convex compounds and decomposed polygons and meshes in 2D and 3D. Contacts and sliding casts respect exposed edges and changes to neighboring parts.
- 91c4812: Add two- and three-hose hydraulic actuators with scenario restart, guided cables between mechanisms, two-way overlap recovery against rigid shapes, and restoration of existing contacts and sensor visitors from native Box recordings.

### Patch Changes

- Updated dependencies [91c4812]
- Updated dependencies [91c4812]
- Updated dependencies [91c4812]
- Updated dependencies [91c4812]
- Updated dependencies [91c4812]
- Updated dependencies [91c4812]
  - @danielsimonjr/physjs-core@0.11.0

## 0.11.0

### Minor Changes

- 4bfe649: Use named embedded skins for swept rigid contact in JSON and YAML scenes. Track full turns, servo targets and travel stops on a selected angular coordinate of a generic or spherical joint.
- 4bfe649: Reuse persistent contact impulses between rigid bodies and articulated links, including changes in time step and contact orientation. Assign different pressure and shear properties to individual soil columns and preserve them through scenario checkpoints.

  Reject coupled vehicle and track loads on a paused chassis and skip paused bodies in radial explosions. Direct impulses addressed to a body remain available.
- 4bfe649: Sample the WMM2025 or dipole magnetic field at a WGS84 location. Use a moving, clocked magnetometer with mounting offsets, noise and replay.
- 4bfe649: Add independent joint axis masks, motors and limits, editable contact skins, selective continuous collision detection and per-body prediction distances. Control wall slides and downhill drift and inspect both witnesses during character movement.
- 4bfe649: Read the nine native joint creation commands in each supported recording version, preserve local frames, and apply live motor and limit changes. Replay bullet, continuous motion, restitution threshold, sleep and warm start controls. Set sleep thresholds and duration on individual bodies.
- 4bfe649: Simulate delamination between bonded shell faces and measure dissipated fracture energy. Add sprung track rollers, an adjustable idler tensioner and terrain loads applied to individual track shoes.
- 4bfe649: Solve finite rotations and follower pressure on layered shells. Connect reduced mechanisms with angular and fixed locks, driven hinges, sliders and tension-only ropes. Enable swept soft surface contacts to catch rigid objects between particles.
- 4bfe649: Simulate ropes, cloth and deformable solids with rigid contacts, joint attachments, volume constraints, plastic flow and cutting. Name them in JSON or YAML scenarios, restart after tears, and select TypeScript or AssemblyScript integration.
- 4bfe649: Add per-axis PID control, radius-scaled rolling resistance and named editable chains in JSON and YAML scenarios. Extend native Box command playback to include chain and distance-joint operations, material edits, polygons and Box3D geometry registries. Connect independent multibody mechanisms with point and distance joints and opt into shared velocity solving for rigid and articulated stacks. Add sparse nonlinear and plastic truss and tetrahedron models for static, dynamic and adaptive analysis.
- 4bfe649: Add infinite half-spaces in two and three dimensions, one-way contact dominance and per-island solver iterations. Configure body settings on JSON and YAML assets and instances or change them at runtime.
- 4bfe649: Create editable 2D and 3D voxel grids, link neighboring chunks and restore named grids from scenario checkpoints. Bind render meshes to soft bodies, query their deformed surfaces and transfer loads to the supporting particles.
- 4bfe649: Load deformable terrain with rigid body colliders, sample pressure and traction on curved surfaces and displace material into ridges beside ruts. Save named soil beds and loads in JSON or YAML and restore their deformation from checkpoints.
- 4bfe649: Pause individual rigid bodies without losing their handles, velocities, deferred motion or collider settings. Read and replay disabled bodies, their joints and enable commands from Box2D and Box3D recordings with native velocity reset behavior.
- 4bfe649: Partition polygons with holes and closed concave meshes into convex colliders. Restore initial joints, dormant drive settings and Box2D chains from supported Box recordings.
- 4bfe649: Track complete revolutions on planar revolute and spatial hinge joints, including motor targets, springs, stops and checkpoints. Solve finite rotations of spatial Euler–Bernoulli beams with fixed or rotating loads in static and transient analyses.
- 4bfe649: Decode supported Box2D and Box3D recording images into initial worlds with native ID mappings and replay commands directly from those recordings.

### Patch Changes

- 4bfe649: Bundle each public package's TypeScript declarations into one entry point. Consumers using NodeNext can resolve the API without extensionless internal imports.
- Updated dependencies [4bfe649]
- Updated dependencies [4bfe649]
- Updated dependencies [4bfe649]
- Updated dependencies [4bfe649]
- Updated dependencies [4bfe649]
- Updated dependencies [4bfe649]
- Updated dependencies [4bfe649]
- Updated dependencies [4bfe649]
- Updated dependencies [4bfe649]
- Updated dependencies [4bfe649]
  - @danielsimonjr/physjs-core@0.10.0

## 0.10.0

### Minor Changes

- 32d525b: Add rounded cones, triangles and convex hulls, editable collider and terrain geometry, per-axis rotational locks, contact force and hit events, bounded contact recycling, parallel narrowphase and a reader for supported Box command recordings. Add spherical multibody joints, loop closures and contact between mechanisms, J2 plasticity, sparse vibration modes and finite-rotation planar beams. Export spin and orbital observations for UPT. Enable optional WebGPU particle stepping and automatic SIMD selection for AssemblyScript integration.
- 32d525b: Add clocked acquisition, reproducible sensor noise, WGS84 navigation, ROS 2 message encoding and streaming MCAP recordings. Build articulated tracks with physical tread shoes and breakable pins. Add adaptive implicit stepping with error control and rollback for nonlinear solids, planar beams and plasticity.

### Patch Changes

- Updated dependencies [32d525b]
  - @danielsimonjr/physjs-core@0.9.0

## 0.9.0

### Minor Changes

- 286f01b: Solve independent contact and joint islands on workers with transactional stepping, report phase timings and reuse unchanged contact geometry. Add soil sinkage and shear, tracked vehicle suspension and traction, and optional Fiala and simplified Pacejka tire forces with independent wheel spin. Load wheeled and tracked controllers in JSON or YAML scenarios. Reduce pivot drift with coupled anchor rows and compare pendulums and load-bearing contacts against five reference engines.
- 8cd0f5d: Add a dynamic AABB tree, rounded boxes, rectangles, polygons and cylinders, compression and cone friction laws, coupled articulation contacts, and complete scenario checkpoints. Support transient layered shells and sparse truss and tetrahedral systems. Compare sliding impacts against five engines and static finite elements against Chrono.

### Patch Changes

- Updated dependencies [286f01b]
- Updated dependencies [8cd0f5d]
  - @danielsimonjr/physjs-core@0.8.0

## 0.8.0

### Minor Changes

- 99a4bf0: Add native planar convex contacts, one-sided chains, rotating shape casts and continuous collision detection, character stair climbing and pushing, per-surface motion and material mixing. Expand joint controls and add fixed and floating reduced-coordinate mechanisms with URDF integration. Add finite-strain solids, beams, static shells and brittle fracture models with scenario examples. Check both rigid-body steppers against recorded impact data from five independent engine runs.

### Patch Changes

- Updated dependencies [99a4bf0]
  - @danielsimonjr/physjs-core@0.7.0

## 0.7.0

### Minor Changes

- 2ee9756: Expand the 2D and 3D solver with compound colliders, terrain, sensors, groups, motorized joints, limits, compliant contacts, angular momentum integration, continuous stepping, motion controls and replay. Add scientific simulation and vehicle APIs, validated scenario examples and comparison documentation.

### Patch Changes

- 3309480: Update MathTS Functions from 0.69.0 to 0.94.3 and adapt quaternion calls to its array and matrix overloads.
- Updated dependencies [2ee9756]
  - @danielsimonjr/physjs-core@0.6.0

## 0.6.0

### Minor Changes

- 3a21ad2: Load reusable rigid-body assets and scenarios from JSON or YAML. Add an opt-in AssemblyScript WebAssembly stepper, fourJS transform synchronization, WebGL and WebGPU pose uploads, WebRTC pose streaming, UPT mechanics observations and a Physlib Lean theorem generator.

## 0.5.0

### Minor Changes

- 1a0947c: 2-D worlds through `dims: 2` on the same engine: circle, rectangle, capsule2d and convex polygon shapes; `[x, y]` vectors, a rotation angle and scalar angular velocity/torque through each `BODY_FIELDS` row's `planar` view; in-plane contacts; joint rows declare the dims they support.

### Patch Changes

- Updated dependencies [1a0947c]
  - @danielsimonjr/physjs-core@0.5.0

## 0.4.0

### Minor Changes

- cc89fcf: Joints and snapshots (0.4): `JOINT_TYPES` (fixed, hinge, spherical, spring) as linear/angular mode rows with parameter schemas, joint types, `World.joints` and `SOLVER_DEFAULTS.jointBaumgarte` (core). `addJoint`, `removeJoint`, `getJoint`, with joint rows solved alongside contacts, spring loads, and no collision between jointed bodies unless `collideConnected`; `snapshot`, `restore` and `checksum` for bit-exact replay (physjs).

### Patch Changes

- Updated dependencies [cc89fcf]
  - @danielsimonjr/physjs-core@0.4.0

## 0.3.0

### Minor Changes

- a176ef4: Contact solver and events (0.3): `MATERIAL_FIELDS` (friction, restitution) with combine rules, `EVENT_TYPES`, `SOLVER_DEFAULTS`, the `unitInterval` value rule, sleep columns in `BODY_FIELDS`, and event and solver-state types (core). `step` now runs velocity phase, contacts, a projected Gauss-Seidel solver with friction, restitution, Baumgarte push-out, speculative margin and warm start, then position phase and sleeping; `drainEvents`, `isSleeping`, `wakeBody`, and collider `friction` / `restitution` (physjs). Integrator rows split into `velocity` and `position` phases.

### Patch Changes

- Updated dependencies [a176ef4]
  - @danielsimonjr/physjs-core@0.3.0

## 0.2.0

### Minor Changes

- aa2d6f1: Collision (0.2): `COLLISION_CORES` and a `core` per `SHAPES` row, `COLLISION_DEFAULTS`, and the contact, ray-hit and bounding-box types (core). Sweep-and-prune broadphase, an analytic narrowphase for sphere/capsule pairs and GJK/EPA for boxes, clipped contact manifolds of up to four points, and `findContacts`, `raycast`, `overlap`, `pointQuery` and `colliderAabb` (physjs).

### Patch Changes

- Updated dependencies [aa2d6f1]
  - @danielsimonjr/physjs-core@0.2.0

## 0.1.0

### Minor Changes

- df30736: Bodies and integration (0.1 milestone): body-type, body-field, integrator and shape catalogs; `createWorld`, `addBody`/`removeBody` with generation-tagged handles, pose and velocity accessors, `applyForce`/`applyTorque`, and `step` with semi-implicit Euler under MathTS standard gravity. Dynamic bodies take an explicit mass and principal inertia until MathTS ships shape mass properties (MathTS #378).
- 52dd40d: Colliders with density (0.1 milestone): `addCollider(world, body, { shape, density })`, `removeCollider` and `getCollider`. A dynamic body's mass and principal inertia are the sums over its colliders, computed by MathTS `massProperties` (mathts-functions 0.69.0, MathTS #378); explicit `mass`/`inertia` remain available, and a dynamic body no longer requires `mass` at `addBody`. `removeBody` drops the body's colliders. Adds the Publish workflow (NPM secret, `changeset publish`), called by Release when a push bumps a package version.

### Patch Changes

- Updated dependencies [df30736]
- Updated dependencies [52dd40d]
  - @danielsimonjr/physjs-core@0.1.0
