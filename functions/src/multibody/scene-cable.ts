/** A massless cable sliding through frictionless point guides. Every span
 * shares one scalar tension, including spans returning to the same tree. */
import { quaternionRotate as rotate } from '@danielsimonjr/mathts-functions';
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { add, cross, dot, length, scale, sub, unit } from '../collision/vector';
import { fields, finite, vector } from '../continuum/common';
import { columns, forwardKinematics, type MultibodyFrame } from './dynamics';
import type { Multibody, MultibodyClosure } from './model';
import type { MultibodyScene } from './scene';

/** A fixed world point or a guide attached to a link at a local COM offset. */
export type MultibodyCableGuide =
  | { readonly point: NumericInput }
  | { readonly scene: MultibodyScene; readonly link: string; readonly anchor?: NumericInput };

export interface MultibodyCableState {
  /** Current excess free length and individual span lengths, in metres. */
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
  }[];
}

type Node = { model?: Multibody; index: number; anchor: number[] };

function cable(nodes: Node[]) {
  // Slot zero carries scalar tension, then one wrench per attachment.
  const size = 1 + 6 * nodes.length;
  return { nodes, impulses: new Float64Array(size), means: new Float64Array(size) };
}
export type Cable = ReturnType<typeof cable>;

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
    fields('cable guide', guide, ['point', 'scene', 'link', 'anchor']);
    if ('point' in guide) {
      fields('world guide', guide, ['point']);
      nodes.push({ index: -1, anchor: vector('guide point', guide.point) });
    } else {
      if (guide.scene?.world !== a.world)
        throw new RangeError('expected guide scene in same world');
      const model = guide.scene.multibody;
      const index = model.links.findIndex((l) => l.id === guide.link);
      if (index < 0) throw new RangeError('unknown cable guide link');
      nodes.push({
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

export function cableGeometry(route: Cable, frames?: MultibodyFrame[]) {
  const current = new Map<Multibody, MultibodyFrame[]>();
  const zero = [0, 0, 0];
  const points = route.nodes.map(({ model, index, anchor }) => {
    if (!model)
      return {
        index,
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
      position: add(f.position, arm),
      velocity: add(f.linearVelocity, cross(f.angularVelocity, arm)),
      arm,
      gradient: zero.slice(),
    };
  });
  const lengths: number[] = [];
  let distance = 0,
    rate = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      b = points[i]!;
    const span = sub(b.position, a.position);
    const relative = sub(b.velocity, a.velocity);
    const size = length(span);
    lengths.push(size);
    distance += size;
    // At a collapsed span, the outgoing velocity defines the one-sided
    // length derivative. Choose the zero subgradient when stationary.
    const u = size > 0 ? scale(span, 1 / size) : (unit(relative) ?? zero);
    rate += dot(u, relative);
    a.gradient = sub(a.gradient, u);
    b.gradient = add(b.gradient, u);
  }
  if (!Number.isFinite(distance) || !Number.isFinite(rate))
    throw new RangeError('nonfinite cable geometry');
  return { points, lengths, distance, rate };
}
type Path = ReturnType<typeof cableGeometry>;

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
    route.impulses.set(impulse, 1 + 6 * i);
    route.impulses.set(cross(arm, impulse), 4 + 6 * i);
  });
  route.means.set(finite(route.impulses.map((x) => x / h)));
}

export function cableState(route: Cable, path: Path, rest: number): MultibodyCableState {
  const read = (a: Float64Array, i: number) =>
    Array.from(a.subarray(i, i + 3), (x) => (x === 0 ? 0 : x));
  return {
    slack: Math.max(0, rest - path.distance),
    lengths: path.lengths,
    tensionImpulse: route.impulses[0]!,
    tension: route.means[0]!,
    points: path.points.map(({ position, velocity }, i) => ({
      position,
      velocity,
      impulse: read(route.impulses, 1 + 6 * i),
      force: read(route.means, 1 + 6 * i),
      angularImpulse: read(route.impulses, 4 + 6 * i),
      torque: read(route.means, 4 + 6 * i),
    })),
  };
}
