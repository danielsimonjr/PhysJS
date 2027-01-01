/** Contact impulses in the tangent space of an articulation and its rigid surroundings. */
import {
  COLLISION_DEFAULTS,
  COMBINE_RULES,
  MATERIAL_FIELDS,
  SOLVER_DEFAULTS,
  type BodyHandle,
  type ColliderRecord,
  type ContactManifold,
  type JointHandle,
  type JointRecord,
  type MaterialFieldName,
  type World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, colliderPose, directionToWorld } from '../collision/pose';
import { add, cross, dot, neg, scale, sub, type Vec } from '../collision/vector';
import { scalar } from '../continuum/common';
import { worldInverseInertia } from '../dynamics/sample';
import { wakeSlot } from '../dynamics/sleep';
import { projectFrictionCone } from '../dynamics/friction-cone';
import {
  rollingBlock,
  rollingLength,
  pointResistance,
  seedResistance,
  sweepResistance,
  cacheResistance,
  totalResistance,
  type RollingBlock,
} from '../dynamics/rolling';
import {
  COMBINERS,
  rigidSweeps,
  type SolverBatch,
  type PairProjector,
  type SolverBody,
  type SolvedContact,
} from '../dynamics/solver';
import { queueContactReports } from '../world/events';
import { requireSlot } from '../world/handles';
import { columns, type MultibodyFrame } from './dynamics';
import type { Multibody } from './model';
import type { prepareMotion, MotionPhase } from './step';
import { cacheLinkPoints, contactTangents, linkPatch, linkSeed } from './warm-start';
import { compileBridgeJoints } from './scene-world-joints';

type Motion = ReturnType<typeof prepareMotion>;
type State = ReturnType<Motion['project']>;

/** Private block of the contact solve. Each mechanism factors only its own inertia. */
export interface ContactMechanism {
  readonly model: Multibody;
  readonly frames: MultibodyFrame[];
  readonly motion: Motion;
  state: State;
}

/** Link that participates in the contact solve. */
export interface ContactLink {
  readonly mechanism: ContactMechanism;
  readonly index: number;
}

type ContactMap = ReadonlyMap<BodyHandle, ContactLink>;

/** A positive normal impulse acts on B along contact.normal. The other side receives its opposite. */
export interface MultibodyContact extends SolvedContact {
  /** Time from the start of a continuous scene step and duration of this contact solve, in seconds. */
  readonly substep?: { readonly offset: number; readonly dt: number };
  /** A missing link ID denotes an ordinary world body. */
  readonly linkA: string | undefined;
  readonly linkB: string | undefined;
  /** Free angular impulse on B from rolling and twisting resistance. */
  readonly angularImpulse: number[];
}

const zero = [0, 0, 0];

function coefficient(a: ColliderRecord, b: ColliderRecord, key: MaterialFieldName) {
  const rank = (c: ColliderRecord) =>
    c.combine?.[key] ? COMBINE_RULES.indexOf(c.combine[key]) : -1;
  const rule = COMBINE_RULES[Math.max(rank(a), rank(b))] ?? MATERIAL_FIELDS[key].combine;
  const initial = MATERIAL_FIELDS[key].initial;
  return COMBINERS[rule](a[key] ?? initial, b[key] ?? initial);
}

/** One row of a rigid body's generalized wrench Jacobian, with the signed inverse response. */
function rigidPart(
  world: World,
  handle: BodyHandle,
  linear: Vec,
  angular: Vec,
  bodies?: ReadonlyMap<number, SolverBody>
) {
  const pose = bodyPose(world, handle);
  const slot = requireSlot(world.bodies, handle);
  const lock = world.locks?.get(handle);
  const state = world.bodies.fields;
  const at = slot * 3;
  const originalV = state.linearVelocity.subarray(at, at + 3),
    originalW = state.angularVelocity.subarray(at, at + 3);
  // Awake participants of ordinary constraints have staged velocities.
  // The world arrays still hold post-load, pre-warm-start velocities.
  const staged = bodies?.get(slot);
  const useStaged = !!staged && (staged.inverseMass > 0 || staged.rotationOnly === true);
  const v = useStaged ? staged.v : originalV,
    w = useStaged ? staged.w : originalW;
  const inv = state.inverseMass[slot]!;
  const invI = Array.from(state.inverseInertia.subarray(at, at + 3));
  const hasRot = invI.some((x) => x > 0);
  const dv = linear.map((x, i) => (lock?.translation[i] ? 0 : inv * x));
  const dw = hasRot ? worldInverseInertia(pose.rotation, invI, angular, lock?.rotation) : zero;
  const mobile = inv > 0 || hasRot;
  return {
    inverse: dot(linear, dv) + dot(angular, dw),
    dv,
    dw,
    coupling(other: { dv: Vec; dw: Vec }) {
      return dot(linear, other.dv) + dot(angular, other.dw);
    },
    speed(initial = false) {
      let sum = 0;
      const linearSpeed = initial ? originalV : v,
        spin = initial ? originalW : w;
      for (let i = 0; i < 3; i++) sum += linear[i]! * linearSpeed[i]! + angular[i]! * spin[i]!;
      return sum;
    },
    apply(amount: number) {
      if (!mobile) return;
      // Another point can set a previously stationary link in motion
      // midway through the solve, after the initial wake pass.
      if (amount && state.asleep[slot]) wakeSlot(world, slot);
      for (let i = 0; i < 3; i++) {
        v[i] = scalar('linear velocity', v[i]! + amount * dv[i]!, 'finite');
        w[i] = scalar('angular velocity', w[i]! + amount * dw[i]!, 'finite');
      }
    },
  };
}

/**
 * Combine generalized wrench Jacobians on each mechanism and/or rigid endpoint.
 * Positive impulse applies `(+linear, +angularB)` on `bodyB` and `(-linear, -angularA)` on `bodyA`.
 */
export function wrenchRow(
  world: World,
  links: ContactMap,
  bodyA: BodyHandle,
  bodyB: BodyHandle,
  linear: Vec,
  angularA: Vec,
  angularB: Vec,
  bodies?: ReadonlyMap<number, SolverBody>
) {
  const jacobians = new Map<ContactMechanism, number[]>();
  let rigid: ReturnType<typeof rigidPart> | undefined;
  for (const side of [0, 1] as const) {
    const body = side === 0 ? bodyA : bodyB;
    const lin = side === 0 ? neg(linear) : linear;
    const ang = side === 0 ? neg(angularA) : angularB;
    const link = links.get(body);
    if (!link) {
      rigid = rigidPart(world, body, lin, ang, bodies);
      continue;
    }
    const { mechanism, index } = link;
    const { model, frames } = mechanism;
    let J = jacobians.get(mechanism);
    if (!J) {
      J = new Array<number>(model.velocity.length).fill(0);
      jacobians.set(mechanism, J);
    }
    for (const c of columns(model, frames, index, frames[index]!.position))
      J[c.dof]! += dot(lin, c.linear) + dot(ang, c.angular);
  }
  const parts = Array.from(jacobians, ([mechanism, J]) => {
    const { motion } = mechanism;
    const raw = motion.response(J);
    const response = motion.mobility(raw);
    const measure = (v: ArrayLike<number>) => J.reduce((s, j, k) => s + j * v[k]!, 0);
    // A fully constrained direction has zero mobility. Roundoff in the
    // loop projection can otherwise give it a negative bracketing slope.
    const inverse = Math.max(0, measure(response));
    return { mechanism, motion, J, raw, response, measure, inverse };
  });
  const rigidInverse = rigid?.inverse ?? 0;
  const inverse = scalar(
    'contact inverse mass',
    parts.reduce((s, p) => s + p.inverse, rigidInverse),
    'finite'
  );
  // The unbounded components provide a lower bound for the secant slope.
  const minimumInverse = parts.reduce(
    (s, p) => s + (p.motion.constrained ? 0 : p.inverse),
    rigidInverse
  );
  const measure = (states?: State[], initial = false) =>
    parts.reduce(
      (s, p, i) => s + p.measure((states?.[i] ?? p.mechanism.state).velocity),
      rigid?.speed(initial) ?? 0
    );
  return {
    direction: [...linear],
    angularB: [...angularB],
    inverse,
    minimumInverse,
    constrained: parts.some((p) => p.motion.constrained),
    responses: parts.map((p) => p.response),
    rigid,
    coupling(other: { responses: number[][]; rigid: typeof rigid }) {
      // All rows at a point enumerate the same bodies in A, B order.
      return (
        parts.reduce((s, p, i) => s + p.measure(other.responses[i]!), 0) +
        (rigid && other.rigid ? rigid.coupling(other.rigid) : 0)
      );
    },
    maxSpeed() {
      if (rigidInverse > 0) return Infinity;
      return parts.reduce((sum, p) => sum + p.motion.maxSpeed(p.J), rigid?.speed() ?? 0);
    },
    impulse: 0,
    stopSpeed: Infinity,
    stopSpeedNeg: -Infinity,
    speed: () => measure(),
    initialSpeed: () => measure(undefined, true),
    trial(amount: number) {
      const states = parts.map(({ motion, raw }) =>
        motion.project(motion.free.map((v, i) => v + amount * raw[i]!))
      );
      return { states, speed: measure(states) + amount * rigidInverse };
    },
    stopped(a: State[], b: State[]) {
      return parts.every((p, i) => p.motion.stopped(a[i]!, b[i]!));
    },
    apply(amount: number) {
      this.impulse += amount;
      for (const { mechanism, motion, raw } of parts) {
        for (let k = 0; k < raw.length; k++) motion.free[k]! += amount * raw[k]!;
        mechanism.state = motion.project(motion.free);
      }
      rigid?.apply(amount);
    },
  };
}
/** The signed impulse response for a constraint that involves a multibody link. */
export type LinkRow = ReturnType<typeof wrenchRow>;

/**
 * Combine the signed Jacobians on each mechanism before solving. Common
 * ancestors cancel for self-contact. Between trees the two independent
 * inverse responses add in the contact frame.
 */
function row(
  world: World,
  links: ContactMap,
  contact: ContactManifold,
  point: Vec,
  direction: number[],
  couple = false,
  bodies?: ReadonlyMap<number, SolverBody>
) {
  const posOf = (body: BodyHandle) => {
    const link = links.get(body);
    return link ? link.mechanism.frames[link.index]!.position : bodyPose(world, body).position;
  };
  const linear = couple ? zero : direction;
  const angularA = couple ? direction : cross(sub(point, posOf(contact.bodyA)), direction);
  const angularB = couple ? direction : cross(sub(point, posOf(contact.bodyB)), direction);
  const built = wrenchRow(
    world,
    links,
    contact.bodyA,
    contact.bodyB,
    linear,
    angularA,
    angularB,
    bodies
  );
  // Contact code reads r.direction for both linear and couple rows.
  built.direction.splice(0, 3, ...direction);
  return built;
}
type Row = LinkRow;

/** Solve one bounded constraint row `[lower, upper]` against the exact stop/servo response. */
export function boxedChange(
  r: LinkRow,
  target: number,
  compliance: number,
  lower: number,
  upper: number,
  cappedPos = false,
  cappedNeg = false
): number {
  const denom = r.inverse + compliance;
  if (denom <= 1e-15) return 0;
  if (!compliance) {
    if (target >= r.stopSpeed) {
      target = r.stopSpeed;
      cappedPos = true;
    }
    if (target <= r.stopSpeedNeg) {
      target = r.stopSpeedNeg;
      cappedNeg = true;
    }
  }
  const current = r.speed() + compliance * r.impulse - target;
  if (Math.abs(current) < 1e-12) return 0;
  if (current > 0 && r.impulse <= lower) return 0;
  if (current < 0 && r.impulse >= upper) return 0;
  const dLo = lower - r.impulse;
  const dHi = upper - r.impulse;
  const step0 = Math.max(dLo, Math.min(dHi, -current / denom));
  if (!r.constrained) return step0;

  const evalRes = (d: number) => {
    const projected = r.trial(d);
    return {
      states: projected.states,
      speed: projected.speed,
      value: projected.speed + compliance * (r.impulse + d) - target,
    };
  };

  let lo: number;
  let hi: number;
  let a = 0;
  let fa = current;
  let change = step0;

  if (current < 0) {
    if (dHi <= 0) return 0;
    if (Number.isFinite(dHi)) {
      const atHi = evalRes(dHi);
      if (atHi.value <= 0) return dHi;
    }
    lo = 0;
    hi = Number.isFinite(dHi)
      ? dHi
      : r.minimumInverse + compliance > 1e-15
        ? -current / (r.minimumInverse + compliance)
        : Infinity;
    if (!(change > 0)) change = Number.isFinite(hi) ? 0.5 * hi : 1;
  } else {
    if (dLo >= 0) return 0;
    if (Number.isFinite(dLo)) {
      const atLo = evalRes(dLo);
      if (atLo.value >= 0) return dLo;
    }
    hi = 0;
    lo = Number.isFinite(dLo)
      ? dLo
      : r.minimumInverse + compliance > 1e-15
        ? -current / (r.minimumInverse + compliance)
        : -Infinity;
    if (!(change < 0)) change = Number.isFinite(lo) ? 0.5 * lo : -1;
  }

  let previous: State[] | undefined;
  for (let i = 0; i < 64; i++) {
    const res = evalRes(change);
    if (!compliance && r.minimumInverse === 0 && previous && r.stopped(previous, res.states)) {
      if (
        current < 0 &&
        res.value < -1e-10 &&
        !Number.isFinite(r.stopSpeed) &&
        change > a &&
        change > 0
      ) {
        const reachable = res.speed;
        if (reachable < target - 1e-10) {
          r.stopSpeed = reachable;
          return boxedChange(r, reachable, 0, lower, upper, true, cappedNeg);
        }
      }
      if (
        current > 0 &&
        res.value > 1e-10 &&
        !Number.isFinite(r.stopSpeedNeg) &&
        change < a &&
        change < 0
      ) {
        const reachable = res.speed;
        if (reachable > target + 1e-10) {
          r.stopSpeedNeg = reachable;
          return boxedChange(r, reachable, 0, lower, upper, cappedPos, true);
        }
      }
    }
    previous = res.states;
    const capped = current < 0 ? cappedPos : cappedNeg;
    if (!capped && Math.abs(res.value) < 1e-11) return change;
    if (current < 0) {
      if (res.value < (cappedPos ? -1e-12 : 0)) lo = change;
      else hi = change;
    } else {
      if (res.value > (cappedNeg ? 1e-12 : 0)) hi = change;
      else lo = change;
    }
    if (
      Number.isFinite(lo) &&
      Number.isFinite(hi) &&
      hi - lo <= 1e-13 * Math.max(1, Math.abs(change))
    ) {
      if (cappedPos && current < 0) return hi;
      if (cappedNeg && current > 0) return lo;
      return 0.5 * (lo + hi);
    }
    const slope = (res.value - fa) / (change - a);
    a = change;
    fa = res.value;
    const next = slope > 0 ? change - res.value / slope : NaN;
    if (
      Number.isFinite(next) &&
      next > lo &&
      next < hi &&
      (Number.isFinite(lo) || next > 8 * change) &&
      (Number.isFinite(hi) || next < 8 * change)
    )
      change = next;
    else if (Number.isFinite(lo) && Number.isFinite(hi)) change = 0.5 * (lo + hi);
    else change *= 2;
  }
  return Number.isFinite(lo) && Number.isFinite(hi) ? 0.5 * (lo + hi) : change;
}

/** Solve one unilateral normal against the exact stop/servo response.
 * With no joint bounds this reduces to the usual effective-mass division.
 * Within each active set the residual is affine and monotone. A secant step
 * handles locked and partially constrained motion without counting a locked
 * axis as available mass. */
function normalChange(r: Row, target: number, compliance: number, capped: boolean, minimum = 0) {
  if (r.inverse <= 1e-15) return 0;
  if (target >= r.stopSpeed) {
    target = r.stopSpeed;
    capped = true;
  }
  const current = r.speed() + compliance * r.impulse - target;
  if ((r.impulse <= minimum && current >= 0) || Math.abs(current) < 1e-12) return 0;
  const lower = minimum - r.impulse;
  let change = Math.max(lower, -current / (r.inverse + compliance));
  if (!r.constrained) return change;
  let a = 0,
    fa = current;
  let lo = current < 0 ? 0 : lower,
    // The ordinary body's response and the normal compliance always
    // contribute to the slope, even if every joint is stopped.
    hi = current < 0 ? -current / (r.minimumInverse + compliance) : 0;
  let previous: State[] | undefined;
  for (let i = 0; i < 64; i++) {
    const projected = r.trial(change);
    const value = projected.speed + compliance * (r.impulse + change) - target;
    if (
      value < -1e-10 &&
      !Number.isFinite(r.stopSpeed) &&
      !compliance &&
      r.minimumInverse === 0 &&
      previous &&
      change > a &&
      change > 0 &&
      r.stopped(previous, projected.states)
    ) {
      const reachable = projected.speed;
      if (reachable < target - 1e-10) {
        r.stopSpeed = reachable;
        return normalChange(r, reachable, 0, true, minimum);
      }
    }
    previous = projected.states;
    if (value >= 0 && change === lower) return change;
    // At a hard limit there can be an interval of valid impulses. Seek its
    // first point, avoiding opposing and arbitrarily large stop reactions.
    if (!capped && Math.abs(value) < 1e-11) return change;
    if (value < (capped ? -1e-12 : 0)) lo = change;
    else hi = change;
    if (hi - lo <= 1e-13 * Math.max(1, Math.abs(change))) return hi;
    const slope = (value - fa) / (change - a);
    a = change;
    fa = value;
    const next = change - value / slope;
    if (slope > 0 && next > lo && next < hi && (Number.isFinite(hi) || next < 8 * change))
      change = next;
    else if (Number.isFinite(hi)) change = 0.5 * (lo + hi);
    // The current stop may release only after a finite impulse. Continue
    // bracketing even through a region with zero projected mobility.
    else change *= 2;
  }
  throw new RangeError('multibody contact response did not converge');
}

/** Test only sleeping counterparts. A contact in the margin does not by
 * itself imply motion. Check the velocity after drives and stops, so that
 * a motor starting from rest can wake an obstacle before force integration. */
export function wakeLinkContacts(
  world: World,
  links: ContactMap,
  manifolds: ContactManifold[],
  dt: number
) {
  const options = world.solver.options;
  const slop = options?.contactStiffness ? 0 : (options?.slop ?? SOLVER_DEFAULTS.slop);
  for (const contact of manifolds) {
    const linkA = links.get(contact.bodyA);
    const body = linkA === undefined ? contact.bodyA : contact.bodyB;
    if (links.has(body)) continue;
    const slot = requireSlot(world.bodies, body);
    if (!world.bodies.fields.asleep[slot]) continue;
    const { mechanism, index } = linkA ?? links.get(contact.bodyB)!;
    const axis = linkA === undefined ? contact.normal : neg(contact.normal);
    const {
      model,
      frames,
      state: { velocity },
    } = mechanism;
    for (const point of contact.points) {
      let speed = 0;
      for (const c of columns(model, frames, index, Array.from(point.position)))
        speed += dot(c.linear, axis) * velocity[c.dof]!;
      if (point.depth > slop || speed < Math.min(0, point.depth / dt) - 1e-12) {
        wakeSlot(world, slot);
        break;
      }
    }
  }
}

/** The inverse response of a contact block is J H⁻¹ Jᵀ plus the other
 * body's point mobility. A uniform tangential mass keeps the cone circular.
 * The maximum absolute row sum of the scaled matrix bounds the gradient
 * step even when projecting back through joint stops reduces mobility. */
function coneMetric(normal: Row, tangents: Row[], compliance: number) {
  const largest = Math.max(...tangents.map((r) => r.inverse));
  if (normal.inverse <= 1e-15 || largest <= 1e-15) return;
  const normalMass = 1 / (normal.inverse + compliance),
    tangentMass = 1 / largest;
  const rows = [normal, ...tangents];
  const weight = (r: Row) => Math.sqrt(r === normal ? normalMass : tangentMass);
  const offDiagonal = rows.map((r) =>
    rows.reduce((s, t) => (r === t ? s : s + Math.abs(r.coupling(t)) * weight(r) * weight(t)), 0)
  );
  const relax = 1 / (1 + Math.max(...offDiagonal));
  return (target: number, belt: Vec, mu: number) => {
    const n =
      normal.impulse + relax * normalMass * (target - normal.speed() - compliance * normal.impulse);
    const t = tangents.map((r) =>
      r.inverse <= 1e-15
        ? 0
        : r.impulse + relax * tangentMass * (dot(r.direction, belt) - r.speed())
    );
    const result = projectFrictionCone(n, Math.hypot(...t), mu, normalMass, tangentMass);
    return [result.normal, ...t.map((value) => value * result.shrink)];
  };
}

/** Solve contacts involving the mapped links. */
export function solveLinkContacts(
  world: World,
  mechanisms: ContactMechanism[],
  links: ContactMap,
  manifolds: ContactManifold[],
  dt: number,
  iterations: number,
  previous: World['solver']['cache'],
  shared?: { batch: SolverBatch; pair?: PairProjector; bodies: ReadonlyMap<number, SolverBody> },
  phase: MotionPhase = 'linear',
  bridgeJoints?: ReadonlyMap<JointHandle, JointRecord>
): () => MultibodyContact[] {
  const options = world.solver.options;
  const { slop, baumgarte, restitutionThreshold } = options ?? SOLVER_DEFAULTS;
  const id = (body: BodyHandle) => {
    const link = links.get(body);
    return link?.mechanism.model.links[link.index]!.id;
  };
  const points = manifolds.flatMap((contact) => {
    const a = world.colliders.byHandle.get(contact.colliderA)!;
    const b = world.colliders.byHandle.get(contact.colliderB)!;
    const friction = coefficient(a, b, 'friction');
    const restitution = coefficient(a, b, 'restitution');
    const rolling = coefficient(a, b, 'rollingFriction'),
      spinning = coefficient(a, b, 'spinningFriction');
    const surface = (c: ColliderRecord) =>
      c.surfaceVelocity ? directionToWorld(colliderPose(world, c), c.surfaceVelocity) : zero;
    const belt = sub(surface(a), surface(b));
    const n = Array.from(contact.normal);
    const tangentAxes = contactTangents(world.dims, n);
    const match = linkPatch(world, previous, contact, {
      linkA: id(contact.bodyA),
      linkB: id(contact.bodyB),
      dt,
    });
    const patch = contact.points.map(({ position, depth }) => {
      const axis = (d: number[], angular = false) =>
        row(world, links, contact, position, d, angular, shared?.bodies);
      const normal = axis(n);
      const speed = normal.initialSpeed();
      const stiffness = options?.contactStiffness;
      const gain =
        stiffness !== undefined && depth >= 0 ? dt * stiffness + (options?.contactDamping ?? 0) : 0;
      const compliance = gain ? 1 / (dt * gain) : 0;
      const rebound =
        phase !== 'smooth' && speed < -restitutionThreshold ? -restitution * speed : 0;
      const recovery = phase === 'impact' ? 0 : (baumgarte * Math.max(0, depth - slop)) / dt;
      const compression =
        !gain && depth >= 0 && options?.frictionModel === 'compression' && rebound > recovery;
      const target = gain
        ? (stiffness! * depth) / gain
        : depth < -COLLISION_DEFAULTS.tolerance
          ? depth / dt
          : compression
            ? recovery
            : Math.max(rebound, recovery);
      const cap = compliance || !normal.constrained ? Infinity : normal.maxSpeed();
      const frictionRows = friction ? tangentAxes.map((d) => axis(d)) : [];
      const resistance = pointResistance(
        world.dims,
        normal,
        n,
        tangentAxes,
        rolling,
        spinning,
        (d) => axis(d, true),
        (x, y) => x.coupling(y)
      );
      return {
        contact,
        position,
        entry: normal.inverse > 1e-15 ? match?.(position) : undefined,
        normal,
        approachSpeed: phase === 'smooth' ? 0 : Math.max(0, -speed),
        target: Math.min(target, cap),
        rebound: compression ? Math.min(rebound, cap) : undefined,
        reboundCapped: rebound >= cap,
        cone:
          depth >= 0 && friction && options?.frictionModel === 'cone'
            ? coneMetric(normal, frictionRows, compliance)
            : undefined,
        capped: target >= cap,
        compliance,
        friction,
        frictionRows,
        resistance,
        belt,
        rolling: undefined as RollingBlock<Row> | undefined,
      };
    });
    const length = rollingLength(a.shape, b.shape, coefficient(a, b, 'rollingResistance'));
    if (length && patch.length) {
      const block = rollingBlock(
        world.dims,
        length,
        patch.map((p) => p.normal),
        (axis) => row(world, links, contact, patch[0]!.position, axis, true, shared?.bodies),
        (x, y) => x.coupling(y)
      );
      for (const point of patch) point.rolling = block;
    }
    return patch;
  });

  const apply = (r: Row, amount: number) => {
    if (amount === 0) return;
    r.apply(scalar('contact impulse', amount, 'finite'));
  };
  // Only seed after every impact speed, restitution target and effective
  // mass has been evaluated. Apply to both ends through the same projected
  // response as a sweep, including staged velocities in a rigid stack.
  for (const p of points) {
    const seed = linkSeed(p, world.dims);
    if (!seed) continue;
    const n = p.normal;
    if (n.constrained && !n.minimumInverse && !p.compliance) {
      // A new hard stop can absorb an old support force with no motion.
      // Resolve that ambiguous reaction from zero instead of trapping it.
      const trial = n.trial(seed.normal);
      if (
        trial.speed <= n.speed() + 1e-12 ||
        (Math.abs(trial.speed - p.target) <= 1e-12 &&
          n.stopped(trial.states, n.trial(2 * seed.normal).states))
      )
        continue;
    }
    apply(n, seed.normal);
    for (const [i, t] of p.frictionRows.entries()) apply(t, seed.tangents[i]!);
    seedResistance(p, p.entry?.prior, dt, (r, amount) => {
      if (!amount) return;
      // A locked stop can otherwise retain the old torque indefinitely
      // with zero relative angular speed.
      if (
        r.constrained &&
        !r.minimumInverse &&
        Math.abs(r.trial(amount).speed - r.speed()) <= 1e-12
      )
        return;
      apply(r, amount);
    });
  }
  const compiledJoints = bridgeJoints?.size
    ? compileBridgeJoints(world, links, bridgeJoints, dt, shared?.bodies, phase)
    : undefined;
  const rigid = shared && rigidSweeps(shared.batch, shared.pair);
  for (let i = 0; i < iterations; i++) {
    rigid?.sweep();
    if (compiledJoints) {
      for (const jr of compiledJoints.rows) {
        apply(jr.row, boxedChange(jr.row, jr.target, jr.compliance, jr.lower, jr.upper));
      }
    }
    for (const p of points) {
      const normal = p.normal;
      if (p.cone) {
        const next = p.cone(p.target, p.belt, p.friction);
        // All components use the same pre-update velocity.
        [normal, ...p.frictionRows].forEach((r, i) => apply(r, next[i]! - r.impulse));
      } else {
        apply(normal, normalChange(normal, p.target, p.compliance, p.capped));
        const bound = p.friction * normal.impulse;
        // One projected gradient update in the tangent plane. The trace bounds
        // its spectral radius even for a rank-deficient joint Jacobian.
        const trace = p.frictionRows.reduce((sum, r) => sum + r.inverse, 0);
        if (trace > 1e-15) {
          const desired = p.frictionRows.map(
            (r) => r.impulse + (dot(r.direction, p.belt) - r.speed()) / trace
          );
          const norm = Math.hypot(...desired);
          const factor = norm > bound ? bound / norm : 1;
          p.frictionRows.forEach((r, j) => apply(r, factor * desired[j]! - r.impulse));
        }
      }
      if (p.rolling || p.resistance.length) sweepResistance(p, (r) => r.speed(), apply);
    }
  }
  // Compression freezes friction. A rebound at either kind of contact
  // can be transmitted through an otherwise passive supporting stack.
  const rigidRebound = options?.frictionModel === 'compression' ? rigid?.rebound(true) : undefined;
  const active = points.some((p) => p.rebound !== undefined && p.normal.impulse > 0);
  if (active || rigidRebound?.active) {
    const rebounds = points.flatMap((p) => {
      const bounce = p.rebound !== undefined && p.normal.impulse > 0;
      if (!bounce && !rigid) return [];
      return [
        {
          normal: p.normal,
          speed: bounce ? p.rebound! : p.target,
          capped: bounce ? p.reboundCapped : p.capped,
          minimum: p.normal.impulse,
        },
      ];
    });
    for (let i = 0; i < iterations; i++) {
      rigidRebound?.sweep();
      if (compiledJoints) {
        for (const jr of compiledJoints.rows) {
          apply(jr.row, boxedChange(jr.row, jr.target, jr.compliance, jr.lower, jr.upper));
        }
      }
      for (const p of rebounds)
        apply(p.normal, normalChange(p.normal, p.speed, 0, p.capped, p.minimum));
    }
  }
  for (const { motion, state } of mechanisms) motion.commit(state);
  return () => {
    compiledJoints?.commit();
    // These manifolds bypass the ordinary rigid-body solver. Report their
    // initial approach speeds with the final impulses, including rebound.
    // A collision impulse is not a steady support force. Reusing it at
    // the next, much longer duration would amplify it by the step ratio.
    if (phase !== 'impact') cacheLinkPoints(world, points);
    queueContactReports(world, points, dt);
    const total = (rows: Row[]) =>
      rows.reduce((sum, r) => add(sum, scale(r.direction, r.impulse)), [0, 0, 0]);
    return points.map((p) => ({
      contact: p.contact,
      persisted: p.entry?.prior !== undefined,
      linkA: id(p.contact.bodyA),
      linkB: id(p.contact.bodyB),
      position: p.position,
      normalImpulse: p.normal.impulse,
      normalForce: p.normal.impulse / dt,
      impulse: total([p.normal, ...p.frictionRows]),
      angularImpulse: totalResistance(cacheResistance(p, dt)),
    }));
  };
}
