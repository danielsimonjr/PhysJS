/** Explicit joints involving a live particle selection, without proxy mass. */
import { quaternionNormalize } from '@danielsimonjr/mathts-functions';
import type { BodyHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import { length, unit } from '../collision/vector';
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
}

interface Frames {
  readonly frameA?: NumericInput;
  readonly frameB?: NumericInput;
}

export type SoftClusterJointOptions = AnchorOptions &
  (
    | { readonly type: 'spherical' | 'revolute' }
    | ({ readonly type: 'fixed' } & Frames)
    | { readonly type: 'hinge'; readonly axis: NumericInput; readonly axisB?: NumericInput }
    | ({ readonly type: 'prismatic'; readonly axis: NumericInput } & Frames)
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

export interface SoftClusterJoint {
  readonly cluster: SoftCluster;
  readonly target: BodyHandle | SoftCluster;
  /** Immutable local descriptor, in the owning world's dimension. */
  readonly options: SoftClusterJointOptions;
}

interface Settings {
  type: SoftClusterJointOptions['type'];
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

function settings(w: World, o: SoftClusterJointOptions): Settings {
  const keys = ['type', 'anchorA', 'anchorB', 'correction'];
  const frame = ['frameA', 'frameB'];
  const extra = {
    spherical: [],
    revolute: [],
    fixed: frame,
    hinge: ['axis', 'axisB'],
    prismatic: ['axis', ...frame],
    distance: ['restLength'],
    rope: ['maxLength'],
    spring: ['restLength', 'stiffness', 'damping'],
  };
  if (!o || typeof o.type !== 'string' || !Object.hasOwn(extra, o.type))
    throw new TypeError('unknown soft cluster joint type');
  fields('soft cluster joint', o, [...keys, ...extra[o.type]]);
  if ((o.type === 'hinge' && w.dims !== 3) || (o.type === 'revolute' && w.dims !== 2))
    throw new RangeError('cluster joint dimension mismatch');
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

export function isSoftClusterJointLive(joint: SoftClusterJoint) {
  return (
    active.has(joint) &&
    isSoftClusterLive(joint.cluster) &&
    (typeof joint.target === 'number'
      ? hasBody(joint.cluster.body.world, joint.target)
      : isSoftClusterLive(joint.target))
  );
}

export function removeSoftClusterJoint(joint: SoftClusterJoint) {
  return active.delete(joint);
}

type Frame = ReturnType<typeof clusterFrame>;
function verify(frame: Frame, settings: Settings, anchor: number[]) {
  if (
    !frame.rotation &&
    (length(anchor) > 0 || ['fixed', 'hinge', 'prismatic'].includes(settings.type))
  )
    throw new RangeError('cluster joint needs a well-defined orientation');
}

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
          typeof v === 'object' ? Object.freeze(Array.from(v as NumericInput)) : v,
        ])
    )
  ) as SoftClusterJointOptions;
  const joint = Object.freeze({ cluster, target, options: copy });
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
export type PreparedClusterJoint = ReturnType<typeof prepareClusterJoints>[number];
