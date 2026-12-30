/** Barycentric contact rows between a lattice and a rigid or deformable target. */
import {
  MATERIAL_FIELDS,
  SOLVER_DEFAULTS,
  type BodyHandle,
  type World,
} from '@danielsimonjr/physjs-core';
import { colliderPose, directionToWorld } from '../collision/pose';
import { add, cross, dot, scale } from '../collision/vector';
import {
  applyImpulse,
  COMBINERS,
  makeRow,
  rowSpeed,
  tangents,
  type Row,
  type SolverBody,
} from '../dynamics/solver';
import type { SoftBody } from './soft-body';
import type {
  SoftSurfaceContact,
  SurfaceHit,
  SurfaceOptions,
  SoftSurfaceLocation,
} from './soft-surface';
import type { DeformableHit, SoftDeformableContact } from './soft-deformable';

type BodyOf = (h: BodyHandle) => SolverBody;
type Property = 'friction' | 'restitution';

// A virtual particle receives impulses at a material point. Scattering them
// back to the real particles changes the interpolated velocity by exactly
// sum(weight_i² / mass_i) times the impulse. Pin velocities still contribute.
function materialPoint(
  s: SoftBody,
  hit: SoftSurfaceLocation,
  bodyOf: BodyOf,
  options: SurfaceOptions
) {
  const { nodes, weights } = hit;
  const mesh = hit.cluster === undefined ? undefined : options.clusterSets[hit.cluster]![hit.mesh!];
  const particles = nodes.map((i) => bodyOf(s.particles[i]!));
  const point: SolverBody = {
    slot: -1,
    v: [0, 0, 0],
    w: [0, 0, 0],
    position: [...hit.point],
    rotation: [1, 0, 0, 0],
    inverseMass: particles.reduce((sum, p, i) => sum + p.inverseMass * weights[i]! ** 2, 0),
    inverseInertia: [0, 0, 0],
    angularLocked: true,
  };
  function interpolate() {
    point.v.fill(0);
    for (const [i, p] of particles.entries()) {
      for (let j = 0; j < 3; j++) point.v[j] = point.v[j]! + p.v[j]! * weights[i]!;
    }
  }
  function scatter(axis: number[], amount: number) {
    for (const [i, p] of particles.entries()) {
      const k = amount * weights[i]! * p.inverseMass;
      for (let j = 0; j < 3; j++) p.v[j] = p.v[j]! + k * axis[j]!;
    }
  }
  function material(name: Property) {
    return (
      options[name] ??
      mesh?.[name] ??
      nodes.reduce((v, i, k) => {
        const h = s.colliders[i];
        const p = h === undefined ? undefined : s.world.colliders.byHandle.get(h);
        return (
          v +
          weights[k]! * (p?.[name] ?? s.surfaceMaterial?.[name] ?? MATERIAL_FIELDS[name].initial)
        );
      }, 0)
    );
  }
  interpolate();
  return { point, interpolate, scatter, material };
}

type MaterialPoint = ReturnType<typeof materialPoint>;

function rows(
  world: World,
  dt: number,
  hit: SurfaceHit | DeformableHit,
  a: MaterialPoint,
  b: SolverBody,
  mix: (name: Property) => number,
  other?: MaterialPoint,
  belt?: number[]
) {
  const { normal, depth, fraction } = hit;
  const friction = mix('friction');
  const restitution = mix('restitution');
  const { baumgarte, slop, restitutionThreshold } = world.solver.options ?? SOLVER_DEFAULTS;
  const row = (axis: number[], target: (speed: number) => number) =>
    makeRow(
      a.point,
      b,
      axis,
      [0, 0, 0],
      'lever' in hit ? cross(hit.lever, axis) : [0, 0, 0],
      target
    );
  const push = row([...normal], (speed) => {
    // Speculate only up to the available clearance. At a predicted hit
    // the closing speed times the travel time estimates that clearance.
    if (fraction) return Math.min(0, fraction * hit.speed);
    if (depth < 0) return depth / dt;
    if ('velocityOnly' in hit && hit.velocityOnly) return 0;
    const bounce = speed < -restitutionThreshold ? -restitution * speed : 0;
    return Math.max(bounce, (baumgarte * Math.max(depth - slop, 0)) / dt);
  });
  const axes = world.dims === 2 ? [[-normal[1]!, normal[0]!, 0]] : tangents(normal);
  const slide = friction ? axes.map((axis) => row(axis, () => (belt ? -dot(belt, axis) : 0))) : [];

  function apply(r: Row, value: number) {
    const change = value - r.impulse;
    if (!change) return;
    r.impulse = value;
    applyImpulse(r, change);
    a.scatter(r.linear, -change);
    other?.scatter(r.linear, change);
  }
  const update = (r: Row) => r.impulse + r.mass * (r.target - rowSpeed(r));
  function sweep() {
    // Other rigid and lattice rows may have changed any participating velocity.
    a.interpolate();
    other?.interpolate();
    apply(push, Math.max(0, update(push)));
    if (slide.length) {
      const trial = slide.map(update);
      const size = Math.hypot(...trial);
      const limit = friction * push.impulse;
      const factor = size > limit ? limit / size : 1;
      for (const [i, r] of slide.entries()) apply(r, trial[i]! * factor);
    }
  }
  function result() {
    const impulse = [push, ...slide].reduce(
      (v, r) => add(v, scale(r.linear, r.impulse)),
      [0, 0, 0]
    );
    return {
      depth,
      fraction,
      normal: normal.slice(0, world.dims),
      impulse: impulse.slice(0, world.dims),
      normalImpulse: push.impulse,
    };
  }
  return { sweep, result };
}

/** Build a constraint for contact with a deformable surface. */
export function surfaceConstraint(
  world: World,
  s: SoftBody,
  hit: SurfaceHit,
  bodyOf: BodyOf,
  dt: number,
  options: SurfaceOptions
) {
  const rigid = bodyOf(hit.rigidBody);
  const c = world.colliders.byHandle.get(hit.collider)!;
  const a = materialPoint(s, hit, bodyOf, options);
  const mix = (name: Property) =>
    COMBINERS[c.combine?.[name] ?? MATERIAL_FIELDS[name].combine](a.material(name), c[name]);
  const belt = c.surfaceVelocity
    ? directionToWorld(colliderPose(world, c), c.surfaceVelocity)
    : undefined;
  const { sweep, result } = rows(world, dt, hit, a, rigid, mix, undefined, belt);
  function report(): SoftSurfaceContact {
    return {
      body: hit.body,
      face: hit.face,
      ...(hit.skin !== undefined && { skin: hit.skin, barycentric: hit.barycentric }),
      ...(hit.cluster !== undefined && {
        cluster: hit.cluster,
        mesh: hit.mesh,
        barycentric: hit.barycentric,
      }),
      nodes: hit.nodes,
      weights: hit.weights,
      collider: hit.collider,
      rigidBody: hit.rigidBody,
      point: hit.point.slice(0, world.dims),
      ...result(),
    };
  }
  return { sweep, report };
}

/** Build a contact constraint between two deformable facets. */
export function deformableConstraint(
  world: World,
  bodies: readonly SoftBody[],
  hit: DeformableHit,
  bodyOf: BodyOf,
  dt: number,
  options: SurfaceOptions
) {
  const a = materialPoint(bodies[hit.a.body]!, hit.a, bodyOf, options);
  const b = materialPoint(bodies[hit.b.body]!, hit.b, bodyOf, options);
  const mix = (name: Property) =>
    COMBINERS[MATERIAL_FIELDS[name].combine](a.material(name), b.material(name));
  const { sweep, result } = rows(world, dt, hit, a, b.point, mix, b);
  const side = (p: SoftSurfaceLocation) => ({ ...p, point: p.point.slice(0, world.dims) });
  function report(): SoftDeformableContact {
    return { a: side(hit.a), b: side(hit.b), ...result() };
  }
  return { sweep, report };
}
