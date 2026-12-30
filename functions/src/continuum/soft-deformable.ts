/** Swept, double-sided contact between moving simplicial boundaries. */
import { segmentSegmentClosest } from '@danielsimonjr/mathts-functions';
import { COLLISION_DEFAULTS, SOLVER_DEFAULTS, type World } from '@danielsimonjr/physjs-core';
import { groupsMatch } from '../collision/broadphase';
import { createDynamicTree } from '../collision/dynamic-tree';
import { add, cross, dot, length, neg, scale, sub, unit } from '../collision/vector';
import { jointExcludes } from '../joints/joints';
import type { SoftBody } from './soft-body';
import { facetNormal } from './soft-skin';
import { nearest } from './soft-skin-query';
import { location, type MovingFacet, type SoftSurfaceLocation } from './soft-surface';
import { softPair } from './soft-volume';

interface Pair {
  readonly a: SoftSurfaceLocation;
  readonly b: SoftSurfaceLocation;
  /** Unit direction from a to b. */
  readonly normal: readonly number[];
  /** Fraction of the step at first contact, zero for contacts in the starting margin. */
  readonly fraction: number;
  /** Signed penetration including both stand-offs. */
  readonly depth: number;
}

/** Contact geometry and impulse for a pair of deformable surfaces. */
export interface SoftDeformableContact extends Pair {
  /** Impulse applied to side b in N s. Side a receives the opposite impulse. */
  readonly impulse: readonly number[];
  readonly normalImpulse: number;
}

/** Predicted contact and relative normal speed of two facets. */
export interface DeformableHit extends Pair {
  /** Relative free velocity at the predicted hit, along the normal. */
  readonly speed: number;
}

const { tolerance, maxIterations } = COLLISION_DEFAULTS;

/** Check whether a pair of moving facets can interact. */
export function eligible(
  a: MovingFacet,
  b: MovingFacet,
  adjacent: ReadonlyMap<SoftBody, Set<string>>
) {
  const same = a.s === b.s;
  if (same && (!a.selfContacts || !b.selfContacts)) return false;
  const world = a.s.world;
  for (const i of a.support) {
    const ca = world.colliders.byHandle.get(a.s.colliders[i]!);
    const ma = ca ?? a.s.surfaceMaterial;
    if (ca?.enabled === false || ma?.sensor) return false;
    for (const j of b.support) {
      if (same && (i === j || adjacent.get(a.s)!.has(softPair(i, j)))) return false;
      const cb = world.colliders.byHandle.get(b.s.colliders[j]!);
      const mb = cb ?? b.s.surfaceMaterial;
      if (
        cb?.enabled === false ||
        mb?.sensor ||
        !groupsMatch(
          a.collisionGroups ?? ma?.collisionGroups,
          b.collisionGroups ?? mb?.collisionGroups
        ) ||
        !groupsMatch(a.solverGroups ?? ma?.solverGroups, b.solverGroups ?? mb?.solverGroups) ||
        jointExcludes(world, a.s.particles[i]!, b.s.particles[j]!)
      )
        return false;
    }
  }
  return true;
}

interface Feature {
  face: MovingFacet;
  ids: number[];
  moves: number[][];
}

function feature(face: MovingFacet, ids: number[]): Feature {
  return { face, ids, moves: ids.map((i) => face.moves[i]!) };
}

function* features(
  a: MovingFacet,
  b: MovingFacet,
  spatial: boolean
): Generator<[Feature, Feature]> {
  const ai = a.start.map((_, i) => i),
    bi = b.start.map((_, i) => i);
  const fa = feature(a, ai),
    fb = feature(b, bi);
  for (const i of ai) yield [feature(a, [i]), fb];
  for (const j of bi) yield [fa, feature(b, [j])];
  // In space the first crossing may lie in both edge interiors, with
  // every vertex still far from the other facet.
  if (spatial) {
    const edges = (f: Feature) =>
      f.ids.length === 2 ? [f] : f.ids.map((i) => feature(f.face, [i, (i + 1) % 3]));
    const eb = edges(fb);
    for (const u of edges(fa)) for (const v of eb) yield [u, v];
  }
}

function mix(points: number[][], weights: number[]) {
  const p = [0, 0, 0];
  for (const [i, x] of points.entries()) for (let j = 0; j < 3; j++) p[j]! += x[j]! * weights[i]!;
  return p;
}

function points(f: Feature, t: number) {
  return f.ids.map((id, i) =>
    t ? add(f.face.start[id]!, scale(f.moves[i]!, t)) : f.face.start[id]!
  );
}

function project(x: number[][], p: number[]) {
  const n = unit(x.length === 2 ? sub(x[1]!, x[0]!) : facetNormal(x, []));
  if (!n) return;
  const { b } = nearest(x, p, n);
  const sum = b.reduce((a, b) => a + b, 0);
  if (sum) return b.map((v) => v / sum);
  return;
}

function edgeWeights(x: number[][], p: number[]) {
  const d = sub(x[1]!, x[0]!);
  const t = Math.max(0, Math.min(1, dot(sub(p, x[0]!), d) / dot(d, d)));
  return [1 - t, t];
}

function closest(x: number[][], y: number[][]) {
  if (x.length === 1) {
    const b = project(y, x[0]!);
    return b && { a: [1], b };
  }
  if (y.length === 1) {
    const a = project(x, y[0]!);
    return a && { a, b: [1] };
  }
  if (!length(sub(x[1]!, x[0]!)) || !length(sub(y[1]!, y[0]!))) return;
  const { point1, point2 } = segmentSegmentClosest(x[0]!, x[1]!, y[0]!, y[1]!);
  return { a: edgeWeights(x, point1), b: edgeWeights(y, point2) };
}

function valid(f: MovingFacet, t: number) {
  const x = t ? f.start.map((p, i) => add(p, scale(f.moves[i]!, t))) : f.start;
  return length(x.length === 2 ? sub(x[1]!, x[0]!) : facetNormal(x, [])) > 0;
}

// A previous separating plane is preferable at zero distance. For an
// initially coincident pair, use the face normal or edge cross product.
// Orient by the other vertices first, then by relative approach.
function coincident(a: Feature, b: Feature, x: number[][], y: number[][], v: number[]) {
  const face = x.length === 1 ? y : x;
  const edge = sub(face[1]!, face[0]!);
  const n =
    a.face.s.world.dims === 2
      ? unit([edge[1]!, -edge[0]!, 0])
      : face.length === 3
        ? unit(facetNormal(face, []))
        : x.length === 2 && y.length === 2
          ? unit(cross(edge, sub(y[1]!, y[0]!)))
          : undefined;
  if (!n) {
    const along = unit(edge);
    return along && unit(sub(scale(along, dot(v, along)), v), tolerance);
  }
  const center = (f: MovingFacet) => scale(f.start.reduce(add), 1 / f.start.length);
  const side = dot(n, sub(center(b.face), center(a.face)));
  return (Math.abs(side) > tolerance ? side : -dot(v, n)) < 0 ? neg(n) : n;
}

function witness(f: Feature, weights: number[], p: number[]) {
  const w = f.face.start.map(() => 0);
  for (const [i, id] of f.ids.entries()) w[id] = weights[i]!;
  return location(f.face, w, p);
}

/** Conservative advancement on two independently deforming features.
 * The current separating plane cannot close any faster than the largest
 * projected relative vertex displacement. Reproject after every advance. */
function crossing(
  a: Feature,
  b: Feature,
  dt: number,
  skin: number,
  margin: number
): DeformableHit | undefined {
  let t = 0;
  let previous: number[] | undefined;
  for (let i = 0; i < 2 * maxIterations; i++) {
    const x = points(a, t),
      y = points(b, t);
    const w = closest(x, y);
    if (!w) return;
    const pa = mix(x, w.a),
      pb = mix(y, w.b);
    const offset = sub(pb, pa);
    const gap = length(offset) - skin;
    const n = unit(offset, tolerance);
    if (gap <= (t ? tolerance : margin)) {
      if (!valid(a.face, t) || !valid(b.face, t)) return;
      const v = sub(mix(b.moves, w.b), mix(a.moves, w.a));
      const normal = n ?? previous ?? coincident(a, b, x, y, v);
      if (!normal) return;
      return {
        a: witness(a, w.a, pa),
        b: witness(b, w.b, pb),
        normal,
        fraction: t,
        depth: Math.abs(gap) <= tolerance ? 0 : -gap,
        speed: dot(v, normal) / dt,
      };
    }
    if (!n) return;
    const closing =
      Math.max(...a.moves.map((v) => dot(v, n))) - Math.min(...b.moves.map((v) => dot(v, n)));
    if (closing <= 0 || gap > (1 - t) * closing + tolerance) return;
    const next = Math.min(1, t + gap / closing);
    if (next <= t) return;
    previous = n;
    t = next;
  }
  return;
}

// Vertex-face and edge-edge searches (and neighboring faces at a seam)
// can discover the same physical reaction. Compare host supports and
// positions, including the case of reversed order during self contact.
function key(p: SoftSurfaceLocation) {
  const ids = p.nodes.filter((_, i) => p.weights[i]! > tolerance).sort((x, y) => x - y);
  return [p.body, p.cluster, p.mesh, ...ids].join(':');
}

/** Find contacts between eligible pairs of moving facets. */
export function deformableHits(
  world: World,
  facets: readonly MovingFacet[],
  adjacent: ReadonlyMap<SoftBody, Set<string>>,
  dt: number,
  skip?: (a: MovingFacet, b: MovingFacet) => boolean
) {
  const hits: DeformableHit[] = [];
  const margin = Math.max(
    tolerance,
    world.solver.options?.contactMargin ?? SOLVER_DEFAULTS.contactMargin
  );
  const tree = createDynamicTree();
  const seen = new Map<string, DeformableHit[]>();
  for (const [i, b] of facets.entries()) {
    for (const j of tree.query(b.box)) {
      const a = facets[j]!;
      if (!eligible(a, b, adjacent) || skip?.(a, b)) continue;
      for (const [u, v] of features(a, b, world.dims === 3)) {
        const hit = crossing(u, v, dt, a.radius + b.radius, margin);
        if (!hit) continue;
        const ka = key(hit.a),
          kb = key(hit.b);
        const id = ka < kb ? ka + '|' + kb : kb + '|' + ka;
        const list = seen.get(id) ?? [];
        if (
          list.some((p) => {
            const reverse = key(p.a) !== ka;
            return (
              length(sub((reverse ? p.b : p.a).point, hit.a.point)) <= tolerance &&
              length(sub((reverse ? p.a : p.b).point, hit.b.point)) <= tolerance
            );
          })
        )
          continue;
        list.push(hit);
        seen.set(id, list);
        hits.push(hit);
      }
    }
    tree.upsert(i, b.box);
  }
  return hits;
}
