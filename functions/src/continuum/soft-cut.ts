import { tearDamage } from './soft-damage';
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { cross, dot, length, sub } from '../collision/vector';
import { getPosition } from '../world/bodies';
import { readValue } from '../world/validate';
import type { SoftBody } from './soft-body';
import { enclosed, exterior, isClosed, softPair } from './soft-volume';

/** Description of a tear in a soft mesh. */
export interface SoftTear {
  readonly edges: number[];
  readonly cells: number[];
  readonly topologyVersion: number;
}

function components(s: SoftBody, selection?: ReadonlySet<number>) {
  const id = s.particles.map((_, i) => i);
  function root(i: number) {
    while (id[i] !== i) {
      id[i] = id[id[i]!]!;
      i = id[i]!;
    }
    return i;
  }
  for (const e of s.edges)
    if (e.active && !e.bend && (!selection || (selection.has(e.a) && selection.has(e.b))))
      id[root(e.b)] = root(e.a);
  return root;
}

/** Structural components as particle indices. Cuts preserve all original handles and masses. */
export function softPieces(s: SoftBody): number[][] {
  return selectionComponents(s);
}
export function selectionComponents(s: SoftBody, selection?: ReadonlySet<number>) {
  const root = components(s, selection),
    groups = new Map<number, number[]>();
  for (let i = 0; i < s.particles.length; i++) {
    if (selection && !selection.has(i)) continue;
    const key = root(i);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(i);
  }
  return [...groups.values()];
}

/** Remove selected springs, incident cells and facets, and bending links spanning a split. */
export function tearSoftEdges(s: SoftBody, indices: NumericInput): SoftTear {
  const selected = Array.from(indices);
  for (const i of selected)
    if (!Number.isInteger(i) || !s.edges[i]) throw new RangeError('invalid soft edge');
  const removed = new Set<string>(),
    edges: number[] = [],
    cells: number[] = [];
  function remove(i: number) {
    const e = s.edges[i]!;
    if (!e.active) return;
    e.active = false;
    e.impulse = 0;
    e.retainedImpulse = 0;
    edges.push(i);
    if (!e.bend) {
      tearDamage(s, [e.a, e.b]);
      removed.add(softPair(e.a, e.b));
    }
  }
  for (const i of selected) remove(i);
  if (removed.size) {
    const touches = (nodes: readonly number[]) =>
      nodes.some((a, i) => nodes.some((b, j) => i < j && removed.has(softPair(a, b))));
    for (const [i, c] of s.cells.entries())
      if (c.active && touches(c.nodes)) {
        c.active = false;
        cells.push(i);
      }
    const root = components(s);
    // A slit in a ring can break a local bend even while the remaining
    // structural path connects the entire ring. Remove second-neighbour
    // chords that have lost their last supporting two-edge path.
    const links = s.particles.map(() => new Set<number>());
    for (const e of s.edges) {
      if (e.bend || (!e.active && !removed.has(softPair(e.a, e.b)))) continue;
      links[e.a]!.add(e.b);
      links[e.b]!.add(e.a);
    }
    function unsupported(a: number, b: number) {
      let lost = false;
      for (const k of links[a]!) {
        if (!links[b]!.has(k)) continue;
        if (!removed.has(softPair(a, k)) && !removed.has(softPair(k, b))) return false;
        lost = true;
      }
      return lost;
    }
    for (const [i, e] of s.edges.entries())
      if (e.active && e.bend && (root(e.a) !== root(e.b) || unsupported(e.a, e.b))) remove(i);
    for (const hinge of s.dihedrals) {
      const [a, b, c, d] = hinge.nodes;
      if (hinge.active && (touches([a!, b!, c!]) || touches([a!, b!, d!]))) hinge.active = false;
    }
    s.surface = s.cells.length
      ? exterior(s.cells.filter((c) => c.active).map((c) => c.nodes))
      : s.surface.filter((f) => !touches(f));
    s.restVolume = isClosed(s.surface) ? Math.abs(enclosed([...s.rest], s.surface).value) : 0;
    if (!s.restVolume) {
      s.volumeFactor = 0;
      delete s.volumePreservation;
    }
  }
  if (edges.length) s.topologyVersion++;
  return { edges, cells, topologyVersion: s.topologyVersion };
}

/** Cut across existing edges in world space. Blade endpoints count. Edges touching
 * only at a particle or lying in the blade plane are left intact. */
export function cutSoftBody(s: SoftBody, blade: readonly NumericInput[]): SoftTear {
  const { crosses } = softBlade(s, blade);
  const points = s.particles.map((h) => Array.from(getPosition(s.world, h)));
  const edges: number[] = [];
  for (const [i, e] of s.edges.entries()) {
    if (!e.active) continue;
    const x = points[e.a]!,
      y = points[e.b]!;
    if (crosses(x, y)) edges.push(i);
  }
  return tearSoftEdges(s, edges);
}

/** Signed distance up to a constant factor and finite segment intersection. */
export function softBlade(s: SoftBody, blade: readonly NumericInput[]) {
  const dims = s.world.dims;
  if (blade.length !== dims) throw new RangeError('expected a segment in 2D or triangle in 3D');
  const p = blade.map((v) => readValue('blade', v, { components: dims, rule: 'finite' }));
  const a = p[0]!,
    u = sub(p[1]!, a);
  const v = dims === 3 ? sub(p[2]!, a) : [];
  const normal = dims === 2 ? [u[1]!, -u[0]!] : cross(u, v);
  if (!length(normal)) throw new RangeError('degenerate blade');
  const inside = (point: number[]) => {
    const f = sub(point, a);
    if (dims === 2) {
      const t = dot(u, f) / dot(u, u);
      return t >= -1e-12 && t <= 1 + 1e-12;
    }
    const n2 = dot(normal, normal);
    const x = dot(normal, cross(f, v)) / n2,
      y = dot(normal, cross(u, f)) / n2;
    return x >= -1e-12 && y >= -1e-12 && x + y <= 1 + 1e-12;
  };
  const side = (x: number[]) => dot(normal, sub(x, a));
  function crosses(x: number[], y: number[], includeTouch = false) {
    const dx = side(x),
      dy = side(y);
    if (includeTouch ? dx < 0 === dy < 0 : !((dx > 0 && dy < 0) || (dx < 0 && dy > 0)))
      return false;
    const t = dx / (dx - dy);
    return inside(x.map((q, k) => q + t * (y[k]! - q)));
  }
  return { side, crosses };
}
