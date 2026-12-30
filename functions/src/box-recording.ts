/** Decode the framed command sections of local Box2D and Box3D recordings. */
import { planarMixer } from './box-chain-recycling';
import {
  OrderedSensors,
  sweepDiscovery,
  type BoxSweepState,
  type BoxSensorState,
  type BoxSensorEvent,
} from './box-sensors';
import { boxHostEdits } from './box-host-edits';
import { PlanarShapePool, type BoxShapeSlots } from './box-chain-slots';
import { SpatialDiscovery } from './box-discovery';
import { dropBoxProxies } from './dynamics/box-topology';
import { AwakeOrder } from './box-awake';
import { BoxIslands, type BoxBodyEvent, type BoxSleepEvent } from './box-islands';
import { proxyDiscovery, type BoxProxyState } from './box-proxies';
export type { BoxProxy, BoxProxyState } from './box-proxies';
import { boxPatchMixer, meshCallbacks } from './box-patch';
import {
  allocatedContacts,
  recordBoxImpulses,
  type SolverBatch,
  normalizedRotation,
  cachedConstraintInertia,
  mixContactPatches,
} from './dynamics/solver';
import { SOLVER_DEFAULTS } from '@danielsimonjr/physjs-core';
import { quaternionConjugate, quaternionMultiply } from '@danielsimonjr/mathts-functions';
import { getBodySolverOptions, setBodySolverOptions } from './world/body-solver';
import { BoxWorldControl, type BoxWorldSettings } from './box-world';
import { applyBoxWind } from './box-wind';
import { boxSweeps, wakeTouching } from './box-safety';
import {
  boxContactFilter,
  boxParentFilter,
  bindBoxFilters,
  readBoxFilter,
  refreshBoxProxy,
  projected,
  type BoxShapeFilter,
  type BoxCustomFilter,
} from './box-filters';
import { orderedContacts, BoxContactEvents, type BoxContactState } from './box-contact-events';
import { BoxHits, type BoxHitEvent } from './box-hits';
import { BoxTransitions, type BoxContactEvent } from './box-transitions';
import { BoxEvents, type BoxSubscriptions } from './box-events';
import { sweepPass, type SweepPass } from './collision/contact-simplex';
import { deferredSweeps, type SweepCallbacks } from './box-continuous';
import { stepSelected, type ContinuousImpact, type ContinuousOptions } from './world/continuous';
import { wakeSlot } from './dynamics/sleep';
import {
  addChain,
  getChainSegments,
  hasChain,
  removeChain,
  setChainMaterial,
} from './world/chains';
import type {
  BodyHandle,
  ChainHandle,
  ChainCornerPolicy,
  ColliderHandle,
  ContactManifold,
  World,
} from '@danielsimonjr/physjs-core';
import {
  setBodyContactRecycling,
  changeBodyRecycling,
  setContactRecycleDistance,
} from './collision/recycle';
import { createRecording, recordFrame } from './diagnostics';
import { applyAngularImpulse, applyForceAtPoint } from './dynamics/actions';
import { applyForce, applyTorque } from './dynamics/loads';
import { isSleeping, wakeBody } from './dynamics/sleep';
import {
  addBody,
  getBodyType,
  getPosition,
  getRotation,
  isBodyEnabled,
  removeBody,
  changeBodyEnabled,
  setAngularVelocity,
  setLinearVelocity,
  setPosition,
  setRotation,
} from './world/bodies';
import {
  addColliders,
  removeColliders,
  setColliderShapes,
  setColliderEventThresholds,
  setColliderMaterial,
  setCollisionGroups,
} from './world/colliders';
import {
  boxGeometry,
  readBoxGeometryEdit,
  type BoxGeometryEdit,
  boxPartFilters,
  boxRegistry,
  type BoxSensorGeometry,
  type BoxQueryTag,
} from './box-geometry';
import { queryKind, readBoxQuery, type BoxQuery } from './box-queries';
import type { BoxJointState } from './box-joint-image';
import {
  bindSurfaces,
  withUnusedSlotZero,
  boxSurface,
  boxMixer,
  boxMaterialEdits,
  replacementMaterials,
  type BoxMaterialEdit,
  coefficients,
  type BoxSurface,
  type BoxMixCallback,
} from './box-material';
import {
  BoxMass,
  chainTranslation,
  massPose,
  moveSleepingBody,
  localGeometry,
  type BoxBodyFrame,
} from './box-mass';
import { BoxJoints } from './box-joints';
import { requireSlot } from './world/handles';
import {
  getAxisLocks,
  installAxisLocks,
  setDamping,
  setGravity,
  sleepBody,
} from './world/mobility';
import { refreshBoxContacts, step } from './world/step';

/** Continuous impact with additional Box recovery data. */
export interface BoxContinuousImpact extends ContinuousImpact {
  /** Radius of the centroid proxy used to recover a deferred zero-time impact. */
  readonly recoveryRadius?: number;
  /** Native shape IDs when available, in the chosen callback order. */
  readonly shapeIdA?: bigint;
  readonly shapeIdB?: bigint;
  /** Native Box3D children and mesh or terrain faces when refining a sweep. */
  readonly childIndexA?: number;
  readonly childIndexB?: number;
  readonly triangleIndexA?: number;
  readonly triangleIndexB?: number;
}

/** One solved contact point in an ordered recording frame. All impulses are in N s. */
export interface BoxContactImpulse {
  readonly colliderA: ColliderHandle;
  readonly colliderB: ColliderHandle;
  /** Detection position and normal from A to B, in world coordinates. */
  readonly position: readonly number[];
  readonly normal: readonly number[];
  /** Relaxed impulse on the final pass, including restitution. */
  readonly normalImpulse: number;
  /** Sum of impulses transferred to B along the normal, across all passes. */
  readonly transferredNormalImpulse: number;
  /** Native manifold readback. Box3D includes each compression accumulator again. */
  readonly totalNormalImpulse: number;
}

function contactImpulses() {
  // Each substep retains exactly the same anchor objects. The order of
  // grouped mesh points can differ before and after relaxation.
  const totals = new Map<readonly number[], BoxContactImpulse>();
  return {
    record(points: SolverBatch['points'], compression: boolean) {
      for (const { contact, position, normal } of points) {
        const prior = totals.get(position);
        const impulse = compression ? 0 : normal.impulse;
        totals.set(position, {
          colliderA: contact.colliderA,
          colliderB: contact.colliderB,
          position: prior?.position ?? [...position],
          normal: prior?.normal ?? [...normal.linear],
          normalImpulse: impulse,
          transferredNormalImpulse: (prior?.transferredNormalImpulse ?? 0) + impulse,
          totalNormalImpulse: (prior?.totalNormalImpulse ?? 0) + normal.impulse,
        });
      }
    },
    finish() {
      const result = [...totals.values()];
      totals.clear();
      return result;
    },
  };
}

/** Settings for replaying a box recording. */
export interface BoxReplayOptions {
  /** 'box' schedules mixed contacts and joints in one ordered frame.
   * Uses Box rotation, deferred CCD and recorded contact settings. */
  readonly constraintOrder?: 'legacy' | 'box';
  /** Ordered replay only. Project locked speeds after the first velocity
   * solve. Relaxation can leave a nonzero velocity on a locked axis. */
  readonly motionLockTiming?: 'physical' | 'box';
  /** 'physical' applies the cached motor impulse once. Ordered Box3D replay can
   * reproduce 0.1.0's extra impulse, which can exceed the motor torque cap. */
  readonly wheelReplay?: 'physical' | 'box3d-0.1.0';
  /** Reproduce Box2D 3.2.0's retained warm impulses after switching off a
   * loaded distance spring or limit. The default clears inactive channels. */
  readonly distanceReplay?: 'physical' | 'box2d-3.2.0';
  /** Include native getter vectors and available planar separation and
   * drive gauges in ordered replay joint checkpoints. */
  readonly reportJointReactions?: boolean;
  /** Record native and physically transferred normal impulses on ordered frames. */
  readonly reportContactImpulses?: boolean;
  /** Reconstruct native hit events in ordered replay. Ordinary events are unchanged. */
  readonly reportHitEvents?: boolean;
  /** Report native manifold transitions in ordered replay with creation-time subscriptions. */
  readonly reportContactEvents?: boolean;
  /** Normalized Euler for native turns or the default exponential map. */
  readonly rotationIntegration?: 'exponential' | 'box';
  /** Native IDs exempt from the angular speed cap at the start of replay. */
  readonly fastRotation?: ReadonlySet<bigint>;
  /** Reuse verified sweep features during replay, independent of saved impulses. */
  readonly simplexCache?: NonNullable<ContinuousOptions['simplexCache']>;
  /** Indexed Box3D palette assignments captured separately by the host. */
  readonly materialEdits?: readonly BoxMaterialEdit[];
  /** Box3D host-only hull and mesh replacements. These precede palette writes at the same position. */
  readonly geometryEdits?: readonly BoxGeometryEdit[];
  /** Opt into a single biased weld sweep and post-motion relaxation for both dimensions. */
  readonly weldSolver?: 'iterative' | 'box';
  /** Corner ownership for Box2D chains created during replay. Existing bindings are unchanged. */
  readonly cornerPolicy?: ChainCornerPolicy;
  /** Shape allocation and chain bindings for Box2D segment IDs. */
  readonly shapeSlots?: BoxShapeSlots;
  /** Box3D positive groups honor all overrides by default. Set 'proxy' to model native target pruning. */
  readonly pairDiscovery?: 'groups' | 'proxy';
  /** Optional Box3D broadphase state supplied by a decoded image or a retained frame. */
  readonly proxyState?: BoxProxyState;
  /** Clip motion after a recorded frame and resolve contacts on the next frame, or split immediately (default). */
  readonly continuousResponse?: 'deferred' | 'immediate';
  /** Refine fast-body stops within the native tolerance band in deferred replay.
   * In Box2D subtract the unused fraction of gravity after clipping. */
  readonly toiRefinement?: 'conservative' | 'box';
  /** Report at detection (default), frame-end or in native sensor order with deferred sweeps. */
  readonly sensorTiming?: 'detection' | 'frame-end' | 'box';
  /** 'box' evaluates frame-end overlaps independently for each sensor,
   * including planar float witnesses, spatial leaf bounds and Box3D's
   * 64-point limit on visiting hulls. Requires sensorTiming 'box'.
   * The default 'pairs' mirrors both directions using full geometry. */
  readonly sensorCallbacks?: 'pairs' | 'box';
  /** Reproduce Box3D 0.1.0's zero-fraction reports for missed nonconvex
   * parents in sensorEvents only. Requires Box sensor timing and implies
   * Box sweep callbacks. Physical pairs and geometry remain unchanged. */
  readonly sensorMissReplay?: 'physical' | 'box3d-0.1.0';
  /** 'box' traverses each body's native shape list and target proxy trees.
   * Requires deferred CCD. Implied by sensorTiming 'box'. */
  readonly sweepOrder?: 'legacy' | 'box';
  /** 'box' visits the target first in customFilter and preContinuous.
   * Filters use the native endpoint boxes plus any actual intermediate
   * impacts. With Box sensor timing, padded misses reserve sensor slots
   * before final clipping. Implies ordered, deferred sweeps. */
  readonly sweepCallbacks?: 'handles' | 'box';
  /** Opt into frame-wide Box island sleep, wake and body move reports.
   * Requires deferred CCD and implies sweepOrder 'box'. */
  readonly sleepOrder?: 'legacy' | 'box';
  /** Retained sweep ordering for physical-only checkpoints. When using
   * sensorTiming 'box' pass sensorState instead, which includes this data. */
  readonly sweepState?: BoxSweepState;
  /** Native directional visitors and proxy order retained by sensorTiming 'box'. */
  readonly sensorState?: BoxSensorState;
  /** Sample solid event switches at each detection (default) or once per native contact lifetime. */
  readonly contactSubscriptions?: 'detection' | 'creation';
  /** 'box' samples the custom filter and discrete preSolve subscriptions once
   * when allocating a solid contact. Sweeps retain the current switches.
   * With Box contact recycling, translating ball pairs can keep empty
   * manifolds across a short approach. Retained ball and supported chain
   * pairs skip preSolve until a full clip. Box2D mixes those pairs at
   * allocation and on fresh clips. Chains require box2d corners.
   * Box3D samples material before preSolve and skips fresh round gaps.
   * Its discrete mesh and height-field contacts mix per retained point
   * and bypass preSolve. Use detection mode to keep a per-triangle veto.
   * Requires ordered constraints and creation-time contact subscriptions. */
  readonly contactCallbacks?: 'detection' | 'box';
  /** 'box' keeps previously solved convex contacts through short axial gaps
   * and retains effective Box3D materials with transported mesh patches.
   * Requires ordered constraints and creation-time contact subscriptions. */
  readonly contactRecycling?: 'conservative' | 'box';
  /** Padded proxies and latched switches from a native image or retained frame. */
  readonly contactState?: BoxContactState;
  /** Also apply the Box contact model in recordings with default contact tuning. */
  readonly useContactDefaults?: boolean;
  /** Pure veto of a subscribed sweep. In 3D preSolve supplies the fallback. */
  readonly preContinuous?: (hit: BoxContinuousImpact) => boolean;
  /** Initial surface motion and user material IDs by PhysJS collider handle. */
  readonly surfaces?: ReadonlyMap<ColliderHandle, BoxSurface>;
  /** Pure symmetric host mixers. Calls can repeat on trial steps. */
  readonly frictionCallback?: BoxMixCallback;
  readonly restitutionCallback?: BoxMixCallback;
  /** Full-width native filters by PhysJS collider handle. */
  readonly shapeFilters?: ReadonlyMap<ColliderHandle, BoxShapeFilter>;
  /** Optional pure predicate for otherwise eligible pairs with custom filtering enabled. */
  readonly customFilter?: BoxCustomFilter;
  /** Native local mass poses keyed by PhysJS body handle. Missing means identity. */
  readonly bodyFrames?: ReadonlyMap<BodyHandle, BoxBodyFrame>;
  /** PhysJS solid handles held out of mass updates until a native rebuild. */
  readonly pendingMass?: ReadonlySet<ColliderHandle>;
  /** Gravity settings saved for native zero-mass bodies, by PhysJS handle. */
  readonly inactiveGravityScales?: ReadonlyMap<BodyHandle, number>;
  /** Pending Box3D world-space inverse tensors, column-major by PhysJS body. */
  readonly pendingWorldInertia?: ReadonlyMap<BodyHandle, readonly number[]>;
  /** Subscribed sensor visitors from a retained frame, in PhysJS handles. */
  readonly sensorVisitors?: ReadonlyMap<ColliderHandle, readonly ColliderHandle[]>;
  /** Per-shape event settings from a native image. */
  readonly subscriptions?: ReadonlyMap<bigint, BoxSubscriptions>;
  /** A pure predicate on subscribed nonsensor pairs. CCD may repeat trial calls. */
  readonly preSolve?: (contact: ContactManifold) => boolean;
  /** Optional Box2D motion thresholds by native body ID. */
  readonly safetyFactors?: ReadonlyMap<bigint, number>;
  /** Initial world response settings from the recording image. */
  readonly config?: Readonly<BoxWorldSettings>;
  /** Non-unit Box3D explosion multipliers keyed by native shape ID. */
  readonly explosionScales?: ReadonlyMap<bigint, number>;
  /** Native stored IDs for bodies present when recording started. */
  readonly bodies?: ReadonlyMap<bigint, BodyHandle>;
  /** Dormant settings and IDs of pre-existing joints returned by decodeBoxSnapshot. */
  readonly jointState?: ReadonlyMap<bigint, BoxJointState>;
  /** Native chain IDs already present in the planar world. */
  readonly chains?: ReadonlyMap<bigint, ChainHandle>;
  /** IDs for native shapes already in the initial world, including multi-collider surfaces. */
  readonly shapeParts?: ReadonlyMap<bigint, readonly ColliderHandle[]>;
  /** Speed above which enabled shapes report hit events. Default 1 m/s. */
  readonly hitSpeedThreshold?: number;
  /** Initial native continuous-motion switch. Replay sweeps bodies marked as bullets. */
  readonly continuous?: boolean;
  /** Maximum retained frames, including the starting state. Default 600. */
  readonly capacity?: number;
  /** PhysJS stepper for positive-duration substeps or ordered frames, e.g. createWasmStepper(). */
  readonly advance?: typeof step;
}

type Source = Uint8Array | ArrayBuffer;
function open(source: Source) {
  const data =
    source instanceof Uint8Array
      ? new DataView(source.buffer, source.byteOffset, source.byteLength)
      : new DataView(source);
  const magic = data.getUint32(0, true);
  const planar = magic === 0x43523242;
  if (!planar && magic !== 0x43523342) throw new RangeError('expected B2RC or B3RC recording');
  const version = data.getUint16(4, true) + '.' + data.getUint16(6, true);
  if (
    version !== (planar ? '3.13' : '2.2') ||
    data.getUint8(planar ? 18 : 9) !== 0 ||
    data.getFloat32(12, true) !== 1
  )
    throw new RangeError('unsupported Box recording version, byte order or length scale');
  const snapshotBytes = Number(data.getBigUint64(24, true));
  const begin = (planar ? 32 : 48) + snapshotBytes;
  const end = planar ? data.byteLength : Number(data.getBigUint64(32, true));
  const registryBytes = planar ? 0 : Number(data.getBigUint64(40, true));
  if (begin > end || end + registryBytes !== data.byteLength)
    throw new RangeError('invalid Box recording bounds');
  const dims = planar ? 2 : 3;
  return { data, begin, end, dims, version, snapshotBytes, registryBytes } as const;
}

function* records(file: ReturnType<typeof open>) {
  const { data, begin, end } = file;
  let offset = begin;
  while (offset < end) {
    if (offset + 4 > end) throw new RangeError('truncated Box record header');
    const header = data.getUint32(offset, true);
    const opcode = header & 255;
    const size = header >>> 8;
    const next = offset + 4 + size;
    if (next > end) throw new RangeError('truncated Box record payload');
    yield {
      opcode,
      offset,
      payload: new DataView(data.buffer, data.byteOffset + offset + 4, size),
    };
    offset = next;
  }
}

/** Inspect framing without executing commands or interpreting native world memory. */
export function inspectBoxRecording(source: Source) {
  const file = open(source);
  const { dims, version, snapshotBytes, registryBytes } = file;
  const queryTags = new Map<bigint, BoxQueryTag>();
  const geometryKinds = boxRegistry(file.data, file.end, queryTags).map((entry) => entry.kind);
  const operations = new Map<number, number>();
  let frames = 0;
  for (const { opcode } of records(file)) {
    operations.set(opcode, (operations.get(opcode) ?? 0) + 1);
    if (opcode === 0x80) frames++;
  }
  return {
    dims,
    version,
    snapshotBytes,
    registryBytes,
    frames,
    operations,
    geometryKinds,
    queryTags,
  };
}

class Payload {
  at = 0;
  constructor(
    readonly view: DataView,
    readonly dims: 2 | 3
  ) {}
  skip(size: number) {
    const start = this.at;
    this.at += size;
    if (this.at > this.view.byteLength) throw new RangeError('short command');
    return start;
  }
  id() {
    return this.view.getBigUint64(this.skip(8), true);
  }
  int() {
    return this.view.getInt32(this.skip(4), true);
  }
  flag() {
    const x = this.view.getUint8(this.skip(1));
    if (x > 1) throw new RangeError('invalid flag');
    return x === 1;
  }
  number() {
    const value = this.view.getFloat32(this.skip(4), true);
    if (!Number.isFinite(value)) throw new RangeError('non-finite value');
    return value;
  }
  vec() {
    return Array.from({ length: this.dims }, () => this.number());
  }
  angular() {
    return this.dims === 2 ? [this.number()] : this.vec();
  }
  rotation() {
    const v = this.vec();
    if (this.dims === 3) return [this.number(), ...v];
    if (!v[0] && !v[1]) throw new RangeError('invalid rotation');
    return [Math.atan2(v[1]!, v[0]!)];
  }
  skipName() {
    const length = this.view.getUint16(this.skip(2), true);
    if (length !== 65535) this.skip(length);
  }
  bodyType() {
    const type = (['static', 'kinematic-velocity', 'dynamic'] as const)[this.int()];
    if (!type) throw new RangeError('invalid body type');
    return type;
  }
}

function newBody(
  world: World,
  r: Payload,
  bodies: Map<bigint, BodyHandle>,
  safety: Map<BodyHandle, number>,
  fastRotation: Set<BodyHandle>,
  deferLocks: boolean,
  islands?: BoxIslands
) {
  const type = r.bodyType();
  const position = r.vec(),
    rotation = r.rotation(),
    linearVelocity = r.vec(),
    angularVelocity = r.angular();
  const linearDamping = r.number(),
    angularDamping = r.number(),
    gravityScale = r.number();
  const sleepThreshold = r.number();
  const factor = world.dims === 2 ? r.number() : undefined;
  if (factor !== undefined && factor < 0) throw new RangeError('invalid safety factor');
  r.skipName();
  r.skip(8); // Native user data.
  const translation = Array.from({ length: world.dims }, () => r.flag());
  const angular = Array.from({ length: world.dims === 2 ? 1 : 3 }, () => r.flag());
  const canSleep = r.flag();
  const awake = r.flag(),
    bullet = r.flag(),
    enabled = r.flag();
  const allowFastRotation = r.flag();
  const recycle = r.flag();
  const id = r.id();
  if (bodies.has(id) || !id) throw new RangeError('invalid new body ID');
  const handle = addBody(world, {
    type,
    position,
    rotation,
    // Native disabled bodies have no velocity state, even if the
    // creation command supplied a nonzero initial velocity.
    enabled,
    ...(enabled && type !== 'static' && { linearVelocity, angularVelocity }),
    linearDamping,
    angularDamping,
    gravityScale,
  });
  if (translation.some(Boolean) || angular.some(Boolean))
    installAxisLocks(world, handle, { translation, rotation: angular }, deferLocks);
  if (type === 'dynamic')
    setBodySolverOptions(world, handle, {
      ccdEnabled: bullet,
      canSleep,
      sleepLinearSpeed: sleepThreshold,
      sleepAngularSpeed: sleepThreshold,
    });
  if (type !== 'dynamic' && islands)
    islands.registerPassive(
      handle,
      canSleep,
      sleepThreshold,
      type !== 'static' && enabled && !awake && canSleep
    );
  else if (enabled && !awake && canSleep) sleepBody(world, handle);
  if (!recycle) setBodyContactRecycling(world, handle, false);
  bodies.set(id, handle);
  islands?.observe(handle, id);
  if (allowFastRotation) fastRotation.add(handle);
  if (factor !== undefined) safety.set(handle, factor);
  return handle;
}

function material(r: Payload, materialIndex = 0) {
  const friction = r.number(),
    restitution = r.number(),
    rollingResistance = r.number();
  const velocity = r.angular();
  const surface = boxSurface(r.id(), velocity, materialIndex);
  r.skip(4); // Display colour. Native images align the next material separately.
  return { friction, restitution, rollingResistance, surface };
}

// Shared binary readers for the embedded snapshot. Not part of the public barrel.
export { open as openBoxFile, Payload, material as boxMaterial };

export function checkBoxCorners(value: ChainCornerPolicy | undefined) {
  if (value !== undefined && value !== 'unique' && value !== 'box2d')
    throw new RangeError('invalid Box2D corner policy');
}

export function checkBoxContactSubscriptions(value: BoxReplayOptions['contactSubscriptions']) {
  if (value !== undefined && value !== 'detection' && value !== 'creation')
    throw new RangeError('invalid Box contact subscriptions mode');
}

export function checkContactCallbacks(
  options: Pick<
    BoxReplayOptions,
    'contactCallbacks' | 'contactState' | 'contactSubscriptions' | 'constraintOrder'
  >
) {
  const mode = options.contactCallbacks;
  if (mode !== undefined && mode !== 'box' && mode !== 'detection')
    throw new RangeError('invalid Box contact callbacks');
  const frame = options.contactState?.filterFrame;
  if (frame !== undefined && (!Number.isSafeInteger(frame) || frame < 0 || mode === 'detection'))
    throw new RangeError('invalid Box contact filter checkpoint');
  if (frame === undefined && options.contactState?.filterMoves !== undefined)
    throw new RangeError('missing Box contact filter frame');
  const enabled = mode === 'box' || frame !== undefined;
  if (enabled && (options.constraintOrder !== 'box' || options.contactSubscriptions !== 'creation'))
    throw new RangeError(
      'Box contact callbacks require ordered constraints and creation-time subscriptions'
    );
  return enabled;
}

export function checkBoxRecycling(
  options: Pick<
    BoxReplayOptions,
    'contactRecycling' | 'contactState' | 'contactSubscriptions' | 'constraintOrder'
  >
) {
  const saved = options.contactState?.contactRecycling;
  const mode = options.contactRecycling;
  if (saved !== undefined && (saved !== 'box' || mode === 'conservative'))
    throw new RangeError('inconsistent Box recycling checkpoint');
  if (mode !== undefined && mode !== 'box' && mode !== 'conservative')
    throw new RangeError('invalid Box contact recycling');
  const enabled = (mode ?? saved) === 'box';
  if (enabled && (options.constraintOrder !== 'box' || options.contactSubscriptions !== 'creation'))
    throw new RangeError(
      'Box contact recycling requires ordered constraints and creation-time subscriptions'
    );
  return enabled;
}

export function checkSensorTiming(
  mode: BoxReplayOptions['sensorTiming'],
  callbacks?: BoxReplayOptions['sensorCallbacks']
) {
  if (callbacks !== undefined && callbacks !== 'box' && callbacks !== 'pairs')
    throw new RangeError('invalid Box sensor callbacks');
  if (callbacks === 'box' && mode !== 'box')
    throw new RangeError('Box sensor callbacks require Box sensor timing');
  if (mode !== undefined && mode !== 'detection' && mode !== 'frame-end' && mode !== 'box')
    throw new RangeError('invalid sensor timing');
}

/** Reject inconsistent checkpoint markers before interpreting historical
 * parent visits as physical part IDs. */
export function checkSensorMissReplay(
  options: Pick<
    BoxReplayOptions,
    'sensorTiming' | 'sensorMissReplay' | 'sensorState' | 'sweepCallbacks'
  >,
  dims: World['dims']
) {
  const saved = options.sensorState?.sensorMissReplay;
  const mode = options.sensorMissReplay;
  if (saved !== undefined && (saved !== 'box3d-0.1.0' || mode === 'physical'))
    throw new RangeError('inconsistent Box sensor miss checkpoint');
  if (mode !== undefined && mode !== 'physical' && mode !== 'box3d-0.1.0')
    throw new RangeError('invalid Box sensor miss replay');
  const historical = (mode ?? saved) === 'box3d-0.1.0';
  if (
    historical &&
    (dims !== 3 || options.sensorTiming !== 'box' || options.sweepCallbacks === 'handles')
  )
    throw new RangeError(
      'historical Box3D sensor misses require Box3D, Box sensor timing and Box sweep callbacks'
    );
  return historical;
}

export function checkSweepOrder(
  options: Pick<
    BoxReplayOptions,
    | 'sweepOrder'
    | 'sensorTiming'
    | 'continuousResponse'
    | 'sleepOrder'
    | 'toiRefinement'
    | 'sweepCallbacks'
  >
) {
  if (
    options.toiRefinement !== undefined &&
    options.toiRefinement !== 'box' &&
    options.toiRefinement !== 'conservative'
  )
    throw new RangeError('invalid Box time of impact refinement');
  const { sweepOrder, sensorTiming, continuousResponse, sleepOrder, sweepCallbacks } = options;
  if (sweepCallbacks !== undefined && sweepCallbacks !== 'box' && sweepCallbacks !== 'handles')
    throw new RangeError('invalid Box sweep callbacks');
  if (sweepCallbacks === 'box' && sweepOrder === 'legacy')
    throw new RangeError('Box sweep callbacks require Box sweep order');
  if (sleepOrder !== undefined && sleepOrder !== 'box' && sleepOrder !== 'legacy')
    throw new RangeError('invalid Box sleep order');
  if (sleepOrder === 'box' && sweepOrder === 'legacy')
    throw new RangeError('Box sleep order requires Box sweep order');
  if (sweepOrder !== undefined && sweepOrder !== 'legacy' && sweepOrder !== 'box')
    throw new RangeError('invalid Box sweep order');
  if (sensorTiming === 'box' && sweepOrder === 'legacy')
    throw new RangeError('Box sensor timing requires Box sweep order');
  const enabled =
    sweepOrder === 'box' ||
    sensorTiming === 'box' ||
    sleepOrder === 'box' ||
    sweepCallbacks === 'box';
  if (enabled && continuousResponse === 'immediate')
    throw new RangeError('Box sweep order requires deferred CCD');
  return enabled;
}

export function checkBoxOrder(
  options: Pick<
    BoxReplayOptions,
    | 'constraintOrder'
    | 'motionLockTiming'
    | 'wheelReplay'
    | 'distanceReplay'
    | 'reportJointReactions'
    | 'reportHitEvents'
    | 'reportContactEvents'
    | 'contactSubscriptions'
    | 'weldSolver'
    | 'rotationIntegration'
    | 'continuousResponse'
    | 'useContactDefaults'
  >,
  dims: 2 | 3
) {
  if (
    options.reportJointReactions !== undefined &&
    typeof options.reportJointReactions !== 'boolean'
  )
    throw new RangeError('invalid Box joint reaction setting');
  if (options.reportJointReactions && options.constraintOrder !== 'box')
    throw new RangeError('joint reaction reports require ordered Box' + dims + 'D replay');
  if (options.reportHitEvents !== undefined && typeof options.reportHitEvents !== 'boolean')
    throw new TypeError('expected a boolean hit event setting');
  if (options.reportHitEvents && options.constraintOrder !== 'box')
    throw new RangeError('hit event reports require ordered Box replay');
  if (options.reportContactEvents !== undefined && typeof options.reportContactEvents !== 'boolean')
    throw new TypeError('expected a boolean contact event setting');
  if (
    options.reportContactEvents &&
    (options.constraintOrder !== 'box' || options.contactSubscriptions !== 'creation')
  )
    throw new RangeError(
      'contact event reports require ordered Box replay and creation-time subscriptions'
    );
  const { motionLockTiming } = options;
  if (
    motionLockTiming !== undefined &&
    motionLockTiming !== 'physical' &&
    motionLockTiming !== 'box'
  )
    throw new RangeError('invalid motion lock timing');
  if (motionLockTiming === 'box' && options.constraintOrder !== 'box')
    throw new RangeError('Box motion lock timing requires ordered replay');
  const { distanceReplay } = options;
  if (
    distanceReplay !== undefined &&
    distanceReplay !== 'physical' &&
    distanceReplay !== 'box2d-3.2.0'
  )
    throw new RangeError('invalid distance replay setting');
  if (distanceReplay === 'box2d-3.2.0' && (dims !== 2 || options.constraintOrder !== 'box'))
    throw new RangeError('Box2D 3.2.0 distance mode requires ordered Box2D replay');
  const { wheelReplay } = options;
  if (wheelReplay !== undefined && wheelReplay !== 'physical' && wheelReplay !== 'box3d-0.1.0')
    throw new RangeError('invalid wheel replay setting');
  if (wheelReplay === 'box3d-0.1.0' && (dims !== 3 || options.constraintOrder !== 'box'))
    throw new RangeError('Box3D 0.1.0 wheel mode requires ordered Box3D replay');
  const { constraintOrder: mode } = options;
  if (mode !== undefined && mode !== 'legacy' && mode !== 'box')
    throw new RangeError('invalid Box constraint order');
  if (mode !== 'box') return false;
  if (
    options.weldSolver === 'iterative' ||
    options.rotationIntegration === 'exponential' ||
    options.continuousResponse === 'immediate' ||
    options.useContactDefaults === false
  )
    throw new RangeError(
      'ordered Box replay requires Box welds and rotation, deferred CCD and recorded contact settings'
    );
  return true;
}

export function checkBoxWeldSolver(value: BoxReplayOptions['weldSolver']) {
  if (value !== undefined && value !== 'box' && value !== 'iterative')
    throw new RangeError('invalid Box weld solver');
}

function newChain(
  masses: BoxMass,
  filters: Map<ColliderHandle, BoxShapeFilter>,
  surfaces: Map<ColliderHandle, BoxSurface>,
  world: World,
  body: BodyHandle,
  r: Payload,
  chains: Map<bigint, ChainHandle>,
  events: BoxEvents,
  cornerPolicy?: ChainCornerPolicy
) {
  r.skip(8);
  const count = r.int();
  if (count < 2 || count > (r.view.byteLength - r.at) / 8)
    throw new RangeError('invalid chain point count');
  const local = chainTranslation(masses.frames.get(body));
  const points = Array.from({ length: count }, () => local(r.vec()));
  const ghostBefore = local(r.vec()),
    ghostAfter = local(r.vec());
  const n = r.int();
  if (n !== 1 && n !== count && n !== count - 1)
    throw new RangeError('invalid chain material count');
  const materials = Array.from({ length: n }, () => material(r));
  const bits = readBoxFilter(r);
  const collisionGroups = projected(bits),
    closed = r.flag();
  const sensor = r.flag();
  const id = r.id();
  if (!id || chains.has(id)) throw new RangeError('invalid native chain ID');
  chains.set(
    id,
    addChain(world, body, points, {
      ...(cornerPolicy !== undefined && { cornerPolicy }),
      materials: materials.map(coefficients),
      collisionGroups,
      closed,
      ...(!closed && { ghostBefore, ghostAfter }),
    })
  );
  const handles = getChainSegments(world, chains.get(id)!);
  for (const [i, h] of handles.entries()) {
    filters.set(h, { ...bits, enableCustomFiltering: false });
    surfaces.set(h, materials[materials.length === 1 ? 0 : i]!.surface);
  }
  events.edit(handles, { sensor });
  return handles;
}

function newShape(
  masses: BoxMass,
  filters: Map<ColliderHandle, BoxShapeFilter>,
  surfaces: Map<ColliderHandle, BoxSurface>,
  world: World,
  body: BodyHandle,
  r: Payload,
  op: number,
  registry: ReturnType<typeof boxRegistry>,
  parts: Map<bigint, ColliderHandle[]>,
  scales: Map<bigint, number>,
  events: BoxEvents,
  hitSpeedThreshold: number,
  refine: boolean,
  directed: boolean,
  admission: boolean
) {
  r.skip(8);
  const count = world.dims === 3 ? r.int() : 0;
  if (count < 0 || count > (r.view.byteLength - r.at) / 36)
    throw new RangeError('invalid material count');
  const palette = Array.from({ length: count }, (_, i) => material(r, i));
  const base = material(r);
  const properties = palette[0] ?? base;
  const density = r.number();
  const explosionScale = world.dims === 3 ? r.number() : 1;
  const bits = readBoxFilter(r);
  const collisionGroups = projected(bits);
  const enableCustomFiltering = r.flag();
  const sensor = r.flag();
  const sensorEvents = r.flag(),
    contactEvents = r.flag();
  const hits = r.flag();
  const preSolve = r.flag();
  const invokeContacts = r.flag();
  const update = r.flag();
  const heightTriangles: number[] | undefined = world.dims === 3 && op === 0x44 ? [] : undefined;
  const order: number[] | undefined = (refine || admission) && op === 0x45 ? [] : undefined;
  const outer: BoxSensorGeometry | undefined =
    admission && op === 0x45 ? { children: [] } : directed && world.dims === 3 ? {} : undefined;
  const geometry = boxGeometry(r, op, registry, palette, false, heightTriangles, order, outer);
  const id = r.id();
  if (parts.has(id) || !id) throw new RangeError('invalid new shape ID');
  const asleep = isSleeping(world, body);
  const handles = masses.add(
    body,
    geometry.map(({ surface: _, ...part }) => ({
      ...coefficients(properties),
      ...part,
      density: density === 0 ? 1 : density,
      contributesMass:
        density !== 0 && part.shape.type !== 'segment2d' && part.shape.type !== 'triangle',
      sensor,
      ...(hits && { hitSpeedThreshold }),
      collisionGroups,
    })),
    update
  );
  if (asleep && !isSleeping(world, body)) sleepBody(world, body);
  if (explosionScale !== 1) scales.set(id, explosionScale);
  parts.set(id, handles);
  const bindings = boxPartFilters(
    {
      ...bits,
      enableCustomFiltering,
      shapeId: id,
      ...(op === 0x45 && { compound: true }),
      ...(refine && world.dims === 3 && op === 0x43 && { meshFace: true as const }),
    },
    geometry,
    heightTriangles,
    order,
    outer
  );
  for (const [i, h] of handles.entries()) {
    filters.set(h, bindings[i]!);
    surfaces.set(h, geometry[i]!.surface ?? properties.surface);
  }
  events.edit(handles, { sensor: sensorEvents, contact: contactEvents, preSolve });
  return { id, handles, invokeContacts: invokeContacts && op !== 0x45 };
}

function setHits(world: World, h: ColliderHandle, hits: boolean, hitSpeedThreshold: number) {
  const { contactForceThreshold } = world.colliders.byHandle.get(h)!;
  setColliderEventThresholds(world, h, {
    ...(hits && { hitSpeedThreshold }),
    ...(contactForceThreshold !== undefined && { contactForceThreshold }),
  });
}

function shapeCommand(
  masses: BoxMass,
  filters: Map<ColliderHandle, BoxShapeFilter>,
  surfaces: Map<ColliderHandle, BoxSurface>,
  world: World,
  handles: ColliderHandle[],
  events: BoxEvents,
  op: number,
  r: Payload,
  hitSpeedThreshold: number,
  discovery?: SpatialDiscovery,
  allocations?: BoxContactEvents,
  preserveProxy = false,
  changed?: Set<bigint>,
  islands?: BoxIslands
) {
  const planar = world.dims === 2;
  const first = handles[0]!;
  const previous = world.colliders.byHandle.get(first)!;
  if (op === (planar ? 0x5f : 0x5b)) return applyBoxWind(world, previous, r);
  const event = op - (planar ? 0x56 : 0x55);
  if (event >= 0 && event <= 2) {
    const key = (['sensor', 'contact', 'preSolve'] as const)[event]!;
    return events.edit(handles, { [key]: r.flag() });
  }
  if (op === 0x50) {
    const density = r.number();
    masses.density(previous.body, handles, density, r.flag());
  } else if (op === 0x51 || op === 0x52) {
    const value = r.number();
    // Native shape setters address slot zero, including on mesh shapes.
    const patch = op === 0x51 ? { friction: value } : { restitution: value };
    for (const h of handles) {
      const active = surfaces.get(h);
      if (active?.unusedSlotZero) {
        surfaces.set(h, withUnusedSlotZero(active, { ...active.unusedSlotZero, ...patch }));
      } else if (!active?.materialIndex) setColliderMaterial(world, h, patch);
    }
  } else if (planar && op === 0x53) {
    const id = r.id();
    for (const h of handles) surfaces.set(h, boxSurface(id, [surfaces.get(h)?.tangentSpeed ?? 0]));
  } else if (op === (planar ? 0x54 : 0x53)) {
    const settings = material(r);
    // A complete setter also restores slot zero on older checkpoints that
    // only retained the visible material bindings.
    if (!planar && handles.every((h) => surfaces.get(h)?.materialIndex)) {
      surfaces.set(first, withUnusedSlotZero(surfaces.get(first)!, settings));
      return;
    }
    for (const h of handles) {
      if (surfaces.get(h)?.materialIndex) continue;
      setColliderMaterial(world, h, coefficients(settings));
      const child = surfaces.get(h)?.compoundChild;
      surfaces.set(
        h,
        child ? Object.freeze({ ...settings.surface, compoundChild: child }) : settings.surface
      );
    }
  } else if (op === (planar ? 0x55 : 0x54)) {
    const filter = readBoxFilter(r);
    const reset = planar || r.flag();
    for (const h of handles) {
      const old = filters.get(h);
      if (
        old &&
        old.groupIndex === filter.groupIndex &&
        old.categoryBits === filter.categoryBits &&
        old.maskBits === filter.maskBits
      )
        continue;
      if (reset) {
        if (h === first) islands?.resetProxy(handles);
        allocations?.invalidate(h);
        if (h === first && handles.length > 1 && allocations?.retainFilters) {
          // Native filter regeneration walks one newest-first body list
          // across all children. Retire them before individual mask writes
          // can reorder the reusable slots by child ordinal.
          const parts = new Set(handles);
          dropBoxProxies(world, (handle) => parts.has(handle));
        }
        if (old?.shapeId !== undefined) changed?.add(old.shapeId);
        if (h === first && discovery) {
          discovery.detach(handles, true);
          discovery.attach(handles);
        }
      }
      const { proxyCategoryBits, ...binding } = old ?? { enableCustomFiltering: false };
      const leaf = proxyCategoryBits ?? old?.categoryBits;
      filters.set(h, {
        ...binding,
        ...filter,
        ...(!reset &&
          preserveProxy &&
          leaf !== undefined &&
          leaf !== filter.categoryBits && { proxyCategoryBits: leaf }),
      });
      const collisionGroups = projected(filter);
      if (!reset && allocations?.retainFilters) {
        // The native edit only writes the filter. In particular, it does
        // not retire the constraint, clear impulses or wake either body.
        world.colliders.byHandle.set(h, { ...world.colliders.byHandle.get(h)!, collisionGroups });
      } else setCollisionGroups(world, h, collisionGroups);
    }
  } else if (op === (planar ? 0x59 : 0x58)) {
    const hits = r.flag();
    for (const h of handles) setHits(world, h, hits, hitSpeedThreshold);
  } else throw new RangeError('unsupported shape command');
}

// PhysJS resets accumulators each step. The recorded force acts over the whole frame.
function frame(
  world: World,
  dt: number,
  count: number,
  advance: typeof step,
  continuous: boolean,
  safety: ReadonlyMap<BodyHandle, number>,
  accepts: ReturnType<typeof boxContactFilter>,
  response: BoxReplayOptions['continuousResponse'],
  preContinuous: ContinuousOptions['preContinuous'],
  bindings: ReadonlyMap<ColliderHandle, BoxShapeFilter>,
  sensors?: BoxEvents,
  hints?: SweepPass,
  boxTurn = false,
  mixed = false,
  sweepTree?: SpatialDiscovery,
  islands?: BoxIslands,
  refine = false,
  callbacks?: SweepCallbacks
) {
  if (dt < 0 || count < 1 || count > 1024)
    throw new RangeError('invalid frame time or substep count');
  // Native Step(0) updates pairs once without integrating, even if the
  // recording requests multiple substeps. Never run a zero-time sweep.
  if (dt === 0) {
    advance(world, dt);
    return [];
  }
  const { force, torque } = world.bodies.fields;
  const clip =
    continuous && (mixed || response === 'deferred')
      ? deferredSweeps(
          world,
          dt,
          safety,
          accepts,
          preContinuous,
          sensors,
          bindings,
          hints,
          sweepTree,
          refine,
          callbacks
        )
      : undefined;
  sweepTree?.beginMotion();
  // An ordered step integrates all passes on the same anchors and
  // reports one set of transitions. Run CCD only after that step.
  if (mixed) {
    advance(world, dt);
    if (clip) islands?.captureMotion();
    return clip?.() ?? [];
  }
  const bullets =
    !clip &&
    continuous &&
    [...(world.solver.bodyOptions?.values() ?? [])].some((b) => b.ccdEnabled);
  const sweeps =
    !clip && continuous && safety.size && world.colliders.byHandle.size > 1
      ? boxSweeps(world, safety)
      : undefined;
  const loads = count > 1 ? ([force.slice(), torque.slice()] as const) : undefined;
  for (let i = 0; i < count; i++) {
    if (i && loads) {
      force.set(loads[0]);
      torque.set(loads[1]);
    }
    if (sweeps || bullets)
      stepSelected(
        world,
        dt / count,
        { advance, onlyEnabled: !sweeps, ...(preContinuous && { preContinuous }) },
        (a, b, ma, mb, colliderA, colliderB) =>
          (!sweeps || sweeps(a, b, ma, mb)) && accepts({ colliderA, colliderB }),
        hints,
        boxTurn
      );
    else advance(world, dt / count);
  }
  if (clip) islands?.captureMotion();
  return clip?.() ?? [];
}

// Native SetLinearVelocity accepts the entire vector, including locked
// components, until position integration. An angular setter only changes spin.
function recordedVelocity(
  world: World,
  body: BodyHandle,
  value: number[],
  angular: boolean,
  deferLocks: boolean
) {
  const setter = angular ? setAngularVelocity : setLinearVelocity;
  if (!deferLocks || !world.locks?.has(body)) return setter(world, body, value);
  const start = 3 * requireSlot(world.bodies, body);
  const { linearVelocity, angularVelocity } = world.bodies.fields;
  const untouched = angular ? linearVelocity : angularVelocity;
  const saved = untouched.slice(start, start + 3);
  setter(world, body, value);
  untouched.set(saved, start);
  if (!angular) linearVelocity.set(value, start);
}

function targetTransform(
  world: World,
  body: BodyHandle,
  r: Payload,
  masses: BoxMass,
  deferLocks: boolean,
  islands?: BoxIslands
) {
  const { position: destination, rotation } = massPose(
      masses.frames.get(body),
      r.vec(),
      r.rotation()
    ),
    dt = r.number(),
    wake = r.flag();
  if (dt <= 0 || !isBodyEnabled(world, body) || getBodyType(world, body) === 'static') return;
  const from = getPosition(world, body),
    current = getRotation(world, body);
  const velocity = destination.map((x, i) => (x - from[i]!) / dt);
  let spin: number[];
  if (world.dims === 2) {
    const delta = rotation[0]! - current[0]!;
    spin = [Math.atan2(Math.sin(delta), Math.cos(delta)) / dt];
  } else {
    if (Math.abs(Math.hypot(...rotation) - 1) > 1e-4)
      throw new RangeError('invalid target rotation');
    // Box3D uses the vector part of the shortest relative quaternion, not its logarithm.
    const delta = quaternionMultiply(rotation, quaternionConjugate(current));
    spin = delta.slice(1).map((x) => (x * (delta[0]! < 0 ? -2 : 2)) / dt);
  }
  if (isSleeping(world, body)) {
    if (!wake) return;
    if (islands) {
      if (!islands.targetWakes(body, velocity, spin)) return;
    } else {
      const limits = getBodySolverOptions(world, body);
      if (
        Math.hypot(...velocity) < limits.sleepLinearSpeed &&
        Math.hypot(...spin) < limits.sleepAngularSpeed
      )
        return;
    }
  }
  setLinearVelocity(world, body, velocity);
  setAngularVelocity(world, body, spin);
  if (deferLocks && world.locks?.has(body)) {
    // Target transforms store both velocities directly.
    const start = 3 * requireSlot(world.bodies, body);
    world.bodies.fields.linearVelocity.set(velocity, start);
    world.bodies.fields.angularVelocity.set(spin, start + (world.dims === 2 ? 2 : 0));
  }
}

function bodyCommand(
  masses: BoxMass,
  world: World,
  body: BodyHandle,
  op: number,
  r: Payload,
  hitSpeedThreshold: number,
  mixed: boolean,
  orderedSweeps: boolean,
  recycling: boolean,
  deferLocks: boolean,
  islands?: BoxIslands
) {
  const planar = world.dims === 2;
  const slot = requireSlot(world.bodies, body);
  const fields = world.bodies.fields;
  const enabled = isBodyEnabled(world, body);
  const disable = planar ? 0x36 : 0x34;
  if (op === disable || op === disable + 1) {
    const next = op !== disable;
    if (next === enabled) return;
    // Box discards its velocity state on disable and creates a zero
    // state on enable. The simulation record retains pending loads.
    if (!next) islands?.disconnect(body, false);
    const start = world.events.length;
    changeBodyEnabled(world, body, next, mixed);
    islands?.finishProxyEdit(start, body);
    fields.linearVelocity.fill(0, 3 * slot, 3 * slot + 3);
    fields.angularVelocity.fill(0, 3 * slot, 3 * slot + 3);
    return;
  }
  if (op === (planar ? 0x38 : 0x36)) {
    const old = getAxisLocks(world, body);
    const translation = Array.from({ length: world.dims }, () => r.flag());
    const rotation = Array.from({ length: planar ? 1 : 3 }, () => r.flag());
    if (
      deferLocks &&
      translation.every((v, i) => v === old.translation[i]) &&
      rotation.every(
        (v, i) => v === (typeof old.rotation === 'boolean' ? old.rotation : old.rotation[i])
      )
    )
      return;
    installAxisLocks(world, body, { translation, rotation });
    // Box2D rebuilds on any lock change. Box3D rebuilds only when
    // switching between fully locked rotation and at least one free axis.
    if (
      (old.rotation === true) !== rotation.every(Boolean) ||
      (planar && translation.some((v, i) => v !== old.translation[i]))
    )
      masses.rebuild(body);
    return;
  }
  if (op === (planar ? 0x39 : 0x37))
    return setBodySolverOptions(world, body, { ccdEnabled: r.flag() });
  if (op === (planar ? 0x34 : 0x32)) {
    const canSleep = r.flag();
    if (islands) return islands.configure(body, canSleep);
    return setBodySolverOptions(world, body, { canSleep });
  }
  if (op === (planar ? 0x35 : 0x33)) {
    const value = r.number();
    if (islands) return islands.configure(body, undefined, value);
    return setBodySolverOptions(world, body, { sleepLinearSpeed: value, sleepAngularSpeed: value });
  }
  if (op === (planar ? 0x3a : 0x38)) return changeBodyRecycling(world, body, r.flag(), recycling);
  if (op === 0x20) {
    const pose = massPose(masses.frames.get(body), r.vec(), r.rotation());
    masses.inertia.pending.delete(body);
    if (orderedSweeps && isSleeping(world, body)) return moveSleepingBody(world, slot, pose);
    const timer = fields.sleepTimer[slot]!;
    setPosition(world, body, pose.position);
    setRotation(world, body, pose.rotation);
    if (islands) fields.sleepTimer[slot] = timer;
    return;
  }
  if (op === 0x21) {
    const velocity = r.vec();
    if (
      enabled &&
      getBodyType(world, body) !== 'static' &&
      !(orderedSweeps && isSleeping(world, body) && !velocity.some(Boolean))
    )
      recordedVelocity(world, body, velocity, false, deferLocks);
    return;
  }
  if (op === 0x22) {
    const type = r.bodyType();
    if (type !== getBodyType(world, body) && islands)
      return islands.retype(body, () => masses.type(body, type));
    return masses.type(body, type);
  }
  if (op === 0x23) return r.skipName();
  if (op === 0x24) {
    const velocity = r.angular();
    if (
      enabled &&
      getBodyType(world, body) !== 'static' &&
      !(orderedSweeps && isSleeping(world, body) && !velocity.some(Boolean))
    )
      recordedVelocity(world, body, velocity, true, deferLocks);
    return;
  }
  if (op === 0x25) return targetTransform(world, body, r, masses, deferLocks, islands);
  if (op === (planar ? 0x3c : 0x39)) {
    const hits = r.flag();
    for (const [h, c] of world.colliders.byHandle)
      if (c.body === body) setHits(world, h, hits, hitSpeedThreshold);
    return;
  }
  if (planar && op === 0x29) {
    fields.force.fill(0, 3 * slot, 3 * slot + 3);
    fields.torque.fill(0, 3 * slot, 3 * slot + 3);
    return;
  }
  const code = planar && op >= 0x2a ? op - 1 : op;
  if (code >= 0x26 && code <= 0x2b) {
    const value = code === 0x28 || code === 0x2b ? r.angular() : r.vec();
    const point = code === 0x26 || code === 0x29 ? r.vec() : undefined;
    const wake = r.flag();
    if (!enabled || (!wake && isSleeping(world, body))) return;
    if (code === 0x26) return applyForceAtPoint(world, body, value, point!);
    if (code === 0x27) return applyForce(world, body, value);
    if (code === 0x28) return applyTorque(world, body, value);
    if (code === 0x2b) return applyAngularImpulse(world, body, value);
    return masses.inertia.impulse(body, value, point);
  }
  if (code === 0x2c) {
    const mass = r.number(),
      center = r.vec();
    const tensor = Array.from({ length: planar ? 1 : 9 }, () => r.number());
    return masses.manual(body, mass, center, tensor);
  }
  if (code === 0x2d) return masses.rebuild(body);
  if (code === 0x2e) return setDamping(world, body, r.number(), fields.angularDamping[slot]!);
  if (code === 0x2f) return setDamping(world, body, fields.linearDamping[slot]!, r.number());
  if (code === 0x30) return masses.gravity(body, r.number());
  if (code === 0x31) {
    const awake = r.flag();
    if (!enabled) return;
    if (islands) return islands.setAwake(body, awake);
    return awake ? wakeBody(world, body) : sleepBody(world, body);
  }
  throw new RangeError('unsupported body command');
}

/** Replay supported native commands on a private copy of the matching initial PhysJS world.
 * Only use trusted recordings. Native solver snapshots and state hashes stay opaque.
 */
export function replayBoxCommands(source: Source, initial: World, options: BoxReplayOptions = {}) {
  const file = open(source);
  if (file.dims !== initial.dims) throw new RangeError('wrong Box recording dimension');
  const world = structuredClone(initial);
  const sweepState = options.sensorState ?? options.sweepState;
  const bodies = new Map(options.bodies ?? sweepState?.bodies);
  const masses = new BoxMass(
    world,
    options.bodyFrames,
    options.pendingMass,
    options.inactiveGravityScales,
    options.pendingWorldInertia
  );
  for (const handle of bodies.values()) masses.sync(handle);
  const joints = new BoxJoints(
    world,
    masses.frames,
    options.wheelReplay === 'box3d-0.1.0',
    options.reportJointReactions,
    options.distanceReplay === 'box2d-3.2.0'
  );
  masses.onReframe = (body) => joints.refresh(body);
  if (options.jointState) joints.restore(options.jointState, false);
  const slots = sweepState?.shapeSlots ?? options.shapeSlots;
  const chains = new Map(options.chains ?? slots?.chains);
  if (new Set(chains.values()).size !== chains.size)
    throw new RangeError('duplicate chain binding');
  for (const [key, handle] of chains)
    if (world.dims !== 2 || !key || !hasChain(world, handle))
      throw new RangeError('invalid chain binding');
  const tags = new Map<bigint, BoxQueryTag>();
  const registry = boxRegistry(file.data, file.end, tags);
  const queries: BoxQuery[] = [];
  let pendingTag: BoxQueryTag | undefined;
  if (
    options.rotationIntegration !== undefined &&
    options.rotationIntegration !== 'box' &&
    options.rotationIntegration !== 'exponential'
  )
    throw new RangeError('invalid Box rotation integration');
  const mixed = checkBoxOrder(options, file.dims);
  const deferLocks = options.motionLockTiming === 'box';
  if (
    options.reportContactImpulses !== undefined &&
    typeof options.reportContactImpulses !== 'boolean'
  )
    throw new TypeError('expected a boolean contact impulse setting');
  if (options.reportContactImpulses && !mixed)
    throw new RangeError('contact impulse diagnostics require ordered Box replay');
  const impulses = options.reportContactImpulses ? contactImpulses() : undefined;
  const contactImpulseHistory = new Map<number, readonly BoxContactImpulse[]>();
  const boxTurn = mixed || options.rotationIntegration === 'box';
  if (boxTurn && world.integrator !== 'semi-implicit-euler')
    throw new RangeError('Box rotation integration requires semi-implicit Euler');
  const hints = sweepPass(options.simplexCache, world.dims === 2);
  let afterFrame = 0;
  const shapeParts = new Map<bigint, ColliderHandle[]>();
  const bound = new Set<ColliderHandle>();
  const initialParts =
    options.shapeParts ?? (slots && [...slots.live].map(([key, h]) => [key, [h]] as const));
  for (const [key, handles] of initialParts ?? []) {
    if (!key || !handles.length) throw new RangeError('invalid shape binding');
    const body = world.colliders.byHandle.get(handles[0]!)?.body;
    for (const h of handles) {
      if (body === undefined || world.colliders.byHandle.get(h)?.body !== body || bound.has(h))
        throw new RangeError('invalid shape binding');
      bound.add(h);
    }
    shapeParts.set(key, [...handles]);
  }
  const pool = slots && new PlanarShapePool(world, slots, shapeParts, chains);
  for (const callback of [options.frictionCallback, options.restitutionCallback])
    if (callback !== undefined && typeof callback !== 'function')
      throw new TypeError('expected a Box material callback');
  checkBoxWeldSolver(options.weldSolver);
  checkBoxCorners(options.cornerPolicy);
  const shapeFilters = bindBoxFilters(world, shapeParts, options.shapeFilters);
  const surfaces = bindSurfaces(world, options.surfaces, shapeParts, shapeFilters);
  const filtered = boxContactFilter(world, shapeFilters, options.customFilter);
  if (
    options.pairDiscovery !== undefined &&
    options.pairDiscovery !== 'groups' &&
    options.pairDiscovery !== 'proxy'
  )
    throw new RangeError('invalid Box pair discovery');
  const proxies =
    options.pairDiscovery === 'proxy'
      ? proxyDiscovery(world, shapeParts, shapeFilters, options.proxyState)
      : undefined;
  checkSensorTiming(options.sensorTiming, options.sensorCallbacks);
  const admission = checkContactCallbacks(options);
  const recycling = checkBoxRecycling(options);
  const directed = options.sensorCallbacks === 'box';
  const custom = options.customFilter;
  const sensorFilter = directed
    ? boxParentFilter(world, shapeFilters, custom, 'sensorQuery')
    : undefined;
  // Directional sensor queries and allocation-time contact filters each
  // own their host decision. Always apply the full-width mask first.
  const discrete =
    (directed || admission) && custom
      ? boxContactFilter(
          world,
          shapeFilters,
          (a, b) => (a.sensor || b.sensor ? directed : admission) || custom(a, b)
        )
      : filtered;
  const accepts: typeof filtered = proxies
    ? (pair) => proxies.admits(pair.colliderA, pair.colliderB) && discrete(pair)
    : discrete;
  const ordered = options.sensorTiming === 'box';
  if (options.sensorState && !ordered)
    throw new RangeError('sensor state requires Box sensor timing');
  const orderedSweeps = checkSweepOrder(options);
  const misses = checkSensorMissReplay(options, world.dims)
    ? new Map<ColliderHandle, ColliderHandle[]>()
    : undefined;
  const callbacks: SweepCallbacks | undefined =
    options.sweepCallbacks === 'box' || misses
      ? { filter: !!options.customFilter, sensorSlots: ordered, misses }
      : undefined;
  const sweepFilter =
    callbacks && options.customFilter
      ? boxParentFilter(world, shapeFilters, options.customFilter, 'sweep')
      : filtered;
  if (options.sweepState && (!orderedSweeps || ordered))
    throw new RangeError('sweep state requires Box sweep order without Box sensor timing');
  const frameSensors = ordered || options.sensorTiming === 'frame-end';
  checkBoxContactSubscriptions(options.contactSubscriptions);
  // Body integration buffers Box3D moves in solver order even with CCD
  // turned off. Sharing the awake list does not change the sweep mode.
  const admissionOrder = admission && world.dims === 3;
  const savedOrder = options.contactState?.awakeBodies;
  if (savedOrder !== undefined && !admissionOrder)
    throw new RangeError('unexpected Box contact awake order');
  const awake =
    orderedSweeps || admissionOrder
      ? new AwakeOrder(world, bodies, sweepState, savedOrder)
      : undefined;
  const islands =
    options.sleepOrder === 'box'
      ? new BoxIslands(world, bodies, awake!, masses.frames, mixed, sweepState?.sleep)
      : undefined;
  if (islands) masses.onExtent = (b, update) => islands.motion.mass(b, update);
  const traversal = sweepState ?? (proxies ? options.proxyState?.traversal : undefined);
  const tree = traversal && sweepDiscovery(world, shapeParts, traversal);
  const launchBounds = callbacks ? structuredClone(new Map(sweepState?.launchBounds)) : undefined;
  const discovery =
    orderedSweeps ||
    (mixed && world.dims === 3) ||
    (proxies && (tree || !options.proxyState?.shapes.size))
      ? new SpatialDiscovery(
          world,
          shapeParts,
          tree,
          traversal?.bodyShapes,
          awake,
          (directed || callbacks || proxies || admission) && world.dims === 3
            ? { frames: masses.frames, filters: shapeFilters }
            : undefined,
          launchBounds
        )
      : undefined;
  proxies?.validate(discovery);
  // b2Body_WakeTouching traverses the allocated body list even if no
  // contact events are requested. Never sample a per-detection custom
  // callback on speculative broadphase candidates solely for this list.
  const wakeList = world.dims === 2 && !!islands && !mixed;
  const contacts =
    options.contactSubscriptions === 'creation'
      ? new BoxContactEvents(
          world,
          shapeParts,
          surfaces,
          accepts,
          options.contactState,
          discovery,
          admission
            ? {
                filters: shapeFilters,
                custom,
                ...(admissionOrder && { awakeBodies: awake!.order }),
              }
            : undefined,
          recycling,
          wakeList
        )
      : undefined;
  // The sleep-only tracker supplies the same proxy lifecycle to edits.
  // With an ordered graph the solver owns this allocation instead.
  const wakeContacts =
    wakeList && !contacts && !custom
      ? new BoxContactEvents(
          world,
          shapeParts,
          surfaces,
          accepts,
          sweepState?.sleep?.wakeContacts,
          discovery,
          undefined,
          false,
          true
        )
      : undefined;
  let stagedContacts: BoxContactEvents | undefined = wakeContacts;
  const transitions =
    options.reportContactEvents && contacts
      ? new BoxTransitions(world, contacts, shapeFilters, options.contactState)
      : undefined;
  const hits = options.reportHitEvents ? new BoxHits(world, shapeFilters, surfaces) : undefined;
  const detects: typeof filtered =
    admission && contacts
      ? (pair) => {
          const policy = contacts.policy(pair.colliderA, pair.colliderB);
          return policy === 'resident' || (policy !== false && accepts(pair));
        }
      : accepts;
  const events = new BoxEvents(
    world,
    shapeParts,
    islands ? (pair) => islands.detects(pair) && detects(pair) : detects,
    options.subscriptions,
    options.preSolve,
    contacts
  );
  if (options.sensorVisitors !== undefined)
    events.restoreVisitors(options.sensorVisitors, directed);
  const orderedSensors = ordered
    ? new OrderedSensors(
        world,
        shapeParts,
        events.visitors(),
        { frames: masses.frames, filters: shapeFilters, surfaces },
        options.sensorState,
        misses
      )
    : undefined;
  if (orderedSensors && options.sensorState && !options.sensorVisitors)
    events.restoreVisitors(
      options.sensorState.childVisitors !== undefined
        ? orderedSensors.restoreChildren(options.sensorState.childVisitors)
        : orderedSensors.bindings((a, b) => events.wantsSensor(a, b), directed),
      directed
    );
  if (
    options.continuousResponse !== undefined &&
    options.continuousResponse !== 'deferred' &&
    options.continuousResponse !== 'immediate'
  )
    throw new RangeError('invalid continuous response');
  if (options.useContactDefaults !== undefined && typeof options.useContactDefaults !== 'boolean')
    throw new TypeError('expected boolean useContactDefaults');
  const decide = options.preContinuous ?? (world.dims === 3 ? options.preSolve : undefined);
  if (decide !== undefined && typeof decide !== 'function')
    throw new TypeError('expected preContinuous callback');
  if (
    options.toiRefinement === 'box' &&
    !mixed &&
    !orderedSweeps &&
    options.continuousResponse !== 'deferred'
  )
    throw new RangeError('Box time of impact refinement requires deferred CCD');
  const preContinuous =
    decide &&
    ((hit: ContinuousImpact) => {
      const { colliderA: a, colliderB: b } = hit;
      if (!events.subscriptions.get(a)?.preSolve && !events.subscriptions.get(b)?.preSolve)
        return true;
      const fa = shapeFilters.get(a);
      const fb = shapeFilters.get(b);
      const shapeIdA = fa?.shapeId;
      const shapeIdB = fb?.shapeId;
      const refine = options.toiRefinement === 'box';
      const accept = decide({
        ...hit,
        ...(shapeIdA !== undefined && { shapeIdA }),
        ...(shapeIdB !== undefined && { shapeIdB }),
        ...(refine && fa?.childIndex !== undefined && { childIndexA: fa.childIndex }),
        ...(refine && fb?.childIndex !== undefined && { childIndexB: fb.childIndex }),
        ...(refine && fa?.triangleIndex !== undefined && { triangleIndexA: fa.triangleIndex }),
        ...(refine && fb?.triangleIndex !== undefined && { triangleIndexB: fb.triangleIndex }),
      });
      if (typeof accept !== 'boolean') throw new TypeError('preContinuous must return a boolean');
      return accept;
    });
  const fastRotation = new Set<BodyHandle>();
  for (const id of options.fastRotation ?? sweepState?.fastRotation ?? []) {
    const handle = bodies.get(id);
    if (handle === undefined) throw new RangeError('invalid fast rotation binding');
    fastRotation.add(handle);
  }
  let frameDuration = 0,
    passes = 1;
  const safety = new Map<BodyHandle, number>();
  for (const source of [sweepState?.safetyFactors, options.safetyFactors])
    for (const [id, factor] of source ?? []) {
      const body = bodies.get(id);
      if (world.dims !== 2 || body === undefined || !Number.isFinite(factor) || factor < 0)
        throw new RangeError('invalid safety factor binding');
      safety.set(body, factor);
    }
  function motionSettings() {
    const rotated = new Set<bigint>();
    const factors = new Map<bigint, number>();
    for (const [id, body] of bodies) {
      if (fastRotation.has(body)) rotated.add(id);
      const factor = safety.get(body);
      if (factor !== undefined) factors.set(id, factor);
    }
    return { fastRotation: rotated, safetyFactors: factors };
  }
  const control = new BoxWorldControl(
    world,
    shapeParts,
    masses,
    shapeFilters,
    options.config,
    options.explosionScales
  );
  const advance = options.advance ?? step;
  const nativeMesh =
    admission &&
    world.dims === 3 &&
    (options.preSolve || options.frictionCallback || options.restitutionCallback)
      ? meshCallbacks(shapeFilters, surfaces, options.frictionCallback, options.restitutionCallback)
      : undefined;
  const planar =
    admission &&
    recycling &&
    world.dims === 2 &&
    (options.preSolve || options.frictionCallback || options.restitutionCallback)
      ? planarMixer(world, surfaces, options.frictionCallback, options.restitutionCallback)
      : undefined;
  const patches =
    world.dims === 3
      ? boxPatchMixer(shapeFilters, surfaces, mixed, contacts?.separation, nativeMesh)
      : undefined;
  const substep: typeof step = (destination, dt, timing) => {
    if (destination === world && wakeContacts) wakeContacts.refresh(() => false);
    if (destination === world && (contacts || mixed)) {
      transitions?.prepare(afterFrame + 1);
      events.prepare(afterFrame + 1, mixed);
    }
    if (dt > 0 && (!mixed || passes === 1)) masses.inertia.beforeSubstep(destination, dt);
    const run = dt === 0 ? refreshBoxContacts : advance;
    const mix = boxMixer(
      destination,
      masses.frames,
      surfaces,
      options.frictionCallback,
      options.restitutionCallback
    );
    const material = contacts?.separation?.mixer(mix) ?? mix;
    const motion = nativeMesh && boxMixer(destination, masses.frames, surfaces);
    const reports = events.hooks(
      nativeMesh ? material : undefined,
      nativeMesh && motion
        ? (m) => (nativeMesh.handles(destination, m) ? (motion(m) ?? {}) : undefined)
        : undefined,
      destination === world ? planar : undefined
    );
    run(destination, dt, {
      ...timing,
      ...control.hooks(options.useContactDefaults, mixed ? passes : undefined, deferLocks),
      ...(dt > 0 &&
        boxTurn && {
          [normalizedRotation]: { maxSpeed: Math.PI / (4 * frameDuration), fastRotation },
        }),
      ...(masses.inertia.pending.size && { [cachedConstraintInertia]: masses.inertia.pending }),
      ...reports,
      ...(destination === world &&
        (impulses || hits) && {
          [recordBoxImpulses]: (points: SolverBatch['points'], compression: boolean) => {
            impulses?.record(points, compression);
            hits?.record(points);
          },
        }),
      ...(mixed && {
        [allocatedContacts]: (current: World) => {
          const active =
            contacts ??
            stagedContacts ??
            orderedContacts(current, shapeParts, surfaces, accepts, discovery);
          if (active === stagedContacts) {
            active.refresh(() => false, true);
            stagedContacts = undefined;
          }
          if (hits) hits.contacts = active;
          return active;
        },
      }),
      ...(patches && { [mixContactPatches]: patches }),
      ...joints.hooks(
        mixed || options.weldSolver === 'box',
        destination === world,
        afterFrame + 1,
        mixed
      ),
      preSolve: reports.preSolve ?? material,
    });
    if (destination === world) {
      if (mixed && dt > 0) joints.disabledReactions(passes / dt);
      events.commit(afterFrame + 1, frameSensors);
      transitions?.commit(afterFrame + 1);
      if (dt > 0) joints.report(afterFrame + 1, mixed);
    }
  };
  const history = createRecording(world, options.capacity);
  const jointHistory = new Map([[0, joints.checkpoint()]]);
  const subscriptionHistory = new Map([[0, events.bindings()]]);
  const sensorHistory = new Map([[0, events.visitors()]]);
  const sensorStateHistory = new Map<number, BoxSensorState>();
  const sweepStateHistory = new Map<number, BoxSweepState>();
  const shapeSlotHistory = new Map<number, BoxShapeSlots>();
  function recordSweeps(index: number) {
    const shapeSlots = pool?.checkpoint();
    if (shapeSlots) {
      shapeSlotHistory.set(index, shapeSlots);
      shapeSlotHistory.delete(index - history.capacity);
    }
    if (!orderedSweeps) return;
    const state: BoxSweepState = {
      dims: world.dims,
      discovery: structuredClone(discovery!.state),
      bodyShapes: discovery!.bodyShapes(),
      ...(launchBounds?.size && { launchBounds: structuredClone(launchBounds) }),
      ...(shapeSlots && { shapeSlots }),
      bodies: new Map(bodies),
      ...motionSettings(),
      ...(islands && { sleep: islands.checkpoint(wakeContacts?.checkpoint()) }),
      awakeBodies: [...awake!.order],
    };
    sweepStateHistory.set(index, state);
    sweepStateHistory.delete(index - history.capacity);
    if (orderedSensors) {
      sensorStateHistory.set(index, orderedSensors.checkpoint(state, sensorHistory.get(index)!));
      sensorStateHistory.delete(index - history.capacity);
    }
  }
  recordSweeps(0);
  const contactHistory = new Map<number, BoxContactState>();
  if (contacts) contactHistory.set(0, contacts.checkpoint(transitions?.active));
  const proxyHistory = new Map<number, BoxProxyState>();
  if (proxies) proxyHistory.set(0, proxies.checkpoint());
  const captureParts = () =>
    new Map([...shapeParts].map(([id, parts]) => [id, parts.slice()] as const));
  const shapePartHistory = options.geometryEdits && new Map([[0, captureParts()]]);
  const filterHistory = new Map([[0, new Map(shapeFilters)]]);
  const surfaceHistory = new Map([[0, new Map(surfaces)]]);
  // Restarts spreading the initial snapshot and a later mass checkpoint
  // must take their native shape allocation from that same later frame.
  function massCheckpoint() {
    return { ...masses.checkpoint(), ...(pool && { shapeSlots: pool.checkpoint() }) };
  }
  const initialMass = massCheckpoint();
  const massHistory = new Map([[0, initialMass]]);
  const bodyFrameHistory = new Map([[0, initialMass.bodyFrames]]);
  if (new Set(bodies.values()).size !== bodies.size) throw new RangeError('duplicate body binding');
  const hashes: bigint[] = [];
  let hitSpeedThreshold = options.hitSpeedThreshold ?? 1;
  const hitThresholdHistory = new Map<number, number>();
  if (hits) hitThresholdHistory.set(0, hitSpeedThreshold);
  if (!Number.isFinite(hitSpeedThreshold) || hitSpeedThreshold < 0)
    throw new RangeError('invalid hit threshold');
  let continuous = options.continuous ?? true;
  if (typeof continuous !== 'boolean') throw new TypeError('expected a boolean continuous flag');
  function tune(
    patch: Partial<
      Pick<typeof SOLVER_DEFAULTS, 'restitutionThreshold'> & {
        warmStart: boolean;
        sleeping: boolean;
      }
    >
  ) {
    const current = world.solver.options ?? { ...SOLVER_DEFAULTS, warmStart: true, sleeping: true };
    Object.assign(world.solver, { options: { ...current, ...patch } });
    if (patch.warmStart === false) world.solver.cache.clear();
    if (patch.sleeping === false && islands) islands.wakeAll();
    if (patch.sleeping === false)
      for (let slot = 0; slot < world.bodies.size; slot++)
        if (world.bodies.alive[slot] && world.bodies.fields.asleep[slot]) wakeSlot(world, slot);
  }
  function replaceGeometry(
    id: bigint,
    handles: ColliderHandle[],
    geometry: ReturnType<typeof boxGeometry>,
    outer?: BoxSensorGeometry
  ) {
    const first = handles[0]!;
    const previous = world.colliders.byHandle.get(first)!;
    const planar = world.dims === 2;
    const part = localGeometry(masses.frames.get(previous.body), world.dims, {
      ...geometry[0]!,
      density: previous.density,
    });
    const { shape, offset, rotation, ghostBefore, ghostAfter } = part;
    if (
      shape.type === 'convexPolyhedron' &&
      previous.shape.type === 'convexPolyhedron' &&
      handles.length === 1 &&
      !shapeFilters.get(first)?.compound
    ) {
      // Box3D bails out when both hulls resolve to the same shared geometry.
      const before = previous.shape.vertices;
      const same = (a: ArrayLike<number>, b: ArrayLike<number>) =>
        a.length === b.length && Array.from(a).every((x, i) => x === b[i]);
      if (
        before.length === shape.vertices.length &&
        shape.vertices.every((v, i) => same(v, before[i]!)) &&
        same(previous.offset ?? [0, 0, 0], offset ?? [0, 0, 0]) &&
        same(previous.rotation ?? [1, 0, 0, 0], rotation ?? [1, 0, 0, 0])
      )
        return;
    }
    const allocations = contacts ?? stagedContacts;
    const old =
      orderedSensors && (handles.length > 1 || geometry.length > 1) ? handles.slice() : undefined;
    islands?.resetProxy(handles);
    discovery?.detach(handles, true);
    proxies?.changed.add(id);
    if (allocations) for (const h of handles) allocations.invalidate(h);
    if (handles.length > 1 && allocations?.retainFilters) {
      const group = new Set(handles);
      dropBoxProxies(world, (h) => group.has(h));
    }
    refreshBoxProxy(shapeFilters, first);
    const surface = previous.shape.type === 'segment2d' || previous.shape.type === 'triangle';
    const dynamic = getBodyType(world, previous.body) === 'dynamic';
    const solid = shape.type !== 'segment2d' && shape.type !== 'triangle';
    const contributes =
      solid && (surface || previous.contributesMass !== false || masses.pending.has(first));
    masses.edit(previous.body, false, () => {
      if (dynamic && contributes) masses.pending.add(first);
      else masses.pending.delete(first);
      // Switching from a mesh to a primitive redirects all hits to material 0.
      const replacement = geometry[0]!;
      if (replacement.surface) {
        setColliderMaterial(world, first, {
          friction: replacement.friction!,
          restitution: replacement.restitution!,
          rollingResistance: replacement.rollingResistance!,
        });
        surfaces.set(first, replacement.surface);
      } else if (surfaces.get(first)?.materialIndex) {
        const saved = surfaces.get(first)?.unusedSlotZero;
        if (saved) {
          setColliderMaterial(world, first, coefficients(saved));
          surfaces.set(first, saved.surface);
        } else {
          const source = handles.find((h) => !surfaces.get(h)?.materialIndex);
          if (source === undefined)
            throw new RangeError('shape replacement needs unused material slot zero');
          const { friction, restitution, rollingResistance } =
            world.colliders.byHandle.get(source)!;
          setColliderMaterial(world, first, {
            friction,
            restitution,
            rollingResistance: rollingResistance ?? 0,
          });
          const slot = surfaces.get(source);
          if (slot) surfaces.set(first, slot);
          else surfaces.delete(first);
        }
      }
      const primary = surfaces.get(first);
      if (primary?.compoundChild) {
        const { compoundChild: _, ...surface } = primary;
        surfaces.set(first, Object.freeze(surface));
      }
      // A native mesh or compound has a single ID. Keep its first handle.
      if (handles.length > 1) {
        const retired = handles.splice(1);
        removeColliders(world, retired);
        for (const h of retired) {
          shapeFilters.delete(h);
          surfaces.delete(h);
        }
      }
      const binding = shapeFilters.get(first);
      if (
        binding &&
        (outer || binding.compound || binding.sensorBounds || binding.triangleIndex !== undefined)
      ) {
        const {
          compound: _,
          sensorBounds: _bounds,
          childIndex: _child,
          childOrder: _rank,
          childBounds: _leaf,
          meshFace: _mesh,
          triangleIndex: _face,
          ...primitive
        } = binding;
        const bindings = boxPartFilters(
          {
            ...primitive,
            ...(shape.type === 'triangle' &&
              options.toiRefinement === 'box' && { meshFace: true as const }),
          },
          geometry,
          undefined,
          undefined,
          outer
        );
        shapeFilters.set(first, bindings[0]!);
        if (geometry.length > 1) {
          const extra = addColliders(
            world,
            previous.body,
            geometry.slice(1).map(({ surface: _, ...g }) =>
              localGeometry(masses.frames.get(previous.body), world.dims, {
                ...g,
                density: previous.density,
                contributesMass: false,
                sensor: previous.sensor ?? false,
                ...(previous.hitSpeedThreshold !== undefined && {
                  hitSpeedThreshold: previous.hitSpeedThreshold,
                }),
                collisionGroups: projected(primitive),
              })
            )
          );
          const subscription = events.subscriptions.get(first);
          if (subscription) events.edit(extra, subscription);
          for (const [i, handle] of extra.entries()) {
            shapeFilters.set(handle, bindings[i + 1]!);
            surfaces.set(handle, geometry[i + 1]!.surface!);
            handles.push(handle);
          }
        }
      }
      setColliderShapes(world, [
        {
          handle: first,
          shape,
          offset: offset ?? (planar ? [0, 0] : [0, 0, 0]),
          rotation: rotation ?? (planar ? [0] : [1, 0, 0, 0]),
          ...(shape.type === 'segment2d'
            ? {
                oneSided: part.oneSided ?? false,
                ...(ghostBefore && { ghostBefore }),
                ...(ghostAfter && { ghostAfter }),
              }
            : { contributesMass: !dynamic && contributes }),
        },
      ]);
    });

    if (old) orderedSensors?.rebind(id, old);
    discovery?.attach(handles);
  }
  const geometryEdits =
    options.geometryEdits === undefined
      ? undefined
      : boxHostEdits(world.dims, 'geometry', options.geometryEdits, (edit) => {
          const handles = shapeParts.get(edit.shapeId);
          if (!handles) throw new RangeError('unbound Box3D geometry edit shape');
          const { parts, bounds } = readBoxGeometryEdit(
            edit,
            replacementMaterials(world, handles, surfaces)
          );
          replaceGeometry(edit.shapeId, handles, parts, { bounds });
        });
  const edits =
    options.materialEdits === undefined
      ? undefined
      : boxMaterialEdits(world, shapeParts, surfaces, options.materialEdits);
  let commandsSinceStep = 0;
  let closed = false;
  let worldId: number | undefined;
  for (const { opcode: op, offset, payload } of records(file)) {
    const r = new Payload(payload, world.dims);
    try {
      if (closed) throw new RangeError('operation after end marker');
      if (geometryEdits || edits) {
        const start = world.events.length;
        geometryEdits?.before(afterFrame, commandsSinceStep);
        edits?.before(afterFrame, commandsSinceStep);
        commandsSinceStep++;
        islands?.finishProxyEdit(start);
      }

      const kind = queryKind(world.dims, op);
      if (pendingTag && !kind) throw new RangeError('query tag without following query');
      if (op === 0xef && world.dims === 3) {
        pendingTag = tags.get(r.id());
        if (!pendingTag) throw new RangeError('unknown query tag');
      } else if (op === 0xf2) {
        r.vec();
        r.vec();
      } else if (kind || op <= 0x10 || joints.creates(op) || op === 0x80 || op === 0xf1) {
        const id = r.int();
        worldId ??= id;
        if (worldId !== id) throw new RangeError('multiple native worlds');
        if (kind) {
          queries.push(
            readBoxQuery(world, r, kind, afterFrame, shapeParts, shapeFilters, surfaces, pendingTag)
          );
          pendingTag = undefined;
        } else if (op === 0x01) closed = true;
        else if (op === 0x02) tune({ sleeping: r.flag() });
        else if (op === 0x03) continuous = r.flag();
        else if (op === 0x04) {
          const restitutionThreshold = r.number();
          if (restitutionThreshold < 0) throw new RangeError('invalid restitution threshold');
          tune({ restitutionThreshold });
        } else if (op === 0x0b) tune({ warmStart: r.flag() });
        else if (op === 0x05) {
          hitSpeedThreshold = r.number();
          if (hitSpeedThreshold < 0) throw new RangeError('invalid hit threshold');
          for (const [handle, collider] of world.colliders.byHandle) {
            if (collider.hitSpeedThreshold === undefined) continue;
            const { contactForceThreshold } = collider;
            setColliderEventThresholds(world, handle, {
              hitSpeedThreshold,
              ...(contactForceThreshold !== undefined && { contactForceThreshold }),
            });
          }
        } else if (op === 0x06) setGravity(world, r.vec());
        else if (op === 0x09) setContactRecycleDistance(world, r.number());
        else if (op === 0x10) {
          const body = newBody(world, r, bodies, safety, fastRotation, deferLocks, islands);
          masses.sync(body);
          awake?.update(body);
        } else if (joints.creates(op)) joints.create(op, r, bodies, islands);
        else if (op === 0x80) {
          frameDuration = r.number();
          passes = r.int();
          if (frameDuration > 0) islands?.begin();
          discovery?.prepare();
          proxies?.refresh(discovery);
          if (afterFrame) hints?.nextFrame();
          const crossings = frame(
            world,
            frameDuration,
            passes,
            substep,
            continuous,
            safety,
            sweepFilter,
            orderedSweeps ? 'deferred' : options.continuousResponse,
            preContinuous,
            shapeFilters,
            frameSensors ? events : undefined,
            hints,
            boxTurn,
            mixed,
            orderedSweeps ? discovery : undefined,
            islands,
            options.toiRefinement === 'box',
            callbacks
          );
          hits?.finish(afterFrame + 1);
          if (frameDuration === 0) islands?.refresh();
          else islands?.finish(frameDuration);
          discovery?.finish();
          if (frameSensors)
            events.sampleSensors(
              afterFrame + 1,
              crossings,
              ordered,
              sensorFilter &&
                orderedSensors?.query(discovery!, (a, b) => events.wantsSensor(a, b), sensorFilter)
            );
          masses.inertia.finishFrame();
          const { index } = recordFrame(world, history);
          if (hits) {
            hitThresholdHistory.set(index, hitSpeedThreshold);
            hitThresholdHistory.delete(index - history.capacity);
          }
          if (impulses) {
            contactImpulseHistory.set(index, impulses.finish());
            contactImpulseHistory.delete(index - history.capacity);
          }
          if (options.reportJointReactions)
            joints.sampleReactions(frameDuration > 0 ? passes / frameDuration : 0);
          jointHistory.set(index, joints.checkpoint());
          jointHistory.delete(index - history.capacity);
          subscriptionHistory.set(index, events.bindings());
          subscriptionHistory.delete(index - history.capacity);
          sensorHistory.set(index, events.visitors());
          sensorHistory.delete(index - history.capacity);
          orderedSensors?.commit(index, sensorHistory.get(index)!);
          recordSweeps(index);
          if (contacts) {
            contactHistory.set(index, contacts.checkpoint(transitions?.active));
            contactHistory.delete(index - history.capacity);
          }
          if (proxies) {
            proxyHistory.set(index, proxies.checkpoint(discovery, sweepStateHistory.get(index)));
            proxyHistory.delete(index - history.capacity);
          }
          if (shapePartHistory) {
            shapePartHistory.set(index, captureParts());
            shapePartHistory.delete(index - history.capacity);
          }
          filterHistory.set(index, new Map(shapeFilters));
          filterHistory.delete(index - history.capacity);
          surfaceHistory.set(index, new Map(surfaces));
          surfaceHistory.delete(index - history.capacity);
          const state = massCheckpoint();
          massHistory.set(index, state);
          massHistory.delete(index - history.capacity);
          bodyFrameHistory.set(index, state.bodyFrames);
          bodyFrameHistory.delete(index - history.capacity);
          afterFrame++;
          commandsSinceStep = 0;
        } else if (op === 0xf1) hashes.push(r.id());
        else control.command(op, r);
      } else if (op >= 0x90 && op <= 0xe7) joints.command(op, r, islands);
      else if (op === (world.dims === 2 ? 0x45 : 0x46) || (op >= 0x50 && op < 0x70)) {
        const id = r.id(),
          handles = shapeParts.get(id);
        if (!handles) throw new RangeError('unbound native shape ' + id);
        const start = world.events.length;
        if (op < 0x50) {
          islands?.resetProxy(handles);
          const body = world.colliders.byHandle.get(handles[0]!)!.body;
          orderedSensors?.detach(id);
          discovery?.detach(handles);
          masses.edit(body, r.flag(), () => removeColliders(world, handles));
          for (const h of handles) {
            shapeFilters.delete(h);
            surfaces.delete(h);
          }
          pool?.drop(id);
          shapeParts.delete(id);
          control.scales.delete(id);
        } else {
          const rebuild = world.dims === 2 ? op >= 0x5a && op <= 0x5e : op === 0x59 || op === 0x5a;
          if (rebuild)
            replaceGeometry(
              id,
              handles,
              boxGeometry(r, 0x40 + op - (world.dims === 2 ? 0x5a : 0x59), [], [])
            );
          else
            shapeCommand(
              masses,
              shapeFilters,
              surfaces,
              world,
              handles,
              events,
              op,
              r,
              hitSpeedThreshold,
              discovery,
              contacts ?? stagedContacts,
              admission || directed || !!proxies,
              proxies?.changed,
              islands
            );
        }
        // Wind applies a physical load, unlike shape and material edits.
        if (op !== (world.dims === 2 ? 0x5f : 0x5b)) islands?.finishProxyEdit(start);
      } else if (world.dims === 2 && op >= 0x71 && op <= 0x73) {
        const id = r.id(),
          chain = chains.get(id);
        if (chain === undefined) throw new RangeError('unbound native chain ' + id);
        const start = world.events.length;
        if (op === 0x71) {
          const segments = getChainSegments(world, chain);
          islands?.resetProxy(segments, true);
          for (const h of segments) {
            const key = shapeFilters.get(h)?.shapeId;
            if (key !== undefined) {
              pool?.drop(key);
              orderedSensors?.detach(key);
              discovery?.detach(shapeParts.get(key)!);
            }
            shapeFilters.delete(h);
            surfaces.delete(h);
          }
          removeChain(world, chain);
          chains.delete(id);
          // Retire the child shape bindings together with their parent.
          for (const [key, handles] of shapeParts)
            if (!world.colliders.byHandle.has(handles[0]!)) {
              shapeParts.delete(key);
              control.scales.delete(key);
            }
        } else {
          const settings = material(r),
            index = op === 0x72 ? r.int() : undefined;
          setChainMaterial(world, chain, coefficients(settings), index);
          const handles = getChainSegments(world, chain);
          for (const h of index === undefined ? handles : [handles[index]!])
            surfaces.set(h, settings.surface);
        }
        islands?.finishProxyEdit(start);
      } else {
        const id = r.id(),
          body = bodies.get(id);
        if (body === undefined) throw new RangeError('unbound native body ' + id);
        if (op === 0x11) {
          if (orderedSensors) {
            const ids = discovery!.bodyShapes().get(body);
            if (ids) for (const id of ids) orderedSensors.detach(id);
            else
              for (const [shapeId, handles] of shapeParts)
                if (world.colliders.byHandle.get(handles[0]!)!.body === body)
                  orderedSensors.detach(shapeId);
          }
          islands?.disconnect(body, true);
          pool?.destroyBody(body);
          islands?.remove(body);
          awake?.remove(body);
          discovery?.body(body, 'destroy');
          removeBody(world, body);
          for (const h of shapeFilters.keys())
            if (!world.colliders.byHandle.has(h)) shapeFilters.delete(h);
          for (const h of surfaces.keys()) if (!world.colliders.byHandle.has(h)) surfaces.delete(h);
          masses.frames.delete(body);
          masses.inactiveGravityScales.delete(body);
          masses.inertia.pending.delete(body);
          masses.prune();
          fastRotation.delete(body);
          safety.delete(body);
          bodies.delete(id);
          joints.prune();
          for (const [key, h] of chains) if (!hasChain(world, h)) chains.delete(key);
          for (const [key, handles] of shapeParts)
            if (!world.colliders.byHandle.has(handles[0]!)) {
              shapeParts.delete(key);
              control.scales.delete(key);
            }
        } else if (world.dims === 2 && op === 0x33) {
          if (islands) islands.wakeTouching(body, contacts ?? stagedContacts);
          else wakeTouching(world, body, detects);
        } else if (world.dims === 2 && op === 0x3b) events.onBody(body, r.flag());
        else if (world.dims === 2 && op === 0x3d) {
          const factor = r.number();
          if (factor < 0) throw new RangeError('invalid safety factor');
          safety.set(body, factor);
        } else if (op >= 0x40 && op <= 0x45) {
          const {
            id: shapeId,
            handles,
            invokeContacts,
          } = newShape(
            masses,
            shapeFilters,
            surfaces,
            world,
            body,
            r,
            op,
            registry,
            shapeParts,
            control.scales,
            events,
            hitSpeedThreshold,
            options.toiRefinement === 'box',
            directed || !!callbacks,
            admission
          );
          pool?.take(handles[0]!, shapeId);
          discovery?.attach(handles, invokeContacts);
          orderedSensors?.attach(shapeId, handles);
        } else if (world.dims === 2 && op === 0x70) {
          const handles = newChain(
            masses,
            shapeFilters,
            surfaces,
            world,
            body,
            r,
            chains,
            events,
            options.cornerPolicy
          );
          if (pool)
            for (const handle of handles) {
              const key = pool.take(handle);
              const part = [handle];
              shapeParts.set(key, part);
              shapeFilters.set(handle, { ...shapeFilters.get(handle)!, shapeId: key });
              discovery?.attach(part, false);
              orderedSensors?.attach(key, part);
            }
        } else {
          const disable = world.dims === 2 ? 0x36 : 0x34;
          const previous =
            (proxies || contacts || discovery) &&
            (op === 0x22 || op === disable || op === disable + 1)
              ? [isBodyEnabled(world, body), getBodyType(world, body)]
              : undefined;
          if (
            op === 0x20 &&
            (contacts || mixed || wakeContacts) &&
            (admission || getBodyType(world, body) === 'static')
          ) {
            if (!contacts && !stagedContacts) {
              stagedContacts = new BoxContactEvents(
                world,
                shapeParts,
                surfaces,
                accepts,
                undefined,
                discovery
              );
              stagedContacts.resume();
            }
            (contacts ?? stagedContacts)!.beforeTransform(body);
          }
          bodyCommand(
            masses,
            world,
            body,
            op,
            r,
            hitSpeedThreshold,
            mixed,
            orderedSweeps,
            recycling,
            deferLocks,
            islands
          );
          islands?.observe(body, id);
          awake?.update(body);
          if (op === disable + 1 && previous?.[0] === false) islands?.reconnect(body);
          if (op === 0x20) discovery?.body(body, 'shift');
          if (
            previous &&
            (previous[0] !== isBodyEnabled(world, body) || previous[1] !== getBodyType(world, body))
          ) {
            discovery?.body(body, 'insert');
            if (world.dims === 3 && (proxies || admission || directed))
              for (const [key, handles] of shapeParts)
                if (world.colliders.byHandle.get(handles[0]!)?.body === body) {
                  proxies?.changed.add(key);
                  for (const h of handles) refreshBoxProxy(shapeFilters, h);
                }
            const allocations = contacts ?? stagedContacts;
            if (allocations)
              for (const [h, c] of world.colliders.byHandle)
                if (c.body === body) allocations.invalidate(h);
          }
        }
      }
      if (r.at !== payload.byteLength) throw new RangeError('unexpected payload length');
    } catch (cause) {
      throw new RangeError(
        `Box opcode 0x${op.toString(16)} at byte ${offset}: ${cause instanceof Error ? cause.message : String(cause)}`,
        { cause }
      );
    }
  }
  if (!closed) throw new RangeError('missing Box end marker');
  geometryEdits?.finish();
  edits?.finish();
  hints?.finish();
  // Preserve the single-collider lookup. Use shapeParts for a complete surface.
  const shapes = new Map([...shapeParts].map(([key, handles]) => [key, handles[0]!] as const));
  return {
    world,
    bodies,
    shapes,
    shapeParts,
    shapeSlotHistory,
    shapeFilters,
    ...(shapePartHistory && { shapePartHistory }),
    filterHistory,
    proxyHistory,
    surfaces,
    surfaceHistory,
    chains,
    joints: joints.handles,
    ...(options.constraintOrder !== undefined && { constraintOrder: options.constraintOrder }),
    ...(options.reportJointReactions !== undefined && {
      reportJointReactions: options.reportJointReactions,
    }),
    ...(options.motionLockTiming !== undefined && { motionLockTiming: options.motionLockTiming }),
    ...(options.wheelReplay !== undefined && { wheelReplay: options.wheelReplay }),
    ...(options.distanceReplay !== undefined && { distanceReplay: options.distanceReplay }),
    wheelWarmStarts: joints.wheelWarmStarts,
    jointState: joints.checkpoint(),
    jointHistory,
    bodyFrames: masses.frames,
    pendingMass: masses.pending,
    inactiveGravityScales: masses.inactiveGravityScales,
    pendingWorldInertia: masses.inertia.pending,
    massHistory,
    bodyFrameHistory,
    history,
    hashes,
    queries,
    settings: control.settings,
    jointSettings: joints.settings(),
    // The native bit set is drained by joint slot, irrespective of which
    // substep first exceeded a threshold. Upper 32 bits hold slot+1.
    jointEvents: joints.events.sort(
      (a, b) => a.frame - b.frame || Number((a.jointId >> 32n) - (b.jointId >> 32n))
    ),
    subscriptions: events.bindings(),
    pairEvents: events.reports,
    subscriptionHistory,
    contactHistory,
    ...(admission && { contactCallbacks: 'box' as const }),
    ...(recycling && { contactRecycling: 'box' as const }),
    contactImpulseHistory,
    ...(options.reportHitEvents !== undefined && { reportHitEvents: options.reportHitEvents }),
    hitEvents: hits?.events ?? ([] as BoxHitEvent[]),
    ...(options.reportContactEvents !== undefined && {
      reportContactEvents: options.reportContactEvents,
    }),
    contactEvents: transitions?.events ?? ([] as BoxContactEvent[]),
    hitSpeedThreshold,
    hitThresholdHistory,
    sensorHistory,
    sensorStateHistory,
    sweepStateHistory,
    bodyEvents: islands?.reports ?? ([] as BoxBodyEvent[]),
    sleepEvents: islands?.changes ?? ([] as BoxSleepEvent[]),
    sensorEvents: orderedSensors?.events ?? ([] as BoxSensorEvent[]),
    ...motionSettings(),
    explosionScales: control.scales,
    continuous,
  };
}
