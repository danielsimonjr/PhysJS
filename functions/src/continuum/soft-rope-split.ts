import { tearDamage } from './soft-damage';
import type { BodyHandle, ColliderHandle } from '@danielsimonjr/physjs-core';
import { getBodyType } from '../world/bodies';
import { prepareParticleCopy } from './soft-particle-copy';
import { fields, scalar } from './common';
import type { SoftBody } from './soft-body';
import { tearSoftEdges } from './soft-cut';

/** Indices in a strand before and after splitting one of its nodes. */
export interface SoftRopeSplit {
  /** Endpoints of the requested structural link, before rewiring. */
  readonly tornEdge: readonly [number, number];
  readonly source: number;
  readonly copy: number;
  /** Indices of deactivated cross-seam bending springs. */
  readonly removedEdges: readonly number[];
  /** The two surviving sets of particle indices, larger piece first. */
  readonly pieces: readonly [number[], number[]];
  readonly topologyVersion: number;
}

export interface RopeSeam {
  readonly edge: number;
  readonly priorCuts: number[];
  readonly byLength?: true;
  readonly source: number;
}
const recorded = new WeakSet<SoftBody['edges'][number]>();
export const ropeSeams = new WeakMap<SoftBody, RopeSeam[]>();

// Walk outwards from both endpoints. A branch or cycle needs a different
// fracture model. In a strand each walk must find an end.
export function strandSides(s: SoftBody, index: number) {
  const edge = s.edges[index];
  if (!Number.isInteger(index) || !edge?.active || edge.bend)
    throw new RangeError('expected active structural rope edge');
  if (s.cells.length || s.dihedrals.length || s.surface.some((f) => f.length !== 2))
    throw new RangeError('expected a strand');
  const neighbors = s.particles.map(() => [] as number[]);
  for (const e of s.edges)
    if (e.active && !e.bend) {
      neighbors[e.a]!.push(e.b);
      neighbors[e.b]!.push(e.a);
    }
  const seen = new Set<number>();
  function walk(id: number, from: number) {
    const side: number[] = [];
    for (;;) {
      if (seen.has(id) || neighbors[id]!.length > 2)
        throw new RangeError('expected an open unbranched strand');
      seen.add(id);
      side.push(id);
      const next = neighbors[id]!.find((j) => j !== from);
      if (next === undefined) return side;
      from = id;
      id = next;
    }
  }
  return [walk(edge.a, edge.b), walk(edge.b, edge.a)] as const;
}

function plan(
  s: SoftBody,
  edge: number,
  source: number,
  [a, b]: ReturnType<typeof strandSides>,
  byLength = true
) {
  const [retain, detach] = a[0] === source ? [a, b] : [b, a];
  if (retain[0] !== source || retain.length < 2) throw new RangeError('invalid rope seam');
  const copy = s.particles.length,
    keep = new Set(retain.slice(1)),
    move = new Set(detach);
  const removed: number[] = [],
    rewired: number[] = [];
  for (const [i, e] of s.edges.entries()) {
    if (!e.active) continue;
    if ((e.a === source && move.has(e.b)) || (e.b === source && move.has(e.a))) rewired.push(i);
    if (e.bend && ((keep.has(e.a) && move.has(e.b)) || (keep.has(e.b) && move.has(e.a))))
      removed.push(i);
  }
  // A strand node represents half of each incident segment. Older
  // checkpoints divided the mass equally regardless of segment length.
  const left = s.edges.find(
    (e) =>
      e.active &&
      !e.bend &&
      ((e.a === source && e.b === retain[1]) || (e.b === source && e.a === retain[1]))
  )!.originalLength;
  const right = s.edges[edge]!.originalLength;
  const weighted = byLength && Math.abs(left - right) > 1e-12 * Math.max(left, right);
  const old = s.masses[source]!;
  const retained = scalar('retained mass', weighted ? old * (left / (left + right)) : old / 2);
  const mass = scalar('split mass', old - retained);
  const masses = [...s.masses, mass];
  masses[source] = retained;
  const pieces: [number[], number[]] = [retain.slice(), [...detach, copy]];
  for (const piece of pieces) piece.sort((i, j) => i - j);
  pieces.sort((x, y) => y.length - x.length || x[0]! - y[0]!);
  const e = s.edges[edge]!;
  const tornEdge = [e.a, e.b] as const;
  function apply(body: BodyHandle, collider?: ColliderHandle): SoftRopeSplit {
    for (const i of rewired) {
      const link = s.edges[i]!;
      Object.assign(link, link.a === source ? { a: copy } : { b: copy });
    }
    s.surface = s.surface.map((f) =>
      f.includes(source) && f.some((i) => move.has(i)) ? f.map((i) => (i === source ? copy : i)) : f
    );
    Object.assign(s, {
      particles: [...s.particles, body],
      masses,
      rest: [...s.rest, s.rest[source]!.slice()],
      ...(collider !== undefined && { colliders: [...s.colliders, collider] }),
    });
    // A deletion may have preceded the split, including a bend that
    // otherwise would have been severed here. Log each inactive link once.
    const priorCuts: number[] = [];
    for (const [i, link] of s.edges.entries())
      if (!link.active && !recorded.has(link)) {
        priorCuts.push(i);
        recorded.add(link);
      }
    for (const i of removed) recorded.add(s.edges[i]!);
    tearDamage(s, tornEdge, [[source, copy]]);
    if (removed.length) tearSoftEdges(s, removed);
    else s.topologyVersion++;
    const history = ropeSeams.get(s) ?? [];
    history.push({ edge, source, priorCuts, ...(weighted && { byLength: true as const }) });
    ropeSeams.set(s, history);
    return {
      source,
      copy,
      tornEdge,
      removedEdges: removed,
      pieces,
      topologyVersion: s.topologyVersion,
    };
  }
  return { apply, mass, retained };
}

/** Split a free interior node of a strand, sharing its mass and velocity between
 * the two ends. Keep the old indices and append the duplicate. Both strands
 * remain in the same SoftBody, with independent springs and shape matching.
 * Return null if neither endpoint meets the minimum element count on each side. */
export function splitSoftRope(
  s: SoftBody,
  edge: number,
  options: { readonly minPiece?: number } = {}
): SoftRopeSplit | null {
  fields('rope split', options, ['minPiece']);
  const { minPiece = 3 } = options;
  if (!Number.isSafeInteger(minPiece) || minPiece < 1)
    throw new RangeError('invalid minimum piece size');
  const [a, b] = strandSides(s, edge);
  const { world } = s;
  function free(i: number) {
    return !s.attachments.has(i) && getBodyType(world, s.particles[i]!) === 'dynamic';
  }
  let source: number;
  if (a.length > minPiece && b.length >= minPiece && free(a[0]!)) source = a[0]!;
  else if (b.length > minPiece && a.length >= minPiece && free(b[0]!)) source = b[0]!;
  else return null;
  const { apply, mass, retained } = plan(s, edge, source, [a, b]);
  const { body, collider } = prepareParticleCopy(s, source, mass, retained)();
  return apply(body, collider);
}

// Restore a checkpoint after decoding the world. Never allocate a second
// rigid body or collider for a copy that already exists in that world.
export function restoreRopeSeam(
  s: SoftBody,
  seam: RopeSeam,
  body: BodyHandle,
  collider?: ColliderHandle
) {
  const { edge, source } = seam;
  if (
    !Number.isSafeInteger(source) ||
    s.particles.includes(body) ||
    Boolean(s.colliders.length) !== (collider !== undefined)
  )
    throw new RangeError('invalid rope split binding');
  return plan(s, edge, source, strandSides(s, edge), seam.byLength === true).apply(body, collider);
}
