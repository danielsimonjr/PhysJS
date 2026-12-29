# @danielsimonjr/physjs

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
