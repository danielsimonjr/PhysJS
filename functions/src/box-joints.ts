/** Replay the joint command sections of Box2D 3.13 and Box3D 2.2 recordings.
 * Native settings persist independently of their enable flags. Only active
 * controls enter the solver. Rebuilding a record preserves the handle. */
import {
  quaternionConjugate,
  quaternionFromAxisAngle,
  quaternionMultiply,
  quaternionNormalize,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import type {
  BodyHandle,
  JointDescriptor,
  JointHandle,
  JointRecord,
  World,
} from '@danielsimonjr/physjs-core';
import { overflow } from './dynamics/box-topology';
import { bodyPose, pointToWorld } from './collision/pose';
import { localFrame, type BoxBodyFrame } from './box-mass';
import type { BoxIslands } from './box-islands';
import {
  buildJointRecord,
  getJoint,
  removeJoint,
  replaceJoint,
  unlinkJoint,
} from './joints/joints';

import {
  axisPass,
  axisReaction,
  checkedAxis,
  hasAxis,
  type AxisImpulses,
  type AxisResponse,
} from './box-axis-impulse';
import {
  checkedDrive,
  drivePass,
  driveReaction,
  driveSize,
  editDrive,
  type DriveResponse,
} from './box-drive-impulse';
import { weldPass, type WeldResponse } from './joints/weld-pass';
import { box2DJointEvents, box3DJointEvents } from './dynamics/box-planar';
import { isSleeping } from './dynamics/sleep';
import { getBodyType, isBodyEnabled } from './world/bodies';
import {
  checkedFrames,
  checkedReading,
  nativeReaction,
  planarReaction,
} from './box-joint-readback';
import { JointImageReader, type BoxJointSettings, type BoxJointState } from './box-joint-image';

interface Reader {
  flag(): boolean;
  number(): number;
  vec(): number[];
  angular(): number[];
  rotation(): number[];
}

interface CommandReader extends Reader {
  id(): bigint;
  skip(n: number): number;
}

type Settings = Omit<JointDescriptor, 'bodyA' | 'bodyB' | 'anchorA'>;
type Edit = (r: Reader) => void;
interface Controls {
  settings: (frameA: number[]) => Settings;
  edits: Edit[];
  save: (joint: JointRecord) => Pick<BoxJointState, 'values' | 'switches'>;
}

type Kind =
  | 'filter'
  | 'distance'
  | 'prismatic'
  | 'revolute'
  | 'weld'
  | 'motor'
  | 'mover'
  | 'pogo'
  | 'wheel'
  | 'parallel'
  | 'spherical';
type Catalog = ReadonlyMap<number, readonly [Kind, number]>;

// Creation opcode -> native type and first type-specific setter. The
// setters for a given type are contiguous in both operation manifests.
const planarOps: Catalog = new Map([
  [0x98, ['distance', 0x99]],
  [0xa3, ['filter', 0]],
  [0xa4, ['motor', 0xa5]],
  [0xaf, ['mover', 0xb0]],
  [0xb2, ['pogo', 0xb3]],
  [0xb6, ['prismatic', 0xb7]],
  [0xc0, ['revolute', 0xc1]],
  [0xca, ['weld', 0xcb]],
  [0xcf, ['wheel', 0xd0]],
]);
const spatialOps: Catalog = new Map([
  [0x90, ['parallel', 0xa1]],
  [0x91, ['distance', 0xa4]],
  [0x92, ['filter', 0]],
  [0x93, ['motor', 0xae]],
  [0x94, ['prismatic', 0xb8]],
  [0x95, ['revolute', 0xc1]],
  [0x96, ['spherical', 0xca]],
  [0x97, ['weld', 0xd5]],
  [0x98, ['wheel', 0xd9]],
]);

function ordered(a: number, b: number) {
  return [Math.min(a, b), Math.max(a, b)];
}
function angleLimits(r: Reader) {
  const bound = 0.99 * Math.PI;
  return ordered(r.number(), r.number()).map((x) => Math.max(-bound, Math.min(x, bound)));
}
function targetAngle(value: number) {
  // A recorded f32 pi lies just outside the open PhysJS target interval.
  const bound = Math.PI - Number.EPSILON * Math.PI;
  return Math.max(-bound, Math.min(value, bound));
}
function editedLength(value: number) {
  return Math.max(0.005, Math.min(value, 100000));
}

function distance(input: Reader, planar: boolean): Controls {
  const range = (r: Reader) => {
    const lo = r.number(),
      hi = r.number();
    return planar ? ordered(lo, hi) : [lo, hi];
  };
  let restLength = Math.max(0.005, input.number()),
    spring = input.flag(),
    forces = range(input),
    hertz = input.number(),
    dampingRatio = input.number(),
    limit = input.flag();
  const min = input.number(),
    max = input.number();
  let limits = [Math.max(0.005, min), Math.max(min, max)],
    motor = input.flag(),
    maxMotorForce = input.number(),
    motorSpeed = input.number();
  return {
    save: () => ({
      values: [restLength, ...forces, hertz, dampingRatio, ...limits, maxMotorForce, motorSpeed],
      switches: [spring, limit, motor],
    }),
    settings() {
      // In both engines disabling the spring selects a rigid distance,
      // even when the dormant motor and limit switches are on.
      const flexible = spring && (!limit || limits[0]! < limits[1]!);
      return {
        type: 'distance',
        restLength,
        ...(flexible && {
          hertz,
          dampingRatio,
          lowerSpringForce: forces[0]!,
          upperSpringForce: forces[1]!,
        }),
        ...(flexible && limit && { limits }),
        ...(flexible && motor && maxMotorForce > 0 && { motorSpeed, maxMotorForce }),
      };
    },
    edits: [
      (r) => (restLength = editedLength(r.number())),
      (r) => (spring = r.flag()),
      (r) => (forces = range(r)),
      (r) => (hertz = r.number()),
      (r) => (dampingRatio = r.number()),
      (r) => (limit = r.flag()),
      (r) => (limits = ordered(editedLength(r.number()), editedLength(r.number()))),
      (r) => (motor = r.flag()),
      (r) => (motorSpeed = r.number()),
      (r) => (maxMotorForce = r.number()),
    ],
  };
}

/** Revolute puts the target before the spring flag, prismatic after
 * the damping ratio. Wheel omits it and adds steering in 3D. */
function axial(input: Reader, kind: 'prismatic' | 'revolute' | 'wheel', planar: boolean): Controls {
  const wheel = kind === 'wheel',
    hinge = kind === 'revolute';
  let target = hinge ? targetAngle(input.number()) : 0;
  let spring = input.flag(),
    hertz = input.number(),
    dampingRatio = input.number();
  if (kind === 'prismatic') target = input.number();
  const bounds = (r: Reader) => (hinge ? angleLimits(r) : ordered(r.number(), r.number()));
  let limit = input.flag(),
    limits = bounds(input),
    motor = input.flag(),
    effort = input.number(),
    motorSpeed = input.number();
  const edits: Edit[] = [
    (r) => (spring = r.flag()),
    (r) => (hertz = r.number()),
    (r) => (dampingRatio = r.number()),
  ];
  if (!wheel)
    edits.push((r) => {
      const value = r.number();
      // Box2D unwinds a retuned spring angle before evaluating its error.
      const wrapped =
        hinge && planar && Math.abs(value) > Math.fround(Math.PI)
          ? Math.atan2(Math.sin(value), Math.cos(value))
          : value;
      target = hinge ? targetAngle(wrapped) : wrapped;
    });
  edits.push(
    (r) => (limit = r.flag()),
    (r) => (limits = bounds(r)),
    (r) => (motor = r.flag()),
    (r) => (motorSpeed = r.number()),
    (r) => (effort = r.number())
  );
  const steer = wheel && !planar ? steering(input, edits) : undefined;
  return {
    edits,
    save() {
      const steering = steer?.save();
      return {
        values: [
          ...(hinge ? [target] : []),
          hertz,
          dampingRatio,
          ...(kind === 'prismatic' ? [target] : []),
          ...limits,
          effort,
          motorSpeed,
          ...(steering?.values ?? []),
        ],
        switches: [spring, limit, motor, ...(steering?.switches ?? [])],
      };
    },
    settings() {
      const common = {
        ...(limit && { limits }),
        ...(motor && {
          motorSpeed,
          ...(kind === 'prismatic' ? { maxMotorForce: effort } : { maxMotorTorque: effort }),
        }),
      };
      const axis = planar ? [1, 0] : [1, 0, 0];
      if (wheel)
        return {
          type: 'wheel',
          axis,
          restLength: 0,
          ...common,
          ...(spring && { suspensionHertz: hertz, suspensionDampingRatio: dampingRatio }),
          ...steer?.settings(),
        };
      const controls = {
        ...common,
        ...(spring && {
          hertz,
          dampingRatio,
          ...(hinge ? { targetAngle: target } : { targetTranslation: target }),
        }),
      };
      if (!hinge) return { type: 'prismatic', axis, ...controls };
      return planar
        ? { type: 'revolute', ...controls }
        : { type: 'hinge', axis: [0, 0, 1], ...controls };
    },
  };
}

function steering(input: Reader, edits: Edit[]) {
  let enabled = input.flag(),
    steeringHertz = input.number(),
    steeringDampingRatio = input.number(),
    steeringAngle = input.number(),
    maxSteeringTorque = input.number(),
    limit = input.flag(),
    steeringLimits = [input.number(), input.number()];
  edits.push(
    (r) => (enabled = r.flag()),
    (r) => (steeringHertz = r.number()),
    (r) => (steeringDampingRatio = r.number()),
    (r) => (maxSteeringTorque = r.number()),
    (r) => (limit = r.flag()),
    (r) => (steeringLimits = [r.number(), r.number()]),
    (r) => (steeringAngle = r.number())
  );
  return {
    save: () => ({
      values: [
        steeringHertz,
        steeringDampingRatio,
        steeringAngle,
        maxSteeringTorque,
        ...steeringLimits,
      ],
      switches: [enabled, limit],
    }),
    settings: () => ({
      axle: [0, 0, 1],
      ...(enabled && {
        steeringHertz,
        steeringDampingRatio,
        steeringAngle,
        maxSteeringTorque,
        ...(limit && { steeringLimits }),
      }),
    }),
  };
}

function vectorMotor(input: Reader): Controls {
  const d = {
    linearVelocity: input.vec(),
    maxMotorForce: input.number(),
    angularVelocity: input.angular(),
    maxMotorTorque: input.number(),
    linearHertz: input.number(),
    linearDampingRatio: input.number(),
    maxSpringForce: input.number(),
    angularHertz: input.number(),
    angularDampingRatio: input.number(),
    maxSpringTorque: input.number(),
  };
  return {
    save: () => ({
      values: [
        ...d.linearVelocity,
        d.maxMotorForce,
        ...d.angularVelocity,
        d.maxMotorTorque,
        d.linearHertz,
        d.linearDampingRatio,
        d.maxSpringForce,
        d.angularHertz,
        d.angularDampingRatio,
        d.maxSpringTorque,
      ],
      switches: [],
    }),
    settings: () => ({ type: 'motor', ...d }),
    edits: [
      (r) => (d.linearVelocity = r.vec()),
      (r) => (d.angularVelocity = r.angular()),
      (r) => (d.maxMotorForce = r.number()),
      (r) => (d.maxMotorTorque = r.number()),
      (r) => (d.linearHertz = r.number()),
      (r) => (d.linearDampingRatio = r.number()),
      (r) => (d.angularHertz = r.number()),
      (r) => (d.angularDampingRatio = r.number()),
      (r) => (d.maxSpringForce = Math.max(0, r.number())),
      (r) => (d.maxSpringTorque = Math.max(0, r.number())),
    ],
  };
}

function rotation(r: Reader) {
  const q = r.rotation();
  if (r instanceof JointImageReader && r.unitRotations) return q;
  if (q.length === 1) return quaternionFromAxisAngle([0, 0, 1], q[0]!);
  if (!Math.hypot(...q)) throw new RangeError('invalid joint rotation');
  return quaternionNormalize(q);
}

function spherical(input: Reader): Controls {
  let spring = input.flag(),
    hertz = input.number(),
    dampingRatio = input.number(),
    target = rotation(input),
    cone = input.flag(),
    coneAngle = Math.max(0, Math.min(Math.PI / 2, input.number())),
    twist = input.flag(),
    twistLimits = angleLimits(input),
    motor = input.flag(),
    maxMotorTorque = input.number(),
    motorVelocity = input.vec();
  return {
    save: () => ({
      values: [
        hertz,
        dampingRatio,
        ...target,
        coneAngle,
        ...twistLimits,
        maxMotorTorque,
        ...motorVelocity,
      ],
      switches: [spring, cone, twist, motor],
    }),
    settings(q) {
      // Native spring offsets are expressed in joint frame A. PhysJS
      // stores offsets in body A and applies them before the reference.
      const targetRotation = quaternionMultiply(
        quaternionMultiply(q, target),
        quaternionConjugate(q)
      );
      return {
        type: 'spherical',
        axis: [0, 0, 1],
        ...(spring && { hertz, dampingRatio, targetRotation }),
        ...(cone && { coneAngle }),
        ...(twist && { twistLimits }),
        ...(motor && { motorVelocity, maxMotorTorque }),
      };
    },
    edits: [
      (r) => (cone = r.flag()),
      (r) => (coneAngle = r.number()),
      (r) => (twist = r.flag()),
      (r) => (twistLimits = angleLimits(r)),
      (r) => (spring = r.flag()),
      (r) => (hertz = r.number()),
      (r) => (dampingRatio = r.number()),
      (r) => (target = rotation(r)),
      (r) => (motor = r.flag()),
      (r) => (motorVelocity = r.vec()),
      (r) => (maxMotorTorque = r.number()),
    ],
  };
}

function controls(kind: Kind, input: Reader, planar: boolean): Controls {
  switch (kind) {
    case 'distance':
      return distance(input, planar);
    case 'prismatic':
    case 'revolute':
    case 'wheel':
      return axial(input, kind, planar);
    case 'motor':
      return vectorMotor(input);
    case 'spherical':
      return spherical(input);
    case 'filter':
      return {
        settings: () => ({ type: 'filter' }),
        edits: [],
        save: () => ({ values: [], switches: [] }),
      };
    case 'weld': {
      let linearHertz = input.number(),
        angularHertz = input.number(),
        linearDampingRatio = input.number(),
        angularDampingRatio = input.number();
      return {
        save: () => ({
          values: [linearHertz, angularHertz, linearDampingRatio, angularDampingRatio],
          switches: [],
        }),
        settings: () => ({
          type: 'fixed',
          linearHertz,
          angularHertz,
          linearDampingRatio,
          angularDampingRatio,
        }),
        edits: [
          (r) => (linearHertz = r.number()),
          (r) => (linearDampingRatio = r.number()),
          (r) => (angularHertz = r.number()),
          (r) => (angularDampingRatio = r.number()),
        ],
      };
    }
    case 'parallel': {
      let hertz = input.number(),
        dampingRatio = input.number(),
        maxTorque = input.number();
      return {
        save: () => ({ values: [hertz, dampingRatio, maxTorque], switches: [] }),
        settings: () => ({ type: 'parallel', axis: [0, 0, 1], hertz, dampingRatio, maxTorque }),
        edits: [
          (r) => (hertz = r.number()),
          (r) => (dampingRatio = r.number()),
          (r) => (maxTorque = r.number()),
        ],
      };
    }
    case 'mover': {
      let linearVelocity = input.vec(),
        maxVelocityForce = input.vec();
      return {
        save: () => ({ values: [...linearVelocity, ...maxVelocityForce], switches: [] }),
        settings: () => ({ type: 'mover', linearVelocity, maxVelocityForce }),
        edits: [(r) => (linearVelocity = r.vec()), (r) => (maxVelocityForce = r.vec())],
      };
    }
    case 'pogo': {
      const normal = input.vec();
      let hertz = input.number(),
        dampingRatio = input.number(),
        restLength = input.number();
      const maxTensionForce = input.number(),
        maxCompressionForce = input.number(),
        impulse = input.number(),
        velocity = input.number();
      return {
        save: (joint) => ({
          values: [
            ...normal,
            hertz,
            dampingRatio,
            restLength,
            maxTensionForce,
            maxCompressionForce,
            joint.pogo?.impulse ?? impulse,
            joint.pogo?.velocity ?? velocity,
          ],
          switches: [],
        }),
        settings: () => ({
          type: 'pogo',
          normal,
          hertz,
          dampingRatio,
          restLength,
          maxTensionForce,
          maxCompressionForce,
          impulse,
          velocity,
        }),
        edits: [
          (r) => (restLength = r.number()),
          (r) => (hertz = r.number()),
          (r) => (dampingRatio = r.number()),
        ],
      };
    }
  }
}

function frame(r: Reader) {
  const p = r.vec();
  return { anchor: [p[0]!, p[1]!, p[2] ?? 0] as const, q: rotation(r) };
}
const maxFloat = 3.4028234663852886e38;
const defaults: BoxJointSettings = {
  hertz: 60,
  dampingRatio: 2,
  forceThreshold: maxFloat,
  torqueThreshold: maxFloat,
};

function commonSettings(s: BoxJointSettings = defaults) {
  if (
    ![s.hertz, s.dampingRatio, s.forceThreshold, s.torqueThreshold].every(
      (x) => Number.isFinite(x) && x >= 0
    )
  )
    throw new RangeError('invalid joint tuning or event threshold');
  return {
    control: { ...s },
    tuned: s.hertz !== defaults.hertz || s.dampingRatio !== defaults.dampingRatio,
  };
}
interface Binding extends Controls {
  opcode: number;
  saved?: BoxJointState;
  nativeReaction?: NonNullable<BoxJointState['nativeReaction']>;
  bearingFrames?: readonly number[];
  control: BoxJointSettings;
  tuned: boolean;
  reported?: number;
  weldImpulses?: number[];
  axisImpulses?: AxisImpulses;
  driveImpulses?: readonly number[];
  weldFrame?: number;
  handle: JointHandle;
  firstEdit: number;
  bodyA: BodyHandle;
  bodyB: BodyHandle;
  a: ReturnType<typeof frame>;
  b: ReturnType<typeof frame>;
  collideConnected: boolean;
}

function record(
  world: World,
  j: Binding,
  frames: ReadonlyMap<BodyHandle, BoxBodyFrame>
): JointRecord {
  const { bodyA, bodyB, collideConnected } = j;
  const a = localFrame(frames.get(bodyA), j.a);
  const b = localFrame(frames.get(bodyB), j.b);
  const settings = j.settings(a.q);
  const joint = buildJointRecord(world, {
    ...settings,
    bodyA,
    bodyB,
    collideConnected,
    anchorA: pointToWorld(bodyPose(world, bodyA), a.anchor).slice(0, world.dims),
    anchorB: pointToWorld(bodyPose(world, bodyB), b.anchor).slice(0, world.dims),
  });
  // Matching frames satisfy bodyA * localA = bodyB * localB. Using the
  // current body orientations instead would move zero on every retune.
  const reference = quaternionMultiply(a.q, quaternionConjugate(b.q));
  const axis =
    settings.type === 'pogo'
      ? [0, 1, 0]
      : settings.type === 'prismatic' || settings.type === 'wheel'
        ? [1, 0, 0]
        : [0, 0, 1];
  const oriented =
    settings.axis !== undefined || settings.type === 'revolute' || settings.type === 'pogo';
  const direction = (q: number[], v: number[]) => {
    const d = quaternionRotate(q, v);
    return [d[0]!, d[1]!, d[2]!] as const;
  };
  const previous = getJoint(world, j.handle);
  return {
    ...joint,
    localAnchorA: a.anchor,
    localAnchorB: b.anchor,
    reference: [reference[0]!, reference[1]!, reference[2]!, reference[3]!],
    ...(oriented && { localAxisA: direction(a.q, axis), localAxisB: direction(b.q, axis) }),
    ...(joint.axle && {
      axle: { ...joint.axle, a: direction(a.q, [0, 0, 1]), b: direction(b.q, [0, 0, 1]) },
    }),
    ...(previous?.pogo &&
      joint.pogo && {
        pogo: { ...joint.pogo, impulse: previous.pogo.impulse, velocity: previous.pogo.velocity },
      }),
    ...(previous?.reaction && { reaction: previous.reaction }),
  };
}

/** Joint data for the box representation. */
export class BoxJoints {
  private readonly definitions = new Map<bigint, Binding>();
  readonly handles = new Map<bigint, JointHandle>();
  private readonly ops: Catalog;
  /** Box3D 0.1.0 unsteered warm-start impulses in addition to the motor
   * channel, in world axes on body B (N m s). Empty in ordinary playback. */
  readonly wheelWarmStarts: {
    frame: number;
    substep: number;
    jointId: bigint;
    joint: JointHandle;
    extraAngularImpulse: readonly number[];
  }[] = [];
  readonly events: {
    frame: number;
    /** First qualifying compression sweep in ordered replay, one-based. */
    substep?: number;
    jointId: bigint;
    joint: JointHandle;
    force: number;
    torque: number;
  }[] = [];
  settings() {
    return new Map([...this.definitions].map(([id, b]) => [id, b.control] as const));
  }
  /** Capture controls in reader order. A PhysJS joint omits disabled
   * drives, so its active record alone cannot reconstruct future enables. */
  checkpoint() {
    const state = new Map<bigint, BoxJointState>();
    const frameValues = (frame: Binding['a']) => [
      ...frame.anchor.slice(0, this.world.dims),
      ...frame.q,
    ];
    for (const [id, b] of this.definitions) {
      const joint = this.world.joints.byHandle.get(b.handle)!;
      // Unchanged controls are immutable across adjacent retained frames.
      // Pogo has a separate, dynamically integrated spring velocity.
      if (!b.saved || joint.pogo) {
        const data = b.save(joint);
        b.saved = {
          handle: b.handle,
          bodyA: b.bodyA,
          bodyB: b.bodyB,
          opcode: b.opcode,
          collideConnected: b.collideConnected,
          settings: b.control,
          ...(b.tuned && { tuned: true as const }),
          ...(b.driveImpulses && { driveImpulses: b.driveImpulses }),
          ...(b.nativeReaction && { nativeReaction: b.nativeReaction }),
          ...(b.bearingFrames && { bearingFrames: b.bearingFrames }),
          ...(b.axisImpulses && { axisImpulses: b.axisImpulses }),
          ...(b.weldImpulses && { weldImpulses: b.weldImpulses }),
          unitRotations: true,
          values: [...frameValues(b.a), ...frameValues(b.b), ...data.values],
          switches: data.switches,
        };
      }
      state.set(id, b.saved);
    }
    return state;
  }
  hooks(boxWelds: boolean, commit: boolean, frame: number, mixed = false) {
    const jointResponse = new Map<JointHandle, WeldResponse & AxisResponse & DriveResponse>();
    for (const [jointId, b] of this.definitions) {
      // A checkpoint can change solvers. The iterative path does not emit
      // a relaxed weld cache, so an older impulse expires on its first step.
      if (!boxWelds && commit && b.weldImpulses) {
        delete b.saved;
        delete b.weldImpulses;
      }
      if (!mixed && commit && (b.axisImpulses || b.driveImpulses)) {
        delete b.saved;
        delete b.axisImpulses;
        delete b.driveImpulses;
      }
      const joint = this.world.joints.byHandle.get(b.handle);
      // The signed getter uses pre-solve frames even after rotation. Only
      // replace the frames when a solver actually commits new impulses.
      const frames =
        this.reportReactions && commit && (joint?.type === 'hinge' || joint?.type === 'parallel')
          ? [
              ...quaternionMultiply(
                [...bodyPose(this.world, b.bodyA).rotation],
                localFrame(this.frames.get(b.bodyA), b.a).q
              ),
              ...quaternionMultiply(
                [...bodyPose(this.world, b.bodyB).rotation],
                localFrame(this.frames.get(b.bodyB), b.b).q
              ),
            ]
          : undefined;
      if (mixed && joint && hasAxis(joint)) {
        jointResponse.set(b.handle, {
          ...b.control,
          [axisPass]: {
            frameA: localFrame(this.frames.get(b.bodyA), b.a).q,
            previous: () => b.axisImpulses,
            ...(this.nativeDistance &&
              joint.type === 'distance' && { retainDistance: true as const }),
            ...(commit && {
              remember: (cache: AxisImpulses) => {
                delete b.saved;
                if (frames) b.bearingFrames = frames;
                b.axisImpulses = cache;
              },
            }),
          },
        });
      } else if (mixed && joint && driveSize(joint)) {
        const nativeWheel = this.nativeWheel && joint.type === 'wheel';
        const unsteered = nativeWheel && !b.save(joint).switches[3];
        jointResponse.set(b.handle, {
          ...b.control,
          [drivePass]: {
            frameA: localFrame(this.frames.get(b.bodyA), b.a).q,
            previous: () => b.driveImpulses,
            ...(nativeWheel && { nativeWheel: true as const }),
            ...(unsteered && {
              extraSpin: (substep: number, extraAngularImpulse: readonly number[]) => {
                if (commit)
                  this.wheelWarmStarts.push({
                    frame,
                    substep,
                    jointId,
                    joint: b.handle,
                    extraAngularImpulse,
                  });
              },
            }),
            ...(commit && {
              remember: (cache: readonly number[]) => {
                delete b.saved;
                if (frames) b.bearingFrames = frames;
                // Box3D suspends the steering spring and stops while the
                // bearing is fixed. A cold start clears dormant channels too.
                b.driveImpulses =
                  unsteered && b.driveImpulses && this.world.solver.options?.warmStart !== false
                    ? [...cache.slice(0, 8), ...b.driveImpulses.slice(8)]
                    : cache;
              },
            }),
          },
        });
      } else if (boxWelds && joint?.type === 'fixed') {
        jointResponse.set(b.handle, {
          ...b.control,
          [weldPass]: {
            // Cold starting discards only the preceding frame. Subsequent
            // substeps of the same native step still carry relaxed impulses.
            ...(b.weldImpulses &&
              (b.weldFrame === frame || this.world.solver.options?.warmStart !== false) && {
                previous: b.weldImpulses,
              }),
            ...(commit && {
              remember: (impulses: number[]) => {
                delete b.saved;
                b.weldImpulses = impulses;
                b.weldFrame = frame;
              },
            }),
          },
        });
      } else if (b.tuned) jointResponse.set(b.handle, b.control);
    }
    return jointResponse.size ? { jointResponse } : {};
  }
  sampleReactions(inverseDt: number) {
    for (const b of this.definitions.values()) {
      const joint = this.world.joints.byHandle.get(b.handle)!;
      if (this.world.dims === 2) {
        b.nativeReaction = planarReaction(
          this.world,
          joint,
          b,
          b.save(joint),
          inverseDt,
          this.loadedReaction(b, joint, inverseDt)
        );
      } else {
        const frameA = localFrame(this.frames.get(b.bodyA), b.a).q;
        const lowerTravel = joint.type === 'wheel' ? b.save(joint).values[2]! : 0;
        b.nativeReaction = nativeReaction(this.world, joint, frameA, b, inverseDt, lowerTravel);
      }
      delete b.saved;
    }
  }
  /** Disabled joints keep their impulses. Native reaction getters convert
   * those impulses with the current inverse substep, even after a rate change. */
  disabledReactions(inverseDt: number) {
    const disabled = this.world.bodies.disabled;
    if (!disabled?.size) return;
    for (const b of this.definitions.values()) {
      if (!disabled.has(b.bodyA) && !disabled.has(b.bodyB)) continue;
      const joint = getJoint(this.world, b.handle)!;
      const reaction = this.loadedReaction(b, joint, inverseDt);
      if (reaction) this.world.joints.byHandle.set(b.handle, { ...joint, reaction });
    }
  }
  private loadedReaction(b: Binding, joint: JointRecord, inverseDt: number) {
    if (joint.pogo) {
      const value = joint.pogo.impulse * inverseDt;
      if (!Number.isFinite(value)) throw new RangeError('invalid Box pogo reaction');
      const force = joint.pogo.normal.map((v) => v * value),
        torque = [0, 0, 0];
      return { force, torque, spring: { force, torque } };
    }
    if (b.weldImpulses) {
      const load = b.weldImpulses.map((x) => x * inverseDt);
      if (!load.every(Number.isFinite)) throw new RangeError('invalid Box weld reaction');
      return { force: load.slice(0, 3), torque: load.slice(3) };
    }
    if (!b.axisImpulses && !b.driveImpulses) return;
    const frameA = localFrame(this.frames.get(b.bodyA), b.a).q;
    return b.axisImpulses
      ? axisReaction(this.world, joint, frameA, b.axisImpulses, inverseDt)
      : driveReaction(this.world, joint, frameA, b.driveImpulses!, inverseDt);
  }
  /** The native engine raises at most one event per joint and recorded
   * step, even when several substeps cross its thresholds. */
  report(frame: number, mixed = false) {
    if (mixed) {
      const graph = this.world.solver.box2D ?? this.world.solver.box3D;
      const ids = new Map<JointHandle, bigint>();
      const thresholds = new Map<JointHandle, BoxJointSettings>();
      for (const [id, b] of this.definitions) {
        // Neither native overflow loop raises threshold events. Direct
        // PhysJS event inspection still sees these physical loads.
        if (graph?.colors.get('j' + b.handle) === overflow) continue;
        if (b.control.forceThreshold === maxFloat && b.control.torqueThreshold === maxFloat)
          continue;
        ids.set(b.handle, id);
        thresholds.set(b.handle, b.control);
      }
      if (!ids.size) return;
      const loads =
        this.world.dims === 2
          ? box2DJointEvents(this.world, thresholds)
          : box3DJointEvents(this.world, thresholds, { nativeTorque: true });
      for (const { joint, substep, force, torque } of loads)
        this.events.push({
          frame,
          jointId: ids.get(joint)!,
          joint,
          substep: substep ?? 1,
          force,
          torque,
        });
      return;
    }
    const active = (body: BodyHandle) =>
      getBodyType(this.world, body) !== 'static' && !isSleeping(this.world, body);
    for (const [jointId, b] of this.definitions) {
      const { handle, bodyA, bodyB, control } = b;
      if (
        b.reported === frame ||
        (control.forceThreshold === maxFloat && control.torqueThreshold === maxFloat)
      )
        continue;
      const reaction = getJoint(this.world, handle)?.reaction;
      if (
        !reaction ||
        !isBodyEnabled(this.world, bodyA) ||
        !isBodyEnabled(this.world, bodyB) ||
        (!active(bodyA) && !active(bodyB))
      )
        continue;
      const force = Math.hypot(...reaction.force),
        torque = Math.hypot(...reaction.torque);
      if (force >= control.forceThreshold || torque >= control.torqueThreshold) {
        b.reported = frame;
        this.events.push({ frame, jointId, joint: handle, force, torque });
      }
    }
  }
  refresh(body: BodyHandle) {
    const changed = new Set<JointHandle>();
    for (const j of this.definitions.values())
      if (j.bodyA === body || j.bodyB === body) {
        delete j.saved;
        delete j.weldImpulses;
        delete j.axisImpulses;
        delete j.driveImpulses;
        replaceJoint(this.world, j.handle, record(this.world, j, this.frames));
        changed.add(j.handle);
      }
    for (const [handle, j] of this.world.joints.byHandle)
      if ((j.bodyA === body || j.bodyB === body) && !changed.has(handle))
        throw new RangeError('moving the mass frame requires native joint bindings');
  }
  constructor(
    private readonly world: World,
    private readonly frames: ReadonlyMap<BodyHandle, BoxBodyFrame>,
    private readonly nativeWheel = false,
    private readonly reportReactions = false,
    private readonly nativeDistance = false
  ) {
    this.ops = world.dims === 2 ? planarOps : spatialOps;
  }

  creates(op: number) {
    return this.ops.has(op);
  }

  prune() {
    for (const [id, handle] of this.handles)
      if (!getJoint(this.world, handle)) {
        this.handles.delete(id);
        this.definitions.delete(id);
      }
  }

  /** A fresh world needs the joint itself. A replay clone already has it and
   * only needs independent edit state. Neither operation wakes sleeping bodies. */
  restore(
    states: ReadonlyMap<bigint, BoxJointState>,
    initial: boolean,
    inverseSubstep = 0,
    ordered = false
  ) {
    const bound = new Set<JointHandle>();
    for (const [id, state] of states) {
      const { handle, bodyA, bodyB, collideConnected, opcode } = state;
      const op = this.ops.get(opcode);
      if (
        typeof id !== 'bigint' ||
        id <= 0n ||
        !op ||
        bound.has(handle) ||
        (state.tuned !== undefined && state.tuned !== true) ||
        (state.unitRotations !== undefined && state.unitRotations !== true) ||
        typeof collideConnected !== 'boolean'
      )
        throw new RangeError('invalid initial joint binding');
      const [kind, firstEdit] = op;
      const r = new JointImageReader(state, this.world.dims);
      const a = frame(r),
        b = frame(r);
      const binding: Binding = {
        opcode,
        handle,
        bodyA,
        bodyB,
        collideConnected,
        firstEdit,
        a,
        b,
        ...controls(kind, r, this.world.dims === 2),
        ...commonSettings(state.settings),
        ...(state.tuned && { tuned: true }),
      };
      r.finish();
      let joint = record(this.world, binding, this.frames);
      if (this.reportReactions) {
        if (state.bearingFrames !== undefined)
          binding.bearingFrames = checkedFrames(joint, state.bearingFrames);
        if (state.nativeReaction !== undefined)
          binding.nativeReaction = checkedReading(state.nativeReaction, this.world.dims);
      }
      if (state.driveImpulses !== undefined) {
        const impulses = checkedDrive(this.world.dims, joint, state.driveImpulses);
        binding.driveImpulses = impulses;
      }
      if (state.axisImpulses !== undefined) {
        const impulses = checkedAxis(this.world.dims, joint, state.axisImpulses);
        binding.axisImpulses = impulses;
      }
      if (state.weldImpulses !== undefined) {
        const impulse = state.weldImpulses;
        if (
          kind !== 'weld' ||
          !Array.isArray(impulse) ||
          impulse.length !== 6 ||
          !Array.from(impulse).every(Number.isFinite) ||
          (this.world.dims === 2 && (impulse[2] !== 0 || impulse[3] !== 0 || impulse[4] !== 0))
        )
          throw new RangeError('invalid Box weld impulse');
        binding.weldImpulses = [...impulse];
      }
      if (initial) {
        const reaction =
          inverseSubstep > 0 &&
          (ordered || binding.weldImpulses) &&
          this.loadedReaction(binding, joint, inverseSubstep);
        if (reaction) joint = { ...joint, reaction };
        if (handle !== this.world.joints.next) throw new RangeError('invalid initial joint index');
        this.world.joints.next++;
        this.world.joints.byHandle.set(handle, joint);
      } else {
        const existing = getJoint(this.world, handle);
        if (
          !existing ||
          existing.bodyA !== bodyA ||
          existing.bodyB !== bodyB ||
          existing.type !== joint.type
        )
          throw new RangeError('mismatched initial joint binding');
      }
      bound.add(handle);
      this.handles.set(id, handle);
      this.definitions.set(id, binding);
    }
  }

  create(
    op: number,
    r: CommandReader,
    bodies: ReadonlyMap<bigint, BodyHandle>,
    islands?: BoxIslands
  ) {
    const [kind, firstEdit] = this.ops.get(op)!;
    r.skip(8); // user data
    const bodyA = bodies.get(r.id()),
      bodyB = bodies.get(r.id());
    if (bodyA === undefined || bodyB === undefined) throw new RangeError('unbound joint body');
    const a = frame(r),
      b = frame(r);
    const common = commonSettings({
      forceThreshold: r.number(),
      torqueThreshold: r.number(),
      hertz: r.number(),
      dampingRatio: r.number(),
    });
    r.skip(4); // Drawing scale.
    const collideConnected = r.flag();
    const state = controls(kind, r, this.world.dims === 2);
    const id = r.id();
    if (!id || this.handles.has(id)) throw new RangeError('invalid native joint ID');
    const handle = this.world.joints.next as JointHandle;
    const joint = {
      ...state,
      ...common,
      bodyA,
      bodyB,
      a,
      b,
      collideConnected,
      handle,
      firstEdit,
      opcode: op,
    };
    const initial = record(this.world, joint, this.frames);
    this.world.joints.next++;
    replaceJoint(this.world, handle, initial, !islands);
    islands?.link(bodyA, bodyB);
    this.handles.set(id, handle);
    this.definitions.set(id, joint);
  }

  command(op: number, r: CommandReader, islands?: BoxIslands) {
    const planar = this.world.dims === 2;
    const id = r.id();
    const j = this.definitions.get(id);
    if (!j) throw new RangeError('unbound native joint ' + id);
    delete j.saved;
    const common = op - (planar ? 0x90 : 0x99);
    if (common === 0) {
      const wake = planar || r.flag();
      if (islands) {
        islands.unlink(j.bodyA, j.bodyB, wake);
        unlinkJoint(this.world, j.handle);
      } else removeJoint(this.world, j.handle);
      this.definitions.delete(id);
      this.handles.delete(id);
      return;
    }
    if (common >= 5 && common <= 7) {
      const patch =
        common === 5
          ? { hertz: r.number(), dampingRatio: r.number() }
          : common === 6
            ? { forceThreshold: r.number() }
            : { torqueThreshold: r.number() };
      j.control = commonSettings({ ...j.control, ...patch }).control;
      if (common === 5) j.tuned = true;
      return;
    }
    // Explicit wakes, collision policy edits and spring retuning leave
    // the world-axis wrench intact. Moving either anchor invalidates it.
    if (common === 1 || common === 2) {
      delete j.weldImpulses;
      delete j.axisImpulses;
      delete j.driveImpulses;
    }
    if (common === 4) {
      if (islands) return islands.wakeJoint(j.bodyA, j.bodyB);
      replaceJoint(this.world, j.handle, getJoint(this.world, j.handle)!);
      return;
    }
    if (common === 1) j.a = frame(r);
    else if (common === 2) j.b = frame(r);
    else if (common === 3) j.collideConnected = r.flag();
    else {
      const edit = j.edits[op - j.firstEdit];
      if (!edit) throw new RangeError('unsupported or mismatched joint command');
      const cache = j.axisImpulses;
      const joint = getJoint(this.world, j.handle)!;
      const switches = (cache || j.driveImpulses) && j.save(joint).switches;
      edit(r);
      if (j.driveImpulses && switches)
        j.driveImpulses = editDrive(
          joint,
          j.driveImpulses,
          switches,
          j.save(joint).switches,
          op - j.firstEdit,
          this.nativeWheel
        );
      if (cache && switches) {
        // Native flag setters invalidate just the switched channel. A
        // distance length edit also resets its two unilateral stops.
        const next = j.save(joint).switches;
        const radial = joint.type === 'distance';
        const i = op - j.firstEdit;
        const length = radial && (i === 0 || (!planar && i === 6));
        j.axisImpulses = {
          ...cache,
          ...((length || (!radial && switches[0] !== next[0])) && { spring: 0 }),
          ...((length || (!radial && switches[1] !== next[1])) && { lower: 0, upper: 0 }),
          ...(switches[2] !== next[2] && { motor: 0 }),
        };
      }
    }
    replaceJoint(this.world, j.handle, record(this.world, j, this.frames), !islands);
  }
}
