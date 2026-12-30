/** Explicit joints involving a live particle selection, without proxy mass. */
import { quaternionNormalize } from '@danielsimonjr/mathts-functions';
import type {
  BodyHandle,
  NumericInput,
  World,
  JointAxisControl,
  JointAxisMotor,
} from '@danielsimonjr/physjs-core';
import { checkedControls } from '../joints/axes';
import { length, unit } from '../collision/vector';
import { bodyPose } from '../collision/pose';
import { readValue } from '../world/validate';
import { freeCoordinate } from './soft-cluster-drive';
import { hasBody } from '../world/bodies';
import { readWorldRotation, readWorldVector } from '../world/planar';
import { fields, scalar } from './common';
import { isSoftClusterLive, type SoftCluster } from './soft-cluster';
import { clusterFrame } from './soft-cluster-frame';
import type { SoftBody } from './soft-body';

interface AnchorOptions {
  /** Local offsets from the mass centers. Both default to zero. */
  readonly anchorA?: NumericInput;
  readonly anchorB?: NumericInput;
  /** Fraction of the positional error corrected per step. Default 0.2. */
  readonly correction?: number;
  /** Reuse the previous step's joint impulses. Defaults to false. */
  readonly warmStart?: boolean;
}

interface HingeControl extends JointAxisControl, Frames {
  /** Track signed twist across turns. Defaults to the principal angle. */
  readonly continuousAngle?: boolean;
}

/** Local joint orientations. For a hinge, axis and axisB are given in these frames. */
interface Frames {
  readonly frameA?: NumericInput;
  readonly frameB?: NumericInput;
}

/** Anchor, joint type and axis controls for a soft cluster joint. */
export type SoftClusterJointOptions = AnchorOptions &
  (
    | { readonly type: 'spherical' }
    | ({ readonly type: 'revolute' } & HingeControl)
    | ({ readonly type: 'fixed' } & Frames)
    | ({
        readonly type: 'hinge';
        readonly axis: NumericInput;
        readonly axisB?: NumericInput;
      } & HingeControl)
    | ({ readonly type: 'prismatic'; readonly axis: NumericInput } & Frames & JointAxisControl)
    | { readonly type: 'distance'; readonly restLength: number }
    | { readonly type: 'rope'; readonly maxLength: number }
    | {
        readonly type: 'spring';
        readonly correction?: never;
        readonly restLength: number;
        readonly stiffness: number;
        readonly damping?: number;
      }
  );

/** Connection from a soft cluster to a rigid body or another cluster. */
export interface SoftClusterJoint {
  readonly cluster: SoftCluster;
  readonly target: BodyHandle | SoftCluster;
  /** Immutable initial local descriptor, in the owning world's dimension. */
  readonly options: SoftClusterJointOptions;
}

/** History external to the world, in addition to the live motor and limits. */
export interface SoftClusterJointState {
  /** Last accepted unwrapped angle, only on continuous angular joints. */
  readonly angle?: number;
  /** World-space impulse on B at the common point, plus signed free-axis impulse. */
  readonly cache?: {
    readonly step: number;
    readonly dt: number;
    readonly linear: readonly number[];
    readonly angular: readonly number[];
    readonly axis: number;
  };
}

interface Settings {
  type: SoftClusterJointOptions['type'];
  control: JointAxisControl;
  continuous: boolean;
  warmStart: boolean;
  state: SoftClusterJointState;
  anchorA: number[];
  anchorB: number[];
  frameA: number[];
  frameB: number[];
  axis: number[];
  axisB: number[];
  correction: number;
  length: number;
  stiffness: number;
  damping: number;
}
const active = new WeakMap<SoftClusterJoint, Settings>();

function control(
  w: World,
  type: Settings['type'],
  continuous: boolean,
  input: JointAxisControl
): JointAxisControl {
  fields('soft cluster joint control', input, ['motor', 'limits']);
  if (input.motor === undefined && input.limits === undefined) return Object.freeze({});
  if (type !== 'prismatic' && type !== 'revolute' && type !== 'hinge')
    throw new RangeError('expected a cluster slider or hinge');
  const axis = type === 'prismatic' ? 'LinX' : 'AngZ';
  const checked = checkedControls(
    w,
    'generic',
    0,
    { [axis]: input },
    continuous ? 'AngZ' : undefined
  ).axisControls![axis]!;
  if (checked.limits) Object.freeze(checked.limits);
  if (checked.motor) Object.freeze(checked.motor);
  return Object.freeze(checked);
}

function settings(w: World, o: SoftClusterJointOptions): Settings {
  const keys = ['type', 'anchorA', 'anchorB', 'correction', 'warmStart'];
  const frame = ['frameA', 'frameB'];
  const drive = ['motor', 'limits'];
  const extra = {
    spherical: [],
    revolute: [...frame, ...drive, 'continuousAngle'],
    fixed: frame,
    hinge: ['axis', 'axisB', ...frame, ...drive, 'continuousAngle'],
    prismatic: ['axis', ...frame, ...drive],
    distance: ['restLength'],
    rope: ['maxLength'],
    spring: ['restLength', 'stiffness', 'damping'],
  };
  if (!o || typeof o.type !== 'string' || !Object.hasOwn(extra, o.type))
    throw new TypeError('unknown soft cluster joint type');
  fields('soft cluster joint', o, [...keys, ...extra[o.type]]);
  if ((o.type === 'hinge' && w.dims !== 3) || (o.type === 'revolute' && w.dims !== 2))
    throw new RangeError('cluster joint dimension mismatch');
  const continuous =
    'continuousAngle' in o && o.continuousAngle !== undefined ? o.continuousAngle : false;
  if (typeof continuous !== 'boolean') throw new TypeError('continuousAngle must be a boolean');
  if (o.warmStart !== undefined && typeof o.warmStart !== 'boolean')
    throw new TypeError('warmStart must be a boolean');
  const offset = (x: NumericInput | undefined) =>
    x === undefined ? [0, 0, 0] : readWorldVector(w, 'anchor', x);
  const rotation = (x: NumericInput | undefined) => {
    if (x === undefined) return [1, 0, 0, 0];
    const q = readWorldRotation(w, 'frame', x);
    const size = scalar('frame norm', Math.hypot(...q));
    return quaternionNormalize(q.map((v) => v / size));
  };
  const axis = (x: NumericInput) => {
    const n = unit(readWorldVector(w, 'axis', x));
    if (!n || !n.every(Number.isFinite)) throw new RangeError('expected nonzero joint axis');
    return n;
  };
  const a = o.type === 'hinge' || o.type === 'prismatic' ? axis(o.axis) : [1, 0, 0];
  const b = o.type === 'hinge' && o.axisB !== undefined ? axis(o.axisB) : a;
  const correction =
    o.correction === undefined ? 0.2 : scalar('correction', o.correction, 'unitInterval');
  if (o.type === 'spring' && o.correction !== undefined)
    throw new RangeError('spring uses stiffness and damping');
  return {
    type: o.type,
    continuous,
    warmStart: o.warmStart ?? false,
    state: {},
    control: control(w, o.type, continuous, {
      ...('motor' in o && o.motor !== undefined && { motor: o.motor }),
      ...('limits' in o && o.limits !== undefined && { limits: o.limits }),
    }),
    anchorA: offset(o.anchorA),
    anchorB: offset(o.anchorB),
    frameA: rotation('frameA' in o ? o.frameA : undefined),
    frameB: rotation('frameB' in o ? o.frameB : undefined),
    axis: a,
    axisB: b,
    correction,
    length:
      o.type === 'rope'
        ? scalar('maxLength', o.maxLength)
        : o.type === 'distance' || o.type === 'spring'
          ? scalar('restLength', o.restLength, 'nonNegative')
          : 0,
    stiffness: o.type === 'spring' ? scalar('stiffness', o.stiffness) : 0,
    damping:
      o.type === 'spring' && o.damping !== undefined
        ? scalar('damping', o.damping, 'nonNegative')
        : 0,
  };
}

/** Check the registration and endpoints of a cluster joint. */
export function isSoftClusterJointLive(joint: SoftClusterJoint) {
  return (
    active.has(joint) &&
    isSoftClusterLive(joint.cluster) &&
    (typeof joint.target === 'number'
      ? hasBody(joint.cluster.body.world, joint.target)
      : isSoftClusterLive(joint.target))
  );
}

/** Unregister the joint and report whether the joint was active. */
export function removeSoftClusterJoint(joint: SoftClusterJoint) {
  return active.delete(joint);
}

type Frame = ReturnType<typeof clusterFrame>;
function verify(frame: Frame, settings: Settings, anchor: number[]) {
  if (
    !frame.rotation &&
    (settings.continuous ||
      settings.control.motor ||
      settings.control.limits ||
      length(anchor) > 0 ||
      ['fixed', 'hinge', 'prismatic'].includes(settings.type))
  )
    throw new RangeError('cluster joint needs a well-defined orientation');
}

function live(joint: SoftClusterJoint) {
  if (!isSoftClusterJointLive(joint)) throw new RangeError('expected live soft cluster joint');
  return active.get(joint)!;
}

/** Immutable active settings. Joints without an actuated axis return an empty object. */
export function getSoftClusterJointControl(joint: SoftClusterJoint): JointAxisControl {
  return live(joint).control;
}

function withoutCache(state: SoftClusterJointState): SoftClusterJointState {
  return state.angle === undefined ? {} : { angle: state.angle };
}

/** Read an independent copy alongside a world snapshot. */
export function getSoftClusterJointState(joint: SoftClusterJoint): SoftClusterJointState {
  const { state } = live(joint);
  if (!state.cache || state.cache.step !== joint.cluster.body.world.steps)
    return withoutCache(state);
  return structuredClone(state);
}

/** Restore a matching world, soft body and controls before restoring this history.
 * Omit cache to discard the warm start while retaining winding. */
export function restoreSoftClusterJointState(
  joint: SoftClusterJoint,
  input: SoftClusterJointState
) {
  const o = live(joint);
  const w = joint.cluster.body.world;
  fields('cluster joint state', input, ['angle', 'cache']);
  if (o.continuous !== (input.angle !== undefined))
    throw new RangeError('cluster joint angle state mismatch');
  const angle = o.continuous ? { angle: scalar('cluster joint angle', input.angle, 'finite') } : {};
  const c = input.cache;
  if (c === undefined) {
    o.state = angle;
    return;
  }
  fields('cluster joint cache', c, ['step', 'dt', 'linear', 'angular', 'axis']);
  if (
    !o.warmStart ||
    w.solver.options?.warmStart === false ||
    !Number.isSafeInteger(c.step) ||
    c.step !== w.steps ||
    c.step < 1
  )
    throw new RangeError('invalid cluster joint cache step');
  const axis = scalar('cluster joint axis impulse', c.axis, 'finite');
  if (axis && !o.control.limits && !o.control.motor)
    throw new RangeError('unexpected cluster joint axis impulse');
  const vector = (value: unknown, components: number) =>
    readValue('cached joint impulse', value, { components, rule: 'finite' });
  o.state = {
    ...angle,
    cache: {
      step: c.step,
      dt: scalar('cluster joint cache dt', c.dt),
      linear: vector(c.linear, w.dims),
      angular: vector(c.angular, w.dims === 2 ? 1 : 3),
      axis,
    },
  };
}

function sampledAngle(joint: SoftClusterJoint, o: Settings, previous: number | undefined) {
  const a = clusterFrame(joint.cluster);
  const b =
    typeof joint.target === 'number'
      ? bodyPose(joint.cluster.body.world, joint.target)
      : clusterFrame(joint.target);
  if (!a.rotation || !b.rotation) return previous;
  return freeCoordinate(o, a.rotation, [...b.rotation], [], previous)?.position ?? previous;
}

/** Commit only after integration. A singular pose holds the last valid branch. */
export function commitClusterJoint(
  prepared: PreparedClusterJoint,
  position: number | undefined,
  cache: SoftClusterJointState['cache']
) {
  const { joint, settings } = prepared;
  const o = active.get(joint);
  if (!o || !(o.continuous || o.warmStart)) return;
  const angle = !o.continuous
    ? undefined
    : position === undefined
      ? o.state.angle
      : sampledAngle(joint, o, position);
  o.state = {
    ...(angle !== undefined && { angle }),
    ...(cache && settings === o && { cache }),
  };
}

/** Used by the named scenario loader after restoring the particle positions. */
export function restoreClusterControl(joint: SoftClusterJoint, input: JointAxisControl) {
  const old = live(joint);
  const next = control(joint.cluster.body.world, old.type, old.continuous, input);
  active.set(joint, { ...old, control: next });
}

function update(joint: SoftClusterJoint, input: JointAxisControl) {
  const old = live(joint);
  if (!['hinge', 'revolute', 'prismatic'].includes(old.type))
    throw new RangeError('expected a cluster slider or hinge');
  const next = {
    ...old,
    state: withoutCache(old.state),
    control: control(joint.cluster.body.world, old.type, old.continuous, input),
  };
  if (next.control.motor || next.control.limits) {
    verify(clusterFrame(joint.cluster), next, next.anchorA);
    if (typeof joint.target !== 'number') verify(clusterFrame(joint.target), next, next.anchorB);
  }
  active.set(joint, next);
}

/** Replace the motor for subsequent steps. Omit the command to disengage. */
export function setSoftClusterJointMotor(joint: SoftClusterJoint, motor?: JointAxisMotor) {
  const { limits } = live(joint).control;
  update(joint, { ...(limits && { limits }), ...(motor !== undefined && { motor }) });
}

/** Replace the two stops for subsequent steps. Omit the bounds to remove both. */
export function setSoftClusterJointLimits(joint: SoftClusterJoint, limits?: NumericInput) {
  const { motor } = live(joint).control;
  update(joint, { ...(motor && { motor }), ...(limits !== undefined && { limits }) });
}

/** Attach a cluster to a rigid body or a second cluster. */
export function addSoftClusterJoint(
  cluster: SoftCluster,
  target: BodyHandle | SoftCluster,
  options: SoftClusterJointOptions
): SoftClusterJoint {
  if (!isSoftClusterLive(cluster)) throw new RangeError('expected live soft cluster');
  const w = cluster.body.world;
  const config = settings(w, options);
  verify(clusterFrame(cluster), config, config.anchorA);
  if (typeof target === 'number') {
    if (!hasBody(w, target) || cluster.body.particles.includes(target))
      throw new RangeError('expected external rigid body');
  } else {
    if (!isSoftClusterLive(target) || target.body.world !== w)
      throw new RangeError('expected a cluster in the same world');
    if (target === cluster) throw new RangeError('cannot join a cluster to itself');
    verify(clusterFrame(target), config, config.anchorB);
  }
  const copy = Object.freeze(
    Object.fromEntries(
      Object.entries(options)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [
          k,
          k === 'motor'
            ? config.control.motor
            : typeof v === 'object'
              ? Object.freeze(Array.from(v as NumericInput))
              : v,
        ])
    )
  ) as SoftClusterJointOptions;
  const joint = Object.freeze({ cluster, target, options: copy });
  if (config.continuous) config.state = { angle: sampledAngle(joint, config, undefined) ?? 0 };
  active.set(joint, config);
  return joint;
}

/** Validate all references and orientations before waking bodies or staging forces. */
export function prepareClusterJoints(
  world: World,
  bodies: readonly SoftBody[],
  owners: ReadonlyMap<BodyHandle, unknown>,
  joints: readonly SoftClusterJoint[] | undefined,
  dt: number
) {
  if (joints === undefined) return [];
  if (!Array.isArray(joints)) throw new TypeError('expected an array of cluster joints');
  const cache = new Map<SoftCluster, Frame>(),
    seen = new Set<SoftClusterJoint>();
  const read = (cluster: SoftCluster) => {
    if (cluster.body.world !== world || !bodies.includes(cluster.body))
      throw new RangeError('cluster joint requires a stepped body');
    const f = cache.get(cluster) ?? clusterFrame(cluster);
    cache.set(cluster, f);
    return f;
  };
  return joints.map((joint: SoftClusterJoint) => {
    if (!isSoftClusterJointLive(joint) || seen.has(joint))
      throw new RangeError('expected a live, unique cluster joint');
    seen.add(joint);
    const { cluster, target } = joint;
    const settings = active.get(joint)!;
    const a = read(cluster);
    verify(a, settings, settings.anchorA);
    const b = typeof target === 'number' ? target : read(target);
    if (typeof b === 'number') {
      if (owners.has(b) || world.bodies.disabled?.has(b))
        throw new RangeError('expected enabled external rigid body');
    } else verify(b, settings, settings.anchorB);
    const motor = settings.control.motor;
    if (motor) {
      scalar('motor cap impulse', dt * motor.maxEffort, 'nonNegative');
      if (motor.damping || motor.stiffness) {
        const gain = scalar('motor gain', (motor.damping ?? 0) + dt * (motor.stiffness ?? 0));
        scalar('motor compliance', 1 / (dt * gain));
      }
    }
    if (settings.stiffness > 0) {
      const coefficient = scalar(
        'implicit spring coefficient',
        dt * (settings.damping + dt * settings.stiffness)
      );
      scalar('spring compliance', 1 / coefficient);
    }
    return { a, b, settings, joint };
  });
}
/** Resolved joint data for the constraint solver. */
export type PreparedClusterJoint = ReturnType<typeof prepareClusterJoints>[number];
