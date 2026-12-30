/** Coupled, velocity-level recovery for intersecting deformable components. */
import type { BodyHandle, ColliderHandle } from '@danielsimonjr/physjs-core';
import { createDynamicTree } from '../collision/dynamic-tree';
import { add, cross, dot, length, neg, scale, sub } from '../collision/vector';
import { getPosition } from '../world/bodies';
import { rigidRecovery } from './soft-rigid-overlap';
import {
  makeRow,
  applyImpulse,
  rowSpeed,
  dominantView,
  type Row,
  type SolverBody,
} from '../dynamics/solver';
import type { SoftBody } from './soft-body';
import { eligible } from './soft-deformable';
import { components, convexShell, intersection, selfCrossing, type Shell } from './soft-overlap';
import type { MovingFacet, SurfaceOptions } from './soft-surface';
import { overlapPatch } from './soft-overlap-patch';
import { softPair, simplex } from './soft-volume';

/** Soft body and component on one side of an overlap. */
export interface SoftOverlapSide {
  /** Index in the stepped array. Component numbers are local to this step's shell list. */
  readonly body: number;
  readonly component: number;
  readonly skin?: number;
  readonly cluster?: number;
  readonly mesh?: number;
  /** Supporting particle indices with corresponding signed impulses, including pin reactions. */
  readonly nodes: readonly number[];
  readonly impulses: readonly (readonly number[])[];
}

/** Geometry and correction data for two overlapping soft components. */
export interface SoftOverlapContact {
  readonly a: SoftOverlapSide;
  readonly b: SoftOverlapSide;
  /** Intersection area (2D) or volume (3D) and centroid before integration. */
  readonly measure: number;
  readonly point: readonly number[];
  /** Separating direction for B relative to A and linearized intrusion in metres. */
  readonly normal: readonly number[];
  readonly depth: number;
  readonly targetSpeed: number;
  /** In a Rapier patch mode, the speed is the peak bias correction
   * at a mobile particle. The sides need not receive opposite reactions. */
  readonly pairResponse?: 'rapier-normal' | 'rapier-gradient';
  /** Net impulse on B in N s. The default balanced law gives A its opposite. */
  readonly impulse: readonly number[];
  readonly normalImpulse: number;
}

/** Overlap between a soft component and a rigid collider. */
export interface SoftRigidOverlapContact extends Omit<SoftOverlapContact, 'b'> {
  /** The rigid collider is side B, the soft surface side A. */
  readonly collider: ColliderHandle;
  readonly rigidBody: BodyHandle;
  /** Reaction about the rigid body's origin before integration, in N m s. */
  readonly angularImpulse: readonly number[];
}

/** Results of overlap recovery for a soft body step. */
export interface SoftRecoveryReport {
  /** Convex soft components against rigid volumes. */
  readonly rigidOverlaps: SoftRigidOverlapContact[];
  readonly overlaps: SoftOverlapContact[];
  /** Closed convex components available for overlap tests. */
  readonly shells: number;
  /** Open, degenerate, inverted, nonconvex or inconsistently wound components. */
  readonly skipped: number;
  /** Already crossing self-contact facet pairs suppressed by selfStandDown. */
  readonly selfCrossings: number;
  /** Active cells with non-positive signed measure on bodies with live surfaces. */
  readonly invertedCells: number;
  /** Self-contact pairs suppressed because at least one side touches an inverted cell. */
  readonly invertedPairs: number;
}

interface Side {
  source: MovingFacet;
  component: number;
}

interface RecoveryHit {
  patch?: ReturnType<typeof overlapPatch> & { mode: 'rapier-normal' | 'rapier-gradient' };
  a: Side;
  b: Side;
  point: number[];
  normal: number[];
  measure: number;
  depth: number;
  targetSpeed: number;
}

/** Overlap candidate with a rigid body and collider on the second side. */
export interface RigidRecoveryHit extends Omit<RecoveryHit, 'b'> {
  collider: ColliderHandle;
  rigidBody: BodyHandle;
}

/** Find overlaps that require separation and identify regions to exclude from self contact. */
export function recoveryHits(
  facets: readonly MovingFacet[],
  adjacent: ReadonlyMap<SoftBody, Set<string>>,
  options: NonNullable<SurfaceOptions['recovery']>,
  dt: number
) {
  const tree = createDynamicTree();
  const shells: Shell[] = [];
  const owner = new Map<MovingFacet, number>();
  const active = new Set<string>();
  const stats = { shells: 0, skipped: 0, selfCrossings: 0, invertedCells: 0, invertedPairs: 0 };
  const folded = new Map<SoftBody, Set<number>>();
  for (const { s } of facets) {
    if (!s.cells.length || folded.has(s)) continue;
    const nodes = new Set<number>();
    folded.set(s, nodes);
    const x = s.particles.map((h) => Array.from(getPosition(s.world, h)));
    for (const cell of s.cells) {
      if (!cell.active || simplex(cell.nodes.map((j) => x[j]!)).value > 0) continue;
      stats.invertedCells++;
      for (const i of cell.nodes) nodes.add(i);
    }
  }
  const tangled = (f: MovingFacet) => {
    const nodes = folded.get(f.s);
    return nodes && f.support.some((i) => nodes.has(i));
  };
  const hits: RecoveryHit[] = [];
  for (const group of components(facets)) {
    const b = convexShell(group);
    if (!b || tangled(b.source)) {
      stats.skipped++;
      continue;
    }
    const j = stats.shells++;
    for (const f of group) owner.set(f, j);
    for (const i of tree.query(b.box)) {
      const a = shells[i]!;
      if (!eligible(a.source, b.source, adjacent)) continue;
      const overlap = intersection(a, b);
      if (!overlap) continue;
      active.add(softPair(i, j));
      hits.push({
        a: { source: a.source, component: i },
        b: { source: b.source, component: j },
        ...overlap,
        ...(options.pairResponse !== 'balanced' && {
          patch: {
            ...overlapPatch(
              a,
              b,
              options.pairResponse === 'rapier-normal',
              dt,
              options.maxPatchSpeed
            ),
            mode: options.pairResponse,
          },
        }),
        targetSpeed: Math.min(options.pace, (options.correction * overlap.depth) / dt),
      });
    }
    tree.upsert(j, b.box);
    shells.push(b);
  }
  function skip(a: MovingFacet, b: MovingFacet) {
    // Local feature normals can push back into an existing overlap. Use just
    // the volume row until the shells separate, then resume ordinary contact.
    const i = owner.get(a),
      j = owner.get(b);
    if (i !== undefined && j !== undefined && active.has(softPair(i, j))) return true;
    if (!options.selfStandDown || a.s !== b.s) return false;
    if (tangled(a) || tangled(b)) {
      stats.invertedPairs++;
      return true;
    }
    if (!selfCrossing(a, b)) return false;
    stats.selfCrossings++;
    return true;
  }
  const rigid =
    options.rigid && shells.length ? rigidRecovery(tree, shells, owner, options, dt) : undefined;
  return { hits, stats, skip, rigid };
}

type BodyOf = (handle: BodyHandle) => SolverBody;

// Project the impulse at a common centroid to a minimum mass-norm field
// on the support. G_i = m_i (n/M + omega x r_i) gives sum G_i = n and
// sum r_i x G_i = I omega = (p - c) x n, including off-centre impacts.
function jacobian(side: Side, point: number[], n: number[], bodyOf: BodyOf) {
  const { s, support } = side.source;
  const nodes = support.map((i) => ({ p: bodyOf(s.particles[i]!), mass: s.masses[i]! }));
  const m = nodes.reduce((sum, v) => sum + v.mass, 0);
  const origin = nodes[0]!.p.position;
  const offset = nodes.reduce(
    (sum, v) => add(sum, scale(sub(v.p.position, origin), v.mass / m)),
    [0, 0, 0]
  );
  const r = nodes.map((v) => sub(sub(v.p.position, origin), offset));
  const inertia = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (const [index, u] of r.entries()) {
    const mass = nodes[index]!.mass;
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3,
        k = (i + 2) % 3;
      inertia[i]![i]! += mass * (u[j]! ** 2 + u[k]! ** 2);
      inertia[i]![j]! -= mass * u[i]! * u[j]!;
      inertia[j]![i] = inertia[i]![j]!;
    }
  }
  const torque = cross(sub(sub(point, origin), offset), n);
  const cofactors = inertia.map((_, i) => cross(inertia[(i + 1) % 3]!, inertia[(i + 2) % 3]!));
  const det = dot(inertia[0]!, cofactors[0]!);
  // A volumetric support spans the world. Drop a numerically singular row
  // instead of scattering an unbounded angular correction.
  const max = Math.max(...inertia.map((v, i) => v[i]!));
  if (!(det > Number.EPSILON * max ** 3)) return;
  const spin = cofactors.map((row) => dot(torque, row) / det);
  const linear = scale(n, 1 / m);
  return nodes.map(({ p, mass }, i) => ({ p, g: scale(add(linear, cross(spin, r[i]!)), mass) }));
}

type Gradients = ReturnType<typeof jacobian>;

function side({ source, component }: Side, rows: Gradients, impulse: number): SoftOverlapSide {
  const { mesh, body, support } = source;
  const dims = source.s.world.dims;
  return {
    body,
    component,
    ...(mesh?.index !== undefined && { skin: mesh.index }),
    ...(mesh?.collider && { cluster: mesh.cluster!, mesh: mesh.collider.index }),
    nodes: support,
    impulses: support.map((_, i) => scale(rows?.[i]?.g ?? [0, 0, 0], impulse).slice(0, dims)),
  };
}

function solveOverlap(hit: Omit<RecoveryHit, 'b'>, ga: Gradients, gb: Gradients, rigid?: Row) {
  const { a, normal, point, measure, depth, targetSpeed } = hit;
  const dims = a.source.s.world.dims;
  const all = ga && gb ? [...ga, ...gb] : [];
  const inverse =
    all.reduce((sum, { p, g }) => sum + p.inverseMass * dot(g, g), 0) +
    (ga && rigid?.mass ? 1 / rigid.mass : 0);
  let impulse = 0;
  function sweep() {
    if (!(inverse > 0) || !Number.isFinite(inverse)) return;
    const speed = all.reduce((sum, { p, g }) => sum + dot(g, p.v), rigid ? rowSpeed(rigid) : 0);
    const next = Math.max(0, impulse + (targetSpeed - speed) / inverse);
    const delta = next - impulse;
    impulse = next;
    if (!delta) return;
    if (rigid) applyImpulse(rigid, delta);
    for (const { p, g } of all)
      for (let i = 0; i < dims; i++) p.v[i]! += delta * p.inverseMass * g[i]!;
  }
  function result() {
    return {
      a: side(a, ga, impulse),
      measure,
      depth,
      targetSpeed,
      point: point.slice(0, dims),
      normal: normal.slice(0, dims),
      normalImpulse: impulse,
      impulse: scale(normal, impulse).slice(0, dims),
    };
  }
  return { sweep, result };
}

// Rapier patch projection. The Jacobian is the pressure field, with
// units of boundary measure. Report the actual resultant on each side.
function patchConstraint(
  hit: RecoveryHit,
  bodyOf: BodyOf,
  patch: NonNullable<RecoveryHit['patch']>
) {
  const { a, b, point, normal, depth, measure } = hit;
  const { strength, cap, bias, mode } = patch;
  function bind(side: Side, gradients: number[][]) {
    return side.source.support.map((id, i) => ({
      p: bodyOf(side.source.s.particles[id]!),
      g: gradients[i]!,
    }));
  }
  const ga = bind(a, patch.ga),
    gb = bind(b, patch.gb);
  const rows = [...ga, ...gb];
  let inverse = 0,
    peak = 0,
    impulse = 0;
  for (const { p, g } of rows) {
    inverse += p.inverseMass * dot(g, g);
    peak = Math.max(peak, p.inverseMass * length(g));
  }
  const mass = inverse > 0 ? strength / inverse : 0;
  const correction = peak > 0 ? Math.min(cap / peak, mass * bias) : 0;
  const dims = a.source.s.world.dims;
  function sweep() {
    let speed = 0;
    for (const { p, g } of rows) speed += dot(p.v, g);
    const next = Math.max(0, strength * impulse + correction - mass * speed);
    const change = next - impulse;
    impulse = next;
    if (!change) return;
    for (const { p, g } of rows)
      for (let j = 0; j < dims; j++) p.v[j]! += p.inverseMass * g[j]! * change;
  }
  function report(): SoftOverlapContact {
    const total = gb.reduce((sum, { g }) => add(sum, scale(g, impulse)), [0, 0, 0]);
    return {
      a: side(a, ga, impulse),
      b: side(b, gb, impulse),
      point: point.slice(0, dims),
      normal: normal.slice(0, dims),
      measure,
      depth,
      pairResponse: mode,
      targetSpeed: correction * peak,
      impulse: total.slice(0, dims),
      normalImpulse: dot(total, normal),
    };
  }
  return { sweep, report };
}

/** Build a separation constraint for two overlapping soft components. */
export function recoveryConstraint(hit: RecoveryHit, bodyOf: BodyOf) {
  if (hit.patch) return patchConstraint(hit, bodyOf, hit.patch);
  const { a, b, point, normal } = hit;
  const ga = jacobian(a, point, neg(normal), bodyOf);
  const gb = jacobian(b, point, normal, bodyOf);
  const { sweep, result } = solveOverlap(hit, ga, gb);
  function report(): SoftOverlapContact {
    const contact = result();
    return { ...contact, b: side(b, gb, contact.normalImpulse) };
  }
  return { sweep, report };
}

/** Build a separation constraint for a soft component and a rigid body. */
export function rigidRecoveryConstraint(hit: RigidRecoveryHit, bodyOf: BodyOf) {
  const { a, point, normal, rigidBody, collider } = hit;
  const { s, support } = a.source;
  const ga = jacobian(a, point, neg(normal), bodyOf);
  let rigid = bodyOf(rigidBody);
  const settings = s.world.solver.bodyOptions;
  // Pins and immobile targets always retain their prescribed velocities.
  // The shell is one participant. Its highest dynamic group sets priority.
  if (ga && rigid.inverseMass && settings?.size) {
    const other = settings.get(rigidBody);
    let group = -Infinity;
    for (const [k, { p }] of ga.entries())
      if (p.inverseMass)
        group = Math.max(group, settings.get(s.particles[support[k]!]!)?.dominanceGroup ?? 0);
    const right = other?.dominanceGroup ?? 0;
    if (Number.isFinite(group) && right > group)
      rigid = dominantView(rigid, other?.dominanceMotion);
    else if (right < group)
      for (const [k, node] of ga.entries())
        if (node.p.inverseMass)
          node.p = dominantView(node.p, settings.get(s.particles[support[k]!]!)?.dominanceMotion);
  }
  // The soft Jacobian contributes to the shared scalar row separately.
  // A zero-mobility reference isolates the rigid part of the row, preserving
  // the engine's world-space inertia, axis locks and kinematic velocities.
  const angular = cross(sub(point, rigid.position), normal);
  const row = makeRow(
    dominantView(rigid, 'stationary'),
    rigid,
    normal,
    [0, 0, 0],
    angular,
    () => 0
  );
  const { sweep, result } = solveOverlap(hit, ga, [], row);
  function report(): SoftRigidOverlapContact {
    const contact = result();
    return {
      ...contact,
      collider,
      rigidBody,
      angularImpulse: scale(angular, contact.normalImpulse).slice(s.world.dims === 2 ? 2 : 0),
    };
  }
  return { sweep, report };
}
