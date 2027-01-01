/**
 * @danielsimonjr/physjs
 *
 * The public PhysJS package: worlds, bodies, applied loads and integration.
 * Free functions over plain data, named exports only, in the MathTS style.
 * Units, constants and mathematics come from MathTS. See
 * docs/design/PHYSICS_ENGINE_PLAN.md for the milestones.
 *
 * @packageDocumentation
 */

declare const __PKG_VERSION__: string;

export {
  ActiveCollisionTypes,
  ActiveEvents,
  ActiveHooks,
  SolverFlags,
  QueryFilterFlags,
  BODY_FIELDS,
  BODY_TYPES,
  COLLISION_CORES,
  COLLISION_DEFAULTS,
  EVENT_TYPES,
  INTEGRATOR_CATALOG,
  JOINT_TYPES,
  JointAxesMask,
  COMBINE_RULES,
  MATERIAL_FIELDS,
  PACKAGE_NAME as CORE_PACKAGE_NAME,
  SHAPES,
  SOLVER_DEFAULTS,
  SUPPORTED_DIMS,
  VALUE_RULES,
  VERSION as CORE_VERSION,
  WORLD_DEFAULTS,
} from '@danielsimonjr/physjs-core';
export type {
  Aabb,
  BodyDescriptor,
  BodySolverOptions,
  BodyEvent,
  BodyHandle,
  BodyTypeName,
  BoxShape,
  RoundedBoxShape,
  RoundedRectangleShape,
  RoundedPolygonShape,
  RoundedCylinderShape,
  RoundedConeShape,
  RoundedTriangleShape,
  RoundedConvexPolyhedronShape,
  ConvexPolyhedronShape,
  CylinderShape,
  ConeShape,
  SegmentShape,
  Segment2dShape,
  HalfSpaceShape,
  HalfSpace2dShape,
  TriangleShape,
  CapsuleShape,
  Capsule2dShape,
  CircleShape,
  RectangleShape,
  PolygonShape,
  ShapeType,
  CombineRule,
  MaterialRules,
  MaterialFieldName,
  ColliderDescriptor,
  ColliderMassProperties,
  ContactEventThresholds,
  ColliderHandle,
  ColliderRecord,
  ChainCornerPolicy,
  ChainHandle,
  ChainRecord,
  HeightfieldHandle,
  HeightfieldMaterial,
  HeightfieldRecord,
  VoxelBlock,
  VoxelGridHandle,
  VoxelGridRecord,
  VoxelSettings,
  GroupMask,
  InteractionGroups,
  CollisionCoreName,
  CollisionDefaults,
  ContactManifold,
  ContactPoint,
  IntegratorName,
  JointAxis,
  JointAxisControl,
  JointAxisControls,
  JointAxisMotor,
  JointConstraintTuning,
  JointDescriptor,
  JointEventName,
  JointEventThresholds,
  JointHandle,
  JointRecord,
  JointThresholdEvent,
  JointTypeName,
  NumericInput,
  NumericOutput,
  PairEvent,
  ContactForceEvent,
  HitEvent,
  PhysicsEvent,
  RayHit,
  ShapeDescriptor,
  SolverDefaults,
  SphereShape,
  World,
  WorldOptions,
} from '@danielsimonjr/physjs-core';

export const PACKAGE_NAME = '@danielsimonjr/physjs';
export const VERSION: string = __PKG_VERSION__;

export * from './collision/dynamic-tree';
export { colliderAabb, getBodyAabb, resetBroadphaseTree } from './collision/broadphase';
export { findContacts } from './collision/contacts';
export type { ContactOptions } from './collision/contacts';
export {
  createContactSimplexCache,
  getContactSimplexStats,
  setContactSimplexCaching,
  isContactSimplexCachingEnabled,
  type ContactSimplexStats,
  type ContactSimplexCache,
} from './collision/contact-simplex';
export * from './collision/queries';
export * from './collision/body-queries';
export * from './collision/shape-pair';
export {
  solvePlanes,
  clipVector,
  type CollisionPlane,
  type SolvedPlane,
  type PlaneSolverResult,
} from './collision/planes';
export {
  convexPolygon,
  convexHull,
  roundedPolygon,
  roundedTriangle,
  roundedConvexHull,
  validateShape,
} from './collision/shapes';
export {
  applyForce,
  applyTorque,
  getForce,
  getTorque,
  resetForces,
  resetTorques,
} from './dynamics/loads';
export {
  setPersistentLoad,
  addPersistentLoad,
  clearPersistentLoad,
  getPersistentLoad,
  type PersistentLoad,
} from './dynamics/persistent-loads';
export type { LoadAdder } from './dynamics/loads';
export { isSleeping, wakeBody } from './dynamics/sleep';
export { wakeTouching, type WakeTouchingOptions } from './world/wake';
export {
  addBody,
  bodyCount,
  getAngularVelocity,
  getBodyType,
  getBodyUserData,
  getLinearVelocity,
  getMass,
  getPosition,
  getRotation,
  hasBody,
  isBodyEnabled,
  setBodyEnabled,
  setBodyUserData,
  removeBody,
  setAngularVelocity,
  setLinearVelocity,
  setPosition,
  setRotation,
} from './world/bodies';
export type { FieldGetter, FieldSetter } from './world/bodies';
export {
  addColliders,
  removeColliders,
  setColliderEnabled,
  setSensor,
  setActiveCollisionTypes,
  setActiveEvents,
  setActiveHooks,
  setCollisionGroups,
  setSolverGroups,
  addCollider,
  colliderHandles,
  getBodyColliders,
  applyMassFromShapes,
  getCollider,
  getColliderUserData,
  setColliderUserData,
  removeCollider,
  type MassUpdateOptions,
} from './world/colliders';
export {
  setMoverDrive,
  setPogoSpring,
  getPogoState,
  setSphericalDrive,
  setSphericalLimits,
  getSphericalAngles,
  setWheelSuspension,
  setWheelSteeringLimits,
  getWheelState,
  setJointSpring,
  setMotorDrive,
  getJointCoordinate,
  getJointAxisCoordinate,
  getUniversalJointState,
  isJointEnabled,
  setJointEnabled,
  setJointEventThresholds,
  setJointForceThreshold,
  setJointTorqueThreshold,
  setJointConstraintTuning,
  setJointCollideConnected,
  setJointLockedAxes,
  setJointAxisMotor,
  setJointAxisLimits,
  setJointMotor,
  setJointLimits,
  setCylindricalAngularMotor,
  setCylindricalAngularLimits,
  setCylindricalAngularServo,
  setCylindricalAngularSpring,
  getCylindricalState,
  getScrewState,
  setJointFrames,
  getJointSeparation,
  getJointReaction,
  getTransmissionState,
  addJoint,
  getBodyJoints,
  getJoint,
  getJointUserData,
  jointHandles,
  setJointUserData,
  removeJoint,
  type JointFrameEdit,
  type JointSeparation,
} from './joints/joints';
export {
  addPlanetary,
  removePlanetary,
  getPlanetaryState,
  type PlanetaryDescriptor,
  type PlanetaryMesh,
  type PlanetaryMeshState,
  type PlanetaryState,
} from './joints/planetary';
export {
  addClutch,
  removeClutch,
  setClutch,
  getClutchState,
  type ClutchDescriptor,
  type ClutchSettings,
  type ClutchState,
} from './joints/clutch';
export type { ClutchThermalOptions, ClutchThermalState } from './joints/clutch-thermal';
export {
  addShaftGearbox,
  setShaftGearbox,
  removeShaftGearbox,
  getShaftGearboxState,
  type ShaftGearboxDescriptor,
  type ShaftGearSelector,
  type ShaftGearboxState,
} from './joints/shaft-gearbox';
export {
  addShaftEngine,
  setShaftEngine,
  removeShaftEngine,
  getShaftEngineState,
  type ShaftEngineDescriptor,
  type ShaftEngineCommand,
  type ShaftEngineGovernor,
  type ShaftEngineState,
} from './joints/shaft-engine';
export {
  addTorqueConverter,
  removeTorqueConverter,
  getTorqueConverterState,
  evaluateTorqueConverter,
  type TorqueConverterMap,
  type TorqueConverterDescriptor,
  type TorqueConverterFlow,
  type TorqueConverterState,
} from './joints/torque-converter';
export { createWorld } from './world/create-world';
export { drainEvents } from './world/events';
export * from './world/observations';
export { MAX_BODIES } from './world/handles';
export { SNAPSHOT_FORMAT, checksum, restore, snapshot } from './world/snapshot';
export { step } from './world/step';
export * from './poses';
export * from './scenario';
export * from './scenario-snapshot';
export * from './tensor';
export { createWasmStepper, type WasmOptions, type WasmStepper } from './wasm';
export { frustumHull } from './collision/hull';
export * from './dynamics/actions';
export { applyExplosion, type ExplosionOptions, type ExplosionHit } from './dynamics/explosion';
export * from './dynamics/mass-properties';
export { applyWind, type WindLoad, type WindOptions } from './box-wind';
export {
  setKinematicTarget,
  getNextBodyOriginPose,
  setKinematicOriginTarget,
  getKinematicMotion,
  type KinematicOriginTarget,
} from './world/targets';
export * from './continuum';
export * from './dynamics/controller';
export * from './dynamics/ray-vehicle';
export { stepContinuous, type ContinuousImpact, type ContinuousOptions } from './world/continuous';
export * from './world/body-solver';
export type {
  ContactMaterial,
  JointResponse,
  SolvedContact,
  StepHooks,
  StepProfile,
} from './dynamics/solver';
export {
  getBodyMassFrame,
  getBodyOriginPose,
  getColliderPlacement,
  setBodyOriginPose,
} from './world/mass-frame';
export { principalCompound, type PrincipalCompound } from './world/colliders';
export {
  getAxisLocks,
  setAxisLocks,
  type SetAxisLocksOptions,
  setMassProperties,
  type MassPropertiesOptions,
  setBodyType,
  type SetBodyTypeOptions,
  sleepBody,
  getGravity,
  setGravity,
  getDamping,
  setDamping,
  getGravityScale,
  setGravityScale,
  getWorldSolverOptions,
  setWorldSolverOptions,
  type AxisLocks,
} from './world/mobility';
export {
  setColliderShape,
  getColliderPose,
  setColliderPoses,
  type ColliderPoseEdit,
  setColliderShapes,
  type ColliderShapeEdit,
  setColliderMaterial,
  getColliderContactSkin,
  setColliderContactSkin,
  setColliderEventThresholds,
  setSurfaceVelocity,
  setMaterialRules,
  setDensity,
  getAdditionalMass,
  setAdditionalMass,
  setColliderMass,
} from './world/colliders';
export * from './collision/terrain';
export * from './collision/decomposition';
export * from './world/chains';
export * from './world/heightfields';
export * from './world/voxels';
export * from './diagnostics';
export * from './vehicle';
export * from './shell-tire';
export { setJointServo, setWheelSteering } from './joints/joints';
export * from './instruments';
export {
  enuToGeodetic,
  geodeticToEnu,
  readGnss,
  readMagnetometer,
  type GnssReference,
  type GnssSample,
  type MagnetometerSample,
} from './navigation';
export {
  createWalkerConstellation,
  propagateSatelliteEcef,
  readGnssSignal,
  type SatelliteEphemeris,
  type SatelliteEcefState,
  type WalkerConstellationOptions,
  type IonosphereOptions,
  type TroposphereOptions,
  type MultipathOptions,
  type GnssOcclusionOptions,
  type GnssSignalOptions,
  type GnssObservation,
  type GnssSignalSample,
} from './gnss-signals';
export {
  worldMagneticAnomalyField,
  applyMagneticInterference,
  compensateMagnetometer,
  type WorldMagneticAnomaly,
  type CurrentMagneticSource,
  type MagneticCalibration,
  type MagneticInterference,
} from './magnetic-interference';
export * from './geomagnetic';
export * from './acquisition';
export * from './urdf';
export { createQueryIndex, type QueryIndex } from './collision/query-index';
export * from './multibody';
export type {
  SphericalDrive,
  SphericalLimits,
  SteeringDrive,
  JointSpring,
  MotorDrive,
} from './joints/settings';
export { solveIslandJob, type IslandJob, type IslandResult } from './dynamics/islands';
export * from './world/parallel';
export * from './soil';
export * from './tracks';
export * from './hydraulics';
export * from './hydraulic-step';
export {
  pac02NormalForce,
  pac89NormalForce,
  tmeasyNormalForce,
  tmsimpleNormalForce,
  type TMeasyCurve,
  type TMeasyModel,
  type TMsimpleCurve,
  type TMsimpleModel,
} from './tmeasy';
export { loadFialaTireJson, chronoFialaNormalForce, type ChronoFialaModel } from './chrono-fiala';
export {
  importChronoVehicleJson,
  type ChronoAxlePair,
  type ChronoJsonSource,
  type ChronoVehicleImportOptions,
  type ChronoVehicleJsonInput,
  type ImportedChronoChassis,
  type ImportedChronoVehicle,
} from './chrono-vehicle';
export { loadPac02Tir, type Pac02TirOptions } from './pac02-tir';
export { pac02RelaxationLengths, type Pac02Model, type Pac02Coefficient } from './pac02';
export type { Pac89Model } from './pac89';
export { estimateTMsimpleTire, type TMsimpleEstimateOptions } from './tmsimple';
export { sampleTireSinglePoint, type TireSinglePointContact } from './tire-single-point';
export {
  sampleTireFourPoint,
  type TireFourPointContact,
  type TireFourPointOptions,
  type TireFourPointSample,
} from './tire-four-point';
export {
  sampleTireEnvelope,
  sampleTireTread,
  type TireTreadOptions,
  type TireTreadSample,
  type TireEnvelopeContact,
  type TireEnvelopeOptions,
} from './tire-envelope';
export {
  evaluateTire,
  stepPac02Tire,
  stepPac89Tire,
  stepTMeasyTire,
  stepTMsimpleTire,
  type TireModel,
  type TireInput,
  type TireForces,
} from './tires';
export * from './continuum/webgpu';
export {
  setContactRecycleDistance,
  getContactRecycleDistance,
  setBodyContactRecycling,
  isBodyContactRecyclingEnabled,
} from './collision/recycle';
export type { BoxGeometryEdit } from './box-geometry';
export {
  materialMixHooks,
  withMaterialMix,
  type BoxSurface,
  type BoxMixCallback,
  type BoxMaterialEdit,
  type MaterialMixCallback,
  type MaterialMixOptions,
} from './box-material';
export {
  inspectBoxRecording,
  replayBoxCommands,
  type BoxContinuousImpact,
  type BoxContactImpulse,
  type BoxReplayOptions,
  type BoxProxy,
  type BoxProxyState,
} from './box-recording';
export {
  boxContactFilter,
  boxQueryFilter,
  type BoxShapeFilter,
  type BoxQueryFilter,
  type BoxFilterShape,
  type BoxCustomFilter,
} from './box-filters';
export type { BoxHitEvent } from './box-hits';
export type { BoxContactEvent } from './box-transitions';
export type { BoxContactState } from './box-contact-events';
export type { BoxSubscriptions } from './box-events';
export type { BoxIslandState, BoxBodyEvent, BoxSleepEvent } from './box-islands';
export type { BoxShapeSlots } from './box-chain-slots';
export type { BoxSensorEvent, BoxSensorState, BoxSweepState } from './box-sensors';
export type { BoxWorldSettings } from './box-world';
export {
  box2DContactHooks,
  box2DJointEvents,
  box3DJointEvents,
  type Box3DJointEvent,
  type Box3DJointThreshold,
  type Box2DContactOptions,
  type Box2DJointEvent,
  type Box2DJointThreshold,
} from './dynamics/box-planar';
export { box3DContactHooks, type Box3DContactOptions, type Box3DMixCallback } from './box-patch';
export type { ContactResponse } from './dynamics/contact-response';
export type { NscContactOptions, NscJointOptions } from './dynamics/nsc';
export type { BoxQuery } from './box-queries';
export {
  boxSceneQueries,
  createBoxQueryIndex,
  firstBoxHits,
  type BoxSceneQueries,
  type BoxQueryIndex,
  type BoxQueryBindings,
  type BoxHitIdentity,
  type BoxOverlapHit,
  type BoxRayHit,
  type BoxShapeHit,
  type BoxSceneOptions,
  type BoxRayOptions,
  type BoxCastOptions,
} from './box-scene';
export type {
  BoxBodyQueries,
  BoxBodyHit,
  BoxBodyPlane,
  BoxBodyTransform,
  BoxBodyOptions,
  BoxBodyCastOptions,
  BoxBodyMoverOptions,
  BoxShapeProxy,
  BoxQueryShape,
} from './box-body-query';
export type { BoxQueryTag } from './box-geometry';
export { getBoxBodyPose, type BoxBodyFrame } from './box-mass';
export type { BoxJointState, BoxJointSettings } from './box-joint-image';
export { decodeBoxSnapshot, replayBoxRecording } from './box-snapshot';
export * from './ros2/messages';
export * from './ros2/chrono';
export * from './ros2/rover';
export * from './ros2/rover-drive';
export * from './ros2/mcap';
export * from './ros2/bridge';
export * from './ros2/lifecycle';
export * from './ros2/std-srvs';
export * from './ros2/service-host';
export * from './ros2/velocity';
export * from './pid';
export * from './fmi';
