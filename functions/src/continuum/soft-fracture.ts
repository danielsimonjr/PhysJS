import { svd } from '@danielsimonjr/mathts-functions';
import { dot, sub, unit } from '../collision/vector';
import { getPosition } from '../world/bodies';
import { fields } from './common';
import type { SoftBody } from './soft-body';
import { openCellSeam, validateMesh, type SoftCellSplit } from './soft-cell-split';
import { softPieces } from './soft-cut';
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

// Reject a plane that would leave multiple disconnected islands on either
// side. Connectivity is through material vertices, as in softPieces.
function connected(s: SoftBody, cells: number[]) {
  const parent = new Map<number, number>();
  function root(i: number) {
    let p = i;
    while (parent.has(p)) p = parent.get(p)!;
    if (p !== i) parent.set(i, p);
    return p;
  }
  const vertices = new Set<number>();
  for (const i of cells) {
    const nodes = s.cells[i]!.nodes;
    const target = root(nodes[0]!);
    for (const node of nodes) {
      vertices.add(node);
      const r = root(node);
      if (r !== target) parent.set(r, target);
    }
  }
  return new Set([...vertices].map(root)).size === 1;
}

export function tensilePartition(s: SoftBody, seed: number, min: number) {
  const seedCell = s.cells[seed]!;
  const part = new Set(softPieces(s).find((g) => g.includes(seedCell.nodes[0]!)));
  const indices = s.cells.flatMap((c, i) => (part.has(c.nodes[0]!) ? [i] : []));
  if (indices.length < 2 * min) return [];
  const axis = direction(s, seed);
  if (!axis) return [];
  const center = (i: number) =>
    Array.from({ length: s.world.dims }, (_, k) => {
      const nodes = s.cells[i]!.nodes;
      return nodes.reduce((sum, j) => sum + s.rest[j]![k]!, 0) / nodes.length;
    });
  const origin = center(seed);
  const candidates: { normal: number[]; point: number[]; alignment: number; distance: number }[] =
    [];
  const faces = new Set<string>();
  for (const i of indices) {
    const { nodes } = s.cells[i]!;
    if (!nodes.some((j) => seedCell.nodes.includes(j))) continue;
    const g = simplex(nodes.map((j) => s.rest[j]!)).gradient;
    for (let k = 0; k < nodes.length; k++) {
      const face = nodes.filter((_, j) => j !== k);
      if (!face.some((j) => seedCell.nodes.includes(j))) continue;
      const key = face.sort((a, b) => a - b).join(',');
      if (!faces.has(key)) {
        faces.add(key);
        continue;
      }
      const normal = unit(g[k]!)!;
      const alignment = Math.abs(dot(normal, axis));
      // Restrict cleavage to faces close to normal to the pulling axis.
      if (alignment < 0.75) continue;
      const point = s.rest[face[0]!]!;
      const distance = Math.abs(dot(normal, sub(origin, point)));
      candidates.push({ normal, point, alignment, distance });
    }
  }
  candidates.sort((a, b) => b.alignment - a.alignment || a.distance - b.distance);
  for (const { normal, point } of candidates) {
    const a: number[] = [],
      b: number[] = [];
    for (const i of indices) (dot(normal, sub(center(i), point)) < 0 ? a : b).push(i);
    if (a.length >= min && b.length >= min && connected(s, a) && connected(s, b)) return a;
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
