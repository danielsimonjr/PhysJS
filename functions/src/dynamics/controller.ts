import type {
  World,
  ShapeDescriptor,
  NumericInput,
  BodyHandle,
  RayHit,
} from '@danielsimonjr/physjs-core';
import { readWorldVector } from '../world/planar';
import { shapeCast, raycast, type CastOptions, type ShapeHit } from '../collision/queries';
import { add, dot, sub, scale, unit, length, cross } from '../collision/vector';
import { applyForceAtPoint, velocityAtPoint } from './actions';
import { bodyPose, directionToWorld, pointToWorld } from '../collision/pose';
import { getBodyType } from '../world/bodies';

export interface CharacterOptions extends CastOptions {
  readonly maxSlides?: number;
  /** Steepest walkable slope from horizontal, radians. */
  readonly maxSlope?: number;
  /** Maximum downward search distance after moving. */
  readonly snapToGround?: number;
  readonly up?: NumericInput;
}

export interface CharacterMove {
  readonly position: number[];
  readonly translation: number[];
  readonly grounded: boolean;
  readonly hits: ShapeHit[];
}

/** Sweep and slide a convex character. Returns a proposal without mutating the world. */
export function moveCharacter(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  displacement: NumericInput,
  options: CharacterOptions = {}
): CharacterMove {
  const start = readWorldVector(world, 'position', position);
  let delta = readWorldVector(world, 'displacement', displacement);
  const up = options.up ? unit(readWorldVector(world, 'up', options.up)) : [0, 1, 0];
  const limit = options.maxSlides ?? 5,
    slope = options.maxSlope ?? Math.PI / 4,
    snap = options.snapToGround ?? 0;
  if (
    !up ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 64 ||
    !(snap >= 0 && Number.isFinite(snap)) ||
    !(slope >= 0 && slope <= Math.PI / 2)
  )
    throw new RangeError('invalid character options');
  const cast = { excludeSensors: true, ...options, skin: options.skin ?? 0.001, slide: true };
  const trim = (v: number[]) => v.slice(0, world.dims);
  const hits: ShapeHit[] = [];
  let p = start,
    grounded = false;
  const jumping = dot(delta, up) > 0;
  const walkable = Math.cos(slope);
  for (let i = 0; i < limit; i++) {
    const hit = shapeCast(world, shape, trim(p), trim(delta), cast);
    if (!hit) {
      p = add(p, delta);
      break;
    }
    hits.push(hit);
    p = add(p, scale(delta, hit.fraction));
    const alignment = dot(up, hit.normal);
    if (alignment >= walkable) grounded = true;
    const rest = scale(delta, 1 - hit.fraction);
    delta = sub(rest, scale(hit.normal, Math.min(0, dot(rest, hit.normal))));
    // Steep faces must not turn a horizontal push into uphill motion.
    if (alignment > 0 && alignment < walkable && !jumping && dot(delta, up) > 0) {
      const horizontal = unit(sub(hit.normal, scale(up, alignment)));
      if (horizontal) delta = sub(rest, scale(horizontal, Math.min(0, dot(rest, horizontal))));
    }
    if (length(delta) < 1e-9) break;
  }
  if (!jumping) {
    const down = scale(up, -Math.max(snap, 1e-7));
    const hit = shapeCast(world, shape, trim(p), trim(down), cast);
    grounded = !!hit && dot(up, hit.normal) >= walkable;
    if (hit && grounded && snap > 0 && hit.distance <= snap) {
      p = add(p, scale(down, hit.fraction));
      hits.push(hit);
    }
  }
  return { position: trim(p), translation: trim(sub(p, start)), grounded, hits };
}

export interface RayWheel {
  /** Suspension top and unit axes in chassis coordinates. */
  readonly anchor: NumericInput;
  readonly direction: NumericInput;
  readonly forward: NumericInput;
  readonly radius: number;
  readonly restLength: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly friction: number;
  /** Lateral viscous resistance, N s/m. */
  readonly cornering: number;
  /** Positive along forward, N. */
  readonly drive?: number;
  /** Resistance to rolling, N s/m. */
  readonly brake?: number;
}
export interface WheelContact {
  readonly hit: RayHit;
  readonly compression: number;
  readonly normalLoad: number;
  readonly force: number[];
}

/** Apply a spring-damper suspension and friction-limited tyre forces before each chassis step. */
export function applyRayWheel(
  world: World,
  chassis: BodyHandle,
  wheel: RayWheel
): WheelContact | undefined {
  if (world.dims !== 3 || getBodyType(world, chassis) !== 'dynamic')
    throw new RangeError('expected a dynamic 3D chassis');
  const {
    radius,
    restLength,
    stiffness,
    damping,
    cornering,
    friction,
    drive = 0,
    brake = 0,
  } = wheel;
  if (
    ![radius, restLength, stiffness, damping, cornering, friction, brake].every(
      (x) => Number.isFinite(x) && x >= 0
    ) ||
    radius === 0 ||
    !Number.isFinite(drive)
  )
    throw new RangeError('invalid wheel parameters');
  const pose = bodyPose(world, chassis);
  const anchor = pointToWorld(pose, readWorldVector(world, 'anchor', wheel.anchor));
  const down = unit(directionToWorld(pose, readWorldVector(world, 'direction', wheel.direction)));
  const heading = unit(directionToWorld(pose, readWorldVector(world, 'forward', wheel.forward)));
  if (!down || !heading || length(cross(down, heading)) < 1e-9)
    throw new RangeError('invalid wheel axes');
  const hit = raycast(world, anchor, down, radius + restLength, {
    excludeBody: chassis,
    excludeSensors: true,
  });
  if (!hit) return;
  const n = hit.normal;
  const side = unit(cross(n, heading), 1e-9);
  if (!side || dot(n, down) >= -1e-6) return;
  const forward = cross(side, n);
  const v = sub(
    velocityAtPoint(world, chassis, hit.point),
    velocityAtPoint(world, hit.body, hit.point)
  );
  const compression = Math.min(restLength, radius + restLength - hit.distance);
  const normalLoad = Math.max(0, stiffness * compression - damping * dot(v, n));
  const traction = add(
    scale(forward, drive - brake * dot(v, forward)),
    scale(side, -cornering * dot(v, side))
  );
  const demand = length(traction);
  const force = add(
    scale(n, normalLoad),
    scale(traction, demand > 0 ? Math.min(1, (friction * normalLoad) / demand) : 0)
  );
  applyForceAtPoint(world, chassis, force, hit.point);
  if (getBodyType(world, hit.body) === 'dynamic')
    applyForceAtPoint(world, hit.body, scale(force, -1), hit.point);
  return { hit, compression, normalLoad, force };
}
