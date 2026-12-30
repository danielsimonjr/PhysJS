import { bodyPose, directionToWorld, directionToLocal } from './collision/pose';
import { add, cross, scale, sub } from './collision/vector';
import { requireSlot } from './world/handles';
import { readWorldVector } from './world/planar';
import type { BodyHandle, World, NumericInput } from '@danielsimonjr/physjs-core';
import { getLinearVelocity, getMass } from './world/bodies';

/** SI bindings for UPT evaluateNumerical and the physical target including its prefactor. */
export interface UptObservation {
  readonly id: 'CE-momentum' | 'CE-kinetic-energy';
  /** Zero-based world axis for signed momentum, null for total translational energy. */
  readonly axis: number | null;
  readonly inputs: {
    readonly dimension: number;
    readonly tensors: ReadonlyMap<string, number>;
  };
  readonly prefactor: number;
  readonly target: number;
}

function sample(world: World, body: BodyHandle) {
  const mass = getMass(world, body);
  const velocity = getLinearVelocity(world, body);
  if (!(mass > 0 && Number.isFinite(mass)) || !velocity.every(Number.isFinite)) {
    throw new RangeError('expected finite positive mass and finite linear velocity');
  }
  return { mass, velocity };
}

/** Bind the current body to UPT classical mechanics scalar ASTs, in axis order then energy. */
export function uptMechanics(world: World, body: BodyHandle): UptObservation[] {
  const { mass, velocity } = sample(world, body);
  const dimension = velocity.length;
  const rows = velocity.map<UptObservation>((v, axis) => ({
    id: 'CE-momentum',
    axis,
    inputs: {
      dimension,
      tensors: new Map([
        ['mass', mass],
        ['velocity', v],
      ]),
    },
    prefactor: 1,
    target: mass * v,
  }));
  const speed = Math.hypot(...velocity);
  rows.push({
    id: 'CE-kinetic-energy',
    axis: null,
    inputs: {
      dimension,
      tensors: new Map([
        ['mass', mass],
        ['speed', speed],
        // UPT 18 models the exponent as a dimensionless symbol.
        ['2', 2],
      ]),
    },
    prefactor: 0.5,
    target: speed >= 1 ? mass * speed * (speed / 2) : (mass * speed * speed) / 2,
  });
  if (!rows.every((row) => Number.isFinite(row.target))) {
    throw new RangeError('mechanics observation overflow');
  }
  return rows;
}

/** Rotation measurement for the Universal Physics Tensor representation. */
export interface UptRotationObservation {
  readonly id:
    'CE-rotational-kinetic-energy' | 'CE-angular-momentum' | 'CE-torque' | 'CE-moment-of-inertia';
  /** Principal axis for spin energy, world axis for the other rows. Planar rotation uses Z (2). */
  readonly axis: number;
  readonly inputs: UptObservation['inputs'];
  readonly prefactor: number;
  readonly target: number;
}

/** Current spin and orbital observables about a fixed world origin, in SI units.
 * The torque rows include the moment of one-step and persistent forces at the mass centre.
 * Total torque also includes the torque accumulator. Gravity and solver impulses are excluded.
 */
export function uptRotation(world: World, body: BodyHandle, origin?: NumericInput) {
  const { mass, velocity } = sample(world, body);
  const pose = bodyPose(world, body);
  const r =
    origin === undefined
      ? [...pose.position]
      : sub(pose.position, readWorldVector(world, 'origin', origin));
  const { fields } = world.bodies;
  const i = 3 * requireSlot(world.bodies, body);
  const triple = (field: Float64Array) => Array.from(field.subarray(i, i + 3));
  const moments = triple(fields.inertia);
  const omega = directionToLocal(pose, triple(fields.angularVelocity));
  const held = world.bodies.persistentLoads?.get(body);
  const force = held ? add(triple(fields.force), held.force) : triple(fields.force);
  const momentum = scale(world.dims === 2 ? [...velocity, 0] : velocity, mass);
  const orbital = cross(r, momentum),
    forceMoment = cross(r, force);
  const rows: UptRotationObservation[] = [];
  const localSpin = [0, 0, 0];
  let rotationalEnergy = 0;
  for (const axis of world.dims === 2 ? [2] : [0, 1, 2]) {
    const inertia = moments[axis]!,
      speed = omega[axis]!;
    if (!(inertia > 0 && Number.isFinite(inertia)))
      throw new RangeError('expected finite principal inertia');
    localSpin[axis] = inertia * speed;
    const energy = localSpin[axis]! * (speed / 2);
    rotationalEnergy += energy;
    const j = (axis + 1) % 3,
      k = (axis + 2) % 3;
    const radius = Math.hypot(r[j]!, r[k]!);
    // Signed projection on the unit tangent to the circle about this world axis.
    const tangent = (v: number[]) =>
      radius === 0 ? 0 : (r[j]! / radius) * v[k]! - (r[k]! / radius) * v[j]!;
    function bind(
      id: UptRotationObservation['id'],
      target: number,
      tensors: Record<string, number>,
      prefactor = 1
    ) {
      if (!Number.isFinite(target) || !Object.values(tensors).every(Number.isFinite))
        throw new RangeError('rotational observation overflow');
      rows.push({
        id,
        axis,
        inputs: { dimension: world.dims, tensors: new Map(Object.entries(tensors)) },
        prefactor,
        target,
      });
    }
    bind(
      'CE-rotational-kinetic-energy',
      energy,
      { 'moment-of-inertia': inertia, 'angular-velocity': speed, '2': 2 },
      0.5
    );
    bind('CE-moment-of-inertia', mass * radius * radius, { mass, radius, '2': 2 });
    bind('CE-angular-momentum', orbital[axis]!, { radius, p: tangent(momentum) });
    bind('CE-torque', forceMoment[axis]!, { radius, force: tangent(force) });
  }
  const spin = directionToWorld(pose, localSpin);
  const angularMomentum = add(orbital, spin);
  const torque = add(
    forceMoment,
    held ? add(triple(fields.torque), held.torque) : triple(fields.torque)
  );
  if (![...angularMomentum, ...torque, rotationalEnergy].every(Number.isFinite))
    throw new RangeError('rotational observation overflow');
  return { rows, spin, orbital, angularMomentum, rotationalEnergy, torque };
}

// Decode binary64 directly so even subnormal samples retain their exact real value.
function leanReal(x: number): string {
  if (x === 0) return '0';
  const data = new DataView(new ArrayBuffer(8));
  data.setFloat64(0, Math.abs(x));
  const bits = data.getBigUint64(0);
  const exponent = bits >> 52n;
  let significand = bits & ((1n << 52n) - 1n);
  if (exponent !== 0n) significand += 1n << 52n;
  let power = (exponent || 1n) - 1075n;
  while (power < 0n && significand % 2n === 0n) {
    significand >>= 1n;
    power++;
  }
  if (x < 0) significand = -significand;
  return power < 0n
    ? '(' + significand + ' / ' + (1n << -power) + ')'
    : '(' + (significand << power) + ')';
}

/** Specialize Physlib's conditional free-particle momentum theorem to a sampled axis. */
export function physlibLean(world: World, body: BodyHandle, axis: number): string {
  const { mass, velocity } = sample(world, body);
  if (!Number.isInteger(axis) || axis < 0 || axis >= velocity.length) {
    throw new RangeError('axis outside world dimensions');
  }
  return `import Physlib.ClassicalMechanics.FreeParticle.Basic
import Mathlib.Tactic.NormNum

open ClassicalMechanics

namespace PhysJS

noncomputable def particle : FreeParticle :=
  ⟨${leanReal(mass)}, by norm_num⟩

noncomputable def sampledVelocity : ℝ := ${leanReal(velocity[axis]!)}

theorem momentum (q : Time → ℝ) (t₀ : Time)
    (law : ∀ t, particle.NewtonsSecondLaw q t)
    (smooth : ContDiff ℝ 2 q)
    (sample : particle.velocity q t₀ = sampledVelocity) :
    ∀ t, particle.linearMomentum q t = particle.mass * sampledVelocity := by
  obtain ⟨p, hp⟩ := particle.linearMomentum_conserved q law smooth
  intro t
  calc
    particle.linearMomentum q t = p := hp t
    _ = particle.linearMomentum q t₀ := (hp t₀).symm
    _ = particle.mass * sampledVelocity := by rw [FreeParticle.linearMomentum, sample]

end PhysJS
`;
}
