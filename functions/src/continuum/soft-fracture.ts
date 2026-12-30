import { svd } from '@danielsimonjr/mathts-functions';
import { dot, sub } from '../collision/vector';
import { getBodyType, getPosition } from '../world/bodies';
import { fields } from './common';
import type { SoftBody } from './soft-body';
import { openCellSeam, validateMesh, type SoftCellSplit } from './soft-cell-split';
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
// not change the crack. Reject degenerate directions under equal stretches.
function direction(s: SoftBody, seed: number) {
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
  if (!(S[0]! > 1 + 1e-8 && S[0]! - S[1]! > 1e-8 * S[0]!)) return;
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

export function tensilePartition(s: SoftBody, seed: number, min: number) {
  if (s.cells.length < 2 * min) return [];
  const axis = direction(s, seed);
  if (!axis) return [];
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
      sectors.length !== 2 ||
      sectors.some((group) => reach(graph, group, (b) => !b.face.includes(pivot), min).size < min)
    )
      continue;

    // Only a cut through the entire section can be transferred as two
    // independent pieces. A path around the crack tip is still material.
    const component = reach(
      graph,
      sectors[0]!,
      ({ face, to }, from) => !face.includes(pivot) || side.get(to) === side.get(from)
    );
    if (!component.has(sectors[1]![0]!)) return [...component].sort((a, b) => a - b);
  }
  return [];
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
  return openCellSeam(s, tensilePartition(s, seed, fractureMinimum(s.world.dims, options)));
}
