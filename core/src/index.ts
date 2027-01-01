/**
 * @danielsimonjr/physjs-core
 *
 * Core types, data catalogs and configuration for PhysJS. Units, constants and
 * all mathematics come from MathTS; nothing here redefines them.
 * See docs/design/PHYSICS_ENGINE_PLAN.md.
 *
 * @packageDocumentation
 */

declare const __PKG_VERSION__: string;

export const PACKAGE_NAME = '@danielsimonjr/physjs-core';
export const VERSION: string = __PKG_VERSION__;

export { BODY_FIELDS } from './catalog/body-fields';
export type {
  BodyFieldName,
  BodyFieldRecord,
  BodyFieldRole,
  PlanarView,
  DescriptorFieldName,
} from './catalog/body-fields';
export { BODY_TYPES } from './catalog/body-types';
export type { BodyTypeName, BodyTypeRecord } from './catalog/body-types';
export { COLLISION_CORES } from './catalog/collision-cores';
export type { CollisionCoreName, CollisionCoreRecord } from './catalog/collision-cores';
export {
  ActiveCollisionTypes,
  ActiveEvents,
  ActiveHooks,
  SolverFlags,
  QueryFilterFlags,
} from './catalog/interaction';
export { EVENT_TYPES } from './catalog/events';
export type {
  BodyEventName,
  EventTypeName,
  EventTypeRecord,
  JointEventName,
  PairEventName,
} from './catalog/events';
export { INTEGRATOR_CATALOG } from './catalog/integrators';
export type { IntegratorName, IntegratorRecord } from './catalog/integrators';
export { JOINT_TYPES, JointAxesMask } from './catalog/joints';
export type {
  AngularMode,
  JointAxis,
  JointParamRecord,
  JointTypeName,
  JointTypeRecord,
  LinearMode,
} from './catalog/joints';
export { COMBINE_RULES, MATERIAL_FIELDS } from './catalog/materials';
export type { CombineRule, MaterialFieldName, MaterialFieldRecord } from './catalog/materials';
export { SHAPES } from './catalog/shapes';
export type { ShapeParamRecord, ShapeRecord, ShapeType } from './catalog/shapes';
export { VALUE_RULES } from './catalog/value-rules';
export type { ValueRule, ValueRuleRecord } from './catalog/value-rules';
export { COLLISION_DEFAULTS, SOLVER_DEFAULTS, SUPPORTED_DIMS, WORLD_DEFAULTS } from './config';
export type { CollisionDefaults, SolverDefaults, SupportedDims, WorldDefaults } from './config';
export type { BodyDescriptor, BodyHandle } from './types/body';
export type {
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
  MaterialRules,
  ColliderStore,
} from './types/collider';
export type {
  Aabb,
  BroadphaseState,
  ContactManifold,
  ContactPoint,
  RayHit,
} from './types/collision';
export type {
  BodyEvent,
  PairEvent,
  ContactForceEvent,
  HitEvent,
  JointThresholdEvent,
  PhysicsEvent,
} from './types/events';
export type {
  BodySolverOptions,
  CachedImpulse,
  CachedManifold,
  ContactSimplex,
  ContactSimplexState,
  SolverState,
  TouchingPair,
} from './types/solver';
export type {
  JointAxisControl,
  JointAxisControls,
  JointAxisMotor,
  JointConstraintTuning,
  JointDescriptor,
  JointEventThresholds,
  JointHandle,
  JointRecord,
  PlanetaryRecord,
  ClutchRecord,
  TorqueConverterRecord,
  ShaftEngineRecord,
  ShaftGearboxRecord,
  JointStore,
} from './types/joint';
export type { NumericInput, NumericOutput } from './types/numeric';
export type {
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
  Capsule2dShape,
  CapsuleShape,
  CircleShape,
  PolygonShape,
  RectangleShape,
  ShapeDescriptor,
  SphereShape,
} from './types/shape';
export type { BodyStore, World, WorldOptions } from './types/world';
