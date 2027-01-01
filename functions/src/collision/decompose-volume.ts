/** Closed indexed triangle surfaces. Exact partitioning clips only the
 * fragments that reach a cell. A separate scan converts dense meshes into
 * centre-sampled occupancy when a resolution is requested. */
import { boundary, EPS } from './decompose-planar';
import { cross, dot, length, sub } from './vector';

type Point = number[];
type Polygon = Point[];
interface Plane {
  n: Point;
  h: number;
}
interface Fragment extends Plane {
  p: Polygon;
}
interface Triangle extends Fragment {
  min: Point;
  max: Point;
  sign: number;
  links: { triangle: Triangle; factor: number }[];
}

const distance = ({ n, h }: Plane, p: Point) => n[0]! * p[0]! + n[1]! * p[1]! + n[2]! * p[2]! - h;
const along = (a: Point, b: Point, t: number) => a.map((x, k) => x + t * (b[k]! - x));
const near = (a: Point, b: Point) => a.every((x, k) => Math.abs(x - b[k]!) <= EPS);
const triple = (a: Point, b: Point, c: Point) =>
  a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) +
  a[1]! * (b[2]! * c[0]! - b[0]! * c[2]!) +
  a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);

function face(p: Polygon): Triangle {
  const n = cross(sub(p[1]!, p[0]!), sub(p[2]!, p[0]!));
  const r = length(n);
  if (!(r > EPS)) throw new RangeError('degenerate mesh triangle');
  const normal = n.map((x) => x / r);
  return {
    p,
    n: normal,
    h: dot(normal, p[0]!),
    sign: 0,
    links: [],
    min: [0, 1, 2].map((k) => Math.min(...p.map((q) => q[k]!))),
    max: [0, 1, 2].map((k) => Math.max(...p.map((q) => q[k]!))),
  };
}

/** Directed solid angle, summed over a consistently oriented shell. */
function winding(p: Point, faces: Triangle[]) {
  let angle = 0;
  for (const f of faces) {
    const [a, b, c] = f.p.map((v) => {
      const x = v[0]! - p[0]!,
        y = v[1]! - p[1]!,
        z = v[2]! - p[2]!;
      const r = Math.hypot(x, y, z);
      return [x / r, y / r, z / r];
    }) as [Point, Point, Point];
    // 1 + a.b + b.c + c.a for the three unit rays.
    let denominator = 1;
    for (let k = 0; k < 3; k++) denominator += a[k]! * (b[k]! + c[k]!) + b[k]! * c[k]!;
    angle += f.sign * 2 * Math.atan2(triple(a, b, c), denominator);
  }
  const turns = angle / (4 * Math.PI);
  if (!Number.isFinite(turns) || Math.abs(turns - Math.round(turns)) > 1e-5)
    throw new RangeError('ambiguous mesh winding');
  return Math.abs(Math.round(turns)) % 2;
}

function side(a: Point, b: Point, p: Point, n: Point) {
  const edge = b.map((x, k) => x - a[k]!);
  return (
    triple(
      edge,
      p.map((x, k) => x - a[k]!),
      n
    ) / Math.hypot(...edge)
  );
}

/** Clip a segment to the opposite triangle, including coplanar intersections. */
function crosses(a: Point, b: Point, f: Triangle, shared: Point | undefined) {
  const da = distance(f, a),
    db = distance(f, b);
  if (Math.min(da, db) > EPS || Math.max(da, db) < -EPS) return false;
  let lo = 0,
    hi = 1;
  if (Math.abs(da) > EPS || Math.abs(db) > EPS) lo = hi = Math.max(0, Math.min(1, da / (da - db)));
  for (let i = 0; i < 3; i++) {
    const u = f.p[i]!,
      v = f.p[(i + 1) % 3]!;
    const from = side(u, v, a, f.n),
      to = side(u, v, b, f.n);
    if (from < -EPS && to < -EPS) return false;
    if (from < -EPS) lo = Math.max(lo, from / (from - to));
    if (to < -EPS) hi = Math.min(hi, from / (from - to));
    if (lo > hi + EPS) return false;
  }
  return !shared || !near(along(a, b, lo), shared) || !near(along(a, b, hi), shared);
}

function intersects(a: Triangle, b: Triangle) {
  if (a.max.some((x, k) => x + EPS < b.min[k]! || a.min[k]! > b.max[k]! + EPS)) return false;
  const common = a.p.filter((p) => b.p.includes(p));
  if (common.length === 3) return true;
  if (common.length === 2) {
    const v = b.p.find((p) => !common.includes(p))!;
    if (Math.abs(distance(a, v)) > EPS) return false;
    const h = (p: Point) => side(common[0]!, common[1]!, p, a.n);
    return h(v) * h(a.p.find((p) => !common.includes(p))!) > 0;
  }
  const test = (u: Triangle, v: Triangle) =>
    u.p.some((p, k) => crosses(p, u.p[(k + 1) % 3]!, v, common[0]));
  return test(a, b) || test(b, a);
}

/** Welded edges must pair exactly twice and each vertex must have one fan.
 * Determine consistent triangle signs without prescribing input winding.
 * `outer` holds the shells that no other shell encloses, so it omits cavities. */
export function closedMesh(points: Point[], indices: number[]) {
  const faces: Triangle[] = [];
  const edges = new Map<string, { triangle: Triangle; direction: number }[]>();
  const stars = new Map<Point, Triangle[]>();
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3);
    const f = face(ids.map((j) => points[j]!));
    faces.push(f);
    for (let k = 0; k < 3; k++) {
      const u = ids[k]!,
        v = ids[(k + 1) % 3]!;
      const key = u < v ? u + ':' + v : v + ':' + u;
      const pair = edges.get(key) ?? [];
      pair.push({ triangle: f, direction: u < v ? 1 : -1 });
      edges.set(key, pair);
      const p = points[u]!;
      const star = stars.get(p) ?? [];
      star.push(f);
      stars.set(p, star);
    }
  }
  for (const pair of edges.values()) {
    if (pair.length !== 2) throw new RangeError('expected a closed two-manifold triangle mesh');
    const [a, b] = pair;
    const factor = -a!.direction * b!.direction;
    a!.triangle.links.push({ triangle: b!.triangle, factor });
    b!.triangle.links.push({ triangle: a!.triangle, factor });
  }
  for (const [p, star] of stars) {
    const fan = new Set([star[0]!]);
    for (const f of fan)
      for (const { triangle } of f.links) if (triangle.p.includes(p)) fan.add(triangle);
    if (fan.size !== star.length) throw new RangeError('disconnected mesh vertex fan');
  }
  const ordered = [...faces].sort((a, b) => a.min[0]! - b.min[0]!);
  for (let i = 0; i < ordered.length; i++) {
    const a = ordered[i]!;
    for (let j = i + 1; j < ordered.length && ordered[j]!.min[0]! <= a.max[0]! + EPS; j++)
      if (intersects(a, ordered[j]!))
        throw new RangeError('intersecting or overlapping mesh triangles');
  }
  const shells: Triangle[][] = [];
  for (const seed of faces) {
    if (seed.sign) continue;
    seed.sign = 1;
    const shell = [seed];
    for (const f of shell)
      for (const { triangle: t, factor } of f.links) {
        const sign = f.sign * factor;
        if (t.sign && sign !== t.sign) throw new RangeError('non-orientable mesh');
        if (!t.sign) {
          t.sign = sign;
          shell.push(t);
        }
      }
    shells.push(shell);
  }
  let measure = 0;
  const outer = { faces: [] as Triangle[], measure: 0 };
  for (const shell of shells) {
    const p = shell[0]!.p[0]!;
    let depth = 0;
    for (const other of shells) if (other !== shell) depth += winding(p, other);
    const volume =
      Math.abs(shell.reduce((s, f) => s + f.sign * triple(f.p[0]!, f.p[1]!, f.p[2]!), 0)) / 6;
    if (!(volume > EPS)) throw new RangeError('mesh shell has negligible volume');
    measure += (depth % 2 ? -1 : 1) * volume;
    if (!depth) {
      for (const f of shell) outer.faces.push(f);
      outer.measure += volume;
    }
  }
  if (!(measure > EPS)) throw new RangeError('mesh must enclose positive volume');
  return { faces, measure, stars, outer };
}

function clip(p: Polygon, plane: Plane) {
  const back: Polygon = [],
    front: Polygon = [];
  let a = p.at(-1)!,
    da = distance(plane, a);
  for (const b of p) {
    const db = distance(plane, b);
    if ((da < -EPS && db > EPS) || (da > EPS && db < -EPS)) {
      const q = along(a, b, da / (da - db));
      front.push(q);
      back.push(q);
    }
    if (db <= EPS) back.push(b);
    if (db >= -EPS) front.push(b);
    a = b;
    da = db;
  }
  return [back, front] as const;
}

function bounds(max: Point) {
  const faces: Polygon[] = [];
  for (let k = 0; k < 3; k++)
    for (const coordinate of [0, max[k]!]) {
      const x = (k + 1) % 3,
        y = (k + 2) % 3;
      faces.push(
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ].map(([u, v]) => {
          const p = [0, 0, 0];
          p[k] = coordinate;
          p[x] = u! * max[x]!;
          p[y] = v! * max[y]!;
          return p;
        })
      );
    }
  return faces;
}

function unique(p: Polygon) {
  const out: Polygon = [];
  for (const q of p) if (!out.some((v) => near(v, q))) out.push(q);
  return out;
}

interface Cell {
  walls: Polygon[];
  fragments: Fragment[];
}

/** A splitting plane creates two convex children and a shared planar cap.
 * Discard triangles whose plane is already on the boundary of this cell. */
function split({ walls, fragments }: Cell, vertices: Polygon): Cell[] | undefined {
  const plane = fragments.find(
    (f) => vertices.some((p) => distance(f, p) > EPS) && vertices.some((p) => distance(f, p) < -EPS)
  );
  if (!plane) return;
  const children: [Cell, Cell] = [
    { walls: [], fragments: [] },
    { walls: [], fragments: [] },
  ];
  const rim: Polygon = [];
  for (const wall of walls) {
    const halves = clip(wall, plane);
    for (const k of [0, 1] as const) if (halves[k].length >= 3) children[k].walls.push(halves[k]);
    for (const p of halves[0]) if (Math.abs(distance(plane, p)) <= EPS) rim.push(p);
  }
  const axis = plane.n.map(Math.abs).indexOf(Math.max(...plane.n.map(Math.abs)));
  const cap = boundary(unique(rim), (axis + 1) % 3, (axis + 2) % 3);
  if (cap.length < 3) throw new RangeError('degenerate mesh split');
  for (const child of children) child.walls.push(cap);
  for (const f of fragments) {
    if (f.p.every((p) => Math.abs(distance(plane, p)) <= EPS)) continue;
    const halves = clip(f.p, plane);
    for (const k of [0, 1] as const)
      if (halves[k].length >= 3) children[k].fragments.push({ n: f.n, h: f.h, p: halves[k] });
  }
  return children;
}

/** A convex input needs no cuts. Keep only corners, removing redundant
 * vertices from the interior of a triangulated planar face or a straight edge.
 * Raise `tolerance` to accept the rounding of single-precision vertices. */
export function convexCorners(
  mesh: Pick<ReturnType<typeof closedMesh>, 'faces' | 'stars'>,
  tolerance = EPS
) {
  const vertices = [...mesh.stars.keys()];
  for (const plane of mesh.faces) {
    if (
      vertices.some((p) => distance(plane, p) > tolerance) &&
      vertices.some((p) => distance(plane, p) < -tolerance)
    )
      return;
  }
  return vertices.filter((p) => {
    const faces = mesh.stars.get(p)!;
    const a = faces[0]!.n;
    const b = faces.find((f) => length(cross(a, f.n)) > tolerance);
    return b && faces.some((f) => Math.abs(triple(a, b.n, f.n)) > tolerance);
  });
}

/** A convex cell without an interior fragment lies entirely inside or outside.
 * Parity handles disjoint components and cavities with arbitrary winding. */
export function partitionMesh(mesh: ReturnType<typeof closedMesh>, max: Point, limit: number) {
  const corners = convexCorners(mesh);
  if (corners) return { parts: [corners], measure: mesh.measure };
  const parts: Polygon[] = [];
  const stack: Cell[] = [{ walls: bounds(max), fragments: mesh.faces }];
  let visited = 0;
  while (stack.length) {
    if (++visited > 65536)
      throw new RangeError('mesh partition is too complex, supply a voxel resolution');
    const cell = stack.pop()!;
    const vertices = unique(cell.walls.flat());
    const children = split(cell, vertices);
    if (children) stack.push(...children);
    else {
      const center = [0, 1, 2].map(
        (k) => vertices.reduce((s, p) => s + p[k]!, 0) / vertices.length
      );
      if (!winding(center, mesh.faces)) continue;
      parts.push(vertices);
      if (parts.length > limit) throw new RangeError('maxConvexHulls exceeded');
    }
  }
  return { parts, measure: mesh.measure };
}

/** First cell whose centre is on or after a crossing. Matching this rule
 * at both ends gives ownership of a shared edge to exactly one triangle. */
const first = (coordinate: number, width: number) => Math.ceil(coordinate / width - 0.5 - EPS);

interface Block {
  min: Point;
  max: Point;
}
/** Sample X runs one Z layer at a time. Merge equal runs through consecutive
 * Y rows, then merge equal rectangles through Z. No dense 3D array. */
export function sampleMesh(
  mesh: Pick<ReturnType<typeof closedMesh>, 'faces'>,
  max: Point,
  resolution: number,
  limit: number
) {
  const counts = max.map((x) => Math.max(1, Math.ceil(x * resolution - EPS)));
  const widths = max.map((x, k) => x / counts[k]!);
  const [dx, dy, dz] = widths as [number, number, number];
  const blocks: Block[] = [];
  let previousLayer = new Map<string, Block>();
  for (let k = 0; k < counts[2]!; k++) {
    const z = (k + 0.5) * dz;
    const rows = Array.from({ length: counts[1]! }, () => [] as number[]);
    for (const { p, h, n } of mesh.faces) {
      if (Math.abs(n[0]!) < EPS) continue;
      const ys: number[] = [];
      for (let i = 0; i < 3; i++) {
        const a = p[i]!,
          b = p[(i + 1) % 3]!;
        if (a[2]! > z !== b[2]! > z)
          ys.push(a[1]! + ((z - a[2]!) * (b[1]! - a[1]!)) / (b[2]! - a[2]!));
      }
      if (!ys.length) continue;
      const from = first(Math.min(...ys), dy),
        to = first(Math.max(...ys), dy);
      for (let j = from; j < to; j++) {
        const y = (j + 0.5) * dy;
        rows[j]!.push((h - y * n[1]! - z * n[2]!) / n[0]!);
      }
    }
    const layer: Block[] = [];
    let previousRow = new Map<string, Block>();
    for (const [j, xs] of rows.entries()) {
      if (xs.length % 2) throw new RangeError('ambiguous voxel section, change the resolution');
      xs.sort((a, b) => a - b);
      const current = new Map<string, Block>();
      for (let i = 0; i < xs.length; i += 2) {
        const lo = Math.max(0, first(xs[i]!, dx)),
          hi = Math.min(counts[0]!, first(xs[i + 1]!, dx));
        if (lo >= hi) continue;
        const key = lo + ':' + hi;
        let run = previousRow.get(key);
        if (!run) {
          run = { min: [lo, j, k], max: [hi, j + 1, k + 1] };
          layer.push(run);
        } else run.max[1] = j + 1;
        current.set(key, run);
      }
      previousRow = current;
    }
    const current = new Map<string, Block>();
    for (const rect of layer) {
      const key = [rect.min[0], rect.min[1], rect.max[0], rect.max[1]].join(':');
      const block = previousLayer.get(key);
      if (block) block.max[2] = k + 1;
      else blocks.push(rect);
      if (blocks.length > limit) throw new RangeError('maxConvexHulls exceeded, reduce resolution');
      current.set(key, block ?? rect);
    }
    previousLayer = current;
  }
  if (!blocks.length) throw new RangeError('no occupied voxel centres, increase resolution');
  return { blocks, widths };
}
