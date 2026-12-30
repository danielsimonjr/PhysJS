import { tearDamage } from './soft-damage';
import type { BodyHandle, ColliderHandle, NumericInput } from '@danielsimonjr/physjs-core';
import { getBodyType, getPosition } from '../world/bodies';
import { scalar } from './common';
import type { SoftBody, SoftEdge } from './soft-body';
import { softBlade, softPieces } from './soft-cut';
import { prepareParticleCopy } from './soft-particle-copy';
import { exterior, softPair } from './soft-volume';

/** An opening along element boundaries. Particle and edge indices before the cut stay valid. */
export interface SoftCellSplit {
  /** Particles duplicated on the seam, in [source, copy] order. */
  readonly copies: readonly (readonly [number, number])[];
  /** New spring indices, in [source, copy] order. */
  readonly springs: readonly (readonly [number, number])[];
  /** Cells whose connectivity changed, indexed in the original mesh. */
  readonly cells: readonly number[];
  readonly pieces: readonly number[][];
  readonly topologyVersion: number;
}

// Store connectivity decisions, not coordinates. A saved body can have moved,
// deformed, or undergone more cuts since the blade passed through the mesh.
export type CellSeam = number[] | { moves: [number, number[]][] };
export const cellSeams = new WeakMap<SoftBody, CellSeam[]>();

export function validateMesh(s: SoftBody) {
  if (
    !s.cells.length ||
    s.dihedrals.length ||
    s.edges.some((e) => e.bend || !e.active) ||
    s.cells.some((c) => !c.active)
  )
    throw new RangeError('expected intact simplices without bending links');
  const links = new Set<string>();
  for (const { nodes } of s.cells)
    for (let i = 1; i < nodes.length; i++)
      for (let j = 0; j < i; j++) links.add(softPair(nodes[i]!, nodes[j]!));
  if (s.edges.some((e) => !links.has(softPair(e.a, e.b))))
    throw new RangeError('expected only simplex edges');
}

// Only separate components fully traversed by this finite blade. A remote
// continuation of the plane must not detach a second, untouched object.
function partition(s: SoftBody, blade: readonly NumericInput[]) {
  const { side, crosses } = softBlade(s, blade);
  const points = s.particles.map((h) => getPosition(s.world, h));
  const centers = s.cells.map((c) =>
    Array.from(
      { length: s.world.dims },
      (_, k) => c.nodes.reduce((sum, i) => sum + points[i]![k]!, 0) / c.nodes.length
    )
  );
  const negative = centers.map((p) => side(p) < 0);
  const component: number[] = [];
  for (const [i, part] of softPieces(s).entries()) for (const node of part) component[node] = i;
  const groups = s.cells.map((c) => component[c.nodes[0]!]!);
  const blocked = new Set<number>();
  const reached = new Set<number>();
  const incident = s.particles.map(() => [] as number[]);
  for (const [i, c] of s.cells.entries())
    for (const j of c.nodes) {
      const part = groups[i]!;
      for (const other of incident[j]!) {
        if (negative[other] === negative[i]) continue;
        if (crosses(centers[i]!, centers[other]!, true)) reached.add(part);
        else blocked.add(part);
      }
      incident[j]!.push(i);
    }
  return groups.flatMap((part, i) =>
    negative[i] && reached.has(part) && !blocked.has(part) ? [i] : []
  );
}

function checkIndices(s: SoftBody, selected: number[]) {
  if (
    !Array.isArray(selected) ||
    !selected.length ||
    selected.length >= s.cells.length ||
    selected.some(
      (i, k) => !Number.isSafeInteger(i) || !s.cells[i] || (k > 0 && selected[k - 1]! >= i)
    )
  )
    throw new RangeError('invalid separated cell indices');
}

function plan(s: SoftBody, selected: CellSeam) {
  const incident = s.particles.map(() => [] as number[]);
  for (const [i, c] of s.cells.entries()) for (const v of c.nodes) incident[v]!.push(i);
  const moves: [number, number[]][] = [];
  if (Array.isArray(selected)) {
    // Preserve the original blade checkpoint representation and vertex order.
    checkIndices(s, selected);
    const moving = new Set(selected);
    for (const [v, ids] of incident.entries()) {
      const group = ids.filter((i) => moving.has(i));
      if (group.length && group.length < ids.length) moves.push([v, group]);
    }
  } else {
    if (
      !Array.isArray(selected?.moves) ||
      selected.moves.length > s.cells.length * (s.world.dims + 1)
    )
      throw new RangeError('invalid seam sectors');
    for (const move of selected.moves) {
      if (
        !Array.isArray(move) ||
        move.length !== 2 ||
        !Number.isSafeInteger(move[0]) ||
        !incident[move[0]]
      )
        throw new RangeError('invalid seam particle');
      checkIndices(s, move[1]);
      moves.push(move);
    }
  }
  if (!moves.length) throw new RangeError('invalid cell seam');
  const remaining = incident.map((group) => new Set(group));
  const measure = (ids: number[]) => ids.reduce((sum, i) => sum + s.cells[i]!.restVolume, 0);
  const masses = [...s.masses],
    rest = [...s.rest],
    retained: number[] = [];
  const copies: [number, number][] = [];
  const nodes = s.cells.map((c) => c.nodes.slice());
  const changed = new Set<number>();
  for (const [v, ids] of moves) {
    const next = masses.length;
    const left = remaining[v]!;
    for (const i of ids) {
      if (!left.delete(i)) throw new RangeError('invalid seam sector');
      nodes[i]![nodes[i]!.indexOf(v)] = next;
      changed.add(i);
    }
    if (!left.size) throw new RangeError('empty retained sector');
    const keep = measure([...left]);
    const old = masses[v]!;
    masses[v] = scalar('retained mass', old * (keep / (keep + measure(ids))));
    retained.push(masses[v]!);
    masses.push(scalar('detached mass', old - masses[v]!));
    rest.push(s.rest[v]!.slice());
    copies.push([v, next]);
  }
  const cells = [...changed].sort((a, b) => a - b);
  const surface = exterior(nodes);
  const edges: SoftEdge[] = [...s.edges];
  const springs: [number, number][] = [];
  const rewired: [number, number, number][] = [];
  // One spring per distinct image of the original edge. Keep the original
  // slot on its old endpoints when that pair is still in use.
  for (const [i, e] of s.edges.entries()) {
    const images = new Map<string, [number, number]>();
    for (const k of incident[e.a]!) {
      const original = s.cells[k]!.nodes;
      const b = original.indexOf(e.b);
      if (b < 0) continue;
      const pair: [number, number] = [nodes[k]![original.indexOf(e.a)]!, nodes[k]![b]!];
      images.set(softPair(...pair), pair);
    }
    const key = softPair(e.a, e.b);
    const first = images.has(key) ? key : images.keys().next().value;
    if (first === undefined) throw new RangeError('expected only simplex edges');
    if (first !== key) rewired.push([i, ...images.get(first)!]);
    images.delete(first);
    for (const [a, b] of images.values()) {
      springs.push([i, edges.length]);
      edges.push({ ...e, a, b });
    }
  }
  function apply(bodies: BodyHandle[], colliders: ColliderHandle[]): SoftCellSplit {
    for (const [i, a, b] of rewired) Object.assign(edges[i]!, { a, b });
    // Keep the cell objects: each owns its permanent deformation tensor.
    for (const i of cells) Object.assign(s.cells[i]!, { nodes: nodes[i] });
    Object.assign(s, {
      particles: [...s.particles, ...bodies],
      colliders: [...s.colliders, ...colliders],
      masses,
      rest,
      edges,
      surface,
    });
    // Only the actual seed is damaged for a tensile crack. An explicit
    // blade instead marks the seam itself, including its duplicate side.
    tearDamage(s, Array.isArray(selected) ? copies.map(([i]) => i) : [], copies);
    const history = cellSeams.get(s) ?? [];
    history.push(structuredClone(selected));
    cellSeams.set(s, history);
    return { copies, springs, cells, pieces: softPieces(s), topologyVersion: ++s.topologyVersion };
  }
  return { copies, masses, retained, apply };
}

/** Separate an intact triangle or tetrahedron mesh along existing faces.
 * The blade must cross the links between cell centres on opposite sides
 * throughout a connected piece. No material is deleted. A seam containing
 * a pinned or attached particle is left intact. */
export function splitSoftCells(s: SoftBody, blade: readonly NumericInput[]): SoftCellSplit | null {
  validateMesh(s);
  return openCellSeam(s, partition(s, blade));
}

export function openCellSeam(s: SoftBody, selected: CellSeam): SoftCellSplit | null {
  if (Array.isArray(selected) && !selected.length) return null;
  const { copies, masses, retained, apply } = plan(s, selected);
  if (
    copies.some(
      ([i]) => s.attachments.has(i) || getBodyType(s.world, s.particles[i]!) !== 'dynamic'
    )
  )
    return null;
  const allocate = copies.map(([i, j], k) => prepareParticleCopy(s, i, masses[j]!, retained[k]!));
  const bodies: BodyHandle[] = [],
    colliders: ColliderHandle[] = [];
  for (const create of allocate) {
    const { body, collider } = create();
    bodies.push(body);
    if (collider !== undefined) colliders.push(collider);
  }
  return apply(bodies, colliders);
}

export function restoreCellSeam(
  s: SoftBody,
  selected: CellSeam,
  particles: SoftBody['particles'],
  colliders: SoftBody['colliders'],
  occupied: Set<BodyHandle>
) {
  validateMesh(s);
  const { copies, apply } = plan(s, selected);
  const n = s.particles.length;
  const bodies = particles.slice(n, n + copies.length);
  const shapes = colliders.slice(n, n + copies.length);
  if (bodies.length !== copies.length || shapes.length !== (s.colliders.length ? copies.length : 0))
    throw new RangeError('invalid cell seam binding');
  for (const h of bodies) {
    if (occupied.has(h)) throw new RangeError('duplicate cell seam copy');
    occupied.add(h);
  }
  apply(bodies, shapes);
}
