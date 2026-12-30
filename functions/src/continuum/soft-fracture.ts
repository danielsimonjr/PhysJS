import { tearDamage } from './soft-damage';
import { svd } from '@danielsimonjr/mathts-functions';
import { dot, sub } from '../collision/vector';
import { getBodyType, getPosition } from '../world/bodies';
import { fields } from './common';
import type { SoftBody } from './soft-body';
import { openCellSeam, validateMesh, type CellSeam, type SoftCellSplit } from './soft-cell-split';
import { simplex } from './soft-volume';

export interface SoftFractureOptions {
  /** Minimum cells per resulting fragment. Default three triangles or six tetrahedra. */
  readonly minPiece?: number;
}

export function fractureMinimum(dims: number, options: SoftFractureOptions) {
  fields('fracture', options, ['minPiece']);
  const minimum = options.minPiece === undefined ? (dims === 2 ? 3 : 6) : options.minPiece;
  if (!Number.isSafeInteger(minimum) || minimum < 1)
    throw new RangeError('invalid minimum fragment size');
  return minimum;
}

// The right singular vector is a direction in the reference configuration.
// Use rest geometry throughout the search so superposed rigid rotations do
// not change the crack. Natural tears require a unique tensile direction.
function direction(s: SoftBody, seed: number, requested: boolean) {
  const cell = s.cells[seed]!;
  const x = cell.nodes.map((i) => getPosition(s.world, s.particles[i]!));
  const rest = cell.nodes.map((i) => s.rest[i]!);
  const { value, gradient } = simplex(rest);
  const d = s.world.dims;
  const axes = Array.from({ length: d }, (_, i) => i);
  const F = axes.map((i) =>
    axes.map((j) => x.reduce((v, p, k) => v + (p[i]! - x[0]![i]!) * gradient[k]![j]!, 0) / value)
  );
  const { S, V } = svd(F) as { S: number[]; V: number[][] };
  if (!requested && !(S[0]! > 1 + 1e-8 && S[0]! - S[1]! > 1e-8 * S[0]!)) return;
  // Explicit tear requests can open even an unloaded cell. Resolve a
  // repeated principal value in material coordinates, independent of the
  // arbitrary singular basis. For an isotropic stretch this selects Y/Z.
  const tolerance = 1e-8 * Math.max(1, S[0]!);
  if (requested && S[0]! - S[1]! <= tolerance) {
    const top = axes.filter((i) => S[0]! - S[i]! <= tolerance);
    if (top.length === d) return axes.map((i) => (i === d - 1 ? 1 : 0));
    for (let k = d - 1; k >= 0; k--) {
      const projection = V.map((row) => top.reduce((x, i) => x + row[i]! * V[k]![i]!, 0));
      const size = Math.hypot(...projection);
      if (size > 1e-8) return projection.map((v) => v / size);
    }
  }
  return V.map((row) => row[0]!);
}

// Build the dual graph once for this topology. A bond records its complete
// shared facet, so a crack can block only the bonds touching its pivot.
interface Bond {
  to: number;
  face: number[];
}
function dual(s: SoftBody) {
  const adjacency: Bond[][] = s.cells.map(() => []);
  const faces = new Map<string, number[]>();
  s.cells.forEach(({ nodes }, i) => {
    for (const node of nodes) {
      const face = nodes.filter((j) => j !== node).sort((a, b) => a - b);
      const key = face.join(',');
      const adjacent = faces.get(key) ?? [];
      for (const other of adjacent) {
        adjacency[i]!.push({ to: other, face });
        adjacency[other]!.push({ to: i, face });
      }
      adjacent.push(i);
      faces.set(key, adjacent);
    }
  });
  return adjacency;
}

function reach(
  graph: Bond[][],
  start: number[],
  canVisit: (bond: Bond, from: number) => boolean,
  limit = Infinity
) {
  const reached = new Set(start);
  for (const from of reached) {
    if (reached.size >= limit) break;
    for (const bond of graph[from]!)
      if (!reached.has(bond.to) && canVisit(bond, from)) reached.add(bond.to);
  }
  return reached;
}

export function tensilePartition(
  s: SoftBody,
  seed: number,
  min: number,
  primaryOnly = false,
  requested = false
): CellSeam {
  if (s.cells.length < min) return [];
  const axis = direction(s, seed, requested);
  if (!axis) return [];
  // Singular vectors are unsigned. Give the largest component a positive
  // sign so a queued split keeps the same side after a rigid rotation.
  if (primaryOnly && axis.reduce((a, b) => (Math.abs(a) >= Math.abs(b) ? a : b)) < 0)
    for (let k = 0; k < axis.length; k++) axis[k] = -axis[k]!;
  const graph = dual(s);
  const vertices = s.cells[seed]!.nodes;
  const project = (v: number) => dot(axis, sub(s.rest[v]!, s.rest[vertices[0]!]!));
  const centroid = vertices.reduce((sum, v) => sum + project(v), 0) / vertices.length;
  const distance = (v: number) => Math.abs(project(v) - centroid);
  const pivots = [...vertices].sort((a, b) => distance(a) - distance(b) || a - b);
  for (const pivot of pivots) {
    if (s.attachments.has(pivot) || getBodyType(s.world, s.particles[pivot]!) !== 'dynamic')
      continue;
    const side = new Map<number, boolean>();
    s.cells.forEach(({ nodes }, i) => {
      if (nodes.includes(pivot)) {
        const delta = nodes.reduce((sum, v) => sum + dot(axis, sub(s.rest[v]!, s.rest[pivot]!)), 0);
        side.set(i, delta > 0);
      }
    });
    if (new Set(side.values()).size < 2) continue;

    // Measure the material backing each connected sector independently.
    // Traversing the splitting vertex here would count the other side.
    const sectors: number[][] = [];
    const assigned = new Set<number>();
    for (const i of side.keys()) {
      if (assigned.has(i)) continue;
      const sector = reach(graph, [i], (b) => side.get(b.to) === side.get(i));
      for (const j of sector) assigned.add(j);
      sectors.push([...sector]);
    }
    if (
      sectors.some((group) => reach(graph, group, (b) => !b.face.includes(pivot), min).size < min)
    )
      continue;

    // Duplicate a material vertex only if opening these facets separates
    // its incident cells. Vertices around an interior tip can still have
    // a connected path around the end of the crack.
    const cut = (b: Bond, from: number) =>
      b.face.includes(pivot) && side.get(from) !== side.get(b.to);
    const affected = new Set<number>([pivot]);
    for (const i of side.keys())
      for (const bond of graph[i]!) if (cut(bond, i)) for (const v of bond.face) affected.add(v);

    const moves = sectorCopies(
      s,
      graph,
      primaryOnly ? [pivot] : affected,
      cut,
      primaryOnly ? side : undefined
    );
    if (moves.length) return { moves };
  }
  return [];
}

function sectorCopies(
  s: SoftBody,
  graph: Bond[][],
  vertices: Iterable<number>,
  cut: (bond: Bond, from: number) => boolean,
  side?: ReadonlyMap<number, boolean>
) {
  const moves: [number, number[]][] = [];
  const incident = s.particles.map(() => [] as number[]);
  s.cells.forEach((c, i) => {
    for (const v of c.nodes) incident[v]!.push(i);
  });
  for (const v of vertices) {
    if (s.attachments.has(v) || getBodyType(s.world, s.particles[v]!) !== 'dynamic') continue;
    const seen = new Set<number>();
    // The initiating vertex stays with the nonpositive fan. Released
    // neighbours have no cut plane and retain their first incident cell.
    const fan = incident[v]!;
    if (side) fan.sort((a, b) => Number(side.get(a)) - Number(side.get(b)) || a - b);
    for (const i of fan) {
      if (seen.has(i)) continue;
      const group = reach(graph, [i], (b, from) => b.face.includes(v) && !cut(b, from));
      if (seen.size) moves.push([v, [...group].sort((a, b) => a - b)]);
      for (const k of group) seen.add(k);
    }
  }
  return moves;
}

// Simultaneous requests open all initiating vertices before releasing
// neighboring vertices that still join otherwise disconnected sectors.
// Releasing them early can push the next crack one facet too far.
export function tensileBatch(
  s: SoftBody,
  seeds: number[],
  minimum: number,
  marks: readonly number[]
) {
  const requests = new Set(marks);
  const pivots = new Set<number>();
  const events: (SoftCellSplit & { seed: number })[] = [];
  for (const seed of seeds) {
    const split = openTensileSeam(
      s,
      seed,
      tensilePartition(s, seed, minimum, true, requests.has(seed))
    );
    if (!split) continue;
    for (const [source, copy] of split.copies) {
      pivots.add(source);
      pivots.add(copy);
    }
    events.push({ seed, ...split });
  }
  const last = events.at(-1);
  if (!last) return events;
  const near = new Set(s.cells.flatMap((c) => (c.nodes.some((v) => pivots.has(v)) ? c.nodes : [])));
  const moves = sectorCopies(
    s,
    dual(s),
    [...near].sort((a, b) => a - b),
    () => false
  );
  if (moves.length) {
    const tail = openCellSeam(s, { moves })!;
    events[events.length - 1] = {
      seed: last.seed,
      ...tail,
      copies: [...last.copies, ...tail.copies],
      springs: [...last.springs, ...tail.springs],
      cells: [...new Set([...last.cells, ...tail.cells])].sort((a, b) => a - b),
    };
  }
  return events;
}

export function openTensileSeam(s: SoftBody, seed: number, selection: CellSeam) {
  const nodes = s.cells[seed]!.nodes;
  const split = openCellSeam(s, selection);
  if (split) tearDamage(s, nodes, split.copies);
  return split;
}

/** Request one tensile fracture at an intact simplex between steps. A
 * missing tensile direction or feasible shared face leaves the mesh intact.
 * Unlike a blade cut, the deformed seed determines the plane. */
export function fractureSoftCell(
  s: SoftBody,
  seed: number,
  options: SoftFractureOptions = {}
): SoftCellSplit | null {
  validateMesh(s);
  if (!Number.isSafeInteger(seed) || !s.cells[seed]) throw new RangeError('invalid fracture cell');
  return openTensileSeam(
    s,
    seed,
    tensilePartition(s, seed, fractureMinimum(s.world.dims, options))
  );
}
