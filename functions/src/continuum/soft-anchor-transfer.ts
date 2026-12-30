import {
  quaternionConjugate,
  quaternionRotate,
  quaternionMultiply,
  quaternionNormalize,
} from '@danielsimonjr/mathts-functions';
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { nearest } from './soft-skin-query';
import { facetNormal } from './soft-skin';
import { add, sub, dot, unit, length, scale } from '../collision/vector';
import type { SoftCluster } from './soft-cluster';
import { selectionFrame } from './soft-cluster-frame';
import { fields } from './common';

export interface AnchorTransfer {
  readonly id: string;
  readonly anchor: readonly number[];
  /** Map old local directions into the material frame of the selected fragment. */
  readonly basis?: readonly number[];
}

export interface SelectionPiece {
  readonly id: string;
  readonly members: number[];
}

// Use the current post-tear mass on both sides of a cut. An original
// particle and its copies account for the entire pre-tear particle.
function frame({ body, frame: mode }: SoftCluster, particles: number[]) {
  const mass = particles.reduce((sum, i) => sum + body.masses[i]!, 0);
  const origin = Array.from({ length: body.world.dims }, (_, k) =>
    particles.reduce((sum, i) => sum + body.rest[i]![k]! * (body.masses[i]! / mass), 0)
  );
  return selectionFrame({ body, particles, mass, origin, ...(mode && { frame: mode }) });
}

const triple = (a: readonly number[]) => [a[0]!, a[1]!, a[2] ?? 0];

function materialDistance({ body }: SoftCluster, members: number[], point: number[]) {
  const contains = new Set(members);
  const rest = (i: number) => triple(body.rest[i]!);
  let best = Infinity;
  function face(x: number[][]) {
    const normal = unit(facetNormal(x, []));
    if (normal) best = Math.min(best, nearest(x, point, normal).distance);
    return normal;
  }
  if (body.cells.length) {
    for (const cell of body.cells) {
      if (!cell.active || !cell.nodes.every((i) => contains.has(i))) continue;
      const x = cell.nodes.map(rest);
      if (x.length === 3) face(x);
      else {
        let inside = true;
        for (const [i, v] of x.entries()) {
          const corners = x.filter((_, j) => j !== i);
          const normal = face(corners);
          if (
            !normal ||
            dot(normal, sub(v, corners[0]!)) * dot(normal, sub(point, corners[0]!)) < 0
          )
            inside = false;
        }
        if (inside) return 0;
      }
    }
  } else if (body.surface.some((f) => f.length === 3)) {
    for (const f of body.surface)
      if (f.length === 3 && f.every((i) => contains.has(i))) face(f.map(rest));
  } else {
    for (const { active, bend, a, b } of body.edges) {
      if (!active || bend || !contains.has(a) || !contains.has(b)) continue;
      const start = rest(a),
        edge = sub(rest(b), start),
        delta = sub(point, start);
      const t = Math.max(0, Math.min(1, dot(delta, edge) / dot(edge, edge)));
      best = Math.min(best, length(sub(delta, scale(edge, t))));
    }
  }
  // No full-dimensional element belongs to a sparse selection.
  if (best === Infinity)
    for (const i of members) best = Math.min(best, length(sub(rest(i), point)));
  return best;
}

/** Pick an endpoint in material space, then preserve its current world position. */
export function transferAnchor(
  old: SoftCluster,
  local: NumericInput | undefined,
  pieces: SelectionPiece[],
  saved?: AnchorTransfer,
  withBasis = false
): AnchorTransfer | null {
  const { body, origin } = old;
  const offset = Array.from(local ?? new Array<number>(body.world.dims).fill(0));
  const pointRest = add(triple(origin), triple(offset));
  let closest = Infinity;
  let selected = pieces[0]!;
  for (const piece of pieces) {
    const distance = materialDistance(old, piece.members, pointRest);
    if (distance < closest || (distance === closest && piece.members[0]! < selected.members[0]!)) {
      closest = distance;
      selected = piece;
    }
  }
  const id = selected.id;
  // Current particle positions on restore may be many steps past the split.
  // Recompute the assignment from rest data, validate the recorded local offset.
  if (saved !== undefined) {
    fields('transferred anchor', saved, withBasis ? ['id', 'anchor', 'basis'] : ['id', 'anchor']);
    const q = saved.basis;
    if (
      withBasis &&
      (!Array.isArray(q) ||
        q.length !== 4 ||
        !q.every(Number.isFinite) ||
        Math.abs(Math.hypot(...q) - 1) > 1e-10 ||
        (body.world.dims === 2 && (q[1] !== 0 || q[2] !== 0)))
    )
      throw new RangeError('invalid transferred basis');
    if (
      saved.id !== id ||
      !Array.isArray(saved.anchor) ||
      saved.anchor.length !== body.world.dims ||
      !saved.anchor.every(Number.isFinite)
    )
      throw new RangeError('invalid transferred anchor');
    return saved;
  }
  const before = frame(
    old,
    pieces.flatMap((p) => p.members).sort((a, b) => a - b)
  );
  const after = frame(old, selected.members);
  if (!before.rotation || !after.rotation) return null;
  const point = add(
    before.position,
    quaternionRotate(before.rotation, [offset[0]!, offset[1]!, offset[2] ?? 0])
  );
  const anchor = quaternionRotate(
    quaternionConjugate(after.rotation),
    sub(point, after.position)
  ).slice(0, body.world.dims);
  if (!withBasis) return { id, anchor };
  const basis = quaternionNormalize(
    quaternionMultiply(quaternionConjugate(after.rotation), before.rotation)
  );
  return { id, anchor, basis };
}
