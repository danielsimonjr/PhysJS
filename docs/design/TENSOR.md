# Scientific adapters

Both APIs sample a live body in a 2-D or 3-D world without stepping it. They
require a finite positive mass in kilograms and finite velocity in metres per
second. They throw `RangeError` for stale handles, missing mass properties,
static or kinematic bodies, or non-finite results. Set mass explicitly or
attach a collider with density before sampling. The adapters require no runtime
dependency on UPT or Lean.

## Universal Physics Tensor

`uptMechanics(world, body)` returns detached observations for the
[UPT mechanics registry](https://github.com/danielsimonjr/Universal-Physics-Tensor/blob/c264cd9682726dd2e92f41bb694b6bd1339a5dcd/src/canonical/entries/mechanics.ts).
Each `inputs` object satisfies UPT's `NumericalInputs` contract. Its `tensors`
field is a map, so convert it to entries before JSON serialization.

- `CE-momentum` occurs once per Cartesian axis in x, y, z order. Bind mass
  and signed velocity. The target is that component of momentum in kg m/s.
- `CE-kinetic-energy` occurs once with a null axis. Bind mass, Euclidean speed
  and the dimensionless exponent symbol `"2"`. The scalar AST in UPT 18.3.0
  omits the factor ½. Apply the row's prefactor once to compare with
  translational kinetic energy in joules. This excludes spin.

The following integration example uses `universal-physics-tensor@18.3.0`.
The chosen values have exactly representable results. For general speeds use
relative and absolute tolerances appropriate to the observable.

```ts
import { CANONICAL_EQUATIONS, evaluateNumerical } from 'universal-physics-tensor';
import { createWorld, addBody, uptMechanics, physlibLean } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, linearVelocity: [-3, 4] });
for (const row of uptMechanics(world, body)) {
  const entry = CANONICAL_EQUATIONS.find((e) => e.id === row.id);
  if (!entry?.scalarAst) throw Error(row.id);
  const { value } = await evaluateNumerical(entry.scalarAst, row.inputs);
  if (typeof value !== 'number' || value * row.prefactor !== row.target) throw Error(row.id);
}
console.log(physlibLean(world, body, 0));
```

This checks agreement on two classical, nonrelativistic observables. It cannot
establish that an integrator conserves energy over time.

## Physlib

Save the printed module as `Sample.lean` in a built
[Physlib checkout](https://github.com/danielsimonjr/physlib/blob/0f710d4f0ab6aee370a6b1dbc4a1ed154e3993ff/Physlib/ClassicalMechanics/FreeParticle/Basic.lean)
and run `lake env lean Sample.lean`. Each generated module uses the namespace
`PhysJS` and should be checked independently.

`physlibLean(world, body, axis)` specializes the one-dimensional
`ClassicalMechanics.FreeParticle.linearMomentum_conserved` theorem to a
zero-based world axis. The exporter decomposes binary64 mass and velocity into
exact rational literals, identifying both signed zeros with zero. For example,
the nearest binary64 value to 0.1 becomes 3602879701896397 / 36028797018963968.

The result states that any twice continuously differentiable free trajectory
matching the sampled component at a reference time has constant momentum equal
to mass times that sample. The free-particle law and the match to the trajectory
are explicit hypotheses. The exporter neither proves those hypotheses for a
simulation nor verifies floating-point integration, impacts, damping, or forces.

### Independent Lean check

An isolated Lake project used Lean 4.36.0, the pinned Physlib sources above and [Mathlib fc4f59e5](https://github.com/leanprover-community/mathlib4/tree/fc4f59e577feb1a4956671bc04ac18aaaf8cd842). The nine Physlib modules needed for the import were compiled from source against the official Mathlib cache. Each unmodified export compiled separately to an `.olean` file. These are the inputs to `addBody` in zero gravity and the axis passed to `physlibLean`.

| Module | Mass (kg) | Velocity (m/s) | Axis |
| --- | ---: | --- | ---: |
| Sample | 2 | `[-3, 4]` | 0 |
| Rational | 0.1 | `[0, Number.MIN_VALUE, -1.25]` | 2 |
| Subnormal | 0.1 | `[0, Number.MIN_VALUE, -1.25]` | 1 |
| Zero | 0.1 | `[-0, Number.MIN_VALUE, -1.25]` | 0 |

The example also passed `lake env lean Sample.lean`. In a module importing the compiled sample, `#print axioms PhysJS.momentum` reported `propext`, `Classical.choice` and `Quot.sound`. No admitted proof was used. The result depends on the free trajectory and regularity hypotheses above.

## Spin and orbital motion

`uptRotation(world, body, origin?)` samples a dynamic body about a fixed point in the world. The origin defaults to zero. Supply two coordinates in a planar world and three in a spatial world. Each active principal moment of inertia must be finite and positive. The result includes world xyz vectors for spin, orbital and total angular momentum in kg m²/s, the rotational energy in J and applied torque about the origin in N m. Planar angular quantities use component 2 (Z).

```ts
import { addBody, applyForceAtPoint, createWorld, uptRotation } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2 });
const body = addBody(world, {
  type: 'dynamic', mass: 2, inertia: [3], position: [5, 6],
  linearVelocity: [-1, 4], angularVelocity: [-2],
});
applyForceAtPoint(world, body, [2, 5], [6, 6]);
const result = uptRotation(world, body, [2, 2]);
console.log(result.spin[2], result.orbital[2], result.angularMomentum[2]); // -6, 32, 26
console.log(result.rotationalEnergy, result.torque[2]); // 6, 12
```

Evaluate each entry of `result.rows` with the same UPT loop as above. The `axis` field has different meanings for the two coordinate frames.

| UPT equation | Frame | Meaning |
| --- | --- | --- |
| CE-rotational-kinetic-energy | Body | ½ Iᵢ ωᵢ² for a principal axis. Sum these rows for spin energy. |
| CE-moment-of-inertia | World | Parallel-axis contribution m r⊥² from the centre of mass, excluding intrinsic inertia. |
| CE-angular-momentum | World | Signed orbital component (r × mv)ᵢ. The `p` input is the signed tangential momentum. |
| CE-torque | World | Moment of the force accumulator about the origin. The `force` input is its signed tangential component. |

Here r runs from the supplied origin to the centre of mass. The tangential projection is zero on the axis. The `torque` vector also includes the applied torque accumulator. Gravity, damping and solver impulses are outside this load measurement. Sample it after applying loads and before the step clears them.

A separate installation of UPT 18.3.0 evaluated the 7 planar and 16 spatial rows from both adapters on moving, rotating bodies with applied forces. Across these two examples the largest absolute numerical difference after applying the prefactor was 1.43e−14 in the corresponding SI units.

### Asymmetric free rotation

[Captured samples](../../functions/tests/fixtures/chrono-spin.json) use Chrono 10.0.0 ChSystemNSC with no gravity, a free 2 kg ChBody, initial position (2, 1, −1) m, velocity (−0.25, 2, −0.5) m/s, diagonal inertia (1, 2, 2.5) kg m², identity orientation and angular velocity (1, 2, 3) rad/s. Record the parent-frame angular velocity every 0.125 s for half a second. Compute spin momentum by multiplying local angular velocity by the local inertia tensor and rotating the result to the world frame. Use half its dot product with world angular velocity for spin energy.

The [test](../../functions/tests/rotation-observations.test.ts) runs the PhysJS angular-momentum integrator at 1 ms and 0.25 ms. The maximum component difference in angular velocity stays below 0.003 and 0.00075 rad/s respectively. It checks both the sampled Chrono energies and conservation of total angular momentum independently.
