/** A massless cable sliding through frictionless points and pulley guides. Every span
 * shares one scalar tension, including spans returning to the same tree. */
import { quaternionRotate as rotate } from '@danielsimonjr/mathts-functions';
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { add, cross, dot, scale, sub } from '../collision/vector';
import { fields, finite, vector } from '../continuum/common';
import { columns, forwardKinematics, type MultibodyFrame } from './dynamics';
import type { Multibody, MultibodyClosure } from './model';
import type { MultibodyScene } from './scene';
import {
  cablePath,
  checkWrapStep,
  pulley,
  type PulleyOptions,
  type PulleyArc,
} from './cable-pulley';

/** A fixed world point or a guide attached to a link at a local COM offset. */
export type MultibodyCableGuide = PulleyOptions &
  (
    | { readonly point: NumericInput }
    | { readonly scene: MultibodyScene; readonly link: string; readonly anchor?: NumericInput }
  );

/** Cable slack, span lengths and pulley geometry at the current pose. */
export interface MultibodyCableState {
  /** Current slack and individual straight span lengths, excluding arcs, in metres. */
  readonly slack: number;
  readonly lengths: number[];
  /** Nonnegative tension impulse (N s) and mean tension (N) in each span. */
  readonly tensionImpulse: number;
  readonly tension: number;
  /** Endpoint A, guides in order, endpoint B. Motion is current, loads
   * refer to the last successful step. Vectors use world axes. */
  readonly points: {
    readonly position: number[];
    readonly velocity: number[];
    readonly impulse: number[];
    readonly force: number[];
    /** Moment about the link COM, zero for a fixed world point. */
    readonly angularImpulse: number[];
    readonly torque: number[];
    /** Current tangent points, wrap angle in radians and arc length in
     * metres. Entry and exit loads use solve-time directions. */
    readonly pulley?: PulleyArc & {
      readonly entryImpulse: number[];
      readonly exitImpulse: number[];
      readonly entryForce: number[];
      readonly exitForce: number[];
    };
  }[];
}

type Node = {
  model?: Multibody;
  index: number;
  anchor: number[];
  wheel?: ReturnType<typeof pulley>;
};

function cable(nodes: Node[]) {
  // Slot zero carries scalar tension, then one wrench per attachment.
  // Pulleys additionally record the incoming pull for CCD aggregation.
  const hasPulleys = nodes.some((p) => p.wheel !== undefined);
  const stride = hasPulleys ? 9 : 6;
  const size = 1 + stride * nodes.length;
  return {
    nodes,
    hasPulleys,
    stride,
    impulses: new Float64Array(size),
    means: new Float64Array(size),
  };
}
/** Cable route with resolved attachment sites. */
export type Cable = ReturnType<typeof cable>;

/** Resolve the cable endpoints and guides in the two scenes. */
export function bindCable(
  a: MultibodyScene,
  b: MultibodyScene,
  rule: MultibodyClosure,
  guides: readonly MultibodyCableGuide[]
) {
  if (!Array.isArray(guides) || !guides.length)
    throw new TypeError('expected a nonempty array of cable guides');
  const nodes: Node[] = [{ model: a.multibody, index: rule.a, anchor: rule.anchorA }];
  for (const guide of guides as readonly MultibodyCableGuide[]) {
    const options = ['radius', 'axis', 'winding'];
    fields('cable guide', guide, ['point', 'scene', 'link', 'anchor', ...options]);
    const wheel = pulley(guide, a.world.dims === 2);
    if ('point' in guide) {
      fields('world guide', guide, ['point', ...options]);
      nodes.push({ wheel, index: -1, anchor: vector('guide point', guide.point) });
    } else {
      if (guide.scene?.world !== a.world)
        throw new RangeError('expected guide scene in same world');
      const model = guide.scene.multibody;
      const index = model.links.findIndex((l) => l.id === guide.link);
      if (index < 0) throw new RangeError('unknown cable guide link');
      nodes.push({
        wheel,
        model,
        index,
        anchor: guide.anchor === undefined ? [0, 0, 0] : vector('guide anchor', guide.anchor),
      });
    }
  }
  nodes.push({ model: b.multibody, index: rule.b, anchor: rule.anchorB });
  const bound = cable(nodes);
  cableGeometry(bound); // validate the initial span lengths before use
  return bound;
}

/** Per-step attachment indices belong to the assembled component. */
export function trialCable(bound: Cable, offset: (model: Multibody) => number) {
  return cable(bound.nodes.map((p) => (p.model ? { ...p, index: p.index + offset(p.model) } : p)));
}

/** Compute the path of a cable from the link frames. */
export function cableGeometry(route: Cable, frames?: MultibodyFrame[]) {
  const current = new Map<Multibody, MultibodyFrame[]>();
  const zero = [0, 0, 0];
  const points = route.nodes.map(({ model, index, anchor, wheel }) => {
    if (!model)
      return {
        index,
        wheel,
        position: [...anchor],
        velocity: zero.slice(),
        arm: zero,
        gradient: zero.slice(),
      };
    let poses = frames ?? current.get(model);
    if (!poses) {
      poses = forwardKinematics(model);
      current.set(model, poses);
    }
    const f = poses[index]!;
    const arm = rotate(f.rotation, anchor);
    return {
      index,
      wheel: wheel && { ...wheel, axis: rotate(f.rotation, wheel.axis) },
      position: add(f.position, arm),
      velocity: add(f.linearVelocity, cross(f.angularVelocity, arm)),
      arm,
      gradient: zero.slice(),
    };
  });
  const { spans, arcs } = cablePath(points);
  const lengths = spans.map((s) => s.distance);
  let distance = 0,
    rate = 0;
  // The derivative of each arc cancels the change in tangent offsets.
  // Equal span pulls exert opposite moments about the wheel centre, so
  // the exact length Jacobian needs only the centre's point velocity.
  for (const [i, span] of spans.entries()) {
    const a = points[i]!,
      b = points[i + 1]!;
    const u = span.direction;
    distance += span.distance + (arcs[i]?.arcLength ?? 0);
    rate += dot(u, sub(b.velocity, a.velocity));
    a.gradient = sub(a.gradient, u);
    b.gradient = add(b.gradient, u);
  }
  if (!Number.isFinite(distance) || !Number.isFinite(rate))
    throw new RangeError('nonfinite cable geometry');
  return { points, spans, arcs, lengths, distance, rate };
}
type Path = ReturnType<typeof cableGeometry>;

/** Check pulley wrapping between the start and end frames. */
export function checkCableStep(route: Cable, start: MultibodyFrame[], end: MultibodyFrame[]) {
  checkWrapStep(cableGeometry(route, start), cableGeometry(route, end));
}

/** Compute the derivative of cable length with respect to joint motion. */
export function cableJacobian(m: Multibody, frames: MultibodyFrame[], path: Path) {
  const jac = new Array<number>(m.velocity.length).fill(0);
  for (const { index, position, gradient } of path.points) {
    if (index < 0) continue;
    for (const c of columns(m, frames, index, position)) jac[c.dof]! += dot(gradient, c.linear);
  }
  if (!jac.every(Number.isFinite)) throw new RangeError('nonfinite cable gradient');
  return jac;
}

/** Signed multiplier is negative in tension. Keep solve-time lever arms
 * for every attachment, including repeated attachments to a single link. */
export function recordCable(route: Cable, path: Path, amount: number, h: number) {
  route.impulses[0] = Math.max(0, -amount);
  path.points.forEach(({ gradient, arm }, i) => {
    const impulse = scale(gradient, amount);
    const at = 1 + route.stride * i;
    route.impulses.set(impulse, at);
    route.impulses.set(cross(arm, impulse), at + 3);
    if (path.arcs[i]) route.impulses.set(scale(path.spans[i - 1]!.direction, amount), at + 6);
  });
  route.means.set(finite(route.impulses.map((x) => x / h)));
}

/** Collect the current cable measurements from the path and rest length. */
export function cableState(route: Cable, path: Path, rest: number): MultibodyCableState {
  const read = (a: Float64Array, i: number) =>
    Array.from(a.subarray(i, i + 3), (x) => (x === 0 ? 0 : x));
  return {
    slack: Math.max(0, rest - path.distance),
    lengths: path.lengths,
    tensionImpulse: route.impulses[0]!,
    tension: route.means[0]!,
    points: path.points.map(({ position, velocity }, i) => {
      const at = 1 + route.stride * i;
      const impulse = read(route.impulses, at),
        force = read(route.means, at);
      const point = {
        position,
        velocity,
        impulse,
        force,
        angularImpulse: read(route.impulses, at + 3),
        torque: read(route.means, at + 3),
      };
      const arc = path.arcs[i];
      if (!arc) return point;
      const entryImpulse = read(route.impulses, at + 6),
        entryForce = read(route.means, at + 6);
      return {
        ...point,
        pulley: {
          ...arc,
          entryImpulse,
          entryForce,
          exitImpulse: sub(impulse, entryImpulse),
          exitForce: sub(force, entryForce),
        },
      };
    }),
  };
}
