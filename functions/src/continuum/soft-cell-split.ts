import type { BodyHandle, ColliderHandle, NumericInput } from '@danielsimonjr/physjs-core';
import { getBodyType, getPosition } from '../world/bodies';
import { scalar } from './common';
import type { SoftBody, SoftEdge } from './soft-body';
import { softBlade, softPieces } from './soft-cut';
import { prepareParticleCopy } from './soft-particle-copy';
import { exterior, softPair } from './soft-volume';

/** A whole-cell separation. Particle and edge indices before the cut stay valid. */
export interface SoftCellSplit {
  /** Particles copied onto the negative side, in [source, copy] order. */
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
export const cellSeams = new WeakMap<SoftBody, number[][]>();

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

function plan(s: SoftBody, selected: number[]) {
  if (
    !Array.isArray(selected) ||
    !selected.length ||
    selected.length >= s.cells.length ||
    selected.some(
      (i, k) => !Number.isSafeInteger(i) || !s.cells[i] || (k > 0 && selected[k - 1]! >= i)
    )
  )
    throw new RangeError('invalid separated cell indices');
  const moved = new Set(selected);
  const shares = s.particles.map(() => [0, 0] as [number, number]);
  const links = [new Set<string>(), new Set<string>()] as const;
  for (const [i, c] of s.cells.entries()) {
    const side = moved.has(i) ? 1 : 0;
    for (const [j, id] of c.nodes.entries()) {
      shares[id]![side] += c.restVolume;
      for (let k = 0; k < j; k++) links[side].add(softPair(id, c.nodes[k]!));
    }
  }
  const masses = [...s.masses],
    rest = [...s.rest];
  const duplicates = new Map<number, number>();
  for (const [i, [keep, move]] of shares.entries()) {
    if (!keep || !move) continue;
    const mass = s.masses[i]!;
    masses[i] = scalar('retained mass', mass * (keep / (keep + move)));
    duplicates.set(i, masses.length);
    masses.push(scalar('detached mass', mass - masses[i]!));
    rest.push(s.rest[i]!.slice());
  }
  if (!duplicates.size) throw new RangeError('invalid cell seam');
  const replace = (i: number) => duplicates.get(i) ?? i;
  const cells: number[] = [];
  const nodes = s.cells.map((c, i) => {
    if (!moved.has(i) || !c.nodes.some((j) => duplicates.has(j))) return c.nodes;
    cells.push(i);
    return c.nodes.map(replace);
  });
  const surface = exterior(nodes);
  const edges: SoftEdge[] = [...s.edges];
  const springs: [number, number][] = [];
  const rewired: [number, number, number][] = [];
  for (const [i, e] of s.edges.entries()) {
    const key = softPair(e.a, e.b);
    if (!links[1].has(key)) {
      if (!links[0].has(key)) throw new RangeError('expected only simplex edges');
      continue;
    }
    const a = replace(e.a),
      b = replace(e.b);
    if (links[0].has(key)) {
      springs.push([i, edges.length]);
      edges.push({ ...e, a, b });
    } else if (a !== e.a || b !== e.b) rewired.push([i, a, b]);
  }
  const copies = Array.from(duplicates);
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
    const history = cellSeams.get(s) ?? [];
    history.push(selected.slice());
    cellSeams.set(s, history);
    return { copies, springs, cells, pieces: softPieces(s), topologyVersion: ++s.topologyVersion };
  }
  return { copies, masses, apply };
}

/** Separate an intact triangle or tetrahedron mesh along existing faces.
 * The blade must cross the links between cell centres on opposite sides
 * throughout a connected piece. No material is deleted. A seam containing
 * a pinned or attached particle is left intact. */
export function splitSoftCells(s: SoftBody, blade: readonly NumericInput[]): SoftCellSplit | null {
  validateMesh(s);
  return openCellSeam(s, partition(s, blade));
}

export function openCellSeam(s: SoftBody, selected: number[]): SoftCellSplit | null {
  if (!selected.length) return null;
  const { copies, masses, apply } = plan(s, selected);
  if (
    copies.some(
      ([i]) => s.attachments.has(i) || getBodyType(s.world, s.particles[i]!) !== 'dynamic'
    )
  )
    return null;
  const allocate = copies.map(([i, j]) => prepareParticleCopy(s, i, masses[j]!, masses[i]!));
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
  selected: number[],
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
