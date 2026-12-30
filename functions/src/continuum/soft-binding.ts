/** Rest-space point location, element support and surface subdivision. */
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { readValue } from '../world/validate';
import { scalar, fields } from './common';
import type { SoftBody } from './soft-body';
import { simplex } from './soft-volume';
import { cross, sub } from '../collision/vector';

/** Settings that bind a surface mesh to a soft body. */
export interface SoftSkinOptions {
  /** Flat world coordinates in the undeformed configuration. */
  readonly vertices: NumericInput;
  /** Pairs of vertex IDs in 2D or triples in 3D. */
  readonly indices: NumericInput;
  /** Cell embedding by default. Nearest matches a particle within tolerance. */
  readonly mode?: 'cells' | 'nearest';
  /** Preserve Float32 coordinate rounding tolerance through portable array formats. */
  readonly precision?: 'float32';
  /** Absolute matching distance in metres for nearest binding. */
  readonly tolerance?: number;
}

/** Settings for a direct skin binding. */
export interface DirectSkinOptions {
  readonly mode: 'direct';
  /** One particle index per skin vertex. */
  readonly particles: NumericInput;
  readonly indices: NumericInput;
}

// A particle on a common face may have zero influence from the opposite
// node. Preserve the original host even when those zero weights are omitted.
export const cellHost = new WeakMap<
  Binding,
  {
    cell: number;
    corners: number[];
  }
>();
interface Binding {
  readonly particles: readonly number[];
  readonly weights: readonly number[];
}

/** Every host patch needs at least one surviving support. A shared facet can have two. */
interface Element {
  readonly vertices: readonly number[];
  readonly support: string | readonly (readonly number[])[];
  /** Structural edges supporting a direct cluster panel away from the boundary. */
  readonly links?: readonly number[];
}

/** Surface mesh binding for a deformable body. */
export interface SoftSkin {
  readonly body: SoftBody;
  readonly vertices: readonly Binding[];
  readonly elements: readonly Element[];
}

// The stepper can verify provenance before applying any forces without rescanning a
// large immutable index buffer or accepting an unvalidated structural lookalike.
const meshes = new WeakSet<SoftSkin>();
export function register(skin: SoftSkin) {
  meshes.add(skin);
  return skin;
}

/** Check whether a mesh binding exists for the skin. */
export function boundSkin(skin: SoftSkin) {
  return meshes.has(skin);
}

/** Build an order-independent key from the face indices. */
export function faceKey(ids: readonly number[]) {
  return [...ids].sort((a, b) => a - b).join(',');
}

function indices(name: string, input: NumericInput, n: number) {
  if (!input.length) throw new RangeError('empty ' + name);
  const values = readValue(name, input, { components: input.length, rule: 'finite' });
  if (values.some((v) => !Number.isInteger(v) || v < 0 || v >= n))
    throw new RangeError('invalid ' + name);
  return values;
}

function at(p: readonly number[][], ids: readonly number[]) {
  return ids.map((i) => p[i]!);
}

interface Host {
  id: number;
  origin: number[];
  derivatives: number[][];
  nodes: readonly number[];
  lo: number[];
  hi: number[];
}
interface Bounds {
  lo: number[];
  hi: number[];
}
interface Tree extends Bounds {
  cells?: Host[];
  children?: Tree[];
}

function bounds(x: number[][]): Bounds {
  const lo = [...x[0]!],
    hi = [...lo];
  for (const p of x)
    for (let i = 0; i < p.length; i++) {
      lo[i] = Math.min(lo[i]!, p[i]!);
      hi[i] = Math.max(hi[i]!, p[i]!);
    }
  return { lo, hi };
}

// Median split along the longest axis. Only the bind operation needs the rest-space tree.
function tree(cells: Host[]): Tree {
  const box = bounds(cells.flatMap((c) => [c.lo, c.hi]));
  if (cells.length <= 8) return { ...box, cells };
  const span = box.lo.map((x, i) => box.hi[i]! - x);
  const axis = span.indexOf(Math.max(...span));
  cells.sort((a, b) => a.lo[axis]! - b.lo[axis]! + (a.hi[axis]! - b.hi[axis]!));
  const mid = cells.length >> 1;
  return { ...box, children: [tree(cells.slice(0, mid)), tree(cells.slice(mid))] };
}

function candidates(root: Tree, box: Bounds) {
  const hits: Host[] = [];
  const overlaps = (b: Bounds) => b.lo.every((x, k) => x <= box.hi[k]! && b.hi[k]! >= box.lo[k]!);
  function visit(t: Tree) {
    if (!overlaps(t)) return;
    if (t.cells)
      for (const cell of t.cells) {
        if (overlaps(cell)) hits.push(cell);
      }
    else t.children!.forEach(visit);
  }
  visit(root);
  return hits.sort((a, b) => a.id - b.id);
}

// Dimensionless tolerance on simplex coordinates, including shared material faces.
const eps = 1e-10;
function hosts(s: SoftBody, members?: ReadonlySet<number>) {
  const cells: Host[] = [];
  for (const [id, c] of s.cells.entries()) {
    if (!c.active || (members && !c.nodes.every((i) => members.has(i)))) continue;
    const x = at(s.rest, c.nodes);
    const { value, gradient } = simplex(x);
    const derivatives = gradient.slice(1).map((g) => g.map((y) => y / value));
    if (derivatives.some((d) => d.some((y) => !Number.isFinite(y))))
      throw new RangeError('ill-conditioned soft cell');
    const { lo, hi } = bounds(x);
    for (let i = 0; i < lo.length; i++) {
      const pad = eps * (hi[i]! - lo[i]!);
      lo[i]! -= pad;
      hi[i]! += pad;
    }
    cells.push({ id, origin: x[0]!, derivatives, nodes: c.nodes, lo, hi });
  }
  if (!cells.length) throw new RangeError('cell binding requires active cells');
  return tree(cells);
}

function barycentric(c: Host, p: number[]) {
  const b = c.derivatives.map((g) => g.reduce((v, a, k) => v + a * (p[k]! - c.origin[k]!), 0));
  return [1 - b.reduce((u, v) => u + v, 0), ...b];
}

function embed(root: Tree, p: number[], float32: boolean, origin?: readonly number[]): Binding {
  // A Float32 graphics buffer can round exterior coordinates just past a
  // material boundary. Try exact containment first, then propagate the
  // coordinate rounding intervals through the affine cell basis.
  // Float32 rounding happened in the input frame, before adding the
  // cluster origin. A zero world coordinate can have a nonzero error.
  const error = p.map((x, k) =>
    float32 ? Math.max(2 ** -150, Math.abs(x - (origin?.[k] ?? 0)) * 2 ** -24) : 0
  );
  const box = { lo: p.map((x, k) => x - error[k]!), hi: p.map((x, k) => x + error[k]!) };
  let fallback: Binding | undefined;
  for (const c of candidates(root, box)) {
    const b = barycentric(c, p);
    const strict = b.every((x) => x >= -eps && x <= 1 + eps);
    if (!strict) {
      if (!float32 || fallback) continue;
      const radius = c.derivatives.map((g) =>
        g.reduce((sum, z, j) => sum + Math.abs(z) * error[j]!, 0)
      );
      radius.unshift(radius.reduce((sum, z) => sum + z, 0));
      if (!b.every((x, i) => x >= -eps - radius[i]! && x <= 1 + eps + radius[i]!)) continue;
    }
    const particles: number[] = [],
      weights: number[] = [];
    for (const [k, w] of b.entries())
      if (w > eps) {
        particles.push(c.nodes[k]!);
        weights.push(w);
      }
    const sum = weights.reduce((a, b) => a + b, 0);
    const binding = { particles, weights: weights.map((w) => w / sum) };
    cellHost.set(binding, { cell: c.id, corners: particles.map((i) => c.nodes.indexOf(i)) });
    if (strict) return binding;
    fallback = binding;
  }
  if (fallback) return fallback;
  throw new RangeError('skin vertex outside active cells');
}

// Clip the segment or triangle in its own unit parameter domain. A skin
// element may span a deleted cell even when none of its vertices lies in it.
function coverage(b: number[][]) {
  const d = b.length;
  if (d === 2) {
    let start = 0,
      end = 1;
    for (let i = 0; i < 3; i++) {
      const a = b[0]![i]!,
        c = b[1]![i]!;
      if (a < 0 && c < 0) return 0;
      if (a < 0) start = Math.max(start, a / (a - c));
      if (c < 0) end = Math.min(end, a / (a - c));
    }
    return Math.max(0, end - start);
  }
  let polygon = [
    [0, 0],
    [1, 0],
    [0, 1],
  ];
  for (let i = 0; i < 4; i++) {
    const a = b[0]![i]!,
      u = b[1]![i]! - a,
      v = b[2]![i]! - a;
    const distance = (p: number[]) => a + p[0]! * u + p[1]! * v;
    const clipped: number[][] = [];
    for (let j = 0; j < polygon.length; j++) {
      const p = polygon[j]!,
        q = polygon[(j + 1) % polygon.length]!;
      const dp = distance(p),
        dq = distance(q);
      const inP = dp >= 0,
        inQ = dq >= 0;
      if (inP) clipped.push(p);
      if (inP !== inQ) clipped.push(p.map((x, k) => x + (q[k]! - x) * (dp / (dp - dq))));
    }
    if (clipped.length < 3) return 0;
    polygon = clipped;
  }
  return Math.abs(
    polygon.reduce((sum, p, i) => {
      const q = polygon[(i + 1) % polygon.length]!;
      return sum + p[0]! * q[1]! - p[1]! * q[0]!;
    }, 0)
  );
}

function support(root: Tree, p: number[][]) {
  const patches = new Map<string, number[]>();
  let covered = 0;
  for (const c of candidates(root, bounds(p))) {
    const b = p.map((x) => barycentric(c, x).map((y) => (Math.abs(y) < eps ? 0 : y)));
    const fraction = coverage(b);
    if (fraction <= Number.EPSILON * 64) continue;
    // Adjacent simplices supply the same patch on their common face.
    const face = c.nodes.findIndex((_, i) => b.every((v) => v[i] === 0));
    const key = face === -1 ? 'cell' + c.id : faceKey(c.nodes.filter((_, k) => k !== face));
    const patch = patches.get(key);
    if (patch) patch.push(c.id);
    else {
      patches.set(key, [c.id]);
      covered += fraction;
    }
  }
  if (Math.abs(covered - 1) > 1e-8) throw new RangeError('skin element lacks unique host coverage');
  return [...patches.values()];
}

function direct(particle: number): Binding {
  return { particles: [particle], weights: [1] };
}

/** Bind a mesh once in rest coordinates. The mesh stores no world-space vertex cache. */
export function bindSoftSkin(
  body: SoftBody,
  options: SoftSkinOptions | DirectSkinOptions
): SoftSkin {
  return bindSelectedSkin(body, options);
}

/** Cluster-local bindings see only the selected particles and wholly owned cells. */
export function bindSelectedSkin(
  body: SoftBody,
  options: SoftSkinOptions | DirectSkinOptions,
  cluster?: { members: ReadonlySet<number>; origin: readonly number[] }
): SoftSkin {
  const d = body.world.dims;
  const mode = options.mode ?? 'cells';
  fields(
    'skin',
    options,
    mode === 'direct'
      ? ['mode', 'particles', 'indices']
      : mode === 'nearest'
        ? ['mode', 'vertices', 'indices', 'tolerance']
        : ['mode', 'vertices', 'indices', 'precision']
  );
  if (mode !== 'cells' && mode !== 'direct' && mode !== 'nearest')
    throw new RangeError('unknown skin binding');
  const root =
    (!cluster && body.cells.length) || mode === 'cells' ? hosts(body, cluster?.members) : undefined;
  let vertices: Binding[], p: number[][];
  if (options.mode === 'direct') {
    const ids = indices('skin particles', options.particles, body.particles.length);
    if (cluster && ids.some((i) => !cluster.members.has(i)))
      throw new RangeError('skin particle outside cluster');
    vertices = ids.map(direct);
    p = at(body.rest, ids);
  } else {
    const data = readValue('skin vertices', options.vertices, {
      components: options.vertices.length,
      rule: 'finite',
    });
    if (!data.length || data.length % d) throw new RangeError('invalid skin vertex length');
    p = Array.from({ length: data.length / d }, (_, i) => data.slice(d * i, d * (i + 1)));
    if (cluster) p = p.map((x) => x.map((v, k) => v + cluster.origin[k]!));
    if (mode === 'cells') {
      if (options.precision !== undefined && options.precision !== 'float32')
        throw new RangeError('invalid skin vertex precision');
      const f32 = options.vertices instanceof Float32Array || options.precision === 'float32';
      vertices = p.map((x) => embed(root!, x, f32, cluster?.origin));
      // Use the actual embedded positions when establishing host coverage.
      p = vertices.map(({ particles, weights }) => {
        const base = body.rest[particles[0]!]!;
        return base.map(
          (x, k) =>
            x + particles.reduce((sum, id, i) => sum + weights[i]! * (body.rest[id]![k]! - x), 0)
        );
      });
    } else {
      const tolerance = scalar('tolerance', options.tolerance ?? 1e-6, 'nonNegative');
      vertices = p.map((x) => {
        let best = Infinity,
          index = -1;
        body.rest.forEach((q, i) => {
          if (cluster && !cluster.members.has(i)) return;
          const dist = Math.hypot(...q.map((a, k) => a - x[k]!));
          if (dist < best) {
            best = dist;
            index = i;
          }
        });
        if (best > tolerance) throw new RangeError('no particle within skin tolerance');
        return direct(index);
      });
      p = vertices.map((v) => body.rest[v.particles[0]!]!);
    }
  }
  const elements: Element[] = [];
  const ids = indices('skin indices', options.indices, vertices.length);
  if (ids.length % d) throw new RangeError('incomplete skin element');
  const faces = new Set(body.surface.map(faceKey));
  // A direct cluster mesh can fill gaps in an edge lattice or even be
  // independent of the structural mesh. Existing facet and spring cuts
  // still invalidate the corresponding contact features.
  const links = new Map<string, number>();
  if (cluster && !root)
    for (const [id, e] of body.edges.entries()) if (!e.bend) links.set(faceKey([e.a, e.b]), id);
  function directSupport(face: number[]) {
    const nodes = face.map((j) => vertices[j]!.particles[0]!);
    const key = faceKey(nodes);
    if (faces.has(key)) return { support: key };
    if (!cluster) throw new RangeError('missing direct surface element');
    const ids: number[] = [];
    for (let j = 0; j < (d === 2 ? 1 : 3); j++) {
      const id = links.get(faceKey([nodes[j]!, nodes[(j + 1) % d]!]));
      if (id !== undefined) ids.push(id);
    }
    return { support: [], links: ids };
  }
  for (let i = 0; i < ids.length; i += d) {
    const face = ids.slice(i, i + d);
    const x = at(p, face);
    const u = sub(x[1]!, x[0]!);
    const normal = d === 2 ? u : cross(u, sub(x[2]!, x[0]!));
    scalar('skin measure', Math.hypot(...normal));
    const host = root ? { support: support(root, x) } : directSupport(face);
    elements.push({ vertices: face, ...host });
  }
  return register({ body, vertices, elements });
}

/** Uniformly refine segments or triangles with welded seams and stable material IDs. */
export function refineSoftSurface(body: SoftBody, subdivisions = 1): SoftSkin {
  const n = subdivisions,
    d = body.world.dims;
  if (!body.surface.length) throw new RangeError('missing soft surface');
  if (!Number.isSafeInteger(n) || n < 1 || body.surface.length * n ** (d - 1) * d > 0xffffffff)
    throw new RangeError('invalid subdivision count');
  const vertices: Binding[] = [],
    elements: Element[] = [];
  const ids = new Map<string, number>();
  for (const face of body.surface) {
    const host = faceKey(face);
    const vertex = (i: number, j = 0) => {
      const b = [n - i - j, i, j];
      const pairs = face
        .map((p, k) => [p, b[k]!] as const)
        .filter(([, w]) => w > 0)
        .sort(([a], [b]) => a - b);
      const key = pairs.join(',');
      let id = ids.get(key);
      if (id === undefined) {
        id = vertices.length;
        ids.set(key, id);
        vertices.push({ particles: pairs.map(([p]) => p), weights: pairs.map(([, w]) => w / n) });
      }
      return id;
    };
    const emit = (...indices: number[]) => elements.push({ vertices: indices, support: host });
    for (let i = 0; i < n; i++) {
      if (d === 2) emit(vertex(i), vertex(i + 1));
      else
        for (let j = 0; j < n - i; j++) {
          emit(vertex(i, j), vertex(i + 1, j), vertex(i, j + 1));
          if (i + j + 1 < n) emit(vertex(i + 1, j), vertex(i + 1, j + 1), vertex(i, j + 1));
        }
    }
  }
  return register({ body, vertices, elements });
}
