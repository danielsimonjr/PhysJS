/** Ball joints for cable networks. Each branch keeps its own
 * material derivative and contributes its full consistent inertia. */
import type { AncfCable, SparseAncfCable } from './ancf-cable';
import { fields, finite } from './common';
import { Triplets } from './sparse-solver';
import type { SpatialAdd } from './spatial-linear';

type Cable = AncfCable | SparseAncfCable;

/** A group of coincident nodes. The first receives any position support.
 * Other nodes have the same position and independent slopes. */
export interface AncfCableHinge {
  readonly nodes: readonly number[];
}

/** One link from a hinge's first node to another branch.
 * Forces on the two branches are in N, in world axes. */
export interface AncfCableHingeReaction {
  readonly hinge: number;
  readonly primary: number;
  readonly other: number;
  readonly position: number[];
  readonly forceOnPrimary: number[];
  readonly forceOnOther: number[];
}

export function hingeInput(
  rest: Float64Array,
  free: number[],
  input: readonly AncfCableHinge[],
  dofsPerNode: 6 | 7 = 6
) {
  if (!Array.isArray(input)) throw new TypeError('Expected cable hinges');
  const available = new Set(free);
  const seen = new Set<number>();
  return Object.freeze(
    Array.from(input, (h: AncfCableHinge) => {
      fields('cable hinge', h, ['nodes']);
      if (!Array.isArray(h.nodes) || h.nodes.length < 2)
        throw new RangeError('Expected at least two cable hinge nodes');
      const nodes = Array.from(h.nodes);
      for (const [j, i] of nodes.entries()) {
        if (!Number.isSafeInteger(i) || i < 0 || dofsPerNode * i >= rest.length || seen.has(i))
          throw new RangeError('Expected distinct cable hinge nodes');
        seen.add(i);
        if (j)
          for (let k = 0; k < 3; k++) {
            if (!available.has(dofsPerNode * i + k))
              throw new RangeError('Only the primary hinge node can have a position restraint');
            if (rest[dofsPerNode * i + k] !== rest[dofsPerNode * nodes[0]! + k])
              throw new RangeError('Cable hinge nodes must have coincident reference positions');
          }
      }
      return Object.freeze({ nodes: Object.freeze(nodes) });
    })
  );
}

export function checkHinges(c: Pick<Cable, 'hinges' | 'displacement' | 'dofsPerNode'>) {
  const stride = c.dofsPerNode;
  for (const { nodes } of c.hinges ?? []) {
    const primary = stride * nodes[0]!;
    for (let j = 1; j < nodes.length; j++)
      for (let k = 0; k < 3; k++)
        if (c.displacement[primary + k] !== c.displacement[stride * nodes[j]! + k])
          throw new RangeError('Inconsistent cable hinge position');
  }
}

/** Read one row per branch pair after a converged step or static solve.
 * The joint has no intrinsic moment and permits independent rotations. */
export function ancfCableHingeReactions(c: Cable): AncfCableHingeReaction[] {
  const stride = c.dofsPerNode;
  return (c.hinges ?? []).flatMap(({ nodes }, hinge) => {
    const primary = nodes[0]!,
      i = stride * primary;
    return nodes.slice(1).map((other) => {
      const forceOnOther = Array.from(c.reaction.slice(stride * other, stride * other + 3));
      return {
        hinge,
        primary,
        other,
        position: [0, 1, 2].map((k) => c.rest[i + k]! + c.displacement[i + k]!),
        forceOnPrimary: forceOnOther.map((x) => -x),
        forceOnOther,
      };
    });
  });
}

// For every secondary translation write q_child = y_primary + y_child.
// The coordinates y_child are constrained to zero. Keeping those rows
// recovers each link's reaction, even in a multi-branch junction.
// This is not an orthogonal change of coordinates. Displacements transform
// with T, loads with Tᵀ, and the consistent mass and tangent with Tᵀ A T.
export function hingeCoordinates(c: Cable) {
  checkHinges(c);
  const stride = c.dofsPerNode;
  const n = c.rest.length;
  const parent = new Map<number, number>();
  for (const { nodes } of c.hinges!)
    for (let j = 1; j < nodes.length; j++)
      for (let k = 0; k < 3; k++) {
        const i = stride * nodes[j]! + k;
        if (c.prescribed[i] !== 0)
          throw new RangeError('Only the primary hinge node can have a position restraint');
        parent.set(i, stride * nodes[0]! + k);
      }
  function move(a: Float64Array, sign: number) {
    const b = a.slice();
    for (const [i, p] of parent) b[i]! += sign * a[p]!;
    return finite(b);
  }
  function force(a: Float64Array, sign = 1) {
    const b = a.slice();
    for (const [i, p] of parent) b[p]! += sign * a[i]!;
    return finite(b);
  }
  const world = (a: Float64Array) => move(a, 1);
  const transform =
    (add: SpatialAdd): SpatialAdd =>
    (i, j, v) => {
      if (v === 0) return;
      const p = parent.get(i),
        q = parent.get(j);
      add(i, j, v);
      if (p !== undefined) add(p, j, v);
      if (q !== undefined) add(i, q, v);
      if (p !== undefined && q !== undefined) add(p, q, v);
    };
  const matrix = new Triplets(n);
  const add = transform((i, j, v) => matrix.add(i, j, v));
  for (const { row, col, value } of c.massMatrix.entries()) add(row, col, value);
  const model: Cable = {
    ...c,
    massMatrix: matrix.finish(),
    free: c.free.filter((i) => !parent.has(i)),
    load: force(c.load),
    previousLoad: force(c.previousLoad),
    displacement: move(c.displacement, -1),
    velocity: move(c.velocity, -1),
    reaction: new Float64Array(n),
  };
  function accept() {
    const u = world(model.displacement),
      v = world(model.velocity),
      r = force(model.reaction, -1);
    c.displacement.set(u);
    c.velocity.set(v);
    c.reaction.set(r);
    c.time = model.time;
  }
  return { model, world, force, transform, accept };
}
