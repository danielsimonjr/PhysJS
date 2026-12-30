/** Two-way boundary condition enforcing (BCE) markers for weakly compressible SPH. */
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { makePose, pointToWorld } from '../collision/pose';
import { add, cross, scale, sub } from '../collision/vector';
import { applyForce, applyTorque } from '../dynamics/loads';
import {
  getAngularVelocity,
  getBodyType,
  getLinearVelocity,
  getPosition,
  isBodyEnabled,
} from '../world/bodies';
import { originPose } from '../world/mass-frame';
import { encodeEnvelope, restore, snapshot } from '../world/snapshot';
import { step } from '../world/step';
import { startTargets } from '../world/targets';
import { readWorldRotation } from '../world/planar';
import { fields, finite, scalar, vector } from './common';
import { advanceFluidParticles, sample, type Fluid } from './fluid';
import { createFluidMarkers, type FluidMarkerShape } from './fluid-markers';
import { neighbors } from './neighbors';

/** Attach a no-slip boundary to a body's original frame, before automatic recentering. */
export interface FluidBoundary<Body = BodyHandle> {
  readonly body: Body;
  readonly markers: FluidMarkerShape;
  readonly offset?: readonly number[];
  /** Local unit quaternion in wxyz order. */
  readonly rotation?: readonly number[];
  /** First-step world-frame centre acceleration in m/s². Defaults to zero. */
  readonly acceleration?: readonly number[];
  /** First-step world-frame angular acceleration in rad/s². */
  readonly angularAcceleration?: readonly number[];
}

/** A coupled world and one fluid domain. Acceleration estimates persist across steps. */
export interface FluidCoupling {
  readonly world: World;
  readonly fluid: Fluid;
  readonly boundaries: readonly {
    readonly body: BodyHandle;
    readonly points: readonly (readonly number[])[];
  }[];
  /** Six components per binding, centre acceleration then angular acceleration. */
  readonly acceleration: Float64Array;
}

/** Marker reactions on each rigid boundary at the start of a step. */
export interface FluidBoundaryLoad {
  readonly body: BodyHandle;
  /** Total reaction in N, also reported on prescribed and fixed surfaces. */
  readonly force: readonly number[];
  /** Torque about the centre of mass in world axes, N m. */
  readonly torque: readonly number[];
  /** Index of the first marker in the report. */
  readonly first: number;
  /** Zero when the body is disabled. */
  readonly count: number;
}

/** Pressure and velocity here refer to extrapolated marker values before integration. */
export interface FluidCouplingReport {
  readonly loads: readonly FluidBoundaryLoad[];
  readonly pressure: Float64Array;
  readonly density: Float64Array;
  readonly velocity: Float64Array;
  readonly force: Float64Array;
}

/** Compile local marker coordinates. A single body may carry multiple patches. */
export function createFluidCoupling(
  world: World,
  fluid: Fluid,
  boundaries: readonly FluidBoundary[]
): FluidCoupling {
  if (world.dims !== 3 || fluid.type !== 'fluid')
    throw new RangeError('Expected a 3D world and SPH fluid');
  if (!Array.isArray(boundaries) || !boundaries.length)
    throw new TypeError('Expected fluid boundaries');
  const acceleration = new Float64Array(6 * boundaries.length);
  const groups = Array.from(boundaries, (b: FluidBoundary, i) => {
    fields('fluid boundary', b, [
      'body',
      'markers',
      'offset',
      'rotation',
      'acceleration',
      'angularAcceleration',
    ]);
    getBodyType(world, b.body);
    if (b.acceleration !== undefined)
      acceleration.set(vector('acceleration', b.acceleration), 6 * i);
    if (b.angularAcceleration !== undefined)
      acceleration.set(vector('angularAcceleration', b.angularAcceleration), 6 * i + 3);
    const offset = b.offset === undefined ? [0, 0, 0] : vector('offset', b.offset);
    const rotation =
      b.rotation === undefined ? [1, 0, 0, 0] : readWorldRotation(world, 'rotation', b.rotation);
    const local = makePose(offset, rotation);
    const points = createFluidMarkers(b.markers).map((p) => Object.freeze(pointToWorld(local, p)));
    return Object.freeze({ body: b.body, points: Object.freeze(points) });
  });
  const coupled = Object.freeze({ world, fluid, boundaries: Object.freeze(groups), acceleration });
  const { state, count } = markerState(coupled, world, fluid);
  const initial = sample(state, state.position);
  fluid.density.set(initial.density.subarray(0, count));
  fluid.pressure.set(initial.pressure.subarray(0, count));
  return coupled;
}

interface Patch {
  body: BodyHandle;
  first: number;
  count: number;
  centre: number[];
  v: number[];
  spin: number[];
}

/** Combined particle storage for one SPH evaluation. */
export interface MarkerState {
  readonly state: Fluid;
  readonly count: number;
  readonly acceleration: Float64Array;
  readonly patches: Patch[];
}

function markerState(s: FluidCoupling, world: World, fluid: Fluid): MarkerState {
  const count = fluid.density.length;
  const total = s.boundaries.reduce(
    (n, b) => n + (isBodyEnabled(world, b.body) ? b.points.length : 0),
    count
  );
  const position = new Float64Array(3 * total),
    velocity = new Float64Array(3 * total);
  const acceleration = new Float64Array(3 * (total - count));
  position.set(fluid.position);
  velocity.set(fluid.velocity);
  const patches: Patch[] = [];
  let k = count;
  for (const [index, { body, points }] of s.boundaries.entries()) {
    const pose = originPose(world, body),
      centre = getPosition(world, body);
    const v = getLinearVelocity(world, body),
      spin = getAngularVelocity(world, body);
    const active = isBodyEnabled(world, body);
    patches.push({ body, centre, v, spin, first: k - count, count: active ? points.length : 0 });
    if (!active) continue;
    const a = Array.from(s.acceleration.slice(6 * index, 6 * index + 3));
    const alpha = Array.from(s.acceleration.slice(6 * index + 3, 6 * index + 6));
    for (const pt of points) {
      const x = pointToWorld(pose, pt),
        arm = sub(x, centre),
        tangent = cross(spin, arm);
      position.set(x, 3 * k);
      velocity.set(add(v, tangent), 3 * k);
      acceleration.set(add(a, add(cross(alpha, arm), cross(spin, tangent))), 3 * (k - count));
      k++;
    }
  }
  const state = {
    ...fluid,
    position: finite(position),
    velocity: finite(velocity),
    pressure: new Float64Array(total),
    density: new Float64Array(total),
  };
  return { state, count, acceleration: finite(acceleration), patches };
}

// Adami pressure extrapolation includes wall acceleration. No fluid neighbour
// means that the marker exerts no force in this step.
function extrapolate({ state: s, count, acceleration }: MarkerState) {
  const { position: x, velocity: v, pressure: p, density: rho, radius: h } = s;
  const weights = new Float64Array(p.length - count),
    pressures = new Float64Array(weights.length),
    speeds = new Float64Array(3 * weights.length);
  neighbors(x, h, (i, j, r) => {
    if (i < count || j >= count) return; // neighbors visits the higher index first.
    const k = i - count,
      w = (1 - (r / h) ** 2) ** 3;
    let head = 0;
    for (let d = 0; d < 3; d++) {
      head += (s.gravity[d]! - acceleration[3 * k + d]!) * (x[3 * i + d]! - x[3 * j + d]!);
      speeds[3 * k + d]! += w * v[3 * j + d]!;
    }
    pressures[k]! += w * (p[j]! + rho[j]! * head);
    weights[k]! += w;
  });
  for (const [k, w] of weights.entries()) {
    const i = k + count;
    p[i] = w ? pressures[k]! / w : 0;
    rho[i] = scalar('boundary density', s.restDensity + p[i]! / s.stiffness);
    for (let d = 0; d < 3; d++) v[3 * i + d] = w ? 2 * v[3 * i + d]! - speeds[3 * k + d]! / w : 0;
  }
}

const pending = new WeakSet<object>();

function token(s: FluidCoupling) {
  return new Uint8Array(encodeEnvelope([s.world, s.fluid, s.acceleration]));
}

/** Stage all changes, including pending loads and kinematic targets, in a private world.
 * The asynchronous path publishes nothing until both GPU evaluations succeed. */
export function prepareCoupling(s: FluidCoupling, dt: number, advance: typeof step) {
  const { world, fluid } = s;
  if (pending.has(world) || pending.has(fluid)) throw new Error('Fluid coupling already pending');
  scalar('dt', dt);
  const time = scalar('fluid time', fluid.time + dt);
  const n = fluid.position.length / 3;
  const arrays = () => [
    fluid.position,
    fluid.velocity,
    fluid.density,
    fluid.pressure,
    s.acceleration,
  ];
  const inputs = arrays();
  if (
    !n ||
    !Number.isInteger(n) ||
    inputs.some((a, i) => a.length !== (i === 4 ? 6 * s.boundaries.length : i < 2 ? 3 * n : n))
  )
    throw new RangeError('Invalid fluid coupling buffers');
  const before = token(s),
    work = structuredClone(world);
  startTargets(work, dt);
  const input = markerState(s, work, fluid),
    { state, patches } = input;
  const next = new Float64Array(s.acceleration.length);
  pending.add(world);
  pending.add(fluid);
  function move(force: Float64Array) {
    if (force.length !== input.acceleration.length)
      throw new RangeError('Invalid boundary force count');
    finite(force);
    const loads: FluidBoundaryLoad[] = patches.map(({ body, first, count, centre }) => {
      let f = [0, 0, 0],
        t = [0, 0, 0];
      for (let i = first; i < first + count; i++) {
        const p = Array.from(state.position.subarray(3 * (i + n), 3 * (i + n) + 3));
        const value = Array.from(force.subarray(3 * i, 3 * i + 3));
        f = add(f, value);
        t = add(t, cross(sub(p, centre), value));
      }
      if (count && getBodyType(work, body) === 'dynamic' && [...f, ...t].some((x) => x !== 0)) {
        applyForce(work, body, f);
        applyTorque(work, body, t);
      }
      return { body, first, count, force: f, torque: t };
    });
    advance(work, dt);
    if (work.time !== world.time + dt || work.steps !== world.steps + 1)
      throw new Error('Expected a single synchronous rigid step');
    for (const [i, { body, count, v, spin }] of patches.entries()) {
      if (!count || getBodyType(work, body) !== 'dynamic') continue;
      next.set(scale(sub(getLinearVelocity(work, body), v), 1 / dt), 6 * i);
      next.set(scale(sub(getAngularVelocity(work, body), spin), 1 / dt), 6 * i + 3);
    }
    finite(next);
    const output = markerState(s, work, {
      ...fluid,
      position: state.position.subarray(0, 3 * n),
      velocity: state.velocity.subarray(0, 3 * n),
    });
    const report: FluidCouplingReport = {
      loads,
      force,
      pressure: state.pressure.slice(n),
      density: state.density.slice(n),
      velocity: state.velocity.slice(3 * n),
    };
    return { output, report };
  }
  function commit(output: MarkerState) {
    const now = token(s);
    if (
      now.length !== before.length ||
      !now.every((x, i) => x === before[i]) ||
      arrays().some((a, i) => a !== inputs[i])
    )
      throw new Error('Coupled state changed during step');
    const { position, velocity, density, pressure } = output.state;
    finite(position);
    finite(velocity);
    finite(pressure);
    finite(density);
    restore(world, snapshot(work));
    fluid.position.set(position.subarray(0, 3 * n));
    fluid.velocity.set(velocity.subarray(0, 3 * n));
    fluid.density.set(density.subarray(0, n));
    fluid.pressure.set(pressure.subarray(0, n));
    fluid.time = time;
    s.acceleration.set(next);
  }
  return {
    input,
    move,
    commit,
    close() {
      pending.delete(world);
      pending.delete(fluid);
    },
  };
}

/** Advance fluid and rigid bodies once using two-way no-slip boundary forces.
 * Pass a synchronous WASM stepper to integrate the rigid part in AssemblyScript. */
export function stepCoupledFluid(
  s: FluidCoupling,
  dt: number,
  advance: typeof step = step
): FluidCouplingReport {
  const trial = prepareCoupling(s, dt, advance);
  try {
    const { state, count } = trial.input;
    Object.assign(state, sample(state, state.position));
    extrapolate(trial.input);
    const all = advanceFluidParticles(state, dt, count);
    const force = all.slice(3 * count).map((a) => a * state.particleMass);
    const { output, report } = trial.move(force);
    Object.assign(output.state, sample(output.state, output.state.position));
    trial.commit(output);
    return report;
  } finally {
    trial.close();
  }
}
