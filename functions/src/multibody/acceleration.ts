/** Extra motion information for acceleration-aware link trajectories. */
import type { BodyHandle, ContactManifold, World } from '@danielsimonjr/physjs-core';
import { add, cross, dot, length, scale, sub, type Vec } from '../collision/vector';
import { requireSlot } from '../world/handles';
import type { ContactLink, ContactMechanism } from './contact';
import { columns, type MultibodyFrame } from './dynamics';
import type { Multibody } from './model';
import { mimicGeometry, planetaryGeometry } from './loops';
import { moveCoordinates } from './step';

const triple = (v: Float64Array, i: number) => Array.from(v.subarray(i, i + 3));

/** Left Jacobian of the rotation exponential. For a changing rotation axis
 * the derivative of the rotation vector differs from spatial angular speed. */
function spin(angle: Vec, rate: Vec) {
  const theta = length(angle);
  const small = theta < 1e-4;
  const u = small ? 0.5 - (theta * theta) / 24 : (1 - Math.cos(theta)) / (theta * theta);
  const v = small ? 1 / 6 - (theta * theta) / 120 : (theta - Math.sin(theta)) / theta ** 3;
  const turn = cross(angle, rate);
  return add(rate, add(scale(turn, u), scale(cross(angle, turn), v)));
}

/** Sample link motion for a trajectory with acceleration. */
export function sampleAcceleration(
  initial: Multibody,
  frames: MultibodyFrame[],
  final: Float64Array,
  dt: number,
  t: number
) {
  const at = (fraction: number) => initial.velocity.map((x, i) => x + fraction * (final[i]! - x));
  const mean = at(t / 2);
  const sample = { ...initial, position: initial.position.slice(), velocity: at(t) };
  moveCoordinates(sample, frames, mean, t * dt);
  for (const { dof, spherical, floating } of sample.links) {
    if (!spherical && !floating) continue;
    const first = floating ? dof + 3 : dof;
    const angle = scale(triple(mean, first), dt * t);
    sample.velocity.set(spin(angle, triple(sample.velocity, first)), first);
  }
  return sample;
}

/** Maximum local rates and derivatives in units of a full sweep fraction. */
export function derivativeBounds(initial: Multibody, end: Multibody, index: number, h: number) {
  const { dof, rotary, floating, spherical } = initial.links[index]!;
  function change(first: number, width: number) {
    const a = initial.velocity.subarray(first, first + width);
    const b = end.velocity.subarray(first, first + width);
    const speed = h * Math.max(Math.hypot(...a), Math.hypot(...b));
    const acceleration = h * Math.hypot(...b.map((x, k) => x - a[k]!));
    return { speed, acceleration };
  }
  const fixed = { speed: 0, acceleration: 0 };
  const linear = floating ? change(dof, 3) : dof >= 0 && !rotary ? change(dof, 1) : fixed;
  const angular = floating
    ? change(dof + 3, 3)
    : spherical
      ? change(dof, 3)
      : rotary && dof >= 0
        ? change(dof, 1)
        : fixed;
  // J_l(phi) is the integral of rotations exp(s phi), 0 <= s <= 1.
  // Differentiating it costs at most |phi'|² times the integral of s.
  if ((floating || spherical) && angular.acceleration)
    angular.acceleration += 0.5 * angular.speed ** 2;
  return { linear, angular };
}

/** Solve the first outward crossing of a scalar stop with the unbounded
 * endpoint velocity. An already active stop takes a short impulse slice. */
export function limitProbe(mechanisms: ContactMechanism[], dt: number, impact: number) {
  const probes = mechanisms.map(({ model, motion }) => ({
    motion,
    stops: [
      ...model.links.flatMap(({ dof, qIndex, limits }) =>
        limits
          ? [
              {
                limits,
                q: model.position[qIndex]!,
                speed: model.velocity[dof]!,
                rate: (velocity: Float64Array) => velocity[dof]!,
              },
            ]
          : []
      ),
      ...(model.mimics ?? []).flatMap((loop) => {
        if (!loop.backlash) return [];
        const { error, speed } = mimicGeometry(model, loop);
        return [
          {
            rate: (velocity: Float64Array) =>
              velocity[model.links[loop.b]!.dof]! -
              loop.multiplier * velocity[model.links[loop.a]!.dof]!,
            limits: [-loop.backlash, loop.backlash],
            q: error,
            speed,
          },
        ];
      }),
      ...(model.planetaries ?? []).flatMap((p) => {
        if (!p.mesh || p.mesh.stiffness) return [];
        const { error, jac } = planetaryGeometry(model, p);
        const gap = Math.abs(p.coefficients[2]!) * p.mesh.backlash;
        const rate = (velocity: Float64Array) => jac.reduce((a, x, i) => a + x * velocity[i]!, 0);
        return [{ q: error, limits: [-gap, gap], speed: rate(model.velocity), rate }];
      }),
    ],
  }));
  // Project after applying the trial contact impulses. Otherwise a resting
  // support could appear to cross a nearby stop on every retry.
  return () => {
    let fraction = 1;
    for (const { motion, stops } of probes) {
      if (!stops.length) continue;
      const forecast = motion.project(motion.free, true).velocity;
      for (const { limits, q, speed, rate } of stops) {
        for (const sign of [-1, 1]) {
          const gap = sign * (limits[sign < 0 ? 0 : 1]! - q);
          const v = sign * speed * dt;
          const dv = sign * (rate(forecast) - speed) * dt;
          if (gap <= 0 && v >= 0) {
            if (v > 1e-10 * dt) fraction = Math.min(fraction, impact / dt);
            continue;
          }
          const discriminant = v * v + 2 * dv * gap;
          if (discriminant <= 0) continue;
          const root = Math.sqrt(discriminant);
          const t = v >= 0 ? (2 * gap) / (v + root) : (root - v) / dv;
          if (t > 0 && t < fraction - 1e-10)
            fraction = Math.min(fraction, Math.max(impact / dt, t + 1e-12));
        }
      }
    }
    return fraction;
  };
}

/** A collision reverses velocity immediately. Resolve its impulse before
 * applying a large change of velocity over the remaining free flight.
 * When a departing contact turns around, revisit at the speed zero. */
export function contactFraction(
  world: World,
  links: ReadonlyMap<BodyHandle, ContactLink>,
  contacts: ContactManifold[],
  dt: number,
  impact: number
) {
  if (world.solver.options?.contactStiffness !== undefined) return 1;
  let fraction = 1;
  for (const c of contacts)
    for (const { position } of c.points) {
      const speed = (h: BodyHandle) => {
        const link = links.get(h);
        if (!link) {
          const slot = requireSlot(world.bodies, h);
          const f = world.bodies.fields;
          const arm = sub(position, triple(f.position, slot * 3));
          const velocity = add(
            triple(f.linearVelocity, slot * 3),
            cross(triple(f.angularVelocity, slot * 3), arm)
          );
          const value = dot(velocity, c.normal);
          return [value, value] as const;
        }
        const {
          index,
          mechanism: { model, frames, state },
        } = link;
        let start = 0,
          end = 0;
        for (const column of columns(model, frames, index, Array.from(position))) {
          const value = dot(column.linear, c.normal);
          start += value * model.velocity[column.dof]!;
          end += value * state.velocity[column.dof]!;
        }
        return [start, end] as const;
      };
      const a = speed(c.bodyA),
        b = speed(c.bodyB);
      const approach = a[0] - b[0],
        projected = a[1] - b[1];
      if (approach > 1e-7) return impact / dt;
      if (approach < -1e-7 && projected > 1e-7)
        fraction = Math.min(fraction, -approach / (projected - approach));
    }
  return fraction;
}
