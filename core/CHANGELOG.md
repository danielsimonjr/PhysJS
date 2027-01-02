# @danielsimonjr/physjs-core

## 0.27.0

### Minor Changes

- 5e7d02d: Add `setJointEnabled` / `isJointEnabled` (and `enabled` in `JointDescriptor`) to toggle joints without losing handles, add implicit backward-Euler `springModel: 'force' | 'acceleration'` support to `spring` joints, and allow `setJointSpring` to retune `type: 'spring'` joints at runtime.
- 48c1319: Preserve raw symmetrized 3x3 inertia tensors for readback via `getBodyMassProperties(world, body).rawInertiaTensor` (even when `singular: 'zero'` collapses solver inverse inertia) and add opt-in `preserveLocks` on `setBodyType` and `allowPrescribed` on `setAxisLocks`.
- 7a49ef0: Add per-collider Chrono Smooth Contact (SMC) material properties (`youngModulus`, `poissonRatio`, `adhesion`) and world SMC options (`contactForceModel: 'hertz' | 'hooke' | 'flores'`, `tangentialDisplacementModel: 'none' | 'oneStep' | 'multiStep'`, `adhesionModel: 'constant' | 'dmt'`, `characteristicImpactVelocity`, `characteristicRadius`) with Hertz/Hooke/Flores normal laws, Tsuji/Flores viscoelastic damping, constant/DMT adhesion, and persistent Mindlin tangential elastic stick-slip history.
- b2e3194: Add live per-joint force/torque threshold events (`jointThreshold` in `EVENT_TYPES`, `drainEvents`, and `stepWithReports`) and stored soft constraint tuning (`constraintHertz`, `constraintDampingRatio`) with `setJointEventThresholds`, `setJointForceThreshold`, `setJointTorqueThreshold`, and `setJointConstraintTuning` across ordinary, WASM, parallel, island-substep and ordered Box2D/Box3D steps.
- 4e83218: Add live support for full symmetric positive-semidefinite 3x3 inertia tensors (`BodyDescriptor.inertiaTensor` and 9-element `setMassProperties`), rank-deficient/singular inertia (`singular: 'pseudoinverse' | 'zero'`), manual `centerOfMass` reframing, and zero-mass spin-only dynamic bodies with gravity gated on `inverseMass === 0` in both TS and WASM steppers.
- 0573621: Add first-class Chrono mechanical joints (`screw`, `rackPinion`, `planar`, `pointOnLine`, `pointOnPlane`) and dual-actuated linear + rotary controls (`angularLimits`, `angularMotorSpeed`, `angularMotorTarget`, `angularHertz`, `setCylindricalAngularMotor`, `setCylindricalAngularLimits`, `setCylindricalAngularServo`, `setCylindricalAngularSpring`, `getCylindricalState`, `getScrewState`) on `cylindrical` joints.
- b5aa909: Support native 64-bit `bigint` bitmasks and signed 32-bit `groupIndex` overrides on `InteractionGroups` (`collisionGroups`, `solverGroups`, and scene query filters), with folded BVH masking and format-1 snapshot `bigint` serialization.
- f826c90: Add opaque `userData` storage on bodies, colliders, and joints (`getBodyUserData`/`setBodyUserData`, `getColliderUserData`/`setColliderUserData`, `getJointUserData`/`setJointUserData`), live handle enumeration helpers (`colliderHandles`, `getBodyColliders`, `jointHandles`, `getBodyJoints`), and runtime gravity, damping, gravity-scale, and accumulated load inspection/reset helpers (`getGravity`, `getDamping`, `getGravityScale`, `getForce`, `getTorque`, `resetForces`, `resetTorques`).
- efb14c2: Add runtime `getWorldSolverOptions` / `setWorldSolverOptions`, world-level `maxLinearSpeed` and `hitSpeedThreshold` defaults, `maxLinearSpeed` in `box2DContactHooks` / `box3DContactHooks`, and export `resetBroadphaseTree`.
- d3710d8: Add live `userMaterialId` on colliders (`addCollider` and `setColliderMaterial`), custom `frictionCallback` and `restitutionCallback` mixers on `box3DContactHooks`, and full patch clipping/recycling support for `roundedBox` and `roundedConvexPolyhedron` shapes.
- 2622674: Add 2D `heightfield2d`, `NaN` and boolean-masked heightfield holes, per-cell material palettes (`materials` / `materialIds`), and live editable heightfields (`addHeightfield`, `setHeightfieldHeights`, `setHeightfieldHoles`, `setHeightfieldMaterial`, `getHeightfield`, `hasHeightfield`, `getHeightfieldColliders`, `getParentHeightfield`, `getBodyHeightfields`, `removeHeightfield`) with handle stability and snapshot compatibility.
- f02a989: Add the 3-D zero-thickness `segment` shape and `polyline3d` collider builder with full narrowphase, raycast, point projection, shape cast, CCD, debug rendering, snapshot and scenario support, and fix off-origin segment proxy midpoints for analytic contacts.

### Patch Changes

- facdf96: Support `fixInternalEdges` ghost-normal filtering and `oneSided` front-face filtering on 3D `triangle`, `triangleMesh`, and `heightfield` colliders across discrete steps, continuous sweeps, character movement, rays, and parallel workers. Live 3D heightfields from `addHeightfield` also accept `fixInternalEdges`, and seams follow later height, hole and collision filter edits. Sensor pairs ignore internal edges, and a `oneSided` triangle reports only sensors on its front side.

## 0.26.0

### Minor Changes

- 7d35e05: Add independently suspended road wheels with torsion bars, allow pure viscous distance dampers and support eight-node ANCF shells with thickness curvature. Carry named particle selections across automatic tears and restore Box3D sweep bounds across restarts.
- 3bea81a: Add coupled plasticity in spatial beams, elastic segmented track bands, suspension ray recovery on embedded wheels and Box contact retention during short separations.
- 42cafe5: Apply forces and impulses through a particle selection, prescribe moving cable supports, couple pivoted idlers to suspension arms and retain both moment arms as Box contacts slide and roll.
- 5a81681: Drive wheeled vehicles with physical shafts and account for spinning wheel momentum in turns. Track heat, cooling and wear separately for each synchronized gear. Restore Box sleeping sets, move events and bullet order against moving targets. Integrate distributed spline mass and eccentric inertia. Call ROS 2 lifecycle services and exchange Chrono body, driver and rover messages with URDF and vehicle controllers.
- 6ffc374: Transfer character motion and impulses across clipped contact faces, preserve locked wheel response, replay island splits, segment identities and compound sensors, integrate TMsimple tires and shared converter cooling, and solve coupled beam sections with graded materials and yielding fibers.
- 7c8947a: Add sliding cable guides, circular sprocket pockets, sampled track brakes, transfer of rigid proxy colliders on fracture and Box3D broad-phase leaf reuse.
- 52d3148: Transfer standalone skins across soft-body fractures, preserve contact admission in Box replay, add track pin bushings and resolve moving beam inertia and damping.
- 8a20a72: Apply suspension and tire impulses with a ray vehicle controller. Replay ordered Box sensor visits and multi-shape bullet sweeps. Model mapped shaft engines, synchronized gear changes and yielding Cosserat beams with higher-order splines. Use WebAssembly rigid phases with articulated mechanisms and export reduced scenes through FMI 3.
- 09cbf28: Split soft ropes while preserving mass and particle handles. Match rest shapes, track directional permanent strain and distinguish applied from retained impulses. Query a Box3D body at a supplied transform and report ordered Box2D and Box3D hits. Core records optional spatial endpoint order for replay. Simulate Mooney–Rivlin rubber, laminated triangular shells, semi-trailing arms and a shared leaf-sprung axle.
- abacf64: Optionally retain and transport up to four rounded roller contacts with per-point normals, force reporting and snapshot support. Retain chain contact order over bends, select material frames and rotary inertia cells on distorted panels, and support moving planes with explicit mass properties.
- aef7944: Add sampled pin bending and paired track connectors, fully coupled tapered beam sections, joint-frame transfers on fracture and static target margin tracking in Box replay.
- 3070ceb: Solve track idler guides and offset tensioners, support tapered stiffness and inertia in restrained warping, retain contact materials across short separations and improve character pushes on tilted boxes.
- be6bf89: Carry an optional initial cylinder search direction across rotated world frames. Accept bilinear warped panels, replay empty round contacts and configure pressure on distinct regions in a single lattice.
- 9308aa8: Attach ordinary rigid colliders to soft clusters, route independent tracks on a moving vehicle, couple cable endpoints to dynamic bodies and preserve Box motion locks across body type changes.

## 0.25.0

### Minor Changes

- 8f1aba4: Export rigid JSON and YAML scenarios as FMI 3 co-simulation units. Connect and checkpoint shaft networks across mechanisms. Solve restrained torsion with eccentric load lines and coupled inertia. Transfer character impulses to dynamic contact patches. Replay simultaneous Box pair allocation, serial contact overflow and per-point impulse histories.

## 0.24.0

### Minor Changes

- db1cf48: Track connected pairs across live joint edits and ordered replay, including removal and serial joint overflow. Transfer kinematic platform motion to characters and recover stationary overlaps. Model shaft-driven hydraulic machines and pressure waves in delivery hoses. Rotate beam stiffness and inertia axes independently. Exchange moving body frames and loads at fixed markers, request FMI derivatives and assemble Jacobians.

## 0.23.0

### Minor Changes

- d9b5fb9: Drive offset platforms in authored coordinates and inspect their motion. Restore recorded Box joint impulses and improve stop handling. Exchange FMI 3 intermediate values in native and WebAssembly co-simulation. Add cross-linked cylinders and shared hydraulic pressure, tapered beams and independent elastic, shear and mass centers. Couple translational and rotational motion and apply gravity at the moving mass center. Use fixed-size MathTS kernels for spatial vectors and quaternion rotations.

## 0.22.0

### Minor Changes

- 18e06de: Filter solid and sensor pairs before collision detection, edit collider poses together and query predicted contacts. Preserve loaded welds and graph ordering in Box recordings. Support FMI 3 early returns and co-simulation events. Add automatic cable contact, shear-flexible beams and rotating wheels with suspension on mixed pavement and deformable soil.

## 0.21.0

### Minor Changes

- abf3118: Support FMI 3 arrays, vector ports and synchronous scheduled execution. Cast independently moving shapes in seconds with local witnesses. Preserve Box contact subscriptions through replay and improve spatial steering and cold contact tracking. Add layered and three-node ANCF beams, compliant bogies, paired track drives and automatic shifting with mapped engine torque.

## 0.20.0

### Minor Changes

- 3cbb493: Add ordered Box3D contact and joint substeps, load events and solid contact reuse. Inspect locked inertia and effective point mass, combine body and collider masses and retain forces and torques across steps. Model flexible cable crossings, torsion and directional elasticity in beams. Sample the width of a tire with tread strips or four terrain probes and couple driver loads through a telescoping steering shaft.

## 0.19.0

### Minor Changes

- 05a29eb: Add gyroscopic Euler stepping, velocity waypoints, coplanar voxel links and universal joints. Solve all nine ordered planar joint families and use the AssemblyScript kernels for independent constraints, torque loads and spinning bodies. Model large cable deformation, curved references, material damping and two-way cable contact. Couple tire spindles, phased steering shafts, yielding bushings and progressive stops to vehicles.

## 0.18.0

### Minor Changes

- 5b8219f: Order mixed planar constraints and report joint loads during compression. Retain live spatial mesh contacts across moving supports. Reuse continuous collision searches and select normalized Box rotations during replay. Cast along cubic and user-defined trajectories. Couple steering assist and pressurized shell tires to rigid vehicles. Add damped frictional contact between moving shells and two-way coupling to rigid spheres and capsules.

## 0.17.0

### Minor Changes

- 73f6da2: Add compliant double wishbones, anti-roll bars, offset shocks and rack steering. Solve plastic shell plies, finite-rotation Reissner shells and two-sided contact between flexible panels. Cast parametric rays against individual shapes and preserve indexed convex feature order. Replay ordered welds and retain Box3D mesh and compound contact impulses across frames and checkpoints.

## 0.16.0

### Minor Changes

- ad10544: Reuse validated contact simplices in scene and worker queries. Select independent Box2D corner contacts on live and recorded chains. Restore Box3D proxy discovery and apply host-supplied palette edits. Add compliant planetary gearing with backlash, clutch heating, fade and wear, and consistent truss and tetrahedron inertia. Integrate nonlinear plasticity through curved ten-node tetrahedra.

## 0.15.0

### Minor Changes

- e580326: Add hydrodynamic torque converters for rigid and reduced shafts, frictional sliding between released shell faces, and nearest surface projections with local feature IDs. Drive FMI 2 co-simulation units and integrate FMI 2 and 3 models with localized events and restart support.

## 0.14.0

### Minor Changes

- 75d1530: Filter body-type pairs and scene queries and subscribe to collision events per collider. Import paired URDF transmissions and model optional backlash in mimic joints. Couple FMI 3 co-simulation units to rigid worlds through named scalar ports, with coordinated rollback for failed steps. Add corotational elasticity for four- and ten-node solid elements.

## 0.13.0

### Minor Changes

- 74be033: Opt into automatic mass frames to edit offset solids, density and inertia while preserving the original body pose, collider placements and joint attachments. Read or move the original pose separately from the solver's centre of mass.
- 6450db2: Connect three rotary joints as a differential or planetary gear set in a rigid world or reduced mechanism. Inspect shaft speeds and reaction torques and restore the coupling from named scenarios.

  Solve sparse planar beams and frames under static and transient loads, including adaptive timesteps and moving supports. Preserve material slot zero when replacing a Box3D mesh, height field or compound shape with a primitive during recording replay.
- 74be033: Add torque-limited clutches and brakes with adjustable engagement to rigid and reduced mechanisms. Read the slip, status and signed torque at each port.

  Simulate pressure-dependent yielding, hardening and permanent volume change in dense and sparse tetrahedral solids. Finite-strain models can opt into current-volume forces for comparison with Chrono brick reactions.

  Average contact materials across retained triangle patches during Box3D recording replay and apply rolling resistance using the relaxed contact load.

### Patch Changes

- 364f9c7: Document the engine operations, model inputs and shared types used by the architecture guides.

## 0.12.0

### Minor Changes

- 83cd69e: Hold collider mass or local principal inertia fixed across geometry edits. Add an optional first-vertex polar moment for planar triangles.
- 83cd69e: Couple URDF mimic joints with signed ratios and offsets in rigid and reduced systems. Integrate spatial beams and shells adaptively, including sparse systems and cohesive damage. Retry zero-time collisions in deferred Box replay using the moving shape and the target geometry.

## 0.11.0

### Minor Changes

- 91c4812: Give rounded colliders a core-only mass option. Keep rounded collision geometry while computing the centre of mass and inertia of the inner shape, including asymmetric and rotated compounds.
- 91c4812: Persist bounded rolling and twisting impulses across rigid and articulated steps. Replay recorded explosions and world controls, expose speed and normal response settings, and bind multiple contact meshes to overlapping soft-body clusters.
- 91c4812: Add external gear and open belt pulley joints with pitch geometry, line speeds and shaft reactions. Support tension-only stiffness and damping on ropes.
- 91c4812: Add paired rocker bogies for articulated tracks, optional recovery for overlapping convex deformable shells and local integration substeps for connected rigid bodies.
- 91c4812: Link editable voxel grids on separate bodies in 2D and 3D. Recheck shared faces as bodies move, expose them on separation and preserve the links in JSON and YAML scenarios and checkpoints.
- 91c4812: Add optional internal face filtering for convex compounds and decomposed polygons and meshes in 2D and 3D. Contacts and sliding casts respect exposed edges and changes to neighboring parts.

## 0.10.0

### Minor Changes

- 4bfe649: Use named embedded skins for swept rigid contact in JSON and YAML scenes. Track full turns, servo targets and travel stops on a selected angular coordinate of a generic or spherical joint.
- 4bfe649: Reuse persistent contact impulses between rigid bodies and articulated links, including changes in time step and contact orientation. Assign different pressure and shear properties to individual soil columns and preserve them through scenario checkpoints.

  Reject coupled vehicle and track loads on a paused chassis and skip paused bodies in radial explosions. Direct impulses addressed to a body remain available.
- 4bfe649: Add independent joint axis masks, motors and limits, editable contact skins, selective continuous collision detection and per-body prediction distances. Control wall slides and downhill drift and inspect both witnesses during character movement.
- 4bfe649: Read the nine native joint creation commands in each supported recording version, preserve local frames, and apply live motor and limit changes. Replay bullet, continuous motion, restitution threshold, sleep and warm start controls. Set sleep thresholds and duration on individual bodies.
- 4bfe649: Add per-axis PID control, radius-scaled rolling resistance and named editable chains in JSON and YAML scenarios. Extend native Box command playback to include chain and distance-joint operations, material edits, polygons and Box3D geometry registries. Connect independent multibody mechanisms with point and distance joints and opt into shared velocity solving for rigid and articulated stacks. Add sparse nonlinear and plastic truss and tetrahedron models for static, dynamic and adaptive analysis.
- 4bfe649: Add infinite half-spaces in two and three dimensions, one-way contact dominance and per-island solver iterations. Configure body settings on JSON and YAML assets and instances or change them at runtime.
- 4bfe649: Create editable 2D and 3D voxel grids, link neighboring chunks and restore named grids from scenario checkpoints. Bind render meshes to soft bodies, query their deformed surfaces and transfer loads to the supporting particles.
- 4bfe649: Pause individual rigid bodies without losing their handles, velocities, deferred motion or collider settings. Read and replay disabled bodies, their joints and enable commands from Box2D and Box3D recordings with native velocity reset behavior.
- 4bfe649: Track complete revolutions on planar revolute and spatial hinge joints, including motor targets, springs, stops and checkpoints. Solve finite rotations of spatial Euler–Bernoulli beams with fixed or rotating loads in static and transient analyses.

### Patch Changes

- 4bfe649: Bundle each public package's TypeScript declarations into one entry point. Consumers using NodeNext can resolve the API without extensionless internal imports.

## 0.9.0

### Minor Changes

- 32d525b: Add rounded cones, triangles and convex hulls, editable collider and terrain geometry, per-axis rotational locks, contact force and hit events, bounded contact recycling, parallel narrowphase and a reader for supported Box command recordings. Add spherical multibody joints, loop closures and contact between mechanisms, J2 plasticity, sparse vibration modes and finite-rotation planar beams. Export spin and orbital observations for UPT. Enable optional WebGPU particle stepping and automatic SIMD selection for AssemblyScript integration.

## 0.8.0

### Minor Changes

- 286f01b: Solve independent contact and joint islands on workers with transactional stepping, report phase timings and reuse unchanged contact geometry. Add soil sinkage and shear, tracked vehicle suspension and traction, and optional Fiala and simplified Pacejka tire forces with independent wheel spin. Load wheeled and tracked controllers in JSON or YAML scenarios. Reduce pivot drift with coupled anchor rows and compare pendulums and load-bearing contacts against five reference engines.
- 8cd0f5d: Add a dynamic AABB tree, rounded boxes, rectangles, polygons and cylinders, compression and cone friction laws, coupled articulation contacts, and complete scenario checkpoints. Support transient layered shells and sparse truss and tetrahedral systems. Compare sliding impacts against five engines and static finite elements against Chrono.

## 0.7.0

### Minor Changes

- 99a4bf0: Add native planar convex contacts, one-sided chains, rotating shape casts and continuous collision detection, character stair climbing and pushing, per-surface motion and material mixing. Expand joint controls and add fixed and floating reduced-coordinate mechanisms with URDF integration. Add finite-strain solids, beams, static shells and brittle fracture models with scenario examples. Check both rigid-body steppers against recorded impact data from five independent engine runs.

## 0.6.0

### Minor Changes

- 2ee9756: Expand the 2D and 3D solver with compound colliders, terrain, sensors, groups, motorized joints, limits, compliant contacts, angular momentum integration, continuous stepping, motion controls and replay. Add scientific simulation and vehicle APIs, validated scenario examples and comparison documentation.

## 0.5.0

### Minor Changes

- 1a0947c: 2-D worlds through `dims: 2` on the same engine: circle, rectangle, capsule2d and convex polygon shapes; `[x, y]` vectors, a rotation angle and scalar angular velocity/torque through each `BODY_FIELDS` row's `planar` view; in-plane contacts; joint rows declare the dims they support.

## 0.4.0

### Minor Changes

- cc89fcf: Joints and snapshots (0.4): `JOINT_TYPES` (fixed, hinge, spherical, spring) as linear/angular mode rows with parameter schemas, joint types, `World.joints` and `SOLVER_DEFAULTS.jointBaumgarte` (core). `addJoint`, `removeJoint`, `getJoint`, with joint rows solved alongside contacts, spring loads, and no collision between jointed bodies unless `collideConnected`; `snapshot`, `restore` and `checksum` for bit-exact replay (physjs).

## 0.3.0

### Minor Changes

- a176ef4: Contact solver and events (0.3): `MATERIAL_FIELDS` (friction, restitution) with combine rules, `EVENT_TYPES`, `SOLVER_DEFAULTS`, the `unitInterval` value rule, sleep columns in `BODY_FIELDS`, and event and solver-state types (core). `step` now runs velocity phase, contacts, a projected Gauss-Seidel solver with friction, restitution, Baumgarte push-out, speculative margin and warm start, then position phase and sleeping; `drainEvents`, `isSleeping`, `wakeBody`, and collider `friction` / `restitution` (physjs). Integrator rows split into `velocity` and `position` phases.

## 0.2.0

### Minor Changes

- aa2d6f1: Collision (0.2): `COLLISION_CORES` and a `core` per `SHAPES` row, `COLLISION_DEFAULTS`, and the contact, ray-hit and bounding-box types (core). Sweep-and-prune broadphase, an analytic narrowphase for sphere/capsule pairs and GJK/EPA for boxes, clipped contact manifolds of up to four points, and `findContacts`, `raycast`, `overlap`, `pointQuery` and `colliderAabb` (physjs).

## 0.1.0

### Minor Changes

- df30736: Bodies and integration (0.1 milestone): body-type, body-field, integrator and shape catalogs; `createWorld`, `addBody`/`removeBody` with generation-tagged handles, pose and velocity accessors, `applyForce`/`applyTorque`, and `step` with semi-implicit Euler under MathTS standard gravity. Dynamic bodies take an explicit mass and principal inertia until MathTS ships shape mass properties (MathTS #378).
- 52dd40d: Colliders with density (0.1 milestone): `addCollider(world, body, { shape, density })`, `removeCollider` and `getCollider`. A dynamic body's mass and principal inertia are the sums over its colliders, computed by MathTS `massProperties` (mathts-functions 0.69.0, MathTS #378); explicit `mass`/`inertia` remain available, and a dynamic body no longer requires `mass` at `addBody`. `removeBody` drops the body's colliders. Adds the Publish workflow (NPM secret, `changeset publish`), called by Release when a push bumps a package version.
