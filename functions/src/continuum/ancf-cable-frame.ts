/** Moving linear constraints on absolute cable coordinates. */
import { AXES, cross, dot, scale, unit } from '../collision/vector';
import type { AncfCable, SparseAncfCable } from './ancf-cable';
import { fields, finite, scalar, vector } from './common';
import { Triplets } from './sparse-solver';
import type { SpatialAdd } from './spatial-linear';

type Cable = AncfCable | SparseAncfCable;
type Coordinates = Pick<Cable, 'rest' | 'free' | 'hinges' | 'dofsPerNode'>;

/** A line permits motion along its axis. A plane permits motion perpendicular
 * to its normal. Both pass through the frame's position. */
export type AncfCableGuide =
  | { readonly type: 'line'; readonly axis: readonly number[] }
  | { readonly type: 'plane'; readonly normal: readonly number[] };

/** Absolute attachment targets. Any subset of position, direction and twist (7-DOF) may be specified.
 * Parallelism leaves the magnitude of the material slope unconstrained. */
export interface AncfCableFrame {
  readonly node: number;
  readonly position?: readonly number[];
  /** Optional frictionless guide through position, in world coordinates. */
  readonly guide?: AncfCableGuide;
  readonly direction?: readonly number[];
  /** Absolute target twist angle in rad (7-DOF torsional cables only). */
  readonly twist?: number;
}

/** Loads exerted on the cable, in world coordinates. */
export interface AncfCableFrameReaction {
  readonly node: number;
  readonly position: number[];
  readonly slope: number[];
  /** Force in N, zero for a direction-only constraint. */
  readonly force: number[];
  /** Generalized force in N m, conjugate to slope. */
  readonly slopeForce: number[];
  /** Couple in N m about the node, slope × slopeForce. */
  readonly torque: number[];
  /** Axial twisting reaction torque in N m (nonzero only for twist frames on 7-DOF cables). */
  readonly twistTorque: number;
}

const triplet = (a: ArrayLike<number>, i: number) => [a[i]!, a[i + 1]!, a[i + 2]!];
function current(c: Cable, i: number) {
  return triplet(c.rest, i).map((x, k) => x + c.displacement[i + k]!);
}
function direction(v: readonly number[]) {
  const a = vector('cable direction', v);
  const n = Math.hypot(...a);
  if (!(n > 0 && Number.isFinite(n))) throw new RangeError('Expected nonzero cable direction');
  return a.map((x) => x / n);
}

export function guideAxis(g: AncfCableGuide) {
  return g.type === 'line' ? g.axis : g.normal;
}

export function guideInput(g: AncfCableGuide, saved = false): AncfCableGuide {
  fields('cable guide', g, ['type', g?.type === 'line' ? 'axis' : 'normal']);
  if (g.type !== 'line' && g.type !== 'plane')
    throw new RangeError('Expected a cable line or plane');
  const a = guideAxis(g),
    d = direction(a);
  // Local directions in a checkpoint are already normalized. Retain
  // their components exactly to preserve subsequent replay.
  if (saved && Math.abs(Math.hypot(...a) - 1) > 1e-12)
    throw new RangeError('Invalid saved cable guide');
  const axis = Object.freeze(saved ? [...a] : d);
  return g.type === 'line'
    ? Object.freeze({ type: 'line', axis })
    : Object.freeze({ type: 'plane', normal: axis });
}

/** Check for duplicate equations, including conflicts with axis restraints. */
export function frameInput(c: Coordinates, frames: readonly AncfCableFrame[]) {
  if (!Array.isArray(frames)) throw new TypeError('Expected cable frames');
  const stride = c.dofsPerNode;
  const available = new Set(c.free);
  for (const { nodes } of c.hinges ?? [])
    for (const i of nodes.slice(1)) for (let k = 0; k < 3; k++) available.delete(stride * i + k);
  return Object.freeze(
    Array.from(frames, (frame: AncfCableFrame) => {
      fields('cable frame', frame, ['node', 'position', 'direction', 'guide', 'twist']);
      const { node, position, direction: d, guide, twist } = frame;
      if (guide !== undefined && position === undefined)
        throw new RangeError('A cable guide requires a position');
      if (twist !== undefined && stride !== 7)
        throw new RangeError('Cable frame twist requires a 7-DOF torsional ANCF cable');
      if (
        !Number.isSafeInteger(node) ||
        node < 0 ||
        stride * node >= c.rest.length ||
        (position === undefined && d === undefined && twist === undefined)
      )
        throw new RangeError('Expected a cable frame node and a position, direction or twist');
      for (const j of [0, 3]) {
        if ((j ? d : position) === undefined) continue;
        for (let k = 0; k < 3; k++)
          if (!available.delete(stride * node + j + k))
            throw new RangeError('Duplicate or restrained cable frame coordinates');
      }
      if (twist !== undefined && !available.delete(stride * node + 6))
        throw new RangeError('Duplicate or restrained cable frame coordinates');
      return Object.freeze({
        node,
        ...(position !== undefined && {
          position: Object.freeze(vector('cable frame position', position)),
        }),
        ...(d !== undefined && { direction: Object.freeze(direction(d)) }),
        ...(guide !== undefined && { guide: guideInput(guide) }),
        ...(twist !== undefined && { twist: scalar('cable frame twist', twist, 'finite') }),
      });
    })
  );
}

/** Replace all frame targets atomically. Passing [] releases the constraints. */
export function setAncfCableFrames(c: Cable, frames: readonly AncfCableFrame[]) {
  c.frames = frameInput(c, frames);
}

/** Read reactions after a successful equilibrium solve or step, in frame order. */
export function ancfCableFrameReactions(c: Cable): AncfCableFrameReaction[] {
  const stride = c.dofsPerNode;
  const groups = new Map((c.hinges ?? []).map(({ nodes }) => [nodes[0]!, nodes]));
  return (c.frames ?? []).map(({ node, position, direction, twist }) => {
    const slope = current(c, stride * node + 3);
    const slopeForce = direction ? triplet(c.reaction, stride * node + 3) : [0, 0, 0];
    // Sum all point reactions at a supported joint to cancel the
    // internal link forces, retaining the external support load.
    const force = [0, 0, 0];
    if (position)
      for (const i of groups.get(node) ?? [node])
        for (let k = 0; k < 3; k++) force[k]! += c.reaction[stride * i + k]!;
    return {
      node,
      position: current(c, stride * node),
      slope,
      force,
      slopeForce,
      torque: cross(slope, slopeForce),
      twistTorque: twist !== undefined && stride === 7 ? c.reaction[stride * node + 6]! : 0,
    };
  });
}

// An adaptive call describes one motion independent of the accepted steps.
// Unoriented target lines use the acute arc, via normalized interpolation.
export function framePath(c: Cable, t: number) {
  const stride = c.dofsPerNode;
  return frameInput(c, c.frames!).map(({ node, position, direction: d, guide, twist }) => {
    const at = (a: number[], b: readonly number[]) => a.map((v, i) => (1 - t) * v + t * b[i]!);
    const start = d && direction(current(c, stride * node + 3));
    const startTwist =
      twist !== undefined ? c.rest[stride * node + 6]! + c.displacement[stride * node + 6]! : 0;
    return {
      node,
      ...(position && { position: at(current(c, stride * node), position) }),
      ...(guide && { guide }),
      ...(d && start && { direction: direction(at(start, dot(start, d) < 0 ? scale(d, -1) : d)) }),
      ...(twist !== undefined && { twist: (1 - t) * startTwist + t * twist }),
    };
  });
}

function basis(d: readonly number[]) {
  const axis = AXES.reduce((a, b) => (Math.abs(dot(d, a)) < Math.abs(dot(d, b)) ? a : b));
  const b = unit(cross(d, axis))!;
  return [[...d], b, cross(d, b)];
}

/** Apply the same block-orthogonal change of coordinates to the accepted
 * state, loads, consistent inertia and all trial Jacobians. None of the
 * transformed state escapes this transaction, including on a failed solve. */
export function frameCoordinates(c: Cable) {
  const stride = c.dofsPerNode;
  const frames = frameInput(c, c.frames!);
  const fixed = new Set<number>();
  const blocks = new Map<number, number[][]>();
  const prescribed = c.prescribed.slice();
  for (const j of c.free)
    if (prescribed[j] !== 0) throw new RangeError('Motion requires fixed cable coordinates');
  for (const { node, position, direction, guide, twist } of frames) {
    if (position && guide) {
      // In the rotated basis, a plane constrains only local X and
      // a line constrains local Y and Z. Project the position difference
      // before summing to avoid cancellation for distant world origins.
      const i = stride * node,
        rows = basis(guideAxis(guide));
      blocks.set(i, rows);
      const delta = position.map((v, k) => v - c.rest[i + k]!);
      for (const k of guide.type === 'plane' ? [0] : [1, 2]) {
        fixed.add(i + k);
        prescribed[i + k] = dot(rows[k]!, delta);
      }
    } else if (position)
      for (let k = 0; k < 3; k++) {
        const i = stride * node + k;
        fixed.add(i);
        prescribed[i] = position[k]! - c.rest[i]!;
      }
    if (direction) {
      const i = stride * node + 3;
      const rows = basis(direction);
      blocks.set(i, rows);
      for (const k of [1, 2]) {
        fixed.add(i + k);
        prescribed[i + k] = -dot(rows[k]!, triplet(c.rest, i));
      }
    }
    if (twist !== undefined) {
      const i = stride * node + 6;
      fixed.add(i);
      prescribed[i] = twist - c.rest[i]!;
    }
  }
  const local = (a: Float64Array) => {
    const b = a.slice();
    for (const [i, rows] of blocks)
      b.set(
        rows.map((r) => dot(r, triplet(a, i))),
        i
      );
    return finite(b);
  };
  const world = (a: Float64Array) => {
    const b = a.slice();
    for (const [i, rows] of blocks)
      for (let j = 0; j < 3; j++) b[i + j] = rows.reduce((v, r, k) => v + r[j]! * a[i + k]!, 0);
    return finite(b);
  };
  // Jacobians arrive as individual entries in world axes. Each expands
  // into at most nine entries without a dense global transformation.
  const transform =
    (add: SpatialAdd): SpatialAdd =>
    (i, j, v) => {
      if (v === 0) return;
      const li = i % stride,
        lj = j % stride,
        u = li < 6 ? li % 3 : 0,
        w = lj < 6 ? lj % 3 : 0,
        a = li < 6 ? blocks.get(i - u) : undefined,
        b = lj < 6 ? blocks.get(j - w) : undefined;
      if (!a && !b) {
        add(i, j, v);
        return;
      }
      for (let k = 0; k < (a ? 3 : 1); k++) {
        const r = a ? i - u + k : i,
          x = a ? v * a[k]![u]! : v;
        if (b) for (let l = 0; l < 3; l++) add(r, j - w + l, x * b[l]![w]!);
        else add(r, j, x);
      }
    };
  let massMatrix = c.massMatrix;
  if (blocks.size) {
    const M = new Triplets(c.rest.length);
    const add = transform((i, j, x) => M.add(i, j, x));
    for (const { row, col, value } of c.massMatrix.entries()) add(row, col, value);
    massMatrix = M.finish();
  }
  const model: Cable = {
    ...c,
    massMatrix,
    free: c.free.filter((i) => !fixed.has(i)),
    prescribed,
    load: local(c.load),
    previousLoad: local(c.previousLoad),
    displacement: local(c.displacement),
    velocity: local(c.velocity),
    reaction: new Float64Array(c.rest.length),
  };
  function accept() {
    const u = world(model.displacement),
      v = world(model.velocity),
      r = world(model.reaction);
    c.displacement.set(u);
    c.velocity.set(v);
    c.reaction.set(r);
    c.time = model.time;
  }
  return { model, local, world, transform, accept };
}
