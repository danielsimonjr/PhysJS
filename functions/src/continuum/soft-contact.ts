/** Barycentric velocity rows coupling a live lattice face to a rigid collider. */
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
import type { SoftSurfaceContact, SurfaceHit, SurfaceOptions } from './soft-surface';

/** Build a constraint for contact with a deformable surface. */
export function surfaceConstraint(
  world: World,
  s: SoftBody,
  hit: SurfaceHit,
  bodyOf: (h: BodyHandle) => SolverBody,
  dt: number,
  options: SurfaceOptions
) {
  const { nodes, weights, depth, fraction, normal, lever } = hit;
  const rigid = bodyOf(hit.rigidBody);
  const c = world.colliders.byHandle.get(hit.collider)!;
  const particles = nodes.map((i) => bodyOf(s.particles[i]!));
  function mix(name: 'friction' | 'restitution') {
    const field = MATERIAL_FIELDS[name];
    const soft =
      options[name] ??
      nodes.reduce((v, i, k) => {
        const h = s.colliders[i];
        const p = h === undefined ? undefined : world.colliders.byHandle.get(h);
        return v + weights[k]! * (p?.[name] ?? s.surfaceMaterial?.[name] ?? field.initial);
      }, 0);
    return COMBINERS[c.combine?.[name] ?? field.combine](soft, c[name]);
  }
  const friction = mix('friction');
  const restitution = mix('restitution');
  const { baumgarte, slop, restitutionThreshold } = world.solver.options ?? SOLVER_DEFAULTS;
  // The interpolated velocity changes by sum(w_i² / m_i) times the
  // impulse. A virtual point with that inverse mass can reuse the rigid
  // Jacobian, including all translation and angular locks on the target.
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
  interpolate();
  const row = (axis: number[], target: (speed: number) => number) =>
    makeRow(point, rigid, axis, [0, 0, 0], cross(lever, axis), target);
  const push = row([...normal], (speed) => {
    // Speculate only up to the available clearance. At a predicted hit
    // the closing speed times the travel time estimates that clearance.
    if (fraction) return Math.min(0, fraction * hit.speed);
    if (depth < 0) return depth / dt;
    const bounce = speed < -restitutionThreshold ? -restitution * speed : 0;
    return Math.max(bounce, (baumgarte * Math.max(depth - slop, 0)) / dt);
  });
  const belt = c.surfaceVelocity
    ? directionToWorld(colliderPose(world, c), c.surfaceVelocity)
    : undefined;
  const axes = world.dims === 2 ? [[-normal[1]!, normal[0]!, 0]] : tangents(normal);
  const slide = friction ? axes.map((axis) => row(axis, () => (belt ? -dot(belt, axis) : 0))) : [];

  function apply(r: Row, value: number) {
    const change = value - r.impulse;
    if (!change) return;
    r.impulse = value;
    applyImpulse(r, change);
    for (const [i, p] of particles.entries()) {
      const k = change * weights[i]! * p.inverseMass;
      for (let j = 0; j < 3; j++) p.v[j] = p.v[j]! - k * r.linear[j]!;
    }
  }
  const update = (r: Row) => r.impulse + r.mass * (r.target - rowSpeed(r));
  function sweep() {
    // Other rigid and lattice rows may have changed any participating velocity.
    interpolate();
    apply(push, Math.max(0, update(push)));
    if (slide.length) {
      const trial = slide.map(update);
      const size = Math.hypot(...trial);
      const limit = friction * push.impulse;
      const factor = size > limit ? limit / size : 1;
      for (const [i, r] of slide.entries()) apply(r, trial[i]! * factor);
    }
  }
  function report(): SoftSurfaceContact {
    const impulse = [push, ...slide].reduce(
      (v, r) => add(v, scale(r.linear, r.impulse)),
      [0, 0, 0]
    );
    return {
      body: hit.body,
      face: hit.face,
      ...(hit.skin !== undefined && { skin: hit.skin, barycentric: hit.barycentric }),
      nodes,
      weights,
      collider: hit.collider,
      rigidBody: hit.rigidBody,
      depth,
      fraction,
      normal: normal.slice(0, world.dims),
      point: hit.point.slice(0, world.dims),
      impulse: impulse.slice(0, world.dims),
      normalImpulse: push.impulse,
    };
  }
  return { sweep, report };
}
