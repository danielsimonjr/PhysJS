<!-- repo-map:no-verification -->
<!-- GENERATED FILE -- do not edit by hand.
     Regenerate with `repo-tools map`. -->

# physjs - Dependency Graph

**Version**: 0.0.0

This document provides a comprehensive dependency graph of all files, components, imports, functions, and variables in the codebase.

---

## Table of Contents

1. [Overview](#overview)
2. [Unknown Dependencies](#unknown-dependencies)
3. [Core Dependencies](#core-dependencies)
4. [Core/catalog Dependencies](#core-catalog-dependencies)
5. [Core/types Dependencies](#core-types-dependencies)
6. [Functions Dependencies](#functions-dependencies)
7. [Functions/collision Dependencies](#functions-collision-dependencies)
8. [Functions/continuum Dependencies](#functions-continuum-dependencies)
9. [Functions/dynamics Dependencies](#functions-dynamics-dependencies)
10. [Functions/fmi Dependencies](#functions-fmi-dependencies)
11. [Functions/joints Dependencies](#functions-joints-dependencies)
12. [Functions/multibody Dependencies](#functions-multibody-dependencies)
13. [Functions/ros2 Dependencies](#functions-ros2-dependencies)
14. [Functions/world Dependencies](#functions-world-dependencies)
15. [Dependency Matrix](#dependency-matrix)
16. [Circular Dependency Analysis](#circular-dependency-analysis)
17. [Visual Dependency Graph](#visual-dependency-graph)
18. [Summary Statistics](#summary-statistics)

---

<a id="overview"></a>
## Overview

The codebase is organized into the following modules:

- **unknown**: 4 files
- **core**: 3 files
- **core/catalog**: 11 files
- **core/types**: 9 files
- **functions**: 126 files
- **functions/collision**: 60 files
- **functions/continuum**: 168 files
- **functions/dynamics**: 25 files
- **functions/fmi**: 16 files
- **functions/joints**: 17 files
- **functions/multibody**: 20 files
- **functions/ros2**: 11 files
- **functions/world**: 25 files

---

<a id="unknown-dependencies"></a>

## Unknown Dependencies

### `assembly/bench-constraints.mjs` - Run after bun run build. Measure the full step, including scratch packing

**Node.js Built-in Dependencies:**
| Module | Import |
|--------|--------|
| `assert` | `strict` |

---

### `assembly/bench.mjs` - Run after bun run build. Include the host copies, sleep checks and solver.

---

### `assembly/build.mjs` - prettier-ignore

**External Dependencies:**
| Package | Import |
|---------|--------|
| `assemblyscript/asc` | `default` |

**Node.js Built-in Dependencies:**
| Module | Import |
|--------|--------|
| `fs` | `readFileSync, writeFileSync` |

---

### `assembly/integrate.ts` - Integration rows use up to 16 doubles each. No managed allocations or host imports.

**Exports:**
- Functions: `start`, `velocity`, `position`, `projectPair`

---

<a id="core-dependencies"></a>

## Core Dependencies

### `core/bun-test-preload.ts` - Mirrors the build-time `define` from tsdown.config.ts for tests that import source.

**Node.js Built-in Dependencies:**
| Module | Import |
|--------|--------|
| `fs` | `readFileSync` |

---

### `core/src/config.ts` - World defaults. Physical constants are not defined here: default gravity is

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./catalog/freeze` | `deepFreeze` | Import |
| `./catalog/integrators` | `IntegratorName` | Import (type-only) |

**Exports:**
- Interfaces: `WorldDefaults`, `CollisionDefaults`, `SolverDefaults`
- Types: `SupportedDims`
- Constants: `SUPPORTED_DIMS`, `WORLD_DEFAULTS`, `COLLISION_DEFAULTS`, `SOLVER_DEFAULTS`

---

### `core/src/index.ts` - Core types, data catalogs and configuration for PhysJS. Units, constants and

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./catalog/body-fields` | `BODY_FIELDS` | Re-export |
| `./catalog/body-fields` | `BodyFieldName, BodyFieldRecord, BodyFieldRole, PlanarView, DescriptorFieldName` | Re-export (type-only) |
| `./catalog/body-types` | `BODY_TYPES` | Re-export |
| `./catalog/body-types` | `BodyTypeName, BodyTypeRecord` | Re-export (type-only) |
| `./catalog/collision-cores` | `COLLISION_CORES` | Re-export |
| `./catalog/collision-cores` | `CollisionCoreName, CollisionCoreRecord` | Re-export (type-only) |
| `./catalog/interaction` | `ActiveCollisionTypes, ActiveEvents, ActiveHooks, SolverFlags, QueryFilterFlags` | Re-export |
| `./catalog/events` | `EVENT_TYPES` | Re-export |
| `./catalog/events` | `BodyEventName, EventTypeName, EventTypeRecord, PairEventName` | Re-export (type-only) |
| `./catalog/integrators` | `INTEGRATOR_CATALOG` | Re-export |
| `./catalog/integrators` | `IntegratorName, IntegratorRecord` | Re-export (type-only) |
| `./catalog/joints` | `JOINT_TYPES, JointAxesMask` | Re-export |
| `./catalog/joints` | `AngularMode, JointAxis, JointParamRecord, JointTypeName, JointTypeRecord, LinearMode` | Re-export (type-only) |
| `./catalog/materials` | `COMBINE_RULES, MATERIAL_FIELDS` | Re-export |
| `./catalog/materials` | `CombineRule, MaterialFieldName, MaterialFieldRecord` | Re-export (type-only) |
| `./catalog/shapes` | `SHAPES` | Re-export |
| `./catalog/shapes` | `ShapeParamRecord, ShapeRecord, ShapeType` | Re-export (type-only) |
| `./catalog/value-rules` | `VALUE_RULES` | Re-export |
| `./catalog/value-rules` | `ValueRule, ValueRuleRecord` | Re-export (type-only) |
| `./config` | `COLLISION_DEFAULTS, SOLVER_DEFAULTS, SUPPORTED_DIMS, WORLD_DEFAULTS` | Re-export |
| `./config` | `CollisionDefaults, SolverDefaults, SupportedDims, WorldDefaults` | Re-export (type-only) |
| `./types/body` | `BodyDescriptor, BodyHandle` | Re-export (type-only) |
| `./types/collider` | `ColliderDescriptor, ColliderMassProperties, ContactEventThresholds, ColliderHandle, ColliderRecord, ChainCornerPolicy, ChainHandle, ChainRecord, HeightfieldHandle, HeightfieldMaterial, HeightfieldRecord, VoxelBlock, VoxelGridHandle, VoxelGridRecord, VoxelSettings, GroupMask, InteractionGroups, MaterialRules, ColliderStore` | Re-export (type-only) |
| `./types/collision` | `Aabb, BroadphaseState, ContactManifold, ContactPoint, RayHit` | Re-export (type-only) |
| `./types/events` | `BodyEvent, PairEvent, ContactForceEvent, HitEvent, PhysicsEvent` | Re-export (type-only) |
| `./types/solver` | `BodySolverOptions, CachedImpulse, CachedManifold, ContactSimplex, ContactSimplexState, SolverState, TouchingPair` | Re-export (type-only) |
| `./types/joint` | `JointAxisControl, JointAxisControls, JointAxisMotor, JointDescriptor, JointHandle, JointRecord, PlanetaryRecord, ClutchRecord, TorqueConverterRecord, ShaftEngineRecord, ShaftGearboxRecord, JointStore` | Re-export (type-only) |
| `./types/numeric` | `NumericInput, NumericOutput` | Re-export (type-only) |
| `./types/shape` | `BoxShape, RoundedBoxShape, RoundedRectangleShape, RoundedPolygonShape, RoundedCylinderShape, RoundedConeShape, RoundedTriangleShape, RoundedConvexPolyhedronShape, ConvexPolyhedronShape, CylinderShape, ConeShape, Segment2dShape, HalfSpaceShape, HalfSpace2dShape, TriangleShape, Capsule2dShape, CapsuleShape, CircleShape, PolygonShape, RectangleShape, ShapeDescriptor, SphereShape` | Re-export (type-only) |
| `./types/world` | `BodyStore, World, WorldOptions` | Re-export (type-only) |

**Exports:**
- Constants: `PACKAGE_NAME`, `VERSION`
- Re-exports:

  ```text
  BODY_FIELDS, BodyFieldName, BodyFieldRecord, BodyFieldRole, PlanarView, DescriptorFieldName,
  BODY_TYPES, BodyTypeName, BodyTypeRecord, COLLISION_CORES, CollisionCoreName, CollisionCoreRecord,
  ActiveCollisionTypes, ActiveEvents, ActiveHooks, SolverFlags, QueryFilterFlags, EVENT_TYPES,
  BodyEventName, EventTypeName, EventTypeRecord, PairEventName, INTEGRATOR_CATALOG, IntegratorName,
  IntegratorRecord, JOINT_TYPES, JointAxesMask, AngularMode, JointAxis, JointParamRecord,
  JointTypeName, JointTypeRecord, LinearMode, COMBINE_RULES, MATERIAL_FIELDS, CombineRule,
  MaterialFieldName, MaterialFieldRecord, SHAPES, ShapeParamRecord, ShapeRecord, ShapeType,
  VALUE_RULES, ValueRule, ValueRuleRecord, COLLISION_DEFAULTS, SOLVER_DEFAULTS, SUPPORTED_DIMS,
  WORLD_DEFAULTS, CollisionDefaults, SolverDefaults, SupportedDims, WorldDefaults, BodyDescriptor,
  BodyHandle, ColliderDescriptor, ColliderMassProperties, ContactEventThresholds, ColliderHandle,
  ColliderRecord, ChainCornerPolicy, ChainHandle, ChainRecord, HeightfieldHandle, HeightfieldMaterial,
  HeightfieldRecord, VoxelBlock, VoxelGridHandle, VoxelGridRecord, VoxelSettings, GroupMask,
  InteractionGroups, MaterialRules, ColliderStore, Aabb, BroadphaseState, ContactManifold,
  ContactPoint, RayHit, BodyEvent, PairEvent, ContactForceEvent, HitEvent, PhysicsEvent,
  BodySolverOptions, CachedImpulse, CachedManifold, ContactSimplex, ContactSimplexState, SolverState,
  TouchingPair, JointAxisControl, JointAxisControls, JointAxisMotor, JointDescriptor, JointHandle,
  JointRecord, PlanetaryRecord, ClutchRecord, TorqueConverterRecord, ShaftEngineRecord,
  ShaftGearboxRecord, JointStore, NumericInput, NumericOutput, BoxShape, RoundedBoxShape,
  RoundedRectangleShape, RoundedPolygonShape, RoundedCylinderShape, RoundedConeShape,
  RoundedTriangleShape, RoundedConvexPolyhedronShape, ConvexPolyhedronShape, CylinderShape, ConeShape,
  Segment2dShape, HalfSpaceShape, HalfSpace2dShape, TriangleShape, Capsule2dShape, CapsuleShape,
  CircleShape, PolygonShape, RectangleShape, ShapeDescriptor, SphereShape, BodyStore, World,
  WorldOptions
  ```


---

<a id="core-catalog-dependencies"></a>

## Core/catalog Dependencies

### `core/src/catalog/body-fields.ts` - Per-body state, as data. Each record is one struct-of-arrays column in the

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./freeze` | `deepFreeze` | Import |
| `./value-rules` | `ValueRule` | Import (type-only) |

**Exports:**
- Interfaces: `BodyFieldRecord`
- Types: `BodyFieldRole`, `PlanarView`, `BodyFieldName`, `DescriptorFieldName`
- Constants: `BODY_FIELDS`

---

### `core/src/catalog/body-types.ts` - The body types, as data. `step` and `addBody` read these flags; there is no

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./freeze` | `deepFreeze` | Import |

**Exports:**
- Interfaces: `BodyTypeRecord`
- Types: `BodyTypeName`
- Constants: `BODY_TYPES`

---

### `core/src/catalog/collision-cores.ts` - Collision cores, as data. Every shape is a convex core swept by a radius: a

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./freeze` | `deepFreeze` | Import |

**Exports:**
- Interfaces: `CollisionCoreRecord`
- Types: `CollisionCoreName`
- Constants: `COLLISION_CORES`

---

### `core/src/catalog/events.ts` - Event types, as data. `step` queues events in the world; `drainEvents`

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./freeze` | `deepFreeze` | Import |

**Exports:**
- Interfaces: `EventTypeRecord`
- Types: `EventTypeName`, `PairEventName`, `BodyEventName`
- Constants: `EVENT_TYPES`

---

### `core/src/catalog/freeze.ts` - freeze module

**Exports:**
- Functions: `deepFreeze`

---

### `core/src/catalog/integrators.ts` - The integrators PhysJS implements, as data. `@danielsimonjr/physjs` keys its

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./freeze` | `deepFreeze` | Import |

**Exports:**
- Interfaces: `IntegratorRecord`
- Types: `IntegratorName`
- Constants: `INTEGRATOR_CATALOG`

---

### `core/src/catalog/interaction.ts` - interaction module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./freeze` | `deepFreeze` | Import |

**Exports:**
- Constants: `ActiveCollisionTypes`, `ActiveHooks`, `SolverFlags`, `ActiveEvents`, `QueryFilterFlags`

---

### `core/src/catalog/joints.ts` - Joint types, as rows of constrained degrees of freedom. `linear` says what

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./freeze` | `deepFreeze` | Import |
| `./value-rules` | `ValueRule` | Import (type-only) |

**Exports:**
- Interfaces: `JointParamRecord`, `JointTypeRecord`
- Types: `JointAxis`, `LinearMode`, `AngularMode`, `JointTypeName`
- Constants: `JointAxesMask`, `JOINT_TYPES`

---

### `core/src/catalog/materials.ts` - Collider materials, as data. Each row is an optional `ColliderDescriptor`

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./freeze` | `deepFreeze` | Import |
| `./value-rules` | `ValueRule` | Import (type-only) |

**Exports:**
- Interfaces: `MaterialFieldRecord`
- Types: `CombineRule`, `MaterialFieldName`
- Constants: `COMBINE_RULES`, `MATERIAL_FIELDS`

---

### `core/src/catalog/shapes.ts` - Collision shapes, as data: one record per shape type with its parameter

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision-cores` | `CollisionCoreName` | Import (type-only) |
| `./freeze` | `deepFreeze` | Import |
| `./value-rules` | `ValueRule` | Import (type-only) |

**Exports:**
- Interfaces: `ShapeParamRecord`, `ShapeRecord`
- Types: `ShapeType`
- Constants: `SHAPES`

---

### `core/src/catalog/value-rules.ts` - The number rules that catalog fields and shape parameters name. One table, so

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./freeze` | `deepFreeze` | Import |

**Exports:**
- Interfaces: `ValueRuleRecord`
- Types: `ValueRule`
- Constants: `VALUE_RULES`

---

<a id="core-types-dependencies"></a>

## Core/types Dependencies

### `core/src/types/body.ts` - Body records. Field names follow fourJS's `RigidBodyDescriptor` so the fourJS

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../catalog/body-types` | `BodyTypeName` | Import (type-only) |
| `./numeric` | `NumericInput` | Import (type-only) |

**Exports:**
- Interfaces: `BodyDescriptor`
- Types: `BodyHandle`

---

### `core/src/types/collider.ts` - Two-way collision or solver filter. Each mask may be an unsigned 32-bit `number`

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../catalog/materials` | `CombineRule, MaterialFieldName` | Import (type-only) |
| `./numeric` | `NumericInput` | Import (type-only) |
| `./body` | `BodyHandle` | Import (type-only) |
| `./shape` | `ShapeDescriptor` | Import (type-only) |

**Exports:**
- Interfaces:

  ```text
  ChainRecord, InteractionGroups, ContactEventThresholds, ColliderMassProperties, ColliderDescriptor,
  HeightfieldRecord, VoxelGridRecord, VoxelBlock, ColliderRecord, ColliderStore
  ```

- Types:

  ```text
  ColliderHandle, ChainHandle, ChainCornerPolicy, GroupMask, MaterialRules, VoxelGridHandle,
  HeightfieldHandle, HeightfieldMaterial, VoxelSettings
  ```


---

### `core/src/types/collision.ts` - Collision results: contact manifolds from `findContacts`, ray hits from

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./body` | `BodyHandle` | Import (type-only) |
| `./collider` | `ColliderHandle` | Import (type-only) |

**Exports:**
- Interfaces: `Aabb`, `ContactPoint`, `ContactManifold`, `RayHit`, `BroadphaseState`

---

### `core/src/types/events.ts` - Type definitions (3 interfaces, 2 type aliases)

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../catalog/events` | `BodyEventName, PairEventName` | Import (type-only) |
| `./body` | `BodyHandle` | Import (type-only) |
| `./collider` | `ColliderHandle` | Import (type-only) |

**Exports:**
- Interfaces: `HitEvent`, `ContactForceEvent`, `BodyEvent`
- Types: `PairEvent`, `PhysicsEvent`

---

### `core/src/types/joint.ts` - Type definitions (10 interfaces, 2 type aliases)

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../catalog/joints` | `JointAxis, JointTypeName` | Import (type-only) |
| `./body` | `BodyHandle` | Import (type-only) |
| `./numeric` | `NumericInput` | Import (type-only) |

**Exports:**
- Interfaces:

  ```text
  JointAxisMotor, JointAxisControl, JointDescriptor, JointRecord, PlanetaryRecord, ClutchRecord,
  TorqueConverterRecord, ShaftEngineRecord, ShaftGearboxRecord, JointStore
  ```

- Types: `JointHandle`, `JointAxisControls`

---

### `core/src/types/numeric.ts` - Type definitions (1 interfaces, 1 type aliases)

**Exports:**
- Interfaces: `NumericOutput`
- Types: `NumericInput`

---

### `core/src/types/shape.ts` - Type definitions (21 interfaces, 1 type aliases)

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./numeric` | `NumericInput` | Import (type-only) |

**Exports:**
- Interfaces:

  ```text
  SphereShape, BoxShape, CapsuleShape, CircleShape, RectangleShape, Capsule2dShape, PolygonShape,
  ConvexPolyhedronShape, Segment2dShape, TriangleShape, RoundedBoxShape, RoundedRectangleShape,
  RoundedPolygonShape, RoundedCylinderShape, RoundedConeShape, RoundedTriangleShape,
  RoundedConvexPolyhedronShape, HalfSpaceShape, HalfSpace2dShape, CylinderShape, ConeShape
  ```

- Types: `ShapeDescriptor`

---

### `core/src/types/solver.ts` - Type definitions (6 interfaces, 1 type aliases)

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision` | `Aabb, ContactManifold` | Import (type-only) |
| `../config` | `SolverDefaults` | Import (type-only) |
| `./body` | `BodyHandle` | Import (type-only) |
| `./collider` | `ColliderHandle` | Import (type-only) |
| `./joint` | `JointHandle` | Import (type-only) |

**Exports:**
- Interfaces: `CachedImpulse`, `TouchingPair`, `CachedManifold`, `BodySolverOptions`, `ContactSimplexState`, `SolverState`
- Types: `ContactSimplex`

---

### `core/src/types/world.ts` - World records. A world is plain data: typed-array columns generated from

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./body` | `BodyHandle` | Import (type-only) |
| `../catalog/body-fields` | `BodyFieldName` | Import (type-only) |
| `../catalog/integrators` | `IntegratorName` | Import (type-only) |
| `../config` | `SupportedDims` | Import (type-only) |
| `./collider` | `ColliderMassProperties, ColliderStore` | Import (type-only) |
| `./collision` | `BroadphaseState` | Import (type-only) |
| `./events` | `PhysicsEvent` | Import (type-only) |
| `./joint` | `JointStore` | Import (type-only) |
| `./solver` | `SolverState` | Import (type-only) |
| `./numeric` | `NumericInput` | Import (type-only) |

**Exports:**
- Interfaces: `WorldOptions`, `BodyStore`, `World`

---

<a id="functions-dependencies"></a>

## Functions Dependencies

### `functions/bun-test-preload.ts` - Mirrors the build-time `define` from tsdown.config.ts for tests that import source.

**Node.js Built-in Dependencies:**
| Module | Import |
|--------|--------|
| `fs` | `readFileSync` |

---

### `functions/src/acquisition.ts` - Store all validated descriptor vectors as plain arrays for independent replay.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/vector` | `scale` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./instruments` | `captureDepth, createImu, readImu, scanLidar, scanRadar, DepthFrame, DepthOptions, ImuSample, InstrumentMount, LidarReturn, RadarOptions, RadarReturn, ScanFrame, ScanOptions` | Import |
| `./instrument-options` | `readDepthOptions, readScanOptions` | Import |
| `./navigation` | `validateGnssReference, readGnss, readMagnetometer, GnssReference, GnssSample, MagnetometerSample` | Import |
| `./geomagnetic` | `geomagneticField, readGeomagneticField, GeographicMagneticField` | Import |
| `./sensor-noise` | `channel, errors, Channel, SensorNoise` | Import |
| `./world/handles` | `requireSlot` | Import |
| `./world/snapshot` | `checksum, decodeEnvelope, encodeEnvelope` | Import |

**Exports:**
- Interfaces: `SensorManager`
- Types: `SensorDescriptor`, `SensorPacket`
- Functions: `createSensorManager`, `updateSensors`, `drainSensorPackets`, `getSensorStatus`, `snapshotSensors`, `restoreSensors`

---

### `functions/src/articulated-track.ts` - Construct a closed chain around the driven rear sprocket and free idler.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointAxesMask, BodyHandle, ColliderDescriptor, ColliderHandle, JointHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld, pointToWorld` | Import |
| `./collision/vector` | `add, cross, dot, length, scale, sub, unit` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./hydraulics` | `HydraulicAttachment` | Import (type-only) |
| `./dynamics/pending-loads` | `requireEnabledChassis` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointCoordinate, getJointAxisCoordinate, getJointReaction, getWheelState, replaceJoint` | Import |
| `./joints/pin-bushing` | `alignment, pinRates` | Import |
| `./soil` | `applySoil, Soil, SoilContact` | Import |
| `./world/validate` | `readValue` | Import |
| `./world/bodies` | `addBody, getAngularVelocity, getLinearVelocity` | Import |
| `./world/colliders` | `addColliders` | Import |
| `./world/handles` | `MAX_BODIES` | Import |
| `./world/snapshot` | `restore, snapshot` | Import |
| `./track-idler` | `idlerGeometry, mountTrackIdler, TrackIdler, TrackIdlerOptions` | Import |
| `./track-distance-idler` | `distanceIdlerGeometry, mountDistanceIdler, TrackDistanceIdler, TrackDistanceIdlerOptions` | Import |
| `./track-distance-idler` | `getTrackDistanceIdlerState, setTrackIdlerDistance, TrackDistanceIdler, TrackDistanceIdlerOptions, TrackDistanceIdlerState` | Re-export |
| `./track-route` | `trackOptions, trackRoute, RoutedTrackOptions` | Import |
| `./track-route` | `TrackRoute, RoutedTrackOptions` | Re-export (type-only) |
| `./track-band` | `bandGeometry, TrackBand, TrackBandOptions` | Import |
| `./track-arm` | `armGeometry, mountTrackArm, TrackArm, TrackArmOptions` | Import |
| `./track-idler` | `getTrackIdlerState, setTrackIdlerPreload, TrackIdler, TrackIdlerOptions, TrackIdlerState` | Re-export |
| `./track-band` | `TrackBand, TrackBandOptions` | Re-export (type-only) |
| `./track-arm` | `getTrackArmState, setTrackArmPreload, TrackArm, TrackArmOptions, TrackArmState` | Re-export |

**Exports:**
- Interfaces:

  ```text
  TrackSuspension, TrackBogieOptions, DoublePinTrackOptions, TrackPinBushingOptions,
  ArticulatedTrackOptions, TrackWheel, TrackBogie, ArticulatedTrack, TrackPinState, TrackPinPairState,
  ArticulatedTrackState, TrackBogieState, TrackSuspensionState, ArticulatedTrackSoilReaction
  ```

- Functions: `createArticulatedTrack`, `getArticulatedTrackState`, `trackBogieHydraulicAttachment`, `setTrackBogiePreload`, `getTrackBogieState`, `setTrackPreload`, `getTrackSuspensionState`, `applyArticulatedTrackSoil`
- Re-exports:

  ```text
  getTrackDistanceIdlerState, setTrackIdlerDistance, TrackDistanceIdler, TrackDistanceIdlerOptions,
  TrackDistanceIdlerState, TrackRoute, RoutedTrackOptions, getTrackIdlerState, setTrackIdlerPreload,
  TrackIdler, TrackIdlerOptions, TrackIdlerState, TrackBand, TrackBandOptions, getTrackArmState,
  setTrackArmPreload, TrackArm, TrackArmOptions, TrackArmState
  ```


---

### `functions/src/box-awake.ts` - box-awake module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-sensors` | `BoxSweepState` | Import (type-only) |
| `./dynamics/sleep` | `isSleeping` | Import |
| `./world/bodies` | `getBodyType, hasBody, isBodyEnabled` | Import |

**Exports:**
- Classes: `AwakeOrder`

---

### `functions/src/box-axis-impulse.ts` - box-axis-impulse module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-joint-image` | `BoxJointState` | Import (type-only) |
| `./collision/pose` | `bodyPose, pointToWorld` | Import |
| `./collision/vector` | `add, cross, dot, scale, sub, unit` | Import |
| `./dynamics/solver` | `tangents, JointResponse, Row` | Import |
| `./joints/coordinates` | `rotate, rotationError` | Import |

**Exports:**
- Interfaces: `AxisPass`, `AxisResponse`
- Types: `AxisImpulses`
- Functions: `hasAxis`, `checkedAxis`, `bearingTorque`, `bearingBasis`, `axisReaction`, `seedAxis`, `rememberAxis`
- Constants: `axisPass`

---

### `functions/src/box-body-query.ts` - box-body-query module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, ColliderRecord, NumericInput, ShapeDescriptor, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-filters` | `boxQueryFilter, BoxQueryFilter` | Import |
| `./box-mass` | `massPose, BoxBodyFrame` | Import |
| `./box-proxy` | `cloud` | Import |
| `./box-scene` | `BoxHitIdentity, BoxQueryBindings, boxHitIdentity` | Import (type-only) |
| `./collision/local-ray` | `normalizeRay, rayOnPose` | Import |
| `./collision/narrowphase` | `proximity` | Import |
| `./collision/pose` | `composeColliderPose, directionToLocal, directionToWorld, makePose` | Import |
| `./collision/proxy` | `shapeProxy` | Import |
| `./collision/shapes` | `validateShape` | Import |
| `./collision/sweep` | `sweepProxy` | Import |
| `./collision/sweep-target` | `BOX_LINEAR_SLOP` | Import |
| `./collision/vector` | `add, cross, length, neg, scale, sub, unit, Vec` | Import |
| `./world/colliders` | `copyShape, requireWorldShape` | Import |
| `./world/handles` | `requireSlot` | Import |
| `./world/planar` | `readWorldVector, readWorldRotation` | Import |

**Exports:**
- Interfaces: `BoxBodyTransform`, `BoxShapeProxy`, `BoxBodyOptions`, `BoxBodyCastOptions`, `BoxBodyMoverOptions`, `BoxBodyHit`, `BoxBodyPlane`
- Types: `BoxQueryShape`, `BoxBodyQueries`
- Functions: `checkQueryFrame`, `boxBodyQueries`

---

### `functions/src/box-chain-recycling.ts` - box-chain-recycling module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `CachedManifold, ColliderHandle, ContactManifold, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, Pose` | Import |
| `./collision/vector` | `dot, sub, Vec` | Import |
| `./box-material` | `BoxSurface, BoxMixCallback` | Import (type-only) |
| `./dynamics/solver` | `ContactMaterial` | Import (type-only) |
| `./world/bodies` | `getBodyType` | Import |

**Exports:**
- Types: `ChainPair`, `EmptyChainPose`, `ChainSupport`
- Functions: `chainSupport`, `emptyChainPoseAt`, `currentChainPose`, `withinEmptyTolerance`, `hasNeighborSupport`, `orderChainClip`, `planarMixer`, `updateChainOrder`

---

### `functions/src/box-chain-slots.ts` - box-chain-slots module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ChainHandle, ColliderHandle, World` |

**Exports:**
- Classes: `PlanarShapePool`
- Interfaces: `BoxShapeSlots`
- Functions: `initialShapeSlots`

---

### `functions/src/box-contact-events.ts` - An enclosing rotated box can keep round objects paired for too long.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `Aabb, BodyHandle, ColliderHandle, ContactManifold, ColliderRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./dynamics/box-topology` | `bodyPairKey` | Import |
| `./collision/half-space` | `isHalfSpace` | Import |
| `./collision/broadphase` | `eligiblePair, groupsMatch` | Import |
| `./collision/contacts` | `colliderProxy` | Import |
| `./collision/dynamic-tree` | `aabbOverlap, createDynamicTree` | Import |
| `./dynamics/solver` | `pairKey` | Import |
| `./world/handles` | `activeCollider` | Import |
| `./world/bodies` | `getBodyType` | Import |
| `./box-proxies` | `boxPadding, containsBox` | Import |
| `./box-filters` | `boxContactFilter, BoxCustomFilter, BoxShapeFilter` | Import |
| `./box-discovery` | `SpatialDiscovery` | Import (type-only) |
| `./box-round-recycling` | `roundPair, checkedEmptyRoundPose, EmptyRoundPose` | Import |
| `./box-chain-recycling` | `chainSupport, EmptyChainPose` | Import |
| `./box-recycle` | `BoxSeparation, checkedContactMaterial, BoxContactMaterial` | Import |
| `./box-material` | `BoxSurface` | Import (type-only) |

**Exports:**
- Classes: `BoxContactEvents`
- Interfaces: `BoxContactState`
- Functions: `compoundEventBounds`, `orderedContacts`

---

### `functions/src/box-contacts.ts` - A recycled manifold keeps its original world-axis anchor offsets. Use

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, CachedImpulse, ColliderHandle, TouchingPair, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-round-recycling` | `roundPair, emptyRoundPoseAt` | Import |
| `./box-chain-recycling` | `chainSupport, emptyChainPoseAt` | Import |
| `./box-recycle` | `seedBoxManifold, checkedContactMaterial` | Import |
| `./box-patch` | `meshRestOffset` | Import |
| `./box-contact-events` | `BoxContactState` | Import (type-only) |
| `./box-mass` | `BoxBodyFrame` | Import (type-only) |
| `./box-snapshot` | `Image` | Import (type-only) |
| `./collision/contacts` | `findContacts` | Import |
| `./collision/pose` | `bodyPose, directionToLocal, directionToWorld, makePose, pointToWorld` | Import |
| `./collision/vector` | `add, dot, length, scale, sub` | Import |
| `./dynamics/box-topology` | `overflow` | Import |
| `./dynamics/solver` | `pairKey, tangents` | Import |

**Exports:**
- Types: `ContactParts`
- Functions: `restoreContacts`

---

### `functions/src/box-continuous.ts` - The native TOI routines target max(slop, rA + rB - slop) between

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionLog, quaternionMultiply, quaternionNormalize, quaternionSlerp` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `SOLVER_DEFAULTS` |
| `@danielsimonjr/physjs-core` | `Aabb, BodyHandle, ColliderHandle, ColliderRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-toi` | `refineBoxImpact` | Import |
| `./box-contact-events` | `compoundEventBounds` | Import |
| `./box-proxy-tree` | `union` | Import |
| `./box-discovery` | `SpatialDiscovery` | Import (type-only) |
| `./box-events` | `BoxEvents` | Import (type-only) |
| `./box-safety` | `boxExtents, BoxExtent` | Import |
| `./box-filters` | `boxContactFilter, BoxShapeFilter` | Import (type-only) |
| `./world/continuous` | `continuousImpact, ContinuousOptions` | Import |
| `./world/handles` | `activeCollider, requireSlot` | Import |
| `./world/bodies` | `getAngularVelocity, getBodyType, getLinearVelocity` | Import |
| `./world/storage` | `writeColumn` | Import |
| `./collision/query-bvh` | `markQueryBodyDirty` | Import |
| `./collision/contact-simplex` | `SweepPass` | Import (type-only) |
| `./collision/simplex-cache` | `SimplexWork` | Import (type-only) |
| `./collision/dynamic-tree` | `createDynamicTree` | Import |
| `./collision/broadphase` | `eligiblePair, colliderAabb, groupsMatch` | Import |
| `./collision/pose` | `bodyPose, colliderPose, pointToLocal, pointToWorld, Pose` | Import |
| `./collision/half-space` | `isHalfSpace` | Import |
| `./collision/vector` | `add, length, sub, scale, neg, cross, unit, dot` | Import |
| `./collision/sweep-target` | `BOX_LINEAR_SLOP, sweepTarget` | Import |
| `./collision/rotation-curve` | `rotationCurve, RotationCurve` | Import |
| `./collision/rigid-sweep` | `blendMotion, rigidMotion, motionBounds, rigidSweep, Motion` | Import |
| `./collision/surface-contact` | `contactFaces, acceptSurfaceContact` | Import |
| `./collision/triangle-edges` | `TriangleEdgePass` | Import (type-only) |

**Exports:**
- Interfaces: `SweepCallbacks`
- Functions: `deferredSweeps`

---

### `functions/src/box-discovery.ts` - box-discovery module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `Aabb, BodyHandle, ColliderHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/dynamic-tree` | `createDynamicTree` | Import |
| `./box-contact-events` | `compoundEventBounds` | Import |
| `./box-proxies` | `boxPadding, containsBox, BoxProxyState` | Import |
| `./box-proxy-tree` | `ProxyTree, Discovery` | Import |
| `./box-filters` | `BoxShapeFilter` | Import (type-only) |
| `./box-snapshot` | `Image` | Import (type-only) |
| `./box-awake` | `AwakeOrder` | Import (type-only) |
| `./collision/pose` | `makePose, pointToLocal` | Import |
| `./box-mass` | `getBoxBodyPose` | Import |
| `./box-sensor-geometry` | `SensorGeometry` | Import (type-only) |
| `./world/bodies` | `getBodyType, isBodyEnabled` | Import |

**Exports:**
- Classes: `SpatialDiscovery`
- Functions: `readPlanarDiscovery`, `readDiscovery`, `spatialSensorBounds`

---

### `functions/src/box-drive-impulse.ts` - box-drive-impulse module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-axis-impulse` | `bearingBasis, bearingTorque, AxisPass` | Import |
| `./collision/pose` | `bodyPose` | Import |
| `./collision/vector` | `add, cross, dot, scale, sub, unit` | Import |
| `./dynamics/solver` | `applyImpulse, makeRow, JointResponse, Row` | Import |
| `./joints/coordinates` | `rotate, sphereCoordinates, wheelCoordinates` | Import |

**Exports:**
- Interfaces: `DriveResponse`
- Types: `DrivePass`
- Functions:

  ```text
  reportAxes, reportedTorque, driveSize, checkedDrive, editDrive, driveReaction, replayExtraSpin,
  seedDrive, rememberDrive
  ```

- Constants: `drivePass`

---

### `functions/src/box-events.ts` - box-events module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, ContactManifold, PairEvent, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./dynamics/box-spatial` | `admitSpatial` | Import |
| `./dynamics/solver` | `pairKey, StepHooks, ContactMaterial` | Import |
| `./box-chain-recycling` | `planarMixer` | Import (type-only) |
| `./box-contact-events` | `BoxContactEvents` | Import (type-only) |
| `./collision/contacts` | `colliderProxy` | Import |
| `./collision/narrowphase` | `proximity` | Import |
| `./collision/broadphase` | `aabbOverlap, contactAabb` | Import |
| `./world/handles` | `activeCollider` | Import |
| `./world/observations` | `querySensorOverlaps` | Import |

**Exports:**
- Classes: `BoxEvents`
- Interfaces: `BoxSubscriptions`

---

### `functions/src/box-filters.ts` - Local bounds belong to the checkpoint. Keep their arrays out of host callbacks.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `Aabb, BodyHandle, ColliderHandle, ColliderRecord, ContactManifold, InteractionGroups, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/queries` | `QueryFilter` | Import (type-only) |
| `./collision/broadphase` | `groupsEqual` | Import |
| `./world/colliders` | `setCollisionGroups` | Import |
| `./box-recording` | `Payload` | Import (type-only) |

**Exports:**
- Interfaces: `BoxQueryFilter`, `BoxShapeFilter`, `BoxFilterShape`
- Types: `BoxCustomFilter`
- Functions:

  ```text
  readBoxFilter, projected, checkedBoxShape, bindBoxFilters, ordinary, refreshBoxProxy,
  boxContactFilter, boxParentFilter, boxQueryFilter
  ```


---

### `functions/src/box-geometry.ts` - Magic versions and field offsets in b3HullData, b3MeshData and b3HeightFieldData.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionNormalize, quaternionRotate, massProperties, MassPropertyShape` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `Aabb, ColliderDescriptor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/terrain` | `chain2d, triangleMesh` | Import |
| `./box-host-edits` | `BoxHostPosition` | Import (type-only) |
| `./box-filters` | `BoxShapeFilter` | Import (type-only) |
| `./box-material` | `boxSurface, withUnusedSlotZero, NativeMaterial, BoxSurface` | Import |
| `./collision/shapes` | `roundedPolygon` | Import |

**Exports:**
- Interfaces: `BoxQueryTag`, `BoxSensorGeometry`
- Types: `BoxGeometryEdit`
- Functions: `boxRegistry`, `boxPartFilters`, `boxGeometry`, `readBoxGeometryEdit`

---

### `functions/src/box-hits.ts` - Shape registration determines which endpoint supplies the reference geometry.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, ColliderRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-contact-events` | `BoxContactEvents` | Import (type-only) |
| `./box-filters` | `BoxShapeFilter` | Import (type-only) |
| `./box-material` | `BoxSurface` | Import (type-only) |
| `./collision/vector` | `add, scale, sub, Vec` | Import |
| `./dynamics/solver` | `pairKey, SolverBatch` | Import |
| `./world/bodies` | `getBodyType` | Import |

**Exports:**
- Classes: `BoxHits`
- Interfaces: `BoxContactEndpoints`, `BoxHitEvent`
- Functions: `boxContactEndpoints`

---

### `functions/src/box-host-edits.ts` - box-host-edits module

**Exports:**
- Interfaces: `BoxHostPosition`
- Functions: `boxHostEdits`

---

### `functions/src/box-inertia.ts` - box-inertia module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `mat3MulVec` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose` | Import |
| `./collision/vector` | `cross, sub` | Import |
| `./dynamics/actions` | `applyImpulse` | Import |
| `./dynamics/sample` | `worldInverseInertia` | Import |
| `./dynamics/sleep` | `isSleeping` | Import |
| `./world/bodies` | `getBodyType, isBodyEnabled` | Import |
| `./world/handles` | `requireSlot` | Import |
| `./world/mobility` | `constrainVelocity` | Import |

**Exports:**
- Classes: `BoxInertia`
- Functions: `currentBoxInertia`, `hasPendingInertia`

---

### `functions/src/box-islands.ts` - box-islands module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, World` |
| `@danielsimonjr/physjs-core` | `SOLVER_DEFAULTS` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-awake` | `AwakeOrder` | Import (type-only) |
| `./dynamics/box-topology` | `orderedBoxJoints` | Import |
| `./box-contact-events` | `BoxContactEvents, BoxContactState` | Import (type-only) |
| `./dynamics/solver` | `pairKey` | Import |
| `./box-mass` | `getBoxBodyPose, BoxBodyFrame` | Import |
| `./box-sleep-motion` | `BoxSleepMotion` | Import |
| `./collision/pose` | `bodyPose, Pose` | Import |
| `./dynamics/sleep` | `isSleeping, wakeBody` | Import |
| `./world/bodies` | `getBodyType, getLinearVelocity, getAngularVelocity, isBodyEnabled` | Import |
| `./world/body-solver` | `getBodySolverOptions` | Import |
| `./world/mobility` | `sleepBody` | Import |
| `./world/events` | `emit` | Import |
| `./world/handles` | `requireSlot` | Import |

**Exports:**
- Classes: `BoxIslands`
- Interfaces: `BoxIslandState`, `BoxBodyEvent`, `BoxSleepEvent`

---

### `functions/src/box-joint-image.ts` - Indexed by the native joint type. Local frames precede these fields. Offsets

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, JointHandle` |

**Exports:**
- Classes: `JointImageReader`
- Interfaces: `BoxJointSettings`, `BoxJointState`
- Functions: `jointImage`

---

### `functions/src/box-joint-readback.ts` - box-joint-readback module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-axis-impulse` | `axisReaction` | Import |
| `./box-drive-impulse` | `reportAxes, reportedTorque` | Import |
| `./box-joint-image` | `BoxJointState` | Import (type-only) |
| `./collision/pose` | `bodyPose` | Import |
| `./collision/vector` | `add, cross, dot, length, scale, sub` | Import |
| `./joints/coordinates` | `rotate` | Import |

**Exports:**
- Functions: `checkedReading`, `planarReaction`, `checkedFrames`, `nativeReaction`

---

### `functions/src/box-joints.ts` - Creation opcode -> native type and first type-specific setter. The

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionFromAxisAngle, quaternionMultiply, quaternionNormalize, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, JointDescriptor, JointHandle, JointRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./dynamics/box-topology` | `overflow` | Import |
| `./collision/pose` | `bodyPose, pointToWorld` | Import |
| `./box-mass` | `localFrame, BoxBodyFrame` | Import |
| `./box-islands` | `BoxIslands` | Import (type-only) |
| `./joints/joints` | `buildJointRecord, getJoint, removeJoint, replaceJoint, unlinkJoint` | Import |
| `./box-axis-impulse` | `axisPass, axisReaction, checkedAxis, hasAxis, AxisImpulses, AxisResponse` | Import |
| `./box-drive-impulse` | `checkedDrive, drivePass, driveReaction, driveSize, editDrive, DriveResponse` | Import |
| `./joints/weld-pass` | `weldPass, WeldResponse` | Import |
| `./dynamics/box-planar` | `box2DJointEvents, box3DJointEvents` | Import |
| `./dynamics/sleep` | `isSleeping` | Import |
| `./world/bodies` | `getBodyType, isBodyEnabled` | Import |
| `./box-joint-readback` | `checkedFrames, checkedReading, nativeReaction, planarReaction` | Import |
| `./box-joint-image` | `JointImageReader, BoxJointSettings, BoxJointState` | Import |

**Exports:**
- Classes: `BoxJoints`

---

### `functions/src/box-mass.ts` - Box3D makes the inverse of a rank-deficient local tensor entirely zero.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `eigSym3, mat3ToQuat, quaternionConjugate, quaternionMultiply, quaternionNormalize, quaternionRotate, quaternionToRotationMatrix` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, BodyTypeName, ColliderDescriptor, ColliderHandle, ColliderRecord, World` |
| `@danielsimonjr/physjs-core` | `BODY_FIELDS` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-inertia` | `BoxInertia` | Import |
| `./dynamics/box-topology` | `dropBoxProxies` | Import |
| `./collision/vector` | `add, sub` | Import |
| `./collision/query-bvh` | `markQueryBodyDirty` | Import |
| `./world/handles` | `packHandle` | Import |
| `./world/planar` | `readWorldValue` | Import |
| `./world/validate` | `readValue` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./world/bodies` | `getBodyType, getPosition, getRotation, setPosition, setRotation, setLinearVelocity, refreshDerived, writeMassProperties` | Import |
| `./world/colliders` | `addColliders, clearBodyImpulses, principalCompound, recomputeMass, reframeBoxColliders, setColliderShapes, setDensity` | Import |
| `./world/chains` | `getBodyChains, getChain, setChainVertices` | Import |
| `./world/handles` | `requireSlot` | Import |
| `./world/storage` | `writeColumn` | Import |
| `./world/mobility` | `setBodyType, setGravityScale` | Import |

**Exports:**
- Classes: `BoxMass`
- Interfaces: `BoxBodyFrame`
- Functions: `nativeMass`, `massPose`, `moveSleepingBody`, `getBoxBodyPose`, `localFrame`, `localGeometry`, `chainTranslation`, `boxGravity`

---

### `functions/src/box-material.ts` - box-material module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, ContactManifold, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-host-edits` | `boxHostEdits, BoxHostPosition` | Import |
| `./box-filters` | `BoxShapeFilter` | Import (type-only) |
| `./world/colliders` | `readMaterial, setColliderMaterial` | Import |
| `./collision/vector` | `sub` | Import |
| `./dynamics/solver` | `ContactMaterial` | Import (type-only) |
| `./box-mass` | `getBoxBodyPose, BoxBodyFrame` | Import |

**Exports:**
- Interfaces: `BoxSurface`, `NativeMaterial`, `BoxMaterialEdit`
- Types: `BoxMixCallback`
- Functions: `coefficients`, `boxSurface`, `withUnusedSlotZero`, `bindSurfaces`, `boxMixer`, `boxMaterialEdits`, `replacementMaterials`

---

### `functions/src/box-mesh-edges.ts` - Reconstructed triangle endpoints can differ slightly because their

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-patch` | `Face` | Import (type-only) |
| `./collision/pose` | `colliderPose, pointToWorld` | Import |
| `./collision/vector` | `add, cross, dot, length, scale, sub, unit, Vec` | Import |

**Exports:**
- Functions: `activeFaces`

---

### `functions/src/box-patch.ts` - Transport an entire Box3D footprint while the solid moves less than the

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `convexHull3D, quaternionConjugate, quaternionMultiply, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `SOLVER_DEFAULTS, VALUE_RULES, BodyHandle, BoxShape, CachedImpulse, ColliderRecord, ColliderHandle, ContactManifold, ContactPoint, ConvexPolyhedronShape, RoundedBoxShape, RoundedConvexPolyhedronShape, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-recycle` | `checkedContactMaterial, BoxSeparation` | Import |
| `./box-contact-events` | `orderedContacts` | Import |
| `./box-mesh-edges` | `activeFaces` | Import |
| `./collision/recycle` | `getContactRecycleDistance` | Import |
| `./world/bodies` | `getBodyType` | Import |
| `./collision/narrowphase` | `clip` | Import |
| `./collision/pose` | `bodyPose, colliderPose, directionToWorld, directionToLocal, pointToWorld, pointToLocal` | Import |
| `./collision/vector` | `add, cross, dot, length, scale, sub, unit, Vec` | Import |
| `./dynamics/solver` | `pairKey, allocatedContacts, conveyor, deferRollingResistance, retainedContactAnchor, retainedContactPatch, mixContactPatches, StepHooks, material, tangents, ContactMaterial` | Import |
| `./dynamics/box-settings` | `ordered, spatial, validateSpatial` | Import |
| `./dynamics/box-spatial` | `admitSpatial` | Import |
| `./dynamics/contact-response` | `validateResponse` | Import |
| `./box-filters` | `BoxShapeFilter` | Import (type-only) |
| `./box-material` | `BoxSurface, BoxMixCallback` | Import (type-only) |

**Exports:**
- Interfaces: `Face`, `Box3DContactOptions`
- Types: `Box3DMixCallback`
- Functions: `meshCallbacks`, `boxPatchMixer`, `box3DContactHooks`
- Constants: `meshRestOffset`

---

### `functions/src/box-proxies.ts` - box-proxies module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `Aabb, ColliderHandle, ColliderRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/broadphase` | `colliderAabb` | Import |
| `./collision/dynamic-tree` | `aabbOverlap` | Import |
| `./world/bodies` | `getBodyType, isBodyEnabled` | Import |
| `./box-discovery` | `SpatialDiscovery` | Import (type-only) |
| `./box-sensors` | `BoxSweepState` | Import (type-only) |
| `./box-filters` | `BoxShapeFilter` | Import (type-only) |

**Exports:**
- Interfaces: `BoxProxy`, `BoxProxyState`
- Functions: `boxPadding`, `containsBox`, `proxyDiscovery`

---

### `functions/src/box-proxy-tree.ts` - Round the comparisons to the single precision used in these recordings.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `Aabb, ColliderHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/dynamic-tree` | `aabbOverlap` | Import |

**Exports:**
- Classes: `ProxyTree`
- Types: `Discovery`
- Functions: `union`

---

### `functions/src/box-proxy.ts` - Proxies may be unordered, flat or of zero radius. No solid mass or centering is required.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/proxy` | `Proxy` | Import (type-only) |
| `./collision/vector` | `add, dot, scale` | Import |

**Exports:**
- Functions: `cloud`

---

### `functions/src/box-queries.ts` - box-queries module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `convexHull2D` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderHandle, InteractionGroups, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-filters` | `boxQueryFilter, projected, BoxQueryFilter, BoxShapeFilter` | Import |
| `./box-material` | `BoxSurface` | Import (type-only) |
| `./box-scene` | `boxHitIdentity, firstBoxHits, BoxHitIdentity` | Import |
| `./box-geometry` | `BoxQueryTag` | Import (type-only) |
| `./box-recording` | `Payload` | Import (type-only) |
| `./collision/chain` | `acceptChainContact` | Import |
| `./collision/contacts` | `colliderProxy` | Import |
| `./box-proxy` | `cloud` | Import |
| `./collision/queries` | `queryAabb, raycastAll` | Import |
| `./collision/sweep` | `sweepProxy` | Import |
| `./collision/sweep-target` | `BOX_LINEAR_SLOP` | Import |
| `./collision/vector` | `add, neg, scale, sub` | Import |

**Exports:**
- Interfaces: `BoxQuery`
- Functions: `queryKind`, `readBoxQuery`

---

### `functions/src/box-recording.ts` - Shared binary readers for the embedded snapshot. Not part of the public barrel.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `SOLVER_DEFAULTS` |
| `@danielsimonjr/physjs-core` | `BodyHandle, ChainHandle, ChainCornerPolicy, ColliderHandle, ContactManifold, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-chain-recycling` | `planarMixer` | Import |
| `./box-sensors` | `OrderedSensors, sweepDiscovery, BoxSweepState, BoxSensorState, BoxSensorEvent` | Import |
| `./box-host-edits` | `boxHostEdits` | Import |
| `./box-chain-slots` | `PlanarShapePool, BoxShapeSlots` | Import |
| `./box-discovery` | `SpatialDiscovery` | Import |
| `./dynamics/box-topology` | `dropBoxProxies` | Import |
| `./box-awake` | `AwakeOrder` | Import |
| `./box-islands` | `BoxIslands, BoxBodyEvent, BoxSleepEvent` | Import |
| `./box-proxies` | `proxyDiscovery, BoxProxyState` | Import |
| `./box-proxies` | `BoxProxy, BoxProxyState` | Re-export (type-only) |
| `./box-patch` | `boxPatchMixer, meshCallbacks` | Import |
| `./dynamics/solver` | `allocatedContacts, recordBoxImpulses, SolverBatch, normalizedRotation, cachedConstraintInertia, mixContactPatches` | Import |
| `./world/body-solver` | `getBodySolverOptions, setBodySolverOptions` | Import |
| `./box-world` | `BoxWorldControl, BoxWorldSettings` | Import |
| `./box-wind` | `applyBoxWind` | Import |
| `./box-safety` | `boxSweeps, wakeTouching` | Import |
| `./box-filters` | `boxContactFilter, boxParentFilter, bindBoxFilters, readBoxFilter, refreshBoxProxy, projected, BoxShapeFilter, BoxCustomFilter` | Import |
| `./box-contact-events` | `orderedContacts, BoxContactEvents, BoxContactState` | Import |
| `./box-hits` | `BoxHits, BoxHitEvent` | Import |
| `./box-transitions` | `BoxTransitions, BoxContactEvent` | Import |
| `./box-events` | `BoxEvents, BoxSubscriptions` | Import |
| `./collision/contact-simplex` | `sweepPass, SweepPass` | Import |
| `./box-continuous` | `deferredSweeps, SweepCallbacks` | Import |
| `./world/continuous` | `stepSelected, ContinuousImpact, ContinuousOptions` | Import |
| `./dynamics/sleep` | `wakeSlot` | Import |
| `./world/chains` | `addChain, getChainSegments, hasChain, removeChain, setChainMaterial` | Import |
| `./collision/recycle` | `setBodyContactRecycling, changeBodyRecycling, setContactRecycleDistance` | Import |
| `./diagnostics` | `createRecording, recordFrame` | Import |
| `./dynamics/actions` | `applyAngularImpulse, applyForceAtPoint` | Import |
| `./dynamics/loads` | `applyForce, applyTorque` | Import |
| `./dynamics/sleep` | `isSleeping, wakeBody` | Import |
| `./world/bodies` | `addBody, getBodyType, getPosition, getRotation, isBodyEnabled, removeBody, changeBodyEnabled, setAngularVelocity, setLinearVelocity, setPosition, setRotation` | Import |
| `./world/colliders` | `addColliders, removeColliders, setColliderShapes, setColliderEventThresholds, setColliderMaterial, setCollisionGroups` | Import |
| `./box-geometry` | `boxGeometry, readBoxGeometryEdit, BoxGeometryEdit, boxPartFilters, boxRegistry, BoxSensorGeometry, BoxQueryTag` | Import |
| `./box-queries` | `queryKind, readBoxQuery, BoxQuery` | Import |
| `./box-joint-image` | `BoxJointState` | Import (type-only) |
| `./box-material` | `bindSurfaces, withUnusedSlotZero, boxSurface, boxMixer, boxMaterialEdits, replacementMaterials, BoxMaterialEdit, coefficients, BoxSurface, BoxMixCallback` | Import |
| `./box-mass` | `BoxMass, chainTranslation, massPose, moveSleepingBody, localGeometry, BoxBodyFrame` | Import |
| `./box-joints` | `BoxJoints` | Import |
| `./world/handles` | `requireSlot` | Import |
| `./world/mobility` | `getAxisLocks, installAxisLocks, setDamping, setGravity, sleepBody` | Import |
| `./world/step` | `refreshBoxContacts, step` | Import |

**Exports:**
- Interfaces: `BoxContinuousImpact`, `BoxContactImpulse`, `BoxReplayOptions`
- Functions:

  ```text
  inspectBoxRecording, checkBoxCorners, checkBoxContactSubscriptions, checkContactCallbacks,
  checkBoxRecycling, checkSensorTiming, checkSensorMissReplay, checkSweepOrder, checkBoxOrder,
  checkBoxWeldSolver, replayBoxCommands
  ```

- Re-exports: `BoxProxy`, `BoxProxyState`

---

### `functions/src/box-recycle.ts` - b2CollideTask and b3CollideTask in physics_world.c bound the swept

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionMultiply, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `SOLVER_DEFAULTS, BodyHandle, CachedImpulse, ColliderHandle, CachedManifold, ColliderRecord, ContactManifold, TouchingPair, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, colliderPose, directionToWorld, Pose` | Import |
| `./box-chain-recycling` | `chainSupport, orderChainClip, updateChainOrder, currentChainPose, withinEmptyTolerance, hasNeighborSupport, EmptyChainPose, ChainPair, ChainSupport` | Import |
| `./box-round-recycling` | `currentRoundPose, withinRoundTolerance, EmptyRoundPose` | Import |
| `./dynamics/box-spatial` | `admitSpatial` | Import |
| `./collision/contacts` | `testContact` | Import |
| `./dynamics/box-topology` | `overflow` | Import |
| `./world/bodies` | `getBodyType` | Import |
| `./collision/recycle` | `getContactRecycleDistance` | Import |
| `./collision/vector` | `add, dot, length, scale, sub, Vec` | Import |
| `./dynamics/solver` | `pairKey, material, retainedContactAnchor, sameCircleFeature, ContactMaterial` | Import |

**Exports:**
- Classes: `BoxSeparation`
- Interfaces: `BoxContactMaterial`
- Functions: `seedBoxManifold`, `checkedContactMaterial`

---

### `functions/src/box-round-recycling.ts` - box-round-recycling module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, Pose` | Import |
| `./collision/vector` | `sub, Vec` | Import |

**Exports:**
- Types: `EmptyRoundPose`
- Functions: `roundPair`, `checkedEmptyRoundPose`, `emptyRoundPoseAt`, `currentRoundPose`, `withinRoundTolerance`

---

### `functions/src/box-safety.ts` - box-safety module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `massProperties` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, ContactManifold, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/shape-kernels` | `kernelOf` | Import |
| `./collision/contacts` | `colliderProxy, findContacts` | Import |
| `./collision/hull` | `hullInnerRadius` | Import |
| `./collision/pose` | `bodyPose, pointToWorld` | Import |
| `./collision/rigid-sweep` | `Motion` | Import (type-only) |
| `./collision/vector` | `cross, length, sub` | Import |
| `./dynamics/sleep` | `wakeBody` | Import |
| `./world/bodies` | `getBodyType` | Import |
| `./world/handles` | `activeCollider` | Import |

**Exports:**
- Interfaces: `BoxExtent`
- Functions: `wakeTouching`, `boxExtents`, `boxSweeps`

---

### `functions/src/box-scene.ts` - box-scene module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, NumericInput, ShapeDescriptor, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-filters` | `checkedBoxShape, boxQueryFilter, BoxShapeFilter, BoxQueryFilter` | Import |
| `./box-material` | `BoxSurface` | Import (type-only) |
| `./collision/query-index` | `queryCapture, QueryIndex` | Import |
| `./world/handles` | `requireSlot` | Import |
| `./box-body-query` | `checkQueryFrame, boxBodyQueries, BoxBodyTransform` | Import |
| `./box-mass` | `BoxBodyFrame` | Import (type-only) |
| `./collision/queries` | `raycastAll, shapeCastAll, visitAabb, visitOverlaps, visitPointHits, QueryFilter, RayOptions, CastOptions, SceneRayHit, ShapeCastHit, OverlapVisitor` | Import |
| `./collision/sweep-target` | `BOX_LINEAR_SLOP` | Import |

**Exports:**
- Interfaces: `BoxQueryBindings`, `BoxHitIdentity`, `BoxOverlapHit`, `BoxSceneOptions`
- Types: `BoxRayHit`, `BoxShapeHit`, `BoxRayOptions`, `BoxCastOptions`, `BoxSceneQueries`, `BoxQueryIndex`
- Functions: `boxHitIdentity`, `firstBoxHits`, `boxSceneQueries`, `createBoxQueryIndex`

---

### `functions/src/box-sensor-geometry.ts` - Rebuild the distance proxy in the authored local frame, including an

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, ColliderRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-filters` | `BoxShapeFilter` | Import (type-only) |
| `./box-mass` | `getBoxBodyPose, BoxBodyFrame` | Import |
| `./box-material` | `BoxSurface` | Import (type-only) |
| `./collision/broadphase` | `aabbOverlap, contactAabb` | Import |
| `./collision/contacts` | `colliderProxy` | Import |
| `./collision/narrowphase` | `proximity` | Import |
| `./collision/planar` | `planarCores` | Import |
| `./collision/pose` | `bodyPose, colliderPose, composeColliderPose, directionToLocal, directionToWorld, makePose, Pose` | Import |
| `./collision/proxy` | `shapeProxy, Proxy` | Import |
| `./collision/sweep-target` | `BOX_LINEAR_SLOP` | Import |
| `./collision/vector` | `AXES, add, cross, dot, neg, scale, sub, Vec` | Import |

**Exports:**
- Interfaces: `SensorGeometry`
- Functions: `boxSensorOverlap`

---

### `functions/src/box-sensors.ts` - box-sensors module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `Aabb, BodyHandle, ColliderHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-chain-slots` | `BoxShapeSlots` | Import (type-only) |
| `./box-sensor-geometry` | `boxSensorOverlap, SensorGeometry` | Import |
| `./box-discovery` | `SpatialDiscovery` | Import (type-only) |
| `./box-filters` | `boxContactFilter` | Import (type-only) |
| `./collision/sweep-target` | `BOX_LINEAR_SLOP` | Import |
| `./world/handles` | `activeCollider` | Import |
| `./collision/contacts` | `colliderProxy` | Import |
| `./collision/narrowphase` | `proximity` | Import |
| `./collision/broadphase` | `aabbOverlap, contactAabb` | Import |
| `./box-islands` | `BoxIslandState` | Import (type-only) |
| `./box-proxy-tree` | `Discovery` | Import (type-only) |
| `./world/bodies` | `getBodyType, isBodyEnabled` | Import |

**Exports:**
- Classes: `OrderedSensors`
- Interfaces: `BoxSensorEvent`, `BoxSweepState`, `BoxSensorState`
- Functions: `sweepDiscovery`

---

### `functions/src/box-sleep-motion.ts` - The threshold comparison is inclusive. Rounding only the final norm

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-mass` | `BoxBodyFrame` | Import (type-only) |
| `./collision/pose` | `directionToLocal, makePose, Pose` | Import |
| `./collision/proxy` | `shapeProxy` | Import |
| `./collision/vector` | `sub` | Import |
| `./world/bodies` | `getBodyType` | Import |

**Exports:**
- Classes: `BoxSleepMotion`

---

### `functions/src/box-snapshot.ts` - Measured with sizeof and offsetof on the 64-bit, single-precision release builds.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `Aabb, BodyHandle, ChainHandle, JointHandle, ColliderDescriptor, ColliderHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./dynamics/solver` | `pairKey` | Import |
| `./collision/broadphase` | `groupsEqual` | Import |
| `./box-chain-slots` | `initialShapeSlots` | Import |
| `./box-islands` | `BoxIslandState` | Import (type-only) |
| `./box-sensors` | `BoxSensorState, BoxSweepState` | Import (type-only) |
| `./box-discovery` | `readDiscovery, readPlanarDiscovery` | Import |
| `./dynamics/box-topology` | `overflow` | Import |
| `./box-contact-events` | `compoundEventBounds, BoxContactState` | Import |
| `./box-proxies` | `BoxProxy, BoxProxyState` | Import (type-only) |
| `./box-material` | `coefficients, BoxSurface` | Import |
| `./box-filters` | `readBoxFilter, projected, BoxShapeFilter` | Import |
| `./box-contacts` | `restoreContacts, ContactParts` | Import |
| `./box-events` | `BoxSubscriptions` | Import (type-only) |
| `./box-joint-image` | `jointImage, BoxJointState` | Import |
| `./box-mass` | `boxGravity, chainTranslation, nativeMass, massPose, localGeometry, BoxBodyFrame` | Import |
| `./box-inertia` | `hasPendingInertia` | Import |
| `./box-joints` | `BoxJoints` | Import |
| `./world/chains` | `addChain, getChainSegments` | Import |
| `./box-geometry` | `boxGeometry, boxPartFilters, boxRegistry, BoxSensorGeometry` | Import |
| `./box-recording` | `boxMaterial, openBoxFile, checkBoxCorners, checkBoxWeldSolver, checkBoxOrder, checkSensorTiming, checkSensorMissReplay, checkSweepOrder, checkBoxContactSubscriptions, checkContactCallbacks, checkBoxRecycling, Payload, replayBoxCommands, BoxReplayOptions` | Import |
| `./collision/recycle` | `setBodyContactRecycling` | Import |
| `./world/bodies` | `addBody, isBodyEnabled, refreshDerived, writeMassProperties` | Import |
| `./world/body-solver` | `setBodySolverOptions` | Import |
| `./world/colliders` | `addColliders, setCollisionGroups, setColliderEventThresholds` | Import |
| `./world/create-world` | `createWorld` | Import |
| `./world/handles` | `requireSlot` | Import |
| `./world/mobility` | `installAxisLocks` | Import |

**Exports:**
- Classes: `Image`
- Functions: `decodeBoxSnapshot`, `replayBoxRecording`

---

### `functions/src/box-toi.ts` - The feature proposed for clipping can contain corners behind the

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/narrowphase` | `proximity` | Import |
| `./collision/pose` | `directionToLocal, directionToWorld, pointToLocal, pointToWorld, Pose` | Import |
| `./collision/proxy` | `Proxy` | Import (type-only) |
| `./collision/rigid-sweep` | `sample, Motion, rigidSweep` | Import |
| `./collision/sweep-target` | `BOX_LINEAR_SLOP` | Import |
| `./collision/vector` | `add, cross, dot, length, neg, sub, unit, Vec` | Import |

**Exports:**
- Functions: `refineBoxImpact`

---

### `functions/src/box-transitions.ts` - box-transitions module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-contact-events` | `BoxContactEvents, BoxContactState` | Import (type-only) |
| `./box-filters` | `BoxShapeFilter` | Import (type-only) |
| `./box-hits` | `boxContactEndpoints, BoxContactEndpoints` | Import |
| `./dynamics/sleep` | `isSleeping` | Import |
| `./dynamics/solver` | `pairKey` | Import |
| `./world/bodies` | `getBodyType` | Import |

**Exports:**
- Classes: `BoxTransitions`
- Types: `BoxContactEvent`

---

### `functions/src/box-wind.ts` - box-wind module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `convexHull3D` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderHandle, ColliderRecord, World, NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./world/planar` | `readWorldVector` | Import |
| `./world/validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |
| `./box-recording` | `Payload` | Import (type-only) |
| `./collision/contacts` | `colliderProxy` | Import |
| `./collision/pose` | `pointToWorld` | Import |
| `./collision/vector` | `add, cross, dot, length, neg, scale, sub, unit` | Import |
| `./dynamics/actions` | `applyForceAtPoint, velocityAtPoint` | Import |
| `./dynamics/sleep` | `isSleeping, wakeBody` | Import |
| `./world/bodies` | `getBodyType, isBodyEnabled` | Import |

**Exports:**
- Interfaces: `WindOptions`, `WindLoad`
- Functions: `applyWind`, `applyBoxWind`

---

### `functions/src/box-world.ts` - box-world module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `convexHull3D, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderHandle, ColliderRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-mass` | `getBoxBodyPose, BoxMass` | Import |
| `./box-filters` | `ordinary, BoxShapeFilter` | Import |
| `./box-recording` | `Payload` | Import (type-only) |
| `./collision/broadphase` | `resetBroadphaseTree` | Import |
| `./collision/contacts` | `colliderProxy` | Import |
| `./collision/narrowphase` | `proximity` | Import |
| `./collision/pose` | `bodyPose, directionToLocal, directionToWorld` | Import |
| `./collision/proxy` | `pointProxy, Proxy` | Import |
| `./collision/vector` | `cross, dot, length, neg, scale, sub` | Import |
| `./dynamics/box-settings` | `lateLocks, ordered, pendingTorque, spatial` | Import |
| `./dynamics/solver` | `StepHooks` | Import (type-only) |
| `./world/bodies` | `getBodyType` | Import |
| `./world/handles` | `activeCollider` | Import |

**Exports:**
- Classes: `BoxWorldControl`
- Interfaces: `BoxWorldSettings`

---

### `functions/src/chrono-fiala.ts` - The force map and its inverse share breakpoints. Extrapolate the last

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./tires` | `TireForces, TireInput` | Import (type-only) |
| `./tread-state` | `sineStep` | Import |
| `./world/validate` | `readValue, requireRecord` | Import |

**Exports:**
- Interfaces: `ChronoFialaModel`
- Functions: `checkedChronoFiala`, `fialaLoad`, `fialaDepth`, `chronoFialaNormalForce`, `prepareChronoFiala`, `loadFialaTireJson`

---

### `functions/src/debug-render.ts` - The packed format samples a full circle at 20 angles. Keep the callback

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ShapeDescriptor, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/broadphase` | `colliderAabb` | Import |
| `./collision/contacts` | `findContacts` | Import |
| `./collision/pose` | `bodyPose, colliderPose, directionToWorld, pointToWorld` | Import |
| `./collision/query-filter` | `candidates, QueryFilter` | Import |
| `./collision/vector` | `add, scale` | Import |
| `./dynamics/sleep` | `isSleeping` | Import |
| `./world/bodies` | `getBodyType, isBodyEnabled` | Import |
| `./world/handles` | `activeCollider, packHandle` | Import |
| `./world/mass-frame` | `originPose` | Import |

**Exports:**
- Interfaces: `DebugRenderOptions`, `DebugRenderBuffers`
- Functions: `renderLines`
- Constants: `DebugRenderMode`

---

### `functions/src/diagnostics.ts` - diagnostics module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `convexHull3D` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_TYPES, Aabb, BodyHandle, BodyTypeName, ColliderHandle, ContactManifold, JointHandle, ShapeDescriptor, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/broadphase` | `colliderAabb` | Import |
| `./collision/rounded-cone` | `coneProfile` | Import |
| `./collision/rounded-hull` | `roundedMesh` | Import |
| `./collision/vector` | `add, scale, cross, neg, unit` | Import |
| `./collision/half-space` | `halfSpaceNormal` | Import |
| `./collision/contacts` | `findContacts` | Import |
| `./collision/pose` | `bodyPose, colliderPose, pointToWorld` | Import |
| `./world/colliders` | `copyShape` | Import |
| `./world/handles` | `packHandle, activeCollider` | Import |
| `./world/snapshot` | `snapshot, restore` | Import |
| `./world/step` | `step` | Import |
| `./debug-render` | `renderLines, DebugRenderBuffers, DebugRenderOptions` | Import |
| `./debug-render` | `DebugRenderMode, DebugRenderBuffers, DebugRenderOptions` | Re-export |

**Exports:**
- Interfaces: `RecordedFrame`, `WorldRecording`, `DebugDrawCallbacks`
- Types: `DebugVector`
- Functions:

  ```text
  createRecording, recordFrame, recordStep, seekFrame, seekTime, replay, worldCounters, debugDraw,
  debugRender
  ```

- Re-exports: `DebugRenderMode`, `DebugRenderBuffers`, `DebugRenderOptions`

---

### `functions/src/geomagnetic.ts` - Schmidt scale for the positive (no Condon-Shortley phase) associated Legendre functions.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./instruments` | `instrumentPose, InstrumentMount` | Import |
| `./collision/pose` | `directionToLocal` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./navigation` | `enuToGeodetic, frame, validateGnssReference, MagnetometerSample, GnssReference` | Import |
| `./wmm2025` | `coefficients` | Import |

**Exports:**
- Interfaces: `GeographicMagneticField`, `MagneticElements`
- Types: `MagneticModel`
- Functions: `geomagneticField`, `readGeomagneticField`

---

### `functions/src/hydraulic-hose.ts` - hydraulic-hose module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Interfaces: `HydraulicHoseOptions`, `HydraulicHoseState`, `HydraulicHoseReport`
- Functions: `hydraulicHoseProperties`, `prepareHose`, `reduceHose`

---

### `functions/src/hydraulic-links.ts` - hydraulic-links module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `lusolve` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |

**Exports:**
- Interfaces: `HydraulicLink`, `HydraulicLinkReport`, `Orifice`, `Edge`, `ChamberEquation`
- Functions: `throttlePort`, `flow`, `linkEdges`, `resolveHydraulicLinks`, `solveLinks`

---

### `functions/src/hydraulic-machine.ts` - hydraulic-machine module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./joints/shafts` | `rotaryPort` | Import |
| `./world/bodies` | `isBodyEnabled` | Import |

**Exports:**
- Interfaces: `HydraulicMachineOptions`, `HydraulicMachineMotion`, `HydraulicMachine`, `ScenarioHydraulicMachine`, `HydraulicMachineReport`
- Functions: `hydraulicMachineResponse`, `machineInlet`, `bindMachine`, `resolveMachines`

---

### `functions/src/hydraulic-rail.ts` - Mean positive opening for u(t) = target + (start-target) exp(-t/tau).

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./hydraulic-machine` | `machineInlet, hydraulicMachineResponse, HydraulicMachineMotion, HydraulicMachineReport` | Import |
| `./hydraulic-hose` | `prepareHose, reduceHose, HydraulicHoseOptions, HydraulicHoseState, HydraulicHoseReport` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./hydraulic-links` | `flow, Edge, ChamberEquation, HydraulicLinkReport` | Import |
| `./hydraulics` | `HydraulicOptions, HydraulicReliefValve` | Import (type-only) |

**Exports:**
- Interfaces: `HydraulicRailOptions`, `HydraulicRailState`, `HydraulicRail`, `HydraulicRailDrive`, `HydraulicRailReport`
- Functions: `valveSettings`, `valvePort`, `stepSpool`, `reliefValve`, `checkRail`, `checkRailDrive`, `connectRail`

---

### `functions/src/hydraulic-step.ts` - hydraulic-step module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `lusolve` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/vector` | `add, dot, length, neg, scale, sub` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./dynamics/pending-loads` | `PendingLoads` | Import |
| `./hydraulics` | `getHydraulicMotion, hydraulicResponse, stepHydraulicNetwork, HydraulicLink, HydraulicRailDrive, HydraulicAttachment, HydraulicOptions, HydraulicState` | Import |
| `./hydraulic-machine` | `bindMachine, resolveMachines, hydraulicMachineResponse, HydraulicMachine` | Import |
| `./joints/joints` | `getJointCoordinate` | Import |
| `./hydraulic-rail` | `checkRailDrive` | Import |
| `./hydraulic-links` | `linkEdges, resolveHydraulicLinks` | Import |
| `./scenario` | `LoadedScenario` | Import (type-only) |
| `./world/bodies` | `getBodyType, isBodyEnabled` | Import |
| `./world/step` | `step` | Import |

**Exports:**
- Interfaces: `HydraulicDrive`, `HydraulicSolveOptions`, `ScenarioHydraulicSolveOptions`
- Functions: `stepHydraulicWorld`, `stepScenarioHydraulics`

---

### `functions/src/hydraulics.ts` - Implicit end pressure for one port. With no valve flow the pressure would

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, pointToWorld` | Import |
| `./collision/vector` | `dot, length, neg, scale, sub` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./dynamics/pending-loads` | `PendingLoads` | Import |
| `./world/bodies` | `getBodyType, isBodyEnabled` | Import |
| `./hydraulic-links` | `flow, linkEdges, solveLinks, throttlePort, HydraulicLink, ChamberEquation, Orifice` | Import |
| `./hydraulic-rail` | `connectRail, reliefValve, stepSpool, valvePort, valveSettings, HydraulicRailDrive` | Import |
| `./hydraulic-hose` | `hydraulicHoseProperties, HydraulicHoseOptions, HydraulicHoseState, HydraulicHoseReport` | Re-export |
| `./hydraulic-machine` | `HydraulicMachineMotion` | Import (type-only) |
| `./hydraulic-machine` | `hydraulicMachineResponse, HydraulicMachineMotion, HydraulicMachineOptions, HydraulicMachine, ScenarioHydraulicMachine, HydraulicMachineReport` | Re-export |
| `./world/planar` | `readWorldVector` | Import |
| `./world/validate` | `readValue` | Import |
| `./hydraulic-rail` | `HydraulicRail, HydraulicRailOptions, HydraulicRailState, HydraulicRailDrive, HydraulicRailReport` | Re-export (type-only) |
| `./hydraulic-links` | `HydraulicLink, HydraulicLinkReport` | Re-export (type-only) |

**Exports:**
- Interfaces: `HydraulicReliefValve`, `HydraulicOptions`, `HydraulicState`, `HydraulicMotion`, `HydraulicAttachment`, `HydraulicCircuit`
- Functions: `hydraulicResponse`, `stepHydraulicActuator`, `stepHydraulicNetwork`, `getHydraulicMotion`, `applyHydraulicActuator`
- Re-exports:

  ```text
  hydraulicHoseProperties, HydraulicHoseOptions, HydraulicHoseState, HydraulicHoseReport,
  hydraulicMachineResponse, HydraulicMachineMotion, HydraulicMachineOptions, HydraulicMachine,
  ScenarioHydraulicMachine, HydraulicMachineReport, HydraulicRail, HydraulicRailOptions,
  HydraulicRailState, HydraulicRailDrive, HydraulicRailReport, HydraulicLink, HydraulicLinkReport
  ```


---

### `functions/src/index.ts` - The public PhysJS package: worlds, bodies, applied loads and integration.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ActiveCollisionTypes, ActiveEvents, ActiveHooks, SolverFlags, QueryFilterFlags, BODY_FIELDS, BODY_TYPES, COLLISION_CORES, COLLISION_DEFAULTS, EVENT_TYPES, INTEGRATOR_CATALOG, JOINT_TYPES, JointAxesMask, COMBINE_RULES, MATERIAL_FIELDS, PACKAGE_NAME, SHAPES, SOLVER_DEFAULTS, SUPPORTED_DIMS, VALUE_RULES, VERSION, WORLD_DEFAULTS` |
| `@danielsimonjr/physjs-core` | `Aabb, BodyDescriptor, BodySolverOptions, BodyEvent, BodyHandle, BodyTypeName, BoxShape, RoundedBoxShape, RoundedRectangleShape, RoundedPolygonShape, RoundedCylinderShape, RoundedConeShape, RoundedTriangleShape, RoundedConvexPolyhedronShape, ConvexPolyhedronShape, CylinderShape, ConeShape, Segment2dShape, HalfSpaceShape, HalfSpace2dShape, TriangleShape, CapsuleShape, Capsule2dShape, CircleShape, RectangleShape, PolygonShape, ShapeType, CombineRule, MaterialRules, MaterialFieldName, ColliderDescriptor, ColliderMassProperties, ContactEventThresholds, ColliderHandle, ColliderRecord, ChainCornerPolicy, ChainHandle, ChainRecord, HeightfieldHandle, HeightfieldMaterial, HeightfieldRecord, VoxelBlock, VoxelGridHandle, VoxelGridRecord, VoxelSettings, GroupMask, InteractionGroups, CollisionCoreName, CollisionDefaults, ContactManifold, ContactPoint, IntegratorName, JointAxis, JointAxisControl, JointAxisControls, JointAxisMotor, JointDescriptor, JointHandle, JointRecord, JointTypeName, NumericInput, NumericOutput, PairEvent, ContactForceEvent, HitEvent, PhysicsEvent, RayHit, ShapeDescriptor, SolverDefaults, SphereShape, World, WorldOptions` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/dynamic-tree` | `*` | Re-export |
| `./collision/broadphase` | `colliderAabb, resetBroadphaseTree` | Re-export |
| `./collision/contacts` | `findContacts` | Re-export |
| `./collision/contacts` | `ContactOptions` | Re-export (type-only) |
| `./collision/contact-simplex` | `createContactSimplexCache, getContactSimplexStats, setContactSimplexCaching, isContactSimplexCachingEnabled, ContactSimplexStats, ContactSimplexCache` | Re-export |
| `./collision/queries` | `*` | Re-export |
| `./collision/shape-pair` | `*` | Re-export |
| `./collision/planes` | `solvePlanes, clipVector, CollisionPlane, SolvedPlane, PlaneSolverResult` | Re-export |
| `./collision/shapes` | `roundedPolygon, roundedTriangle, roundedConvexHull, validateShape` | Re-export |
| `./dynamics/loads` | `applyForce, applyTorque` | Re-export |
| `./dynamics/persistent-loads` | `setPersistentLoad, addPersistentLoad, clearPersistentLoad, getPersistentLoad, PersistentLoad` | Re-export |
| `./dynamics/loads` | `LoadAdder` | Re-export (type-only) |
| `./dynamics/sleep` | `isSleeping, wakeBody` | Re-export |
| `./world/wake` | `wakeTouching, WakeTouchingOptions` | Re-export |
| `./world/bodies` | `addBody, bodyCount, getAngularVelocity, getBodyType, getLinearVelocity, getMass, getPosition, getRotation, hasBody, isBodyEnabled, setBodyEnabled, removeBody, setAngularVelocity, setLinearVelocity, setPosition, setRotation` | Re-export |
| `./world/bodies` | `FieldGetter, FieldSetter` | Re-export (type-only) |
| `./world/colliders` | `addColliders, removeColliders, setColliderEnabled, setSensor, setActiveCollisionTypes, setActiveEvents, setActiveHooks, setCollisionGroups, setSolverGroups, addCollider, applyMassFromShapes, getCollider, removeCollider, MassUpdateOptions` | Re-export |
| `./joints/joints` | `setMoverDrive, setPogoSpring, getPogoState, setSphericalDrive, setSphericalLimits, getSphericalAngles, setWheelSuspension, setWheelSteeringLimits, getWheelState, setJointSpring, setMotorDrive, getJointCoordinate, getJointAxisCoordinate, getUniversalJointState, isJointEnabled, setJointEnabled, setJointCollideConnected, setJointLockedAxes, setJointAxisMotor, setJointAxisLimits, setJointMotor, setJointLimits, setCylindricalAngularMotor, setCylindricalAngularLimits, setCylindricalAngularServo, setCylindricalAngularSpring, getCylindricalState, getScrewState, setJointFrames, getJointSeparation, getJointReaction, getTransmissionState, addJoint, getJoint, removeJoint, JointFrameEdit, JointSeparation` | Re-export |
| `./joints/planetary` | `addPlanetary, removePlanetary, getPlanetaryState, PlanetaryDescriptor, PlanetaryMesh, PlanetaryMeshState, PlanetaryState` | Re-export |
| `./joints/clutch` | `addClutch, removeClutch, setClutch, getClutchState, ClutchDescriptor, ClutchSettings, ClutchState` | Re-export |
| `./joints/clutch-thermal` | `ClutchThermalOptions, ClutchThermalState` | Re-export (type-only) |
| `./joints/shaft-gearbox` | `addShaftGearbox, setShaftGearbox, removeShaftGearbox, getShaftGearboxState, ShaftGearboxDescriptor, ShaftGearSelector, ShaftGearboxState` | Re-export |
| `./joints/shaft-engine` | `addShaftEngine, setShaftEngine, removeShaftEngine, getShaftEngineState, ShaftEngineDescriptor, ShaftEngineCommand, ShaftEngineGovernor, ShaftEngineState` | Re-export |
| `./joints/torque-converter` | `addTorqueConverter, removeTorqueConverter, getTorqueConverterState, evaluateTorqueConverter, TorqueConverterMap, TorqueConverterDescriptor, TorqueConverterFlow, TorqueConverterState` | Re-export |
| `./world/create-world` | `createWorld` | Re-export |
| `./world/events` | `drainEvents` | Re-export |
| `./world/observations` | `*` | Re-export |
| `./world/handles` | `MAX_BODIES` | Re-export |
| `./world/snapshot` | `SNAPSHOT_FORMAT, checksum, restore, snapshot` | Re-export |
| `./world/step` | `step` | Re-export |
| `./poses` | `*` | Re-export |
| `./scenario` | `*` | Re-export |
| `./scenario-snapshot` | `*` | Re-export |
| `./tensor` | `*` | Re-export |
| `./wasm` | `createWasmStepper, WasmOptions, WasmStepper` | Re-export |
| `./collision/hull` | `frustumHull` | Re-export |
| `./dynamics/actions` | `*` | Re-export |
| `./dynamics/mass-properties` | `*` | Re-export |
| `./box-wind` | `applyWind, WindLoad, WindOptions` | Re-export |
| `./world/targets` | `setKinematicTarget, getNextBodyOriginPose, setKinematicOriginTarget, getKinematicMotion, KinematicOriginTarget` | Re-export |
| `./continuum` | `*` | Re-export |
| `./dynamics/controller` | `*` | Re-export |
| `./dynamics/ray-vehicle` | `*` | Re-export |
| `./world/continuous` | `stepContinuous, ContinuousImpact, ContinuousOptions` | Re-export |
| `./world/body-solver` | `*` | Re-export |
| `./dynamics/solver` | `ContactMaterial, JointResponse, SolvedContact, StepHooks, StepProfile` | Re-export (type-only) |
| `./world/mass-frame` | `getBodyMassFrame, getBodyOriginPose, getColliderPlacement, setBodyOriginPose` | Re-export |
| `./world/colliders` | `principalCompound, PrincipalCompound` | Re-export |
| `./world/mobility` | `getAxisLocks, setAxisLocks, setMassProperties, MassPropertiesOptions, setBodyType, sleepBody, setGravity, setDamping, setGravityScale, getWorldSolverOptions, setWorldSolverOptions, AxisLocks` | Re-export |
| `./world/colliders` | `setColliderShape, getColliderPose, setColliderPoses, ColliderPoseEdit, setColliderShapes, ColliderShapeEdit, setColliderMaterial, getColliderContactSkin, setColliderContactSkin, setColliderEventThresholds, setSurfaceVelocity, setMaterialRules, setDensity, getAdditionalMass, setAdditionalMass, setColliderMass` | Re-export |
| `./collision/terrain` | `*` | Re-export |
| `./collision/decomposition` | `*` | Re-export |
| `./world/chains` | `*` | Re-export |
| `./world/heightfields` | `*` | Re-export |
| `./world/voxels` | `*` | Re-export |
| `./diagnostics` | `*` | Re-export |
| `./vehicle` | `*` | Re-export |
| `./shell-tire` | `*` | Re-export |
| `./joints/joints` | `setJointServo, setWheelSteering` | Re-export |
| `./instruments` | `*` | Re-export |
| `./navigation` | `enuToGeodetic, geodeticToEnu, readGnss, readMagnetometer, GnssReference, GnssSample, MagnetometerSample` | Re-export |
| `./geomagnetic` | `*` | Re-export |
| `./acquisition` | `*` | Re-export |
| `./urdf` | `*` | Re-export |
| `./collision/query-index` | `createQueryIndex, QueryIndex` | Re-export |
| `./multibody` | `*` | Re-export |
| `./joints/settings` | `SphericalDrive, SphericalLimits, SteeringDrive, JointSpring, MotorDrive` | Re-export (type-only) |
| `./dynamics/islands` | `solveIslandJob, IslandJob, IslandResult` | Re-export |
| `./world/parallel` | `*` | Re-export |
| `./soil` | `*` | Re-export |
| `./tracks` | `*` | Re-export |
| `./hydraulics` | `*` | Re-export |
| `./hydraulic-step` | `*` | Re-export |
| `./tmeasy` | `pac02NormalForce, pac89NormalForce, tmeasyNormalForce, tmsimpleNormalForce, TMeasyCurve, TMeasyModel, TMsimpleCurve, TMsimpleModel` | Re-export |
| `./chrono-fiala` | `loadFialaTireJson, chronoFialaNormalForce, ChronoFialaModel` | Re-export |
| `./pac02-tir` | `loadPac02Tir, Pac02TirOptions` | Re-export |
| `./pac02` | `pac02RelaxationLengths, Pac02Model, Pac02Coefficient` | Re-export |
| `./pac89` | `Pac89Model` | Re-export (type-only) |
| `./tmsimple` | `estimateTMsimpleTire, TMsimpleEstimateOptions` | Re-export |
| `./tire-single-point` | `sampleTireSinglePoint, TireSinglePointContact` | Re-export |
| `./tire-four-point` | `sampleTireFourPoint, TireFourPointContact, TireFourPointOptions, TireFourPointSample` | Re-export |
| `./tire-envelope` | `sampleTireEnvelope, sampleTireTread, TireTreadOptions, TireTreadSample, TireEnvelopeContact, TireEnvelopeOptions` | Re-export |
| `./tires` | `evaluateTire, stepPac02Tire, stepPac89Tire, stepTMeasyTire, stepTMsimpleTire, TireModel, TireInput, TireForces` | Re-export |
| `./continuum/webgpu` | `*` | Re-export |
| `./collision/recycle` | `setContactRecycleDistance, getContactRecycleDistance, setBodyContactRecycling, isBodyContactRecyclingEnabled` | Re-export |
| `./box-geometry` | `BoxGeometryEdit` | Re-export (type-only) |
| `./box-material` | `BoxSurface, BoxMixCallback, BoxMaterialEdit` | Re-export (type-only) |
| `./box-recording` | `inspectBoxRecording, replayBoxCommands, BoxContinuousImpact, BoxContactImpulse, BoxReplayOptions, BoxProxy, BoxProxyState` | Re-export |
| `./box-filters` | `boxContactFilter, boxQueryFilter, BoxShapeFilter, BoxQueryFilter, BoxFilterShape, BoxCustomFilter` | Re-export |
| `./box-hits` | `BoxHitEvent` | Re-export (type-only) |
| `./box-transitions` | `BoxContactEvent` | Re-export (type-only) |
| `./box-contact-events` | `BoxContactState` | Re-export (type-only) |
| `./box-events` | `BoxSubscriptions` | Re-export (type-only) |
| `./box-islands` | `BoxIslandState, BoxBodyEvent, BoxSleepEvent` | Re-export (type-only) |
| `./box-chain-slots` | `BoxShapeSlots` | Re-export (type-only) |
| `./box-sensors` | `BoxSensorEvent, BoxSensorState, BoxSweepState` | Re-export (type-only) |
| `./box-world` | `BoxWorldSettings` | Re-export (type-only) |
| `./dynamics/box-planar` | `box2DContactHooks, box2DJointEvents, box3DJointEvents, Box3DJointEvent, Box3DJointThreshold, Box2DContactOptions, Box2DJointEvent, Box2DJointThreshold` | Re-export |
| `./box-patch` | `box3DContactHooks, Box3DContactOptions, Box3DMixCallback` | Re-export |
| `./dynamics/contact-response` | `ContactResponse` | Re-export (type-only) |
| `./dynamics/nsc` | `NscContactOptions, NscJointOptions` | Re-export (type-only) |
| `./box-queries` | `BoxQuery` | Re-export (type-only) |
| `./box-scene` | `boxSceneQueries, createBoxQueryIndex, firstBoxHits, BoxSceneQueries, BoxQueryIndex, BoxQueryBindings, BoxHitIdentity, BoxOverlapHit, BoxRayHit, BoxShapeHit, BoxSceneOptions, BoxRayOptions, BoxCastOptions` | Re-export |
| `./box-body-query` | `BoxBodyQueries, BoxBodyHit, BoxBodyPlane, BoxBodyTransform, BoxBodyOptions, BoxBodyCastOptions, BoxBodyMoverOptions, BoxShapeProxy, BoxQueryShape` | Re-export (type-only) |
| `./box-geometry` | `BoxQueryTag` | Re-export (type-only) |
| `./box-mass` | `getBoxBodyPose, BoxBodyFrame` | Re-export |
| `./box-joint-image` | `BoxJointState, BoxJointSettings` | Re-export (type-only) |
| `./box-snapshot` | `decodeBoxSnapshot, replayBoxRecording` | Re-export |
| `./ros2/messages` | `*` | Re-export |
| `./ros2/chrono` | `*` | Re-export |
| `./ros2/rover` | `*` | Re-export |
| `./ros2/rover-drive` | `*` | Re-export |
| `./ros2/mcap` | `*` | Re-export |
| `./ros2/bridge` | `*` | Re-export |
| `./ros2/lifecycle` | `*` | Re-export |
| `./ros2/velocity` | `*` | Re-export |
| `./pid` | `*` | Re-export |
| `./fmi` | `*` | Re-export |

**Exports:**
- Constants: `PACKAGE_NAME`, `VERSION`
- Re-exports:

  ```text
  ActiveCollisionTypes, ActiveEvents, ActiveHooks, SolverFlags, QueryFilterFlags, BODY_FIELDS,
  BODY_TYPES, COLLISION_CORES, COLLISION_DEFAULTS, EVENT_TYPES, INTEGRATOR_CATALOG, JOINT_TYPES,
  JointAxesMask, COMBINE_RULES, MATERIAL_FIELDS, CORE_PACKAGE_NAME, SHAPES, SOLVER_DEFAULTS,
  SUPPORTED_DIMS, VALUE_RULES, CORE_VERSION, WORLD_DEFAULTS, Aabb, BodyDescriptor, BodySolverOptions,
  BodyEvent, BodyHandle, BodyTypeName, BoxShape, RoundedBoxShape, RoundedRectangleShape,
  RoundedPolygonShape, RoundedCylinderShape, RoundedConeShape, RoundedTriangleShape,
  RoundedConvexPolyhedronShape, ConvexPolyhedronShape, CylinderShape, ConeShape, Segment2dShape,
  HalfSpaceShape, HalfSpace2dShape, TriangleShape, CapsuleShape, Capsule2dShape, CircleShape,
  RectangleShape, PolygonShape, ShapeType, CombineRule, MaterialRules, MaterialFieldName,
  ColliderDescriptor, ColliderMassProperties, ContactEventThresholds, ColliderHandle, ColliderRecord,
  ChainCornerPolicy, ChainHandle, ChainRecord, HeightfieldHandle, HeightfieldMaterial,
  HeightfieldRecord, VoxelBlock, VoxelGridHandle, VoxelGridRecord, VoxelSettings, GroupMask,
  InteractionGroups, CollisionCoreName, CollisionDefaults, ContactManifold, ContactPoint,
  IntegratorName, JointAxis, JointAxisControl, JointAxisControls, JointAxisMotor, JointDescriptor,
  JointHandle, JointRecord, JointTypeName, NumericInput, NumericOutput, PairEvent, ContactForceEvent,
  HitEvent, PhysicsEvent, RayHit, ShapeDescriptor, SolverDefaults, SphereShape, World, WorldOptions,
  * from ./collision/dynamic-tree, colliderAabb, resetBroadphaseTree, findContacts, ContactOptions,
  createContactSimplexCache, getContactSimplexStats, setContactSimplexCaching,
  isContactSimplexCachingEnabled, ContactSimplexStats, ContactSimplexCache,
  * from ./collision/queries, * from ./collision/shape-pair, solvePlanes, clipVector, CollisionPlane,
  SolvedPlane, PlaneSolverResult, roundedPolygon, roundedTriangle, roundedConvexHull, validateShape,
  applyForce, applyTorque, setPersistentLoad, addPersistentLoad, clearPersistentLoad,
  getPersistentLoad, PersistentLoad, LoadAdder, isSleeping, wakeBody, wakeTouching,
  WakeTouchingOptions, addBody, bodyCount, getAngularVelocity, getBodyType, getLinearVelocity,
  getMass, getPosition, getRotation, hasBody, isBodyEnabled, setBodyEnabled, removeBody,
  setAngularVelocity, setLinearVelocity, setPosition, setRotation, FieldGetter, FieldSetter,
  addColliders, removeColliders, setColliderEnabled, setSensor, setActiveCollisionTypes,
  setActiveEvents, setActiveHooks, setCollisionGroups, setSolverGroups, addCollider,
  applyMassFromShapes, getCollider, removeCollider, MassUpdateOptions, setMoverDrive, setPogoSpring,
  getPogoState, setSphericalDrive, setSphericalLimits, getSphericalAngles, setWheelSuspension,
  setWheelSteeringLimits, getWheelState, setJointSpring, setMotorDrive, getJointCoordinate,
  getJointAxisCoordinate, getUniversalJointState, isJointEnabled, setJointEnabled,
  setJointCollideConnected, setJointLockedAxes, setJointAxisMotor, setJointAxisLimits, setJointMotor,
  setJointLimits, setCylindricalAngularMotor, setCylindricalAngularLimits, setCylindricalAngularServo,
  setCylindricalAngularSpring, getCylindricalState, getScrewState, setJointFrames, getJointSeparation,
  getJointReaction, getTransmissionState, addJoint, getJoint, removeJoint, JointFrameEdit,
  JointSeparation, addPlanetary, removePlanetary, getPlanetaryState, PlanetaryDescriptor,
  PlanetaryMesh, PlanetaryMeshState, PlanetaryState, addClutch, removeClutch, setClutch,
  getClutchState, ClutchDescriptor, ClutchSettings, ClutchState, ClutchThermalOptions,
  ClutchThermalState, addShaftGearbox, setShaftGearbox, removeShaftGearbox, getShaftGearboxState,
  ShaftGearboxDescriptor, ShaftGearSelector, ShaftGearboxState, addShaftEngine, setShaftEngine,
  removeShaftEngine, getShaftEngineState, ShaftEngineDescriptor, ShaftEngineCommand,
  ShaftEngineGovernor, ShaftEngineState, addTorqueConverter, removeTorqueConverter,
  getTorqueConverterState, evaluateTorqueConverter, TorqueConverterMap, TorqueConverterDescriptor,
  TorqueConverterFlow, TorqueConverterState, createWorld, drainEvents, * from ./world/observations,
  MAX_BODIES, SNAPSHOT_FORMAT, checksum, restore, snapshot, step, * from ./poses, * from ./scenario,
  * from ./scenario-snapshot, * from ./tensor, createWasmStepper, WasmOptions, WasmStepper,
  frustumHull, * from ./dynamics/actions, * from ./dynamics/mass-properties, applyWind, WindLoad,
  WindOptions, setKinematicTarget, getNextBodyOriginPose, setKinematicOriginTarget,
  getKinematicMotion, KinematicOriginTarget, * from ./continuum, * from ./dynamics/controller,
  * from ./dynamics/ray-vehicle, stepContinuous, ContinuousImpact, ContinuousOptions,
  * from ./world/body-solver, ContactMaterial, JointResponse, SolvedContact, StepHooks, StepProfile,
  getBodyMassFrame, getBodyOriginPose, getColliderPlacement, setBodyOriginPose, principalCompound,
  PrincipalCompound, getAxisLocks, setAxisLocks, setMassProperties, MassPropertiesOptions,
  setBodyType, sleepBody, setGravity, setDamping, setGravityScale, getWorldSolverOptions,
  setWorldSolverOptions, AxisLocks, setColliderShape, getColliderPose, setColliderPoses,
  ColliderPoseEdit, setColliderShapes, ColliderShapeEdit, setColliderMaterial, getColliderContactSkin,
  setColliderContactSkin, setColliderEventThresholds, setSurfaceVelocity, setMaterialRules,
  setDensity, getAdditionalMass, setAdditionalMass, setColliderMass, * from ./collision/terrain,
  * from ./collision/decomposition, * from ./world/chains, * from ./world/heightfields,
  * from ./world/voxels, * from ./diagnostics, * from ./vehicle, * from ./shell-tire, setJointServo,
  setWheelSteering, * from ./instruments, enuToGeodetic, geodeticToEnu, readGnss, readMagnetometer,
  GnssReference, GnssSample, MagnetometerSample, * from ./geomagnetic, * from ./acquisition,
  * from ./urdf, createQueryIndex, QueryIndex, * from ./multibody, SphericalDrive, SphericalLimits,
  SteeringDrive, JointSpring, MotorDrive, solveIslandJob, IslandJob, IslandResult,
  * from ./world/parallel, * from ./soil, * from ./tracks, * from ./hydraulics,
  * from ./hydraulic-step, pac02NormalForce, pac89NormalForce, tmeasyNormalForce, tmsimpleNormalForce,
  TMeasyCurve, TMeasyModel, TMsimpleCurve, TMsimpleModel, loadFialaTireJson, chronoFialaNormalForce,
  ChronoFialaModel, loadPac02Tir, Pac02TirOptions, pac02RelaxationLengths, Pac02Model,
  Pac02Coefficient, Pac89Model, estimateTMsimpleTire, TMsimpleEstimateOptions, sampleTireSinglePoint,
  TireSinglePointContact, sampleTireFourPoint, TireFourPointContact, TireFourPointOptions,
  TireFourPointSample, sampleTireEnvelope, sampleTireTread, TireTreadOptions, TireTreadSample,
  TireEnvelopeContact, TireEnvelopeOptions, evaluateTire, stepPac02Tire, stepPac89Tire,
  stepTMeasyTire, stepTMsimpleTire, TireModel, TireInput, TireForces, * from ./continuum/webgpu,
  setContactRecycleDistance, getContactRecycleDistance, setBodyContactRecycling,
  isBodyContactRecyclingEnabled, BoxGeometryEdit, BoxSurface, BoxMixCallback, BoxMaterialEdit,
  inspectBoxRecording, replayBoxCommands, BoxContinuousImpact, BoxContactImpulse, BoxReplayOptions,
  BoxProxy, BoxProxyState, boxContactFilter, boxQueryFilter, BoxShapeFilter, BoxQueryFilter,
  BoxFilterShape, BoxCustomFilter, BoxHitEvent, BoxContactEvent, BoxContactState, BoxSubscriptions,
  BoxIslandState, BoxBodyEvent, BoxSleepEvent, BoxShapeSlots, BoxSensorEvent, BoxSensorState,
  BoxSweepState, BoxWorldSettings, box2DContactHooks, box2DJointEvents, box3DJointEvents,
  Box3DJointEvent, Box3DJointThreshold, Box2DContactOptions, Box2DJointEvent, Box2DJointThreshold,
  box3DContactHooks, Box3DContactOptions, Box3DMixCallback, ContactResponse, NscContactOptions,
  NscJointOptions, BoxQuery, boxSceneQueries, createBoxQueryIndex, firstBoxHits, BoxSceneQueries,
  BoxQueryIndex, BoxQueryBindings, BoxHitIdentity, BoxOverlapHit, BoxRayHit, BoxShapeHit,
  BoxSceneOptions, BoxRayOptions, BoxCastOptions, BoxBodyQueries, BoxBodyHit, BoxBodyPlane,
  BoxBodyTransform, BoxBodyOptions, BoxBodyCastOptions, BoxBodyMoverOptions, BoxShapeProxy,
  BoxQueryShape, BoxQueryTag, getBoxBodyPose, BoxBodyFrame, BoxJointState, BoxJointSettings,
  decodeBoxSnapshot, replayBoxRecording, * from ./ros2/messages, * from ./ros2/chrono,
  * from ./ros2/rover, * from ./ros2/rover-drive, * from ./ros2/mcap, * from ./ros2/bridge,
  * from ./ros2/lifecycle, * from ./ros2/velocity, * from ./pid, * from ./fmi
  ```


---

### `functions/src/instrument-options.ts` - instrument-options module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `InteractionGroups` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./instruments` | `ScanOptions, RadarOptions, DepthOptions` | Import (type-only) |
| `./continuum/common` | `scalar, fields` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Functions: `readScanOptions`, `readDepthOptions`

---

### `functions/src/instruments.ts` - Cache the common origin and relative orientations for a whole frame. Use

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply, quatRotate, speedOfLight` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, InteractionGroups, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./world/handles` | `activeCollider` | Import |
| `./collision/broadphase` | `groupsMatch` | Import |
| `./collision/pose` | `bodyPose, colliderPose, directionToLocal, directionToWorld, makePose, pointToLocal, pointToWorld, Pose` | Import |
| `./collision/shape-kernels` | `kernelOf` | Import |
| `./collision/vector` | `add, cross, dot, scale, sub` | Import |
| `./continuum/common` | `scalar, vector, fields` | Import |
| `./instrument-options` | `readScanOptions, readDepthOptions` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./world/bodies` | `getLinearVelocity, getAngularVelocity` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Interfaces:

  ```text
  InstrumentMount, ImuSample, Imu, ScanOptions, RadarOptions, LidarReturn, RadarReturn, ScanFrame,
  DepthOptions, DepthFrame
  ```

- Functions: `instrumentPose`, `createImu`, `readImu`, `scanLidar`, `scanRadar`, `captureDepth`

---

### `functions/src/navigation.ts` - WGS84 semi-major axis and inverse flattening.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `directionToLocal` | Import |
| `./collision/vector` | `add, dot, scale, sub` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./instruments` | `instrumentPose, InstrumentMount` | Import |

**Exports:**
- Interfaces: `GnssReference`, `GnssSample`, `MagnetometerSample`
- Functions: `validateGnssReference`, `frame`, `enuToGeodetic`, `geodeticToEnu`, `readGnss`, `readMagnetometer`

---

### `functions/src/pac02-tir.ts` - Keep section boundaries and line numbers. No expressions, includes or

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./pac02` | `checkedPac02, pac02Groups, Pac02Coefficient, Pac02Model` | Import |

**Exports:**
- Interfaces: `Pac02TirOptions`
- Functions: `loadPac02Tir`

---

### `functions/src/pac02.ts` - PAC2002 property-file names. Group by the corresponding TIR section so

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./tires` | `TireForces, TireInput` | Import (type-only) |
| `./tread-state` | `prepareBristles, sineStep` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Interfaces: `Pac02Model`, `Pac02Transport`
- Types: `Pac02Coefficient`
- Functions: `checkedPac02`, `bottomingLoad`, `pac02RelaxationLengths`, `readRelaxedSlip`, `pac02Transport`, `preparePac02`
- Constants: `pac02Groups`

---

### `functions/src/pac89.ts` - Freeze the load, camber, peak and shift during the wheel-speed solve.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./tires` | `TireForces, TireInput` | Import (type-only) |
| `./tread-state` | `prepareBristles, sineStep` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Interfaces: `Pac89Model`
- Functions: `checkedPac89`, `pac89RollingLimit`, `preparePac89`

---

### `functions/src/pid.ts` - pid module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionMultiply, quaternionNormalize` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose` | Import |
| `./multibody/spherical` | `rotationVector` | Import |
| `./world/bodies` | `getAngularVelocity, getBodyType, getLinearVelocity, getPosition, setAngularVelocity, setLinearVelocity` | Import |
| `./world/mobility` | `getAxisLocks` | Import |
| `./world/planar` | `readWorldRotation` | Import |
| `./world/validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |

**Exports:**
- Interfaces: `PidGains`, `PidOptions`, `PidTarget`, `PidController`
- Types: `PidAxis`
- Functions: `createPidController`, `setPidAxes`, `setPidGains`, `resetPidIntegrals`, `pidCorrection`, `applyPidCorrection`

---

### `functions/src/poses.ts` - poses module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./world/handles` | `requireSlot` | Import |

**Exports:**
- Interfaces: `FourTransform`, `PoseChannel`
- Types: `PoseBuffer`
- Functions: `syncFourTransform`, `packPoses`, `uploadWebGL`, `uploadWebGPU`, `sendPoses`, `receivePoses`

---

### `functions/src/scenario-snapshot.ts` - scenario-snapshot module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./scenario` | `createScenario, getScenarioChain, getScenarioVoxelGrid, LoadedController, LoadedScenario, Scenario` | Import |
| `./multibody/scenario` | `scenarioReducedState` | Import |
| `./soft-separation` | `packSeparations, restoreSeparations` | Import |
| `./soft-scenario-step` | `*` | Re-export |
| `./soft-separation` | `separateScenarioSoftBody, scenarioSoftOrigin, scenarioSoftPieces` | Re-export |
| `./soft-skin-scenario` | `checkSkinBindings` | Import |
| `./soft-scenario` | `packSoftBodies, unpackSoftBodies` | Import |
| `./soft-cluster-scenario` | `packSoftClusters, unpackSoftClusters, packSoftClusterJoints, unpackSoftClusterJoints` | Import |
| `./dynamics/ray-vehicle` | `getRayVehicleState, setRayVehicleState, RayVehicleState` | Import |
| `./vehicle` | `getVehicleState, setVehicleState, VehicleState` | Import |
| `./vehicle-powertrain` | `setPowertrainState, PowertrainState` | Import |
| `./tracks` | `TrackState` | Import (type-only) |
| `./vehicle-suspension` | `checkStruts` | Import |
| `./soil` | `validateSoilLoads, Soil` | Import |
| `./world/bodies` | `getBodyType` | Import |
| `./world/snapshot` | `decodeEnvelope, encodeEnvelope, restore, snapshot` | Import |
| `./shell-tire` | `getShellTireState, setShellTireState, ShellTireState` | Import |
| `./hydraulic-machine` | `resolveMachines, bindMachine` | Import |
| `./hydraulic-rail` | `checkRail` | Import |
| `./hydraulics` | `hydraulicResponse, HydraulicState, HydraulicRailState` | Import |

**Exports:**
- Functions: `snapshotScenario`, `restoreScenario`
- Re-exports: `* from ./soft-scenario-step`, `separateScenarioSoftBody`, `scenarioSoftOrigin`, `scenarioSoftPieces`

---

### `functions/src/scenario.ts` - scenario module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `yaml` | `parseDocument, stringify` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyDescriptor, BodyHandle, BodySolverOptions, ChainHandle, VoxelGridHandle, ColliderDescriptor, ColliderMassProperties, JointDescriptor, JointHandle, NumericInput, World, WorldOptions` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./world/targets` | `setKinematicOriginTarget, KinematicOriginTarget` | Import |
| `./multibody/scenario` | `buildReduced, LoadedReduced, ScenarioReduced` | Import |
| `./shell-tire` | `createShellTire, ShellTire, ShellTireOptions` | Import |
| `./continuum/fluid` | `createFluid, FluidOptions` | Import |
| `./continuum/fluid-boundary` | `createFluidCoupling, FluidBoundary, FluidCoupling` | Import |
| `./hydraulics` | `applyHydraulicActuator, getHydraulicMotion, hydraulicResponse, HydraulicAttachment, HydraulicOptions, HydraulicState, HydraulicLink, HydraulicRail, HydraulicRailState` | Import |
| `./hydraulic-machine` | `resolveMachines, bindMachine, ScenarioHydraulicMachine` | Import |
| `./hydraulic-rail` | `checkRail` | Import |
| `./hydraulic-links` | `linkEdges, resolveHydraulicLinks` | Import |
| `./continuum/soft-cluster-proxy` | `bindScenarioProxy` | Import |
| `./soft-skin-scenario` | `registerSkin` | Import |
| `./soft-scenario` | `instantiateSoftBody, ScenarioSoftBody` | Import |
| `./continuum/soft-binding` | `bindSoftSkin, refineSoftSurface, DirectSkinOptions, SoftSkin, SoftSkinOptions` | Import |
| `./continuum/soft-body` | `SoftBody` | Import (type-only) |
| `./continuum/soft-cluster` | `setSoftClusterTarget, SoftCluster` | Import |
| `./continuum/soft-cluster-joint` | `SoftClusterJoint` | Import (type-only) |
| `./soft-cluster-scenario` | `instantiateSoftCluster, instantiateSoftClusterJoint, ScenarioSoftCluster, ScenarioSoftClusterJoint` | Import |
| `./joints/mimic` | `bindMimics, mimicGraph, JointMimic` | Import |
| `./joints/shaft-gearbox` | `addShaftGearbox, ShaftGearboxDescriptor` | Import |
| `./joints/shaft-engine` | `addShaftEngine, ShaftEngineDescriptor` | Import |
| `./joints/torque-converter` | `addTorqueConverter, TorqueConverterDescriptor` | Import |
| `./joints/clutch` | `addClutch, ClutchDescriptor` | Import |
| `./joints/planetary` | `addPlanetary, PlanetaryDescriptor` | Import |
| `./joints/joints` | `addJoint` | Import |
| `./soil` | `createSoil, validateSoilLoads, Soil, SoilOptions, SoilLoad, SoilFootprint, SoilColliderFootprint` | Import |
| `./tracks` | `createTrackedVehicle, TrackedVehicle, TrackedVehicleOptions` | Import |
| `./dynamics/ray-vehicle` | `createRayVehicle, RayVehicle, RayVehicleOptions` | Import |
| `./vehicle` | `createVehicle, Vehicle, VehicleOptions` | Import |
| `./world/body-solver` | `setBodySolverOptions` | Import |
| `./dynamics/persistent-loads` | `setPersistentLoad, PersistentLoad` | Import |
| `./world/bodies` | `addBody, removeBody, getMass` | Import |
| `./world/voxels` | `addVoxelGrid, combineVoxelStates, linkVoxelSurfaces, VoxelOptions` | Import |
| `./world/chains` | `addChain, AttachedChainOptions` | Import |
| `./world/colliders` | `addColliders, setAdditionalMass` | Import |
| `./world/create-world` | `createWorld` | Import |
| `./world/mobility` | `setAxisLocks, AxisLocks` | Import |
| `./world/validate` | `rejectUnknownKeys, requireRecord` | Import |
| `./joints/mimic` | `JointMimic` | Re-export (type-only) |
| `./soft-scenario` | `ScenarioSoftBody, ScenarioSoftMesh` | Re-export (type-only) |
| `./soft-cluster-scenario` | `getScenarioSoftClusterMesh, ScenarioSoftCluster, ScenarioSoftClusterMesh, ScenarioSoftClusterJoint` | Re-export |

**Exports:**
- Interfaces:

  ```text
  ScenarioChain, ScenarioVoxelGrid, ScenarioAsset, ScenarioInstance, ScenarioShellTire,
  ScenarioHydraulic, LoadedHydraulic, ScenarioJoint, ScenarioSoil, LoadedSoil, ScenarioSoftSkin,
  ScenarioVoxelLink, Scenario, LoadedScenario
  ```

- Types: `ScenarioFormat`, `ScenarioController`, `LoadedController`, `ScenarioSoilLoad`
- Functions: `applyScenarioHydraulic`, `getScenarioChain`, `getScenarioVoxelGrid`, `loadScenario`, `createScenario`, `serializeScenario`
- Re-exports: `JointMimic`, `ScenarioSoftBody`, `ScenarioSoftMesh`, `getScenarioSoftClusterMesh`, `ScenarioSoftCluster`, `ScenarioSoftClusterMesh`, `ScenarioSoftClusterJoint`

---

### `functions/src/sensor-noise.ts` - sensor-noise module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `defaultRng` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar, vector` | Import |

**Exports:**
- Interfaces: `SensorNoise`, `Channel`
- Functions: `channel`, `errors`

---

### `functions/src/shell-interface.ts` - shell-interface module

**Exports:**
- Functions: `interfaceIteration`

---

### `functions/src/shell-tire.ts` - Preserve the circular reference profile between coarse crown nodes. Add

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply, quaternionNormalize, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, colliderPose, directionToLocal, directionToWorld, pointToLocal, pointToWorld` | Import |
| `./collision/queries` | `projectPointAndGetFeature, QueryFilter` | Import |
| `./collision/vector` | `add, cross, dot, length, neg, scale, sub` | Import |
| `./continuum/spatial-inertia` | `rotaryMomentum` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./continuum/spatial-shell` | `createSparseSpatialShell, stepSparseSpatialShell, SparseSpatialShell, SpatialShellElement` | Import |
| `./continuum/spatial-linear` | `SparseSpatialSolverOptions` | Import (type-only) |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./dynamics/pending-loads` | `PendingLoads` | Import |
| `./multibody/spherical` | `advanceOrientation, rotationVector` | Import |
| `./world/bodies` | `getAngularVelocity, getBodyType, getLinearVelocity, isBodyEnabled` | Import |
| `./world/validate` | `readValue` | Import |
| `./shell-interface` | `interfaceIteration` | Import |
| `./world/step` | `step` | Import |
| `./world/snapshot` | `restore, snapshot` | Import |

**Exports:**
- Interfaces: `ShellTireOptions`, `ShellTireState`, `ShellTire`, `ShellTireInput`, `ShellTireContact`, `ShellSpindle`, `ShellSpindleOptions`
- Functions: `createShellTire`, `getShellTireState`, `setShellTireState`, `applyShellTire`, `stepShellTires`

---

### `functions/src/soft-cluster-scenario.ts` - A body can own several selections and a selection can own multiple

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply, quaternionNormalize, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, JointAxisControl, NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./world/planar` | `readWorldRotation, readWorldVector, PLANAR_VIEWS` | Import |
| `./continuum/soft-mesh-transfer` | `transferMeshes` | Import |
| `./continuum/soft-pieces` | `SoftPiece` | Import (type-only) |
| `./continuum/common` | `fields` | Import |
| `./continuum/soft-mesh` | `SoftSpring` | Import (type-only) |
| `./continuum/soft-cluster-pieces` | `clusterFragments, Copy` | Import |
| `./continuum/soft-anchor-transfer` | `transferAnchor, SelectionPiece, AnchorTransfer` | Import |
| `./continuum/soft-body` | `SoftBody` | Import (type-only) |
| `./continuum/soft-binding` | `DirectSkinOptions, SoftSkinOptions` | Import (type-only) |
| `./continuum/soft-cluster` | `addSoftCluster, removeSoftCluster, addSoftClusterMesh, removeSoftClusterMesh, setSoftClusterMeshEnabled, setSoftClusterPinned, setSoftClusterMaterial, SoftClusterMaterial, setSoftClusterShapeMatching, getSoftClusterShapeMatching, softClusterMeshes, SoftCluster, SoftClusterMesh, SoftClusterMeshOptions` | Import |
| `./continuum/soft-cluster-joint` | `addSoftClusterJoint, getSoftClusterJointControl, restoreClusterControl, getSoftClusterJointState, restoreSoftClusterJointState, SoftClusterJointState, isSoftClusterJointLive, removeSoftClusterJoint, SoftClusterJoint, SoftClusterJointOptions` | Import |
| `./continuum/soft-cluster-proxy` | `addSoftClusterProxy, canTransferProxy, getSoftClusterProxy, prepareProxyTransfer, restoreGeneratedProxy` | Import |
| `./scenario` | `LoadedScenario` | Import (type-only) |
| `./world/validate` | `requireRecord` | Import |

**Exports:**
- Interfaces: `ScenarioSoftClusterMesh`, `ScenarioSoftCluster`, `ScenarioClusterPiece`, `JointTransfer`
- Types: `ScenarioSoftClusterJoint`
- Functions:

  ```text
  mayTransferClusters, planClusterTransfer, instantiateSoftCluster, getScenarioSoftClusterMesh,
  packSoftClusters, unpackSoftClusters, instantiateSoftClusterJoint, packSoftClusterJoints,
  unpackSoftClusterJoints
  ```


---

### `functions/src/soft-scenario-step.ts` - soft-scenario-step module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-skin-scenario` | `scenarioCollisionSkins, ScenarioSkinPiece` | Import |
| `./soft-skin-scenario` | `scenarioCollisionSkins, ScenarioSkinPiece` | Re-export |
| `./scenario` | `LoadedScenario` | Import (type-only) |
| `./continuum/soft-step` | `stepSoftBodies, SoftStepOptions, SoftStepReport` | Import |
| `./continuum/soft-pieces` | `SoftPiece` | Import (type-only) |
| `./soft-cluster-scenario` | `ScenarioClusterPiece` | Import (type-only) |
| `./soft-cluster-scenario` | `ScenarioClusterPiece` | Re-export (type-only) |
| `./continuum/soft-cluster-joint` | `isSoftClusterJointLive` | Import |
| `./soft-separation` | `divideAfterStep` | Import |

**Exports:**
- Interfaces: `ScenarioSoftStepReport`, `ScenarioSoftStepOptions`
- Functions: `stepScenarioSoftBodies`
- Re-exports: `scenarioCollisionSkins`, `ScenarioSkinPiece`, `ScenarioClusterPiece`

---

### `functions/src/soft-scenario.ts` - soft-scenario module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, JointHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/soft-damage` | `softDamage, restoreSoftDamage` | Import |
| `./continuum/soft-body` | `addSoftBody, attachSoftParticle, setSoftBodyAdditionalPgsIterations, setSoftEdgeProperties, setSoftMaterial, setSoftShapeMatching, setSoftVolumeFactor, setSoftVolumePreservation, SoftBody, SoftBodyOptions` | Import |
| `./continuum/soft-mesh` | `softTriMesh, softSphere, softClothTube, softCloth, softClothAnisotropic, SoftSpring, softDisk, softGrid, softRope, SoftMesh` | Import |
| `./continuum/soft-pending` | `getPendingSoftTears, setPendingSoftTears, SoftTearRequest` | Import |
| `./continuum/soft-cell-split` | `cellSeams, restoreCellSeam, CellSeam` | Import |
| `./continuum/soft-rope-split` | `restoreRopeSeam, ropeSeams, RopeSeam` | Import |
| `./continuum/soft-plastic` | `clearCellFlow, packCellFlow, restoreCellFlow` | Import |
| `./continuum/soft-elastic` | `setSoftElasticity, SoftElasticity` | Import |
| `./continuum/soft-cut` | `tearSoftEdges` | Import |
| `./world/bodies` | `getBodyType` | Import |
| `./joints/joints` | `getJoint` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./world/validate` | `requireRecord` | Import |

**Exports:**
- Interfaces: `ScenarioSoftBody`, `SoftHistory`
- Types: `ScenarioSoftMesh`
- Functions: `instantiateSoftBody`, `packSoftBodies`, `unpackSoftBodies`

---

### `functions/src/soft-separation.ts` - Capture connectivity before local renumbering. The current checkpoint

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-skin-scenario` | `prepareSkinTransfer, ScenarioSkinPiece` | Import |
| `./soft-cluster-scenario` | `mayTransferClusters, planClusterTransfer, ScenarioClusterPiece, JointTransfer` | Import |
| `./continuum/soft-cluster-pieces` | `Copy` | Import (type-only) |
| `./scenario` | `LoadedScenario` | Import (type-only) |
| `./soft-scenario` | `packSoftBodies, unpackSoftBodies, SoftHistory` | Import |
| `./continuum/soft-cut` | `softPieces` | Import |
| `./continuum/soft-pieces` | `fractureGroups, transferSoftPieces, SoftPiece` | Import |

**Exports:**
- Functions: `separateScenarioSoftBody`, `packSeparations`, `restoreSeparations`, `scenarioSoftOrigin`, `scenarioSoftPieces`, `divideAfterStep`

---

### `functions/src/soft-skin-scenario.ts` - Keep a separate identity check for overlapping skins on one body.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./scenario` | `LoadedScenario, ScenarioSoftSkin` | Import (type-only) |
| `./continuum/soft-binding` | `refineSoftSurface, SoftSkin` | Import |
| `./continuum/soft-body` | `SoftBody` | Import (type-only) |
| `./continuum/soft-pieces` | `SoftPiece` | Import (type-only) |
| `./continuum/soft-cluster-pieces` | `Copy` | Import (type-only) |
| `./continuum/soft-mesh-transfer` | `restrictSkin` | Import |

**Exports:**
- Interfaces: `ScenarioSkinPiece`
- Functions: `registerSkin`, `checkSkinBindings`, `scenarioCollisionSkins`, `prepareSkinTransfer`

---

### `functions/src/soil-flow.ts` - soil-flow module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./soil` | `Soil` | Import (type-only) |

**Exports:**
- Interfaces: `BulldozingOptions`
- Functions: `checkFlow`, `transportSoil`

---

### `functions/src/soil-geometry.ts` - soil-geometry module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, ColliderRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./world/handles` | `activeCollider` | Import |
| `./collision/broadphase` | `colliderAabb` | Import |
| `./collision/half-space` | `isHalfSpace` | Import |
| `./collision/pose` | `colliderPose, directionToLocal, pointToLocal, pointToWorld, Pose` | Import |
| `./collision/shape-kernels` | `kernelOf` | Import |
| `./soil` | `Soil` | Import (type-only) |
| `./soil-wheel` | `SoilContactShear, wheelPad` | Import (type-only) |

**Exports:**
- Interfaces: `SoilColliderFootprint`
- Functions: `soilShapes`, `sampleSoilGeometry`

---

### `functions/src/soil-layers.ts` - The upper material has index zero in the stack, even when its palette

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./world/validate` | `readValue` | Import |
| `./soil` | `Soil, SoilMaterial, SoilOptions` | Import (type-only) |

**Exports:**
- Types: `SoilLayer`
- Functions: `checkMaterialIndex`, `materialMap`, `checkLayers`, `contactDepth`, `materialAt`, `localResponse`, `columnResponse`

---

### `functions/src/soil-wheel.ts` - soil-wheel module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar, vector` | Import |

**Exports:**
- Interfaces: `SoilContactShear`, `SoilWheel`
- Functions: `checkedShear`, `wheelPad`

---

### `functions/src/soil.ts` - Advance the terrain once for all rotating cylinder treads.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld, pointToWorld` | Import |
| `./collision/vector` | `add, cross, scale, sub, unit` | Import |
| `./continuum/common` | `fields, finite, scalar, vector` | Import |
| `./dynamics/pending-loads` | `PendingLoads` | Import |
| `./world/bodies` | `getAngularVelocity, getBodyType, getLinearVelocity` | Import |
| `./soil-geometry` | `sampleSoilGeometry, soilShapes, SoilColliderFootprint` | Import |
| `./soil-wheel` | `checkedShear, wheelPad, SoilWheel, SoilContactShear` | Import |
| `./soil-flow` | `checkFlow, transportSoil, BulldozingOptions` | Import |
| `./world/validate` | `readValue` | Import |
| `./soil-layers` | `SoilLayer, checkLayers, checkMaterialIndex, materialMap, materialAt, columnResponse, contactDepth, localResponse` | Import |
| `./soil-wheel` | `SoilWheel, SoilContactShear` | Re-export (type-only) |
| `./soil-layers` | `SoilLayer` | Re-export (type-only) |
| `./soil-geometry` | `SoilColliderFootprint` | Re-export (type-only) |
| `./soil-flow` | `BulldozingOptions` | Re-export (type-only) |

**Exports:**
- Interfaces: `SoilMaterial`, `SoilOptions`, `Soil`, `SoilSample`, `SoilFootprint`, `PrescribedFootprint`, `SoilContact`
- Types: `SoilLoad`
- Functions:

  ```text
  createSoil, soilHeight, soilUnloadedHeight, soilSample, soilMaterialIndex, soilPressureAt,
  soilPressure, stepSoil, previewSoilWheels, stepSoilWheels, validateSoilLoads, previewSoil, applySoil
  ```

- Re-exports: `SoilWheel`, `SoilContactShear`, `SoilLayer`, `SoilColliderFootprint`, `BulldozingOptions`

---

### `functions/src/tensor.ts` - Decode binary64 directly so even subnormal samples retain their exact real value.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World, NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld, directionToLocal` | Import |
| `./collision/vector` | `add, cross, scale, sub` | Import |
| `./world/handles` | `requireSlot` | Import |
| `./world/planar` | `readWorldVector` | Import |
| `./world/bodies` | `getLinearVelocity, getMass` | Import |

**Exports:**
- Interfaces: `UptObservation`, `UptRotationObservation`
- Functions: `uptMechanics`, `uptRotation`, `physlibLean`

---

### `functions/src/tire-envelope.ts` - The circular-segment area is quadratic in radius. A single unit-radius

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, NumericInput, RayHit, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `colliderPose, directionToLocal, directionToWorld, pointToLocal` | Import |
| `./collision/queries` | `queryAabb, QueryFilter` | Import |
| `./collision/shape-kernels` | `kernelOf` | Import |
| `./collision/vector` | `add, cross, dot, scale, sub, unit, Vec` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./tmeasy` | `radialForce, TreadModel` | Import |

**Exports:**
- Interfaces: `TireEnvelopeOptions`, `TireEnvelopeContact`, `TireTreadOptions`, `TireTreadSample`
- Types: `Suspension`
- Functions:

  ```text
  tireFrame, terrain, balancedLift, envelopeContact, treadContact, sampleTireEnvelope, checkedDisc,
  checkStripCount, sampleTireTread
  ```


---

### `functions/src/tire-four-point.ts` - tire-four-point module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `RayHit, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/queries` | `QueryFilter` | Import (type-only) |
| `./collision/vector` | `add, cross, dot, scale, sub, unit, Vec` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./tmeasy` | `radialForce` | Import |
| `./tire-envelope` | `balancedLift, checkedDisc, terrain, tireFrame, TireEnvelopeOptions, Suspension` | Import |

**Exports:**
- Interfaces: `TireFourPointOptions`, `TireFourPointSample`, `TireFourPointContact`
- Functions: `fourPointContact`, `sampleTireFourPoint`

---

### `functions/src/tire-single-point.ts` - tire-single-point module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `RayHit, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/queries` | `QueryFilter` | Import (type-only) |
| `./collision/vector` | `cross, dot, scale, sub, unit, Vec` | Import |
| `./continuum/common` | `fields` | Import |
| `./tmeasy` | `radialForce` | Import |
| `./tire-envelope` | `balancedLift, checkedDisc, terrain, tireFrame, TireEnvelopeOptions, Suspension` | Import |

**Exports:**
- Interfaces: `TireSinglePointContact`
- Functions: `singlePointContact`, `sampleTireSinglePoint`

---

### `functions/src/tires.ts` - tires module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./tmeasy` | `checkTireRadius, checkedTread, hasTread, prepareTread, TMeasyModel, TMsimpleModel, TreadModel` | Import |
| `./pac02` | `Pac02Model, pac02Transport, readRelaxedSlip` | Import |
| `./pac89` | `pac89RollingLimit, Pac89Model` | Import |
| `./world/validate` | `readValue` | Import |
| `./continuum/common` | `fields, scalar` | Import |

**Exports:**
- Interfaces: `TireInput`, `TireForces`
- Types: `TireModel`
- Functions: `checkedTire`, `patchForces`, `evaluateTire`, `stepTMeasyTire`, `stepTMsimpleTire`, `stepPac89Tire`, `stepPac02Tire`

---

### `functions/src/tmeasy.ts` - Slip coordinates are affine in normalized load. Force per unit load is

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./chrono-fiala` | `checkedChronoFiala, fialaLoad, fialaDepth, prepareChronoFiala, ChronoFialaModel` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./pac02` | `Pac02Transport, checkedPac02, preparePac02, bottomingLoad, Pac02Model` | Import |
| `./pac89` | `checkedPac89, preparePac89, Pac89Model` | Import |
| `./tread-state` | `prepareBristles, sineStep` | Import |
| `./world/validate` | `readValue` | Import |
| `./tires` | `TireForces, TireInput, TireModel` | Import (type-only) |

**Exports:**
- Interfaces: `TMsimpleCurve`, `TMeasyCurve`, `TMeasyModel`, `TMsimpleModel`
- Types: `TreadModel`
- Functions:

  ```text
  hasTread, checkedTread, checkTireRadius, radialForce, tmeasyNormalForce, tmsimpleNormalForce,
  pac89NormalForce, pac02NormalForce, prepareTread
  ```


---

### `functions/src/tmsimple.ts` - Per-unit-load slopes, peak and sliding forces at one and two times

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./tmeasy` | `checkedTread, checkTireRadius, TMsimpleCurve` | Import |

**Exports:**
- Interfaces: `TMsimpleEstimateOptions`
- Functions: `estimateTMsimpleTire`

---

### `functions/src/track-arm.ts` - Extrema of a cos(t) + b sin(t) over the full stop interval, including

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, JointHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld, pointToWorld, Pose` | Import |
| `./collision/vector` | `add, cross, dot, length, scale, sub, unit` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointCoordinate, getJointReaction, setJointServo` | Import |
| `./world/bodies` | `addBody, getAngularVelocity` | Import |
| `./world/validate` | `readValue` | Import |
| `./articulated-track` | `TrackWheel` | Import (type-only) |

**Exports:**
- Interfaces: `TrackArmOptions`, `TrackArm`, `TrackArmState`
- Functions: `armGeometry`, `mountTrackArm`, `setTrackArmPreload`, `getTrackArmState`

---

### `functions/src/track-band.ts` - track-band module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./world/validate` | `readValue` | Import |
| `./articulated-track` | `ArticulatedTrackOptions` | Import (type-only) |

**Exports:**
- Interfaces: `TrackBandOptions`, `TrackBand`
- Functions: `bandGeometry`

---

### `functions/src/track-differential.ts` - track-differential module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./vehicle-powertrain` | `CVTPowertrainOptions, MappedPowertrainOptions` | Import (type-only) |

**Exports:**
- Interfaces: `TrackDrivelineOptions`, `TrackDifferentialInput`, `TrackDifferentialTelemetry`
- Functions: `trackDifferential`

---

### `functions/src/track-distance-idler.ts` - Extremal distances from a fixed point to a swept eye occur at a

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, JointHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./articulated-track` | `TrackWheel` | Import (type-only) |
| `./track-arm` | `TrackArm, armGeometry` | Import (type-only) |
| `./collision/pose` | `bodyPose, directionToWorld, pointToWorld, Pose` | Import |
| `./collision/vector` | `add, cross, dot, length, scale, sub, unit` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointCoordinate, getJointReaction, replaceJoint` | Import |
| `./world/bodies` | `addBody, getAngularVelocity` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Interfaces: `TrackDistanceIdlerOptions`, `TrackDistanceIdler`, `TrackDistanceIdlerState`
- Functions: `distanceIdlerGeometry`, `mountDistanceIdler`, `setTrackIdlerDistance`, `getTrackDistanceIdlerState`

---

### `functions/src/track-drive.ts` - Build two belts, a freely rotating input and three friction packs atomically.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, JointHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./articulated-track` | `createArticulatedTrack, ArticulatedTrack, ArticulatedTrackOptions` | Import |
| `./track-route` | `TrackRoute, RoutedTrackOptions` | Import (type-only) |
| `./collision/pose` | `bodyPose, directionToWorld, pointToWorld` | Import |
| `./collision/vector` | `add, neg, scale` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./dynamics/pending-loads` | `PendingLoads, requireEnabledChassis` | Import |
| `./joints/clutch` | `addClutch, getClutchState, setClutch, setTrackBrake, ClutchState` | Import |
| `./joints/clutch-thermal` | `ClutchThermalOptions` | Import (type-only) |
| `./joints/joints` | `addJoint` | Import |
| `./joints/planetary` | `addPlanetary, getPlanetaryState, PlanetaryState` | Import |
| `./world/bodies` | `addBody, getAngularVelocity, getBodyType, isBodyEnabled` | Import |
| `./world/snapshot` | `snapshot, restore` | Import |
| `./world/validate` | `readValue, requireRecord` | Import |

**Exports:**
- Interfaces: `TrackDriveOptions`, `RoutedTrackDriveOptions`, `TrackDrive`, `TrackDriveInput`, `TrackSprocketState`, `TrackDriveState`
- Functions: `createTrackDrive`, `applyTrackDrive`, `getTrackDriveState`

---

### `functions/src/track-ground.ts` - track-ground module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld, pointToWorld` | Import |
| `./collision/vector` | `add, cross, dot, length, scale, sub` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./dynamics/pending-loads` | `PendingLoads` | Import |
| `./dynamics/solver` | `SolvedContact` | Import (type-only) |
| `./world/bodies` | `getAngularVelocity, getLinearVelocity, getBodyType, isBodyEnabled` | Import |
| `./world/step` | `step` | Import |
| `./track-drive` | `applyTrackDrive, getTrackDriveState, TrackDrive, TrackDriveInput, TrackDriveState` | Import |
| `./articulated-track` | `ArticulatedTrack` | Import (type-only) |

**Exports:**
- Interfaces: `TrackGroundState`, `TrackDriveMotion`, `TrackDriveStep`
- Functions: `measureTrackDrive`, `stepTrackDrive`

---

### `functions/src/track-idler.ts` - track-idler module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, JointHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./articulated-track` | `TrackWheel` | Import (type-only) |
| `./collision/pose` | `bodyPose, directionToWorld, pointToWorld, Pose` | Import |
| `./collision/vector` | `add, dot, length, sub, unit` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointCoordinate, getJointReaction, setJointServo` | Import |
| `./world/bodies` | `addBody, getAngularVelocity` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Interfaces: `TrackIdlerOptions`, `TrackIdler`, `TrackIdlerState`
- Functions: `idlerGeometry`, `mountTrackIdler`, `setTrackIdlerPreload`, `getTrackIdlerState`

---

### `functions/src/track-route.ts` - track-route module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./world/validate` | `readValue` | Import |
| `./world/handles` | `MAX_BODIES` | Import |
| `./articulated-track` | `ArticulatedTrackOptions` | Import (type-only) |

**Exports:**
- Interfaces: `TrackRoute`
- Types: `RoutedTrackOptions`
- Functions: `trackOptions`, `trackRoute`

---

### `functions/src/tracks.ts` - Validate the complete sequence of pending loads before committing any

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COMBINE_RULES, CombineRule, BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, colliderPose, directionToWorld, directionToLocal, pointToWorld, Pose` | Import |
| `./collision/queries` | `raycast` | Import |
| `./collision/vector` | `add, cross, dot, neg, scale, sub, unit` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./dynamics/solver` | `COMBINERS` | Import |
| `./dynamics/pending-loads` | `PendingLoads, requireEnabledChassis` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./track-differential` | `trackDifferential, TrackDifferentialTelemetry, TrackDrivelineOptions` | Import |
| `./vehicle-powertrain` | `createMappedPowertrain, previewPowertrain, MappedPowertrain, PowertrainInput, PowertrainTelemetry` | Import |
| `./world/bodies` | `getBodyType, getMass` | Import |
| `./soil` | `applySoil, previewSoil, soilPressureAt, soilSample, Soil, SoilContact` | Import |
| `./articulated-track` | `*` | Re-export |
| `./track-drive` | `*` | Re-export |
| `./track-differential` | `*` | Re-export |
| `./track-ground` | `*` | Re-export |

**Exports:**
- Interfaces: `TrackedVehicleOptions`, `TrackedVehicleInput`, `TrackState`, `TrackedVehicle`, `TrackShoePose`, `TrackContact`, `TrackTelemetry`, `TrackedVehicleTelemetry`
- Types: `TrackSide`
- Functions: `createTrackedVehicle`, `trackShoePoses`, `applyTrackedVehicle`
- Re-exports: `* from ./articulated-track`, `* from ./track-drive`, `* from ./track-differential`, `* from ./track-ground`

---

### `functions/src/tread-state.ts` - tread-state module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./tires` | `TireInput` | Import (type-only) |

**Exports:**
- Functions: `sineStep`, `prepareBristles`

---

### `functions/src/urdf-coupled.ts` - urdf-coupled module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld` | Import |
| `./collision/vector` | `dot` | Import |
| `./dynamics/pending-loads` | `PendingLoads` | Import |
| `./joints/joints` | `getJoint, getJointCoordinate, getJointReaction` | Import |
| `./urdf` | `UrdfRobot` | Import (type-only) |
| `./urdf-motor` | `prepareUrdfMotor, UrdfMotorCommand` | Import |
| `./urdf-transmission` | `TransmissionState` | Import (type-only) |
| `./world/bodies` | `isBodyEnabled` | Import |
| `./world/validate` | `readValue, requireRecord, rejectUnknownKeys` | Import |

**Exports:**
- Interfaces: `CoupledTransmission`, `UrdfCoupledTransmission`
- Types: `TransmissionEffortConvention`, `UrdfTransmissionCommand`
- Functions: `coupledTransmissionToJoints`, `coupledTransmissionToActuators`, `coupledTransmissionSensors`, `getUrdfTransmissionState`, `commandUrdfTransmission`

---

### `functions/src/urdf-mesh.ts` - urdf-mesh module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `massProperties` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderDescriptor, NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/decomposition` | `decomposeMesh` | Import |
| `./collision/terrain` | `triangleMesh` | Import |
| `./world/validate` | `readValue, requireRecord, rejectUnknownKeys` | Import |
| `./collision/vector` | `add, sub` | Import |

**Exports:**
- Interfaces: `UrdfMesh`
- Functions: `meshParts`, `parseUrdfObj`, `parseUrdfStl`

---

### `functions/src/urdf-motor.ts` - Sample a motor command before advancing the world. The position target is

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld, pointToWorld` | Import |
| `./collision/vector` | `neg, scale` | Import |
| `./dynamics/pending-loads` | `PendingLoads` | Import |
| `./joints/joints` | `getJoint, getJointCoordinate, setJointMotor` | Import |
| `./urdf` | `UrdfRobot` | Import (type-only) |
| `./world/validate` | `requireRecord, rejectUnknownKeys` | Import |

**Exports:**
- Types: `UrdfMotorCommand`
- Functions: `commandUrdfMotor`, `driveUrdfMotor`, `prepareUrdfMotor`

---

### `functions/src/urdf-transmission.ts` - urdf-transmission module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./joints/joints` | `getJointCoordinate` | Import |
| `./urdf-coupled` | `getUrdfTransmissionState` | Import |
| `./urdf` | `UrdfRobot` | Import (type-only) |
| `./urdf-motor` | `driveUrdfMotor, UrdfMotorCommand` | Import |
| `./world/validate` | `rejectUnknownKeys, requireRecord` | Import |

**Exports:**
- Interfaces: `UrdfTransmission`, `TransmissionState`
- Functions: `transmissionToJoint`, `transmissionToActuator`, `getUrdfActuatorCoordinate`, `commandUrdfActuator`

---

### `functions/src/urdf.ts` - A fixed frame may omit the inertial element or explicitly specify a

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `eigSym3, gravity, mat3ToQuat, quaternionConjugate, quaternionFromEuler, quaternionFromAxisAngle, quaternionMultiply, quaternionNormalize, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointAxesMask, Aabb, MaterialFieldName, ColliderDescriptor, NumericInput, ShapeDescriptor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./joints/mimic` | `mimicGraph, JointMimic, ResolvedMimic` | Import |
| `./collision/broadphase` | `colliderAabb` | Import |
| `./world/colliders` | `readMaterial` | Import |
| `./urdf-mesh` | `meshParts, UrdfMesh` | Import |
| `./collision/hull` | `frustumHull` | Import |
| `./collision/vector` | `add, cross, neg, scale, unit` | Import |
| `./scenario` | `createScenario, LoadedScenario, ScenarioAsset, ScenarioJoint` | Import |
| `./world/bodies` | `getPosition, getRotation` | Import |
| `./world/validate` | `readValue, rejectUnknownKeys` | Import |
| `./urdf-transmission` | `UrdfTransmission` | Import (type-only) |
| `./urdf-coupled` | `UrdfCoupledTransmission` | Import (type-only) |
| `./urdf-coupled` | `*` | Re-export |
| `./urdf-transmission` | `*` | Re-export |
| `./urdf-motor` | `commandUrdfMotor, UrdfMotorCommand` | Re-export |
| `./urdf-mesh` | `parseUrdfObj, parseUrdfStl, UrdfMesh` | Re-export |

**Exports:**
- Interfaces: `UrdfNode`, `UrdfOptions`, `UrdfPose`, `UrdfRobot`
- Types: `UrdfContactMaterial`
- Functions: `importUrdf`, `urdfLinkPose`, `urdfCollisionBounds`
- Re-exports: `* from ./urdf-coupled`, `* from ./urdf-transmission`, `commandUrdfMotor`, `UrdfMotorCommand`, `parseUrdfObj`, `parseUrdfStl`, `UrdfMesh`

---

### `functions/src/vehicle-axle.ts` - Follow the material point on the selected arm or beam throughout travel.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld, pointToWorld, Pose` | Import |
| `./collision/vector` | `add, cross, dot, length, scale, sub, unit` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointAxisCoordinate, getJointCoordinate, getJointReaction` | Import |
| `./vehicle` | `VehicleOptions` | Import (type-only) |
| `./vehicle-suspension` | `VehicleStrut, VehicleSuspensionOptions` | Import (type-only) |
| `./world/bodies` | `addBody, getAngularVelocity, getBodyType, isBodyEnabled` | Import |
| `./world/validate` | `readValue` | Import |
| `./vehicle-stops` | `attachStops, checkedStops, stopState, VehicleSuspensionStops, VehicleStopState` | Import |

**Exports:**
- Interfaces: `VehicleShockOptions`, `VehicleAntiRollOptions`, `VehicleAxles`, `VehicleAntiRollArm`, `VehicleAntiRollArmState`, `VehicleAntiRollState`, `VehicleShockState`
- Functions: `checkedAxles`, `rearLinkage`, `mountAxles`, `checkAxles`, `shockState`, `barState`

---

### `functions/src/vehicle-cardan.ts` - vehicle-cardan module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionFromAxisAngle, quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointAxesMask, BodyHandle, JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld, pointToWorld, Pose` | Import |
| `./collision/vector` | `add, cross, dot, scale, unit` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointAxisCoordinate, getJointReaction, getUniversalJointState` | Import |
| `./world/bodies` | `addBody, getAngularVelocity, getBodyType, isBodyEnabled` | Import |
| `./world/validate` | `readValue` | Import |
| `./vehicle-column` | `VehicleSteeringRotor` | Import (type-only) |

**Exports:**
- Interfaces: `VehicleCardanOptions`, `VehicleCardan`, `VehicleCardanState`
- Functions: `checkedRotor`, `checkedCardan`, `columnRotor`, `mountCardan`, `checkCardan`, `cardanState`

---

### `functions/src/vehicle-column.ts` - vehicle-column module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld, Pose` | Import |
| `./collision/vector` | `add, dot` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointAxisCoordinate, getJointCoordinate, getJointReaction, replaceJoint, setJointMotor, setJointServo` | Import |
| `./world/bodies` | `getBodyType, getLinearVelocity, isBodyEnabled` | Import |
| `./vehicle-cardan` | `checkedCardan, checkedRotor, columnRotor, mountCardan, checkCardan, cardanState, VehicleCardanOptions, VehicleCardan, VehicleCardanState` | Import |
| `./vehicle-telescope` | `checkedTelescope, checkTelescope, mountTelescope, telescopeState, VehicleTelescopeOptions, VehicleTelescope, VehicleTelescopeState` | Import |
| `./vehicle` | `Vehicle` | Import (type-only) |
| `./vehicle-steering` | `VehicleSteeringOptions` | Import (type-only) |

**Exports:**
- Interfaces: `VehicleSteeringRotor`, `VehicleColumnOptions`, `VehicleSteeringColumn`, `VehicleColumnState`
- Functions: `checkedColumn`, `mountColumn`, `checkColumn`, `commandColumn`, `columnState`, `columnBodies`

---

### `functions/src/vehicle-driveline.ts` - vehicle-driveline module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./joints/clutch` | `ClutchDescriptor, ClutchState` | Import (type-only) |
| `./joints/planetary` | `PlanetaryDescriptor, PlanetaryState` | Import (type-only) |
| `./multibody/loops` | `multibodyPlanetaryState` | Import |
| `./multibody/model` | `createMultibody, multibodyClutchState, setMultibodyClutch, Multibody` | Import |
| `./vehicle-torsion` | `advanceShafts, addFlex, initialTwist, ShaftFlexOptions, ShaftFlexState, ShaftFlexTelemetry, TorsionalLink` | Import |
| `./world/validate` | `readValue` | Import |
| `./vehicle-housing` | `coupleHousing, standHousing, ShaftHousingReaction` | Import |
| `./vehicle-halfshaft` | `appendHalfShafts, corners, transverseShafts, AxleHalfShafts` | Import |

**Exports:**
- Interfaces:

  ```text
  DrivenAxleOptions, ShaftDrivelineOptions, DifferentialLocks, ConicalGearState,
  ShaftDrivelineTelemetry, ShaftNetwork, ShaftDrivelineStand, ShaftDrivelineInput,
  ShaftDrivelineResult
  ```

- Functions: `assembleDriveline`, `shaftLinks`, `applyDifferentialLocks`, `drivelineReactions`, `stepShaftDriveline`
- Constants: `wheelIds`

---

### `functions/src/vehicle-halfshaft.ts` - vehicle-halfshaft module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./vehicle-driveline` | `ShaftDrivelineOptions, ShaftNetwork` | Import (type-only) |
| `./vehicle-torsion` | `initialTwist, ShaftFlexState, TorsionalLink` | Import |

**Exports:**
- Interfaces: `HalfShaftOptions`, `AxleHalfShafts`
- Functions: `transverseShafts`, `appendHalfShafts`
- Constants: `corners`

---

### `functions/src/vehicle-housing.ts` - vehicle-housing module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `choFactor` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld, Pose` | Import |
| `./collision/vector` | `add, cross, dot, scale, sub, Vec` | Import |
| `./dynamics/sample` | `worldInverseInertia` | Import |
| `./world/handles` | `requireSlot` | Import |
| `./world/storage` | `readColumn` | Import |
| `./world/validate` | `readValue` | Import |
| `./world/bodies` | `getAngularVelocity` | Import |
| `./vehicle-spin` | `predictedBearingAxis` | Import |
| `./vehicle` | `VehicleWheel` | Import (type-only) |

**Exports:**
- Interfaces: `ShaftHousingReaction`, `HousingFrame`
- Functions: `standHousing`, `vehicleHousing`, `validateHousing`, `coupleHousing`

---

### `functions/src/vehicle-leaf.ts` - vehicle-leaf module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointAxesMask, BodyHandle, JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld, pointToWorld, Pose` | Import |
| `./collision/vector` | `length, neg, sub, Vec` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointAxisCoordinate, getJointReaction` | Import |
| `./vehicle-stops` | `attachStops, checkedStops, VehicleSuspensionStops` | Import |
| `./world/bodies` | `addBody, getAngularVelocity, getBodyType, getLinearVelocity, isBodyEnabled` | Import |
| `./world/validate` | `readValue` | Import |
| `./vehicle` | `VehicleOptions` | Import (type-only) |

**Exports:**
- Interfaces: `VehicleLeafAxleOptions`, `VehicleLeafAxle`, `VehicleLeafAxleState`
- Functions: `checkedLeafAxle`, `mountAxleTube`, `mountLeafAxle`, `checkAxleTube`, `checkLeafAxle`, `axleTubeState`, `leafAxleState`

---

### `functions/src/vehicle-macpherson.ts` - vehicle-macpherson module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointAxesMask, BodyHandle, JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToLocal, directionToWorld, pointToWorld, Pose` | Import |
| `./collision/vector` | `add, cross, dot, length, scale, sub, unit, Vec` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointCoordinate, getJointAxisCoordinate, getJointReaction` | Import |
| `./vehicle` | `VehicleOptions` | Import (type-only) |
| `./vehicle-stops` | `attachStops, checkedStops, VehicleSuspensionStops` | Import |
| `./vehicle-wishbone` | `VehicleArm` | Import (type-only) |
| `./world/bodies` | `addBody, getAngularVelocity, getBodyType, isBodyEnabled` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Interfaces: `VehicleMacPhersonOptions`, `VehicleMacPherson`, `VehicleMacPhersonState`
- Functions: `checkedMacPherson`, `mountMacPherson`, `checkMacPherson`, `macPhersonState`

---

### `functions/src/vehicle-oil.ts` - End and interval-mean temperature increments for a scalar decay mode

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./joints/clutch-thermal` | `gearboxPack, packCount` | Import |
| `./joints/shaft-gearbox` | `checkGearboxHistory` | Import |
| `./joints/torque-converter` | `checkOilHistory` | Import |
| `./multibody/model` | `Multibody` | Import (type-only) |

**Exports:**
- Interfaces: `OilCirculation`
- Functions: `circulationRate`, `circulateOil`

---

### `functions/src/vehicle-pitman.ts` - vehicle-pitman module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointAxesMask, BodyHandle, JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld, pointToLocal, pointToWorld, Pose` | Import |
| `./collision/vector` | `add, length, sub, Vec` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointAxisCoordinate, getJointCoordinate, getJointReaction` | Import |
| `./vehicle-steering` | `VehicleSteeringOptions` | Import (type-only) |
| `./world/bodies` | `addBody, getAngularVelocity, getBodyType, getLinearVelocity, isBodyEnabled` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Interfaces: `VehiclePitmanOptions`, `VehiclePitman`, `VehiclePitmanState`
- Functions: `checkedPitman`, `mountPitman`, `checkPitman`, `pitmanState`

---

### `functions/src/vehicle-powertrain.ts` - Chrono interpolates output/input, the reciprocal of a PhysJS reduction.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Interfaces:

  ```text
  AutomaticTransmissionOptions, CVTRange, CVTTransmissionOptions, CVTState, MappedPowertrainOptions,
  CVTPowertrainOptions, PowertrainState, MappedPowertrain, PowertrainInput, PowertrainTelemetry
  ```

- Functions: `createMappedPowertrain`, `setPowertrainState`, `previewPowertrain`, `advancePowertrain`

---

### `functions/src/vehicle-shafts.ts` - vehicle-shafts module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./joints/clutch` | `ClutchDescriptor, ClutchState` | Import (type-only) |
| `./joints/planetary` | `PlanetaryDescriptor` | Import (type-only) |
| `./joints/shaft-engine` | `ShaftEngineGovernor, ShaftEngineState` | Import (type-only) |
| `./joints/shaft-gearbox` | `checkGearboxHistory, ShaftGearboxDescriptor, ShaftGearboxState, ShaftGearSelector` | Import |
| `./joints/torque-converter` | `checkOilHistory, TorqueConverterMap, TorqueConverterState` | Import |
| `./vehicle-oil` | `circulateOil, circulationRate, OilCirculation` | Import |
| `./vehicle-driveline` | `applyDifferentialLocks, assembleDriveline, drivelineReactions, shaftLinks, wheelIds, ShaftDrivelineOptions, ShaftDrivelineTelemetry` | Import |
| `./multibody/model` | `createMultibody, multibodyClutchState, multibodyShaftEngineState, multibodyShaftGearboxState, multibodyTorqueConverterState, setMultibodyClutch, setMultibodyShaftEngine, setMultibodyShaftGearbox, Multibody` | Import |
| `./multibody/step` | `trialState` | Import |
| `./vehicle-torsion` | `advanceShafts, TorsionalLink` | Import |
| `./vehicle` | `VehicleInput, VehicleOptions` | Import (type-only) |
| `./world/validate` | `readValue` | Import |
| `./vehicle-housing` | `coupleHousing, HousingFrame` | Import |

**Exports:**
- Interfaces: `VehicleShaftDriveOptions`, `VehicleShaftDriveState`, `VehicleShaftTelemetry`, `VehicleShaftDrive`
- Functions: `createVehicleShaftDrive`, `vehicleShaftState`, `setVehicleShaftState`, `previewVehicleShaftDrive`

---

### `functions/src/vehicle-spin.ts` - vehicle-spin module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionExp, quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `directionToWorld, Pose` | Import |
| `./collision/vector` | `add, scale, sub, Vec` | Import |
| `./world/validate` | `readValue` | Import |
| `./vehicle` | `VehicleOptions` | Import (type-only) |

**Exports:**
- Interfaces: `VehicleSpinReaction`, `VehicleSpinTransport`
- Functions: `steeredAxis`, `initialSpinAxes`, `checkedSpinAxes`, `predictedBearingAxis`, `spinReaction`, `spinTransport`

---

### `functions/src/vehicle-steering.ts` - Hold the lower ball fixed. The outer eye traces a circle about the

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionFromAxisAngle, quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToLocal, directionToWorld, pointToLocal, pointToWorld, Pose` | Import |
| `./collision/vector` | `add, cross, dot, length, scale, sub, unit, Vec` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointCoordinate, getJointReaction, setJointServo` | Import |
| `./vehicle-column` | `checkedColumn, checkColumn, mountColumn, commandColumn, columnState, VehicleSteeringColumn, VehicleColumnOptions, VehicleColumnState` | Import |
| `./vehicle-pitman` | `checkedPitman, checkPitman, mountPitman, pitmanState, VehiclePitman, VehiclePitmanOptions, VehiclePitmanState` | Import |
| `./vehicle-macpherson` | `VehicleMacPhersonOptions` | Import (type-only) |
| `./vehicle` | `Vehicle, VehicleOptions` | Import (type-only) |
| `./vehicle-suspension` | `VehicleStrut` | Import (type-only) |
| `./world/bodies` | `addBody, getAngularVelocity, getBodyType, isBodyEnabled` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Interfaces: `VehicleSteeringOptions`, `VehicleSteeringRack`, `VehicleTieRod`, `VehicleTieRodState`, `VehicleSteeringState`
- Functions:

  ```text
  checkedSteering, rackTravel, knucklePose, mountSteering, checkSteering, commandRack, heading,
  steeringMoment, steeringState
  ```


---

### `functions/src/vehicle-stops.ts` - vehicle-stops module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointHandle, JointRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/vector` | `dot, length` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./joints/joints` | `getJoint, getJointReaction, replaceJoint` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Interfaces: `VehicleStopState`
- Types: `VehicleSuspensionStops`
- Functions: `checkedStops`, `attachStops`, `stopState`

---

### `functions/src/vehicle-suspension.ts` - vehicle-suspension module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointAxesMask, BodyHandle, JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld, pointToWorld` | Import |
| `./collision/vector` | `add, dot, length, scale, sub, unit` | Import |
| `./vehicle-trailing` | `checkedTrailingArm, checkTrailingArm, mountTrailingArm, trailingState, VehicleTrailingArm, VehicleTrailingArmOptions, VehicleTrailingArmState` | Import |
| `./vehicle-leaf` | `checkedLeafAxle, checkLeafAxle, mountLeafAxle, leafAxleState, VehicleLeafAxle, VehicleLeafAxleOptions, VehicleLeafAxleState` | Import |
| `./vehicle-three-link` | `checkedThreeLinkAxle, checkThreeLinkAxle, mountThreeLinkAxle, threeLinkAxleState, VehicleThreeLinkAxle, VehicleThreeLinkAxleOptions, VehicleThreeLinkAxleState` | Import |
| `./vehicle-macpherson` | `checkedMacPherson, checkMacPherson, mountMacPherson, macPhersonState, VehicleMacPherson, VehicleMacPhersonOptions, VehicleMacPhersonState` | Import |
| `./vehicle-column` | `columnBodies` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./dynamics/pending-loads` | `PendingLoads, requireEnabledChassis` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointAxisCoordinate, getJointCoordinate, getJointReaction, setJointServo` | Import |
| `./vehicle-wishbone` | `checkedWishbone, checkWishbone, mountWishbone, wishboneState, VehicleWishboneOptions, VehicleWishbone, VehicleWishboneState` | Import |
| `./vehicle-axle` | `barState, checkedAxles, checkAxles, mountAxles, shockState, VehicleAntiRollArm, VehicleAntiRollOptions, VehicleAxles, VehicleAntiRollState, VehicleShockOptions, VehicleShockState` | Import |
| `./vehicle-steering` | `checkSteering, checkedSteering, commandRack, knucklePose, mountSteering, rackTravel, steeringState, VehicleSteeringOptions, VehicleSteeringRack, VehicleSteeringState, VehicleTieRod` | Import |
| `./vehicle` | `Vehicle, VehicleOptions` | Import (type-only) |
| `./world/bodies` | `addBody, getAngularVelocity, getBodyType, getLinearVelocity, getMass, getPosition, isBodyEnabled, removeBody, setBodyEnabled` | Import |
| `./world/snapshot` | `restore, snapshot` | Import |
| `./world/validate` | `readValue` | Import |
| `./vehicle-stops` | `attachStops, checkedStops, stopState, VehicleSuspensionStops, VehicleStopState` | Import |

**Exports:**
- Interfaces: `VehicleSuspensionOptions`, `VehicleStrut`, `VehicleSuspensionState`
- Functions:

  ```text
  checkedSuspension, mountStruts, checkStruts, strutTarget, getVehicleSuspensionState,
  getVehicleAntiRollState, suspensionBodies, suspensionCornerMass, setVehicleEnabled,
  detachVehicleSuspension, getVehicleSteeringState, setVehicleSteering, setVehicleTelescopeLength,
  applyVehicleHandwheelLoad
  ```


---

### `functions/src/vehicle-telescope.ts` - vehicle-telescope module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToWorld` | Import |
| `./collision/vector` | `dot, scale, sub, unit` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointCoordinate, getJointReaction` | Import |
| `./world/bodies` | `getBodyType, isBodyEnabled` | Import |
| `./world/validate` | `readValue` | Import |
| `./vehicle-cardan` | `checkedRotor, columnRotor` | Import |
| `./vehicle-column` | `VehicleSteeringRotor` | Import (type-only) |
| `./vehicle-stops` | `attachStops, checkedStops, stopState, VehicleStopState, VehicleSuspensionStops` | Import |

**Exports:**
- Interfaces: `VehicleTelescopeOptions`, `VehicleTelescope`, `VehicleTelescopeState`
- Functions: `checkedTelescope`, `mountTelescope`, `checkTelescope`, `telescopeState`

---

### `functions/src/vehicle-three-link.ts` - vehicle-three-link module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToLocal, directionToWorld, pointToWorld, Pose` | Import |
| `./collision/vector` | `add, length, scale, sub, unit, Vec` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointReaction` | Import |
| `./vehicle-leaf` | `axleTubeState, checkedLeafAxle, checkAxleTube, mountAxleTube, VehicleLeafAxleOptions, VehicleLeafAxleState` | Import |
| `./vehicle-trailing` | `trailingHeading` | Import |
| `./vehicle` | `VehicleOptions` | Import (type-only) |
| `./world/bodies` | `addBody, getAngularVelocity, getBodyType, getLinearVelocity, isBodyEnabled` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Interfaces: `VehicleAxleLinkOptions`, `VehicleThreeLinkAxleOptions`, `VehicleAxleLink`, `VehicleThreeLinkAxle`, `VehicleAxleLinkState`, `VehicleThreeLinkAxleState`
- Functions: `checkedThreeLinkAxle`, `mountThreeLinkAxle`, `checkThreeLinkAxle`, `threeLinkAxleState`

---

### `functions/src/vehicle-torsion.ts` - vehicle-torsion module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./continuum/common` | `fields, scalar` | Import |
| `./multibody/dynamics` | `forwardKinematics, jointValues` | Import |
| `./multibody/model` | `Multibody` | Import (type-only) |
| `./multibody/step` | `commitStep, prepareGroupMotion, stepMultibody, trialState, SceneRows` | Import |

**Exports:**
- Interfaces: `ShaftFlexOptions`, `ShaftTwist`, `ShaftFlexState`, `ShaftFlexReaction`, `ShaftFlexTelemetry`, `TorsionalLink`
- Functions: `initialTwist`, `addFlex`, `advanceShafts`

---

### `functions/src/vehicle-trailing.ts` - vehicle-trailing module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToLocal, directionToWorld, pointToWorld, Pose` | Import |
| `./collision/vector` | `add, cross, dot, length, scale, sub, unit, Vec` | Import |
| `./continuum/common` | `fields, scalar, vector` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointCoordinate, getJointReaction` | Import |
| `./vehicle-stops` | `attachStops, checkedStops, VehicleSuspensionStops` | Import |
| `./world/bodies` | `addBody, getAngularVelocity, getBodyType, isBodyEnabled` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Interfaces: `VehicleTrailingArmOptions`, `VehicleTrailingArm`, `VehicleTrailingArmState`
- Functions: `checkedTrailingArm`, `mountTrailingArm`, `checkTrailingArm`, `trailingHeading`, `trailingState`

---

### `functions/src/vehicle-tread.ts` - vehicle-tread module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/queries` | `QueryFilter` | Import (type-only) |
| `./collision/vector` | `add, cross, dot, scale, sub, Vec` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./soil` | `soilUnloadedHeight, Soil` | Import |
| `./tire-envelope` | `terrain, treadContact, TireEnvelopeContact, TireTreadSample` | Import |
| `./pac02` | `pac02Transport` | Import |
| `./pac89` | `pac89RollingLimit` | Import |
| `./tmeasy` | `prepareTread, radialForce, TreadModel` | Import |
| `./tires` | `TireForces` | Import (type-only) |
| `./vehicle` | `VehicleOptions` | Import (type-only) |

**Exports:**
- Interfaces: `VehicleTreadStrip`, `VehicleTreadState`
- Functions: `solveTread`, `mixedTread`

---

### `functions/src/vehicle-wishbone.ts` - vehicle-wishbone module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointAxesMask, BodyHandle, JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, directionToLocal, directionToWorld, pointToWorld, Pose` | Import |
| `./collision/vector` | `add, dot, length, scale, sub` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./joints/joints` | `addJoint, getJoint, getJointAxisCoordinate, getJointCoordinate, getJointReaction, replaceJoint` | Import |
| `./world/bodies` | `addBody, getAngularVelocity, getBodyType, isBodyEnabled` | Import |
| `./world/validate` | `readValue` | Import |

**Exports:**
- Interfaces: `VehicleArmOptions`, `VehicleWishboneOptions`, `VehicleArm`, `VehicleWishbone`, `VehicleArmState`, `VehicleWishboneState`
- Functions: `checkedWishbone`, `mountWishbone`, `checkWishbone`, `wishboneState`

---

### `functions/src/vehicle.ts` - Implicit Euler for slip, wheel momentum and a quarter-car estimate of

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COMBINE_RULES, BodyHandle, CombineRule, RayHit, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./collision/pose` | `bodyPose, colliderPose, directionToWorld, pointToWorld` | Import |
| `./collision/vector` | `add, cross, dot, neg, scale, sub, unit` | Import |
| `./collision/queries` | `raycast, QueryFilter` | Import |
| `./dynamics/solver` | `COMBINERS` | Import |
| `./vehicle-powertrain` | `createMappedPowertrain, previewPowertrain, setPowertrainState, AutomaticTransmissionOptions, CVTTransmissionOptions, MappedPowertrain, PowertrainState, PowertrainTelemetry` | Import |
| `./vehicle-shafts` | `createVehicleShaftDrive, previewVehicleShaftDrive, vehicleShaftState, setVehicleShaftState, VehicleShaftDrive, VehicleShaftDriveOptions, VehicleShaftDriveState, VehicleShaftTelemetry` | Import |
| `./vehicle-spin` | `checkedSpinAxes, initialSpinAxes, steeredAxis, spinReaction, spinTransport, VehicleSpinTransport` | Import |
| `./vehicle-driveline` | `DifferentialLocks` | Import (type-only) |
| `./vehicle-housing` | `vehicleHousing, validateHousing` | Import |
| `./dynamics/pending-loads` | `PendingLoads, requireEnabledChassis` | Import |
| `./vehicle-trailing` | `trailingHeading` | Import |
| `./pac02` | `pac02Transport, readRelaxedSlip` | Import |
| `./pac89` | `pac89RollingLimit` | Import |
| `./tmeasy` | `checkTireRadius, hasTread, prepareTread, radialForce` | Import |
| `./tire-single-point` | `singlePointContact, TireSinglePointContact` | Import |
| `./tire-four-point` | `fourPointContact, TireFourPointContact` | Import |
| `./vehicle-tread` | `mixedTread, solveTread, VehicleTreadState` | Import |
| `./tire-envelope` | `checkStripCount, envelopeContact, tireFrame, TireEnvelopeContact` | Import |
| `./vehicle-steering` | `commandRack, heading, steeringMoment, VehicleSteeringRack` | Import |
| `./vehicle-column` | `columnBodies` | Import |
| `./tires` | `checkedTire, patchForces, TireInput, TireModel, TireForces` | Import |
| `./continuum/common` | `fields, scalar` | Import |
| `./dynamics/actions` | `velocityAtPoint` | Import |
| `./dynamics/controller` | `previewRayWheel, WheelContact` | Import |
| `./world/bodies` | `getBodyType, getMass, getPosition, getLinearVelocity, getAngularVelocity` | Import |
| `./soil` | `stepSoilWheels, Soil, SoilContact, SoilContactShear` | Import |
| `./vehicle-axle` | `rearLinkage` | Import |
| `./soil-wheel` | `checkedShear` | Import |
| `./world/validate` | `readValue` | Import |
| `./vehicle-suspension` | `checkedSuspension, checkStruts, mountStruts, strutTarget, suspensionBodies, suspensionCornerMass, VehicleStrut, VehicleSuspensionOptions` | Import |
| `./vehicle-suspension` | `getVehicleSuspensionState, getVehicleAntiRollState, getVehicleSteeringState, setVehicleSteering, setVehicleTelescopeLength, applyVehicleHandwheelLoad, setVehicleEnabled, detachVehicleSuspension, VehicleStrut, VehicleSuspensionOptions, VehicleSuspensionState` | Re-export |
| `./vehicle-driveline` | `stepShaftDriveline, DrivenAxleOptions, ShaftDrivelineOptions, DifferentialLocks, ConicalGearState, ShaftDrivelineTelemetry, ShaftDrivelineStand, ShaftDrivelineInput, ShaftDrivelineResult` | Re-export |
| `./vehicle-torsion` | `ShaftFlexOptions, ShaftTwist, ShaftFlexState, ShaftFlexReaction, ShaftFlexTelemetry` | Re-export (type-only) |
| `./vehicle-housing` | `ShaftHousingReaction` | Re-export (type-only) |
| `./vehicle-halfshaft` | `HalfShaftOptions, AxleHalfShafts` | Re-export (type-only) |
| `./vehicle-powertrain` | `*` | Re-export |
| `./vehicle-spin` | `VehicleSpinReaction, VehicleSpinTransport` | Re-export (type-only) |
| `./vehicle-shafts` | `VehicleShaftDrive, VehicleShaftDriveOptions, VehicleShaftDriveState, VehicleShaftTelemetry` | Re-export (type-only) |
| `./vehicle-telescope` | `VehicleTelescope, VehicleTelescopeOptions, VehicleTelescopeState` | Re-export (type-only) |
| `./vehicle-trailing` | `VehicleTrailingArmOptions, VehicleTrailingArm, VehicleTrailingArmState` | Re-export (type-only) |
| `./vehicle-three-link` | `VehicleThreeLinkAxleOptions, VehicleThreeLinkAxle, VehicleThreeLinkAxleState, VehicleAxleLink, VehicleAxleLinkOptions, VehicleAxleLinkState` | Re-export (type-only) |
| `./vehicle-macpherson` | `VehicleMacPherson, VehicleMacPhersonState, VehicleMacPhersonOptions` | Re-export (type-only) |
| `./vehicle-leaf` | `VehicleLeafAxleOptions, VehicleLeafAxle, VehicleLeafAxleState` | Re-export (type-only) |
| `./vehicle-tread` | `VehicleTreadState, VehicleTreadStrip` | Re-export (type-only) |
| `./vehicle-cardan` | `VehicleCardan, VehicleCardanOptions, VehicleCardanState` | Re-export (type-only) |
| `./vehicle-stops` | `VehicleSuspensionStops, VehicleStopState` | Re-export (type-only) |
| `./vehicle-column` | `VehicleColumnOptions, VehicleSteeringColumn, VehicleColumnState, VehicleSteeringRotor` | Re-export (type-only) |
| `./vehicle-pitman` | `VehiclePitman, VehiclePitmanState, VehiclePitmanOptions` | Re-export (type-only) |
| `./vehicle-steering` | `VehicleSteeringOptions, VehicleSteeringRack, VehicleSteeringState, VehicleTieRod, VehicleTieRodState` | Re-export (type-only) |
| `./vehicle-axle` | `VehicleAntiRollArm, VehicleAntiRollArmState, VehicleAntiRollOptions, VehicleAntiRollState, VehicleAxles, VehicleShockOptions, VehicleShockState` | Re-export (type-only) |
| `./vehicle-wishbone` | `VehicleArmOptions, VehicleArm, VehicleArmState, VehicleWishboneOptions, VehicleWishbone, VehicleWishboneState` | Re-export (type-only) |

**Exports:**
- Interfaces: `VehicleOptions`, `Vehicle`, `VehicleInput`, `VehicleWheel`, `VehicleTelemetry`, `VehicleState`, `CVTVehicleOptions`
- Functions: `getVehicleState`, `setVehicleState`, `createVehicle`, `applyVehicle`
- Re-exports:

  ```text
  getVehicleSuspensionState, getVehicleAntiRollState, getVehicleSteeringState, setVehicleSteering,
  setVehicleTelescopeLength, applyVehicleHandwheelLoad, setVehicleEnabled, detachVehicleSuspension,
  VehicleStrut, VehicleSuspensionOptions, VehicleSuspensionState, stepShaftDriveline,
  DrivenAxleOptions, ShaftDrivelineOptions, DifferentialLocks, ConicalGearState,
  ShaftDrivelineTelemetry, ShaftDrivelineStand, ShaftDrivelineInput, ShaftDrivelineResult,
  ShaftFlexOptions, ShaftTwist, ShaftFlexState, ShaftFlexReaction, ShaftFlexTelemetry,
  ShaftHousingReaction, HalfShaftOptions, AxleHalfShafts, * from ./vehicle-powertrain,
  VehicleSpinReaction, VehicleSpinTransport, VehicleShaftDrive, VehicleShaftDriveOptions,
  VehicleShaftDriveState, VehicleShaftTelemetry, VehicleTelescope, VehicleTelescopeOptions,
  VehicleTelescopeState, VehicleTrailingArmOptions, VehicleTrailingArm, VehicleTrailingArmState,
  VehicleThreeLinkAxleOptions, VehicleThreeLinkAxle, VehicleThreeLinkAxleState, VehicleAxleLink,
  VehicleAxleLinkOptions, VehicleAxleLinkState, VehicleMacPherson, VehicleMacPhersonState,
  VehicleMacPhersonOptions, VehicleLeafAxleOptions, VehicleLeafAxle, VehicleLeafAxleState,
  VehicleTreadState, VehicleTreadStrip, VehicleCardan, VehicleCardanOptions, VehicleCardanState,
  VehicleSuspensionStops, VehicleStopState, VehicleColumnOptions, VehicleSteeringColumn,
  VehicleColumnState, VehicleSteeringRotor, VehiclePitman, VehiclePitmanState, VehiclePitmanOptions,
  VehicleSteeringOptions, VehicleSteeringRack, VehicleSteeringState, VehicleTieRod,
  VehicleTieRodState, VehicleAntiRollArm, VehicleAntiRollArmState, VehicleAntiRollOptions,
  VehicleAntiRollState, VehicleAxles, VehicleShockOptions, VehicleShockState, VehicleArmOptions,
  VehicleArm, VehicleArmState, VehicleWishboneOptions, VehicleWishbone, VehicleWishboneState
  ```


---

### `functions/src/wasm-bytes.ts` - Generated by bun run build:wasm from assembly/integrate.ts.

**Exports:**
- Constants: `kernelBytes`, `simdKernelBytes`

---

### `functions/src/wasm.ts` - Compiles the embedded AssemblyScript integrator once. Reuse the returned

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_TYPES, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./world/handles` | `disabledSlot` | Import |
| `./dynamics/solver` | `applyImpulse, Row, PairProjector` | Import |
| `./dynamics/integrators` | `INTEGRATORS, positionModel` | Import |
| `./dynamics/persistent-loads` | `loadAtSlot` | Import |
| `./dynamics/sample` | `loadSample, SAMPLE_LAYOUT, torqueAcceleration` | Import |
| `./world/step` | `advanceVelocity, advancePosition, step, stepWithPhases` | Import |
| `./wasm-bytes` | `kernelBytes, simdKernelBytes` | Import |

**Exports:**
- Interfaces: `WasmOptions`, `RigidPhases`
- Types: `WasmStepper`
- Functions: `scenePhases`, `createWasmStepper`, `createWasmPhases`

---

### `functions/src/wmm2025.ts` - NOAA NCEI / British Geological Survey, WMM-2025 (13 November 2024).

**Exports:**
- Constants: `coefficients`

---

<a id="functions-collision-dependencies"></a>

## Functions/collision Dependencies

### `functions/src/collision/box-cylinder.ts` - box-cylinder module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderRecord, ShapeDescriptor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./contacts` | `ContactPair` | Import (type-only) |
| `./gjk` | `GjkSampling` | Import (type-only) |
| `./proxy` | `Proxy` | Import (type-only) |
| `./pose` | `directionToLocal, pointToWorld` | Import |
| `./round` | `roundSupport` | Import |
| `./vector` | `neg, Vec` | Import |

**Exports:**
- Functions: `rollerSeedValid`, `boxCylinderPair`, `rollerContactShape`, `rollerSampling`

---

### `functions/src/collision/box-plane.ts` - box-plane module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderRecord` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./contacts` | `ContactPair` | Import (type-only) |
| `./half-space` | `planeAt` | Import |
| `./pose` | `directionToLocal` | Import |
| `./proxy` | `Proxy` | Import (type-only) |
| `./vector` | `add, scale` | Import |

**Exports:**
- Functions: `boxPlanePair`, `envelopeBox`, `envelopeFeature`

---

### `functions/src/collision/broadphase.ts` - Broadphase with sweep-and-prune or a dynamic AABB tree. In the sweep, colliders are

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ActiveCollisionTypes, BODY_TYPES, Aabb, CachedManifold, ContactManifold, ColliderHandle, BodyHandle, ColliderRecord, InteractionGroups, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./dynamic-tree` | `createDynamicTree, aabbOverlap, DynamicTree` | Import |
| `./group-masks` | `FULL_MASK, groupsEqual` | Import |
| `./interaction` | `acceptsBodyTypes` | Import |
| `../joints/joints` | `jointExcludes` | Import |
| `../world/handles` | `requireSlot, activeCollider` | Import |
| `./half-space` | `halfSpaceBounds, isHalfSpace, planeAt, touchesPlane` | Import |
| `./skin` | `contactPadding` | Import |
| `./pocket` | `trackPair` | Import |
| `./shape-kernels` | `kernelOf` | Import |
| `./vector` | `dot, neg` | Import |
| `./pose` | `colliderPose, Pose` | Import |

**Exports:**
- Interfaces: `RetainedPairs`
- Functions:

  ```text
  treeMask, groupsMatch, poseAabb, colliderAabb, contactAabb, sweepAndPrune, eligiblePair,
  resetBroadphaseTree, treePairs
  ```


---

### `functions/src/collision/chain-patch.ts` - chain-patch module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, ColliderRecord, ContactPoint` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./narrowphase` | `Proximity` | Import (type-only) |
| `./proxy` | `Proxy` | Import (type-only) |
| `./vector` | `add, dot, length, neg, scale, sub, unit, Vec` | Import |

**Exports:**
- Functions: `chainPatch`

---

### `functions/src/collision/chain.ts` - A right-facing convex corner has a fan of possible outward normals. Split

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, ColliderDescriptor, ColliderRecord, NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue` | Import |
| `./narrowphase` | `Proximity` | Import (type-only) |
| `./proxy` | `Proxy` | Import (type-only) |
| `./vector` | `cross, dot, length, neg, sub, Vec` | Import |

**Exports:**
- Functions: `checkCornerPolicy`, `chainSettings`, `acceptChainRay`, `acceptChainContact`

---

### `functions/src/collision/character-box.ts` - Ordered character contacts for box faces. Unlike the reduced rigid

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./pose` | `directionToLocal, pointToLocal, pointToWorld, Pose` | Import |
| `./vector` | `add, cross, dot, neg, scale, sub, Vec` | Import |

**Exports:**
- Functions: `boxFacePatch`

---

### `functions/src/collision/compound-faces.ts` - A single shared vertex or edge must not mask a ledge. In the common

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `convexHull3D` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderRecord, ColliderHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./broadphase` | `groupsEqual` | Import |
| `./pose` | `makePose, pointToLocal, pointToWorld, directionToLocal, directionToWorld` | Import |
| `./vector` | `add, cross, dot, length, scale, sub, unit, Vec` | Import |

**Exports:**
- Types: `SurfaceRecord`
- Functions: `compoundFaces`, `coversWitness`

---

### `functions/src/collision/contact-simplex.ts` - Never trust local coordinates from workers or old snapshots. Reconstruct

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `SOLVER_DEFAULTS, ColliderHandle, ContactSimplex, ContactSimplexState, ShapeDescriptor, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./contacts` | `ContactPair` | Import (type-only) |
| `./simplex-cache` | `SimplexWork` | Import (type-only) |
| `./vector` | `Vec` | Import (type-only) |

**Exports:**
- Interfaces: `ContactSimplexStats`, `ContactSimplexCache`, `SimplexSlot`
- Types: `SweepPass`
- Functions:

  ```text
  createContactSimplexCache, setContactSimplexCaching, isContactSimplexCachingEnabled,
  getContactSimplexStats, vertexCount, validSimplex, startContactSearch, endContactSearch,
  simplexPass, sweepPass
  ```


---

### `functions/src/collision/contacts.ts` - Every contact in the world, one manifold per touching collider pair, sorted

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, SolverFlags, ColliderRecord, ColliderHandle, BodyHandle, CachedManifold, ContactManifold, ContactPoint, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |
| `../world/handles` | `requireSlot` | Import |
| `../world/planar` | `isPlanar` | Import |
| `./contact-simplex` | `startContactSearch, endContactSearch, simplexPass, SimplexSlot, ContactSimplexCache` | Import |
| `./interaction` | `filterPair, PairHooks` | Import |
| `./recycle` | `transport, getContactRecycleDistance` | Import |
| `./voxel-contact` | `hasVoxelLinks` | Import |
| `./surface-contact` | `contactFaces, acceptSurfaceContact, resolveSurfaceContact` | Import |
| `./triangle-edges` | `TriangleEdgePass` | Import (type-only) |
| `./vector` | `neg` | Import |
| `./chain-patch` | `chainPatch` | Import |
| `./skin` | `pairSkin, skinRoundoff` | Import |
| `./broadphase` | `sweepAndPrune, treePairs, RetainedPairs` | Import |
| `./narrowphase` | `manifoldPoints, projectedTriangleManifold, proximity, witnessPoint` | Import |
| `./pose` | `colliderPose, Pose` | Import |
| `./proxy` | `shapeProxy, Proxy` | Import |
| `./pocket` | `pocketContact, trackPair` | Import |
| `./roller-patch` | `rollerPatch` | Import |
| `./box-cylinder` | `boxCylinderPair, rollerContactShape, rollerSampling, rollerSeedValid` | Import |
| `./box-plane` | `boxPlanePair, envelopeBox, envelopeFeature` | Import |

**Exports:**
- Interfaces: `ContactOptions`
- Types: `ContactPair`
- Functions: `findContacts`, `pairMargin`, `testContact`, `planContacts`
- Constants: `colliderProxy`

---

### `functions/src/collision/cubic-motion.ts` - The left Jacobian of the exponential map converts the derivative of

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionExp, quaternionMultiply, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue` | Import |
| `./prescribed-motion` | `prescribedSegment, waypointSegment, checkTrajectory, MotionTrajectory` | Import |
| `./pose` | `makePose` | Import |
| `./rigid-sweep` | `Motion` | Import (type-only) |
| `./vector` | `add, cross, length, scale, sub, Vec` | Import |

**Exports:**
- Interfaces: `MotionTangents`
- Functions: `curvedMotion`

---

### `functions/src/collision/decompose-planar.ts` - decompose-planar module

**Exports:**
- Functions: `boundary`, `partitionLoops`
- Constants: `EPS`

---

### `functions/src/collision/decompose-volume.ts` - decompose-volume module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./decompose-planar` | `boundary, EPS` | Import |
| `./vector` | `cross, dot, length, sub` | Import |

**Exports:**
- Functions: `closedMesh`, `partitionMesh`, `sampleMesh`

---

### `functions/src/collision/decomposition.ts` - decomposition module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `massProperties` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `MATERIAL_FIELDS, ColliderDescriptor, NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |
| `./decompose-planar` | `EPS, partitionLoops` | Import |
| `./decompose-volume` | `closedMesh, partitionMesh, sampleMesh` | Import |
| `./shapes` | `validateShape` | Import |
| `./terrain` | `SurfaceOptions` | Import (type-only) |

**Exports:**
- Interfaces: `DecompositionOptions`, `PolygonDecompositionOptions`, `MeshDecompositionOptions`
- Types: `DecompositionVertices`, `ConvexDecompositionOptions`
- Functions: `decomposePolygon`, `decomposeMesh`, `convexDecomposition`

---

### `functions/src/collision/dynamic-tree.ts` - Nearer-child-first ray traversal supporting finite or infinite maxDistance.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `Aabb` |

**Exports:**
- Interfaces: `TreeHit`, `DynamicTree`
- Functions: `aabbOverlap`, `createDynamicTree`

---

### `functions/src/collision/gjk.ts` - GJK distance and EPA penetration on the Minkowski difference `A - B` of two

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `det, lusolve` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./proxy` | `Proxy` | Import (type-only) |
| `./pose` | `directionToLocal, pointToWorld` | Import |
| `./shape-kernels` | `kernelOf` | Import |
| `./simplex-cache` | `rememberSimplex, SimplexWork, SpatialPair` | Import |
| `./vector` | `AXES, add, cross, dot, length, neg, scale, sub, unit, Vec` | Import |

**Exports:**
- Interfaces: `GjkResult`, `EpaResult`, `GjkSampling`
- Functions: `gjk`, `epa`

---

### `functions/src/collision/group-masks.ts` - group-masks module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `GroupMask, InteractionGroups` |

**Exports:**
- Functions: `groupsEqual`
- Constants: `FULL_MASK`

---

### `functions/src/collision/half-space.ts` - half-space module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `Aabb, ShapeDescriptor, HalfSpaceShape, HalfSpace2dShape` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./kernels` | `ShapeKernel` | Import (type-only) |
| `./pose` | `directionToWorld, Pose` | Import |
| `./vector` | `cross, dot, neg, sub, unit, Vec` | Import |

**Exports:**
- Functions: `isHalfSpace`, `halfSpaceNormal`, `planeAt`, `halfSpaceBounds`, `touchesPlane`, `sharedSpace`
- Constants: `HALF_SPACE_KERNEL`

---

### `functions/src/collision/hull.ts` - Shapes held by the world are immutable. A geometry edit replaces the

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `convexHull2D, convexHull3D` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ConvexPolyhedronShape` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./kernels` | `ShapeKernel` | Import (type-only) |
| `./vector` | `AXES, add, scale, cross, sub, dot, neg, unit, Vec` | Import |

**Exports:**
- Functions: `hullTriangles`, `checkHullIndices`, `hullPerimeter`, `hullInnerRadius`, `frustumHull`
- Constants: `HULL_KERNEL`

---

### `functions/src/collision/interaction.ts` - Four rows by four columns. The public masks use the Rapier body encoding,

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ActiveCollisionTypes, ActiveEvents, ActiveHooks, SolverFlags, BodyHandle, ColliderHandle, BODY_TYPES, BodyTypeName, ColliderRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/handles` | `requireSlot` | Import |

**Exports:**
- Interfaces: `PairHooks`
- Functions: `checkedMask`, `acceptsBodyTypes`, `wantsTransitions`, `forceThreshold`, `filterPair`

---

### `functions/src/collision/jobs.ts` - Each slot contains a count, normal and up to four (position, depth) tuples.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, ContactPoint, ContactManifold` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./contact-simplex` | `validSimplex, vertexCount, SimplexSlot` | Import |
| `./contacts` | `pairMargin, testContact, ContactPair` | Import |
| `./half-space` | `isHalfSpace` | Import |
| `./skin` | `pairSkin` | Import |
| `./shape-kernels` | `kernelOf` | Import |

**Exports:**
- Interfaces: `CollisionJob`
- Functions: `solveCollisionJob`, `readCollisionResult`

---

### `functions/src/collision/kernels.ts` - Shape kernels: the collision behaviour of each `SHAPES` row, in the shape's

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `segmentSegmentClosest` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, BoxShape, CapsuleShape, ShapeDescriptor, SphereShape` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./vector` | `AXES, add, dot, length, scale, sub, unit, Vec` | Import |

**Exports:**
- Interfaces: `LocalHit`, `ShapeKernel`
- Constants: `SPHERE_KERNEL`, `CAPSULE_KERNEL`, `BOX_KERNEL`

---

### `functions/src/collision/kernels2d.ts` - Kernels of the 2-D shapes, in the 3-D embedding of a `dims: 2` world. Each

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, Capsule2dShape, CircleShape, PolygonShape, RectangleShape` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./kernels` | `BOX_KERNEL, CAPSULE_KERNEL, SPHERE_KERNEL, ShapeKernel` | Import |
| `./vector` | `cross, dot, scale, sub` | Import |

**Exports:**
- Constants: `KERNELS_2D`

---

### `functions/src/collision/local-ray.ts` - local-ray module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, ShapeDescriptor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./half-space` | `halfSpaceNormal, isHalfSpace` | Import |
| `./shape-kernels` | `kernelOf` | Import |
| `./pose` | `directionToLocal, directionToWorld, pointToLocal, Pose` | Import |
| `./projection` | `rayFeature, ShapeFeature` | Import |
| `./vector` | `add, dot, length, neg, scale, Vec` | Import |

**Exports:**
- Interfaces: `SurfaceRayOptions`, `SurfaceRayHit`
- Functions: `normalizeRay`, `checkRayOptions`, `rayOnPose`

---

### `functions/src/collision/narrowphase.ts` - Narrowphase: the separation of two proxies and their contact manifold. The

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `segmentSegmentClosest` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, ContactPoint` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./planar` | `planarCores, planarFeature` | Import |
| `./gjk` | `epa, gjk, GjkSampling` | Import |
| `./simplex-cache` | `SimplexWork` | Import (type-only) |
| `./proxy` | `isAnalytic, Proxy` | Import |
| `./vector` | `AXES, add, cross, dot, length, neg, scale, sub, unit, Vec` | Import |

**Exports:**
- Interfaces: `Proximity`
- Functions: `proximity`, `clip`, `witnessPoint`, `manifoldPoints`, `projectedTriangleManifold`

---

### `functions/src/collision/offset-ray.ts` - The residual is the ray sample minus its projection onto the closed

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./kernels` | `BOX_KERNEL, LocalHit` | Import |
| `./vector` | `add, dot, length, neg, scale, unit, Vec` | Import |

**Exports:**
- Functions: `offsetRay`

---

### `functions/src/collision/planar.ts` - Traverse a convex core from its lowest, leftmost vertex. The directions

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./vector` | `add, dot, length, neg, scale, sub, unit, Vec` | Import |
| `./simplex-cache` | `rememberSimplex, PlanarPair, SimplexWork` | Import |

**Exports:**
- Functions: `planarCores`, `planarFeature`

---

### `functions/src/collision/planes.ts` - Project a desired displacement onto ordered contact planes. Each plane

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue` | Import |
| `./vector` | `add, dot, length, scale` | Import |

**Exports:**
- Interfaces: `CollisionPlane`, `PlaneSolverResult`
- Types: `SolvedPlane`
- Functions: `solvePlanes`, `clipVector`
- Constants: `moverSlop`

---

### `functions/src/collision/pocket.ts` - pocket module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderRecord, ContactManifold` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./contacts` | `ContactPair` | Import (type-only) |
| `./pose` | `directionToLocal, directionToWorld, pointToLocal, pointToWorld` | Import |
| `./skin` | `pairSkin` | Import |
| `./vector` | `neg` | Import |

**Exports:**
- Functions: `trackPair`, `pocketContact`

---

### `functions/src/collision/pose.ts` - Rigid body and collider poses for collision.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionMultiply, quaternionNormalize, quaternionRotate, quatRotate, quaternionToRotationMatrix` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, BodyHandle, ColliderRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/handles` | `requireSlot` | Import |
| `../world/storage` | `readColumn` | Import |
| `./vector` | `add, sub, Vec` | Import |

**Exports:**
- Interfaces: `Pose`
- Functions: `makePose`, `bodyPose`, `colliderPose`, `composeColliderPose`
- Constants: `directionToWorld`, `directionToLocal`, `pointToWorld`, `pointToLocal`

---

### `functions/src/collision/prescribed-motion.ts` - prescribed-motion module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |
| `./vector` | `add, length, scale, sub, Vec` | Import |

**Exports:**
- Interfaces: `MotionProfile`, `MotionWaypoint`, `MotionTrajectory`
- Functions: `checkTrajectory`, `prescribedSegment`, `waypointSegment`

---

### `functions/src/collision/projection.ts` - The closest core point q determines the surface witness q + radius*n.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput, ShapeDescriptor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./half-space` | `halfSpaceNormal` | Import |
| `./pose` | `directionToWorld, pointToLocal, pointToWorld, Pose` | Import |
| `./rounded-cone` | `coneProfile` | Import |
| `./rounded-hull` | `roundedMesh` | Import |
| `./vector` | `add, cross, dot, length, neg, scale, sub, unit, Vec` | Import |

**Exports:**
- Interfaces: `ShapeFeature`, `SurfaceProjection`
- Functions: `boundaryProjection`, `rayFeature`

---

### `functions/src/collision/proxy.ts` - Collision proxies: a shape placed in the world, seen by the narrowphase only

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_CORES, SHAPES, CollisionCoreName, ShapeDescriptor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./half-space` | `isHalfSpace, planeAt` | Import |
| `./shape-kernels` | `kernelOf` | Import |
| `./pose` | `directionToLocal, directionToWorld, pointToWorld, Pose` | Import |
| `./vector` | `cross, sub, unit, Vec` | Import |

**Exports:**
- Interfaces: `Proxy`
- Functions: `shapeProxy`, `pointProxy`
- Constants: `isAnalytic`

---

### `functions/src/collision/queries.ts` - Scene queries: `raycast`, `overlap` and `pointQuery`. Each tests the

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, ColliderRecord, NumericInput, RayHit, ShapeDescriptor, World` |
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, COLLISION_DEFAULTS` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./local-ray` | `checkRayOptions, normalizeRay, rayOnPose, SurfaceRayOptions` | Import |
| `./local-ray` | `SurfaceRayOptions, SurfaceRayHit` | Re-export (type-only) |
| `./projection` | `boundaryProjection, SurfaceProjection, ShapeFeature` | Import |
| `../world/planar` | `readWorldRotation, readWorldVector` | Import |
| `../world/validate` | `readValue` | Import |
| `./broadphase` | `aabbOverlap, colliderAabb, poseAabb` | Import |
| `./contacts` | `colliderProxy` | Import |
| `./half-space` | `halfSpaceBounds, isHalfSpace, planeAt, sharedSpace, touchesPlane` | Import |
| `./shape-kernels` | `kernelOf` | Import |
| `./narrowphase` | `proximity, manifoldPoints` | Import |
| `./pose` | `bodyPose, colliderPose, composeColliderPose, directionToLocal, directionToWorld, makePose` | Import |
| `./proxy` | `pointProxy, shapeProxy, Proxy` | Import |
| `../world/colliders` | `copyShape, requireWorldShape` | Import |
| `./shapes` | `validateShape` | Import |
| `./surface-contact` | `contactFaces, acceptSurfaceContact` | Import |
| `./voxel-contact` | `hasVoxelLinks` | Import |
| `./chain` | `acceptChainContact, acceptChainRay` | Import |
| `./triangle-edges` | `acceptTriangleRay, resolveTriangleContact, TriangleEdgePass` | Import |
| `./sweep` | `sweep` | Import |
| `./rigid-sweep` | `rigidMotion, castMotion, rigidSweep` | Import |
| `./sweep-target` | `sweepTarget` | Import |
| `./vector` | `add, cross, scale, length, neg, sub, unit` | Import |
| `./planes` | `moverSlop, CollisionPlane` | Import |
| `./query-bvh` | `isFiniteAabb, mergeSortedHandles, queryTreeMask, syncQueryBvh, useLinearQuery, LiveQueryBvh` | Import |
| `./character-box` | `boxFacePatch` | Import |
| `./projection` | `ShapeFeature, SurfaceProjection` | Re-export (type-only) |
| `./query-filter` | `candidates, passesFilter, prepareFilter, QueryFilter` | Import |
| `./query-filter` | `QueryFilter` | Re-export (type-only) |
| `./prescribed-motion` | `MotionTrajectory` | Import (type-only) |
| `./cubic-motion` | `MotionTangents` | Import (type-only) |

**Exports:**
- Interfaces:

  ```text
  RayOptions, SceneRayHit, RayCastHit, CastVisit, OverlapVisit, BodyOverlapOptions, MoverOptions,
  MoverPlane, PointProjection, ProjectionOptions, FeatureProjection, ShapeHit, ShapeCastHit,
  CastOptions, MoverCastOptions, MoverCastResult
  ```

- Types: `OverlapVisitor`
- Functions:

  ```text
  raycast, raycastAll, visitRayHits, overlap, visitOverlaps, overlapBody, characterContacts,
  characterContactPatches, collideMover, pointQuery, visitPointHits, queryAabb, visitAabb,
  projectPointAndGetFeature, projectPoint, castMover, shapeCast, shapeCastAll, visitShapeHits
  ```

- Re-exports: `SurfaceRayOptions`, `SurfaceRayHit`, `ShapeFeature`, `SurfaceProjection`, `QueryFilter`

---

### `functions/src/collision/query-bvh.ts` - Lazy, incrementally synchronized DynamicTree BVH for live scene queries.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_TYPES, Aabb, BodyHandle, ColliderHandle, ColliderRecord, InteractionGroups, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/handles` | `activeCollider, slotOf` | Import |
| `./broadphase` | `colliderAabb, treeMask` | Import |
| `./dynamic-tree` | `createDynamicTree, DynamicTree` | Import |
| `./half-space` | `isHalfSpace` | Import |

**Exports:**
- Interfaces: `LiveQueryBvh`
- Functions:

  ```text
  markPreFilteredScene, isPreFilteredScene, useLinearQuery, markQueryBodyDirty,
  markQueryColliderDirty, resetQueryBvh, isFiniteAabb, queryTreeMask, mergeSortedHandles, syncQueryBvh
  ```


---

### `functions/src/collision/query-filter.ts` - query-filter module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `QueryFilterFlags, BodyHandle, BodyTypeName, ColliderHandle, ColliderRecord, InteractionGroups, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/bodies` | `getBodyType` | Import |
| `../world/handles` | `activeCollider` | Import |
| `./interaction` | `checkedMask` | Import |
| `./broadphase` | `groupsMatch` | Import |

**Exports:**
- Interfaces: `QueryFilter`
- Functions: `prepareFilter`, `passesFilter`

---

### `functions/src/collision/query-index.ts` - query-index module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, COLLISION_DEFAULTS, Aabb, ColliderHandle, ColliderRecord, NumericInput, ShapeDescriptor, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/handles` | `activeCollider` | Import |
| `../world/colliders` | `copyShape, requireWorldShape` | Import |
| `../world/planar` | `PLANAR_VIEWS, readWorldRotation, readWorldVector` | Import |
| `./broadphase` | `aabbOverlap, colliderAabb, poseAabb` | Import |
| `./pose` | `bodyPose, composeColliderPose, makePose` | Import |
| `./rigid-sweep` | `castMotion` | Import |
| `./half-space` | `halfSpaceBounds, isHalfSpace` | Import |
| `./planes` | `moverSlop` | Import |
| `./shape-kernels` | `kernelOf` | Import |
| `./shapes` | `validateShape` | Import |
| `./local-ray` | `normalizeRay` | Import |
| `./interaction` | `checkedMask` | Import |
| `./query-bvh` | `markPreFilteredScene` | Import |
| `./queries` | `*` | Import |

**Exports:**
- Interfaces: `QueryIndex`
- Functions: `createQueryIndex`, `queryCapture`

---

### `functions/src/collision/recycle.ts` - recycle module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionMultiply, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, SOLVER_DEFAULTS, BodyHandle, CachedManifold, ContactManifold, ContactPoint, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/handles` | `requireSlot` | Import |
| `../world/validate` | `readValue` | Import |
| `./vector` | `add, dot, length, scale, sub, unit, Vec` | Import |

**Exports:**
- Functions: `setContactRecycleDistance`, `getContactRecycleDistance`, `setBodyContactRecycling`, `changeBodyRecycling`, `isBodyContactRecyclingEnabled`, `transport`

---

### `functions/src/collision/rigid-sweep.ts` - Bound the advance of a rotating support plane, including changes of the

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionExp, quaternionMultiply, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, BODY_FIELDS, ShapeDescriptor, Aabb, World, NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./cubic-motion` | `curvedMotion` | Import |
| `./queries` | `CastOptions` | Import (type-only) |
| `../world/colliders` | `copyShape, requireWorldShape` | Import |
| `../world/planar` | `readWorldVector, readWorldValue, readWorldRotation` | Import |
| `./shapes` | `validateShape` | Import |
| `./broadphase` | `poseAabb` | Import |
| `./pose` | `makePose, Pose` | Import |
| `./proxy` | `shapeProxy` | Import |
| `./half-space` | `isHalfSpace, halfSpaceBounds` | Import |
| `./shape-kernels` | `kernelOf` | Import |
| `./narrowphase` | `proximity` | Import |
| `./simplex-cache` | `SimplexWork` | Import (type-only) |
| `./rotation-curve` | `rotationCurve, RotationCurve` | Import |
| `./sweep-target` | `checkLinearSlop` | Import |
| `./vector` | `add, cross, dot, length, neg, scale, sub, Vec` | Import |

**Exports:**
- Types: `Motion`
- Functions: `rigidMotion`, `motionBounds`, `blendMotion`, `castMotion`, `sample`, `rigidSweep`

---

### `functions/src/collision/roller-patch.ts` - roller-patch module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `CachedManifold, ContactManifold, ContactPoint, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./box-cylinder` | `boxCylinderPair, rollerSeedValid` | Import |
| `./contacts` | `ContactPair` | Import (type-only) |
| `./pose` | `pointToLocal, pointToWorld` | Import |
| `./skin` | `pairSkin` | Import |
| `./vector` | `add, cross, dot, length, scale, sub, Vec` | Import |

**Exports:**
- Functions: `rollerPatch`, `validateRollerPatches`

---

### `functions/src/collision/rotation-curve.ts` - rotation-curve module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionFromAxisAngle, quaternionMultiply, quaternionNormalize` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./pose` | `Pose` | Import (type-only) |
| `./vector` | `length, scale, Vec` | Import |

**Exports:**
- Types: `RotationCurve`
- Functions: `rotationCurve`

---

### `functions/src/collision/round.ts` - Integrate two canonical regions once. A diagonal scaling preserves axis

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `cone, cylinder, momentOfInertia` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ConeShape, CylinderShape` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./vector` | `add, dot, scale, unit, neg, Vec` | Import |
| `./kernels` | `ShapeKernel, LocalHit` | Import (type-only) |

**Exports:**
- Functions: `roundMass`, `roundSupport`
- Constants: `ROUND_KERNEL`

---

### `functions/src/collision/rounded-cone.ts` - rounded-cone module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `gaussQuad` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, RoundedConeShape` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./round` | `ROUND_KERNEL` | Import |
| `./offset-ray` | `offsetRay` | Import |
| `./kernels` | `ShapeKernel` | Import (type-only) |
| `./vector` | `length` | Import |

**Exports:**
- Functions: `coneProfile`, `roundedConeMass`
- Constants: `ROUNDED_CONE_KERNEL`

---

### `functions/src/collision/rounded-hull-mass.ts` - Partition by the nearest core feature. Accumulate volume, first moment and

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./rounded-hull` | `roundedMesh, RoundedHull` | Import |
| `./vector` | `add, cross, dot, length, scale, sub, Vec` | Import |

**Exports:**
- Functions: `roundedHullMass`

---

### `functions/src/collision/rounded-hull.ts` - Outward facets, real edges and the outward normals along each swept arc.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, ConvexPolyhedronShape, TriangleShape, RoundedConvexPolyhedronShape, RoundedTriangleShape` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./kernels` | `ShapeKernel` | Import (type-only) |
| `./hull` | `HULL_KERNEL, hullPerimeter, hullTriangles, checkHullIndices` | Import |
| `./offset-ray` | `offsetRay` | Import |
| `./vector` | `cross, dot, length, scale, sub, unit, Vec` | Import |

**Exports:**
- Types: `RoundedHull`
- Functions: `roundedMesh`
- Constants: `ROUNDED_HULL_KERNEL`

---

### `functions/src/collision/rounded-mass.ts` - Partition by which coordinates are outside the core. For k outside axes,

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `massProperties` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `RoundedBoxShape, RoundedConeShape, RoundedCylinderShape, RoundedPolygonShape, RoundedRectangleShape` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./rounded-cone` | `coneProfile, roundedConeMass` | Import |
| `./round` | `roundMass` | Import |
| `./rounded-hull-mass` | `roundedHullMass` | Import |
| `./rounded-hull` | `RoundedHull` | Import (type-only) |
| `./vector` | `add, dot, length, scale, sub` | Import |

**Exports:**
- Functions: `polygonMass`, `roundedMass`, `roundedCoreMass`

---

### `functions/src/collision/rounded.ts` - Between successive crossings of the core's slab planes the same coordinates

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, RoundedBoxShape, RoundedCylinderShape, RoundedPolygonShape, RoundedRectangleShape` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./kernels` | `BOX_KERNEL, LocalHit, ShapeKernel` | Import |
| `./kernels2d` | `KERNELS_2D` | Import |
| `./round` | `ROUND_KERNEL` | Import |
| `./offset-ray` | `offsetRay` | Import |
| `./vector` | `add, dot, length, neg, scale, sub, unit, Vec` | Import |

**Exports:**
- Constants: `ROUNDED_KERNELS`

---

### `functions/src/collision/shape-kernels.ts` - The shape kernel table: one kernel per `SHAPES` type, 3-D (`kernels.ts`) and

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ShapeDescriptor, ShapeType` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./kernels` | `BOX_KERNEL, CAPSULE_KERNEL, SPHERE_KERNEL, ShapeKernel` | Import |
| `./surface-kernels` | `TRIANGLE_KERNEL, SEGMENT_KERNEL` | Import |
| `./half-space` | `HALF_SPACE_KERNEL` | Import |
| `./hull` | `HULL_KERNEL` | Import |
| `./round` | `ROUND_KERNEL` | Import |
| `./rounded-hull` | `ROUNDED_HULL_KERNEL` | Import |
| `./rounded-cone` | `ROUNDED_CONE_KERNEL` | Import |
| `./rounded` | `ROUNDED_KERNELS` | Import |
| `./kernels2d` | `KERNELS_2D` | Import |

**Exports:**
- Constants: `SHAPE_KERNELS`, `kernelOf`

---

### `functions/src/collision/shape-pair.ts` - Sweep two fixed-orientation shapes with independent velocities. The sweep

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, SHAPES, NumericInput, ShapeDescriptor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./cubic-motion` | `curvedMotion, MotionTangents` | Import |
| `./prescribed-motion` | `MotionTrajectory` | Import (type-only) |
| `./prescribed-motion` | `MotionProfile, MotionTrajectory, MotionWaypoint` | Re-export (type-only) |
| `./cubic-motion` | `MotionTangents` | Re-export (type-only) |
| `../world/colliders` | `copyShape` | Import |
| `../world/planar` | `PLANAR_VIEWS` | Import |
| `../world/validate` | `readValue` | Import |
| `./half-space` | `isHalfSpace` | Import |
| `./narrowphase` | `proximity, Proximity` | Import |
| `./local-ray` | `checkRayOptions, normalizeRay, rayOnPose, SurfaceRayHit, SurfaceRayOptions` | Import |
| `./pose` | `makePose, pointToLocal, directionToLocal, Pose` | Import |
| `./projection` | `boundaryProjection, SurfaceProjection` | Import |
| `./proxy` | `shapeProxy, Proxy` | Import |
| `./rigid-sweep` | `blendMotion, rigidMotion, rigidSweep, sample` | Import |
| `./rotation-curve` | `rotationCurve` | Import |
| `./sweep-target` | `checkLinearSlop, sweepTarget` | Import |
| `./shapes` | `validateShape` | Import |
| `./sweep` | `sweep` | Import |
| `./simplex-cache` | `beginSimplex, finishSimplex, SimplexCache` | Import |
| `./vector` | `add, length, neg, scale, sub, Vec` | Import |
| `./simplex-cache` | `createSimplexCache, SimplexCache, SimplexCacheStats` | Re-export |

**Exports:**
- Interfaces:

  ```text
  ShapePose, ShapeMotion, ShapeDistance, ShapeDistanceOptions, ImpactOptions, ShapeImpact,
  ShapeRayHit, ShapeContact, TranslatingShape, PairCastOptions, PairCastHit
  ```

- Functions: `castRayOnShape`, `projectPointOnShape`, `shapeDistance`, `shapeContact`, `castShapePair`, `sampleShapeMotion`, `timeOfImpact`
- Re-exports: `MotionProfile`, `MotionTrajectory`, `MotionWaypoint`, `MotionTangents`, `createSimplexCache`, `SimplexCache`, `SimplexCacheStats`

---

### `functions/src/collision/shapes.ts` - Checks a shape against its `SHAPES` row: a known type, exactly that row's

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `SHAPES, ShapeDescriptor, ShapeRecord, RoundedPolygonShape, RoundedTriangleShape, RoundedConvexPolyhedronShape` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readParam, rejectUnknownKeys, requireRecord` | Import |
| `./rounded-hull-mass` | `roundedHullMass` | Import |
| `./rounded-mass` | `polygonMass` | Import |
| `./shape-kernels` | `kernelOf` | Import |

**Exports:**
- Functions: `validateShape`, `roundedPolygon`, `roundedTriangle`, `roundedConvexHull`

---

### `functions/src/collision/simplex-cache.ts` - simplex-cache module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ShapeDescriptor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./vector` | `Vec` | Import (type-only) |

**Exports:**
- Interfaces: `SimplexCacheStats`, `SimplexCache`, `SimplexWork`
- Types: `PlanarPair`, `SpatialPair`
- Functions: `createSimplexCache`, `beginSimplex`, `rememberSimplex`, `finishSimplex`

---

### `functions/src/collision/skin.ts` - skin module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderRecord` |

**Exports:**
- Functions: `pairSkin`, `contactPadding`
- Constants: `skinRoundoff`

---

### `functions/src/collision/surface-contact.ts` - surface-contact module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderRecord, World, ColliderHandle` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./compound-faces` | `compoundFaces, coversWitness, SurfaceRecord` | Import |
| `./voxel-patch` | `coversVoxelPatch` | Import |
| `./voxel-contact` | `voxelFaces, VoxelPoseAtImpact, VoxelSurfaces` | Import |
| `./triangle-edges` | `acceptTriangleSensor, resolveTriangleContact, triangleFaces, TriangleContactDecision, TriangleEdgePass, TriangleSurfaceRecord` | Import |
| `./chain` | `acceptChainContact` | Import |
| `./narrowphase` | `Proximity` | Import (type-only) |
| `./pose` | `directionToLocal, pointToLocal` | Import |
| `./proxy` | `Proxy` | Import (type-only) |
| `./vector` | `neg` | Import |

**Exports:**
- Types: `ContactSurfaceRecord`
- Functions: `contactFaces`, `resolveSurfaceContact`, `acceptSurfaceContact`

---

### `functions/src/collision/surface-kernels.ts` - surface-kernels module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `rayTriangleIntersect` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, Segment2dShape, TriangleShape` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./vector` | `cross, dot, neg, sub, unit, Vec` | Import |
| `./kernels` | `ShapeKernel` | Import (type-only) |

**Exports:**
- Constants: `SEGMENT_KERNEL`, `TRIANGLE_KERNEL`

---

### `functions/src/collision/sweep-target.ts` - sweep-target module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ShapeDescriptor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./shape-kernels` | `kernelOf` | Import |

**Exports:**
- Functions: `checkLinearSlop`, `sweepTarget`
- Constants: `BOX_LINEAR_SLOP`

---

### `functions/src/collision/sweep.ts` - sweep module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, ShapeDescriptor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./pose` | `Pose` | Import (type-only) |
| `./proxy` | `shapeProxy, Proxy` | Import |
| `./narrowphase` | `proximity` | Import |
| `./simplex-cache` | `SimplexWork` | Import (type-only) |
| `./vector` | `add, dot, scale` | Import |

**Exports:**
- Functions: `sweep`, `sweepProxy`

---

### `functions/src/collision/terrain.ts` - Construct 2D terrain segments from a 1D height sample array along +x.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, BodyHandle, ChainCornerPolicy, ColliderDescriptor, ColliderHandle, HeightfieldMaterial, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue, requireRecord` | Import |
| `../world/colliders` | `addColliders, getCollider, readMaterial, setColliderShapes, ColliderShapeEdit` | Import |
| `./chain` | `checkCornerPolicy` | Import |
| `./shapes` | `validateShape` | Import |

**Exports:**
- Interfaces: `ChainOptions`, `TriangleMeshOptions`, `HeightfieldOptions`, `Heightfield2dOptions`, `TriangleMeshBinding`
- Types: `SurfaceOptions`, `TerrainMaterial`
- Functions: `chain2d`, `triangleMesh`, `heightfield2d`, `heightfield`, `setTerrainGeometry`, `addTriangleMesh`, `setTriangleMeshVertices`

---

### `functions/src/collision/triangle-edges.ts` - Shared-edge topology and Voronoi normal filtering for 3D triangle meshes and heightfields.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, BodyHandle, ColliderHandle, ColliderRecord, NumericInput, TriangleShape, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./group-masks` | `groupsEqual` | Import |
| `./narrowphase` | `Proximity` | Import (type-only) |
| `./pose` | `directionToLocal, directionToWorld, makePose, pointToLocal, pointToWorld` | Import |
| `./proxy` | `Proxy` | Import (type-only) |
| `./vector` | `cross, dot, length, neg, sub, unit, Vec` | Import |

**Exports:**
- Interfaces: `TriangleBlockedEdge`, `TriangleEdgeNeighbor`, `TriangleEdgeData`
- Types: `TriangleSurfaceRecord`, `TriangleContactDecision`, `TriangleEdgePass`
- Functions: `invalidateTriangleEdges`, `triangleFaces`, `acceptTriangleRay`, `acceptTriangleSensor`, `resolveTriangleContact`

---

### `functions/src/collision/vector.ts` - Use fixed-size MathTS kernels for spatial vectors. Some callers also pass

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `vec3Add, vec3Sub, vec3Dot, vec3Scale, vec3Cross, add, cross, dot, multiply, norm` |

**Exports:**
- Types: `Vec`
- Functions: `unit`
- Constants: `add`, `scale`, `sub`, `neg`, `dot`, `cross`, `length`, `AXES`

---

### `functions/src/collision/voxel-contact.ts` - voxel-contact module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, ColliderRecord, VoxelBlock, VoxelGridRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./voxel-patch` | `voxelBox, voxelBoundary, VoxelPatch` | Import |
| `./interaction` | `acceptsBodyTypes` | Import |
| `../joints/joints` | `jointExcludes` | Import |
| `../world/mass-frame` | `originPose` | Import |
| `./pose` | `pointToLocal, Pose` | Import |

**Exports:**
- Types: `VoxelSurfaces`, `VoxelPoseAtImpact`
- Functions: `parallelFrames`, `hasVoxelLinks`, `latticeShift`, `voxelFaces`

---

### `functions/src/collision/voxel-patch.ts` - voxel-patch module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `VoxelBlock, VoxelGridRecord` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./pose` | `directionToLocal, pointToWorld, Pose` | Import |
| `./vector` | `cross, dot, sub, unit, Vec` | Import |

**Exports:**
- Types: `VoxelPatch`
- Functions: `voxelBox`, `voxelBoundary`, `coversVoxelPatch`

---

<a id="functions-continuum-dependencies"></a>

## Functions/continuum Dependencies

### `functions/src/continuum/adaptive-spatial.ts` - Only constant geometry, materials and load targets are shared. Every trial

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./beam-rotor` | `stageBodySpin` | Import |
| `./spline-inertia` | `stageBeamMomenta` | Import |
| `../multibody/spherical` | `advanceOrientation, sphericalError` | Import |
| `./common` | `scalar, finite` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./cohesive` | `cohesiveRemaining, cohesiveOpenings` | Import |
| `./spatial-inertia` | `coupledVelocity, nodeMomentum, rotaryMomentum, rotaryVelocity` | Import |
| `./spatial-system` | `validateSpatial` | Import |
| `./spatial-beam` | `stepSpatialBeam, stepSparseSpatialBeam, SpatialBeam, SparseSpatialBeam` | Import |
| `./spatial-shell` | `stepSpatialShell, stepSparseSpatialShell, SpatialShell, SparseSpatialShell` | Import |
| `./adaptive` | `AdaptiveMethod, AdaptiveModel, AdaptiveStepOptions, AdaptiveStepReport` | Import (type-only) |

**Exports:**
- Types: `AdaptiveSpatialModel`
- Functions: `isSpatial`, `adaptiveSpatial`

---

### `functions/src/continuum/adaptive.ts` - Geometry and material data are shared. The plastic driver replaces history

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-shell-surface` | `checkShellSurfaces, commitShellSurfaces` | Import |
| `./ancf-shell` | `stepAncfShell, stepSparseAncfShell, AncfShell, SparseAncfShell` | Import |
| `./triangle-boundary` | `checkTriangleTargets, commitTriangleTargets` | Import |
| `./triangle-shell` | `stepTriangleShell, stepSparseTriangleShell, TriangleShell, SparseTriangleShell` | Import |
| `./ancf-beam` | `stepAncfBeam, stepSparseAncfBeam, AncfBeam, SparseAncfBeam` | Import |
| `./ancf-cable` | `stepAncfCable, stepSparseAncfCable, AncfCable, SparseAncfCable` | Import |
| `./ancf-cable-frame` | `framePath` | Import |
| `./adaptive-spatial` | `adaptiveSpatial, isSpatial, AdaptiveSpatialModel` | Import |
| `./spatial-linear` | `SparseSpatialSolverOptions` | Import (type-only) |
| `./common` | `fields, finite, scalar` | Import |
| `./nonlinear` | `InvalidDeformation, NewtonFailure` | Import |
| `./planar-beam` | `stepPlanarBeam, stepSparsePlanarBeam, PlanarBeam, SparsePlanarBeam` | Import |
| `./finite-plastic` | `stepFinitePlastic, stepSparseFinitePlastic, FinitePlastic, FinitePlasticPointHistory, SparseFinitePlastic` | Import |
| `./plastic` | `stepPlastic, stepSparsePlastic, Plastic, SparsePlastic, TetraPlasticHistory, HexaPlasticHistory` | Import |
| `./solid` | `stepSolid, stepSparseSolid, Solid, SparseSolid, SparseSolidSolverOptions` | Import |
| `./sparse-solver` | `SparseSolveError` | Import |

**Exports:**
- Classes: `AdaptiveStepError`
- Interfaces: `AdaptiveStepOptions`, `AdaptiveStepReport`
- Types: `AdaptiveModel`, `AdaptiveMethod`
- Functions: `stepAdaptive`

---

### `functions/src/continuum/ancf-beam-element.ts` - Engineering strain order xx, yy, zz, xy, xz, yz. Actual shear

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-beam-material` | `AncfBeamLayerState, BeamConstitutive` | Import (type-only) |
| `./ancf-beam-kinematics` | `beamCoordinates, blend, checkBeam, cross, interpolation, unit, BeamGeometry` | Import |
| `./shell-distance` | `inner` | Import |
| `./nonlinear` | `InvalidDeformation, TrialRate` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |

**Exports:**
- Interfaces: `Station`, `GaussPoint`, `AncfBeamMember`
- Functions: `beamPoints`, `beamMass`, `stress`, `beamPoint`, `ancfPointState`, `beamElement`, `ancfMaterialAssembly`, `beamSection`

---

### `functions/src/continuum/ancf-beam-kinematics.ts` - The determinant is affine in Y,Z and polynomial along each edge.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-shape` | `shape` | Import |
| `./shell-distance` | `roots, inner` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |

**Exports:**
- Interfaces: `BeamGeometry`
- Functions: `beamCoordinates`, `checkBeam`, `interpolation`
- Constants: `cross`, `unit`, `blend`

---

### `functions/src/continuum/ancf-beam-material.ts` - ancf-beam-material module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `AXES` | Import |
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, scalar` | Import |

**Exports:**
- Interfaces: `AncfBeamOrthotropy`, `AncfBeamElement`, `AncfOrthotropicBeamElement`, `AncfLayeredBeamElement`, `BeamConstitutive`, `AncfBeamLayerState`
- Types: `AncfBeamLayer`, `AncfBeamDefinition`
- Functions: `layerAt`, `prepareLayers`

---

### `functions/src/continuum/ancf-beam.ts` - ancf-beam module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross` | Import |
| `../world/validate` | `requireRecord` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./nonlinear` | `TrialRate` | Import (type-only) |
| `./ancf-system` | `absoluteNodes, solveAbsolute, solveSparseAbsolute` | Import |
| `./spatial-linear` | `denseTangent, sparseTangent, SpatialAdd, SparseSpatialSolverOptions` | Import |
| `./solid` | `SolidSolverOptions` | Import (type-only) |
| `./structure` | `Structure` | Import (type-only) |
| `./modes` | `eigenmodes` | Import |
| `./sparse-modes` | `sparseStructureModes, SparseModeOptions` | Import |
| `./ancf-beam-kinematics` | `beamCoordinates, checkBeam` | Import |
| `./ancf-beam-element` | `beamPoints, beamMass, beamElement, beamPoint, beamSection, AncfBeamMember` | Import |
| `./ancf-beam-material` | `layerAt, prepareLayers, AncfBeamDefinition` | Import |
| `./ancf-beam-material` | `AncfBeamElement, AncfOrthotropicBeamElement, AncfBeamOrthotropy, AncfLayeredBeamElement, AncfBeamLayer, AncfBeamLayerState, AncfBeamDefinition` | Re-export (type-only) |
| `./ancf-beam-element` | `AncfBeamMember` | Re-export (type-only) |

**Exports:**
- Interfaces: `AncfBeamNode`, `AncfBeamOptions`, `AncfQuadraticBeamNode`, `AncfQuadraticBeamOptions`, `AncfBeam`, `SparseAncfBeam`
- Types: `AncfBeamInput`
- Functions:

  ```text
  createAncfBeam, createSparseAncfBeam, ancfBeamResponse, sparseAncfBeamResponse, ancfBeamSection,
  ancfBeamPoint, ancfBeamLayerPoint, ancfBeamPointLoad, ancfBeamMoment, solveAncfBeam,
  solveSparseAncfBeam, stepAncfBeam, stepSparseAncfBeam, ancfBeamModes, sparseAncfBeamModes
  ```

- Re-exports: `AncfBeamElement`, `AncfOrthotropicBeamElement`, `AncfBeamOrthotropy`, `AncfLayeredBeamElement`, `AncfBeamLayer`, `AncfBeamLayerState`, `AncfBeamDefinition`, `AncfBeamMember`

---

### `functions/src/continuum/ancf-brick-shape.ts` - ancf-brick-shape module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-shape` | `shape` | Import |
| `./ancf-shell-element` | `ShellGeometry` | Import (type-only) |

**Exports:**
- Interfaces: `AncfBrickBoundary`
- Types: `BrickDimensions`
- Functions: `boundary`, `brickParameters`, `brickShape`, `brickInterpolation`

---

### `functions/src/continuum/ancf-brick.ts` - ancf-brick module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-shell` | `AncfShellOptions, AncfShellNode, AncfShell, SparseAncfShell` | Import (type-only) |
| `./common` | `fields, scalar, finite, vector` | Import |
| `./ancf-system` | `absoluteNodes` | Import |
| `./ancf-beam-kinematics` | `cross, blend` | Import |
| `./shell-distance` | `inner` | Import |
| `./ancf-beam-material` | `prepareLayers, AncfBeamOrthotropy` | Import |
| `./ancf-shell-element` | `shellCoordinates, shellJacobian, shellInertia, shellPoints, shellStation, AncfShellPanel, ShellGeometry` | Import |
| `./ancf-brick-shape` | `boundary, AncfBrickBoundary, BrickDimensions, brickShape` | Import |
| `./ancf-shell-contact` | `prepareShellContact, attachShellPatches` | Import |
| `./ancf-shell-surface` | `prepareShellSurfaces` | Import |
| `./ancf-brick-shape` | `AncfBrickBoundary` | Re-export (type-only) |

**Exports:**
- Interfaces: `AncfBrickOptions`, `AncfBrickCell`
- Types: `AncfBrickNode`, `AncfBrickElement`, `AncfBrick`, `SparseAncfBrick`
- Functions: `initializeBrick`, `brickLocation`, `ancfBrickFace`, `ancfBrickPointLoad`
- Re-exports: `AncfBrickBoundary`

---

### `functions/src/continuum/ancf-cable-frame.ts` - An adaptive call describes one motion independent of the accepted steps.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `AXES, cross, dot, scale, unit` | Import |
| `./ancf-cable` | `AncfCable, SparseAncfCable` | Import (type-only) |
| `./common` | `fields, finite, vector` | Import |
| `./sparse-solver` | `Triplets` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |

**Exports:**
- Interfaces: `AncfCableFrame`, `AncfCableFrameReaction`
- Types: `AncfCableGuide`
- Functions: `guideAxis`, `guideInput`, `frameInput`, `setAncfCableFrames`, `ancfCableFrameReactions`, `framePath`, `frameCoordinates`

---

### `functions/src/continuum/ancf-cable-snapshot.ts` - Force history, support targets and current probe centers are state.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/mass-frame` | `originPose` | Import |
| `../world/snapshot` | `encodeEnvelope, decodeEnvelope, snapshot, restore` | Import |
| `./common` | `fields, scalar, finite, vector` | Import |
| `./ancf-cable` | `ancfCableSection, AncfCableFrame, AncfCableContact` | Import |
| `./ancf-hinges` | `checkHinges` | Import |
| `./ancf-contact` | `contactInput` | Import |
| `./ancf-cable-frame` | `frameInput, guideAxis` | Import |
| `./ancf-frame-binding` | `bindFrames, BoundCableFrame` | Import |
| `./ancf-coupling` | `AncfCableCoupling` | Import (type-only) |

**Exports:**
- Functions: `snapshotAncfCableCoupling`, `restoreAncfCableCoupling`

---

### `functions/src/continuum/ancf-cable.ts` - A vanishing tangent makes curvature undefined even between quadrature

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, dot, scale, length` | Import |
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, scalar, vector, finite` | Import |
| `./nonlinear` | `InvalidDeformation, solveNonlinear, solveSparseNonlinear, TrialRate` | Import |
| `./spatial-linear` | `denseTangent, sparseTangent, SpatialAdd` | Import |
| `./sparse-lu` | `solveSparseLU` | Import |
| `./ancf-spring` | `springInput, springContributions, AncfCableSpring, CableSpringData` | Import |
| `./ancf-spring` | `ancfCableSpringForces, AncfCableSpring, AncfCableSpringPoint, AncfCableSpringResult` | Re-export |
| `./ancf-hinges` | `hingeCoordinates, hingeInput, AncfCableHinge` | Import |
| `./ancf-hinges` | `ancfCableHingeReactions, AncfCableHinge, AncfCableHingeReaction` | Re-export |
| `./ancf-cable-frame` | `frameCoordinates, frameInput, AncfCableFrame` | Import |
| `./ancf-cable-frame` | `setAncfCableFrames, ancfCableFrameReactions, AncfCableFrame, AncfCableFrameReaction, AncfCableGuide` | Re-export |
| `./sparse-solver` | `Triplets` | Import |
| `./solid` | `SolidSolverOptions, SparseSolidSolverOptions, SparseSolidSolveResult` | Import (type-only) |
| `./structure` | `Structure` | Import (type-only) |
| `./ancf-shape` | `shape, blend` | Import |
| `./ancf-self` | `cablePairs, selfInput, AncfCableContactMode, AncfCablePairReport` | Import |
| `./ancf-discovery` | `discoverAncfCablePairs, AncfCableCandidate, AncfCableDiscovery, AncfCableLineOptions, AncfCableLineReport` | Re-export |
| `./ancf-distance` | `closestAncfCablePair` | Re-export |
| `./ancf-self` | `sampleAncfCablePairs` | Re-export |
| `./ancf-self` | `AncfCablePair, AncfCableSelfContact, AncfCableLineContact, AncfCableContactMode, AncfCableContactSide, AncfCablePairPoint, AncfCablePairReport` | Re-export (type-only) |
| `./ancf-contact` | `contactInput, advanceContact, cableContact, AncfCableContact, AncfCableContactReport, CableContactHistory` | Import |
| `./ancf-contact` | `closestAncfCable, AncfCableSphere, AncfCableContact, AncfCableContactPoint, AncfCableContactReport` | Re-export |

**Exports:**
- Interfaces: `AncfCableNode`, `AncfCableElement`, `AncfCableOptions`, `AncfCable`, `SparseAncfCable`
- Types: `AncfCableReference`
- Functions:

  ```text
  createAncfCable, createSparseAncfCable, ancfCableSection, ancfCablePointLoad, ancfCableResponse,
  sparseAncfCableResponse, solveAncfCable, solveSparseAncfCable, stepAncfCable, stepSparseAncfCable
  ```

- Re-exports:

  ```text
  ancfCableSpringForces, AncfCableSpring, AncfCableSpringPoint, AncfCableSpringResult,
  ancfCableHingeReactions, AncfCableHinge, AncfCableHingeReaction, setAncfCableFrames,
  ancfCableFrameReactions, AncfCableFrame, AncfCableFrameReaction, AncfCableGuide,
  discoverAncfCablePairs, AncfCableCandidate, AncfCableDiscovery, AncfCableLineOptions,
  AncfCableLineReport, closestAncfCablePair, sampleAncfCablePairs, AncfCablePair,
  AncfCableSelfContact, AncfCableLineContact, AncfCableContactMode, AncfCableContactSide,
  AncfCablePairPoint, AncfCablePairReport, closestAncfCable, AncfCableSphere, AncfCableContact,
  AncfCableContactPoint, AncfCableContactReport
  ```


---

### `functions/src/continuum/ancf-contact.ts` - Bézier convex hull relative to the sphere. Its four controls move

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, sub, cross, scale, dot, length` | Import |
| `./ancf-cable` | `AncfCable, SparseAncfCable` | Import (type-only) |
| `./ancf-shape` | `shape, blend` | Import |
| `./common` | `fields, scalar, vector, finite` | Import |
| `./nonlinear` | `InvalidDeformation, TrialRate` | Import |
| `./shell-distance` | `roots, checkPanelSweep, inner` | Import |
| `./shell-reference` | `weighted` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |

**Exports:**
- Interfaces: `AncfCableSphere`, `AncfCableContact`, `AncfCableContactPoint`, `AncfCableContactReport`, `CableContactHistory`
- Functions:

  ```text
  subset, validateContact, contactInput, controls, cubic, closestAncfCable, advanceContact, cableLaw,
  cableContact
  ```


---

### `functions/src/continuum/ancf-coupling.ts` - ancf-coupling module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `pointToLocal, pointToWorld` | Import |
| `../collision/vector` | `add, cross, sub, scale, length` | Import |
| `../multibody/spherical` | `rotationVector` | Import |
| `../world/bodies` | `getPosition, getAngularVelocity` | Import |
| `../world/mass-frame` | `originPose` | Import |
| `./common` | `fields` | Import |
| `../world/step` | `step` | Import (type-only) |
| `./ancf-frame-binding` | `bindFrames, linkTargets, AncfCableFrameBinding, BoundCableFrame, AncfCableLinkReaction` | Import |
| `./ancf-frame-binding` | `AncfCableFrameBinding, BoundCableFrame, AncfCableLinkReaction` | Re-export (type-only) |
| `./ancf-cable-snapshot` | `snapshotAncfCableCoupling, restoreAncfCableCoupling` | Re-export |
| `./ancf-cable` | `stepAncfCable, stepSparseAncfCable, AncfCable, SparseAncfCable` | Import |
| `./probe-coupling` | `coupleProbes` | Import |
| `./shell-coupling` | `ShellCouplingOptions, ShellCouplingReport` | Import (type-only) |
| `./solid` | `SparseSolidSolverOptions` | Import (type-only) |

**Exports:**
- Interfaces: `AncfCableBinding`, `AncfCableCoupling`, `AncfCableCouplingOptions`, `AncfCableCouplingReport`
- Functions: `createAncfCableCoupling`, `createAncfCableFrameCoupling`, `stepCoupledAncfCable`
- Re-exports: `AncfCableFrameBinding`, `BoundCableFrame`, `AncfCableLinkReaction`, `snapshotAncfCableCoupling`, `restoreAncfCableCoupling`

---

### `functions/src/continuum/ancf-discovery.ts` - ancf-discovery module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-cable` | `AncfCable, SparseAncfCable` | Import (type-only) |
| `./ancf-contact` | `controls, cubic, subset` | Import |
| `./ancf-distance` | `clear, pairControls, pairFoot` | Import |
| `./common` | `fields, finite, scalar` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./shell-distance` | `checkPanelSweep` | Import |

**Exports:**
- Interfaces: `AncfCableLineOptions`, `AncfCableCandidate`, `AncfCableDiscovery`, `AncfCableLineReport`
- Functions: `lineInput`, `discoverAncfCablePairs`, `lineContacts`

---

### `functions/src/continuum/ancf-distance.ts` - ancf-distance module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./shell-distance` | `inner` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./ancf-contact` | `controls, cubic, subset` | Import |
| `./ancf-cable` | `AncfCable, SparseAncfCable` | Import (type-only) |

**Exports:**
- Functions: `pairControls`, `pairFoot`, `nearerPair`, `clear`, `closestAncfCablePair`

---

### `functions/src/continuum/ancf-frame-binding.ts` - ancf-frame-binding module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `pointToLocal, pointToWorld, directionToLocal, directionToWorld` | Import |
| `../collision/vector` | `cross, sub, add, dot, length` | Import |
| `../world/mass-frame` | `originPose` | Import |
| `../world/bodies` | `getPosition, getAngularVelocity` | Import |
| `./common` | `fields, vector` | Import |
| `./ancf-cable-frame` | `frameInput, guideInput, guideAxis, AncfCableGuide, ancfCableFrameReactions, AncfCableFrame, AncfCableFrameReaction` | Import |
| `./ancf-cable` | `AncfCable, SparseAncfCable` | Import (type-only) |
| `./shell-coupling` | `ShellBodyLoad` | Import (type-only) |

**Exports:**
- Interfaces: `AncfCableFrameBinding`, `BoundCableFrame`, `AncfCableLinkReaction`
- Functions: `bindFrames`, `linkTargets`

---

### `functions/src/continuum/ancf-hinges.ts` - For every secondary translation write q_child = y_primary + y_child.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-cable` | `AncfCable, SparseAncfCable` | Import (type-only) |
| `./common` | `fields, finite` | Import |
| `./sparse-solver` | `Triplets` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |

**Exports:**
- Interfaces: `AncfCableHinge`, `AncfCableHingeReaction`
- Functions: `hingeInput`, `checkHinges`, `ancfCableHingeReactions`, `hingeCoordinates`

---

### `functions/src/continuum/ancf-self.ts` - Fit the common angular velocity to two material slope rates. When

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross` | Import |
| `./ancf-cable` | `AncfCable, SparseAncfCable` | Import (type-only) |
| `./ancf-contact` | `cableLaw, subset, validateContact, AncfCableContact` | Import |
| `./ancf-discovery` | `lineContacts, lineInput, AncfCableLineReport, AncfCableLineOptions` | Import |
| `./ancf-distance` | `pairControls, pairFoot, nearerPair, clear` | Import |
| `./ancf-shape` | `shape, blend` | Import |
| `./common` | `fields, finite, scalar` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./shell-distance` | `inner, checkPanelSweep` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |

**Exports:**
- Interfaces: `AncfCablePair`, `AncfCableSelfContact`, `AncfCableLineContact`, `AncfCableContactSide`, `AncfCablePairPoint`, `AncfCablePairReport`
- Types: `AncfCableContactMode`
- Functions: `selfInput`, `cablePairs`, `sampleAncfCablePairs`

---

### `functions/src/continuum/ancf-shape.ts` - ancf-shape module

**Exports:**
- Functions: `shape`, `blend`

---

### `functions/src/continuum/ancf-shell-3423.ts` - Engineering strain order is xx yy zz xy xz yz. In the chart, shear is

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `inv` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-beam-element` | `stress, Station` | Import |
| `./ancf-beam-material` | `AncfBeamLayerState` | Import (type-only) |
| `./ancf-shell-element` | `shellStation, AncfShellPanel` | Import |
| `./ancf-shell-bilinear` | `bilinear` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |

**Exports:**
- Interfaces: `AssumedPanel`
- Functions: `prepareAssumed`, `modeValues`, `assumedState`, `assumedAssembly`

---

### `functions/src/continuum/ancf-shell-3833.ts` - ancf-shell-3833 module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-shell-element` | `ShellGeometry` | Import (type-only) |

**Exports:**
- Functions: `serendipity`

---

### `functions/src/continuum/ancf-shell-bilinear.ts` - ancf-shell-bilinear module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-shell-element` | `ShellGeometry` | Import (type-only) |

**Exports:**
- Functions: `bilinear`

---

### `functions/src/continuum/ancf-shell-contact.ts` - Patch indices are stable through separation, re-entry and changes of

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./ancf-beam-kinematics` | `blend, cross` | Import |
| `./ancf-contact` | `cableLaw, subset, AncfCableContact` | Import |
| `./ancf-shell-bilinear` | `bilinear` | Import |
| `./ancf-brick-shape` | `brickInterpolation` | Import |
| `./ancf-shell-3833` | `serendipity` | Import |
| `./ancf-shell-element` | `interpolation, shellCoordinates, shellJacobian, AncfShellPanel` | Import |
| `./ancf-shell-projection` | `shellNet, projectShell, projectionShape, AncfShellGeometry, Projection` | Import |
| `./shell-distance` | `inner, checkPanelSweep, SweepArc` | Import |
| `./ancf-shell-patches` | `panelSelection, partitionShell, AncfShellPatches, ShellPatch` | Import |
| `./ancf-shell-patches` | `AncfShellPatches` | Re-export (type-only) |
| `./nonlinear` | `InvalidDeformation, TrialRate` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |
| `./ancf-system` | `AbsoluteSphere` | Import (type-only) |
| `./ancf-shell` | `AncfShell, SparseAncfShell` | Import (type-only) |
| `./ancf-shell-projection` | `AncfShellGeometry` | Re-export (type-only) |

**Exports:**
- Interfaces: `AncfShellSphere`, `AncfShellSphereContact`, `ShellSphereState`, `AncfShellContactPoint`
- Functions: `prepareShellContact`, `attachShellPatches`, `closestAncfShell`, `shellContact`, `shellContactAssembly`
- Re-exports: `AncfShellPatches`, `AncfShellGeometry`

---

### `functions/src/continuum/ancf-shell-coupling.ts` - The mass center moves on a segment. Its offset rotates on a circular

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `pointToLocal, pointToWorld` | Import |
| `../collision/vector` | `add, sub, scale, cross, length` | Import |
| `../multibody/spherical` | `rotationVector` | Import |
| `../world/bodies` | `getAngularVelocity, getBodyType, getLinearVelocity, getPosition, isBodyEnabled` | Import |
| `../world/mass-frame` | `originPose` | Import |
| `../world/step` | `step` | Import (type-only) |
| `../world/snapshot` | `decodeEnvelope, encodeEnvelope, snapshot, restore` | Import |
| `./ancf-shell-element` | `shellJacobian, shellCoordinates` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./ancf-shell` | `stepAncfShell, stepSparseAncfShell, AncfShell, SparseAncfShell` | Import |
| `./ancf-shell-contact` | `shellContact, AncfShellContactPoint` | Import |
| `./probe-coupling` | `coupleProbes, ProbeCouplingFailure` | Import |
| `./shell-coupling` | `ShellCouplingOptions, ShellCouplingReport` | Import (type-only) |

**Exports:**
- Interfaces: `AncfShellBinding`, `AncfShellCoupling`, `AncfShellCouplingOptions`, `AncfShellCouplingReport`
- Functions: `createAncfShellCoupling`, `forkAncfShell`, `commitAncfShell`, `initialAncfContacts`, `stepCoupledAncfShell`, `snapshotAncfShellCoupling`, `restoreAncfShellCoupling`

---

### `functions/src/continuum/ancf-shell-element.ts` - Blend the two cubic Hermite edge interpolants using the opposite

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `inv` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-shell-bilinear` | `bilinear` | Import |
| `./ancf-shell-3423` | `AssumedPanel` | Import (type-only) |
| `./ancf-brick-shape` | `brickInterpolation, brickShape, AncfBrickBoundary` | Import |
| `./ancf-shell-3833` | `serendipity` | Import |
| `./ancf-shape` | `shape` | Import |
| `./ancf-beam-kinematics` | `blend, cross, unit` | Import |
| `./ancf-beam-material` | `AncfBeamLayerState` | Import (type-only) |
| `./ancf-beam-element` | `GaussPoint, Station` | Import (type-only) |
| `./shell-distance` | `inner` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./bernstein` | `positiveBernstein` | Import |

**Exports:**
- Interfaces: `ShellGeometry`, `AncfShellPanel`
- Functions: `shellCoordinates`, `interpolation`, `shellJacobian`, `shellStation`, `layerCoordinate`, `shellDepth`, `shellPoints`, `shellInertia`
- Constants: `surfaceQuadrature`

---

### `functions/src/continuum/ancf-shell-impact.ts` - Only accepted trials advance the reference for subsequent substeps.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionSlerp` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `bodyPose` | Import |
| `../collision/vector` | `add, scale, sub, cross, length` | Import |
| `../world/snapshot` | `snapshot, restore` | Import |
| `./ancf-shell-coupling` | `commitAncfShell, forkAncfShell, initialAncfContacts, stepCoupledAncfShell, AncfShellCoupling, AncfShellCouplingOptions, AncfShellCouplingReport` | Import |
| `./ancf-shell-contact` | `AncfShellContactPoint` | Import (type-only) |
| `./common` | `scalar` | Import |
| `./nonlinear` | `InvalidDeformation, NewtonFailure` | Import |
| `./probe-coupling` | `ProbeCouplingFailure` | Import |
| `./shell-distance` | `UnresolvedSweep` | Import |
| `./sparse-solver` | `SparseSolveError` | Import |

**Exports:**
- Classes: `AncfShellImpactError`
- Interfaces: `AncfShellImpactOptions`, `AncfShellImpactEvent`, `AncfShellPatchImpulse`, `AncfShellBodyImpulse`, `AncfShellImpactReport`
- Functions: `stepAdaptiveCoupledAncfShell`

---

### `functions/src/continuum/ancf-shell-patches.ts` - Union through mesh edges only. A single vertex, crossing or coincident

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-contact` | `subset` | Import |
| `./ancf-shell-element` | `AncfShellPanel` | Import (type-only) |

**Exports:**
- Interfaces: `ShellPatch`
- Types: `AncfShellPatches`
- Functions: `panelSelection`, `partitionShell`

---

### `functions/src/continuum/ancf-shell-projection.ts` - The 16 controls vary linearly in the position and gradient DOFs.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-shell-bilinear` | `bilinear` | Import |
| `./ancf-brick-shape` | `brickInterpolation` | Import |
| `./ancf-shell-3833` | `serendipity` | Import |
| `./ancf-contact` | `cubic` | Import |
| `./ancf-beam-kinematics` | `blend` | Import |
| `./ancf-shell-element` | `interpolation, AncfShellPanel` | Import |
| `./shell-distance` | `closestTriangles, inner` | Import |
| `./ancf-shape` | `shape` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |

**Exports:**
- Interfaces: `Projection`
- Types: `AncfShellGeometry`
- Functions: `shellNet`, `projectShell`, `projectionShape`

---

### `functions/src/continuum/ancf-shell-surface.ts` - ancf-shell-surface module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, finite, scalar, vector` | Import |
| `./shell-distance` | `inner` | Import |
| `./ancf-beam-kinematics` | `cross, blend` | Import |
| `./ancf-shell-element` | `interpolation, shellCoordinates, shellJacobian, surfaceQuadrature, AncfShellPanel` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |
| `./ancf-shell` | `AncfShell, SparseAncfShell, AncfShellInput` | Import (type-only) |

**Exports:**
- Interfaces: `AncfShellSurfaceLoad`, `ShellSurfaceState`
- Types: `AncfShellLoadOrder`
- Functions: `prepareShellSurfaces`, `checkShellSurfaces`, `commitShellSurfaces`, `shellLoadResponse`, `shellSurfaceAssembly`

---

### `functions/src/continuum/ancf-shell.ts` - The 3423 has an independent position and one director at each corner.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-brick` | `initializeBrick, brickLocation, AncfBrickCell, AncfBrickOptions, AncfBrick, SparseAncfBrick` | Import |
| `./ancf-shell-3423` | `prepareAssumed, assumedAssembly, assumedState, modeValues` | Import |
| `./ancf-brick-shape` | `brickParameters` | Import |
| `./ancf-brick` | `ancfBrickFace, ancfBrickPointLoad, AncfBrickCell, AncfBrickNode, AncfBrickElement, AncfBrickOptions, AncfBrickBoundary, AncfBrick, SparseAncfBrick` | Re-export |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./ancf-beam-material` | `layerAt, prepareLayers, AncfBeamOrthotropy` | Import |
| `./ancf-beam-element` | `ancfMaterialAssembly, ancfPointState` | Import |
| `./ancf-beam-kinematics` | `cross` | Import |
| `./ancf-shell-element` | `shellDepth, shellJacobian, shellStation, shellInertia, shellPoints, shellCoordinates, layerCoordinate, AncfShellPanel, ShellGeometry` | Import |
| `./ancf-shell-surface` | `prepareShellSurfaces, shellLoadResponse, shellSurfaceAssembly, commitShellSurfaces, AncfShellSurfaceLoad, ShellSurfaceState, AncfShellLoadOrder` | Import |
| `./ancf-shell-surface` | `AncfShellSurfaceLoad, AncfShellLoadOrder` | Re-export (type-only) |
| `./ancf-shell-contact` | `prepareShellContact, attachShellPatches, shellContact, shellContactAssembly, ShellSphereState, AncfShellSphereContact` | Import |
| `./ancf-shell-contact` | `closestAncfShell, AncfShellSphereContact, AncfShellSphere, AncfShellGeometry, AncfShellPatches, AncfShellContactPoint` | Re-export |
| `./ancf-system` | `absoluteNodes, solveAbsolute, solveSparseAbsolute` | Import |
| `./modes` | `eigenmodes` | Import |
| `./sparse-modes` | `sparseLinearModes, SparseModeOptions` | Import |
| `./nonlinear` | `TrialRate` | Import (type-only) |
| `./spatial-linear` | `denseTangent, sparseTangent, SpatialAdd, SparseSpatialSolverOptions` | Import |
| `./structure` | `Structure` | Import (type-only) |
| `./solid` | `SolidSolverOptions` | Import (type-only) |
| `./ancf-shell-element` | `AncfShellPanel` | Re-export (type-only) |

**Exports:**
- Interfaces:

  ```text
  AncfShellNode, AncfShell3833Node, AncfShellElement, AncfShellOptions, AncfShell3833Options,
  AncfShell3423Node, AncfShell3423Options, AncfShell, SparseAncfShell
  ```

- Types: `AncfShellLayer`, `AncfShellInput`
- Functions:

  ```text
  createAncfShell, createSparseAncfShell, createAncfBrick, createSparseAncfBrick, ancfShellResponse,
  sparseAncfShellResponse, ancfBrickPoint, ancfShellPoint, ancfShellLayerPoint, ancfShellTiedPoint,
  ancfShellStrainModes, ancfShellPointLoad, ancfShellMoment, ancfShellLoadResponse,
  sparseAncfShellLoadResponse, ancfShellResultant, ancfShellContactResponse,
  sparseAncfShellContactResponse, solveAncfShell, solveSparseAncfShell, stepAncfShell,
  stepSparseAncfShell, ancfShellModes, sparseAncfShellModes
  ```

- Re-exports:

  ```text
  ancfBrickFace, ancfBrickPointLoad, AncfBrickCell, AncfBrickNode, AncfBrickElement, AncfBrickOptions,
  AncfBrickBoundary, AncfBrick, SparseAncfBrick, AncfShellSurfaceLoad, AncfShellLoadOrder,
  closestAncfShell, AncfShellSphereContact, AncfShellSphere, AncfShellGeometry, AncfShellPatches,
  AncfShellContactPoint, AncfShellPanel
  ```


---

### `functions/src/continuum/ancf-spring.ts` - ancf-spring module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `dot, scale, sub` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./ancf-shape` | `shape` | Import |
| `./nonlinear` | `InvalidDeformation, TrialRate` | Import |
| `./ancf-cable` | `AncfCable, SparseAncfCable` | Import (type-only) |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |

**Exports:**
- Interfaces: `AncfCableSpring`, `AncfCableSpringResult`, `CableSpringData`
- Types: `AncfCableSpringPoint`
- Functions: `springInput`, `ancfCableSpringForces`, `springContributions`

---

### `functions/src/continuum/ancf-system.ts` - ancf-system module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./nonlinear` | `solveNonlinear, TrialRate` | Import |
| `./sparse-solver` | `Triplets` | Import |
| `./sparse-lu` | `solveSparseLU` | Import |
| `./spatial-linear` | `denseTangent, SpatialAdd, SparseSpatialSolverOptions` | Import |
| `./solid` | `SolidSolverOptions` | Import (type-only) |
| `./structure` | `Structure` | Import (type-only) |

**Exports:**
- Interfaces: `AbsoluteSphere`
- Functions: `absoluteNodes`, `solveAbsolute`, `solveSparseAbsolute`

---

### `functions/src/continuum/beam-bushing.ts` - Differentiate the actual nodal wrench in left rotation coordinates.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply, quaternionRotate, quaternionConjugate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../multibody/spherical` | `rotationVector` | Import |
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, finite, vector` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./beam-differential` | `beamDifferential, Vector, Jet` | Import |
| `./cosserat-matrix` | `rigidityMatrix` | Import |
| `./spatial-system` | `rotationJacobian, validateSpatial` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |
| `./spatial-beam` | `SpatialBeam, SparseSpatialBeam` | Import (type-only) |

**Exports:**
- Interfaces: `SpatialBeamBushing`, `BeamBushingData`, `SpatialBeamBushingResult`
- Functions: `bushingInput`, `spatialBeamBushingForces`, `elasticBushings`, `viscousBushings`

---

### `functions/src/continuum/beam-checkpoint.ts` - Keep a canonical representation of the immutable assembly. Both dense

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./beam-wrench` | `validateWrenchPositions` | Import |
| `./spatial-face-tie` | `validateFaceTies` | Import |
| `./beam-slider` | `validateSliderPose` | Import |
| `./common` | `fields, scalar` | Import |
| `../world/validate` | `readValue` | Import |
| `./cosserat` | `validateCosseratHistory` | Import |
| `./spatial-system` | `validateSpatial` | Import |
| `./spatial-beam` | `SpatialBeam, SparseSpatialBeam` | Import (type-only) |

**Exports:**
- Interfaces: `SpatialBeamCheckpoint`
- Functions: `spatialBeamCheckpoint`, `restoreSpatialBeam`

---

### `functions/src/continuum/beam-damping.ts` - B is the operator dual to the selected internal wrench transfer.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./beam-bushing` | `viscousBushings` | Import |
| `../world/validate` | `readValue` | Import |
| `./common` | `finite` | Import |
| `./cosserat` | `independentLaw, CosseratDamping, CosseratLaw, CosseratMatrix` | Import |
| `./spatial-linear` | `denseTangent, sparseTangent` | Import |
| `./spatial-system` | `rotationJacobian, validateSpatial, SpatialLaw` | Import |
| `./spatial-element` | `visitMidpoint` | Import |
| `./beam-fpm-stations` | `fpmStations` | Import |
| `./spatial-fpm` | `matrixRateRows` | Import |
| `./spline-element` | `visitSpline` | Import |
| `./section-differential` | `VisitSection` | Import (type-only) |
| `./spline-rotation` | `SplineWorkspace` | Import (type-only) |
| `./spatial-beam` | `SpatialBeam, SparseSpatialBeam` | Import (type-only) |
| `./nonlinear` | `InvalidDeformation` | Import |

**Exports:**
- Interfaces: `CosseratDampingResponse`, `BeamDampingStation`, `SpatialBeamDamping`
- Functions: `cosseratDampingResponse`, `beamDampingLaw`, `spatialBeamDamping`

---

### `functions/src/continuum/beam-differential.ts` - A jet stores value, gradient, and (when needed) the lower triangle of

**Exports:**
- Types: `Jet`, `Vector`
- Functions: `beamDifferential`

---

### `functions/src/continuum/beam-fpm-stations.ts` - Shared reference integration data for the spatial FPM laws.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./tapered-beam` | `massRule, matrixShapes, BeamProfile` | Import |
| `./cosserat` | `cosseratLaw, cosseratTrial, CosseratLaw, CosseratPlasticity, CosseratResponse` | Import |
| `./spatial-element` | `SpatialMember` | Import (type-only) |
| `./beam-differential` | `beamDifferential, Vector` | Import (type-only) |
| `./section-differential` | `sectionEnergy` | Import |
| `./common` | `scalar, fields` | Import |

**Exports:**
- Interfaces: `FpmPlasticLaw`, `FpmPlasticStation`, `Station`
- Functions: `fpmPlasticLaw`, `fpmStations`, `fpmTrial`

---

### `functions/src/continuum/beam-fpm.ts` - Two-node Timoshenko sections with a general elastic constitutive law.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `multiply, transpose` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./cosserat-matrix` | `principal, rigidityMatrix` | Import |
| `../world/validate` | `readValue` | Import |
| `./cosserat` | `CosseratPlasticity` | Import (type-only) |
| `./common` | `fields, scalar` | Import |

**Exports:**
- Interfaces: `FpmBeamSection`, `FpmBeamElement`, `FpmFrameElement`, `FpmSpatialElement`, `FpmDynamics`
- Functions:

  ```text
  fpmMaterial, spatialMaterial, matrixEnd, matrixStation, matrixBlend, matrixCompliance, matrixRefine,
  frozenFields, frozenStiffness
  ```

- Constants: `fpmRule`

---

### `functions/src/continuum/beam-geometry.ts` - beam-geometry module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, length, sub, unit` | Import |
| `./common` | `fields, scalar, vector` | Import |
| `./tapered-beam` | `beamProfile, matrixProfile` | Import |
| `./beam-fpm` | `FpmBeamElement` | Import (type-only) |
| `./timoshenko` | `beamShear` | Import |
| `./frame` | `BeamElement` | Import (type-only) |

**Exports:**
- Functions: `beamGeometry`, `memberGeometry`

---

### `functions/src/continuum/beam-rotor.ts` - beam-rotor module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, sub, scale` | Import |
| `./common` | `vector` | Import |
| `./cosserat-matrix` | `principal` | Import |
| `./spatial-system` | `rotationJacobian, SpatialState, SpatialLaw` | Import |
| `./spatial-beam` | `SpatialBeamNode` | Import (type-only) |

**Exports:**
- Functions: `beamRotorNodes`, `bodyInertiaLaw`, `stageBodySpin`

---

### `functions/src/continuum/beam-slider.ts` - Sliding spline supports. Exact guides intersect the current centerline

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../multibody/spherical` | `advanceOrientation` | Import |
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, finite, vector` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./shell-distance` | `roots, inner` | Import |
| `./spline-geometry` | `splineShape, weighted` | Import |
| `./spatial-element` | `SpatialMember` | Import (type-only) |
| `./spatial-beam` | `SpatialBeam, SparseSpatialBeam` | Import (type-only) |
| `./spatial-system` | `rotationJacobian, SpatialConstraints` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |

**Exports:**
- Interfaces: `SpatialBeamSlider`, `BeamSliderData`, `SpatialBeamSliderResult`
- Functions: `sliderState`, `setSpatialBeamSlider`, `validateSliderPose`, `spatialBeamSlider`, `sliderLaw`

---

### `functions/src/continuum/beam-wrench.ts` - Point and line loads in material coordinates. Use the same interpolated

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply, quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./ancf-beam-kinematics` | `cross` | Import |
| `./shell-distance` | `inner` | Import |
| `./spline-geometry` | `weighted, splineShape, quadrature, SplineSpan` | Import |
| `./spline-rotation` | `differential, splineFrame, Differential, SplineWorkspace` | Import |
| `./spline-inertia` | `spinMap` | Import |
| `./spatial-system` | `validateSpatial, SpatialLaw` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |
| `./spatial-element` | `SpatialMember` | Import (type-only) |
| `./spatial-beam` | `SpatialBeam, SparseSpatialBeam` | Import (type-only) |

**Exports:**
- Interfaces: `SpatialWrenchState`, `SpatialWrenchStation`, `SpatialWrenchResult`
- Types: `SpatialBeamWrench`
- Functions: `wrenchState`, `setSpatialBeamWrench`, `validateWrenchPositions`, `spatialBeamWrench`, `wrenchLaw`

---

### `functions/src/continuum/bernstein.ts` - bernstein module

**Exports:**
- Functions: `positiveBernstein`

---

### `functions/src/continuum/cohesive.ts` - Instantaneous openings for peak localization. These must remain available

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |
| `./common` | `fields, scalar` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./shell` | `Facet` | Import (type-only) |
| `./shell-sliding` | `readSliding, slidingPoint, ShellSliding, ShellSlidingPoint, SlidingBase` | Import |

**Exports:**
- Interfaces: `CohesiveInterface`, `CohesiveLaw`, `CohesivePoint`, `CohesiveResponse`, `Panel`
- Functions: `cohesiveInterfaces`, `cohesiveRemaining`, `cohesiveOpenings`, `assembleCohesive`

---

### `functions/src/continuum/common.ts` - common module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `gravity` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ValueRule` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |

**Exports:**
- Functions: `fields`, `gravity`, `finite`
- Constants: `scalar`, `vector`

---

### `functions/src/continuum/corotational.ts` - Scaled Newton iteration for the right polar decomposition F=RU.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `det, mat3Inverse` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, dot, sub, scale, length, Vec` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |

**Exports:**
- Interfaces: `CorotationalStress`
- Functions: `pointLaw`, `rotatingCell`, `cornerLaw`

---

### `functions/src/continuum/cosserat-fiber.ts` - Cyclic permutations of (a,b,b), with weights as fractions of triangle area.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, scalar` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./cosserat-matrix` | `principal, rigidityMatrix` | Import |
| `./cosserat` | `CosseratHistory, CosseratResponse` | Import (type-only) |
| `./frame` | `BeamSectionProperties` | Import (type-only) |

**Exports:**
- Interfaces: `CosseratFiberMaterial`, `CosseratFiberSection`, `CosseratFiber`, `CosseratFiberResponse`, `CosseratFiberLaw`
- Functions: `fiberLaw`, `cosseratFiberProperties`, `validateFiberHistory`, `checkFiberOrientation`, `fiberTrial`, `cosseratFiberSectionResponse`

---

### `functions/src/continuum/cosserat-matrix.ts` - Equilibrate forces and moments independently before factoring the

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./cosserat` | `CosseratLaw, CosseratResponse` | Import (type-only) |
| `../world/validate` | `readValue` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |

**Exports:**
- Functions: `principal`, `rigidityMatrix`, `spanLaw`, `matrixTrial`

---

### `functions/src/continuum/cosserat.ts` - cosserat module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./cosserat-fiber` | `fiberLaw, fiberTrial, validateFiberHistory, CosseratFiber, CosseratFiberSection, CosseratFiberLaw` | Import |
| `./cosserat-matrix` | `matrixTrial, rigidityMatrix` | Import |
| `./spline-geometry` | `BeamSpline` | Import (type-only) |
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, scalar` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |

**Exports:**
- Interfaces: `CosseratPlasticity`, `CosseratDamping`, `CosseratBeam`, `CosseratHistory`, `CosseratResponse`, `CosseratLaw`
- Types: `CosseratMatrix`
- Functions: `cosseratLaw`, `cosseratWidth`, `validateCosseratHistory`, `cosseratTrial`, `independentLaw`, `cosseratSectionResponse`

---

### `functions/src/continuum/coupling.ts` - Resolve discrete no-penetration contact between fluid particles and rigid

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World, InteractionGroups` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/broadphase` | `groupsMatch, colliderAabb` | Import |
| `../collision/contacts` | `colliderProxy` | Import |
| `../collision/proxy` | `pointProxy` | Import |
| `../collision/narrowphase` | `proximity` | Import |
| `../collision/pose` | `bodyPose` | Import |
| `../dynamics/actions` | `applyAngularImpulse, applyImpulse, velocityAtPoint` | Import |
| `../dynamics/sample` | `worldInverseInertia` | Import |
| `../world/handles` | `requireSlot, activeCollider` | Import |
| `../world/bodies` | `getBodyType` | Import |
| `../world/storage` | `readColumn` | Import |
| `../world/step` | `step` | Import |
| `../collision/vector` | `cross, sub, dot, scale, add, neg, length` | Import |
| `./common` | `fields, scalar` | Import |
| `./fluid` | `sample, Fluid` | Import |
| `./granular` | `grainMaterial, granularNormalForce, granularResistanceTorque, pairGranularMaterial, stepGranular, Granular` | Import |

**Exports:**
- Interfaces: `GranularCouplingOptions`, `GranularBoundaryLoad`, `GranularCouplingReport`
- Functions: `coupleFluid`, `coupleGranular`, `stepCoupledGranular`

---

### `functions/src/continuum/drucker-prager.ts` - drucker-prager module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, scalar` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |

**Exports:**
- Interfaces: `DruckerPragerOptions`, `DruckerPragerResponse`
- Functions: `readDruckerPrager`, `nonAssociated`, `plasticDilation`, `plasticEnergy`, `returnDruckerPrager`

---

### `functions/src/continuum/electrostatic.ts` - electrostatic module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `choFactor, choSolve, electricConstant, CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `dot, length` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./scalar-tetra` | `scalarIndices, scalarMesh, denseScalarMatrix, scalarTensor, addScalarBlock, ScalarMatrix` | Import |
| `./sparse-solver` | `solveFree, Triplets, SparseSolveError, SparseSolverOptions, SparseSolveReport` | Import |

**Exports:**
- Interfaces: `ElectrostaticNode`, `ElectrostaticSurface`, `ElectrostaticOptions`, `Electrostatic`, `SparseElectrostatic`, `ElectrostaticReport`
- Types: `ElectrostaticElement`, `ElectrostaticElectrode`
- Functions: `createElectrostatic`, `createSparseElectrostatic`, `appliedElectrostaticCharge`, `electrostaticResponse`, `electrostaticForces`, `solveElectrostatic`, `solveSparseElectrostatic`, `electrodeCapacitance`

---

### `functions/src/continuum/finite-plastic.ts` - Weight P ∇N by reference volume (default) or current volume. The latter

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `CsrMatrix, eigSym3, mat3Inverse, mat3MulVec, mat3Multiply, mat3Transpose` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, finite, scalar` | Import |
| `./nonlinear` | `InvalidDeformation, solveNonlinear, solveSparseNonlinear` | Import |
| `./plastic` | `createPlastic, createSparsePlastic, Plastic, PlasticMaterial, ResolvedPlasticMaterial, PlasticOptions, SparsePlasticSolverOptions, SparsePlasticSolveResult` | Import |
| `./solid` | `SolidSolveResult, SolidSolverOptions` | Import (type-only) |
| `./sparse-solver` | `Triplets` | Import |
| `./sparse-lu` | `solveSparseLU` | Import |
| `./drucker-prager` | `nonAssociated, plasticDilation, returnDruckerPrager, DruckerPragerResponse` | Import |
| `./hexahedron` | `checkHexaTrial` | Import |
| `./structure` | `StructuralElement, TetraElement, QuadraticTetraElement, HexaElement` | Import (type-only) |
| `./quadratic-tetra` | `checkQuadraticTrial` | Import |
| `./plastic-quadrature` | `initializeSites, integratePlastic, PlasticAssembly` | Import |

**Exports:**
- Interfaces:

  ```text
  FinitePlasticOptions, FinitePlasticPointHistory, FinitePlasticHistory, FinitePlastic,
  SparseFinitePlastic, FinitePlasticPointResponse, FinitePlasticElementResponse,
  FinitePlasticResponse, SparseFinitePlasticResponse
  ```

- Types: `FinitePlasticForceVolume`, `SparseFinitePlasticSolverOptions`, `SparseFinitePlasticSolveResult`
- Functions: `createFinitePlastic`, `createSparseFinitePlastic`, `finitePlasticResponse`, `sparseFinitePlasticResponse`, `solveFinitePlastic`, `solveSparseFinitePlastic`, `stepFinitePlastic`, `stepSparseFinitePlastic`

---

### `functions/src/continuum/fluid-boundary.ts` - Adami pressure extrapolation includes wall acceleration. No fluid neighbour

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `makePose, pointToWorld` | Import |
| `../collision/vector` | `add, cross, scale, sub` | Import |
| `../dynamics/loads` | `applyForce, applyTorque` | Import |
| `../world/bodies` | `getAngularVelocity, getBodyType, getLinearVelocity, getPosition, isBodyEnabled` | Import |
| `../world/mass-frame` | `originPose` | Import |
| `../world/snapshot` | `encodeEnvelope, restore, snapshot` | Import |
| `../world/step` | `step` | Import |
| `../world/targets` | `startTargets` | Import |
| `../world/planar` | `readWorldRotation` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./fluid` | `advanceFluidParticles, sample, Fluid` | Import |
| `./fluid-markers` | `createFluidMarkers, FluidMarkerShape` | Import |
| `./neighbors` | `neighbors` | Import |

**Exports:**
- Interfaces: `FluidBoundary`, `FluidCoupling`, `FluidBoundaryLoad`, `FluidCouplingReport`, `MarkerState`
- Functions: `createFluidCoupling`, `prepareCoupling`, `stepCoupledFluid`

---

### `functions/src/continuum/fluid-markers.ts` - Dekker splitting recovers the low bits of z² that round away in a

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, scalar, vector` | Import |

**Exports:**
- Types: `FluidMarkerShape`
- Functions: `createFluidMarkers`

---

### `functions/src/continuum/fluid.ts` - fluid module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./neighbors` | `neighbors` | Import |
| `./common` | `fields, finite, gravity, scalar, vector` | Import |

**Exports:**
- Interfaces: `FluidBounds`, `FluidOptions`, `Fluid`
- Functions: `sample`, `createFluid`, `advanceFluidParticles`, `stepFluid`, `fluidTimeStep`

---

### `functions/src/continuum/frame.ts` - frame module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `multiply, transpose` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./timoshenko` | `interpolateMass, localMatrices, sectionResult, BeamShear, BeamSectionResult, TimoshenkoMassInterpolation` | Import |
| `./timoshenko` | `BeamShear, BeamSectionResult, TimoshenkoMassInterpolation` | Re-export (type-only) |
| `./tapered-beam` | `matrixShapes, profileMatrices, profileSection, BeamProfile` | Import |
| `./tapered-beam` | `BeamProfile` | Re-export (type-only) |
| `./beam-geometry` | `memberGeometry` | Import |
| `./beam-fpm` | `fpmMaterial, FpmFrameElement` | Import |
| `./beam-fpm` | `FpmBeamElement, FpmBeamSection, FpmFrameElement` | Re-export (type-only) |
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, finite, gravity, scalar, vector` | Import |
| `./linear` | `advance, energy, product` | Import |
| `./modes` | `eigenmodes` | Import |
| `./structure` | `StructuralMode, StructureIntegrator` | Import (type-only) |

**Exports:**
- Interfaces: `FrameNode`, `BeamSectionProperties`, `BeamElement`, `FrameBeamElement`, `FrameOptions`, `FrameInput`, `Frame`
- Functions: `createFrame`, `solveFrame`, `stepFrame`, `frameModes`, `frameEnergy`, `frameForces`, `frameSection`, `fpmShapeFunctions`
- Re-exports: `BeamShear`, `BeamSectionResult`, `TimoshenkoMassInterpolation`, `BeamProfile`, `FpmBeamElement`, `FpmBeamSection`, `FpmFrameElement`

---

### `functions/src/continuum/granular.ts` - Evaluate normal repulsive + adhesive forces (N) for a granular contact.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, finite, gravity, scalar, vector` | Import |
| `./neighbors` | `neighbors` | Import |
| `../collision/vector` | `AXES, add, sub, scale, dot, length, cross, neg` | Import |

**Exports:**
- Interfaces: `GranularMaterial`, `ResolvedGranularMaterial`, `GranularOptions`, `Granular`, `EffectiveGranularContact`
- Types: `GranularContactModel`, `GranularCohesionModel`
- Functions: `createGranular`, `grainMaterial`, `pairGranularMaterial`, `granularNormalForce`, `granularResistanceTorque`, `granularTimeStep`, `isUniformHookeGranular`, `stepGranular`

---

### `functions/src/continuum/hexa-enhancement.ts` - Each mode is a parent coordinate times a symmetric dyad of reciprocal

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `choFactor, choSolve` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, dot, scale, unit, Vec` | Import |
| `./common` | `scalar` | Import |
| `./hexahedron` | `hexaJacobian, HexaGeometry` | Import |

**Exports:**
- Interfaces: `HexaStrainResult`
- Types: `HexaStrainRule`, `HexaEnhancement`
- Functions: `prepareEnhancement`, `combineEnhancement`, `enhancementAt`, `condenseEnhancement`, `addEASForceDefect`

---

### `functions/src/continuum/hexahedron.ts` - Quadratic serendipity basis. Each edge midpoint carries one

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./bernstein` | `positiveBernstein` | Import |
| `../collision/vector` | `add, cross, dot, length, scale, sub, Vec` | Import |
| `./common` | `finite, scalar, vector` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./structure` | `Structure` | Import (type-only) |

**Exports:**
- Interfaces: `HexaGeometry`
- Functions:

  ```text
  hexaWeights, hexaDerivatives, hexahedron, checkHexaTrial, hexaMass, natural, hexaJacobian,
  hexaGradients, hexaCurvature, hexaPoint, hexaVolume, hexaFaceForces
  ```

- Constants: `hexaEdges`, `hexaFaces`, `gauss3`, `gauss5`

---

### `functions/src/continuum/index.ts` - Package entry point for @danielsimonjr/physjs (re-exports 159 symbols)

**External Dependencies:**
| Package | Import |
|---------|--------|
| `yaml` | `parseDocument, stringify` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-shell` | `createAncfShell, createSparseAncfShell, AncfShell, SparseAncfShell, AncfShellInput` | Import |
| `./ancf-shell` | `*` | Re-export |
| `./ancf-shell-coupling` | `createAncfShellCoupling, stepCoupledAncfShell, snapshotAncfShellCoupling, restoreAncfShellCoupling, AncfShellBinding, AncfShellCoupling, AncfShellCouplingOptions, AncfShellCouplingReport` | Re-export |
| `./ancf-shell-impact` | `*` | Re-export |
| `./triangle-shell` | `createTriangleShell, createSparseTriangleShell, TriangleShell, SparseTriangleShell, TriangleShellOptions` | Import |
| `./triangle-shell` | `*` | Re-export |
| `./ancf-beam` | `createAncfBeam, createSparseAncfBeam, AncfBeam, SparseAncfBeam, AncfBeamInput` | Import |
| `./ancf-beam` | `*` | Re-export |
| `./ancf-cable` | `createAncfCable, createSparseAncfCable, AncfCable, SparseAncfCable, AncfCableOptions` | Import |
| `./ancf-cable` | `*` | Re-export |
| `./ancf-coupling` | `*` | Re-export |
| `./spatial-linear` | `SpatialLinearOptions, SpatialLinearReport, SparseSpatialSolverOptions, SparseSpatialSolveResult` | Re-export (type-only) |
| `./spatial-shell` | `createSparseSpatialShell, SparseSpatialShell, createSpatialShell, SpatialShell, SpatialShellOptions` | Import |
| `./spatial-shell` | `*` | Re-export |
| `./common` | `fields` | Import |
| `./solid` | `createSolid, createSparseSolid, Solid, SparseSolid, SolidOptions` | Import |
| `./frame` | `createFrame, Frame, FrameInput` | Import |
| `./structure` | `createStructure, createSparseStructure, Structure, SparseStructure, StructureOptions` | Import |
| `./fluid` | `createFluid, Fluid, FluidOptions` | Import |
| `./granular` | `createGranular, Granular, GranularOptions` | Import |
| `./peridynamics` | `createPeridynamics, Peridynamics, PeridynamicsOptions` | Import |
| `./shell` | `createShell, Shell, ShellOptions` | Import |
| `./plastic` | `createPlastic, createSparsePlastic, Plastic, SparsePlastic, PlasticOptions` | Import |
| `./finite-plastic` | `createFinitePlastic, createSparseFinitePlastic, FinitePlastic, SparseFinitePlastic, FinitePlasticOptions` | Import |
| `./planar-beam` | `createPlanarBeam, createSparsePlanarBeam, PlanarBeam, SparsePlanarBeam, PlanarBeamOptions` | Import |
| `./spatial-beam` | `createSparseSpatialBeam, SparseSpatialBeam, createSpatialBeam, SpatialBeam, SpatialBeamInput` | Import |
| `./spatial-beam` | `*` | Re-export |
| `./adaptive` | `*` | Re-export |
| `./planar-beam` | `*` | Re-export |
| `./plastic` | `*` | Re-export |
| `./finite-plastic` | `*` | Re-export |
| `./shell` | `createShell, solveShell, stepShell, shellEnergy, shellResponse, Shell, ShellElement, ShellNode, ShellOptions, ShellResponse, LayeredShellElement, ShellLayer, ShellLayerFace, ShellLayerResponse` | Re-export |
| `./granular` | `*` | Re-export |
| `./peridynamics` | `*` | Re-export |
| `./solid` | `*` | Re-export |
| `./frame` | `*` | Re-export |
| `./structure` | `*` | Re-export |
| `./thermal` | `createThermal, createSparseThermal, Thermal, SparseThermal, ThermalOptions` | Import |
| `./thermal` | `*` | Re-export |
| `./electrostatic` | `createElectrostatic, createSparseElectrostatic, Electrostatic, SparseElectrostatic, ElectrostaticOptions` | Import |
| `./electrostatic` | `*` | Re-export |
| `./thermoelastic` | `createThermoelastic, createSparseThermoelastic, Thermoelastic, SparseThermoelastic, ThermoelasticOptions` | Import |
| `./thermoelastic` | `*` | Re-export |
| `./sparse-modes` | `sparseStructureModes, SparseModeError, SparseModeOptions, SparseModeReport` | Re-export |
| `./warping-frame` | `createWarpingFrame, createSparseWarpingFrame, WarpingFrame, SparseWarpingFrame, WarpingFrameInput` | Import |
| `./warping-frame` | `*` | Re-export |
| `./wagner-frame` | `createWagnerFrame, createSparseWagnerFrame, WagnerFrame, SparseWagnerFrame, WagnerFrameOptions` | Import |
| `./wagner-frame` | `*` | Re-export |
| `./fluid` | `createFluid, stepFluid, fluidTimeStep, Fluid, FluidOptions, FluidBounds` | Re-export |
| `./coupling` | `coupleFluid, coupleGranular, stepCoupledGranular, GranularCouplingOptions, GranularCouplingReport, GranularBoundaryLoad` | Re-export |
| `./soft-mesh` | `*` | Re-export |
| `./soft-body` | `*` | Re-export |
| `./soft-particle-loads` | `*` | Re-export |
| `./soft-sleep` | `isSoftBodySleeping, wakeSoftBody` | Re-export |
| `./soft-plastic` | `softCellPlasticDeformation` | Re-export |
| `./soft-elastic` | `setSoftElasticity, softCellResponse, SoftElasticity, SoftElasticReport` | Re-export |
| `./soft-cut` | `SoftTear, softPieces, tearSoftEdges, cutSoftBody, softBlade` | Re-export |
| `./soft-pieces` | `separateSoftPieces, SoftPiece` | Re-export |
| `./soft-fracture` | `fractureSoftCell, SoftFractureOptions` | Re-export |
| `./soft-cell-split` | `splitSoftCells, SoftCellSplit` | Re-export |
| `./soft-pending` | `setPendingSoftTears, getPendingSoftTears, SoftTearRequest, SoftRopeFractureOptions` | Re-export |
| `./soft-rope-split` | `splitSoftRope, SoftRopeSplit` | Re-export |
| `./soft-step` | `*` | Re-export |
| `./soft-binding` | `bindSoftSkin, refineSoftSurface, SoftSkin, SoftSkinOptions, DirectSkinOptions` | Re-export |
| `./soft-skin` | `updateSoftSkin, sampleSoftSkin, softSkinVertex, applySoftSkinImpulse, applySoftSkinForce, SoftSkinPoint, SoftSkinBuffers` | Re-export |
| `./soft-skin-query` | `raycastSoftSkin, projectSoftSkin, SoftSkinHit, SoftSkinProjection` | Re-export |
| `./soft-cluster` | `SoftCluster, SoftClusterMeshOptions, SoftClusterMesh, isSoftClusterLive, addSoftCluster, removeSoftCluster, SoftClusterMaterial, setSoftClusterMaterial, setSoftClusterShapeMatching, getSoftClusterShapeMatching, softClusterState, setSoftClusterPinned, setSoftClusterTarget, addSoftClusterMesh, softClusterMeshes, setSoftClusterMeshEnabled, removeSoftClusterMesh, softClusterReaction` | Re-export |
| `./soft-cluster-proxy` | `addSoftClusterProxy, removeSoftClusterProxy, syncSoftClusterProxy, getSoftClusterProxy` | Re-export |
| `./soft-cluster-frame` | `softClusterFrame` | Re-export |
| `./soft-cluster-load` | `softClusterMotion, applySoftClusterImpulse, applySoftClusterAngularImpulse, applySoftClusterForce, applySoftClusterTorque` | Re-export |
| `./soft-cluster-joint` | `addSoftClusterJoint, getSoftClusterJointControl, getSoftClusterJointState, restoreSoftClusterJointState, SoftClusterJointState, setSoftClusterJointMotor, setSoftClusterJointLimits, removeSoftClusterJoint, isSoftClusterJointLive, SoftClusterJoint, SoftClusterJointOptions` | Re-export |
| `./soft-cluster-drive` | `SoftClusterAxisReaction` | Re-export (type-only) |
| `./soft-cluster-constraint` | `SoftClusterJointReaction, SoftClusterJointSide` | Re-export (type-only) |
| `./fluid-markers` | `createFluidMarkers, FluidMarkerShape` | Re-export |
| `./fluid-boundary` | `createFluidCoupling, stepCoupledFluid, FluidCoupling, FluidBoundary, FluidCouplingReport, FluidBoundaryLoad` | Re-export |
| `./shell-coupling` | `*` | Re-export |

**Exports:**
- Types: `Continuum`, `ContinuumScenario`
- Functions: `createContinuum`, `loadContinuum`, `serializeContinuum`
- Re-exports:

  ```text
  * from ./ancf-shell, createAncfShellCoupling, stepCoupledAncfShell, snapshotAncfShellCoupling,
  restoreAncfShellCoupling, AncfShellBinding, AncfShellCoupling, AncfShellCouplingOptions,
  AncfShellCouplingReport, * from ./ancf-shell-impact, * from ./triangle-shell, * from ./ancf-beam,
  * from ./ancf-cable, * from ./ancf-coupling, SpatialLinearOptions, SpatialLinearReport,
  SparseSpatialSolverOptions, SparseSpatialSolveResult, * from ./spatial-shell, * from ./spatial-beam,
  * from ./adaptive, * from ./planar-beam, * from ./plastic, * from ./finite-plastic, createShell,
  solveShell, stepShell, shellEnergy, shellResponse, Shell, ShellElement, ShellNode, ShellOptions,
  ShellResponse, LayeredShellElement, ShellLayer, ShellLayerFace, ShellLayerResponse,
  * from ./granular, * from ./peridynamics, * from ./solid, * from ./frame, * from ./structure,
  * from ./thermal, * from ./electrostatic, * from ./thermoelastic, sparseStructureModes,
  SparseModeError, SparseModeOptions, SparseModeReport, * from ./warping-frame, * from ./wagner-frame,
  createFluid, stepFluid, fluidTimeStep, Fluid, FluidOptions, FluidBounds, coupleFluid,
  coupleGranular, stepCoupledGranular, GranularCouplingOptions, GranularCouplingReport,
  GranularBoundaryLoad, * from ./soft-mesh, * from ./soft-body, * from ./soft-particle-loads,
  isSoftBodySleeping, wakeSoftBody, softCellPlasticDeformation, setSoftElasticity, softCellResponse,
  SoftElasticity, SoftElasticReport, SoftTear, softPieces, tearSoftEdges, cutSoftBody, softBlade,
  separateSoftPieces, SoftPiece, fractureSoftCell, SoftFractureOptions, splitSoftCells, SoftCellSplit,
  setPendingSoftTears, getPendingSoftTears, SoftTearRequest, SoftRopeFractureOptions, splitSoftRope,
  SoftRopeSplit, * from ./soft-step, bindSoftSkin, refineSoftSurface, SoftSkin, SoftSkinOptions,
  DirectSkinOptions, updateSoftSkin, sampleSoftSkin, softSkinVertex, applySoftSkinImpulse,
  applySoftSkinForce, SoftSkinPoint, SoftSkinBuffers, raycastSoftSkin, projectSoftSkin, SoftSkinHit,
  SoftSkinProjection, SoftCluster, SoftClusterMeshOptions, SoftClusterMesh, isSoftClusterLive,
  addSoftCluster, removeSoftCluster, SoftClusterMaterial, setSoftClusterMaterial,
  setSoftClusterShapeMatching, getSoftClusterShapeMatching, softClusterState, setSoftClusterPinned,
  setSoftClusterTarget, addSoftClusterMesh, softClusterMeshes, setSoftClusterMeshEnabled,
  removeSoftClusterMesh, softClusterReaction, addSoftClusterProxy, removeSoftClusterProxy,
  syncSoftClusterProxy, getSoftClusterProxy, softClusterFrame, softClusterMotion,
  applySoftClusterImpulse, applySoftClusterAngularImpulse, applySoftClusterForce,
  applySoftClusterTorque, addSoftClusterJoint, getSoftClusterJointControl, getSoftClusterJointState,
  restoreSoftClusterJointState, SoftClusterJointState, setSoftClusterJointMotor,
  setSoftClusterJointLimits, removeSoftClusterJoint, isSoftClusterJointLive, SoftClusterJoint,
  SoftClusterJointOptions, SoftClusterAxisReaction, SoftClusterJointReaction, SoftClusterJointSide,
  createFluidMarkers, FluidMarkerShape, createFluidCoupling, stepCoupledFluid, FluidCoupling,
  FluidBoundary, FluidCouplingReport, FluidBoundaryLoad, * from ./shell-coupling
  ```


---

### `functions/src/continuum/laminate.ts` - Strain transforms from element axes to material axes. The dual stress transform

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `multiply, transpose` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `dot` | Import |
| `./common` | `fields, scalar` | Import |

**Exports:**
- Interfaces: `ShellLayer`, `LayeredShellElement`, `ShellLayerFace`, `ShellLayerResponse`, `Section`
- Functions: `section`, `layerResponse`

---

### `functions/src/continuum/linear-tetra.ts` - linear-tetra module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `det, inv` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, length, neg, sub` | Import |

**Exports:**
- Functions: `linearTetra`

---

### `functions/src/continuum/linear.ts` - linear module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `choFactor, choSolve, CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `dot` | Import |
| `./common` | `finite` | Import |
| `./sparse-solver` | `solveFree, SparseSolverOptions, SparseSolveReport` | Import |
| `./structure` | `StructureIntegrator` | Import (type-only) |

**Exports:**
- Functions: `product`, `advance`, `energy`

---

### `functions/src/continuum/modes.ts` - modes module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `eigh` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `finite` | Import |
| `./structure` | `StructuralMode` | Import (type-only) |

**Exports:**
- Functions: `eigenmodes`

---

### `functions/src/continuum/mooney-rivlin.ts` - Symmetric tensors use xx, yy, zz, xy, xz, yz. Strain variations use

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `luFactor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `dot, Vec` | Import |
| `./common` | `scalar` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./hexa-enhancement` | `combineEnhancement, HexaEnhancement` | Import |

**Exports:**
- Interfaces: `MooneyRivlinMaterial`, `MooneyRivlinResponse`
- Functions: `mooneyRivlin`, `rubberPoint`, `condenseRubber`

---

### `functions/src/continuum/neighbors.ts` - neighbors module

**Exports:**
- Functions: `neighbors`

---

### `functions/src/continuum/nonlinear.ts` - Avoid passing large sparse residuals through the engine's argument stack.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `lusolve` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, finite, scalar` | Import |
| `./solid` | `SolidSolverOptions, SolidSolveResult, SparseSolidSolveResult, SparseSolidSolverOptions` | Import (type-only) |
| `./sparse-solver` | `addReduced, Triplets, solveTangent, sparseControls, SparseSolveReport` | Import |
| `./structure` | `Structure` | Import (type-only) |

**Exports:**
- Classes: `InvalidDeformation`, `NewtonFailure`
- Interfaces: `TrialRate`
- Functions: `residualNorm`, `solveNonlinear`, `solveSparseNonlinear`

---

### `functions/src/continuum/particle-shader.ts` - Keep the squared components in range even for very large or very small

**Exports:**
- Constants: `particleShader`, `boundaryShader`

---

### `functions/src/continuum/peridynamics.ts` - Three-dimensional prototype microelastic brittle material with constant influence.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, finite, gravity, scalar, vector` | Import |
| `./neighbors` | `neighbors` | Import |

**Exports:**
- Interfaces: `PeridynamicNode`, `PeridynamicsOptions`, `PeridynamicBond`, `Peridynamics`
- Functions: `createPeridynamics`, `peridynamicResponse`, `peridynamicTimeStep`, `stepPeridynamics`

---

### `functions/src/continuum/planar-beam.ts` - planar-beam module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./spatial-linear` | `denseTangent, sparseSystem, sparseTangent, SpatialAdd, SpatialLinearReport, SparseSpatialSolverOptions, SparseSpatialSolveResult` | Import |
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./nonlinear` | `InvalidDeformation, solveNonlinear` | Import |
| `./solid` | `SolidSolverOptions, SolidSolveResult` | Import (type-only) |

**Exports:**
- Interfaces: `PlanarBeamNode`, `PlanarBeamElement`, `PlanarBeamOptions`, `PlanarBeam`, `PlanarBeamResult`, `PlanarBeamResponse`, `SparsePlanarBeam`, `SparsePlanarBeamResponse`
- Types: `SparsePlanarBeamSolverOptions`, `SparsePlanarBeamSolveResult`
- Functions: `createPlanarBeam`, `createSparsePlanarBeam`, `planarBeamResponse`, `sparsePlanarBeamResponse`, `solvePlanarBeam`, `stepPlanarBeam`, `solveSparsePlanarBeam`, `stepSparsePlanarBeam`

---

### `functions/src/continuum/plastic-quadrature.ts` - plastic-quadrature module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./drucker-prager` | `plasticEnergy` | Import |
| `./plastic` | `ResolvedPlasticMaterial` | Import (type-only) |
| `./structure` | `StructuralElement` | Import (type-only) |

**Exports:**
- Interfaces: `PlasticAssembly`
- Functions: `initializeSites`, `integratePlastic`

---

### `functions/src/continuum/plastic.ts` - A trial exactly on the current yield surface uses the elastic unloading branch.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `dot, sub` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./nonlinear` | `solveNonlinear, solveSparseNonlinear` | Import |
| `./sparse-solver` | `Triplets` | Import |
| `./plastic-quadrature` | `initializeSites, integratePlastic, PlasticAssembly` | Import |
| `./sparse-lu` | `solveSparseLU` | Import |
| `./drucker-prager` | `nonAssociated, plasticDilation, plasticEnergy, readDruckerPrager, returnDruckerPrager, DruckerPragerOptions, DruckerPragerResponse` | Import |
| `./drucker-prager` | `DruckerPragerOptions, DruckerPragerResponse` | Re-export (type-only) |
| `./solid` | `SolidSolveResult, SolidSolverOptions, SparseSolidSolverOptions, SparseSolidSolveResult` | Import (type-only) |
| `./structure` | `createStructure, createSparseStructure, StructuralElement, Structure, StructureNode, StructureOptions, TetraElement, HexaElement, QuadraticTetraElement, TrussElement` | Import |

**Exports:**
- Interfaces:

  ```text
  PlasticMaterial, PlasticNode, PlasticOptions, TetraPlasticHistory, HexaPlasticHistory, Plastic,
  SparsePlastic, TetraPlasticResponse, HexaPlasticResponse, PlasticResponse, SparsePlasticResponse
  ```

- Types: `SparsePlasticSolverOptions`, `SparsePlasticSolveResult`, `ResolvedPlasticMaterial`, `PlasticHistory`, `PlasticElementResponse`
- Functions: `createPlastic`, `createSparsePlastic`, `plasticResponse`, `sparsePlasticResponse`, `solvePlastic`, `stepPlastic`, `solveSparsePlastic`, `stepSparsePlastic`
- Re-exports: `DruckerPragerOptions`, `DruckerPragerResponse`

---

### `functions/src/continuum/probe-coupling.ts` - An attached flexible body's apparent mass can be larger than the rigid

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `sub, length` | Import |
| `../dynamics/loads` | `applyForce, applyTorque` | Import |
| `../world/bodies` | `getBodyType, isBodyEnabled` | Import |
| `../world/snapshot` | `snapshot, restore` | Import |
| `../world/step` | `step` | Import |
| `./common` | `fields, scalar` | Import |
| `./shell-coupling` | `ShellBodyLoad, ShellCouplingOptions, ShellCouplingReport` | Import (type-only) |

**Exports:**
- Classes: `ProbeCouplingFailure`
- Functions: `coupleProbes`

---

### `functions/src/continuum/quadratic-tetra.ts` - A determinant of three linear columns is cubic. Its Bernstein coefficients

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, length, scale, sub, Vec` | Import |
| `./common` | `finite, scalar, vector` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./structure` | `Structure` | Import (type-only) |

**Exports:**
- Interfaces: `TetraGeometry`
- Functions:

  ```text
  tetraWeights, tetraDerivatives, quadraticMass, quadraticTetra, checkQuadraticTrial, tetraGradients,
  barycentric, tetraVolume, tetraPoint, tetraFaceForces
  ```

- Constants: `edges`, `triangleQuadrature`

---

### `functions/src/continuum/scalar-elements.ts` - scalar-elements module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, dot, length, scale, sub, unit, Vec` | Import |
| `./common` | `scalar` | Import |
| `./hexahedron` | `gauss3, gauss5, hexaEdges, hexaFaces, hexaGradients, hexahedron, hexaMass, hexaWeights, natural, HexaGeometry` | Import |
| `./linear-tetra` | `linearTetra` | Import |
| `./quadratic-tetra` | `barycentric, edges, quadraticMass, quadraticTetra, tetraGradients, tetraWeights, triangleQuadrature, TetraGeometry` | Import |
| `./scalar-tetra` | `addScalarBlock, scalarIndices, ScalarMatrix` | Import |

**Exports:**
- Interfaces: `ScalarStation`, `ScalarBoundaryData`
- Types: `ScalarElementData`
- Functions: `assembleCapacity`, `generalizedScalarMesh`, `assembleConductance`, `evaluateScalarElement`, `accumulateElementInternalFlux`

---

### `functions/src/continuum/scalar-tetra.ts` - scalar-tetra module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `choFactor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, dot, length, sub` | Import |
| `./common` | `scalar, vector` | Import |
| `./linear-tetra` | `linearTetra` | Import |

**Exports:**
- Types: `ScalarMatrix`
- Functions: `scalarTensor`, `scalarIndices`, `denseScalarMatrix`, `scalarMesh`, `addScalarBlock`

---

### `functions/src/continuum/section-differential.ts` - First variation of resultants used in the independent moment transfer.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./beam-differential` | `beamDifferential, Vector` | Import (type-only) |
| `./cosserat` | `CosseratResponse` | Import (type-only) |

**Exports:**
- Types: `VisitSection`
- Functions: `resultantJets`, `sectionEnergy`

---

### `functions/src/continuum/shell-capsule.ts` - shell-capsule module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionMultiply, quaternionRotate, quaternionSlerp` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, sub, scale, cross, length` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./shell-reference` | `weighted` | Import |
| `./shell-distance` | `closestPanel, closestTriangles, inner, PanelFoot` | Import |

**Exports:**
- Interfaces: `CapsuleFoot`, `CapsuleWitness`
- Functions: `closestCapsule`, `checkCapsuleSweep`, `capsuleMotion`

---

### `functions/src/continuum/shell-contact.ts` - Subdivide only contact integration, and only on broadphase candidates.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross` | Import |
| `./shell-capsule` | `capsuleMotion, CapsuleWitness` | Import |
| `./common` | `fields, scalar` | Import |
| `./cohesive` | `CohesiveResponse, Panel` | Import (type-only) |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./shell-distance` | `checkPanelSweep, closestPanel, closestTriangles, inner, PanelFoot` | Import |
| `./shell` | `corners, shape` | Import |
| `./shell-friction` | `normalResponse, shearResponse, ShellContactShear` | Import |
| `./shell-reference` | `weighted` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |

**Exports:**
- Interfaces: `ShellSelfContact`, `ShellContactPoint`, `ShellContactResponse`, `Hit`
- Functions: `readSelfContact`, `relative`, `contactBox`, `contactStation`, `assembleSelfContact`, `validateContactSweep`

---

### `functions/src/continuum/shell-coupling.ts` - shell-coupling module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `pointToLocal, pointToWorld` | Import |
| `../collision/vector` | `add, cross, sub, length` | Import |
| `./probe-coupling` | `coupleProbes` | Import |
| `../multibody/spherical` | `rotationVector` | Import |
| `../world/bodies` | `getAngularVelocity, getPosition` | Import |
| `../world/mass-frame` | `originPose` | Import |
| `./common` | `fields` | Import |
| `./spatial-shell` | `stepSparseSpatialShell, stepSpatialShell, SpatialShell, SparseSpatialShell` | Import |
| `./spatial-linear` | `SparseSpatialSolverOptions` | Import (type-only) |

**Exports:**
- Interfaces: `ShellBinding`, `ShellCoupling`, `ShellCouplingOptions`, `ShellBodyLoad`, `ShellCouplingReport`
- Functions: `createShellCoupling`, `stepCoupledShell`

---

### `functions/src/continuum/shell-distance.ts` - Partition at the derivative's roots. Each open interval contains at most

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./nonlinear` | `InvalidDeformation` | Import |
| `./shell-reference` | `weighted` | Import |

**Exports:**
- Classes: `UnresolvedSweep`
- Interfaces: `PanelFoot`, `SweepArc`
- Functions: `inner`, `roots`, `closestPanel`, `closestTriangles`, `checkPanelSweep`

---

### `functions/src/continuum/shell-friction.ts` - shell-friction module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionMultiply, quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./shell-contact` | `ShellSelfContact, ShellContactPoint` | Import (type-only) |
| `./shell-distance` | `inner` | Import |
| `./shell-reference` | `weighted` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |
| `./shell-capsule` | `capsuleMotion` | Import (type-only) |

**Exports:**
- Interfaces: `ShellContactShear`
- Functions: `normalResponse`, `shearResponse`

---

### `functions/src/continuum/shell-log.ts` - Finite rotations on a Reissner panel. The logarithms are taken in one

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionFromRotationMatrix, quaternionMultiply, quaternionConjugate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./beam-differential` | `Jet, Vector` | Import (type-only) |
| `./spline-rotation` | `differential, quaternionDifferential, sectionRotations, Differential, SplineWorkspace` | Import |
| `./shell` | `Facet` | Import (type-only) |
| `./nonlinear` | `InvalidDeformation` | Import |

**Exports:**
- Functions: `logarithmicShell`
- Constants: `actualOffset`, `mixedOffset`

---

### `functions/src/continuum/shell-plastic.ts` - Symmetric plane-stress operator with uncoupled shear: 11,12,22,33 entries.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `dot` | Import |
| `./common` | `fields, scalar` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./laminate` | `ShellLayer, ShellLayerFace, ShellLayerResponse` | Import (type-only) |
| `./shell-reissner` | `reissnerResponse, ReissnerResponse` | Import |
| `./shell` | `resultants, Facet, ShellResponse` | Import |

**Exports:**
- Interfaces: `ShellHillYield`, `ShellPlasticity`, `SpatialShellLayer`, `ShellPlasticPoint`, `SpatialShellLayerResponse`, `SpatialShellSection`, `SpatialShellElementResponse`, `PlasticSection`
- Functions: `plasticSection`, `integrateSection`

---

### `functions/src/continuum/shell-reference.ts` - shell-reference module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, length, scale, sub, unit` | Import |
| `./common` | `vector` | Import |
| `./shell` | `corners, shape, Facet` | Import |

**Exports:**
- Interfaces: `PanelReference`, `ReferencePoint`
- Functions: `weighted`, `panelReference`, `tangentPlane`, `referencePoint`

---

### `functions/src/continuum/shell-reissner.ts` - Chrono 10 ChElasticityReissnerOrthotropic uses twice the transverse

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionFromRotationMatrix, quaternionFromAxisAngle, quaternionMultiply, quaternionNormalize, quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `dot, cross, scale` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./shell` | `corners, shape, Facet, ShellResponse` | Import |
| `./shell-reference` | `weighted, PanelReference` | Import |
| `./spline-rotation` | `SplineWorkspace` | Import (type-only) |
| `./shell-log` | `logarithmicShell, actualOffset, mixedOffset` | Import |

**Exports:**
- Interfaces: `ReissnerResponse`, `ShellField`
- Functions: `chronoOrthotropic`, `reissnerStiffness`, `reissnerResponse`, `shellField`, `localSection`, `tangentRotations`, `reissnerGeometry`

---

### `functions/src/continuum/shell-sliding.ts` - Project p onto a current bilinear patch. The stationarity equations are

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, scalar` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./shell` | `corners` | Import |
| `./cohesive` | `CohesiveLaw, CohesivePoint, Panel` | Import (type-only) |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |

**Exports:**
- Interfaces: `ShellSliding`, `ShellSlidingPoint`, `SlidingBase`
- Functions: `readSliding`, `slidingPoint`

---

### `functions/src/continuum/shell-sphere.ts` - The generic station kernel accepts a single source node and the unit

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, scalar, vector` | Import |
| `./shell-capsule` | `closestCapsule, checkCapsuleSweep, CapsuleFoot` | Import |
| `./shell-contact` | `contactBox, contactStation, relative, readSelfContact, ShellContactPoint, ShellContactResponse, Hit, ShellSelfContact` | Import |
| `./shell-distance` | `checkPanelSweep, closestPanel, closestTriangles` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |
| `./cohesive` | `Panel` | Import (type-only) |

**Exports:**
- Interfaces: `ShellSphere`, `ShellSphereContact`, `ShellSpherePoint`, `ShellSphereResponse`
- Functions: `readSphereContact`, `initializeSpheres`, `assembleSphereContact`, `validateSphereSweep`

---

### `functions/src/continuum/shell-wetting.ts` - A bilinear panel cut by a plane can have two disjoint wet regions.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-shell-element` | `surfaceQuadrature` | Import |

**Exports:**
- Functions: `wetQuadrature`

---

### `functions/src/continuum/shell.ts` - MITC4 ties the covariant transverse shear components at opposite edge midpoints.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, dot, length, sub, unit` | Import |
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, finite, gravity, scalar, vector` | Import |
| `./laminate` | `LayeredShellElement, Section, ShellLayerResponse, layerResponse, section` | Import |
| `./linear` | `advance, energy, product` | Import |
| `./structure` | `StructureIntegrator` | Import (type-only) |
| `./laminate` | `LayeredShellElement, ShellLayer, ShellLayerFace, ShellLayerResponse` | Re-export (type-only) |

**Exports:**
- Interfaces: `ShellNode`, `ShellElement`, `ShellOptions`, `Facet`, `Shell`, `ShellResponse`
- Functions: `shape`, `facet`, `createShell`, `solveShell`, `stepShell`, `shellEnergy`, `shellResponse`, `resultants`
- Constants: `corners`
- Re-exports: `LayeredShellElement`, `ShellLayer`, `ShellLayerFace`, `ShellLayerResponse`

---

### `functions/src/continuum/soft-anchor-transfer.ts` - Use the current post-tear mass on both sides of a cut. An original

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionRotate, quaternionMultiply, quaternionNormalize` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-skin-query` | `nearest` | Import |
| `./soft-skin` | `facetNormal` | Import |
| `../collision/vector` | `add, sub, dot, unit, length, scale` | Import |
| `./soft-cluster` | `SoftCluster` | Import (type-only) |
| `./soft-cluster-frame` | `selectionFrame` | Import |
| `./common` | `fields` | Import |

**Exports:**
- Interfaces: `AnchorTransfer`, `SelectionPiece`
- Functions: `transferAnchor`

---

### `functions/src/continuum/soft-axial-overlap.ts` - Coordinates are in units of radius. On each interval the section radius

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, Capsule2dShape, CapsuleShape, ConeShape, CylinderShape` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `directionToLocal, directionToWorld, pointToLocal, pointToWorld, Pose` | Import |
| `../collision/vector` | `dot, length, scale` | Import |
| `./soft-ball-overlap` | `diskEdge` | Import |
| `./soft-overlap` | `shellMoments, Shell` | Import |

**Exports:**
- Functions: `axialDepth`, `axialIntersection`

---

### `functions/src/continuum/soft-ball-overlap.ts` - Coordinates below are relative to the ball center, in units of its radius.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, length, scale, sub, unit` | Import |
| `./soft-skin-query` | `nearest` | Import |
| `./soft-overlap` | `shellMoments, Shell` | Import |

**Exports:**
- Functions: `diskEdge`, `ballIntersection`

---

### `functions/src/continuum/soft-binding.ts` - A particle on a common face may have zero influence from the opposite

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue` | Import |
| `./common` | `scalar, fields` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-volume` | `simplex` | Import |
| `../collision/vector` | `cross, sub` | Import |

**Exports:**
- Interfaces: `SoftSkinOptions`, `DirectSkinOptions`, `SoftSkin`
- Functions: `register`, `boundSkin`, `faceKey`, `bindSoftSkin`, `bindSelectedSkin`, `refineSoftSurface`
- Constants: `cellHost`

---

### `functions/src/continuum/soft-body.ts` - Update the lattice's extra velocity iterations. Rapier 0.21.0 rebuilds

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderDescriptor, ColliderHandle, JointHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-damage` | `softDamage` | Import |
| `./soft-iterations` | `checkSoftIterations` | Import |
| `./soft-proxy-store` | `removeSoftProxies` | Import |
| `../world/bodies` | `addBody, getBodyType, getPosition, getLinearVelocity, hasBody, isBodyEnabled, setBodyEnabled, removeBody` | Import |
| `../world/create-world` | `createWorld` | Import |
| `../world/colliders` | `addCollider` | Import |
| `../world/mobility` | `setAxisLocks, setBodyType, setMassProperties` | Import |
| `../world/targets` | `setKinematicTarget` | Import |
| `../joints/joints` | `addJoint, getJoint, removeJoint` | Import |
| `../world/handles` | `MAX_BODIES` | Import |
| `../world/validate` | `readValue` | Import |
| `../collision/vector` | `length, sub` | Import |
| `./common` | `fields, scalar` | Import |
| `./soft-match-set` | `matchSpring` | Import |
| `./soft-plastic` | `clearCellFlow` | Import |
| `./soft-elastic` | `elasticity, SoftElasticity` | Import |
| `./soft-fold` | `foldAngle` | Import |
| `./soft-mesh` | `SoftMesh, SoftEdgeOverride, SoftSpring` | Import (type-only) |
| `./soft-volume` | `enclosed, exterior, isClosed, simplex, softPair` | Import |

**Exports:**
- Interfaces: `SoftMaterial`, `SoftBodyOptions`, `SoftEdge`, `SoftCell`, `SoftBody`
- Functions:

  ```text
  setSoftShapeMatching, setSoftMaterial, setSoftVolumeFactor, setSoftVolumePreservation,
  isSoftVolumePreservationEnabled, setSoftEdgeProperties, setSoftEdgeHertz, addSoftBody,
  isSoftParticleOnSurface, isSoftParticleDamaged, setSoftPinned, setSoftTarget, attachSoftParticle,
  detachSoftParticle, removeSoftBody, softState, softEdgePlasticStrain, resetSoftPlasticity,
  isSoftBodyEnabled, setSoftBodyEnabled, setSoftBodyAdditionalPgsIterations
  ```


---

### `functions/src/continuum/soft-cell-split.ts` - Store connectivity decisions, not coordinates. A saved body can have moved,

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-damage` | `tearDamage` | Import |
| `../world/bodies` | `getBodyType, getPosition` | Import |
| `./common` | `scalar` | Import |
| `./soft-body` | `SoftBody, SoftEdge` | Import (type-only) |
| `./soft-cut` | `softBlade, softPieces` | Import |
| `./soft-particle-copy` | `prepareParticleCopy` | Import |
| `./soft-volume` | `exterior, softPair` | Import |

**Exports:**
- Interfaces: `SoftCellSplit`
- Types: `CellSeam`
- Functions: `validateMesh`, `splitSoftCells`, `openCellSeam`, `restoreCellSeam`
- Constants: `cellSeams`

---

### `functions/src/continuum/soft-cluster-constraint.ts` - Shared particles on the two sides have one velocity and one mass.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionLog, quaternionMultiply, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `AXES, add, cross, dot, length, neg, scale, sub, unit, Vec` | Import |
| `../dynamics/sample` | `worldInverseInertia` | Import |
| `../dynamics/solver` | `tangents, SolverBody` | Import |
| `./soft-cluster-drive` | `axisDrive, freeCoordinate, SoftClusterAxisReaction` | Import |
| `../multibody/loops` | `pseudoSolve` | Import |
| `./soft-cluster-joint` | `commitClusterJoint, PreparedClusterJoint, SoftClusterJointOptions` | Import |

**Exports:**
- Interfaces: `SoftClusterJointSide`, `SoftClusterJointReaction`
- Functions: `clusterConstraint`

---

### `functions/src/continuum/soft-cluster-drive.ts` - soft-cluster-drive module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionFromAxisAngle, quaternionMultiply, quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, AXES, cross, dot, length, scale, unit` | Import |
| `../dynamics/solver` | `tangents` | Import |
| `../joints/coordinates` | `twist, unwrap` | Import |
| `./soft-cluster-joint` | `PreparedClusterJoint` | Import (type-only) |

**Exports:**
- Interfaces: `SoftClusterAxisReaction`
- Functions: `freeCoordinate`, `axisDrive`

---

### `functions/src/continuum/soft-cluster-frame.ts` - Maximize sum m_i x_i . R r_i subject to a proper rotation. Here x and

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionFromAxisAngle, quaternionFromRotationMatrix, quaternionRotate, svd` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, scale, sub, Vec` | Import |
| `../world/bodies` | `getPosition, getLinearVelocity` | Import |
| `./soft-volume` | `simplex` | Import |
| `./soft-cluster` | `isSoftClusterLive, SoftCluster` | Import |

**Exports:**
- Functions: `fit`, `clusterFrame`, `selectionFrame`, `softClusterFrame`

---

### `functions/src/continuum/soft-cluster-joint.ts` - soft-cluster-joint module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionNormalize` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, NumericInput, World, JointAxisControl, JointAxisMotor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../joints/axes` | `checkedControls` | Import |
| `../collision/vector` | `length, unit` | Import |
| `../collision/pose` | `bodyPose` | Import |
| `../world/validate` | `readValue` | Import |
| `./soft-cluster-drive` | `freeCoordinate` | Import |
| `../world/bodies` | `hasBody` | Import |
| `../world/planar` | `readWorldRotation, readWorldVector` | Import |
| `./common` | `fields, scalar` | Import |
| `./soft-cluster` | `isSoftClusterLive, SoftCluster` | Import |
| `./soft-cluster-frame` | `clusterFrame` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |

**Exports:**
- Interfaces: `SoftClusterJoint`, `SoftClusterJointState`
- Types: `SoftClusterJointOptions`, `PreparedClusterJoint`
- Functions:

  ```text
  isSoftClusterJointLive, removeSoftClusterJoint, getSoftClusterJointControl,
  getSoftClusterJointState, restoreSoftClusterJointState, commitClusterJoint, restoreClusterControl,
  setSoftClusterJointMotor, setSoftClusterJointLimits, addSoftClusterJoint, prepareClusterJoints
  ```


---

### `functions/src/continuum/soft-cluster-load.ts` - The angular velocity minimizing sum m |v - V - omega x r|² is

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-body` | `isSoftBodyEnabled` | Import |
| `../collision/vector` | `add, sub, cross, dot, scale, Vec` | Import |
| `../dynamics/response` | `invertResponse` | Import |
| `../dynamics/sleep` | `wakeSlot` | Import |
| `../world/bodies` | `getBodyType, getMass` | Import |
| `../world/handles` | `requireSlot` | Import |
| `../world/planar` | `readWorldValue, readWorldVector` | Import |
| `./soft-cluster` | `isSoftClusterLive, SoftCluster` | Import |

**Exports:**
- Functions: `mobileCluster`, `softClusterMotion`, `applySoftClusterImpulse`, `applySoftClusterAngularImpulse`, `applySoftClusterForce`, `applySoftClusterTorque`

---

### `functions/src/continuum/soft-cluster-pieces.ts` - A cluster can separate inside a piece, or span multiple pieces even

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-cut` | `selectionComponents` | Import |

**Exports:**
- Types: `Copy`
- Functions: `clusterFragments`

---

### `functions/src/continuum/soft-cluster-proxy.ts` - Scenario proxies borrow an authored instance so its shape and joint

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, scale, sub` | Import |
| `../dynamics/solver` | `SolverBody, ProxyInertia` | Import (type-only) |
| `../world/bodies` | `addBody, removeBody, getBodyType, setPosition, setRotation, setLinearVelocity, setAngularVelocity` | Import |
| `../world/colliders` | `getColliderPose, setColliderPoses` | Import |
| `../world/handles` | `requireSlot` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-cluster` | `SoftCluster` | Import (type-only) |
| `./soft-cluster-frame` | `softClusterFrame` | Import |
| `./soft-cluster-load` | `mobileCluster` | Import |
| `./soft-proxy-store` | `records, borrowed, getSoftClusterProxy` | Import |
| `./soft-proxy-store` | `getSoftClusterProxy, removeSoftClusterProxy` | Re-export |

**Exports:**
- Functions: `bindScenarioProxy`, `restoreGeneratedProxy`, `canTransferProxy`, `prepareProxyTransfer`, `addSoftClusterProxy`, `syncSoftClusterProxy`, `prepareClusterProxies`
- Re-exports: `getSoftClusterProxy`, `removeSoftClusterProxy`

---

### `functions/src/continuum/soft-cluster.ts` - Only used by the fracture planner with a validated parent mesh. The

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionNormalize, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `InteractionGroups, NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/bodies` | `getBodyType, getPosition, getLinearVelocity, hasBody` | Import |
| `../world/colliders` | `groups` | Import |
| `../world/planar` | `readWorldRotation, readWorldVector` | Import |
| `../world/validate` | `readValue` | Import |
| `../joints/joints` | `getJoint` | Import |
| `./soft-match-set` | `registerCluster, setMatching, matchingOf` | Import |
| `./soft-mesh` | `SoftSpring` | Import (type-only) |
| `./soft-proxy-store` | `removeSoftClusterProxy` | Import |
| `./common` | `fields, scalar` | Import |
| `./soft-body` | `setSoftPinned, setSoftTarget, SoftBody` | Import |
| `./soft-binding` | `bindSelectedSkin, DirectSkinOptions, SoftSkin, SoftSkinOptions` | Import |
| `./soft-step` | `SoftStepReport` | Import (type-only) |
| `./soft-surface` | `SoftSurfaceLocation` | Import (type-only) |

**Exports:**
- Interfaces: `SoftCluster`, `SoftClusterMeshOptions`, `SoftClusterMesh`, `SoftClusterMaterial`
- Functions:

  ```text
  isSoftClusterLive, addSoftCluster, removeSoftCluster, setSoftClusterMaterial,
  setSoftClusterShapeMatching, getSoftClusterShapeMatching, softClusterState, setSoftClusterPinned,
  setSoftClusterTarget, addSoftClusterMesh, inheritMesh, softClusterMeshes, setSoftClusterMeshEnabled,
  removeSoftClusterMesh, softClusterReaction
  ```


---

### `functions/src/continuum/soft-contact.ts` - A virtual particle receives impulses at a material point. Scattering them

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `MATERIAL_FIELDS, SOLVER_DEFAULTS, BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `colliderPose, directionToWorld` | Import |
| `../collision/vector` | `add, cross, dot, scale` | Import |
| `../dynamics/solver` | `applyImpulse, COMBINERS, makeRow, rowSpeed, tangents, Row, SolverBody` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-surface` | `SoftSurfaceContact, SurfaceHit, SurfaceOptions, SoftSurfaceLocation` | Import (type-only) |
| `./soft-deformable` | `DeformableHit, SoftDeformableContact` | Import (type-only) |

**Exports:**
- Functions: `surfaceConstraint`, `deformableConstraint`

---

### `functions/src/continuum/soft-cut.ts` - soft-cut module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-damage` | `tearDamage` | Import |
| `../collision/vector` | `cross, dot, length, sub` | Import |
| `../world/bodies` | `getPosition` | Import |
| `../world/validate` | `readValue` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-volume` | `enclosed, exterior, isClosed, softPair` | Import |

**Exports:**
- Interfaces: `SoftTear`
- Functions: `softPieces`, `selectionComponents`, `tearSoftEdges`, `cutSoftBody`, `softBlade`

---

### `functions/src/continuum/soft-damage.ts` - Keep particle history separate from stress, which may relax, and local

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-body` | `SoftBody` | Import (type-only) |

**Exports:**
- Functions: `softDamage`, `restoreSoftDamage`, `tearDamage`

---

### `functions/src/continuum/soft-damping.ts` - Construct an orthonormal basis for rigid velocities compatible with

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, dot, scale, sub, unit` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-cut` | `softPieces` | Import |

**Exports:**
- Functions: `deformationFilter`

---

### `functions/src/continuum/soft-deformable.ts` - A previous separating plane is preferable at zero distance. For an

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `segmentSegmentClosest` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, SOLVER_DEFAULTS, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/broadphase` | `groupsMatch` | Import |
| `../collision/dynamic-tree` | `createDynamicTree` | Import |
| `../collision/vector` | `add, cross, dot, length, neg, scale, sub, unit` | Import |
| `../joints/joints` | `jointExcludes` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-skin` | `facetNormal` | Import |
| `./soft-skin-query` | `nearest` | Import |
| `./soft-surface` | `location, MovingFacet, SoftSurfaceLocation` | Import |
| `./soft-volume` | `softPair` | Import |

**Exports:**
- Interfaces: `SoftDeformableContact`, `DeformableHit`
- Functions: `eligible`, `deformableHits`

---

### `functions/src/continuum/soft-elastic.ts` - Match the mean natural frequency of the mobile normal and shear

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `choFactor, choSolve, pcg, quaternionRotate, svd` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/bodies` | `getPosition` | Import |
| `../collision/vector` | `dot, sub` | Import |
| `./soft-body` | `SoftBody, SoftCell` | Import (type-only) |
| `./soft-plastic` | `cellGradient, trialFlow` | Import |
| `./soft-damping` | `deformationFilter` | Import |
| `./soft-neo` | `neoCell` | Import |
| `./soft-cluster-frame` | `fit` | Import |
| `./common` | `fields, scalar` | Import |
| `./sparse-solver` | `Triplets` | Import |

**Exports:**
- Interfaces: `SoftElasticity`, `SoftElasticReport`
- Functions: `elasticity`, `setSoftElasticity`, `softCellResponse`, `elasticSweep`

---

### `functions/src/continuum/soft-fold.ts` - soft-fold module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, length, scale, sub` | Import |

**Exports:**
- Functions: `foldAngle`

---

### `functions/src/continuum/soft-fracture.ts` - The right singular vector is a direction in the reference configuration.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `svd` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-damage` | `tearDamage` | Import |
| `../collision/vector` | `dot, sub` | Import |
| `../world/bodies` | `getBodyType, getPosition` | Import |
| `./common` | `fields` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-cell-split` | `openCellSeam, validateMesh, CellSeam, SoftCellSplit` | Import |
| `./soft-volume` | `simplex` | Import |

**Exports:**
- Interfaces: `SoftFractureOptions`
- Functions: `fractureMinimum`, `tensilePartition`, `tensileBatch`, `openTensileSeam`, `fractureSoftCell`

---

### `functions/src/continuum/soft-islands.ts` - soft-islands module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../dynamics/partition` | `partition, takesImpulse` | Import |
| `../dynamics/solver` | `solveRows, SolverBatch, Row` | Import |
| `../world/handles` | `requireSlot` | Import |
| `../world/bodies` | `getBodyType` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |

**Exports:**
- Functions: `softIslands`

---

### `functions/src/continuum/soft-iterations.ts` - soft-iterations module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `SOLVER_DEFAULTS, World` |

**Exports:**
- Functions: `checkSoftIterations`

---

### `functions/src/continuum/soft-match-set.ts` - Keep only participating clusters alive. Creation order, independent of

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-cluster` | `SoftCluster` | Import (type-only) |
| `./soft-mesh` | `SoftSpring` | Import (type-only) |
| `./common` | `fields, scalar` | Import |

**Exports:**
- Functions: `matchSpring`, `registerCluster`, `setMatching`, `matchingOf`, `matchingSelections`

---

### `functions/src/continuum/soft-match.ts` - soft-match module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, scale, sub, unit` | Import |
| `./soft-cluster-frame` | `fit` | Import |
| `./soft-match-set` | `matchingSelections` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-mesh` | `SoftSpring` | Import (type-only) |
| `./soft-cut` | `softPieces` | Import |
| `./soft-cell-split` | `cellSeams` | Import |
| `./soft-rope-split` | `ropeSeams` | Import |

**Exports:**
- Functions: `shapeMatches`

---

### `functions/src/continuum/soft-mesh-transfer.ts` - Restrict in original vertex order, including unreferenced vertices. A

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-binding` | `bindSelectedSkin, cellHost, faceKey, register, SoftSkin` | Import |
| `./soft-cluster` | `inheritMesh, SoftCluster, SoftClusterMesh` | Import |
| `./soft-cluster-pieces` | `Copy` | Import (type-only) |
| `./soft-pieces` | `SoftPiece` | Import (type-only) |
| `./soft-skin-query` | `nearest` | Import |
| `./soft-skin` | `facetNormal` | Import |
| `./soft-volume` | `simplex` | Import |
| `../collision/vector` | `dot, sub, unit` | Import |

**Exports:**
- Functions: `restrictSkin`, `transferMeshes`

---

### `functions/src/continuum/soft-mesh.ts` - Alternating the central simplex keeps the diagonals on shared faces conforming.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/handles` | `MAX_BODIES` | Import |
| `../world/validate` | `readValue` | Import |
| `../collision/vector` | `cross, length, sub, add, unit` | Import |
| `./soft-volume` | `softPair` | Import |
| `./common` | `fields, scalar` | Import |

**Exports:**
- Interfaces: `SoftSpring`, `SoftEdgeOverride`, `SoftMesh`
- Functions: `softRope`, `softCloth`, `softClothAnisotropic`, `softGrid`, `softDisk`, `softClothTube`, `softTriMesh`, `softSphere`

---

### `functions/src/continuum/soft-neo.ts` - Use a proper orthogonal basis on both sides, putting the sign of the

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `eigh, svd` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, dot` | Import |

**Exports:**
- Functions: `neoCell`

---

### `functions/src/continuum/soft-overlap-patch.ts` - Direct particles have a common construction radius. A surface

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-pressure-grid` | `pressureGrid, PressureSample` | Import |
| `../collision/vector` | `add, cross, dot, length, scale, sub, unit` | Import |
| `./soft-overlap` | `Polytope, Shell` | Import (type-only) |
| `./soft-skin-query` | `nearest` | Import |
| `./soft-surface` | `MovingFacet` | Import (type-only) |

**Exports:**
- Functions: `pressureRadius`, `polytopeDepth`, `overlapPatch`

---

### `functions/src/continuum/soft-overlap.ts` - Only proper interior crossings suppress a newly detected self-contact.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, Aabb` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, length, neg, scale, sub, unit` | Import |
| `./soft-skin` | `facetNormal` | Import |
| `./soft-skin-query` | `nearest` | Import |
| `./soft-surface` | `MovingFacet` | Import (type-only) |
| `./soft-volume` | `softPair` | Import |

**Exports:**
- Interfaces: `Face`, `Polytope`, `Shell`
- Functions: `selfCrossing`, `convexShell`, `intersection`, `shellMoments`, `planeIntersection`

---

### `functions/src/continuum/soft-particle-copy.ts` - Validate all seam colliders before allocating any new handles. Read the

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderHandle` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/bodies` | `addBody, getLinearVelocity, getPosition` | Import |
| `../world/colliders` | `addCollider, getCollider` | Import |
| `../world/mobility` | `setAxisLocks, setMassProperties` | Import |
| `../world/handles` | `requireSlot` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |

**Exports:**
- Functions: `prepareParticleCopy`

---

### `functions/src/continuum/soft-particle-loads.ts` - Stage the complete operation. An invalid last particle or an overflow

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/bodies` | `getBodyType, getMass, getPosition, getLinearVelocity` | Import |
| `../world/planar` | `readWorldVector` | Import |
| `../dynamics/actions` | `applyImpulse` | Import |
| `../dynamics/persistent-loads` | `addPersistentLoad, clearPersistentLoad, getPersistentLoad` | Import |
| `./common` | `scalar` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |

**Exports:**
- Functions: `applySoftBodyImpulse`, `applySoftVelocityChange`, `applySoftParticleImpulse`, `applySoftImpulseAtPoint`, `applySoftRadialImpulse`, `addSoftBodyForce`, `addSoftParticleForce`, `resetSoftForces`

---

### `functions/src/continuum/soft-pending.ts` - soft-pending module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./common` | `fields` | Import |
| `./soft-cell-split` | `validateMesh` | Import |
| `./soft-rope-split` | `strandSides` | Import |

**Exports:**
- Interfaces: `SoftRopeFractureOptions`, `SoftTearRequest`
- Functions: `ropeLimits`, `checkPending`, `setPendingSoftTears`, `getPendingSoftTears`

---

### `functions/src/continuum/soft-pieces.ts` - Native tear events keep the part with the greatest original material

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-damage` | `softDamage, restoreSoftDamage` | Import |
| `./soft-proxy-store` | `records` | Import |
| `../collision/vector` | `cross, length, sub` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-cut` | `softPieces` | Import |
| `./soft-plastic` | `packCellFlow, restoreCellFlow` | Import |
| `./soft-cell-split` | `cellSeams` | Import |
| `./soft-pending` | `getPendingSoftTears` | Import |
| `./soft-rope-split` | `ropeSeams` | Import |
| `./soft-volume` | `enclosed, isClosed` | Import |
| `./soft-cluster` | `SoftCluster` | Import (type-only) |

**Exports:**
- Interfaces: `SoftPiece`
- Functions: `separateSoftPieces`, `fractureGroups`, `transferSoftPieces`

---

### `functions/src/continuum/soft-plastic.ts` - F = Fe Fp. Fp carries the permanent, volume-preserving change of rest

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, dot, scale` | Import |
| `./soft-body` | `SoftBody, SoftCell` | Import (type-only) |
| `./soft-cluster-frame` | `fit` | Import |
| `./soft-elastic` | `SoftElasticity` | Import (type-only) |
| `./soft-volume` | `simplex` | Import |

**Exports:**
- Functions: `softCellPlasticDeformation`, `clearCellFlow`, `packCellFlow`, `restoreCellFlow`, `cellGradient`, `trialFlow`

---

### `functions/src/continuum/soft-pressure-grid.ts` - Split an area estimate in its tangent plane. Each sample belongs to

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `dot, length` | Import |

**Exports:**
- Interfaces: `PressureSample`
- Functions: `pressureGrid`

---

### `functions/src/continuum/soft-proxy-store.ts` - soft-proxy-store module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/bodies` | `hasBody, removeBody` | Import |
| `./soft-cluster` | `SoftCluster` | Import (type-only) |
| `./soft-body` | `SoftBody` | Import (type-only) |

**Exports:**
- Functions: `getSoftClusterProxy`, `removeSoftClusterProxy`, `removeSoftProxies`
- Constants: `records`, `borrowed`

---

### `functions/src/continuum/soft-recovery.ts` - Project the impulse at a common centroid to a minimum mass-norm field

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/dynamic-tree` | `createDynamicTree` | Import |
| `../collision/vector` | `add, cross, dot, length, neg, scale, sub` | Import |
| `../world/bodies` | `getPosition` | Import |
| `./soft-rigid-overlap` | `rigidRecovery` | Import |
| `../dynamics/solver` | `makeRow, applyImpulse, rowSpeed, dominantView, Row, SolverBody` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-deformable` | `eligible` | Import |
| `./soft-overlap` | `components, convexShell, intersection, selfCrossing, Shell` | Import |
| `./soft-surface` | `MovingFacet, SurfaceOptions` | Import (type-only) |
| `./soft-overlap-patch` | `overlapPatch, pressureRadius` | Import |
| `./soft-volume` | `softPair, simplex` | Import |

**Exports:**
- Interfaces: `SoftOverlapSide`, `SoftOverlapContact`, `SoftRigidOverlapContact`, `SoftRecoveryReport`, `RigidRecoveryHit`
- Functions: `recoveryHits`, `recoveryConstraint`, `rigidRecoveryConstraint`

---

### `functions/src/continuum/soft-rigid-overlap.ts` - Local geometry is immutable. Replacements and newly attached shapes get

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `convexHull3D` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `Aabb, ColliderRecord, ColliderHandle, ShapeDescriptor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/dynamic-tree` | `DynamicTree` | Import (type-only) |
| `../collision/half-space` | `isHalfSpace, planeAt, touchesPlane` | Import |
| `../collision/pose` | `pointToWorld, Pose` | Import |
| `../collision/proxy` | `shapeProxy` | Import |
| `../collision/vector` | `add, scale, neg, dot, length, sub, unit` | Import |
| `../dynamics/sleep` | `wakeBody` | Import |
| `./soft-axial-overlap` | `axialIntersection, axialDepth` | Import |
| `./soft-ball-overlap` | `ballIntersection` | Import |
| `./soft-skin-query` | `nearest` | Import |
| `./soft-skin` | `facetNormal` | Import |
| `./soft-surface` | `eligibleSurface, MovingFacet, SurfaceOptions` | Import |
| `./soft-overlap` | `intersection, planeIntersection, Polytope, Shell` | Import |
| `./soft-overlap-patch` | `overlapPatch, polytopeDepth, pressureRadius` | Import |
| `./soft-recovery` | `RigidRecoveryHit` | Import (type-only) |

**Exports:**
- Functions: `rigidRecovery`

---

### `functions/src/continuum/soft-rope-split.ts` - Walk outwards from both endpoints. A branch or cycle needs a different

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./soft-damage` | `tearDamage` | Import |
| `../world/bodies` | `getBodyType` | Import |
| `./soft-particle-copy` | `prepareParticleCopy` | Import |
| `./common` | `fields, scalar` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-cut` | `tearSoftEdges` | Import |

**Exports:**
- Interfaces: `SoftRopeSplit`, `RopeSeam`
- Functions: `strandSides`, `splitSoftRope`, `restoreRopeSeam`
- Constants: `ropeSeams`

---

### `functions/src/continuum/soft-skin-query.ts` - Signed angle (2D) or solid angle (3D). No ray direction or vertex tie-breaking needed.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue` | Import |
| `./common` | `scalar` | Import |
| `./soft-binding` | `SoftSkin` | Import (type-only) |
| `./soft-skin` | `facetNormal, geometry, sampleSoftSkin, SoftSkinPoint` | Import |

**Exports:**
- Interfaces: `SoftSkinHit`, `SoftSkinProjection`
- Functions: `raycastSoftSkin`, `nearest`, `projectSoftSkin`

---

### `functions/src/continuum/soft-skin.ts` - soft-skin module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/bodies` | `getBodyType, getLinearVelocity, getPosition` | Import |
| `../world/handles` | `requireSlot` | Import |
| `../world/validate` | `readValue` | Import |
| `../dynamics/loads` | `applyForce` | Import |
| `../dynamics/actions` | `applyImpulse` | Import |
| `./soft-binding` | `faceKey, SoftSkin` | Import |
| `./soft-volume` | `isClosed` | Import |

**Exports:**
- Interfaces: `SoftSkinBuffers`, `SoftSkinPoint`
- Functions:

  ```text
  interpolate, geometry, facetNormal, updateSoftSkin, skinWeights, sampleSoftSkin, softSkinVertex,
  applySoftSkinForce, applySoftSkinImpulse
  ```


---

### `functions/src/continuum/soft-sleep.ts` - soft-sleep module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/bodies` | `getBodyType` | Import |
| `../world/handles` | `requireSlot` | Import |
| `../world/events` | `emit` | Import |
| `../dynamics/sleep` | `wakeBody, isSleeping` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-pending` | `getPendingSoftTears` | Import |

**Exports:**
- Functions: `isSoftBodySleeping`, `wakeSoftBody`, `softSleep`

---

### `functions/src/continuum/soft-step.ts` - Linearize C(q + h v) at the start of the step. Eliminate the implicit

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/bodies` | `getPosition, getBodyType` | Import |
| `../world/handles` | `requireSlot` | Import |
| `./soft-cluster-proxy` | `prepareClusterProxies` | Import |
| `../world/step` | `beginStep` | Import |
| `../wasm` | `createWasmPhases, WasmOptions` | Import |
| `./soft-islands` | `softIslands` | Import |
| `./soft-iterations` | `checkSoftIterations` | Import |
| `../dynamics/solver` | `rigidSweeps, SolverBatch, StepHooks` | Import |
| `./soft-sleep` | `softSleep, isSoftBodySleeping` | Import |
| `../dynamics/sleep` | `wakeBody` | Import |
| `../collision/vector` | `length, sub` | Import |
| `./common` | `fields, scalar` | Import |
| `./soft-cluster-joint` | `prepareClusterJoints, SoftClusterJoint` | Import |
| `./soft-cluster-constraint` | `clusterConstraint, SoftClusterJointReaction` | Import |
| `./soft-elastic` | `elasticSweep, SoftElasticReport` | Import |
| `./soft-match` | `shapeMatches` | Import |
| `./soft-fold` | `foldAngle` | Import |
| `./soft-body` | `isSoftVolumePreservationEnabled, isSoftBodyEnabled, SoftBody, SoftEdge` | Import |
| `./soft-rope-split` | `splitSoftRope, strandSides, SoftRopeSplit` | Import |
| `./soft-pending` | `checkPending, ropeLimits, getPendingSoftTears, setPendingSoftTears, SoftRopeFractureOptions` | Import |
| `./soft-fracture` | `fractureMinimum, tensileBatch, tensilePartition, openTensileSeam, SoftFractureOptions` | Import |
| `./soft-cell-split` | `cellSeams, validateMesh, SoftCellSplit` | Import |
| `./soft-cut` | `softPieces, tearSoftEdges, SoftTear` | Import |
| `./soft-volume` | `simplex, enclosed, softPair` | Import |
| `./soft-surface` | `movingFacets, surfaceHits, surfaceOptions, SurfaceHit, SoftSurfaceContact, SoftSurfaceContactOptions` | Import |
| `./soft-contact` | `surfaceConstraint, deformableConstraint` | Import |
| `./soft-deformable` | `deformableHits, DeformableHit, SoftDeformableContact` | Import |
| `./soft-recovery` | `recoveryHits, rigidRecoveryConstraint, recoveryConstraint, SoftRecoveryReport` | Import |
| `./soft-recovery` | `SoftRecoveryReport, SoftRigidOverlapContact, SoftOverlapContact, SoftOverlapSide` | Re-export (type-only) |
| `./soft-deformable` | `SoftDeformableContact` | Re-export (type-only) |
| `./soft-surface` | `SoftSurfaceContact, SoftSurfaceContactOptions, SoftSurfaceLocation, SoftRecoveryOptions` | Re-export (type-only) |

**Exports:**
- Interfaces: `SoftStepOptions`, `SoftStepReport`
- Functions: `stepSoftBodies`, `createWasmSoftStepper`
- Re-exports:

  ```text
  SoftRecoveryReport, SoftRigidOverlapContact, SoftOverlapContact, SoftOverlapSide,
  SoftDeformableContact, SoftSurfaceContact, SoftSurfaceContactOptions, SoftSurfaceLocation,
  SoftRecoveryOptions
  ```


---

### `functions/src/continuum/soft-surface.ts` - soft-surface module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, SOLVER_DEFAULTS, Aabb, BodyHandle, ColliderHandle, ColliderRecord, InteractionGroups, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/broadphase` | `groupsMatch` | Import |
| `../collision/dynamic-tree` | `createDynamicTree` | Import |
| `../collision/half-space` | `isHalfSpace` | Import |
| `../collision/narrowphase` | `manifoldPoints, proximity` | Import |
| `../collision/pose` | `colliderPose` | Import |
| `../collision/proxy` | `pointProxy, Proxy` | Import |
| `../collision/rigid-sweep` | `motionBounds, rigidMotion, sample` | Import |
| `../collision/surface-contact` | `contactFaces, acceptSurfaceContact` | Import |
| `../collision/triangle-edges` | `TriangleEdgePass` | Import (type-only) |
| `../collision/vector` | `add, cross, dot, length, scale, sub, unit` | Import |
| `../dynamics/sleep` | `wakeBody` | Import |
| `../joints/joints` | `jointExcludes` | Import |
| `../world/colliders` | `groups` | Import |
| `../world/handles` | `requireSlot, activeCollider` | Import |
| `./common` | `fields, scalar` | Import |
| `./soft-body` | `SoftBody` | Import (type-only) |
| `./soft-cluster` | `softClusterMeshes, SoftCluster, SoftClusterMesh` | Import |
| `./soft-binding` | `boundSkin, SoftSkin` | Import |
| `./soft-skin` | `facetNormal, interpolate, liveSkinElements, skinWeights` | Import |
| `./soft-skin-query` | `nearest` | Import |

**Exports:**
- Interfaces: `SoftRecoveryOptions`, `SoftSurfaceContactOptions`, `SoftSurfaceLocation`, `SurfacePoint`, `SoftSurfaceContact`, `SurfaceHit`, `MovingFacet`
- Types: `SurfaceOptions`
- Functions: `surfaceOptions`, `eligibleSurface`, `location`, `surfaceHits`

---

### `functions/src/continuum/soft-volume.ts` - soft-volume module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, scale, sub` | Import |

**Exports:**
- Interfaces: `Volume`
- Functions: `simplex`, `exterior`, `isClosed`, `enclosed`, `softPair`

---

### `functions/src/continuum/solid.ts` - solid module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `CsrMatrix, det, inv` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./mooney-rivlin` | `condenseRubber, rubberPoint, MooneyRivlinMaterial, MooneyRivlinResponse` | Import |
| `./mooney-rivlin` | `mooneyRivlin, MooneyRivlinMaterial, MooneyRivlinResponse` | Re-export |
| `./hexa-enhancement` | `addEASForceDefect, condenseEnhancement, enhancementAt, HexaStrainResult` | Import |
| `../collision/vector` | `add, dot, length, scale, sub` | Import |
| `./hexahedron` | `checkHexaTrial, hexaGradients, natural` | Import |
| `./modes` | `eigenmodes` | Import |
| `./corotational` | `rotatingCell, cornerLaw, pointLaw, CorotationalStress` | Import |
| `./corotational` | `CorotationalStress` | Re-export (type-only) |
| `./spatial-linear` | `SpatialLinearOptions` | Import (type-only) |
| `./sparse-lu` | `solveSparseLU` | Import |
| `./sparse-modes` | `sparseStructureModes, SparseModeOptions` | Import |
| `./sparse-solver` | `Triplets, SparseSolverOptions, SparseSolveReport` | Import |
| `./nonlinear` | `InvalidDeformation, solveNonlinear, solveSparseNonlinear` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./quadratic-tetra` | `barycentric, checkQuadraticTrial, tetraGradients, TetraGeometry` | Import |
| `./structure` | `createStructure, createSparseStructure, StructuralElement, StructuralMode, Structure, StructureOptions` | Import |

**Exports:**
- Interfaces:

  ```text
  SolidTangentOptions, SolidOptions, Solid, SparseSolid, SolidResponse, SparseSolidResponse,
  SolidSolverOptions, SolidSolveResult, SparseSolidSolverOptions, SparseSolidSolveResult
  ```

- Types: `SolidMaterial`, `SolidCorotation`, `SolidElementResponse`
- Functions:

  ```text
  createSolid, createSparseSolid, solidStressAt, chronoHexaEASForces, solidResponse,
  sparseSolidResponse, solveSolid, stepSolid, solidModes, solveSparseSolid, stepSparseSolid,
  sparseSolidModes
  ```

- Re-exports: `mooneyRivlin`, `MooneyRivlinMaterial`, `MooneyRivlinResponse`, `CorotationalStress`

---

### `functions/src/continuum/sparse-lu.ts` - sparse-lu module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields` | Import |
| `./sparse-solver` | `addReduced` | Import |
| `./nonlinear` | `solveNonlinear, TrialRate` | Import |
| `./spatial-linear` | `sparseSystem, SpatialAdd, SpatialLinearReport` | Import |
| `./solid` | `SparseSolidSolverOptions` | Import (type-only) |
| `./structure` | `Structure` | Import (type-only) |

**Exports:**
- Functions: `solveSparseLU`

---

### `functions/src/continuum/sparse-modes.ts` - In diagonal-scaled coordinates B = D⁻¹ᐟ² M D⁻¹ᐟ². Lumped inertia

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `eigh` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, finite, scalar` | Import |
| `./sparse-solver` | `reduced, SparseMatrices` | Import |
| `./structure` | `SparseStructure, StructuralMode` | Import (type-only) |

**Exports:**
- Classes: `SparseModeError`
- Interfaces: `SparseModeOptions`, `SparseModeReport`
- Functions: `sparseStructureModes`, `sparseLinearModes`

---

### `functions/src/continuum/sparse-solver.ts` - Geometric stiffness can make the Newton tangent indefinite. Use the

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `CsrMatrix, minres, pcg` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `length` | Import |
| `./common` | `fields, scalar` | Import |
| `./structure` | `SparseStructure` | Import (type-only) |

**Exports:**
- Classes: `Triplets`, `SparseSolveError`
- Interfaces: `SparseSolverOptions`, `SparseSolveReport`
- Types: `SparseMatrices`
- Functions: `addReduced`, `reduced`, `sparseControls`, `solveFree`, `solveTangent`

---

### `functions/src/continuum/spatial-beam.ts` - spatial-beam module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./beam-wrench` | `wrenchState, wrenchLaw, SpatialBeamWrench, SpatialWrenchState` | Import |
| `./beam-wrench` | `setSpatialBeamWrench, spatialBeamWrench, SpatialBeamWrench, SpatialWrenchStation, SpatialWrenchResult, SpatialWrenchState` | Re-export |
| `./spatial-face-tie` | `faceLaw, faceTies, SpatialFaceTie, SpatialFaceTies, joinedSupports` | Import |
| `./spatial-face-tie` | `spatialFaceTie, SpatialFaceTie, SpatialFaceTieResult, SpatialFaceTies` | Re-export |
| `./beam-slider` | `sliderState, sliderLaw, validateSliderPose, SpatialBeamSlider, BeamSliderData` | Import |
| `./beam-slider` | `setSpatialBeamSlider, spatialBeamSlider, SpatialBeamSlider, BeamSliderData, SpatialBeamSliderResult` | Re-export |
| `./beam-rotor` | `bodyInertiaLaw, beamRotorNodes` | Import |
| `./beam-bushing` | `bushingInput, elasticBushings, SpatialBeamBushing, SpatialBeamBushingResult, BeamBushingData` | Import |
| `./beam-bushing` | `spatialBeamBushingForces, SpatialBeamBushing, SpatialBeamBushingResult, BeamBushingData` | Re-export |
| `./beam-damping` | `beamDampingLaw` | Import |
| `./beam-damping` | `spatialBeamDamping, cosseratDampingResponse, SpatialBeamDamping, CosseratDampingResponse, BeamDampingStation` | Re-export |
| `./cosserat-fiber` | `cosseratFiberSectionResponse, cosseratFiberProperties, CosseratFiberMaterial, CosseratFiberSection, CosseratFiberResponse, CosseratFiber, CosseratFiberLaw` | Re-export |
| `./cosserat-fiber` | `checkFiberOrientation` | Import |
| `./cosserat-matrix` | `spanLaw` | Import |
| `./spline-inertia` | `lineInertia, nodalInertias, lumpSpline, beamKinetic, beamInertiaLaw, LumpedInertia` | Import |
| `./spline-inertia` | `spatialBeamMass, SpatialBeamMass, DistributedInertia, LumpedInertia` | Re-export |
| `./spline-geometry` | `splineSpans, splineMass, splineShape, weighted` | Import |
| `./spline-element` | `prepareSpline, splineElement, splineSection` | Import |
| `./spline-rotation` | `SplineWorkspace` | Import (type-only) |
| `./spline-geometry` | `BeamSpline, SplineSpan, SplineShape` | Re-export (type-only) |
| `./spline-element` | `spatialBeamSplineFrame, spatialBeamSplineLoad, SplineFrame, SplineStation` | Re-export |
| `./cosserat` | `cosseratLaw, cosseratWidth, validateCosseratHistory, CosseratBeam, CosseratResponse` | Import |
| `./beam-checkpoint` | `restoreSpatialBeam, SpatialBeamCheckpoint` | Import |
| `./cosserat` | `cosseratSectionResponse, CosseratBeam, CosseratMatrix, CosseratHistory, CosseratDamping, CosseratPlasticity, CosseratResponse` | Re-export |
| `./beam-checkpoint` | `spatialBeamCheckpoint, restoreSpatialBeam, SpatialBeamCheckpoint` | Re-export |
| `./spatial-linear` | `denseTangent, sparseTangent, SpatialAdd, SparseSpatialSolverOptions` | Import |
| `./common` | `fields, finite, scalar` | Import |
| `./spatial-system` | `spatialState, spatialRotation, validateSpatial, solveSpatial, solveSparseSpatial, SpatialLaw, SpatialNode, SpatialState` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./spatial-inertia` | `shellKinetic, rotaryVelocity, rotaryMomentum, firstMoment, nodeMomentum` | Import |
| `../collision/vector` | `add, cross, dot` | Import |
| `./timoshenko` | `sectionResult, beamShear, BeamSectionResult` | Import |
| `./tapered-beam` | `addOffsetInertia, profileLump, profileSection` | Import |
| `./beam-geometry` | `memberGeometry` | Import |
| `./beam-fpm-stations` | `fpmPlasticLaw, FpmPlasticStation` | Import |
| `./beam-fpm-stations` | `FpmPlasticLaw, FpmPlasticStation` | Re-export (type-only) |
| `./beam-fpm` | `spatialMaterial, FpmSpatialElement` | Import |
| `./beam-fpm` | `FpmSpatialElement` | Re-export (type-only) |
| `./frame` | `BeamElement` | Import (type-only) |
| `./solid` | `SolidSolverOptions, SolidSolveResult` | Import (type-only) |
| `./spatial-element` | `spatialElement, SpatialMember, SpatialMemberResult` | Import |
| `./spatial-element` | `SpatialMember, SpatialMemberResult` | Re-export (type-only) |

**Exports:**
- Interfaces:

  ```text
  SpatialBeamNode, SpatialBeamElement, SpatialBeamOptions, SpatialBeamInput, SpatialBeam,
  SpatialBeamResponse, SparseSpatialBeam, SparseSpatialBeamResponse, SpatialBeamInertia
  ```

- Functions:

  ```text
  createSpatialBeam, createSparseSpatialBeam, spatialBeamRotation, spatialBeamInertia,
  spatialBeamResponse, sparseSpatialBeamResponse, solveSpatialBeam, stepSpatialBeam,
  solveSparseSpatialBeam, stepSparseSpatialBeam, spatialBeamSection
  ```

- Re-exports:

  ```text
  setSpatialBeamWrench, spatialBeamWrench, SpatialBeamWrench, SpatialWrenchStation,
  SpatialWrenchResult, SpatialWrenchState, spatialFaceTie, SpatialFaceTie, SpatialFaceTieResult,
  SpatialFaceTies, setSpatialBeamSlider, spatialBeamSlider, SpatialBeamSlider, BeamSliderData,
  SpatialBeamSliderResult, spatialBeamBushingForces, SpatialBeamBushing, SpatialBeamBushingResult,
  BeamBushingData, spatialBeamDamping, cosseratDampingResponse, SpatialBeamDamping,
  CosseratDampingResponse, BeamDampingStation, cosseratFiberSectionResponse, cosseratFiberProperties,
  CosseratFiberMaterial, CosseratFiberSection, CosseratFiberResponse, CosseratFiber, CosseratFiberLaw,
  spatialBeamMass, SpatialBeamMass, DistributedInertia, LumpedInertia, BeamSpline, SplineSpan,
  SplineShape, spatialBeamSplineFrame, spatialBeamSplineLoad, SplineFrame, SplineStation,
  cosseratSectionResponse, CosseratBeam, CosseratMatrix, CosseratHistory, CosseratDamping,
  CosseratPlasticity, CosseratResponse, spatialBeamCheckpoint, restoreSpatialBeam,
  SpatialBeamCheckpoint, FpmPlasticLaw, FpmPlasticStation, FpmSpatialElement, SpatialMember,
  SpatialMemberResult
  ```


---

### `functions/src/continuum/spatial-element.ts` - At the zero increment, the first three terms of exp([dθ]×) give its exact

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./section-differential` | `resultantJets, sectionEnergy, VisitSection` | Import |
| `./spline-geometry` | `SplineSpan` | Import (type-only) |
| `./spline-element` | `SplineStation` | Import (type-only) |
| `./beam-differential` | `beamDifferential, Jet, Vector` | Import |
| `./cosserat` | `cosseratTrial, CosseratLaw, CosseratResponse` | Import |
| `./beam-fpm-stations` | `fpmTrial, FpmPlasticLaw, FpmPlasticStation` | Import |
| `./beam-fpm` | `FpmDynamics` | Import (type-only) |
| `./tapered-beam` | `BeamProfile` | Import (type-only) |
| `./timoshenko` | `BeamShear` | Import (type-only) |
| `./nonlinear` | `InvalidDeformation` | Import |

**Exports:**
- Interfaces: `SpatialMember`, `SpatialMemberResult`
- Functions: `visitMidpoint`, `spatialElement`, `corotatedFields`, `transportedFrame`

---

### `functions/src/continuum/spatial-face-tie.ts` - Point-to-triangle constraint with an optional material offset along the

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, finite, scalar` | Import |
| `../world/validate` | `readValue` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./spatial-system` | `SpatialState, SpatialConstraints` | Import (type-only) |
| `./spatial-beam` | `SpatialBeam, SparseSpatialBeam` | Import (type-only) |
| `./spatial-shell` | `SpatialShell, SparseSpatialShell` | Import (type-only) |

**Exports:**
- Interfaces: `SpatialFaceTie`, `SpatialFaceTies`, `SpatialFaceTieResult`
- Functions: `faceTies`, `validateFaceTies`, `spatialFaceTie`, `faceLaw`, `joinedSupports`

---

### `functions/src/continuum/spatial-fpm.ts` - Material-section kinematics for a corotating Timoshenko member. A fixed

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./ancf-beam-kinematics` | `cross` | Import |
| `./spatial-element` | `corotatedFields, transportedFrame, SpatialMember` | Import |
| `./spline-rotation` | `sectionRotations` | Import |
| `./beam-fpm-stations` | `fpmStations, Station` | Import |
| `./beam-differential` | `Vector` | Import (type-only) |

**Exports:**
- Interfaces: `MatrixPoint`
- Functions: `visitMatrixInertia`, `matrixRateRows`

---

### `functions/src/continuum/spatial-inertia.ts` - One Gauss cell per corner, using the element center tangents for the

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, dot, sub` | Import |
| `./shell` | `corners, shape, Facet` | Import |
| `./shell-reference` | `PanelReference` | Import (type-only) |
| `./shell-reissner` | `localSection` | Import |
| `./spatial-system` | `SpatialState` | Import (type-only) |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |

**Exports:**
- Functions:

  ```text
  addPanelMass, rotaryMomentum, shellKinetic, addRotaryInertia, rotaryVelocity, firstMoment,
  nodeMomentum, coupledVelocity, addMassCoupling
  ```


---

### `functions/src/continuum/spatial-linear.ts` - The physical moment tangent, follower loads and angular inertia need a

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `CsrMatrix, lusolve, splu` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, scalar` | Import |
| `./nonlinear` | `NewtonFailure, residualNorm` | Import |
| `./sparse-solver` | `SparseSolveError, Triplets, SparseSolveReport` | Import |
| `./solid` | `SolidSolveResult, SolidSolverOptions` | Import (type-only) |

**Exports:**
- Interfaces: `SpatialLinearOptions`, `SparseSpatialSolverOptions`, `SpatialLinearReport`, `SparseSpatialSolveResult`
- Types: `SpatialAdd`, `SpatialSystem`
- Functions: `denseTangent`, `sparseTangent`, `sparseSystem`
- Constants: `denseSystem`

---

### `functions/src/continuum/spatial-shell.ts` - All gradients and Hessians below act on spatial increments in the element's

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionRotate` |
| `@danielsimonjr/mathts-functions` | `CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./spatial-surface` | `surfaceState, surfaceLaw, SpatialSurfaceState, SpatialShellSurfaceLoad` | Import |
| `./spatial-surface` | `setSpatialShellSurfaceScale, spatialShellSurfaceResponse, sparseSpatialShellSurfaceResponse, ShellHydrostaticLoad, SpatialShellSurfaceLoad, SpatialSurfaceState, SpatialSurfaceResponse, SparseSpatialSurfaceResponse` | Re-export |
| `./spatial-face-tie` | `faceLaw, faceTies, SpatialFaceTie, SpatialFaceTies` | Import |
| `./shell-sphere` | `readSphereContact, initializeSpheres, assembleSphereContact, validateSphereSweep, ShellSphereContact, ShellSphereResponse` | Import |
| `./shell-sphere` | `ShellSphere, ShellSphereContact, ShellSpherePoint, ShellSphereResponse` | Re-export (type-only) |
| `./spline-rotation` | `SplineWorkspace` | Import (type-only) |
| `./spatial-inertia` | `addPanelMass, shellKinetic` | Import |
| `./spatial-linear` | `denseTangent, sparseTangent, SpatialAdd, SparseSpatialSolverOptions` | Import |
| `./shell-contact` | `assembleSelfContact, readSelfContact, validateContactSweep, ShellSelfContact, ShellContactResponse` | Import |
| `./shell-friction` | `ShellContactShear` | Re-export (type-only) |
| `./shell-contact` | `ShellSelfContact, ShellContactResponse, ShellContactPoint` | Re-export (type-only) |
| `./common` | `fields, finite, scalar` | Import |
| `./cohesive` | `cohesiveInterfaces, assembleCohesive, CohesiveInterface, CohesiveLaw, CohesiveResponse` | Import |
| `./shell-sliding` | `ShellSliding, ShellSlidingPoint` | Re-export (type-only) |
| `./cohesive` | `CohesiveInterface, CohesiveLaw, CohesivePoint, CohesiveResponse` | Re-export (type-only) |
| `./shell-reference` | `panelReference, referencePoint, tangentPlane, weighted, PanelReference, ReferencePoint` | Import |
| `./shell-plastic` | `integrateSection, plasticSection, PlasticSection, ShellPlasticity, SpatialShellLayer, SpatialShellElementResponse` | Import |
| `./shell-plastic` | `ShellHillYield, ShellPlasticity, ShellPlasticPoint, SpatialShellLayer, SpatialShellLayerResponse, SpatialShellSection, SpatialShellElementResponse` | Re-export (type-only) |
| `./shell-reissner` | `chronoOrthotropic, localSection, tangentRotations, reissnerGeometry, reissnerResponse, reissnerStiffness, shellField, ShellField` | Import |
| `./shell-reissner` | `ReissnerResponse` | Re-export (type-only) |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./shell` | `corners, facet, resultants, shape, Facet, ShellOptions, ShellElement, LayeredShellElement` | Import |
| `./spatial-system` | `spatialState, solveSpatial, solveSparseSpatial, SpatialLaw, spatialRotation, validateSpatial, SpatialNode, SpatialState` | Import |
| `./solid` | `SolidSolverOptions` | Import (type-only) |

**Exports:**
- Interfaces: `SpatialShellOptions`, `SpatialShell`, `SpatialShellResponse`, `SparseSpatialShell`, `SparseSpatialShellResponse`, `ReissnerReferenceFrame`
- Types: `SpatialShellNode`, `SpatialShellElement`
- Functions:

  ```text
  createSpatialShell, createSparseSpatialShell, spatialShellRotation, spatialShellReferenceFrame,
  spatialShellResponse, sparseSpatialShellResponse, spatialShellPressure, solveSpatialShell,
  stepSpatialShell, solveSparseSpatialShell, stepSparseSpatialShell
  ```

- Re-exports:

  ```text
  setSpatialShellSurfaceScale, spatialShellSurfaceResponse, sparseSpatialShellSurfaceResponse,
  ShellHydrostaticLoad, SpatialShellSurfaceLoad, SpatialSurfaceState, SpatialSurfaceResponse,
  SparseSpatialSurfaceResponse, ShellSphere, ShellSphereContact, ShellSpherePoint,
  ShellSphereResponse, ShellContactShear, ShellSelfContact, ShellContactResponse, ShellContactPoint,
  ShellSliding, ShellSlidingPoint, CohesiveInterface, CohesiveLaw, CohesivePoint, CohesiveResponse,
  ShellHillYield, ShellPlasticity, ShellPlasticPoint, SpatialShellLayer, SpatialShellLayerResponse,
  SpatialShellSection, SpatialShellElementResponse, ReissnerResponse
  ```


---

### `functions/src/continuum/spatial-surface.ts` - Spatial shell loads at the midsurface or a material depth. A face

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionRotate, CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, finite, scalar, vector` | Import |
| `./ancf-beam-kinematics` | `cross` | Import |
| `./shell-distance` | `inner` | Import |
| `./ancf-shell-element` | `surfaceQuadrature` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./shell-reference` | `weighted` | Import |
| `./shell` | `shape` | Import |
| `./shell-wetting` | `wetQuadrature` | Import |
| `./spatial-system` | `validateSpatial, SpatialLaw, SpatialState` | Import |
| `./spatial-linear` | `denseTangent, sparseTangent, SpatialAdd` | Import |
| `./spatial-shell` | `SpatialShell, SparseSpatialShell` | Import (type-only) |

**Exports:**
- Interfaces: `ShellHydrostaticLoad`, `SpatialShellSurfaceLoad`, `SpatialSurfaceState`, `SpatialSurfaceResponse`, `SparseSpatialSurfaceResponse`
- Functions: `surfaceState`, `setSpatialShellSurfaceScale`, `surfaceLaw`, `spatialShellSurfaceResponse`, `sparseSpatialShellSurfaceResponse`

---

### `functions/src/continuum/spatial-system.ts` - Retain the incremental motion beside the absolute pose for the coupled

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionMultiply, quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./spatial-inertia` | `addMassCoupling, firstMoment, nodeMomentum, addRotaryInertia, rotaryMomentum` | Import |
| `../multibody/spherical` | `advanceOrientation, rotationVector` | Import |
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./nonlinear` | `InvalidDeformation, NewtonFailure, residualNorm` | Import |
| `./spatial-linear` | `denseSystem, sparseSystem, SpatialSystem, SpatialAdd, SparseSpatialSolverOptions, SparseSpatialSolveResult, SpatialLinearReport` | Import |
| `./frame` | `FrameNode` | Import (type-only) |
| `./solid` | `SolidSolverOptions, SolidSolveResult` | Import (type-only) |

**Exports:**
- Interfaces: `SpatialNode`, `SpatialState`, `SpatialConstraints`, `SpatialLaw`
- Functions: `spatialState`, `spatialRotation`, `validateSpatial`, `rotationJacobian`, `solveSpatial`, `solveSparseSpatial`

---

### `functions/src/continuum/spline-element.ts` - Apply the shape derivative to differences from the first control point.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply, quaternionConjugate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./section-differential` | `resultantJets, sectionEnergy, VisitSection` | Import |
| `../multibody/spherical` | `rotationVector` | Import |
| `./cosserat` | `cosseratTrial, cosseratWidth, CosseratResponse` | Import |
| `./spline-geometry` | `regular, splineShape, weighted, SplineShape, SplineSpan` | Import |
| `./spline-rotation` | `splineFrame, differential, Differential, SplineWorkspace` | Import |
| `./spatial-element` | `SpatialMember, SpatialMemberResult` | Import (type-only) |
| `./beam-differential` | `Vector` | Import (type-only) |
| `./shell-distance` | `inner` | Import |
| `../world/validate` | `readValue` | Import |
| `./spatial-beam` | `SpatialBeam, SparseSpatialBeam` | Import (type-only) |
| `./spatial-system` | `validateSpatial` | Import |

**Exports:**
- Interfaces: `SplineStation`, `SplineFrame`
- Functions: `prepareSpline`, `visitSpline`, `splineElement`, `splineSection`, `spatialBeamSplineFrame`, `spatialBeamSplineLoad`

---

### `functions/src/continuum/spline-geometry.ts` - Restrict the Cox–de Boor recursion to the chosen non-empty interval.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./spline-inertia` | `DistributedInertia` | Import (type-only) |
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, scalar` | Import |
| `./shell-distance` | `roots, inner` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |

**Exports:**
- Interfaces: `BeamSpline`, `SplineShape`, `SplineSpan`
- Functions: `weighted`, `regular`, `splineShape`, `splineSpans`, `splineMass`
- Constants: `quadrature`

---

### `functions/src/continuum/spline-inertia.ts` - Transport a symmetric Cartesian tensor through a rotation given by

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply, quaternionRotate, CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./spatial-system` | `rotationJacobian, validateSpatial, SpatialLaw` | Import |
| `./spatial-linear` | `denseTangent, sparseTangent, SpatialAdd` | Import |
| `./tapered-beam` | `profileLump, BeamProfile` | Import |
| `./spline-rotation` | `differential, splineFrame, SplineWorkspace, Differential` | Import |
| `./spline-geometry` | `SplineShape, SplineSpan` | Import (type-only) |
| `./spatial-beam` | `SparseSpatialBeam, SpatialBeam` | Import (type-only) |
| `./beam-differential` | `Vector` | Import (type-only) |
| `./ancf-beam-kinematics` | `cross` | Import |
| `./shell-distance` | `inner` | Import |
| `./common` | `finite, vector` | Import |
| `./spatial-fpm` | `visitMatrixInertia, MatrixPoint` | Import |

**Exports:**
- Interfaces: `DistributedInertia`, `LumpedInertia`, `SpatialBeamMass`
- Functions: `lineInertia`, `lumpSpline`, `nodalInertias`, `spinMap`, `beamKinetic`, `spatialBeamMass`, `stageBeamMomenta`, `beamInertiaLaw`

---

### `functions/src/continuum/spline-rotation.ts` - Scalar-only queries, first derivatives for the native moment distribution,

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./beam-differential` | `beamDifferential, Vector` | Import |
| `./spline-geometry` | `SplineShape, SplineSpan` | Import (type-only) |
| `./nonlinear` | `InvalidDeformation` | Import |

**Exports:**
- Types: `Differential`, `SplineWorkspace`
- Functions: `differential`, `quaternionDifferential`, `splineFrame`, `sectionRotations`

---

### `functions/src/continuum/structure.ts` - structure module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `CsrMatrix, choFactor, choSolve` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./hexa-enhancement` | `condenseEnhancement, prepareEnhancement, enhancementAt, HexaStrainRule, HexaStrainResult, HexaEnhancement` | Import |
| `./hexa-enhancement` | `HexaStrainRule, HexaStrainResult` | Re-export (type-only) |
| `./hexahedron` | `hexahedron, hexaMass, natural, hexaGradients, hexaEdges, HexaGeometry` | Import |
| `./hexahedron` | `hexaVolume, hexaPoint, hexaCurvature, hexaFaceForces, HexaGeometry` | Re-export |
| `./linear-tetra` | `linearTetra` | Import |
| `./modes` | `eigenmodes` | Import |
| `../collision/vector` | `dot, length, sub, unit` | Import |
| `./common` | `fields, finite, gravity, scalar, vector` | Import |
| `./quadratic-tetra` | `barycentric, edges, quadraticTetra, quadraticMass, tetraGradients, TetraGeometry` | Import |
| `./quadratic-tetra` | `tetraPoint, tetraVolume, tetraFaceForces, TetraGeometry` | Re-export |
| `./sparse-solver` | `Triplets, solveFree, SparseSolverOptions, SparseSolveReport` | Import |
| `./sparse-solver` | `SparseSolveError, SparseSolverOptions, SparseSolveReport` | Re-export |

**Exports:**
- Interfaces:

  ```text
  StructureNode, TrussElement, TetraElement, QuadraticTetraElement, HexaCurvature, HexaElement,
  StructureOptions, Structure, SparseStructure, StructuralMode
  ```

- Types: `StructuralElement`, `StructureIntegrator`, `ElementStress`
- Functions:

  ```text
  createStructure, createSparseStructure, solveStatic, stepStructure, solveSparseStatic,
  stepSparseStructure, structureEnergy, elementStress, tetraStressAt, hexaStressAt, structureModes
  ```

- Re-exports:

  ```text
  HexaStrainRule, HexaStrainResult, hexaVolume, hexaPoint, hexaCurvature, hexaFaceForces,
  HexaGeometry, tetraPoint, tetraVolume, tetraFaceForces, TetraGeometry, SparseSolveError,
  SparseSolverOptions, SparseSolveReport
  ```


---

### `functions/src/continuum/tapered-beam.ts` - Force-based two-node Timoshenko beam. Interpolate rigidities, line

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `choFactor, choSolve, multiply, transpose` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue` | Import |
| `./common` | `scalar` | Import |
| `./beam-fpm` | `matrixBlend, matrixCompliance, matrixEnd, matrixRefine, matrixStation, frozenFields, frozenStiffness, fpmRule, FpmBeamElement` | Import |
| `./frame` | `BeamSectionProperties` | Import (type-only) |
| `./timoshenko` | `BeamSectionResult` | Import (type-only) |

**Exports:**
- Interfaces: `BeamProfile`
- Functions:

  ```text
  transfer, beamProfile, matrixProfile, apply, sectionRule, profileShapes, matrixShapes, massRule,
  profileMatrices, profileLump, addOffsetInertia, profileSection, sectionResponse
  ```


---

### `functions/src/continuum/thermal.ts` - thermal module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `choFactor, choSolve, CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `dot, length` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./scalar-elements` | `accumulateElementInternalFlux, assembleCapacity, assembleConductance, evaluateScalarElement, generalizedScalarMesh, ScalarBoundaryData, ScalarElementData` | Import |
| `./scalar-tetra` | `denseScalarMatrix, scalarTensor, ScalarMatrix` | Import |
| `./sparse-solver` | `solveFree, Triplets, SparseSolverOptions, SparseSolveReport` | Import |

**Exports:**
- Interfaces:

  ```text
  ThermalNode, ThermalTetraElement, ThermalHexaElement, ThermalTrussElement, ThermalBoundary,
  ThermalOptions, Thermal, SparseThermal, ThermalReport
  ```

- Types: `ThermalElement`, `ThermalIntegrator`
- Functions:

  ```text
  createThermal, createSparseThermal, thermalEnergy, thermalResponse, thermalPower, solveThermal,
  solveSparseThermal, stepThermal, stepSparseThermal
  ```


---

### `functions/src/continuum/thermoelastic.ts` - Gough–Joule nodal thermal power in W: q_GJ = -T0 * L^T * v.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `dot, sub` | Import |
| `./common` | `fields, finite, scalar` | Import |
| `./hexahedron` | `hexaWeights, natural` | Import |
| `./quadratic-tetra` | `barycentric, tetraWeights` | Import |
| `./structure` | `createSparseStructure, createStructure, hexaStressAt, solveSparseStatic, solveStatic, stepSparseStructure, stepStructure, tetraStressAt, SparseSolveReport, SparseSolverOptions, SparseStructure, Structure, StructureIntegrator, StructureOptions` | Import |
| `./thermal` | `createSparseThermal, createThermal, stepSparseThermal, stepThermal, SparseThermal, Thermal, ThermalIntegrator, ThermalOptions, ThermalReport` | Import |

**Exports:**
- Interfaces: `ThermalExpansion`, `ThermoelasticStepOptions`, `ThermoelasticOptions`, `ThermoelasticStepReport`, `ThermoelasticTrussStress`, `ThermoelasticContinuumStress`, `Thermoelastic`, `SparseThermoelastic`
- Types: `ThermoelasticElementStress`
- Functions: `thermalExpansionLoad`, `thermoelasticDissipation`, `thermoelasticElementStress`, `thermoelasticStress`, `solveThermoelastic`, `createThermoelastic`, `createSparseThermoelastic`, `stepThermoelastic`

---

### `functions/src/continuum/timoshenko.ts` - Transverse displacement and independent section rotation shapes for

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `scalar` | Import |
| `./frame` | `BeamElement, FrameBeamElement` | Import (type-only) |

**Exports:**
- Interfaces: `BeamShear`, `TimoshenkoMassInterpolation`, `BeamSectionResult`
- Functions: `beamShear`, `linearBeamShapes`, `interpolateMass`, `sectionResult`, `localMatrices`

---

### `functions/src/continuum/triangle-boundary.ts` - triangle-boundary module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `AXES, add, cross, dot, scale, sub, Vec` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |
| `./spatial-linear` | `SpatialAdd` | Import (type-only) |
| `./triangle-curvature` | `triangleSlope, TriangleSlope` | Import |
| `./triangle-shell` | `TriangleShell, SparseTriangleShell, TriangleShellOptions` | Import (type-only) |

**Exports:**
- Interfaces: `TriangleShellEdgeLoad`, `TriangleShellSlope`, `Boundary`
- Functions: `triangleBoundaries`, `checkTriangleTargets`, `commitTriangleTargets`, `triangleTargets`, `triangleFollower`, `surfaceForces`

---

### `functions/src/continuum/triangle-curvature.ts` - The native BST approximation retains the initial edge projections and

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, dot, scale, sub, Vec` | Import |
| `./nonlinear` | `InvalidDeformation` | Import |

**Exports:**
- Types: `TriangleHinge`, `TriangleSlope`
- Functions: `triangleHinge`, `edgeBending`, `triangleSlope`, `slopeBending`

---

### `functions/src/continuum/triangle-shell.ts` - Additional nodal forces from follower pressures and edge loads. The tangent

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, scale, sub, Vec` | Import |
| `./common` | `fields, finite, scalar, vector` | Import |
| `./laminate` | `layerResponse, section, Section, ShellLayer, ShellLayerResponse` | Import |
| `./modes` | `eigenmodes` | Import |
| `./nonlinear` | `InvalidDeformation, solveNonlinear` | Import |
| `./solid` | `SolidSolverOptions` | Import (type-only) |
| `./sparse-lu` | `solveSparseLU` | Import |
| `./sparse-modes` | `sparseLinearModes, SparseModeOptions` | Import |
| `./sparse-solver` | `Triplets` | Import |
| `./spatial-linear` | `denseTangent, sparseTangent, SpatialAdd, SparseSpatialSolverOptions` | Import |
| `./structure` | `StructureNode` | Import (type-only) |
| `./triangle-curvature` | `triangleHinge, edgeBending, slopeBending, TriangleHinge` | Import |
| `./triangle-boundary` | `checkTriangleTargets, commitTriangleTargets, triangleBoundaries, triangleTargets, triangleFollower, surfaceForces, Boundary, TriangleShellEdgeLoad, TriangleShellSlope` | Import |
| `./triangle-boundary` | `TriangleShellEdgeLoad, TriangleShellSlope` | Re-export (type-only) |

**Exports:**
- Interfaces: `TriangleShellNode`, `TriangleShellOptions`, `TriangleShell`, `SparseTriangleShell`, `TriangleShellResult`, `TriangleShellResponse`, `SparseTriangleShellResponse`
- Types: `TriangleShellLayer`, `TriangleShellElement`, `TriangleShellFormulation`
- Functions:

  ```text
  createTriangleShell, createSparseTriangleShell, triangleShellResponse, sparseTriangleShellResponse,
  triangleShellLoadResponse, sparseTriangleShellLoadResponse, solveTriangleShell,
  solveSparseTriangleShell, stepTriangleShell, stepSparseTriangleShell, triangleShellModes,
  sparseTriangleShellModes
  ```

- Re-exports: `TriangleShellEdgeLoad`, `TriangleShellSlope`

---

### `functions/src/continuum/wagner-frame.ts` - Restrained torsion with Wagner stretching. The ordinary Vlasov operator

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, finite, scalar` | Import |
| `../world/validate` | `readValue` | Import |
| `./linear` | `product` | Import |
| `./spatial-linear` | `denseTangent, sparseTangent, SpatialAdd, SparseSpatialSolverOptions` | Import |
| `./sparse-lu` | `solveSparseLU` | Import |
| `./nonlinear` | `solveNonlinear, InvalidDeformation` | Import |
| `./solid` | `SolidSolverOptions` | Import (type-only) |
| `./warping-fpm` | `shapes, torsion` | Import |
| `./warping-frame` | `createSparseWarpingFrame, warpingFrameSection, setWarpingFrameLoads, WarpingBeamElement, WarpingFrameNode, WarpingFrameOptions, WarpingLineLoads, SparseWarpingFrame, WarpingSectionResult` | Import |

**Exports:**
- Interfaces: `WagnerBeamElement`, `WagnerFrameNode`, `WagnerFrameOptions`, `WagnerFrame`, `SparseWagnerFrame`, `WagnerSectionResult`
- Functions:

  ```text
  createWagnerFrame, createSparseWagnerFrame, wagnerFrameResponse, sparseWagnerFrameResponse,
  wagnerFrameEnergy, solveWagnerFrame, solveSparseWagnerFrame, stepWagnerFrame, stepSparseWagnerFrame,
  setWagnerFrameLoads, wagnerFrameForces, wagnerFrameSection
  ```


---

### `functions/src/continuum/warping-fpm.ts` - Mixed Vlasov–Timoshenko element. For prescribed cubic twist, equilibrate

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `multiply, transpose` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./cosserat-matrix` | `principal` | Import |
| `./beam-fpm` | `matrixBlend` | Import |
| `./tapered-beam` | `BeamProfile, apply, sectionResponse, sectionRule, transfer` | Import |
| `./warping-taper` | `sectorialShapes, SectorialTaper` | Import |
| `./common` | `scalar` | Import |

**Exports:**
- Interfaces: `WarpingProfile`
- Functions: `shapes`, `warpingProfile`, `warpingMatrices`, `warpingLoads`, `warpingCut`, `warpingTorqueIntegral`
- Constants: `torsion`

---

### `functions/src/continuum/warping-frame.ts` - Linear Vlasov beam with independent section centers. The axial and transverse

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `multiply, transpose, CsrMatrix` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./warping-taper` | `sectorialTaper, sectorialShapes, sectorialResponse, WarpingEndSection, SectorialTaper, WarpingStation` | Import |
| `./warping-taper` | `WarpingEndSection, SectorialTaper, WarpingStation` | Re-export (type-only) |
| `../world/validate` | `readValue` | Import |
| `./common` | `fields, finite, gravity, scalar, vector` | Import |
| `./frame` | `FrameBeamElement, FrameNode` | Import (type-only) |
| `./beam-geometry` | `beamGeometry, memberGeometry` | Import |
| `./beam-fpm` | `FpmBeamElement` | Import (type-only) |
| `./warping-fpm` | `shapes, torsion, warpingProfile, warpingMatrices, warpingCut, warpingLoads, warpingTorqueIntegral, WarpingProfile` | Import |
| `./timoshenko` | `linearBeamShapes, interpolateMass, TimoshenkoMassInterpolation, localMatrices, sectionResult, BeamSectionResult` | Import |
| `./tapered-beam` | `profileMatrices, profileSection, profileShapes` | Import |
| `./linear` | `advance, energy, product` | Import |
| `./modes` | `eigenmodes` | Import |
| `./structure` | `StructureIntegrator, StructuralMode` | Import (type-only) |
| `./sparse-solver` | `Triplets, SparseSolverOptions, SparseSolveReport` | Import |
| `./sparse-modes` | `sparseLinearModes, SparseModeOptions, SparseModeReport` | Import |

**Exports:**
- Interfaces:

  ```text
  WarpingFrameNode, WarpingLineLoads, WarpingBeamElement, WarpingFrameOptions, FpmWarpingElement,
  WarpingFrameInput, WarpingFrame, SparseWarpingFrame, WarpingSectionResult
  ```

- Functions:

  ```text
  createWarpingFrame, createSparseWarpingFrame, solveWarpingFrame, solveSparseWarpingFrame,
  stepWarpingFrame, stepSparseWarpingFrame, warpingFrameEnergy, warpingFrameModes,
  sparseWarpingFrameModes, setWarpingFrameLoads, warpingFrameForces, warpingFrameSection
  ```

- Re-exports: `WarpingEndSection`, `SectorialTaper`, `WarpingStation`

---

### `functions/src/continuum/warping-taper.ts` - w = -ωA s θ′, so dw/dx uses the full product derivative. H refers

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./common` | `fields, scalar` | Import |

**Exports:**
- Interfaces: `WarpingEndSection`, `SectorialTaper`, `WarpingStation`
- Functions: `sectorialTaper`, `sectorialShapes`, `sectorialResponse`

---

### `functions/src/continuum/webgpu.ts` - WebGPU constants are stable bit flags. They need not be present on globalThis.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./fluid` | `Fluid` | Import (type-only) |
| `./granular` | `isUniformHookeGranular, Granular` | Import |
| `./fluid-boundary` | `prepareCoupling, FluidCoupling, MarkerState` | Import |
| `../world/step` | `step` | Import |
| `./particle-shader` | `boundaryShader, particleShader` | Import |
| `./common` | `scalar` | Import |

**Exports:**
- Interfaces: `ParticleDevice`
- Functions: `createWebGPUParticleStepper`, `createWebGPUCoupledFluidStepper`

---

<a id="functions-dynamics-dependencies"></a>

## Functions/dynamics Dependencies

### `functions/src/dynamics/actions.ts` - actions module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, BodyHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `bodyPose, pointToWorld, pointToLocal` | Import |
| `../collision/vector` | `add, sub, scale, cross, length` | Import |
| `../world/planar` | `readWorldValue, readWorldVector` | Import |
| `../world/mobility` | `constrainVelocity` | Import |
| `../world/bodies` | `getBodyType` | Import |
| `../world/handles` | `packHandle, requireSlot` | Import |
| `./sample` | `worldInverseInertia` | Import |
| `./loads` | `applyForce, applyTorque` | Import |
| `./sleep` | `wakeSlot` | Import |
| `../collision/queries` | `raycast` | Import |

**Exports:**
- Functions:

  ```text
  worldPoint, localPoint, velocityAtPoint, applyForceAtPoint, applyImpulse, applyAngularImpulse,
  explode, bodyHandles, applyDrag, applyBuoyancy
  ```


---

### `functions/src/dynamics/box-planar.ts` - The event compares compression impulses on the original outer-frame

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_TYPES, BodyHandle, ContactManifold, JointRecord, JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../box-axis-impulse` | `axisPass, rememberAxis, seedAxis, AxisPass, AxisImpulses, AxisResponse` | Import |
| `../box-drive-impulse` | `drivePass, rememberDrive, reportAxes, reportedTorque, replayExtraSpin, seedDrive, DrivePass, DriveResponse` | Import |
| `../joints/weld-pass` | `weldPass, weldComponent, WeldResponse` | Import |
| `../world/box-frame` | `BoxFrame` | Import (type-only) |
| `./contact-response` | `validateResponse, ContactResponse` | Import |
| `./solver` | `allocatedContacts, responds, retainedContactPatch, ContactMaterial, JointResponse, Row, SolverBatch, SolverBody, StepHooks` | Import |
| `./box-topology` | `overflow, removeSerial` | Import |
| `../world/handles` | `requireSlot` | Import |
| `../box-contact-events` | `orderedContacts` | Import |
| `./box-settings` | `boxSubsteps, isPlanar, ordered, BoxSettings` | Import |

**Exports:**
- Classes: `OrderedGraph`
- Interfaces: `Box2DJointThreshold`, `Box2DJointEvent`
- Types: `Box2DContactOptions`, `Box3DJointThreshold`, `Box3DJointEvent`, `OrderedResponse`, `BoxDriveData`
- Functions: `box2DContactHooks`, `validatePlanar`, `box2DJointEvents`, `box3DJointEvents`
- Constants: `orderedJoint`

---

### `functions/src/dynamics/box-settings.ts` - box-settings module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/box-frame` | `BoxFrame` | Import (type-only) |
| `./contact-response` | `ContactResponse` | Import (type-only) |

**Exports:**
- Types: `BoxSettings`
- Functions: `boxSubsteps`, `projectAfterSolve`, `currentFrame`, `framedResponse`, `isPlanar`, `isOrdered`, `validateSpatial`
- Constants: `ordered`, `lateLocks`, `pendingTorque`, `spatial`

---

### `functions/src/dynamics/box-spatial.ts` - box-spatial module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `mat3Inverse, mat3MulVec, quaternionConjugate, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_TYPES, ContactManifold, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/handles` | `requireSlot` | Import |
| `../world/mobility` | `locksAt` | Import |
| `./solver` | `retainedContactPatch, ContactMaterial` | Import |

**Exports:**
- Functions: `admitSpatial`, `orderSpatial`, `spatialGyro`

---

### `functions/src/dynamics/box-topology.ts` - box-topology module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_TYPES` |
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderHandle, JointHandle, JointRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/handles` | `requireSlot` | Import |

**Exports:**
- Functions: `removeSerial`, `bodyPairKey`, `dropBoxProxies`, `removeBoxConnection`, `editBoxConnection`, `orderedBoxJoints`, `reconnectBoxJoints`
- Constants: `overflow`

---

### `functions/src/dynamics/contact-response.ts` - contact-response module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./partition` | `takesImpulse` | Import |
| `./solver` | `applyImpulse, rowSpeed, scatterContact, Row` | Import |

**Exports:**
- Classes: `NormalResponse`
- Interfaces: `ContactResponse`
- Functions: `validateResponse`

---

### `functions/src/dynamics/controller.ts` - Propose a kinematic move and push dynamic neighbours with the untravelled normal motion.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS` |
| `@danielsimonjr/physjs-core` | `World, ShapeDescriptor, NumericInput, BodyHandle, RayHit` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/planar` | `readWorldVector` | Import |
| `../collision/queries` | `shapeCast, characterContacts, characterContactPatches, raycast, CastOptions, ShapeHit, ShapeCastHit` | Import |
| `../collision/vector` | `add, dot, sub, scale, unit, length, cross` | Import |
| `./actions` | `applyImpulse, velocityAtPoint` | Import |
| `./pending-loads` | `PendingLoads, requireEnabledChassis` | Import |
| `../collision/pose` | `bodyPose, directionToWorld, pointToWorld` | Import |
| `../world/targets` | `getKinematicMotion` | Import |
| `../world/bodies` | `getBodyType, getMass` | Import |
| `../world/handles` | `requireSlot, activeCollider` | Import |
| `./sample` | `worldInverseInertia` | Import |

**Exports:**
- Interfaces:

  ```text
  CharacterAutostep, CharacterOptions, CharacterMove, CharacterHit, CharacterProposal,
  CharacterPushOptions, CharacterPush, RayWheel, WheelContact
  ```

- Functions: `moveCharacter`, `moveCharacterAndPush`, `solveCharacterCollisionImpulses`, `previewRayWheel`, `applyRayWheel`

---

### `functions/src/dynamics/friction-cone.ts` - friction-cone module

**Exports:**
- Functions: `projectFrictionCone`

---

### `functions/src/dynamics/integrators.ts` - Integrator functions, keyed by the `INTEGRATOR_CATALOG` names. The type of

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `dotMultiply, quaternionConjugate, quaternionRotate, quaternionExp, quaternionMultiply, quaternionNormalize` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, BodyStore, IntegratorName, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, length, scale, sub` | Import |
| `../world/mobility` | `locksAt` | Import |
| `./sample` | `SAMPLE_LAYOUT, worldInverseInertia` | Import |

**Exports:**
- Interfaces: `IntegratorFns`
- Functions: `positionModel`, `dampVelocities`
- Constants: `INTEGRATORS`

---

### `functions/src/dynamics/islands.ts` - islands module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./partition` | `takesImpulse` | Import |
| `./solver` | `solveRows, SolverBatch, SolverBody` | Import |
| `./partition` | `Island` | Import (type-only) |
| `./partition` | `partition` | Re-export |

**Exports:**
- Interfaces: `IslandJob`, `IslandResult`
- Functions: `distribute`, `solveIslandJob`, `applyIslandResult`
- Re-exports: `partition`

---

### `functions/src/dynamics/joint-block.ts` - joint-block module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./solver` | `Row, SolverBody` | Import (type-only) |
| `../collision/vector` | `dot` | Import |

**Exports:**
- Types: `Inertia`
- Functions: `jointFactor`, `idlerBlock`, `pinBlock`

---

### `functions/src/dynamics/loads.ts` - Applied loads. Each accumulator column of `BODY_FIELDS` gets one adder; the

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, BodyFieldName, BodyHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/handles` | `requireSlot` | Import |
| `./sleep` | `wakeSlot` | Import |
| `../world/planar` | `readWorldValue` | Import |

**Exports:**
- Types: `LoadAdder`
- Constants: `applyForce`, `applyTorque`

---

### `functions/src/dynamics/mass-properties.ts` - Effective mass in kg seen by an impulse along a world direction at a

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `bodyPose` | Import |
| `../collision/vector` | `AXES, cross, dot, sub, unit` | Import |
| `../world/handles` | `requireSlot` | Import |
| `../world/planar` | `readWorldVector` | Import |
| `./sample` | `worldInverseInertia` | Import |
| `./response` | `invertResponse` | Import |

**Exports:**
- Interfaces: `BodyMassProperties`
- Functions: `getBodyMassProperties`, `effectiveMassAtPoint`

---

### `functions/src/dynamics/nsc.ts` - Scalar hard constraints sharing the contact iteration budget.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ContactManifold, JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, scale, sub, Vec` | Import |
| `../world/validate` | `rejectUnknownKeys, requireRecord` | Import |
| `./friction-cone` | `projectFrictionCone` | Import |
| `./solver` | `Row, SolverBody, StepHooks` | Import (type-only) |
| `../world/handles` | `requireSlot` | Import |
| `../joints/coordinates` | `rotate` | Import |

**Exports:**
- Interfaces: `NscJointOptions`, `NscContactOptions`, `NscState`, `NscBlock`
- Functions: `validateNsc`, `prepareNsc`, `incomingSpeed`, `nscTarget`, `nscWitness`, `nscBlock`, `solveNsc`

---

### `functions/src/dynamics/partition.ts` - A dynamic rotor may have zero inverse translational mass but retain

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./solver` | `SolverBatch, Row, SolverBody` | Import (type-only) |

**Exports:**
- Interfaces: `Island`
- Functions: `takesImpulse`, `partition`

---

### `functions/src/dynamics/pending-loads.ts` - A paused chassis can still be configured, but must not load a live road or soil.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `bodyPose` | Import |
| `../collision/vector` | `cross, neg, sub, Vec` | Import |
| `../world/bodies` | `getBodyType, isBodyEnabled` | Import |
| `../world/handles` | `requireSlot` | Import |
| `../world/storage` | `readColumn` | Import |
| `./loads` | `applyForce, applyTorque` | Import |

**Exports:**
- Classes: `PendingLoads`
- Functions: `requireEnabledChassis`

---

### `functions/src/dynamics/persistent-loads.ts` - persistent-loads module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, BodyHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `bodyPose` | Import |
| `../collision/vector` | `add, cross, sub` | Import |
| `../world/bodies` | `getBodyType` | Import |
| `../world/handles` | `packHandle, requireSlot` | Import |
| `../world/planar` | `readWorldValue, readWorldVector` | Import |
| `../world/validate` | `rejectUnknownKeys, requireRecord` | Import |
| `./sleep` | `wakeSlot` | Import |

**Exports:**
- Interfaces: `PersistentLoad`
- Functions: `loadAtSlot`, `getPersistentLoad`, `setPersistentLoad`, `addPersistentLoad`, `clearPersistentLoad`

---

### `functions/src/dynamics/ray-vehicle.ts` - Preserve the last bit of already normalized axes on edits and checkpoint replay.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionFromAxisAngle, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, NumericInput, RayHit, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/storage` | `writeColumn` | Import |
| `../world/handles` | `requireSlot` | Import |
| `../world/mobility` | `constrainVelocity` | Import |
| `./sleep` | `wakeBody` | Import |
| `../collision/local-ray` | `rayOnPose` | Import |
| `../collision/pose` | `colliderPose, pointToWorld, directionToWorld` | Import |
| `../collision/queries` | `raycast, QueryFilter` | Import |
| `../collision/vector` | `add, AXES, cross, dot, length, neg, scale, sub, unit, Vec` | Import |
| `../continuum/common` | `fields, scalar, vector` | Import |
| `../world/bodies` | `getBodyType, getLinearVelocity, getAngularVelocity, getPosition, setLinearVelocity, setAngularVelocity` | Import |
| `../world/mass-frame` | `originPose` | Import |
| `./actions` | `velocityAtPoint` | Import |
| `./mass-properties` | `getBodyMassProperties, BodyMassProperties` | Import |
| `./pending-loads` | `requireEnabledChassis` | Import |

**Exports:**
- Interfaces: `RayVehicleWheelOptions`, `RayVehicleOptions`, `RayVehicleWheel`, `RayVehicleState`, `RayVehicle`, `RayVehicleContact`
- Functions: `createRayVehicle`, `addRayVehicleWheel`, `setRayVehicleWheel`, `getRayVehicleState`, `setRayVehicleState`, `updateRayVehicle`

---

### `functions/src/dynamics/response.ts` - Invert a symmetric impulse response on its mobile subspace and, when

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `eigSym3` |

**Exports:**
- Functions: `invertResponse`

---

### `functions/src/dynamics/rolling.ts` - rolling module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `CachedImpulse, ShapeDescriptor` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./response` | `invertResponse` | Import |
| `../collision/hull` | `hullInnerRadius` | Import |
| `../collision/vector` | `AXES, add, dot, scale` | Import |

**Exports:**
- Interfaces: `RollingBlock`
- Functions: `rollingLength`, `contactLoad`, `pointResistance`, `rollingBlock`, `seedResistance`, `sweepResistance`, `cacheResistance`, `totalResistance`

---

### `functions/src/dynamics/sample.ts` - The acceleration sample an integrator advances one body with: linear and

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `dotMultiply, mat3MulVec, quaternionConjugate, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, BodyTypeRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./persistent-loads` | `loadAtSlot` | Import |
| `../world/mobility` | `locksAt` | Import |

**Exports:**
- Functions: `worldInverseInertia`, `loadSample`, `torqueAcceleration`
- Constants: `SAMPLE_LAYOUT`

---

### `functions/src/dynamics/sleep.ts` - Sleeping. A dynamic body whose speeds stay under the `SOLVER_DEFAULTS`

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, BODY_TYPES, SOLVER_DEFAULTS, BodyHandle, ContactManifold, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/events` | `emit` | Import |
| `../world/handles` | `packHandle, requireSlot, slotOf, disabledSlot` | Import |
| `../collision/vector` | `length` | Import |

**Exports:**
- Functions: `wakeSlot`, `wakeTouched`, `updateSleep`, `isSleeping`, `wakeBody`

---

### `functions/src/dynamics/smc.ts` - Per-collider Chrono Smooth Contact (SMC) material laws:

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderRecord, ShapeDescriptor, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, dot, length, scale, sub, Vec` | Import |

**Exports:**
- Interfaces: `SmcPairParams`, `SmcPointEvaluation`
- Types: `SmcForceModel`, `SmcTangentialModel`, `SmcAdhesionModel`
- Functions: `shapeCurvatureRadius`, `resolveSmcPair`, `evaluateSmc`, `projectShear`, `updateShearHistory`

---

### `functions/src/dynamics/solver.ts` - The constraint solver: projected Gauss-Seidel over velocity rows. A row is a

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionRotate, vec3Dot, vec3Sub, vec3ScaleAndAdd, vec3Scale, vec3Add` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, COMBINE_RULES, ColliderRecord, BODY_TYPES, MATERIAL_FIELDS, SOLVER_DEFAULTS, BodyHandle, JointHandle, CachedImpulse, CombineRule, ContactManifold, MaterialFieldName, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/broadphase` | `RetainedPairs` | Import (type-only) |
| `../collision/vector` | `AXES, add, cross, dot, length, scale, sub, unit, Vec` | Import |
| `../collision/interaction` | `PairHooks` | Import (type-only) |
| `../collision/pose` | `colliderPose, directionToWorld` | Import |
| `../world/mobility` | `locksAt, projectLockedVelocity, AxisLocks` | Import |
| `./partition` | `partition, takesImpulse` | Import |
| `./joint-block` | `idlerBlock, pinBlock` | Import |
| `./web-block` | `webBlock, WebGeometry` | Import |
| `../world/handles` | `requireSlot, disabledSlot` | Import |
| `../world/storage` | `readColumn` | Import |
| `./sample` | `worldInverseInertia` | Import |
| `./nsc` | `incomingSpeed, nscBlock, nscTarget, nscWitness, solveNsc, NscState, NscBlock, NscContactOptions` | Import |
| `./friction-cone` | `projectFrictionCone` | Import |
| `./rolling` | `rollingBlock, rollingLength, pointResistance, seedResistance, sweepResistance, cacheResistance, totalResistance, contactLoad, RollingBlock` | Import |
| `./smc` | `evaluateSmc, projectShear, resolveSmcPair, updateShearHistory, SmcTangentialModel` | Import |
| `./box-planar` | `OrderedGraph` | Import |
| `./box-settings` | `currentFrame, isOrdered, projectAfterSolve` | Import |
| `./contact-response` | `NormalResponse, ContactResponse` | Import |

**Exports:**
- Interfaces: `SolverBody`, `ProxyInertia`, `Row`, `SolvedContact`, `StepProfile`, `JointResponse`, `StepHooks`, `SolverBatch`
- Types: `ContactMaterial`, `JointRowBuilder`, `PairProjector`
- Functions:

  ```text
  responds, dominantView, rowSpeed, applyImpulse, makeRow, coupledRow, coupleAnchorRows, pointRow,
  tangents, material, conveyor, cachedFor, prepareConstraints, planarInverse, couplePlanarGuide,
  scatterContact, rigidSweeps, solveRows
  ```

- Constants:

  ```text
  COMBINERS, pairKey, deferRollingResistance, retainedContactPatch, retainedContactAnchor,
  sameCircleFeature, allocatedContacts, recordBoxImpulses, recoveryPeriod, normalizedRotation,
  cachedConstraintInertia, mixContactPatches
  ```


---

### `functions/src/dynamics/web-block.ts` - web-block module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./solver` | `Row, SolverBody` | Import (type-only) |
| `./joint-block` | `jointFactor, Inertia` | Import |
| `../collision/vector` | `add, cross, length, scale, sub` | Import |

**Exports:**
- Interfaces: `WebGeometry`
- Functions: `webBlock`

---

<a id="functions-fmi-dependencies"></a>

## Functions/fmi Dependencies

### `functions/src/fmi/cosimulation.ts` - cosimulation module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./intermediate` | `intermediateStep, Fmi3IntermediateUpdate` | Import |
| `./description` | `Fmi3Description` | Import (type-only) |
| `./instance` | `status, Fmi3Instance` | Import |
| `./session` | `Fmi3Experiment, SessionDriver` | Import (type-only) |

**Exports:**
- Interfaces: `Fmi3CoSimulationSettings`
- Functions: `coSimulationDriver`

---

### `functions/src/fmi/coupling.ts` - coupling module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../dynamics/actions` | `applyForceAtPoint` | Import |
| `./frames` | `chronoFmiFrameValues, fmiBodyFrame, FmiMarker` | Import |
| `../dynamics/loads` | `applyForce, applyTorque` | Import |
| `../world/bodies` | `getPosition, getRotation, getLinearVelocity, getAngularVelocity, getBodyType, isBodyEnabled` | Import |
| `../world/snapshot` | `snapshot, restore` | Import |
| `../world/step` | `step` | Import |
| `./session` | `Fmi3Session` | Import (type-only) |
| `./instance` | `Fmi3Values` | Import (type-only) |

**Exports:**
- Interfaces: `Fmi3BodyPort`, `Fmi3Coupling`
- Types: `Fmi3Axis`, `Fmi3Port`
- Functions: `stepFmi3World`

---

### `functions/src/fmi/description.ts` - description module

**Exports:**
- Interfaces: `FmiXmlNode`, `Fmi3Variable`, `Fmi3Description`, `Fmi3ExchangeDescription`
- Types: `Fmi3Type`
- Functions:

  ```text
  children, element, field, flag, outputOrder, valueCount, configureLayout, parseFmi3Description,
  parseFmi3, parseFmi3ModelExchangeDescription
  ```


---

### `functions/src/fmi/exchange-trees.ts` - Use the continuous PD law, before time discretization and impulse bounds.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `scale` | Import |
| `../multibody/loops` | `closureState, planetaryGeometry` | Import |
| `../multibody/dynamics` | `forwardDynamics` | Import |
| `../multibody/model` | `checkedRotation, Multibody, MultibodyDrive` | Import |
| `../multibody/spherical` | `sphericalError` | Import |
| `../scenario` | `LoadedScenario` | Import (type-only) |
| `./mechanisms` | `linkMarkers` | Import |

**Exports:**
- Functions: `exchangeTrees`

---

### `functions/src/fmi/exchange.ts` - exchange module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./fmi2` | `fmi2Accessors, Fmi2Component, Fmi2Description` | Import |
| `./description` | `configureLayout, Fmi3ExchangeDescription` | Import |
| `./instance` | `status, Fmi3Component, Fmi3Status` | Import |
| `./session` | `createSession, Fmi3Experiment` | Import |

**Exports:**
- Interfaces: `FmiEventUpdate`, `Fmi2ModelExchange`, `Fmi3ModelExchange`, `FmiExchangeSettings`
- Functions: `startFmi2ModelExchange`, `startFmi3ModelExchange`

---

### `functions/src/fmi/export-exchange.ts` - Export smooth, rigid bodies and reduced mechanisms for a host-owned FMI 3 integrator.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_TYPES, BodyHandle` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `directionToLocal, directionToWorld, bodyPose` | Import |
| `../collision/vector` | `cross, scale` | Import |
| `../dynamics/actions` | `applyForceAtPoint` | Import |
| `../dynamics/loads` | `applyTorque` | Import |
| `../dynamics/sample` | `loadSample, SAMPLE_LAYOUT` | Import |
| `../scenario` | `Scenario` | Import (type-only) |
| `../world/bodies` | `getBodyType, isBodyEnabled, getPosition, getRotation, getAngularVelocity, getLinearVelocity, setPosition, setRotation, setAngularVelocity, setLinearVelocity` | Import |
| `../world/handles` | `requireSlot` | Import |
| `./description` | `Fmi3ExchangeDescription, Fmi3Variable` | Import (type-only) |
| `./exchange` | `Fmi3ModelExchange` | Import (type-only) |
| `./export` | `prepareFmi3Export, xml, Fmi3ExportOptions` | Import |
| `./frames` | `fmiBodyFrame, chronoFmiFrameValues` | Import |
| `./exchange-trees` | `exchangeTrees` | Import |

**Exports:**
- Functions: `exportFmi3ModelExchange`

---

### `functions/src/fmi/export.ts` - Compile a rigid or reduced scenario to a reusable FMI 3 co-simulation model.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../multibody/checkpoint` | `snapshotMultibodyScenes, restoreMultibodyScenes` | Import |
| `../multibody/scenario` | `stepScenarioReduced` | Import |
| `./mechanisms` | `linkMarkers, LinkTarget` | Import |
| `../dynamics/actions` | `applyForceAtPoint` | Import |
| `../dynamics/loads` | `applyTorque` | Import |
| `../scenario` | `createScenario, LoadedScenario, Scenario` | Import |
| `../world/bodies` | `getBodyType, isBodyEnabled` | Import |
| `../world/snapshot` | `checksum, restore, snapshot` | Import |
| `../world/step` | `step` | Import |
| `./description` | `Fmi3Description, Fmi3Variable` | Import (type-only) |
| `./frames` | `fmiBodyFrame, chronoFmiFrameValues, chronoFmiVector, FmiMarker` | Import |
| `./instance` | `Fmi3Instance` | Import (type-only) |

**Exports:**
- Interfaces: `Fmi3ExportPort`, `Fmi3LinkPort`, `Fmi3ExportOptions`
- Functions: `xml`, `prepareFmi3Export`, `exportFmi3Scenario`

---

### `functions/src/fmi/fmi2.ts` - fmi2 module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./description` | `children, outputOrder, element, field, flag, Fmi3Description, FmiXmlNode` | Import |
| `./instance` | `status, Fmi3Component, Fmi3Status, FmiDerivative` | Import |
| `./session` | `createSession, Fmi3Experiment` | Import |

**Exports:**
- Interfaces: `Fmi2Description`, `Fmi2Component`, `Fmi2Instance`
- Types: `Fmi2Mode`
- Functions: `parseFmi2Description`, `fmi2Accessors`, `startFmi2`

---

### `functions/src/fmi/frames.ts` - frames module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionMultiply, quaternionNormalize` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `pointToWorld` | Import |
| `../dynamics/actions` | `velocityAtPoint` | Import |
| `../world/bodies` | `getAngularVelocity, getBodyType` | Import |
| `../world/mass-frame` | `originPose` | Import |
| `../world/planar` | `readWorldRotation, readWorldVector` | Import |
| `../world/targets` | `getKinematicMotion` | Import |
| `./session` | `Fmi3Session` | Import (type-only) |

**Exports:**
- Interfaces: `FmiMarker`, `FmiMovingFrame`
- Functions: `chronoFmiVector`, `chronoFmiQuaternion`, `fmiBodyFrame`, `chronoFmiFrameValues`, `readChronoFmiFrame`, `readChronoFmiMovingFrame`

---

### `functions/src/fmi/index.ts` - Package entry point for @danielsimonjr/physjs (re-exports 42 symbols)

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./instance` | `Fmi3Component, FmiDerivative, Fmi3Instance, Fmi3Status, Fmi3Step, Fmi3Values, Fmi3Value, Fmi3Array` | Re-export (type-only) |
| `./description` | `parseFmi3Description, parseFmi3ModelExchangeDescription, Fmi3ExchangeDescription, FmiXmlNode, Fmi3Description, Fmi3Variable, Fmi3Type` | Re-export |
| `./session` | `startFmi3, Fmi3Session, Fmi3Experiment, Fmi3Checkpoint` | Re-export |
| `./coupling` | `*` | Re-export |
| `./fmi2` | `parseFmi2Description, startFmi2, Fmi2Mode, Fmi2Description, Fmi2Component, Fmi2Instance` | Re-export |
| `./exchange` | `*` | Re-export |
| `./coupling` | `stepFmi3World` | Re-export |
| `./schedule` | `*` | Re-export |
| `./cosimulation` | `Fmi3CoSimulationSettings` | Re-export (type-only) |
| `./intermediate` | `fmi3IntermediateReferences, Fmi3IntermediateBinding, Fmi3IntermediatePoint, Fmi3IntermediateSample, Fmi3IntermediateResponse, Fmi3IntermediateUpdate` | Re-export |
| `./frames` | `*` | Re-export |
| `./export` | `exportFmi3Scenario, Fmi3ExportOptions, Fmi3ExportPort, Fmi3LinkPort` | Re-export |
| `./export-exchange` | `exportFmi3ModelExchange` | Re-export |

**Exports:**
- Re-exports:

  ```text
  Fmi3Component, FmiDerivative, Fmi3Instance, Fmi3Status, Fmi3Step, Fmi3Values, Fmi3Value, Fmi3Array,
  parseFmi3Description, parseFmi3ModelExchangeDescription, Fmi3ExchangeDescription, FmiXmlNode,
  Fmi3Description, Fmi3Variable, Fmi3Type, startFmi3, Fmi3Session, Fmi3Experiment, Fmi3Checkpoint,
  * from ./coupling, parseFmi2Description, startFmi2, Fmi2Mode, Fmi2Description, Fmi2Component,
  Fmi2Instance, * from ./exchange, stepFmiWorld, * from ./schedule, Fmi3CoSimulationSettings,
  fmi3IntermediateReferences, Fmi3IntermediateBinding, Fmi3IntermediatePoint, Fmi3IntermediateSample,
  Fmi3IntermediateResponse, Fmi3IntermediateUpdate, * from ./frames, exportFmi3Scenario,
  Fmi3ExportOptions, Fmi3ExportPort, Fmi3LinkPort, exportFmi3ModelExchange
  ```


---

### `functions/src/fmi/instance.ts` - instance module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./intermediate` | `Fmi3IntermediateBinding` | Import (type-only) |
| `./description` | `valueCount, Fmi3Variable` | Import |

**Exports:**
- Interfaces: `Fmi3Step`, `Fmi3Instance`, `Fmi3Component`
- Types: `Fmi3Status`, `FmiDerivative`, `Fmi3Value`, `Fmi3Array`, `Fmi3Values`
- Functions: `status`, `readValue`, `readArrayValue`, `setter`

---

### `functions/src/fmi/intermediate.ts` - intermediate module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./description` | `Fmi3Description, Fmi3Variable` | Import (type-only) |
| `./instance` | `readArrayValue, readValue, setter, Fmi3Instance, Fmi3Step, Fmi3Values` | Import |

**Exports:**
- Interfaces: `Fmi3IntermediatePoint`, `Fmi3IntermediateBinding`, `Fmi3IntermediateSample`, `Fmi3IntermediateResponse`
- Types: `Fmi3IntermediateUpdate`
- Functions: `fmi3IntermediateReferences`, `intermediateStep`

---

### `functions/src/fmi/mechanisms.ts` - mechanisms module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply, quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot` | Import |
| `../multibody/dynamics` | `columns, forwardKinematics, MultibodyFrame` | Import |
| `../scenario` | `LoadedScenario` | Import (type-only) |
| `../world/planar` | `readWorldRotation, readWorldVector` | Import |
| `./frames` | `FmiMarker, FmiMovingFrame` | Import (type-only) |

**Exports:**
- Interfaces: `LinkTarget`
- Functions: `linkMarkers`

---

### `functions/src/fmi/schedule.ts` - schedule module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./description` | `children, element, field, configureLayout, parseFmi3, FmiXmlNode, Fmi3Description` | Import |
| `./instance` | `Fmi3Component, Fmi3Values, Fmi3Value, Fmi3Status, status, readValue, readArrayValue` | Import |
| `./session` | `sessionAccess, Fmi3Checkpoint, Fmi3Experiment` | Import |

**Exports:**
- Interfaces: `Fmi3Clock`, `Fmi3ScheduleDescription`, `Fmi3Interval`, `Fmi3ScheduledExecution`, `Fmi3ScheduleSettings`, `Fmi3Trigger`, `Fmi3Activation`
- Types: `Fmi3ScheduledSession`
- Functions: `parseFmi3ScheduledExecutionDescription`, `startFmi3ScheduledExecution`

---

### `functions/src/fmi/sensitivities.ts` - sensitivities module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./description` | `valueCount, Fmi3Description, Fmi3Variable` | Import |
| `./instance` | `Fmi3Component` | Import (type-only) |

**Exports:**
- Functions: `sensitivities`

---

### `functions/src/fmi/session.ts` - session module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./sensitivities` | `sensitivities` | Import |
| `./cosimulation` | `coSimulationDriver, Fmi3CoSimulationSettings` | Import |
| `./description` | `configureLayout, Fmi3Description, Fmi3Variable` | Import |
| `./instance` | `readValue, readArrayValue, setter, status, Fmi3Instance, Fmi3Component, Fmi3Step, Fmi3Values, Fmi3Value` | Import |

**Exports:**
- Interfaces: `Fmi3Experiment`, `Fmi3Checkpoint`, `SessionDriver`
- Types: `Fmi3Session`
- Functions: `startFmi3`, `sessionAccess`, `createSession`

---

<a id="functions-joints-dependencies"></a>

## Functions/joints Dependencies

### `functions/src/joints/axes.ts` - axes module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionFromAxisAngle, quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointAxesMask, JointAxis, JointAxisControls, JointAxisMotor, JointRecord, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, AXES, cross, dot, length, scale, sub, unit, Vec` | Import |
| `../world/planar` | `readWorldVector` | Import |
| `../world/validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |
| `./coordinates` | `rotate, rotationError, twist, unwrap` | Import |

**Exports:**
- Functions: `checkedMask`, `checkAxis`, `checkedControls`, `secondary`, `axisGeometry`
- Constants: `linearAxes`, `angularAxes`

---

### `functions/src/joints/clutch-thermal.ts` - clutch-thermal module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ClutchRecord, ShaftGearboxRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../continuum/common` | `fields, scalar` | Import |
| `../world/bodies` | `getBodyType` | Import |
| `./shafts` | `activeClutch, shaftJoints` | Import |

**Exports:**
- Interfaces: `ClutchThermalOptions`, `ClutchThermalState`
- Functions:

  ```text
  compileThermal, capacityFactor, thermalState, packState, clutchSlip, exchangeHeat, heatedByRows,
  packCount, gearboxPack, coolDetachedClutches
  ```


---

### `functions/src/joints/clutch.ts` - clutch module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ClutchRecord, JointHandle, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./clutch-thermal` | `capacityFactor, compileThermal, thermalState, ClutchThermalOptions, ClutchThermalState` | Import |
| `../continuum/common` | `fields, scalar` | Import |
| `../world/validate` | `readValue` | Import |
| `./joints` | `getJointCoordinate` | Import |
| `./shafts` | `activeClutch, rotaryPort, shaftJoints, shaftPorts, wakeShafts` | Import |

**Exports:**
- Interfaces: `ClutchDescriptor`, `ClutchState`
- Types: `ClutchSettings`
- Functions:

  ```text
  compileClutch, adjustClutch, clutchBounds, clutchState, addClutch, removeClutch, setClutch,
  setTrackBrake, getClutchState
  ```


---

### `functions/src/joints/coordinates.ts` - coordinates module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionMultiply, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointRecord` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, dot, length, Vec` | Import |

**Exports:**
- Functions: `rotationError`, `twist`, `hingeAngle`, `unwrap`, `sphereCoordinates`, `wheelCoordinates`
- Constants: `rotate`

---

### `functions/src/joints/joints.ts` - Adding, removing and reading joints. A descriptor is checked against its

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionMultiply, quaternionNormalize, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JOINT_TYPES, JointAxesMask, BodyHandle, JointAxis, JointAxisMotor, JointDescriptor, JointHandle, JointRecord, JointTypeRecord, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `bodyPose, directionToLocal, pointToLocal, pointToWorld, directionToWorld` | Import |
| `../collision/vector` | `add, cross, dot, length, scale, sub, unit` | Import |
| `../dynamics/box-topology` | `editBoxConnection, removeBoxConnection` | Import |
| `../world/storage` | `readColumn` | Import |
| `./settings` | `param, stops, motor, servo, drives, angularLimits, frequency, sphericalDrive, sphericalLimits, steeringDrive, moverDrive, specialControls, vectorDrive, checkedSpringModel, checkedSpringJointSettings, checkedSpringSettings, cylindricalAngularStops, cylindricalAngularMotor, cylindricalAngularServo, cylindricalAngularSpring, cylindricalRotaryControls, JointSpring, MotorDrive, SphericalDrive, SphericalLimits, SteeringDrive` | Import |
| `./shaft-gearbox` | `removeShaftGearbox` | Import |
| `./shaft-engine` | `removeShaftEngine` | Import |
| `./torque-converter` | `removeTorqueConverter` | Import |
| `./clutch` | `removeClutch` | Import |
| `./planetary` | `removePlanetary` | Import |
| `./transmission` | `transmissionGeometry` | Import |
| `./coordinates` | `sphereCoordinates, wheelCoordinates, hingeAngle, rotationError` | Import |
| `./axes` | `angularAxes, axisGeometry, checkedControls, checkedMask, checkAxis, secondary` | Import |
| `../dynamics/sleep` | `wakeSlot` | Import |
| `../world/handles` | `requireSlot` | Import |
| `../world/planar` | `readWorldRotation, readWorldVector` | Import |
| `../world/validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |

**Exports:**
- Interfaces: `JointFrameEdit`, `JointSeparation`
- Functions:

  ```text
  addJoint, buildJointRecord, unlinkJoint, removeJoint, getJoint, updateHingeAngles, replaceJoint,
  isJointEnabled, setJointEnabled, setJointCollideConnected, setJointLockedAxes, setJointAxisMotor,
  setJointAxisLimits, getUniversalJointState, getJointAxisCoordinate, setJointMotor, setJointServo,
  setJointSpring, setMotorDrive, getTransmissionState, getJointCoordinate, setCylindricalAngularMotor,
  setCylindricalAngularLimits, setCylindricalAngularServo, setCylindricalAngularSpring,
  getCylindricalState, getScrewState, setMoverDrive, setPogoSpring, getPogoState, setSphericalDrive,
  setSphericalLimits, getSphericalAngles, setWheelSuspension, setWheelSteering,
  setWheelSteeringLimits, getWheelState, setJointFrames, getJointSeparation, setJointLimits,
  getJointReaction, removeBodyJoints, jointExcludes
  ```


---

### `functions/src/joints/mimic.ts` - mimic module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionFromAxisAngle, quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `rejectUnknownKeys, requireRecord` | Import |
| `../scenario` | `ScenarioJoint` | Import (type-only) |

**Exports:**
- Interfaces: `JointMimic`
- Types: `ResolvedMimic`
- Functions: `mimicGraph`, `bindMimics`

---

### `functions/src/joints/nsc-link.ts` - nsc-link module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointRecord` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `AXES, add, scale, dot, sub, cross, unit` | Import |
| `../dynamics/nsc` | `NscContactOptions, NscJointOptions` | Import (type-only) |
| `../dynamics/solver` | `pointRow, makeRow, SolverBody, Row` | Import |
| `./coordinates` | `rotate, rotationError` | Import |
| `./pin-bushing` | `alignment` | Import |

**Exports:**
- Functions: `nscJointRows`

---

### `functions/src/joints/pin-bushing.ts` - pin-bushing module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross, dot, length, scale, sub` | Import |
| `../dynamics/actions` | `velocityAtPoint` | Import |
| `../dynamics/solver` | `tangents` | Import |
| `../world/bodies` | `getAngularVelocity` | Import |

**Exports:**
- Functions: `alignment`, `pinRates`

---

### `functions/src/joints/planetary.ts` - A wheel's own bearing sees only its speed relative to the carrier.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointHandle, NumericInput, PlanetaryRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../world/validate` | `readValue` | Import |
| `../collision/vector` | `dot` | Import |
| `../continuum/common` | `fields, scalar, vector` | Import |
| `./shafts` | `rotaryPort, shaftPorts, shaftJoints, wakeShafts` | Import |
| `./joints` | `getJointCoordinate` | Import |

**Exports:**
- Interfaces: `PlanetaryMesh`, `PlanetaryMeshState`, `PlanetaryDescriptor`, `PlanetaryState`
- Functions: `compilePlanetary`, `planetaryBearingRows`, `planetaryMeshRows`, `toothDeflection`, `planetaryState`, `addPlanetary`, `removePlanetary`, `getPlanetaryState`

---

### `functions/src/joints/rows.ts` - Joint rows, built from the `JOINT_TYPES` modes: one builder per linear mode

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, JOINT_TYPES, JointAxesMask, BodyHandle, JointAxisMotor, SOLVER_DEFAULTS, AngularMode, JointRecord, JointHandle, JointTypeRecord, LinearMode, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./pin-bushing` | `alignment, pinRates` | Import |
| `./nsc-link` | `nscJointRows` | Import |
| `../dynamics/nsc` | `NscContactOptions` | Import (type-only) |
| `../dynamics/box-planar` | `orderedJoint, OrderedResponse, BoxDriveData` | Import |
| `../collision/pose` | `bodyPose, directionToWorld, pointToWorld` | Import |
| `./weld-pass` | `WeldPass, weldPass, WeldResponse` | Import |
| `../dynamics/partition` | `takesImpulse` | Import |
| `./shafts` | `activeClutch, shaftJoints, shaftDevices, shaftChannels, ShaftContributions, ShaftKind` | Import |
| `./planetary` | `planetaryMeshRows, planetaryBearingRows` | Import |
| `./shaft-gearbox` | `gearboxLoad, recordGearbox` | Import |
| `./shaft-engine` | `engineLoad, recordEngine` | Import |
| `./torque-converter` | `converterLoad` | Import |
| `./clutch-thermal` | `clutchSlip, exchangeHeat, heatedByRows` | Import |
| `./clutch` | `clutchBounds` | Import |
| `./transmission` | `transmissionGeometry` | Import |
| `./axes` | `angularAxes, axisGeometry, linearAxes` | Import |
| `./coordinates` | `rotate, rotationError, hingeAngle, sphereCoordinates, wheelCoordinates` | Import |
| `../collision/vector` | `add, cross, dot, length, neg, scale, sub, unit, AXES, Vec` | Import |
| `../world/handles` | `requireSlot` | Import |
| `./joints` | `getJointCoordinate, removeJoint` | Import |
| `../dynamics/sleep` | `wakeSlot` | Import |
| `../dynamics/solver` | `makeRow, applyImpulse, coupleAnchorRows, couplePlanarGuide, planarInverse, coupledRow, pointRow, rowSpeed, responds, tangents, JointRowBuilder, Row, SolverBody` | Import |

**Exports:**
- Functions: `prepareJointRows`, `applySpringLoads`
- Constants: `jointLinks`

---

### `functions/src/joints/settings.ts` - settings module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionNormalize` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointDescriptor, JointTypeRecord, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `unit` | Import |
| `../world/planar` | `readWorldVector` | Import |
| `../world/validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |

**Exports:**
- Types: `SphericalDrive`, `SphericalLimits`, `SteeringDrive`, `JointSpring`, `MotorDrive`
- Functions:

  ```text
  param, stops, motor, servo, vectorDrive, drives, angularLimits, frequency, sphericalDrive,
  sphericalLimits, steeringDrive, moverDrive, checkedSpringModel, springSettings,
  checkedSpringJointSettings, checkedSpringSettings, specialControls, cylindricalAngularStops,
  cylindricalAngularMotor, cylindricalAngularServo, cylindricalAngularSpring,
  cylindricalRotaryControls
  ```


---

### `functions/src/joints/shaft-engine.ts` - shaft-engine module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointHandle, NumericInput, ShaftEngineRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../continuum/common` | `fields, scalar, finite` | Import |
| `../world/validate` | `readValue` | Import |
| `./joints` | `getJointCoordinate` | Import |
| `./shafts` | `rotaryPort, shaftJoints, shaftPorts, wakeShafts` | Import |

**Exports:**
- Interfaces: `ShaftEngineDescriptor`
- Types: `ShaftEngineCommand`, `ShaftEngineGovernor`, `ShaftEngineState`
- Functions:

  ```text
  engineCommand, compileShaftEngine, adjustShaftEngine, engineLoad, recordEngine, engineState,
  addShaftEngine, setShaftEngine, removeShaftEngine, getShaftEngineState
  ```


---

### `functions/src/joints/shaft-gearbox.ts` - History is a single vector so every trial, checkpoint and rollback retains

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointHandle, NumericInput, ShaftGearboxRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../continuum/common` | `fields, finite, scalar` | Import |
| `../world/validate` | `readValue` | Import |
| `./clutch-thermal` | `capacityFactor, compileThermal, exchangeHeat, packState, gearboxPack, packCount, ClutchThermalOptions` | Import |
| `./joints` | `getJointCoordinate` | Import |
| `./shafts` | `rotaryPort, shaftJoints, shaftPorts, wakeShafts` | Import |

**Exports:**
- Interfaces: `ShaftGearboxDescriptor`
- Types: `ShaftGearSelector`, `ShaftGearboxState`
- Functions:

  ```text
  compileShaftGearbox, adjustGearbox, checkGearboxHistory, gearboxLoad, recordGearbox, gearboxState,
  addShaftGearbox, removeShaftGearbox, setShaftGearbox, getShaftGearboxState
  ```


---

### `functions/src/joints/shafts.ts` - shafts module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ClutchRecord, TorqueConverterRecord, ShaftEngineRecord, ShaftGearboxRecord, JointHandle, JointRecord, PlanetaryRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../continuum/common` | `fields` | Import |
| `../dynamics/sleep` | `wakeSlot` | Import |
| `../world/handles` | `requireSlot` | Import |
| `./joints` | `getJointCoordinate` | Import |

**Exports:**
- Types: `ShaftKind`, `ShaftContributions`
- Functions: `shaftPorts`, `rotaryPort`, `shaftJoints`, `activeClutch`, `resetBodyShafts`, `wakeShafts`
- Constants: `shaftChannels`

---

### `functions/src/joints/torque-converter.ts` - torque-converter module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointHandle, NumericInput, TorqueConverterRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../continuum/common` | `fields, finite, scalar, vector` | Import |
| `../world/validate` | `readValue` | Import |
| `./clutch-thermal` | `compileThermal, ClutchThermalOptions` | Import |
| `./joints` | `getJointCoordinate` | Import |
| `./shafts` | `rotaryPort, shaftJoints, shaftPorts, wakeShafts` | Import |

**Exports:**
- Interfaces: `TorqueConverterMap`, `TorqueConverterDescriptor`, `TorqueConverterFlow`, `TorqueConverterState`
- Functions: `checkOilHistory`, `evaluateTorqueConverter`, `compileTorqueConverter`, `converterLoad`, `converterState`, `addTorqueConverter`, `removeTorqueConverter`, `getTorqueConverterState`

---

### `functions/src/joints/transmission.ts` - transmission module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JointRecord` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, length, scale, sub, Vec` | Import |
| `./coordinates` | `rotate` | Import |

**Exports:**
- Interfaces: `ShaftMount`
- Functions: `transmissionGeometry`

---

### `functions/src/joints/weld-pass.ts` - Both reference versions reserve three colours for static endpoints and the

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../dynamics/partition` | `takesImpulse` | Import |
| `../dynamics/solver` | `applyImpulse, rowSpeed, JointResponse, Row` | Import |

**Exports:**
- Classes: `WeldPass`
- Interfaces: `WeldResponse`
- Functions: `weldComponent`
- Constants: `weldPass`

---

<a id="functions-multibody-dependencies"></a>

## Functions/multibody Dependencies

### `functions/src/multibody/acceleration.ts` - acceleration module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ContactManifold, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, length, scale, sub, Vec` | Import |
| `../world/handles` | `requireSlot` | Import |
| `./contact` | `ContactLink, ContactMechanism` | Import (type-only) |
| `./dynamics` | `columns, MultibodyFrame` | Import |
| `./model` | `Multibody` | Import (type-only) |
| `./loops` | `mimicGeometry, planetaryGeometry` | Import |
| `./step` | `moveCoordinates` | Import |

**Exports:**
- Functions: `sampleAcceleration`, `derivativeBounds`, `limitProbe`, `contactFraction`

---

### `functions/src/multibody/cable-pulley.ts` - cable-pulley module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, length, scale, sub, unit` | Import |
| `../continuum/common` | `scalar, vector` | Import |

**Exports:**
- Interfaces: `PulleyOptions`, `Wheel`, `PulleyArc`
- Functions: `pulley`, `cablePath`, `checkWrapStep`

---

### `functions/src/multibody/checkpoint.ts` - checkpoint module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ClutchRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../continuum/common` | `fields, scalar, finite` | Import |
| `../joints/torque-converter` | `checkOilHistory` | Import |
| `../joints/shaft-gearbox` | `checkGearboxHistory` | Import |
| `../joints/shaft-engine` | `engineCommand` | Import |
| `../joints/clutch` | `adjustClutch` | Import |
| `../world/bodies` | `getBodyType` | Import |
| `../world/create-world` | `createWorld` | Import |
| `../world/snapshot` | `encodeEnvelope, decodeEnvelope, snapshot, restore` | Import |
| `./model` | `driveParameters, sphereDrive, Multibody, MultibodyDrive, MultibodySphericalDrive` | Import |
| `./integration` | `validateMapping` | Import |
| `./scene-joints` | `sceneBinding, MultibodySceneJoint` | Import |
| `./scene-rows` | `sceneDrive` | Import |
| `./scene-shafts` | `shaftBinding, MultibodyShaftNetwork` | Import |
| `./scene` | `MultibodyScene` | Import (type-only) |

**Exports:**
- Interfaces: `MultibodyCheckpointOptions`
- Functions: `checkTopology`, `reducedCheckpoint`, `snapshotMultibodyScenes`, `restoreMultibodyScenes`

---

### `functions/src/multibody/contact.ts` - Combine the signed Jacobians on each mechanism before solving. Common

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, COMBINE_RULES, MATERIAL_FIELDS, SOLVER_DEFAULTS, BodyHandle, ColliderRecord, ContactManifold, MaterialFieldName, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `bodyPose, colliderPose, directionToWorld` | Import |
| `../collision/vector` | `add, cross, dot, neg, scale, sub, Vec` | Import |
| `../continuum/common` | `scalar` | Import |
| `../dynamics/sample` | `worldInverseInertia` | Import |
| `../dynamics/sleep` | `wakeSlot` | Import |
| `../dynamics/friction-cone` | `projectFrictionCone` | Import |
| `../dynamics/rolling` | `rollingBlock, rollingLength, pointResistance, seedResistance, sweepResistance, cacheResistance, totalResistance, RollingBlock` | Import |
| `../dynamics/solver` | `COMBINERS, rigidSweeps, SolverBatch, PairProjector, SolverBody, SolvedContact` | Import |
| `../world/events` | `queueContactReports` | Import |
| `../world/handles` | `requireSlot` | Import |
| `./dynamics` | `columns, MultibodyFrame` | Import |
| `./model` | `Multibody` | Import (type-only) |
| `./step` | `prepareMotion, MotionPhase` | Import (type-only) |
| `./warm-start` | `cacheLinkPoints, contactTangents, linkPatch, linkSeed` | Import |

**Exports:**
- Interfaces: `ContactMechanism`, `ContactLink`, `MultibodyContact`
- Functions: `wakeLinkContacts`, `solveLinkContacts`

---

### `functions/src/multibody/continuous.ts` - continuous module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderRecord, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/contact-simplex` | `sweepPass, SweepPass` | Import |
| `../collision/pose` | `colliderPose, makePose, pointToWorld` | Import |
| `../collision/rigid-sweep` | `rigidMotion, Motion` | Import |
| `../collision/vector` | `length, scale, sub` | Import |
| `../continuum/common` | `fields, finite, scalar` | Import |
| `../world/continuous` | `continuousSlices, firstImpact, ContinuousOptions` | Import |
| `./contact` | `MultibodyContact` | Import (type-only) |
| `./dynamics` | `forwardKinematics` | Import |
| `./model` | `Multibody` | Import (type-only) |
| `./scene` | `MultibodySceneEntry` | Import (type-only) |
| `./scene-shafts` | `shaftBinding, MultibodyShaftNetwork` | Import |
| `./step` | `reactions` | Import |
| `./scene-joints` | `sceneRule, MultibodySceneJoint` | Import |
| `./step` | `moveCoordinates` | Import |
| `./acceleration` | `sampleAcceleration, derivativeBounds` | Import |

**Exports:**
- Types: `MultibodyContinuousOptions`
- Functions: `linkImpact`, `continuousSceneStep`

---

### `functions/src/multibody/dynamics.ts` - dynamics module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `choFactor, choSolve, quaternionConjugate, quaternionFromAxisAngle, quaternionMultiply, quaternionNormalize, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `AXES, add, cross, dot, scale, sub` | Import |
| `../continuum/common` | `finite, vector, scalar` | Import |
| `../world/validate` | `readValue` | Import |
| `./loops` | `loopProjection, planetaryGeometry` | Import |
| `../joints/planetary` | `toothDeflection` | Import |
| `./model` | `checkedRotation, Multibody, MultibodyNode` | Import |

**Exports:**
- Interfaces: `MultibodyFrame`
- Functions:

  ```text
  jointValues, forwardKinematics, subtreeEfforts, inverseDynamics, columns, assembleMass,
  multibodyMassMatrix, multibodyJacobian, multibodyGeneralizedForce, forwardDynamics,
  applyMultibodyImpulse, multibodyEnergy
  ```


---

### `functions/src/multibody/ik.ts` - Right Jacobian inverse of the SO(3) logarithm. The local change of

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply, quaternionConjugate, quaternionLog, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, length, neg, scale, sub, Vec` | Import |
| `../continuum/common` | `fields, scalar, vector` | Import |
| `./model` | `checkedRotation, Multibody` | Import |
| `./dynamics` | `forwardKinematics, columns` | Import |
| `./step` | `moveCoordinates, solveBox` | Import |
| `./spherical` | `projectOrientation` | Import |
| `./loops` | `mimicGeometry, loopGeometry, planetaryGeometry` | Import |

**Exports:**
- Interfaces: `MultibodyTarget`, `InverseKinematicsOptions`, `InverseKinematicsResult`
- Functions: `inverseKinematics`

---

### `functions/src/multibody/index.ts` - Package entry point for @danielsimonjr/physjs (re-exports 75 symbols)

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./model` | `createMultibody, setMultibodyDrive, setMultibodyClutch, multibodyClutchState, multibodyTorqueConverterState, setMultibodyShaftEngine, multibodyShaftEngineState, setMultibodyShaftGearbox, multibodyShaftGearboxState, setMultibodySphericalDrive, MultibodySphericalDrive, Multibody, MultibodyBase, MultibodyLink, MultibodyLoop, MultibodyMimic, MultibodyClosure, MultibodyDescriptor, MultibodyDrive, MultibodyNode` | Re-export |
| `./dynamics` | `forwardKinematics, forwardDynamics, inverseDynamics, multibodyMassMatrix, multibodyEnergy, multibodyJacobian, multibodyGeneralizedForce, applyMultibodyImpulse, MultibodyFrame` | Re-export |
| `./step` | `stepMultibody` | Re-export |
| `./integration` | `multibodyFromUrdf, createUrdfMultibodyScene, setMultibodyTargets, multibodyContactFeedback` | Re-export |
| `./ik` | `inverseKinematics, MultibodyTarget, InverseKinematicsOptions, InverseKinematicsResult` | Re-export |
| `./scene` | `createMultibodyScene, stepMultibodyScene, stepMultibodyScenes, MultibodySceneContact, MultibodySceneEntry, MultibodyScenesOptions, MultibodyScene, MultibodySceneOptions` | Re-export |
| `./continuous` | `MultibodyContinuousOptions` | Re-export (type-only) |
| `./scene-cable` | `MultibodyCableGuide, MultibodyCableState` | Re-export (type-only) |
| `./contact` | `MultibodyContact` | Re-export (type-only) |
| `./loops` | `multibodyPlanetaryState, multibodyMimicState, multibodyLoopState, MultibodyLoopState` | Re-export |
| `./scene-joints` | `createMultibodySceneJoint, multibodySceneJointState, setMultibodySceneJointDrive, MultibodySceneJointState, MultibodySceneJoint, MultibodySceneJointDescriptor` | Re-export |
| `./model` | `MultibodyShaftDevices` | Re-export (type-only) |
| `./scene-shafts` | `createMultibodyShaftNetwork, multibodyShaftNetworkState, setMultibodyShaftClutch, setMultibodyShaftNetworkEngine, setMultibodyShaftNetworkGearbox, MultibodyShaftNetwork, MultibodyShaftNetworkState` | Re-export |
| `./checkpoint` | `snapshotMultibodyScenes, restoreMultibodyScenes, MultibodyCheckpointOptions` | Re-export |
| `./scenario` | `stepScenarioReduced, ScenarioReduced, LoadedReduced, ScenarioReducedStepOptions` | Re-export |

**Exports:**
- Re-exports:

  ```text
  createMultibody, setMultibodyDrive, setMultibodyClutch, multibodyClutchState,
  multibodyTorqueConverterState, setMultibodyShaftEngine, multibodyShaftEngineState,
  setMultibodyShaftGearbox, multibodyShaftGearboxState, setMultibodySphericalDrive,
  MultibodySphericalDrive, Multibody, MultibodyBase, MultibodyLink, MultibodyLoop, MultibodyMimic,
  MultibodyClosure, MultibodyDescriptor, MultibodyDrive, MultibodyNode, forwardKinematics,
  forwardDynamics, inverseDynamics, multibodyMassMatrix, multibodyEnergy, multibodyJacobian,
  multibodyGeneralizedForce, applyMultibodyImpulse, MultibodyFrame, stepMultibody, multibodyFromUrdf,
  createUrdfMultibodyScene, setMultibodyTargets, multibodyContactFeedback, inverseKinematics,
  MultibodyTarget, InverseKinematicsOptions, InverseKinematicsResult, createMultibodyScene,
  stepMultibodyScene, stepMultibodyScenes, MultibodySceneContact, MultibodySceneEntry,
  MultibodyScenesOptions, MultibodyScene, MultibodySceneOptions, MultibodyContinuousOptions,
  MultibodyCableGuide, MultibodyCableState, MultibodyContact, multibodyPlanetaryState,
  multibodyMimicState, multibodyLoopState, MultibodyLoopState, createMultibodySceneJoint,
  multibodySceneJointState, setMultibodySceneJointDrive, MultibodySceneJointState,
  MultibodySceneJoint, MultibodySceneJointDescriptor, MultibodyShaftDevices,
  createMultibodyShaftNetwork, multibodyShaftNetworkState, setMultibodyShaftClutch,
  setMultibodyShaftNetworkEngine, setMultibodyShaftNetworkGearbox, MultibodyShaftNetwork,
  MultibodyShaftNetworkState, snapshotMultibodyScenes, restoreMultibodyScenes,
  MultibodyCheckpointOptions, stepScenarioReduced, ScenarioReduced, LoadedReduced,
  ScenarioReducedStepOptions
  ```


---

### `functions/src/multibody/integration.ts` - integration module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionFromAxisAngle, quaternionMultiply, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `neg, sub` | Import |
| `../dynamics/solver` | `SolvedContact` | Import (type-only) |
| `../joints/mimic` | `mimicGraph` | Import |
| `../scenario` | `createScenario` | Import |
| `../urdf` | `UrdfRobot` | Import (type-only) |
| `../world/bodies` | `getBodyType` | Import |
| `../world/planar` | `isPlanar, PLANAR_VIEWS` | Import |
| `../world/targets` | `setKinematicTarget` | Import |
| `./dynamics` | `applyMultibodyImpulse, forwardKinematics, MultibodyFrame` | Import |
| `./model` | `createMultibody, Multibody, MultibodyLink` | Import |

**Exports:**
- Functions: `multibodyFromUrdf`, `createUrdfMultibodyScene`, `validateMapping`, `setMultibodyTargets`, `linkPoses`, `multibodyContactFeedback`

---

### `functions/src/multibody/loops.ts` - loops module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionRotate, svd` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `PlanetaryRecord` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../joints/planetary` | `planetaryState` | Import |
| `../collision/vector` | `AXES, add, cross, dot, length, scale, sub, Vec` | Import |
| `../continuum/common` | `finite, scalar` | Import |
| `./dynamics` | `columns, forwardKinematics, MultibodyFrame` | Import |
| `./model` | `Multibody, MultibodyClosure, MultibodyMimic` | Import (type-only) |

**Exports:**
- Interfaces: `MultibodyLoopState`, `ProjectionRow`
- Functions:

  ```text
  loopGeometry, multibodyLoopState, closureState, pseudoSolve, mimicGeometry, multibodyMimicState,
  planetaryGeometry, multibodyPlanetaryState, loopProjection
  ```


---

### `functions/src/multibody/model.ts` - model module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `JOINT_TYPES, JointTypeName, PlanetaryRecord, ClutchRecord, ShaftGearboxRecord, ShaftEngineRecord, TorqueConverterRecord, NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../joints/shaft-engine` | `compileShaftEngine, adjustShaftEngine, engineState, ShaftEngineDescriptor, ShaftEngineCommand` | Import |
| `../joints/shaft-gearbox` | `compileShaftGearbox, adjustGearbox, gearboxState, ShaftGearboxDescriptor, ShaftGearSelector` | Import |
| `../collision/vector` | `unit` | Import |
| `../continuum/common` | `fields, gravity, scalar, vector` | Import |
| `../world/validate` | `readValue` | Import |
| `../joints/clutch` | `compileClutch, adjustClutch, clutchState, ClutchDescriptor, ClutchSettings` | Import |
| `../joints/torque-converter` | `compileTorqueConverter, converterState, TorqueConverterDescriptor` | Import |
| `../joints/planetary` | `compilePlanetary, PlanetaryDescriptor` | Import |
| `../joints/mimic` | `mimicGraph, JointMimic` | Import |
| `./spherical` | `swingTwist` | Import |

**Exports:**
- Interfaces:

  ```text
  MultibodyDrive, MultibodySphericalDrive, MultibodyLink, MultibodyBase, MultibodyLoop,
  MultibodyClosure, MultibodyDescriptor, MultibodyNode, MultibodyMimic, Multibody
  ```

- Types: `MultibodyShaftDevices`
- Functions:

  ```text
  driveParameters, checkedRotation, sphereDrive, compileClosure, createMultibody, setMultibodyDrive,
  setMultibodySphericalDrive, setMultibodyClutch, multibodyClutchState, multibodyTorqueConverterState,
  setMultibodyShaftEngine, multibodyShaftEngineState, setMultibodyShaftGearbox,
  multibodyShaftGearboxState, compileShafts
  ```


---

### `functions/src/multibody/scenario.ts` - Runtime edits must not produce a packet that the authored topology cannot

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderDescriptor, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../continuum/common` | `fields` | Import |
| `../world/validate` | `requireRecord` | Import |
| `../scenario` | `LoadedScenario` | Import (type-only) |
| `./model` | `createMultibody, MultibodyDescriptor, MultibodyShaftDevices` | Import |
| `./scene` | `createMultibodyScene, stepMultibodyScenes, MultibodySceneEntry, MultibodyScenesOptions` | Import |
| `./scene-shafts` | `createMultibodyShaftNetwork, MultibodyShaftNetwork` | Import |
| `./scene-joints` | `createMultibodySceneJoint, MultibodySceneJointDescriptor, MultibodySceneJoint` | Import |
| `./cable-pulley` | `PulleyOptions` | Import (type-only) |
| `../world/snapshot` | `encodeEnvelope` | Import |
| `./checkpoint` | `checkTopology, reducedCheckpoint` | Import |

**Exports:**
- Interfaces: `ScenarioReduced`, `LoadedReduced`, `ScenarioReducedStepOptions`
- Functions: `buildReduced`, `stepScenarioReduced`, `scenarioReducedState`

---

### `functions/src/multibody/scene-cable.ts` - scene-cable module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, scale, sub` | Import |
| `../continuum/common` | `fields, finite, vector` | Import |
| `./dynamics` | `columns, forwardKinematics, MultibodyFrame` | Import |
| `./model` | `Multibody, MultibodyClosure` | Import (type-only) |
| `./scene` | `MultibodyScene` | Import (type-only) |
| `./cable-pulley` | `cablePath, checkWrapStep, pulley, PulleyOptions, PulleyArc` | Import |

**Exports:**
- Interfaces: `MultibodyCableState`
- Types: `MultibodyCableGuide`, `Cable`
- Functions: `bindCable`, `trialCable`, `cableGeometry`, `checkCableStep`, `cableJacobian`, `recordCable`, `cableState`

---

### `functions/src/multibody/scene-joints.ts` - Assign disjoint coordinate ranges to the trees in one connected component.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `PlanetaryRecord, ClutchRecord, TorqueConverterRecord, ShaftEngineRecord, ShaftGearboxRecord` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `cross` | Import |
| `../continuum/common` | `fields, finite` | Import |
| `./contact` | `ContactMechanism` | Import (type-only) |
| `./dynamics` | `forwardKinematics` | Import |
| `./scene-rows` | `compileRule, sceneDrive, sceneRows, sceneState, SceneRule, MultibodySceneJointState, MultibodySceneJointDescriptor` | Import |
| `./model` | `MultibodyDrive, Multibody, MultibodyNode, MultibodyMimic, MultibodyClosure` | Import (type-only) |
| `./scene-shafts` | `shaftTrial, MultibodyShaftNetwork` | Import |
| `./scene` | `MultibodyScene` | Import (type-only) |
| `./scene-cable` | `bindCable, trialCable, checkCableStep` | Import |
| `./step` | `prepareGroupMotion, MotionPart, MotionPhase` | Import |
| `./scene-rows` | `MultibodySceneJointDescriptor, MultibodySceneJointState` | Re-export (type-only) |

**Exports:**
- Interfaces: `MultibodySceneJoint`
- Functions: `createMultibodySceneJoint`, `sceneBinding`, `sceneRule`, `multibodySceneJointState`, `setMultibodySceneJointDrive`, `sceneGroups`
- Re-exports: `MultibodySceneJointDescriptor`, `MultibodySceneJointState`

---

### `functions/src/multibody/scene-rows.ts` - scene-rows module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionMultiply, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `AXES, add, cross, dot, length, scale, sub, unit, Vec` | Import |
| `../continuum/common` | `scalar, vector` | Import |
| `../dynamics/solver` | `tangents` | Import |
| `../joints/transmission` | `transmissionGeometry, ShaftMount` | Import |
| `../world/validate` | `readValue` | Import |
| `./dynamics` | `columns, MultibodyFrame` | Import |
| `./loops` | `MultibodyLoopState` | Import (type-only) |
| `./model` | `checkedRotation, compileClosure, driveParameters, Multibody, MultibodyClosure, MultibodyDrive, MultibodyLoop` | Import |
| `./spherical` | `rotationVector, swingTwist` | Import |
| `./step` | `SceneRows` | Import (type-only) |
| `./scene-cable` | `cableGeometry, cableJacobian, cableState, recordCable, Cable, MultibodyCableGuide, MultibodyCableState` | Import |

**Exports:**
- Interfaces: `MultibodySceneJointDescriptor`, `SceneRule`, `MultibodySceneJointState`
- Functions: `sceneDrive`, `compileRule`, `sceneState`, `sceneRows`

---

### `functions/src/multibody/scene-shafts.ts` - scene-shafts module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../continuum/common` | `fields` | Import |
| `../joints/planetary` | `planetaryState` | Import |
| `../joints/clutch` | `adjustClutch, clutchState, ClutchSettings` | Import |
| `../joints/shaft-engine` | `adjustShaftEngine, engineState, ShaftEngineCommand` | Import |
| `../joints/shaft-gearbox` | `adjustGearbox, gearboxState, ShaftGearSelector` | Import |
| `../joints/torque-converter` | `converterState` | Import |
| `./model` | `compileShafts, Multibody, MultibodyShaftDevices` | Import |
| `./scene` | `MultibodyScene` | Import (type-only) |
| `./step` | `prepareReactions, trialDevices` | Import |

**Exports:**
- Interfaces: `MultibodyShaftNetwork`
- Types: `MultibodyShaftNetworkState`
- Functions: `createMultibodyShaftNetwork`, `shaftBinding`, `setMultibodyShaftClutch`, `setMultibodyShaftNetworkEngine`, `setMultibodyShaftNetworkGearbox`, `multibodyShaftNetworkState`, `shaftTrial`

---

### `functions/src/multibody/scene.ts` - scene module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_TYPES, COLLISION_DEFAULTS, SOLVER_DEFAULTS, World, BodyHandle, ColliderDescriptor, NumericInput, ContactManifold` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/contact-simplex` | `SweepPass` | Import (type-only) |
| `../continuum/common` | `fields, scalar` | Import |
| `../wasm` | `scenePhases, RigidPhases` | Import |
| `../world/bodies` | `addBody, getBodyType, setPosition, setRotation` | Import |
| `../world/colliders` | `addColliders` | Import |
| `../world/snapshot` | `snapshot, restore` | Import |
| `../world/step` | `beginStep, step` | Import |
| `../dynamics/solver` | `solveRows, Row, SolverBatch` | Import |
| `../world/handles` | `requireSlot` | Import |
| `../dynamics/sleep` | `wakeSlot` | Import |
| `../joints/rows` | `jointLinks` | Import |
| `./contact` | `solveLinkContacts, wakeLinkContacts, MultibodyContact, ContactLink, ContactMechanism` | Import |
| `./continuous` | `continuousSceneStep, linkImpact, MultibodyContinuousOptions` | Import |
| `./dynamics` | `forwardKinematics, jointValues` | Import |
| `./integration` | `linkPoses, validateMapping` | Import |
| `./model` | `Multibody` | Import (type-only) |
| `./step` | `prepareCommit, trialState` | Import |
| `./scene-shafts` | `MultibodyShaftNetwork` | Import (type-only) |
| `./scene-joints` | `sceneGroups, MultibodySceneJoint` | Import |
| `./acceleration` | `contactFraction, limitProbe` | Import |

**Exports:**
- Interfaces: `MultibodyScene`, `MultibodySceneOptions`, `MultibodySceneEntry`, `MultibodyScenesOptions`, `MultibodySceneContact`
- Functions: `createMultibodyScene`, `stepMultibodyScene`, `stepMultibodyScenes`

---

### `functions/src/multibody/spherical.ts` - spherical module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionExp, quaternionFromAxisAngle, quaternionLog, quaternionMultiply, quaternionNormalize, quaternionRotate` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/vector` | `add, cross, dot, length, neg, scale, unit` | Import |
| `../joints/coordinates` | `twist` | Import |
| `./model` | `MultibodyNode` | Import (type-only) |

**Exports:**
- Functions: `advanceOrientation`, `rotationVector`, `swingTwist`, `projectOrientation`, `sphericalError`

---

### `functions/src/multibody/step.ts` - Minimize 1/2 x^T A x - b^T x over bounds containing zero. Start feasible, advance

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `choFactor, choSolve, quaternionExp, quaternionMultiply, quaternionNormalize` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../continuum/common` | `finite, scalar` | Import |
| `./dynamics` | `assembleMass, forwardKinematics, jointValues, subtreeEfforts, MultibodyFrame` | Import |
| `./model` | `checkedRotation, Multibody` | Import |
| `./spherical` | `advanceOrientation, projectOrientation, sphericalError, swingTwist` | Import |
| `../collision/vector` | `cross, dot, unit` | Import |
| `../dynamics/solver` | `tangents` | Import |
| `../joints/shafts` | `activeClutch` | Import |
| `../joints/shaft-gearbox` | `gearboxLoad, recordGearbox` | Import |
| `../joints/shaft-engine` | `engineLoad, recordEngine` | Import |
| `../joints/torque-converter` | `converterLoad` | Import |
| `../joints/clutch-thermal` | `clutchSlip, exchangeHeat` | Import |
| `../joints/clutch` | `clutchBounds` | Import |
| `../joints/planetary` | `planetaryMeshRows, planetaryBearingRows` | Import |
| `./loops` | `loopProjection, planetaryGeometry, mimicGeometry, pseudoSolve, ProjectionRow` | Import |

**Exports:**
- Interfaces: `SceneRows`, `MotionPart`
- Types: `MotionPhase`
- Functions:

  ```text
  solveBox, prepareMotion, prepareGroupMotion, moveCoordinates, stepMultibody, reactions,
  trialDevices, trialState, commitStep, prepareCommit, prepareReactions
  ```


---

### `functions/src/multibody/warm-start.ts` - warm-start module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `SOLVER_DEFAULTS, CachedImpulse, ContactManifold, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `bodyPose, pointToLocal` | Import |
| `../collision/vector` | `add, dot, scale, Vec` | Import |
| `../dynamics/solver` | `cachedFor, pairKey, tangents` | Import |
| `../dynamics/rolling` | `cacheResistance, RollingBlock` | Import |
| `../world/handles` | `requireSlot` | Import |

**Exports:**
- Functions: `contactTangents`, `linkPatch`, `linkSeed`, `cacheLinkPoints`

---

<a id="functions-ros2-dependencies"></a>

## Functions/ros2 Dependencies

### `functions/src/ros2/bridge.ts` - Attach before the first serverInfo frame. Use a dedicated application-owned socket.

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./services` | `cdr, uint32, createServiceClient, Ros2Service` | Import |
| `./services` | `Ros2Service` | Re-export (type-only) |
| `./mcap` | `ros2Definition, validateRos2Topic, Ros2Record` | Import |
| `./messages` | `Ros2Type` | Import (type-only) |

**Exports:**
- Interfaces: `Ros2Socket`, `Ros2Topic`, `Ros2Delivery`, `Ros2BridgeOptions`
- Functions: `createRos2Bridge`
- Constants: `ROS2_BRIDGE_PROTOCOLS`
- Re-exports: `Ros2Service`

---

### `functions/src/ros2/chrono.ts` - Chrono 10 ChROSBodyHandler conventions. Pose and linear quantities use world axes.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../hydraulics` | `HydraulicMotion, HydraulicState` | Import (type-only) |
| `../vehicle` | `VehicleInput` | Import (type-only) |
| `../collision/pose` | `bodyPose, directionToLocal` | Import |
| `../world/bodies` | `getLinearVelocity, getAngularVelocity` | Import |
| `./encoding` | `encode, stamped, vector, writePose` | Import |
| `./writer` | `Writer` | Import (type-only) |
| `./services` | `cdr` | Import |

**Exports:**
- Interfaces: `Ros2BodyAcceleration`, `Ros2DriverInputs`
- Functions: `ros2BodyState`, `ros2ActuatorState`, `ros2CraneState`, `ros2DriverInputs`, `readRos2DriverInputs`, `ros2VehicleInput`

---

### `functions/src/ros2/encoding.ts` - encoding module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `Pose` | Import (type-only) |
| `./messages` | `Ros2Message, Ros2Type` | Import (type-only) |
| `./writer` | `Writer` | Import |

**Exports:**
- Functions: `encode`, `frame`, `stamped`, `vector`, `writePose`

---

### `functions/src/ros2/lifecycle.ts` - lifecycle module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./writer` | `Writer` | Import |
| `./services` | `cdr` | Import |

**Exports:**
- Functions: `ros2GetState`, `ros2ChangeState`, `readRos2State`, `readRos2ChangeState`

---

### `functions/src/ros2/mcap.ts` - mcap module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../acquisition` | `SensorPacket` | Import (type-only) |
| `./messages` | `ros2DepthImage, ros2Imu, ros2Lidar, ros2MagneticField, ros2NavSatFix, ros2Radar, Ros2Message, Ros2Type` | Import |
| `./writer` | `Writer` | Import |

**Exports:**
- Interfaces: `Ros2Record`
- Functions: `ros2Definition`, `validateRos2Topic`, `ros2SensorRecord`, `encodeRos2Mcap`

---

### `functions/src/ros2/messages.ts` - messages module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../instruments` | `DepthFrame, ImuSample, LidarReturn, RadarReturn, ScanFrame` | Import (type-only) |
| `../collision/pose` | `bodyPose, directionToLocal` | Import |
| `../world/bodies` | `getLinearVelocity, getAngularVelocity` | Import |
| `./writer` | `Writer` | Import (type-only) |
| `./encoding` | `encode, frame, stamped, vector, writePose` | Import |

**Exports:**
- Interfaces: `Ros2Message`, `Ros2Transform`, `Ros2JointSample`
- Types: `Ros2Type`
- Functions:

  ```text
  ros2Clock, ros2Imu, ros2MagneticField, ros2NavSatFix, ros2DepthImage, ros2Lidar, ros2Radar,
  ros2Transforms, ros2Odometry, ros2JointState, ros2Twist, readRos2Twist
  ```


---

### `functions/src/ros2/rover-drive.ts` - rover-drive module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../dynamics/pending-loads` | `PendingLoads` | Import |
| `../joints/joints` | `getJointCoordinate, getJoint` | Import |
| `../urdf` | `UrdfRobot` | Import (type-only) |
| `../urdf-motor` | `prepareUrdfMotor, UrdfMotorCommand` | Import |
| `./rover` | `readRos2RassorDriver, readRos2ViperControl` | Import |

**Exports:**
- Interfaces: `Ros2RassorJoints`, `Ros2ViperJoints`, `Ros2ViperState`
- Functions: `ros2ViperState`, `ros2ViperTorques`, `applyRos2RassorDriver`, `applyRos2ViperDriver`

---

### `functions/src/ros2/rover.ts` - rover module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./encoding` | `encode, vector, writePose` | Import |
| `./services` | `cdr` | Import |
| `./writer` | `Writer` | Import |
| `../collision/pose` | `bodyPose, directionToLocal` | Import |
| `../world/bodies` | `getLinearVelocity, getAngularVelocity` | Import |
| `./chrono` | `Ros2BodyAcceleration` | Import (type-only) |

**Exports:**
- Interfaces: `Ros2ViperDriver`, `Ros2ViperControl`, `Ros2RoverSpeed`, `Ros2RassorDriver`
- Functions: `ros2ViperDriver`, `ros2ViperControl`, `ros2RassorDriver`, `ros2RoverState`, `readRos2ViperDriver`, `readRos2ViperControl`, `readRos2RassorDriver`

---

### `functions/src/ros2/services.ts` - services module

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./mcap` | `validateRos2Topic` | Import |

**Exports:**
- Interfaces: `Ros2Service`
- Functions: `uint32`, `cdr`, `createServiceClient`

---

### `functions/src/ros2/velocity.ts` - velocity module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `bodyPose, directionToWorld` | Import |
| `../world/bodies` | `getBodyType, setLinearVelocity, setAngularVelocity` | Import |
| `./messages` | `readRos2Twist` | Import |

**Exports:**
- Interfaces: `Ros2VelocityOptions`
- Functions: `createRos2VelocityController`

---

### `functions/src/ros2/writer.ts` - writer module

**Exports:**
- Classes: `Writer`

---

<a id="functions-world-dependencies"></a>

## Functions/world Dependencies

### `functions/src/world/bodies.ts` - Adding, removing and reading bodies. Descriptor checks, defaults and the

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionMultiply, quaternionNormalize` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, BODY_TYPES, BodyDescriptor, BodyFieldName, BodyFieldRecord, BodyHandle, BodyTypeName, BodyTypeRecord, DescriptorFieldName, NumericInput, NumericOutput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../dynamics/box-topology` | `reconnectBoxJoints` | Import |
| `./mobility` | `constrainVelocity` | Import |
| `./inertia` | `resolveInertia` | Import |
| `../dynamics/sleep` | `wakeSlot` | Import |
| `../joints/shafts` | `resetBodyShafts` | Import |
| `../joints/joints` | `removeBodyJoints` | Import |
| `./voxels` | `detachVoxelNeighbors` | Import |
| `./colliders` | `refreshBodyCollisions, removeBodyColliders` | Import |
| `../collision/query-bvh` | `markQueryBodyDirty` | Import |
| `./handles` | `packHandle, requireSlot, slotOf` | Import |
| `./storage` | `FIELD_NAMES, allocateSlot, readColumn, releaseSlot, writeColumn` | Import |
| `./planar` | `isPlanar, PLANAR_VIEWS, readWorldValue` | Import |
| `./validate` | `rejectUnknownKeys, requireRecord` | Import |

**Exports:**
- Interfaces: `FieldGetter`
- Types: `FieldSetter`
- Functions:

  ```text
  refreshDerived, writeMassProperties, addBody, isBodyEnabled, setBodyEnabled, changeBodyEnabled,
  removeBody, hasBody, bodyCount, getBodyType, getMass
  ```

- Constants: `getPosition`, `getRotation`, `getLinearVelocity`, `getAngularVelocity`, `setPosition`, `setRotation`, `setLinearVelocity`, `setAngularVelocity`

---

### `functions/src/world/body-solver.ts` - body-solver module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `SOLVER_DEFAULTS, BodyHandle, BodySolverOptions, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../dynamics/sleep` | `wakeSlot` | Import |
| `./bodies` | `getBodyType` | Import |
| `./colliders` | `clearContactImpulses` | Import |
| `./handles` | `requireSlot` | Import |
| `./validate` | `rejectUnknownKeys, requireRecord` | Import |

**Exports:**
- Functions: `getBodySolverOptions`, `setBodySolverOptions`

---

### `functions/src/world/box-frame.ts` - box-frame module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `CachedImpulse, BodyHandle, JointHandle, ContactManifold, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `bodyPose, directionToLocal, pointToWorld` | Import |
| `../collision/vector` | `add, dot, sub, Vec` | Import |
| `../dynamics/box-settings` | `framedResponse, boxSubsteps, isOrdered, pendingTorque` | Import |
| `../dynamics/box-planar` | `BoxDriveData` | Import (type-only) |
| `../box-inertia` | `currentBoxInertia` | Import |
| `../dynamics/sleep` | `updateSleep` | Import |
| `../joints/rows` | `jointLinks` | Import |
| `../dynamics/solver` | `normalizedRotation, cachedConstraintInertia, retainedContactAnchor, retainedContactPatch, ContactMaterial, SolverBatch, StepHooks, SolvedContact, StepProfile` | Import |
| `./handles` | `requireSlot` | Import |
| `./island-step` | `targetsAt` | Import |
| `./targets` | `startTargets` | Import |
| `./events` | `queueContactReports` | Import |

**Exports:**
- Classes: `BoxFrame`

---

### `functions/src/world/chains.ts` - chains module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, MATERIAL_FIELDS, BodyHandle, ChainCornerPolicy, ChainHandle, ChainRecord, ColliderHandle, MaterialFieldName, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/dynamic-tree` | `createDynamicTree` | Import |
| `../collision/terrain` | `chain2d, SurfaceOptions` | Import |
| `./colliders` | `commitChainSegments, getCollider, readMaterial, setColliderMaterial` | Import |
| `./handles` | `requireSlot` | Import |
| `./validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |

**Exports:**
- Interfaces: `AttachedChainOptions`, `ChainTopology`
- Types: `ChainMaterial`
- Functions:

  ```text
  getChain, hasChain, getParentChain, getChainSegments, getBodyChains, addChain, setChainVertices,
  spliceChainVertices, getChainMaterial, setChainMaterial, removeChain
  ```


---

### `functions/src/world/collider-mass.ts` - collider-mass module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionNormalize, quaternionToRotationMatrix, rotateTensor` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ColliderMassProperties, ShapeDescriptor, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./planar` | `readWorldVector` | Import |
| `./validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |

**Exports:**
- Functions: `planarTriangle`, `firstVertexMass`, `readMassOverride`, `fixedTensor`

---

### `functions/src/world/colliders.ts` - Colliders: a shape plus a density, attached to a body. A dynamic body's mass

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `massProperties, eigSym3, mat3ToQuat, quaternionMultiply, quaternionRotate, parallelAxis, quaternionConjugate, quaternionNormalize, quaternionToRotationMatrix, rotateTensor, MassPropertyShape` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, BODY_TYPES, InteractionGroups, COMBINE_RULES, MaterialRules, NumericInput, MATERIAL_FIELDS, SHAPES, MaterialFieldName, BodyHandle, ChainHandle, HeightfieldHandle, ColliderDescriptor, ColliderMassProperties, ContactEventThresholds, ColliderHandle, ColliderRecord, VoxelBlock, ShapeDescriptor, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/half-space` | `isHalfSpace` | Import |
| `../collision/triangle-edges` | `invalidateTriangleEdges, TriangleEdgePass` | Import |
| `../collision/query-bvh` | `markQueryBodyDirty, markQueryColliderDirty` | Import |
| `../collision/pocket` | `trackPair` | Import |
| `../collision/interaction` | `acceptsBodyTypes, checkedMask` | Import |
| `../collision/chain` | `chainSettings` | Import |
| `../collision/surface-contact` | `contactFaces, acceptSurfaceContact` | Import |
| `../collision/skin` | `pairSkin, skinRoundoff` | Import |
| `../collision/broadphase` | `contactAabb, groupsMatch, treeMask` | Import |
| `../collision/dynamic-tree` | `createDynamicTree` | Import |
| `../collision/narrowphase` | `proximity` | Import |
| `../collision/pose` | `colliderPose, pointToLocal` | Import |
| `../collision/proxy` | `shapeProxy` | Import |
| `../dynamics/box-topology` | `dropBoxProxies` | Import |
| `../joints/joints` | `jointExcludes` | Import |
| `../collision/round` | `roundMass` | Import |
| `../collision/rounded-mass` | `roundedCoreMass, roundedMass` | Import |
| `../collision/shapes` | `validateShape` | Import |
| `./collider-mass` | `firstVertexMass, planarTriangle, fixedTensor, readMassOverride` | Import |
| `./mass-frame` | `authoredPlacement, inMassFrame, stageMassFrame, originPose` | Import |
| `./bodies` | `refreshDerived, writeMassProperties` | Import |
| `./handles` | `requireSlot` | Import |
| `./validate` | `readParam, readValue, rejectUnknownKeys, requireRecord` | Import |
| `./planar` | `PLANAR_VIEWS, readWorldRotation, readWorldVector` | Import |
| `../dynamics/sleep` | `wakeBody` | Import |
| `../collision/vector` | `length, add, sub` | Import |

**Exports:**
- Interfaces: `PrincipalCompound`, `MassUpdateOptions`, `ColliderPoseEdit`
- Types: `ColliderShapeEdit`
- Functions:

  ```text
  copyShape, setColliderEventThresholds, groups, principalCompound, addColliders, addCollider,
  removeColliders, removeCollider, getColliderContactSkin, setColliderContactSkin, setColliderEnabled,
  setSensor, setActiveCollisionTypes, setActiveHooks, setActiveEvents, setCollisionGroups,
  setSolverGroups, getCollider, removeBodyColliders, requireWorldShape, setAdditionalMass,
  getAdditionalMass, recomputeMass, applyMassFromShapes, setMaterialRules, setSurfaceVelocity,
  setColliderMaterial, readMaterial, setDensity, setColliderMass, setColliderShapes,
  reframeBoxColliders, clearBodyImpulses, clearContactImpulses, refreshBodyCollisions,
  getColliderPose, setColliderPoses, setColliderShape, commitChainSegments, commitHeightfieldParts,
  validateVoxelTemplate, commitVoxelBoxes, reframeBodyForMass
  ```


---

### `functions/src/world/continuous.ts` - CCD strategy:

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionLog, quaternionMultiply, quaternionExp` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_TYPES, COLLISION_DEFAULTS, SOLVER_DEFAULTS, BodyHandle, SolverFlags, ColliderHandle, ColliderRecord, ContactManifold, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/hull` | `hullInnerRadius` | Import |
| `../collision/half-space` | `isHalfSpace` | Import |
| `../collision/dynamic-tree` | `createDynamicTree` | Import |
| `../collision/broadphase` | `groupsMatch, aabbOverlap, treeMask` | Import |
| `./targets` | `targetRotationAt` | Import |
| `../collision/pose` | `bodyPose, colliderPose, makePose, pointToWorld, Pose` | Import |
| `../collision/contacts` | `colliderProxy` | Import |
| `../collision/proxy` | `shapeProxy` | Import |
| `../collision/vector` | `add, length, scale, sub, neg, cross` | Import |
| `../collision/pocket` | `trackPair` | Import |
| `../collision/voxel-contact` | `hasVoxelLinks` | Import |
| `../collision/surface-contact` | `contactFaces, acceptSurfaceContact` | Import |
| `../collision/triangle-edges` | `TriangleEdgePass` | Import (type-only) |
| `../collision/skin` | `contactPadding, pairSkin` | Import |
| `../collision/narrowphase` | `proximity, Proximity` | Import |
| `../collision/contact-simplex` | `sweepPass, SweepPass, ContactSimplexCache` | Import |
| `../collision/sweep` | `sweep` | Import |
| `../collision/rigid-sweep` | `rigidMotion, motionBounds, rigidSweep, sample, Motion` | Import |
| `../dynamics/solver` | `pairKey, recoveryPeriod` | Import |
| `../dynamics/sample` | `worldInverseInertia` | Import |
| `../dynamics/integrators` | `positionModel` | Import |
| `../collision/interaction` | `acceptsBodyTypes, filterPair, wantsTransitions, PairHooks` | Import |
| `../joints/joints` | `jointExcludes` | Import |
| `../box-continuous` | `deferredSweeps` | Import |
| `./events` | `emit` | Import |
| `./handles` | `requireSlot, activeCollider` | Import |
| `./step` | `step` | Import |
| `./snapshot` | `restore, snapshot` | Import |

**Exports:**
- Interfaces: `ContinuousImpact`, `ContinuousOptions`
- Functions: `continuousImpact`, `firstImpact`, `stepContinuous`, `stepSelected`, `continuousSlices`

---

### `functions/src/world/create-world.ts` - Creates an empty world.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `gravity` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `INTEGRATOR_CATALOG, SOLVER_DEFAULTS, SUPPORTED_DIMS, WORLD_DEFAULTS, World, WorldOptions` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./handles` | `MAX_BODIES` | Import |
| `./storage` | `createBodyStore` | Import |
| `./planar` | `PLANAR_VIEWS` | Import |
| `./validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |

**Exports:**
- Functions: `resolveSolverOptions`, `createWorld`

---

### `functions/src/world/events.ts` - The event queue. `step` queues `EVENT_TYPES` events in the world; the caller

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `ContactManifold, PhysicsEvent, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/interaction` | `forceThreshold, wantsTransitions` | Import |
| `../dynamics/solver` | `pairKey` | Import |
| `./handles` | `activeCollider` | Import |

**Exports:**
- Functions: `emit`, `drainEvents`, `updateTouching`, `queueContactReports`

---

### `functions/src/world/handles.ts` - Generation-tagged body handles. A handle packs a slot index and the slot's

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, BodyStore, ColliderRecord, World` |

**Exports:**
- Functions: `packHandle`, `slotOf`, `requireSlot`, `disabledSlot`, `activeCollider`
- Constants: `MAX_BODIES`, `GENERATION_LIMIT`

---

### `functions/src/world/heightfields.ts` - Live editable 2D and 3D heightfields attached to a body.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `COLLISION_DEFAULTS, MATERIAL_FIELDS, BodyHandle, ColliderDescriptor, ColliderHandle, HeightfieldHandle, HeightfieldMaterial, HeightfieldRecord, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/chain` | `checkCornerPolicy` | Import |
| `../collision/shapes` | `validateShape` | Import |
| `../collision/terrain` | `Heightfield2dOptions, HeightfieldOptions, SurfaceOptions, TerrainMaterial` | Import (type-only) |
| `./colliders` | `commitHeightfieldParts, getCollider, readMaterial, setColliderMaterial` | Import |
| `./handles` | `requireSlot` | Import |
| `./validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |

**Exports:**
- Functions:

  ```text
  addHeightfield, setHeightfieldHeights, setHeightfieldHoles, setHeightfieldMaterial, getHeightfield,
  hasHeightfield, getHeightfieldColliders, getParentHeightfield, getBodyHeightfields,
  removeHeightfield
  ```


---

### `functions/src/world/inertia.ts` - Validation and principal-axis diagonalization for manual mass and full 3x3

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `eigSym3, mat3ToQuat, quaternionNormalize` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `NumericInput, World` |

**Exports:**
- Interfaces: `ResolvedInertia`
- Types: `SingularInertiaPolicy`
- Functions: `readManualMass`, `resolveInertia`

---

### `functions/src/world/island-step.ts` - island-step module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, BODY_TYPES, SOLVER_DEFAULTS, BodyHandle, ContactManifold, PhysicsEvent, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/contacts` | `planContacts` | Import |
| `./targets` | `targetRotationAt` | Import |
| `../collision/pose` | `bodyPose` | Import |
| `../collision/vector` | `add, scale, sub` | Import |
| `../dynamics/solver` | `pairKey, ContactMaterial, SolvedContact, StepHooks, StepProfile` | Import |
| `../dynamics/sleep` | `updateSleep` | Import |
| `../joints/rows` | `jointLinks` | Import |
| `./handles` | `packHandle` | Import |
| `./storage` | `FIELD_NAMES` | Import |

**Exports:**
- Functions: `hasIslandSubsteps`, `targetsAt`, `integrateIslands`

---

### `functions/src/world/mass-frame.ts` - For a change of basis A' = A P, B' = B Q, the relative rest rotation

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionMultiply, quaternionNormalize, quaternionRotate` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, ColliderDescriptor, ColliderHandle, ColliderRecord, JointRecord, NumericInput, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/pose` | `bodyPose, makePose, Pose` | Import |
| `../collision/vector` | `add, cross, sub, Vec` | Import |
| `../dynamics/sleep` | `wakeSlot` | Import |
| `./handles` | `requireSlot` | Import |
| `./planar` | `PLANAR_VIEWS, readWorldRotation, readWorldVector` | Import |
| `./storage` | `writeColumn` | Import |
| `../collision/query-bvh` | `markQueryBodyDirty` | Import |

**Exports:**
- Functions:

  ```text
  getBodyMassFrame, originPose, getBodyOriginPose, targetOrigin, solverPose, setBodyOriginPose,
  getColliderPlacement, authoredPlacement, inMassFrame, stageMassFrame
  ```


---

### `functions/src/world/mobility.ts` - Override collider-derived mass and inertia until the next mass-bearing collider edit.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_TYPES, BODY_FIELDS, SOLVER_DEFAULTS, BodyHandle, BodyTypeName, NumericInput, SolverState, World, WorldOptions` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/broadphase` | `resetBroadphaseTree` | Import |
| `./create-world` | `resolveSolverOptions` | Import |
| `./events` | `emit` | Import |
| `./bodies` | `getBodyType, refreshDerived, writeMassProperties` | Import |
| `./colliders` | `clearBodyImpulses, recomputeMass, reframeBodyForMass` | Import |
| `./inertia` | `readManualMass, resolveInertia, SingularInertiaPolicy` | Import |
| `./handles` | `packHandle, requireSlot` | Import |
| `./planar` | `readWorldVector` | Import |
| `./validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |
| `../dynamics/sleep` | `wakeSlot` | Import |
| `../collision/query-bvh` | `markQueryBodyDirty` | Import |

**Exports:**
- Interfaces: `AxisLocks`, `MassPropertiesOptions`
- Functions:

  ```text
  setAxisLocks, installAxisLocks, getAxisLocks, constrainVelocity, projectLockedVelocity, setGravity,
  sleepBody, setBodyType, setMassProperties, setDamping, setGravityScale, getWorldSolverOptions,
  setWorldSolverOptions, locksAt
  ```


---

### `functions/src/world/observations.ts` - observations module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BodyHandle, CachedImpulse, ColliderHandle, PhysicsEvent, TouchingPair, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/broadphase` | `eligiblePair, groupsMatch, contactAabb, aabbOverlap` | Import |
| `../collision/interaction` | `acceptsBodyTypes` | Import |
| `../collision/contacts` | `planContacts` | Import |
| `../dynamics/actions` | `bodyHandles` | Import |
| `../dynamics/sleep` | `isSleeping` | Import |
| `../dynamics/solver` | `SolvedContact, StepHooks` | Import (type-only) |
| `./bodies` | `getBodyType, getPosition, getRotation` | Import |
| `./handles` | `activeCollider, requireSlot` | Import |
| `./step` | `step` | Import |

**Exports:**
- Interfaces: `BodyMoveEvent`, `RigidStepReport`, `ActiveContact`, `BodySensorOverlap`
- Functions: `stepWithReports`, `getBodyContacts`, `getColliderContacts`, `getSensorOverlaps`, `getBodySensorOverlaps`, `querySensorOverlaps`

---

### `functions/src/world/parallel.ts` - parallel module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/jobs` | `solveCollisionJob, readCollisionResult, CollisionJob` | Import |
| `../dynamics/box-settings` | `boxSubsteps` | Import |
| `./step` | `beginBoxFrame, beginStep, beginDetection, beginIslandStep` | Import |
| `./island-step` | `hasIslandSubsteps` | Import |
| `./snapshot` | `snapshot` | Import |
| `../wasm` | `createWasmPhases` | Import |
| `../dynamics/solver` | `solveRows, StepHooks` | Import |
| `../dynamics/islands` | `applyIslandResult, solveIslandJob, distribute, partition, IslandJob, IslandResult` | Import |

**Exports:**
- Interfaces: `ParallelOptions`, `SolverReport`
- Types: `PhysicsJob`, `PhysicsResult`, `SolverWorker`
- Functions: `runPhysicsJob`, `createParallelStepper`

---

### `functions/src/world/planar.ts` - 2-D worlds on the 3-D engine. A `dims: 2` world is the plane z = 0 of the

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionFromAxisAngle, quaternionLog` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, BodyFieldName, NumericInput, PlanarView, ValueRule, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./handles` | `disabledSlot` | Import |
| `./validate` | `readValue, ValueSchema` | Import |

**Exports:**
- Interfaces: `PlanarViewFns`
- Functions: `readWorldValue`, `flattenBodies`
- Constants: `PLANAR_VIEWS`, `isPlanar`, `readWorldVector`, `readWorldRotation`

---

### `functions/src/world/snapshot.ts` - `snapshot`, `restore` and `checksum`. A snapshot is the whole world, encoded

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/roller-patch` | `validateRollerPatches` | Import |
| `../collision/query-bvh` | `resetQueryBvh` | Import |

**Exports:**
- Functions: `snapshot`, `restore`, `checksum`, `encodeEnvelope`, `decodeEnvelope`
- Constants: `SNAPSHOT_FORMAT`

---

### `functions/src/world/step.ts` - `step`: one time step. The integrator's velocity phase applies gravity,

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, BODY_TYPES, MATERIAL_FIELDS, MaterialFieldName, ContactManifold, SOLVER_DEFAULTS, VALUE_RULES, BodyTypeRecord, BodyHandle, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./island-step` | `hasIslandSubsteps, integrateIslands` | Import |
| `./handles` | `disabledSlot, packHandle` | Import |
| `../collision/broadphase` | `groupsMatch` | Import |
| `../dynamics/islands` | `partition` | Import |
| `./box-frame` | `BoxFrame` | Import |
| `../dynamics/box-spatial` | `orderSpatial, spatialGyro` | Import |
| `../dynamics/box-planar` | `OrderedGraph, validatePlanar` | Import |
| `../dynamics/box-settings` | `boxSubsteps, currentFrame, isOrdered, projectAfterSolve, validateSpatial` | Import |
| `../dynamics/contact-response` | `validateResponse` | Import |
| `../dynamics/nsc` | `prepareNsc, validateNsc` | Import |
| `../collision/contacts` | `planContacts` | Import |
| `../dynamics/integrators` | `dampVelocities, INTEGRATORS, positionModel` | Import |
| `../dynamics/sample` | `SAMPLE_LAYOUT, loadSample` | Import |
| `../dynamics/sleep` | `updateSleep, wakeTouched` | Import |
| `../dynamics/solver` | `prepareConstraints, pairKey, allocatedContacts, recordBoxImpulses, normalizedRotation, recoveryPeriod, cachedConstraintInertia, mixContactPatches, retainedContactPatch, solveRows, StepHooks, PairProjector, ProxyInertia, SolvedContact, ContactMaterial` | Import |
| `../joints/clutch-thermal` | `coolDetachedClutches` | Import |
| `../joints/joints` | `updateHingeAngles` | Import |
| `../joints/rows` | `applySpringLoads, jointLinks, prepareJointRows` | Import |
| `./events` | `updateTouching, queueContactReports` | Import |
| `./planar` | `flattenBodies, readWorldVector` | Import |
| `./targets` | `startTargets, finishTargets` | Import |
| `./mobility` | `constrainVelocity` | Import |
| `./storage` | `FIELD_NAMES` | Import |

**Exports:**
- Functions:

  ```text
  step, advanceVelocity, advancePosition, stepWithPhases, beginBoxFrame, beginIslandStep,
  beginDetection, refreshBoxContacts, beginStep
  ```


---

### `functions/src/world/storage.ts` - The struct-of-arrays body store. Every column, its size and its defaults come

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_FIELDS, BodyFieldName, BodyStore, NumericOutput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./handles` | `GENERATION_LIMIT, MAX_BODIES` | Import |

**Exports:**
- Functions: `createBodyStore`, `allocateSlot`, `releaseSlot`, `writeColumn`, `readColumn`
- Constants: `FIELD_NAMES`

---

### `functions/src/world/targets.ts` - targets module

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/mathts-functions` | `quaternionConjugate, quaternionLog, quaternionExp, quaternionSlerp, quaternionMultiply, quaternionNormalize` |

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_TYPES, BodyHandle, World, NumericInput` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./mass-frame` | `solverPose, targetOrigin` | Import |
| `./validate` | `requireRecord, rejectUnknownKeys` | Import |
| `../collision/pose` | `bodyPose` | Import |
| `../collision/vector` | `add, cross, length, scale, sub, neg` | Import |
| `./bodies` | `getBodyType` | Import |
| `./handles` | `requireSlot` | Import |
| `./planar` | `readWorldVector, readWorldRotation` | Import |

**Exports:**
- Interfaces: `KinematicOriginTarget`
- Functions: `setKinematicTarget`, `getNextBodyOriginPose`, `setKinematicOriginTarget`, `getKinematicMotion`, `targetRotationAt`, `startTargets`, `finishTargets`

---

### `functions/src/world/validate.ts` - Input checks shared by every PhysJS entry point. Schemas come from the core

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `VALUE_RULES, ValueRule` |

**Exports:**
- Interfaces: `ValueSchema`, `ParamSchema`
- Functions: `readValue`, `requireRecord`, `rejectUnknownKeys`, `readParam`

---

### `functions/src/world/voxels.ts` - voxels module

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `MATERIAL_FIELDS, BodyHandle, ColliderDescriptor, ColliderHandle, NumericInput, VoxelBlock, VoxelGridHandle, VoxelGridRecord, VoxelSettings, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./colliders` | `commitVoxelBoxes, validateVoxelTemplate` | Import |
| `../collision/broadphase` | `groupsEqual` | Import |
| `./mass-frame` | `originPose` | Import |
| `../collision/voxel-patch` | `voxelBox, voxelBoundary` | Import |
| `../collision/voxel-contact` | `latticeShift, parallelFrames` | Import |
| `./handles` | `requireSlot` | Import |
| `./validate` | `readValue, rejectUnknownKeys, requireRecord` | Import |

**Exports:**
- Interfaces: `VoxelOptions`, `VoxelEdit`
- Types: `VoxelData`
- Functions:

  ```text
  voxels, getVoxelGrid, getVoxelColliders, getParentVoxelGrid, getBodyVoxelGrids, getVoxel,
  addVoxelGrid, setVoxels, setVoxel, setVoxelGridSettings, combineVoxelStates, linkVoxelSurfaces,
  realignVoxelStates, separateVoxelStates, removeVoxelGrid, detachVoxelNeighbors
  ```


---

### `functions/src/world/wake.ts` - Waking connected bodies across touching contacts and joints.

**Workspace Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/physjs-core` | `BODY_TYPES, SOLVER_DEFAULTS, BodyHandle, ContactManifold, World` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../collision/contacts` | `findContacts` | Import |
| `../dynamics/sleep` | `isSleeping, wakeBody` | Import |
| `../joints/rows` | `jointLinks` | Import |
| `./handles` | `disabledSlot, requireSlot, slotOf` | Import |
| `./validate` | `rejectUnknownKeys, requireRecord` | Import |

**Exports:**
- Interfaces: `WakeTouchingOptions`
- Functions: `wakeTouching`

---

<a id="dependency-matrix"></a>
## Dependency Matrix

### File Import/Export Matrix

| File | Imports From | Exports To |
|------|--------------|------------|
| `functions/src/collision/vector` | 0 files | 233 files |
| `functions/src/continuum/common` | 1 file | 186 files |
| `functions/src/collision/pose` | 3 files | 119 files |
| `functions/src/world/bodies` | 13 files | 107 files |
| `functions/src/world/validate` | 0 files | 119 files |
| `functions/src/index` | 111 files | 0 files |
| `functions/src/world/handles` | 0 files | 84 files |
| `functions/src/dynamics/solver` | 18 files | 52 files |
| `functions/src/joints/joints` | 17 files | 44 files |
| `functions/src/continuum/nonlinear` | 4 files | 56 files |
| `functions/src/continuum/index` | 55 files | 1 file |
| `functions/src/vehicle` | 40 files | 15 files |
| `functions/src/world/colliders` | 26 files | 28 files |
| `functions/src/continuum/soft-body` | 19 files | 33 files |
| `functions/src/scenario` | 37 files | 15 files |
| `functions/src/dynamics/actions` | 10 files | 39 files |
| `functions/src/box-recording` | 40 files | 6 files |
| `functions/src/collision/contacts` | 20 files | 26 files |
| `functions/src/collision/broadphase` | 11 files | 32 files |
| `functions/src/collision/queries` | 27 files | 16 files |
| `functions/src/world/step` | 23 files | 20 files |
| `functions/src/continuum/spatial-linear` | 4 files | 38 files |
| `functions/src/continuum/spatial-beam` | 28 files | 11 files |
| `functions/src/world/planar` | 2 files | 36 files |
| `functions/src/dynamics/sleep` | 3 files | 34 files |
| `functions/src/continuum/solid` | 14 files | 18 files |
| `functions/src/multibody/model` | 10 files | 22 files |
| `functions/src/world/continuous` | 28 files | 4 files |
| `functions/src/continuum/soft-step` | 28 files | 3 files |
| `functions/src/box-snapshot` | 27 files | 3 files |
| `functions/src/continuum/structure` | 8 files | 22 files |
| `functions/src/continuum/ancf-cable` | 17 files | 12 files |
| `functions/src/world/mobility` | 11 files | 18 files |
| `functions/src/collision/proxy` | 4 files | 24 files |
| `functions/src/continuum/soft-surface` | 20 files | 8 files |
| `functions/src/articulated-track` | 19 files | 8 files |
| `functions/src/box-contact-events` | 15 files | 12 files |
| `functions/src/joints/rows` | 22 files | 5 files |
| `functions/src/multibody/scene` | 20 files | 7 files |
| `functions/src/box-continuous` | 24 files | 2 files |

---

<a id="circular-dependency-analysis"></a>
## Circular Dependency Analysis

**26 cyclic components detected** (strongly connected components of the import graph):

- **Runtime components**: 5 (49 files; require attention)
- **Type-only components**: 21 (283 files; a type-only import closes each cycle)

### Runtime Cyclic Components

Each component holds a cycle of runtime imports, and the cycle can cause issues. Each line shows the shortest cycle through the first member:

- functions/src/box-axis-impulse.ts -> functions/src/dynamics/solver.ts -> functions/src/dynamics/box-planar.ts -> functions/src/box-axis-impulse.ts
  - Members (35): `functions/src/box-axis-impulse.ts`, `functions/src/box-chain-recycling.ts`, `functions/src/box-contact-events.ts`, `functions/src/box-drive-impulse.ts`, `functions/src/box-filters.ts`, `functions/src/box-proxies.ts`, `functions/src/box-recycle.ts`, `functions/src/collision/broadphase.ts`, `functions/src/collision/compound-faces.ts`, `functions/src/collision/contacts.ts`, `functions/src/collision/query-bvh.ts`, `functions/src/collision/surface-contact.ts`, `functions/src/collision/voxel-contact.ts`, `functions/src/dynamics/box-planar.ts`, `functions/src/dynamics/box-spatial.ts`, `functions/src/dynamics/contact-response.ts`, `functions/src/dynamics/persistent-loads.ts`, `functions/src/dynamics/sample.ts`, `functions/src/dynamics/sleep.ts`, `functions/src/dynamics/solver.ts`, `functions/src/joints/clutch-thermal.ts`, `functions/src/joints/clutch.ts`, `functions/src/joints/joints.ts`, `functions/src/joints/planetary.ts`, `functions/src/joints/shaft-engine.ts`, `functions/src/joints/shaft-gearbox.ts`, `functions/src/joints/shafts.ts`, `functions/src/joints/torque-converter.ts`, `functions/src/joints/weld-pass.ts`, `functions/src/world/bodies.ts`, `functions/src/world/colliders.ts`, `functions/src/world/events.ts`, `functions/src/world/mass-frame.ts`, `functions/src/world/mobility.ts`, `functions/src/world/voxels.ts`
- functions/src/box-continuous.ts -> functions/src/world/continuous.ts -> functions/src/box-continuous.ts
  - Members (2): `functions/src/box-continuous.ts`, `functions/src/world/continuous.ts`
- functions/src/continuum/soft-body.ts -> functions/src/continuum/soft-elastic.ts -> functions/src/continuum/soft-cluster-frame.ts -> functions/src/continuum/soft-cluster.ts -> functions/src/continuum/soft-body.ts
  - Members (5): `functions/src/continuum/soft-body.ts`, `functions/src/continuum/soft-cluster-frame.ts`, `functions/src/continuum/soft-cluster.ts`, `functions/src/continuum/soft-elastic.ts`, `functions/src/continuum/soft-plastic.ts`
- functions/src/multibody/checkpoint.ts -> functions/src/multibody/integration.ts -> functions/src/scenario.ts -> functions/src/multibody/scenario.ts -> functions/src/multibody/checkpoint.ts
  - Members (5): `functions/src/multibody/checkpoint.ts`, `functions/src/multibody/integration.ts`, `functions/src/multibody/scenario.ts`, `functions/src/multibody/scene.ts`, `functions/src/scenario.ts`
- functions/src/multibody/dynamics.ts -> functions/src/multibody/loops.ts -> functions/src/multibody/dynamics.ts
  - Members (2): `functions/src/multibody/dynamics.ts`, `functions/src/multibody/loops.ts`

### Type-Only Cyclic Components

Each component needs a type-only import to close its cycle. Type imports are erased at runtime. Each line shows the shortest cycle through the first member:

- functions/src/articulated-track.ts -> functions/src/track-arm.ts -> functions/src/articulated-track.ts
  - Members (6): `functions/src/articulated-track.ts`, `functions/src/track-arm.ts`, `functions/src/track-band.ts`, `functions/src/track-distance-idler.ts`, `functions/src/track-idler.ts`, `functions/src/track-route.ts`
- functions/src/box-awake.ts -> functions/src/box-sensors.ts -> functions/src/box-discovery.ts -> functions/src/box-awake.ts
  - Members (97): `functions/src/box-awake.ts`, `functions/src/box-axis-impulse.ts`, `functions/src/box-body-query.ts`, `functions/src/box-chain-recycling.ts`, `functions/src/box-contact-events.ts`, `functions/src/box-contacts.ts`, `functions/src/box-continuous.ts`, `functions/src/box-discovery.ts`, `functions/src/box-drive-impulse.ts`, `functions/src/box-events.ts`, `functions/src/box-filters.ts`, `functions/src/box-geometry.ts`, `functions/src/box-hits.ts`, `functions/src/box-inertia.ts`, `functions/src/box-islands.ts`, `functions/src/box-joint-readback.ts`, `functions/src/box-joints.ts`, `functions/src/box-mass.ts`, `functions/src/box-material.ts`, `functions/src/box-mesh-edges.ts`, `functions/src/box-patch.ts`, `functions/src/box-proxies.ts`, `functions/src/box-queries.ts`, `functions/src/box-recording.ts`, `functions/src/box-recycle.ts`, `functions/src/box-safety.ts`, `functions/src/box-scene.ts`, `functions/src/box-sensor-geometry.ts`, `functions/src/box-sensors.ts`, `functions/src/box-sleep-motion.ts`, `functions/src/box-snapshot.ts`, `functions/src/box-toi.ts`, `functions/src/box-transitions.ts`, `functions/src/box-wind.ts`, `functions/src/box-world.ts`, `functions/src/collision/box-cylinder.ts`, `functions/src/collision/box-plane.ts`, `functions/src/collision/broadphase.ts`, `functions/src/collision/compound-faces.ts`, `functions/src/collision/contact-simplex.ts`, `functions/src/collision/contacts.ts`, `functions/src/collision/cubic-motion.ts`, `functions/src/collision/pocket.ts`, `functions/src/collision/queries.ts`, `functions/src/collision/query-bvh.ts`, `functions/src/collision/query-filter.ts`, `functions/src/collision/query-index.ts`, `functions/src/collision/rigid-sweep.ts`, `functions/src/collision/roller-patch.ts`, `functions/src/collision/surface-contact.ts`, `functions/src/collision/terrain.ts`, `functions/src/collision/voxel-contact.ts`, `functions/src/debug-render.ts`, `functions/src/diagnostics.ts`, `functions/src/dynamics/actions.ts`, `functions/src/dynamics/box-planar.ts`, `functions/src/dynamics/box-settings.ts`, `functions/src/dynamics/box-spatial.ts`, `functions/src/dynamics/contact-response.ts`, `functions/src/dynamics/integrators.ts`, `functions/src/dynamics/islands.ts`, `functions/src/dynamics/joint-block.ts`, `functions/src/dynamics/loads.ts`, `functions/src/dynamics/nsc.ts`, `functions/src/dynamics/partition.ts`, `functions/src/dynamics/persistent-loads.ts`, `functions/src/dynamics/sample.ts`, `functions/src/dynamics/sleep.ts`, `functions/src/dynamics/solver.ts`, `functions/src/dynamics/web-block.ts`, `functions/src/joints/clutch-thermal.ts`, `functions/src/joints/clutch.ts`, `functions/src/joints/joints.ts`, `functions/src/joints/nsc-link.ts`, `functions/src/joints/pin-bushing.ts`, `functions/src/joints/planetary.ts`, `functions/src/joints/rows.ts`, `functions/src/joints/shaft-engine.ts`, `functions/src/joints/shaft-gearbox.ts`, `functions/src/joints/shafts.ts`, `functions/src/joints/torque-converter.ts`, `functions/src/joints/weld-pass.ts`, `functions/src/world/bodies.ts`, `functions/src/world/body-solver.ts`, `functions/src/world/box-frame.ts`, `functions/src/world/chains.ts`, `functions/src/world/colliders.ts`, `functions/src/world/continuous.ts`, `functions/src/world/events.ts`, `functions/src/world/island-step.ts`, `functions/src/world/mass-frame.ts`, `functions/src/world/mobility.ts`, `functions/src/world/observations.ts`, `functions/src/world/snapshot.ts`, `functions/src/world/step.ts`, `functions/src/world/targets.ts`, `functions/src/world/voxels.ts`
- functions/src/chrono-fiala.ts -> functions/src/tires.ts -> functions/src/tmeasy.ts -> functions/src/chrono-fiala.ts
  - Members (6): `functions/src/chrono-fiala.ts`, `functions/src/pac02.ts`, `functions/src/pac89.ts`, `functions/src/tires.ts`, `functions/src/tmeasy.ts`, `functions/src/tread-state.ts`
- functions/src/continuum/adaptive-spatial.ts -> functions/src/continuum/adaptive.ts -> functions/src/continuum/adaptive-spatial.ts
  - Members (2): `functions/src/continuum/adaptive-spatial.ts`, `functions/src/continuum/adaptive.ts`
- functions/src/continuum/ancf-brick-shape.ts -> functions/src/continuum/ancf-shell-element.ts -> functions/src/continuum/ancf-brick-shape.ts
  - Members (5): `functions/src/continuum/ancf-brick-shape.ts`, `functions/src/continuum/ancf-shell-3423.ts`, `functions/src/continuum/ancf-shell-3833.ts`, `functions/src/continuum/ancf-shell-bilinear.ts`, `functions/src/continuum/ancf-shell-element.ts`
- functions/src/continuum/ancf-brick.ts -> functions/src/continuum/ancf-shell.ts -> functions/src/continuum/ancf-brick.ts
  - Members (4): `functions/src/continuum/ancf-brick.ts`, `functions/src/continuum/ancf-shell-contact.ts`, `functions/src/continuum/ancf-shell-surface.ts`, `functions/src/continuum/ancf-shell.ts`
- functions/src/continuum/ancf-cable-frame.ts -> functions/src/continuum/ancf-cable.ts -> functions/src/continuum/ancf-cable-frame.ts
  - Members (8): `functions/src/continuum/ancf-cable-frame.ts`, `functions/src/continuum/ancf-cable.ts`, `functions/src/continuum/ancf-contact.ts`, `functions/src/continuum/ancf-discovery.ts`, `functions/src/continuum/ancf-distance.ts`, `functions/src/continuum/ancf-hinges.ts`, `functions/src/continuum/ancf-self.ts`, `functions/src/continuum/ancf-spring.ts`
- functions/src/continuum/ancf-cable-snapshot.ts -> functions/src/continuum/ancf-coupling.ts -> functions/src/continuum/ancf-cable-snapshot.ts
  - Members (2): `functions/src/continuum/ancf-cable-snapshot.ts`, `functions/src/continuum/ancf-coupling.ts`
- functions/src/continuum/beam-bushing.ts -> functions/src/continuum/spatial-beam.ts -> functions/src/continuum/beam-bushing.ts
  - Members (116): `functions/src/continuum/beam-bushing.ts`, `functions/src/continuum/beam-checkpoint.ts`, `functions/src/continuum/beam-damping.ts`, `functions/src/continuum/beam-fpm-stations.ts`, `functions/src/continuum/beam-fpm.ts`, `functions/src/continuum/beam-geometry.ts`, `functions/src/continuum/beam-rotor.ts`, `functions/src/continuum/beam-slider.ts`, `functions/src/continuum/beam-wrench.ts`, `functions/src/continuum/cosserat-fiber.ts`, `functions/src/continuum/cosserat-matrix.ts`, `functions/src/continuum/cosserat.ts`, `functions/src/continuum/frame.ts`, `functions/src/continuum/section-differential.ts`, `functions/src/continuum/shell-log.ts`, `functions/src/continuum/shell-plastic.ts`, `functions/src/continuum/shell-reissner.ts`, `functions/src/continuum/soft-anchor-transfer.ts`, `functions/src/continuum/soft-axial-overlap.ts`, `functions/src/continuum/soft-ball-overlap.ts`, `functions/src/continuum/soft-binding.ts`, `functions/src/continuum/soft-body.ts`, `functions/src/continuum/soft-cell-split.ts`, `functions/src/continuum/soft-cluster-constraint.ts`, `functions/src/continuum/soft-cluster-drive.ts`, `functions/src/continuum/soft-cluster-frame.ts`, `functions/src/continuum/soft-cluster-joint.ts`, `functions/src/continuum/soft-cluster-load.ts`, `functions/src/continuum/soft-cluster-pieces.ts`, `functions/src/continuum/soft-cluster-proxy.ts`, `functions/src/continuum/soft-cluster.ts`, `functions/src/continuum/soft-contact.ts`, `functions/src/continuum/soft-cut.ts`, `functions/src/continuum/soft-damage.ts`, `functions/src/continuum/soft-damping.ts`, `functions/src/continuum/soft-deformable.ts`, `functions/src/continuum/soft-elastic.ts`, `functions/src/continuum/soft-fracture.ts`, `functions/src/continuum/soft-islands.ts`, `functions/src/continuum/soft-match-set.ts`, `functions/src/continuum/soft-match.ts`, `functions/src/continuum/soft-mesh-transfer.ts`, `functions/src/continuum/soft-overlap-patch.ts`, `functions/src/continuum/soft-overlap.ts`, `functions/src/continuum/soft-particle-copy.ts`, `functions/src/continuum/soft-pending.ts`, `functions/src/continuum/soft-pieces.ts`, `functions/src/continuum/soft-plastic.ts`, `functions/src/continuum/soft-proxy-store.ts`, `functions/src/continuum/soft-recovery.ts`, `functions/src/continuum/soft-rigid-overlap.ts`, `functions/src/continuum/soft-rope-split.ts`, `functions/src/continuum/soft-skin-query.ts`, `functions/src/continuum/soft-skin.ts`, `functions/src/continuum/soft-sleep.ts`, `functions/src/continuum/soft-step.ts`, `functions/src/continuum/soft-surface.ts`, `functions/src/continuum/spatial-beam.ts`, `functions/src/continuum/spatial-element.ts`, `functions/src/continuum/spatial-face-tie.ts`, `functions/src/continuum/spatial-fpm.ts`, `functions/src/continuum/spatial-inertia.ts`, `functions/src/continuum/spatial-shell.ts`, `functions/src/continuum/spatial-surface.ts`, `functions/src/continuum/spatial-system.ts`, `functions/src/continuum/spline-element.ts`, `functions/src/continuum/spline-geometry.ts`, `functions/src/continuum/spline-inertia.ts`, `functions/src/continuum/spline-rotation.ts`, `functions/src/continuum/tapered-beam.ts`, `functions/src/continuum/timoshenko.ts`, `functions/src/joints/mimic.ts`, `functions/src/multibody/acceleration.ts`, `functions/src/multibody/checkpoint.ts`, `functions/src/multibody/contact.ts`, `functions/src/multibody/continuous.ts`, `functions/src/multibody/dynamics.ts`, `functions/src/multibody/integration.ts`, `functions/src/multibody/loops.ts`, `functions/src/multibody/model.ts`, `functions/src/multibody/scenario.ts`, `functions/src/multibody/scene-cable.ts`, `functions/src/multibody/scene-joints.ts`, `functions/src/multibody/scene-rows.ts`, `functions/src/multibody/scene-shafts.ts`, `functions/src/multibody/scene.ts`, `functions/src/multibody/spherical.ts`, `functions/src/multibody/step.ts`, `functions/src/scenario.ts`, `functions/src/shell-tire.ts`, `functions/src/soft-cluster-scenario.ts`, `functions/src/soft-scenario.ts`, `functions/src/soft-skin-scenario.ts`, `functions/src/urdf-coupled.ts`, `functions/src/urdf-motor.ts`, `functions/src/urdf-transmission.ts`, `functions/src/urdf.ts`, `functions/src/vehicle-axle.ts`, `functions/src/vehicle-cardan.ts`, `functions/src/vehicle-column.ts`, `functions/src/vehicle-driveline.ts`, `functions/src/vehicle-halfshaft.ts`, `functions/src/vehicle-housing.ts`, `functions/src/vehicle-leaf.ts`, `functions/src/vehicle-macpherson.ts`, `functions/src/vehicle-oil.ts`, `functions/src/vehicle-pitman.ts`, `functions/src/vehicle-shafts.ts`, `functions/src/vehicle-spin.ts`, `functions/src/vehicle-steering.ts`, `functions/src/vehicle-suspension.ts`, `functions/src/vehicle-telescope.ts`, `functions/src/vehicle-three-link.ts`, `functions/src/vehicle-torsion.ts`, `functions/src/vehicle-tread.ts`, `functions/src/vehicle.ts`
- functions/src/continuum/cohesive.ts -> functions/src/continuum/shell-sliding.ts -> functions/src/continuum/cohesive.ts
  - Members (2): `functions/src/continuum/cohesive.ts`, `functions/src/continuum/shell-sliding.ts`
- ... and 11 more

---

<a id="visual-dependency-graph"></a>
## Visual Dependency Graph

```mermaid
graph TD
    subgraph Unknown
        N0[bench-constraints.mjs]
        N1[bench.mjs]
        N2[build.mjs]
        N3[integrate]
    end

    subgraph Core
        N4[bun-test-preload]
        N5[config]
        N6[index]
    end

    subgraph Core/catalog
        N7[body-fields]
        N8[body-types]
        N9[collision-cores]
        N10[events]
        N11[freeze]
        N12[integrators]
        N13[interaction]
        N14[joints]
        N15[materials]
        N16[shapes]
        N17[...1 more]
    end

    subgraph Core/types
        N18[body]
        N19[collider]
        N20[collision]
        N21[events]
        N22[joint]
        N23[numeric]
        N24[shape]
        N25[solver]
        N26[world]
    end

    subgraph Functions
        N27[bun-test-preload]
        N28[acquisition]
        N29[articulated-track]
        N30[box-awake]
        N31[box-axis-impulse]
        N32[box-body-query]
        N33[box-chain-recycling]
        N34[box-chain-slots]
        N35[box-contact-events]
        N36[box-contacts]
        N37[...116 more]
    end

    subgraph Functions/collision
        N38[box-cylinder]
        N39[box-plane]
        N40[broadphase]
        N41[chain-patch]
        N42[chain]
        N43[character-box]
        N44[compound-faces]
        N45[contact-simplex]
        N46[contacts]
        N47[cubic-motion]
        N48[...50 more]
    end

    subgraph Functions/continuum
        N49[adaptive-spatial]
        N50[adaptive]
        N51[ancf-beam-element]
        N52[ancf-beam-kinematics]
        N53[ancf-beam-material]
        N54[ancf-beam]
        N55[ancf-brick-shape]
        N56[ancf-brick]
        N57[ancf-cable-frame]
        N58[ancf-cable-snapshot]
        N59[...158 more]
    end

    subgraph Functions/dynamics
        N60[actions]
        N61[box-planar]
        N62[box-settings]
        N63[box-spatial]
        N64[box-topology]
        N65[contact-response]
        N66[controller]
        N67[friction-cone]
        N68[integrators]
        N69[islands]
        N70[...15 more]
    end

    subgraph Functions/fmi
        N71[cosimulation]
        N72[coupling]
        N73[description]
        N74[exchange-trees]
        N75[exchange]
        N76[export-exchange]
        N77[export]
        N78[fmi2]
        N79[frames]
        N80[index]
        N81[...6 more]
    end

    subgraph Functions/joints
        N82[axes]
        N83[clutch-thermal]
        N84[clutch]
        N85[coordinates]
        N86[joints]
        N87[mimic]
        N88[nsc-link]
        N89[pin-bushing]
        N90[planetary]
        N91[rows]
        N92[...7 more]
    end

    subgraph Functions/multibody
        N93[acceleration]
        N94[cable-pulley]
        N95[checkpoint]
        N96[contact]
        N97[continuous]
        N98[dynamics]
        N99[ik]
        N100[index]
        N101[integration]
        N102[loops]
        N103[...10 more]
    end

    subgraph Functions/ros2
        N104[bridge]
        N105[chrono]
        N106[encoding]
        N107[lifecycle]
        N108[mcap]
        N109[messages]
        N110[rover-drive]
        N111[rover]
        N112[services]
        N113[velocity]
        N114[...1 more]
    end

    subgraph Functions/world
        N115[bodies]
        N116[body-solver]
        N117[box-frame]
        N118[chains]
        N119[collider-mass]
        N120[colliders]
        N121[continuous]
        N122[create-world]
        N123[events]
        N124[handles]
        N125[...15 more]
    end

    N7 --> N11
    N8 --> N11
    N9 --> N11
    N10 --> N11
    N12 --> N11
    N13 --> N11
    N14 --> N11
    N15 --> N11
    N16 --> N9
    N16 --> N11
    N5 --> N11
    N5 --> N12
    N6 --> N7
    N6 --> N8
    N6 --> N9
    N6 --> N13
    N6 --> N10
    N6 --> N12
    N6 --> N14
    N6 --> N15
    N6 --> N16
    N6 --> N5
    N6 --> N18
    N6 --> N19
    N6 --> N20
    N6 --> N21
    N6 --> N25
    N6 --> N22
    N6 --> N23
    N6 --> N24
    N6 --> N26
    N18 --> N8
    N18 --> N23
    N19 --> N15
    N19 --> N23
    N19 --> N18
    N19 --> N24
    N20 --> N18
    N20 --> N19
    N21 --> N10
    N21 --> N18
    N21 --> N19
    N22 --> N14
    N22 --> N18
    N22 --> N23
    N24 --> N23
    N25 --> N20
    N25 --> N5
    N25 --> N18
    N25 --> N19
    N25 --> N22
    N26 --> N18
    N26 --> N7
    N26 --> N12
    N26 --> N5
    N26 --> N19
    N26 --> N20
    N26 --> N21
    N26 --> N22
    N26 --> N25
    N26 --> N23
    N28 --> N124
    N29 --> N60
    N29 --> N86
    N29 --> N89
    N29 --> N115
    N29 --> N120
    N29 --> N124
    N30 --> N115
    N31 --> N85
    N32 --> N120
    N32 --> N124
    N33 --> N115
    N35 --> N64
    N35 --> N40
```

---

<a id="summary-statistics"></a>
## Summary Statistics

| Category | Count |
|----------|-------|
| Total Source Files | 1211 |
| Subsystems | 13 |
| Total Lines of Code | 298791 |
| Total Exports | 4887 |
| Total Re-exports | 1250 |
| Total Classes | 33 |
| Total Interfaces | 1059 |
| Total Functions | 2214 |
| Total Type Guards | 20 |
| Total Enums | 0 |
| Type-only Imports | 800 |
| Runtime Cyclic Components | 5 |
| Type-only Cyclic Components | 21 |
| Files in Runtime Cycles | 49 |
| Files in Type-only Cycles | 283 |

---

*Version*: 0.0.0
