import { sweepPass, type SweepPass } from '../collision/contact-simplex';
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import type { BodyHandle, ColliderRecord, World } from '@danielsimonjr/physjs-core';
import { colliderPose, makePose, pointToWorld } from '../collision/pose';
import { rigidMotion, type Motion } from '../collision/rigid-sweep';
import { length, scale, sub } from '../collision/vector';
import { fields, finite, scalar } from '../continuum/common';
import { continuousSlices, firstImpact, type ContinuousOptions } from '../world/continuous';
import type { MultibodyContact } from './contact';
import { forwardKinematics } from './dynamics';
import type { Multibody } from './model';
import type { MultibodySceneEntry } from './scene';
import { shaftBinding, type MultibodyShaftNetwork } from './scene-shafts';
import { reactions as deviceReactions } from './step';
import { sceneRule, type MultibodySceneJoint } from './scene-joints';
import { moveCoordinates } from './step';
import { sampleAcceleration, derivativeBounds } from './acceleration';

/** All active, responding pairs involving a mapped link are swept. */
export type MultibodyContinuousOptions = Pick<
  ContinuousOptions,
  'substeps' | 'maxSubsteps' | 'simplexCache'
> & {
  /** Integrate a linear change in generalized velocities within each smooth slice. */
  readonly acceleration?: boolean;
};

type Path = (c: ColliderRecord) => Motion;
const zero = [0, 0, 0];

/** Bounds in units of the normalized step fraction. A single moving axis
 * permits the exact rigid orbit optimization, even with translating ancestors. */
const base = {
  speed: 0,
  acceleration: 0,
  angle: 0,
  angularAcceleration: 0,
  orbit: -1,
  compound: false,
};

function linkPaths(
  world: World,
  scene: MultibodySceneEntry,
  end: Multibody,
  dt: number,
  paths: Map<BodyHandle, Path>,
  accelerated: boolean
) {
  const initial = accelerated ? scene.multibody : { ...scene.multibody, velocity: end.velocity };
  const start = forwardKinematics(initial);
  const finish = forwardKinematics(end);
  const bounds: (typeof base)[] = [];
  // Interpolate joint coordinates, including whole turns. Interpolation
  // between collider endpoints would cut across the arm's true orbit.
  let last = 0,
    frames = start;
  const at = (t: number) => {
    if (t === last) return frames;
    const sample = accelerated
      ? sampleAcceleration(initial, start, end.velocity, dt, t)
      : { ...initial, position: initial.position.slice() };
    if (!accelerated) moveCoordinates(sample, start, end.velocity, t * dt);
    frames = forwardKinematics(sample);
    last = t;
    return frames;
  };
  for (const [i, link] of end.links.entries()) {
    const { parent, dof, floating, rotary } = link;
    const p = bounds[parent] ?? base;
    const a = start[i]!,
      b = finish[i]!;
    const rates = accelerated ? derivativeBounds(initial, end, i, dt) : undefined;
    const turn =
      rates?.angular.speed ??
      dt * length(sub(a.angularVelocity, start[parent]?.angularVelocity ?? zero));
    const slide =
      rates?.linear.speed ??
      (floating
        ? dt * length(a.linearVelocity)
        : !rotary && dof >= 0
          ? dt * Math.abs(end.velocity[dof]!)
          : 0);
    const translationChange = rates?.linear.acceleration ?? 0;
    const angularChange = rates?.angular.acceleration ?? 0;
    // A quadratic prismatic arm deviates from its endpoint chord by
    // at most one eighth of its second derivative in normalized time.
    const arm = floating
      ? 0
      : Math.max(
          length(sub(a.origin, start[parent]?.position ?? zero)),
          length(sub(b.origin, finish[parent]?.position ?? zero))
        ) +
        translationChange / 8;
    const radius = length(sub(a.position, a.origin));
    const angle = p.angle + turn;
    const angularAcceleration = p.angularAcceleration + p.angle * turn + angularChange;
    const speed = p.speed + p.angle * arm + slide + angle * radius;
    const acceleration =
      p.acceleration +
      translationChange +
      (p.angularAcceleration + p.angle ** 2) * arm +
      2 * p.angle * slide +
      (angularAcceleration + angle ** 2) * radius;
    const orbit = turn ? i : p.orbit;
    const compound =
      p.compound ||
      angularChange > 0 ||
      translationChange > 0 ||
      (p.angle > 0 && (turn > 0 || slide > 0));
    bounds.push({ speed, acceleration, angle, angularAcceleration, orbit, compound });
    const body = scene.bodies.get(link.id);
    if (body === undefined) continue;
    paths.set(body, (c) => {
      const pose = colliderPose(world, c);
      if (!compound && orbit < 0) return rigidMotion(c.shape, pose, sub(b.position, a.position));
      if (!compound) {
        const axis = start[orbit]!;
        return rigidMotion(
          c.shape,
          pose,
          sub(finish[orbit]!.origin, axis.origin),
          scale(axis.angularVelocity, dt),
          axis.origin
        );
      }
      const motion = rigidMotion(c.shape, pose, zero, zero, a.position);
      return {
        ...motion,
        angle,
        curve: {
          speed,
          acceleration,
          angularAcceleration,
          at(t) {
            const f = at(t)[i]!;
            const parentPose = makePose(f.position, f.rotation);
            const position = c.offset ? pointToWorld(parentPose, c.offset) : f.position;
            const rotation = c.rotation
              ? quaternionMultiply(f.rotation, [...c.rotation])
              : f.rotation;
            return {
              center: f.position,
              pose: makePose(position, rotation),
              move: scale(f.linearVelocity, dt),
              spin: scale(f.angularVelocity, dt),
            };
          },
        },
      };
    });
  }
}

/** Find an impact along the motion of a multibody link. */
export function linkImpact(
  before: World,
  after: World,
  dt: number,
  scenes: readonly MultibodySceneEntry[],
  models: Multibody[],
  accepts: (a: BodyHandle, b: BodyHandle) => boolean,
  accelerated: boolean,
  hints?: SweepPass
) {
  const paths = new Map<BodyHandle, Path>();
  scenes.forEach((scene, i) => linkPaths(before, scene, models[i]!, dt, paths, accelerated));
  return firstImpact(
    before,
    after,
    dt,
    false,
    { motion: (c) => paths.get(c.body)?.(c), accepts },
    undefined,
    undefined,
    hints
  );
}

type Owners = Map<BodyHandle, { scene: number; index: number }>;

/** Back up all reduced state outside the world's snapshot. Average efforts
 * over the requested interval and sum impulses across accepted solves. */
function reactions(
  scenes: readonly MultibodySceneEntry[],
  joints: readonly MultibodySceneJoint[],
  network?: MultibodyShaftNetwork
) {
  if (!Array.isArray(joints)) throw new TypeError('expected an array of scene joints');
  const arrays: {
    value: Float64Array;
    initial: Float64Array;
    sum?: Float64Array;
    average: boolean;
  }[] = [];
  function keep(value: Float64Array, mode?: 'average' | 'sum') {
    arrays.push({
      value,
      initial: value.slice(),
      average: mode === 'average',
      ...(mode && { sum: new Float64Array(value.length) }),
    });
  }
  function keepDevices(m: Parameters<typeof deviceReactions>[0]) {
    for (const b of m.shaftGearboxes ?? []) keep(b.state);
    for (const e of m.shaftEngines ?? []) keep(e.state);
    for (const c of m.clutches ?? []) if (c.thermal) keep(c.thermal.state);
    for (const c of m.torqueConverters ?? []) if (c.thermal) keep(c.thermal.state);
    for (const loop of deviceReactions(m)) {
      keep(loop.impulse, 'sum');
      keep(loop.force, 'average');
    }
  }
  if (network !== undefined) keepDevices(shaftBinding(network).devices);
  const times = scenes.map(({ multibody: m }) => {
    keep(m.position);
    keep(m.velocity);
    keep(m.motorEffort, 'average');
    keep(m.limitImpulse, 'sum');
    keepDevices(m);
    return m.time;
  });
  const controls = joints.map(sceneRule).map((rule) => {
    if (rule.cable) {
      keep(rule.cable.impulses, 'sum');
      keep(rule.cable.means, 'average');
    }
    keep(rule.impulse, 'sum');
    keep(rule.angularImpulse, 'sum');
    keep(rule.force, 'average');
    keep(rule.torque, 'average');
    return { rule, drive: rule.driveEffort, limit: rule.limitImpulse, effort: 0, impulse: 0 };
  });
  return {
    accept(h: number, dt: number, final: boolean) {
      for (const { value, sum, average } of arrays)
        if (sum) {
          for (let i = 0; i < sum.length; i++) sum[i]! += value[i]! * (average ? h / dt : 1);
          if (final) value.set(finite(sum));
        }
      for (const control of controls) {
        const { rule } = control;
        control.effort += rule.driveEffort * (h / dt);
        control.impulse += rule.limitImpulse;
        if (final) {
          rule.driveEffort = scalar('drive effort', control.effort, 'finite');
          rule.limitImpulse = scalar('limit impulse', control.impulse, 'finite');
        }
      }
      if (final)
        scenes.forEach(({ multibody: m }, i) => {
          m.time = scalar('time', times[i]! + dt, 'finite');
        });
    },
    restore() {
      for (const { value, initial } of arrays) value.set(initial);
      for (const { rule, drive, limit } of controls) {
        rule.driveEffort = drive;
        rule.limitImpulse = limit;
      }
      scenes.forEach(({ multibody: m }, i) => {
        m.time = times[i]!;
      });
    },
  };
}

/** Advance the scenes with continuous collision detection. */
export function continuousSceneStep(
  scenes: readonly MultibodySceneEntry[],
  dt: number,
  continuous: true | MultibodyContinuousOptions,
  joints: readonly MultibodySceneJoint[],
  attempt: (
    h: number,
    impulseDuration: number | undefined,
    hints: SweepPass
  ) => { fraction: number; owners: Owners; contacts: MultibodyContact[] },
  network?: MultibodyShaftNetwork
) {
  const options = continuous === true ? {} : continuous;
  fields('continuous', options, ['substeps', 'maxSubsteps', 'acceleration', 'simplexCache']);
  if (options.acceleration !== undefined && typeof options.acceleration !== 'boolean')
    throw new TypeError('expected boolean acceleration');
  const impulseDuration = options.acceleration ? dt * 1e-8 : undefined;
  const hints = sweepPass(options.simplexCache, scenes[0]!.world.dims === 2);
  const state = reactions(scenes, joints, network);
  const contacts: MultibodyContact[] = [];
  let owners: Owners = new Map();
  try {
    continuousSlices(scenes[0]!.world, dt, options, (h, offset, final) => {
      const result = attempt(h, impulseDuration, hints);
      if (result.fraction < 1) return result.fraction;
      owners = result.owners;
      for (const point of result.contacts) contacts.push({ ...point, substep: { offset, dt: h } });
      state.accept(h, dt, final);
      return 1;
    });
    hints?.finish();
    return { contacts, owners };
  } catch (error) {
    state.restore();
    throw error;
  }
}
