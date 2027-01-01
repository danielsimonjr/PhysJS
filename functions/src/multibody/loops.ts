/** Bilateral loop closure constraints on a reduced-coordinate tree. */
import {
  quaternionConjugate,
  quaternionMultiply,
  quaternionRotate,
  svd,
} from '@danielsimonjr/mathts-functions';
import type { PlanetaryRecord } from '@danielsimonjr/physjs-core';
import { planetaryState } from '../joints/planetary';
import { AXES, add, cross, dot, length, scale, sub, type Vec } from '../collision/vector';
import { finite, scalar } from '../continuum/common';
import { tangents } from '../dynamics/solver';
import { columns, forwardKinematics, type MultibodyFrame } from './dynamics';
import type { Multibody, MultibodyClosure, MultibodyMimic } from './model';
import { rotationVector, swingTwist } from './spherical';

const zero = [0, 0, 0];
const worldFrame: Pick<
  MultibodyFrame,
  | 'position'
  | 'rotation'
  | 'linearVelocity'
  | 'angularVelocity'
  | 'linearAcceleration'
  | 'angularAcceleration'
> = {
  position: zero,
  rotation: [1, 0, 0, 0],
  linearVelocity: zero,
  angularVelocity: zero,
  linearAcceleration: zero,
  angularAcceleration: zero,
};

function frameOf(frames: MultibodyFrame[], index: number) {
  return index < 0 ? worldFrame : frames[index]!;
}

function endpoint(m: Multibody, frames: MultibodyFrame[], index: number, offset: number[]) {
  if (index < 0) return { point: offset.slice(), velocity: zero, acceleration: zero, jac: [] };
  const frame = frames[index]!;
  const arm = quaternionRotate(frame.rotation, offset);
  const point = add(frame.position, arm);
  const swing = cross(frame.angularVelocity, arm);
  return {
    point,
    velocity: add(frame.linearVelocity, swing),
    acceleration: add(
      frame.linearAcceleration,
      add(cross(frame.angularAcceleration, arm), cross(frame.angularVelocity, swing))
    ),
    jac: columns(m, frames, index, point),
  };
}

function angularErrorVector(
  loop: MultibodyClosure,
  rotA: readonly number[],
  rotB: readonly number[]
): number[] {
  if (!loop.reference) return zero;
  const qRel = quaternionMultiply(quaternionConjugate(rotA as number[]), rotB as number[]);
  const qErr = quaternionMultiply(qRel, quaternionConjugate(loop.reference));
  if (loop.type === 'revolute' || loop.type === 'cylindrical') {
    const twist = swingTwist(qErr, loop.axis!);
    return twist.direction
      ? quaternionRotate(rotA as number[], scale(twist.direction, twist.swing))
      : zero;
  }
  return quaternionRotate(rotA as number[], rotationVector(qErr));
}

/** Signed error, velocity Jacobian and acceleration bias for each independent direction. */
export function loopGeometry(m: Multibody, frames: MultibodyFrame[], loop: MultibodyClosure) {
  const frameA = frameOf(frames, loop.a),
    frameB = frameOf(frames, loop.b);
  const a = endpoint(m, frames, loop.a, loop.anchorA),
    b = endpoint(m, frames, loop.b, loop.anchorB);
  const separation = sub(b.point, a.point),
    relative = sub(b.velocity, a.velocity);
  const distance = length(separation);
  if (loop.type === 'distance' && !(distance > 0))
    throw new RangeError('coincident distance anchors on loop ' + loop.id);

  const rows: (ProjectionRow & { readonly speed: number })[] = [];
  const railLike = loop.type === 'prismatic' || loop.type === 'cylindrical';
  const hingeLike = loop.type === 'revolute' || loop.type === 'cylindrical';
  const worldAxis = loop.axis ? quaternionRotate(frameA.rotation, loop.axis) : zero;

  if (loop.type !== 'angular') {
    if (railLike) {
      // Differentiating the rail basis adds -omegaA x separation. Evaluating A's
      // linear Jacobian at B's point incorporates that term and balances moments.
      const aAtBJac = loop.a < 0 ? [] : columns(m, frames, loop.a, b.point);
      const railVel = sub(relative, cross(frameA.angularVelocity, separation));
      const aAtBAccel = add(
        a.acceleration,
        add(
          cross(frameA.angularAcceleration, separation),
          cross(frameA.angularVelocity, cross(frameA.angularVelocity, separation))
        )
      );
      const railAccel = sub(
        sub(b.acceleration, aAtBAccel),
        scale(cross(frameA.angularVelocity, railVel), 2)
      );
      for (const direction of tangents(worldAxis)) {
        const jac = new Array<number>(m.velocity.length).fill(0);
        for (const c of aAtBJac) jac[c.dof]! -= dot(direction, c.linear);
        for (const c of b.jac) jac[c.dof]! += dot(direction, c.linear);
        const speed = dot(direction, railVel);
        const error = dot(direction, separation);
        const bias = dot(direction, railAccel);
        if (![error, speed, bias, ...jac].every(Number.isFinite))
          throw new RangeError('nonfinite loop geometry');
        rows.push({ loop, direction, jac, error, speed, bias });
      }
    } else {
      const directions: readonly Vec[] =
        loop.type === 'distance' ? [scale(separation, 1 / distance)] : AXES;
      for (const direction of directions) {
        const jac = new Array<number>(m.velocity.length).fill(0);
        for (const c of a.jac) jac[c.dof]! -= dot(direction, c.linear);
        for (const c of b.jac) jac[c.dof]! += dot(direction, c.linear);
        const speed = dot(direction, relative);
        const error = dot(direction, separation) - loop.length;
        // The radial acceleration of a distance includes the curvature of its
        // moving normal. The frame accelerations already include centripetal bias.
        const tangent = sub(relative, scale(direction, speed));
        const bias =
          dot(direction, sub(b.acceleration, a.acceleration)) +
          (loop.type === 'distance' ? dot(tangent, tangent) / distance : 0);
        if (![error, speed, bias, ...jac].every(Number.isFinite))
          throw new RangeError('nonfinite loop geometry');
        rows.push({ loop, direction, jac, error, speed, bias });
      }
    }
  }

  if (loop.reference) {
    const angular = angularErrorVector(loop, frameA.rotation, frameB.rotation);
    const omega = sub(frameB.angularVelocity, frameA.angularVelocity);
    const alpha = sub(frameB.angularAcceleration, frameA.angularAcceleration);
    const alphaBias = hingeLike ? sub(alpha, cross(frameA.angularVelocity, omega)) : alpha;
    const directions: readonly Vec[] = hingeLike ? tangents(worldAxis) : AXES;
    const target = { stabilization: loop.stabilization, impulse: loop.angularImpulse };
    for (const direction of directions) {
      const jac = new Array<number>(m.velocity.length).fill(0);
      for (const c of a.jac) jac[c.dof]! -= dot(direction, c.angular);
      for (const c of b.jac) jac[c.dof]! += dot(direction, c.angular);
      const speed = dot(direction, omega);
      const error = dot(direction, angular);
      const bias = dot(direction, alphaBias);
      if (![error, speed, bias, ...jac].every(Number.isFinite))
        throw new RangeError('nonfinite loop geometry');
      rows.push({ loop: target, direction, jac, error, speed, bias, angular: true });
    }
  }

  return { pointA: a.point, pointB: b.point, rows };
}

/** Current measurements of a multibody loop closure. */
export interface MultibodyLoopState {
  readonly pointA: number[];
  readonly pointB: number[];
  /** Signed extension in metres for a distance, or constrained separation norm otherwise. */
  readonly error: number;
  /** Extension rate, or norm of the constrained relative linear velocity, in m/s. */
  readonly speed: number;
  /** Total world-space impulse on endpoint B over the last step, N s. */
  readonly impulse: number[];
  /** Mean world-space force on endpoint B over the last step, N. */
  readonly force: number[];
  /** Magnitude of the constrained rotation error in radians (0 for point/distance loops). */
  readonly angularError: number;
  /** Magnitude of the constrained relative angular velocity in rad/s. */
  readonly angularSpeed: number;
  /** Total world-space angular impulse on endpoint B over the last step, N m s. */
  readonly angularImpulse: number[];
  /** Mean world-space torque on endpoint B over the last step, N m. */
  readonly torque: number[];
}

/** Read the closure state of the named loop. */
export function multibodyLoopState(m: Multibody, id: string): MultibodyLoopState {
  const loop = m.loops?.find((c) => c.id === id);
  if (!loop) throw new RangeError('unknown multibody loop ' + id);
  return closureState(loop, m, m);
}

/** Current anchor residuals with the reactions recorded by the previous solve. */
export function closureState(
  loop: MultibodyClosure,
  modelA: Multibody,
  modelB: Multibody
): MultibodyLoopState {
  const framesA = forwardKinematics(modelA);
  const framesB = modelA === modelB ? framesA : forwardKinematics(modelB);
  const frameA = frameOf(framesA, loop.a),
    frameB = frameOf(framesB, loop.b);
  const a = endpoint(modelA, framesA, loop.a, loop.anchorA);
  const b = endpoint(modelB, framesB, loop.b, loop.anchorB);
  const relative = sub(b.velocity, a.velocity);
  const separation = sub(b.point, a.point);
  const distance = length(separation);
  if (loop.type === 'distance' && !(distance > 0))
    throw new RangeError('coincident distance anchors on loop ' + loop.id);

  const railLike = loop.type === 'prismatic' || loop.type === 'cylindrical';
  const hingeLike = loop.type === 'revolute' || loop.type === 'cylindrical';
  const worldAxis = loop.axis ? quaternionRotate(frameA.rotation, loop.axis) : zero;
  const perpendicular = (v: number[]) => sub(v, scale(worldAxis, dot(v, worldAxis)));

  let linError = distance - loop.length;
  let linSpeed =
    loop.type === 'distance' ? dot(relative, scale(separation, 1 / distance)) : length(relative);
  if (loop.type === 'angular') {
    linError = 0;
    linSpeed = 0;
  } else if (railLike) {
    const railVel = sub(relative, cross(frameA.angularVelocity, separation));
    linError = length(perpendicular(separation));
    linSpeed = length(perpendicular(railVel));
  }

  let angError = 0;
  let angSpeed = 0;
  if (loop.reference) {
    const angular = angularErrorVector(loop, frameA.rotation, frameB.rotation);
    const omega = sub(frameB.angularVelocity, frameA.angularVelocity);
    angError = length(angular);
    angSpeed = length(hingeLike ? perpendicular(omega) : omega);
  }

  return {
    pointA: a.point,
    pointB: b.point,
    error: scalar('closure error', linError, 'finite'),
    speed: scalar('closure speed', linSpeed, 'finite'),
    impulse: Array.from(loop.impulse),
    force: Array.from(loop.force),
    angularError: scalar('closure angular error', angError, 'finite'),
    angularSpeed: scalar('closure angular speed', angSpeed, 'finite'),
    angularImpulse: Array.from(loop.angularImpulse),
    torque: Array.from(loop.torque),
  };
}

/** A point closure on a planar mechanism has a structurally zero Z row.
 * Redundant constraints and toggle positions also lose rank. Resolve the
 * attainable components and choose the minimum-norm reaction for the rest. */
export function pseudoSolve(matrix: number[][]) {
  const { U, S, V } = svd(matrix) as { U: number[][]; S: number[]; V: number[][] };
  const threshold = Math.max(1e-24, Math.max(...S) * 1e-12);
  return (rhs: number[]) => {
    const y = S.map((s, i) =>
      s > threshold ? rhs.reduce((sum, x, j) => sum + U[j]![i]! * x, 0) / s : 0
    );
    return V.map((row) => row.reduce((sum, x, i) => sum + x * y[i]!, 0));
  };
}

/** One bilateral direction, including the destination for the recovered reaction. */
export interface ProjectionRow {
  loop: Pick<MultibodyClosure, 'stabilization' | 'impulse'>;
  direction: Vec;
  jac: number[];
  error: number;
  bias: number;
  angular?: boolean;
}

/** Resolve the geometric relation between the source and follower links. */
export function mimicGeometry(m: Multibody, loop: MultibodyMimic) {
  const source = m.links[loop.a]!,
    follower = m.links[loop.b]!;
  const jac = new Array<number>(m.velocity.length).fill(0);
  jac[source.dof] = -loop.multiplier;
  jac[follower.dof] = 1;
  const error =
    m.position[follower.qIndex]! - loop.multiplier * m.position[source.qIndex]! - loop.offset;
  const speed = m.velocity[follower.dof]! - loop.multiplier * m.velocity[source.dof]!;
  return { loop, jac, error, speed, bias: 0, direction: [1] };
}

/** Signed residuals and mean coupling efforts from the previous accepted step. */
export function multibodyMimicState(m: Multibody, follower: string) {
  const loop = m.mimics?.find((l) => m.links[l.b]!.id === follower);
  if (!loop) throw new RangeError('unknown mimic follower ' + follower);
  const { error, speed } = mimicGeometry(m, loop);
  const effort = loop.force[0]!;
  return {
    source: m.links[loop.a]!.id,
    multiplier: loop.multiplier,
    offset: loop.offset,
    ...(loop.backlash && { backlash: loop.backlash }),
    error,
    speed,
    impulse: loop.impulse[0]!,
    effort,
    sourceEffort: -loop.multiplier * effort,
  };
}

/** The three coefficients act on relative angular coordinates. Their
 * Jacobian is constant, so the acceleration bias is identically zero. */
export function planetaryGeometry(m: Multibody, loop: PlanetaryRecord<number>): ProjectionRow {
  const jac = new Array<number>(m.velocity.length).fill(0);
  let phase = 0;
  for (const [i, port] of loop.ports.entries()) {
    if (port === false) continue;
    const link = m.links[port]!;
    const k = loop.coefficients[i]!;
    jac[link.dof] = k;
    phase += k * m.position[link.qIndex]!;
  }
  return { loop, jac, direction: loop.coefficients, error: phase - loop.phase, bias: 0 };
}

/** Read the current phase, shaft speeds and signed reactions in port order. */
export function multibodyPlanetaryState(m: Multibody, id: string) {
  const p = m.planetaries?.find((p) => p.id === id);
  if (!p) throw new RangeError('unknown planetary ' + id);
  return planetaryState(p, (port) => {
    const link = m.links[port]!;
    return { position: m.position[link.qIndex]!, speed: m.velocity[link.dof]! };
  });
}

/** Compute the projection for loop constraints. */
export function loopProjection(
  m: Multibody,
  frames: MultibodyFrame[],
  inverse: (j: number[]) => number[],
  extra: readonly ProjectionRow[] = []
) {
  if (!m.loops?.length && !m.mimics?.length && !m.planetaries?.length && !extra.length) return;
  const rows: ProjectionRow[] = (m.loops ?? []).flatMap(
    (loop) => loopGeometry(m, frames, loop).rows
  );
  for (const l of m.mimics ?? []) if (!l.backlash) rows.push(mimicGeometry(m, l));
  for (const p of m.planetaries ?? []) if (!p.mesh) rows.push(planetaryGeometry(m, p));
  rows.push(...extra);
  if (!rows.length) return;
  const columns = rows.map((r) => inverse(r.jac));
  const product = (a: number[], b: ArrayLike<number>) =>
    a.reduce((sum, x, k) => sum + x * b[k]!, 0);
  const matrix = rows.map((r) => columns.map((c) => product(r.jac, c)));
  const solve = pseudoSolve(matrix);
  const correct = (values: ArrayLike<number>, target: number[]) => {
    const impulse = solve(rows.map((r, i) => target[i]! - product(r.jac, values)));
    const value = Float64Array.from(values);
    for (const [i, c] of columns.entries())
      for (let j = 0; j < c.length; j++) value[j]! += impulse[i]! * c[j]!;
    return { value: finite(value), impulse };
  };
  const homogeneous = rows.map(() => 0);
  return {
    // H^-1 minus H^-1 J^T (J H^-1 J^T)^+ J H^-1.
    mobility(raw: number[]) {
      const projected = correct(raw, homogeneous).value;
      // A fully constrained direction must have zero effective mobility.
      // Remove cancellation noise before the contact solver inverts it.
      const tolerance = 1e-12 * Math.max(0, ...raw.map(Math.abs));
      if (projected.every((x) => Math.abs(x) <= tolerance)) projected.fill(0);
      return Array.from(projected);
    },
    acceleration: (raw: number[]) =>
      correct(
        raw,
        rows.map((r) => -r.bias)
      ).value,
    accelerationWithReactions: (raw: number[]) =>
      correct(
        raw,
        rows.map((r) => -r.bias)
      ),
    velocity: (raw: Float64Array, h: number) =>
      correct(
        raw,
        rows.map((r) => (-r.loop.stabilization * r.error) / h)
      ),
    record(impulse: number[]) {
      for (const [i, { loop, direction }] of rows.entries())
        for (let k = 0; k < direction.length; k++)
          loop.impulse[k] = scalar(
            'loop impulse',
            loop.impulse[k]! + direction[k]! * impulse[i]!,
            'finite'
          );
    },
  };
}
