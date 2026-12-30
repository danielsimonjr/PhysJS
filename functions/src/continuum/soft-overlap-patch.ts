import { pressureGrid, type PressureSample } from './soft-pressure-grid';
import { add, cross, dot, length, scale, sub, unit } from '../collision/vector';
import type { Polytope, Shell } from './soft-overlap';
import { nearest } from './soft-skin-query';
import type { MovingFacet } from './soft-surface';

// Direct particles have a common construction radius. A surface
// stand-off or an attached collision mesh takes precedence.
export function pressureRadius(f: MovingFacet) {
  if (f.radius || f.mesh?.collider) return f.radius;
  const h = f.s.colliders[f.support[0]!];
  const shape = h === undefined ? undefined : f.s.world.colliders.byHandle.get(h)?.shape;
  return shape?.type === 'circle' || shape?.type === 'sphere' ? shape.radius : 0;
}

/** Signed vertex depth. Use Euclidean distance to the closest segment or
 * triangle outside the other closed surface, not just plane distance. */
export function polytopeDepth(x: number[], other: Polytope) {
  let plane = -Infinity;
  for (const face of other.faces) plane = Math.max(plane, dot(sub(x, face.x[0]!), face.n));
  if (plane <= 0) return -plane;
  let best = Infinity;
  for (const face of other.faces) best = Math.min(best, nearest(face.x, x, face.n).distance);
  return -best;
}

// Length or area fraction where the interpolated depth is positive.
// For a triangle the isolated corner has a similar clipped triangle.
function fraction(d: number[]) {
  const inside = d.filter((x) => x > 0),
    outside = d.filter((x) => x <= 0);
  if (!inside.length) return 0;
  if (!outside.length) return 1;
  if (inside.length === 1) {
    const a = inside[0]!;
    return outside.reduce((product, b) => (product * a) / (a - b), 1);
  }
  const a = -outside[0]!;
  return 1 - inside.reduce((product, b) => (product * a) / (a + b), 1);
}

// A disconnected region has no independent collision surface. Mark
// the penetrating vertices and the other region's supporting features.
// The footprint uses the midpoints between marked and unmarked nodes.
// Only positive intrusion contributes to the bias.
function markRegion(a: Shell, b: Shell, left: Set<number>, right: Set<number>, reach: number) {
  const seen = new Set<number>();
  for (const face of a.faces)
    for (const [j, id] of face.vertices.entries()) {
      if (seen.has(id)) continue;
      seen.add(id);
      const x = face.x[j]!;
      if (polytopeDepth(x, b) + reach <= 0) continue;
      left.add(id);
      let distance = Infinity;
      let owner: readonly number[] = [];
      for (const opposite of b.faces) {
        const d = nearest(opposite.x, x, opposite.n).distance;
        if (d < distance) {
          distance = d;
          owner = opposite.vertices;
        }
      }
      for (const i of owner) right.add(i);
    }
}

function gradients(
  shell: Shell,
  depthAt: (x: number[]) => number,
  skin: number,
  prediction: number,
  marked?: ReadonlySet<number>
) {
  const vertices = new Map<number, PressureSample>();
  for (const face of shell.faces) {
    const ids = face.vertices;
    const points = ids.map((id, i) => {
      let item = vertices.get(id);
      if (!item) {
        item = { position: face.x[i]!, depth: depthAt(face.x[i]!) + skin, g: [0, 0, 0] };
        vertices.set(id, item);
      }
      return item;
    });
    // The prediction band contributes area, without adding closing error.
    const f = marked
      ? fraction(ids.map((id) => (marked.has(id) ? 1 : -1)))
      : fraction(points.map((v) => v.depth + prediction));
    if (!f) continue;
    const [a, b, c] = face.x;
    const edge = sub(b!, a!);
    const share = f * (c ? length(cross(edge, sub(c, a!))) / 6 : length(edge) / 2);
    for (const p of points) p.g = add(p.g, scale(face.n, share));
  }
  return vertices;
}

/** Compute a per-vertex pressure estimate for closed deformable pairs.
 * The measured overlap and centroid still come from exact clipping. */
export function overlapPatch(
  a: Shell,
  b: Shell | ((x: number[]) => number),
  alongNormal: boolean,
  dt: number,
  cap: number,
  split = 1,
  skin = 0,
  prediction = 0
) {
  let left: Set<number> | undefined, right: Set<number> | undefined;
  if (typeof b !== 'function' && a.source.s === b.source.s) {
    left = new Set();
    right = new Set();
    markRegion(a, b, left, right, skin + prediction);
    markRegion(b, a, right, left, skin + prediction);
  }
  const first = gradients(
    a,
    typeof b === 'function' ? b : (x) => polytopeDepth(x, b),
    skin,
    prediction,
    left
  );
  const second =
    typeof b === 'function'
      ? new Map<number, PressureSample>()
      : gradients(b, (x) => polytopeDepth(x, a), skin, prediction, right);
  const whole = estimate(first, second);
  const cells =
    split > 1 && typeof b !== 'function' && whole.direction
      ? pressureGrid(first, second, whole.direction, a.source.s.world.dims, split)
      : [];
  return { ...whole, cells: cells.map((c) => estimate(c.a, c.b, true)) };

  function estimate(
    first: Map<number, PressureSample>,
    second: Map<number, PressureSample>,
    compact = false
  ) {
    let error = 0;
    let axis = [0, 0, 0];
    for (const [vertices, sign] of [
      [first, 1],
      [second, -1],
    ] as const) {
      for (const { g, depth } of vertices.values()) {
        error += Math.max(0, depth) * length(g);
        axis = add(axis, scale(g, sign));
      }
    }
    const direction = unit(axis);
    function distribute(shell: Shell, vertices: ReturnType<typeof gradients>, sign: number) {
      const result = new Map<number, number[]>(),
        skin = shell.source.mesh?.skin;
      function accumulate(id: number, g: number[]) {
        result.set(id, add(result.get(id) ?? [0, 0, 0], g));
      }
      for (const [id, { g }] of vertices) {
        const reaction =
          alongNormal && direction ? scale(direction, sign * length(g)) : scale(g, -1);
        if (skin) {
          const binding = skin.vertices[id]!;
          for (const [i, particle] of binding.particles.entries())
            accumulate(particle, scale(reaction, binding.weights[i]!));
        } else accumulate(id, reaction);
      }
      // A fine grid should still store each vertex once. Bound skins
      // can send several disjoint contributions to one particle.
      const nodes = compact ? [...result.keys()] : shell.source.support;
      return { nodes, gradients: nodes.map((i) => result.get(i) ?? [0, 0, 0]) };
    }
    const left = distribute(a, first, -1);
    const right = typeof b === 'function' ? undefined : distribute(b, second, 1);
    // Four times the reference 30 Hz contact frequency, damping ratio 10.
    // The row compliance and velocity bias share the same implicit spring.
    const theta = 2 * Math.PI * 120 * dt;
    const strength = 1 / (1 + 1 / (theta * (theta + 20)));
    return {
      direction,
      ga: left.gradients,
      nodesA: left.nodes,
      gb: right?.gradients ?? [],
      nodesB: right?.nodes ?? [],
      bias: (error * theta) / (dt * (theta + 20)),
      strength,
      cap,
    };
  }
}
