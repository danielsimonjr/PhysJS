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
