import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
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
