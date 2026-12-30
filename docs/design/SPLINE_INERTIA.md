# Consistent inertia for Cosserat splines

A force at the end of a flexible spar can accelerate neighboring controls and spin an offset mass center. Use `cosserat.spline.massRule: 'consistent'` to capture both effects. This option couples all controls active on a span and updates the inertia with the moving director field. The existing `integrated` and `equal` rules continue to lump mass at controls. All three accept independent centroid offsets and inertia axes.

Run `bun run build` and `bun examples/spline-inertia.ts` for the [axial pulse example](../../examples/spline-inertia.ts). It compares a centered spar and an eccentric spar under the same axial load with both lumped and consistent mass. After the 18 ms pulse and 12 ms of free motion, the centered cases have zero lateral displacement. The consistent eccentric tip has moved 0.440 mm along X, 0.128 mm along Y and −0.212 mm along Z.

## Model input

Add these fields to a [spline member](BEAM_SPLINES.md) in a dense or sparse version 1 spatial beam. JSON and YAML use the same options.

```yaml
massCenter: [0.025, -0.037]
massInertia: [0.0018, 0.0036]
massProduct: 0.0004
massAngle: 0
cosserat:
  spline:
    degree: 2
    massRule: consistent
```

`massCenter` gives local Y and Z coordinates in metres, measured from the spline centerline. `massInertia` gives **centroidal** moments per reference length in kg m about the mass Y and Z axes. They default to density times the area moments. Their sum gives the polar moment. The off-diagonal in this frame is minus the signed `massProduct`. The tensor must be positive definite. `massAngle` rotates the inertia axes about section X without rotating the center offset. See [beam mass conventions](BEAM_MASS.md) and [principal axes](BEAM_AXES.md).

Use ordinary and spline members, independent point masses and nodal rotary inertias together. The consistent path keeps the ordinary contributions and adds each distributed station once. The `mass` and `rotaryProducts` arrays give equivalent reference lumps for diagnostics. A model with any consistent member stores gravity separately in `model.eccentric!.gravity`, even when all mass centers lie on the centerline. In this case `model.load` holds the applied nodal actions without weight. Clearing the load preserves gravity. Clear the acceleration separately to disable gravity.

## Inspecting the operator

```ts
import { spatialBeamMass, type SparseSpatialBeam } from '@danielsimonjr/physjs';

function report(beam: SparseSpatialBeam) {
  const { matrix, kinetic, momentum, gravity } = spatialBeamMass(beam, [0, -9.81, 0]);
  console.log(matrix.nnz, kinetic, momentum, gravity);
}
```

`spatialBeamMass(beam, acceleration?)` returns a snapshot in world coordinates, with constrained rows and columns retained. The dense path returns a nested matrix. The sparse path assembles local blocks directly into CSR. The six entries for each control are translations followed by rotations. `momentum` is the mass matrix applied to the current velocity. `kinetic` is half its inner product with velocity. The returned `gravity` is the generalized force induced by the supplied acceleration, which defaults to zero and does not change the model. The per-node `spatialBeamInertia` query requires a purely lumped beam because a distributed system has no unique independent inertia at one node.

## Mechanics and time integration

A degree p spline uses **p+1 mass quadrature points** per nonempty span, even when stiffness uses reduced quadrature. The rule integrates products of degree p shapes exactly on a straight span with constant parameter speed. Using p points for both matrices would leave at least one unconstrained translation field with zero sampled mass on a single span.

At a mass station let Nᵢ be the position basis, R the interpolated frame, c the current world vector from centerline to mass center and Sᵢ the derivative mapping control angular velocity to world section spin. The same director interpolation defines inertia and the section frame, including on initially curved nets.

```text
Ω = Σ Sᵢ ωᵢ
V = Σ Nᵢ vᵢ + Ω × c
T = ½ Σ w (μ V·V + Ω·I Ω)
```

Here μ is the line mass, I the rotated centroidal tensor per reference length and w the integration weight in metres. Each term in the mass operator is a symmetric pullback of the translational and rotational kinetic energies. Distinct controls are coupled. Gravity uses the same centroid velocity derivative, including the moment of weight about the line. Rotary inertia and the applied gravity moment rotate during the solve.

Backward Euler advances the world linear momentum of the mass center and the world spin momentum about that center at each integration point. The residual projects both changes through the current velocity derivatives. Its tangent differentiates the logarithmic time increment, the orientation, the tensor, the centroid arm and the spin projection. Material response, mass-proportional damping and support reactions enter the same Newton system. A failed solve leaves the accepted state untouched.

Elastic beams also support adaptive SDIRK2. The second stage extrapolates the station momenta before evaluating their projection in the new orientation. A beam with plasticity continues to use [adaptive backward Euler](ADAPTIVE_SPATIAL.md). The integration stages remain private. [Checkpoints](COSSERAT_BEAMS.md) restore accepted controls and material histories across dense and sparse solvers with the same inertia formulation.

## Checks independent of Chrono

A one-metre quadratic Bernstein beam with line mass 1 kg/m and EA = 800 N has these exact axial blocks after clamping its first control.

```text
M = [ 2/15   1/10 ]      K = 800/3 [  4  −2 ]
    [ 1/10    1/5 ]                [ −2   4 ]
```

The low mode has angular frequency 44.5956204 rad/s. At zero displacement initialize the two free X velocities to (0.913552873, 1) m/s. The tip then has displacement sin(ωt)/ω and velocity cos(ωt) in SI units. The [tests](../../functions/tests/spline-inertia.test.ts) compare the state at 20 ms while halving the SDIRK2 step cap from 10 to 5 to 2.5 ms. Loose controller tolerances ensure the prescribed steps are accepted with the normal pair of half steps. A fourth run at 1.25 ms confirms second-order convergence.

| Step cap (ms) | Accepted steps | Speed error hypot(ω Δu, Δv) (m/s) | Observed order |
| ---: | ---: | ---: | ---: |
| 10 | 2 | 0.00178641744 | — |
| 5 | 4 | 0.000447898973 | 1.9958 |
| 2.5 | 8 | 0.000112055804 | 1.9990 |
| 1.25 | 16 | 0.0000280190161 | 1.9997 |

Other checks integrate the kinetic energy of a rigidly spinning eccentric beam, differentiate the motion of mass centers and directors on a curved net, perturb the static and dynamic inertial residuals and recover free fall in a system with point, ordinary and distributed mass. The static supports on that system balance the full generalized weight.

## Project Chrono 10.0.0 controls

The external C++ experiment used `ChElementBeamIGA` and `ChInertiaCosseratAdvanced`. Use a straight one-metre beam on X with controls at Greville abscissae. The material is the [spline example](BEAM_SPLINES.md) without plasticity. Set both native integration counts to p+1, enable gyroscopic terms and choose `ChElementBeamIGA::lumped_mass` for each comparison. The line mass is 1 kg/m. The offsets (y, z) are (0,0), (+0.025,−0.037) and (−0.025,+0.037) m. Supply the native moments **about the beam line** as (0.0018+z², 0.0036+y², 0.0004+yz) for Jyy, Jzz and Jyz.

### Mass and weight

Five consistent models used degrees 2, 3 and 4 with one to three spans. Two lumped models used degree 3 and three spans. The three-span knots are 0.27 and 0.71. The two-span quartic knot is 0.43. First measure the reference state. Then apply the common rotation vector (0.39,−0.48,0.21) rad. Finally apply that same rotation to a control net with Y displacement 0.125x(1−x) and director rotation vector (0.47x,−0.2x(1−x),0.35x²), with x the initial X coordinate in metres.

For each span call `ComputeKRMmatricesGlobal` with factors (0,0,1) and `ComputeGravityForces` with acceleration (0.8,−2.1,3.7) m/s². Transform the native angular rows and columns from control-local to world axes before assembly. The [matrix fixture](../../functions/tests/fixtures/chrono-spline-mass.csv) and [pose and gravity fixture](../../functions/tests/fixtures/chrono-spline-frames.csv) contain the three poses of the quadratic three-span model and the bent pose of one lumped model. The full experiment produced 23,112 entries and 114 control loads. PhysJS used `span-log` rotations, `average` internal moments and either `consistent` or `equal` mass.

| Configuration | Matrix entries | Peak entry difference in SI | Peak gravity force difference (N) | Peak gravity couple difference (N m) |
| --- | ---: | ---: | ---: | ---: |
| Consistent, uniform rotations | 10,224 | 2.09e−16 | 9.44e−16 | 2.09e−17 |
| Consistent, bent | 5,112 | 3.97e−4 | 9.44e−16 | 0.001398 |
| Lumped, all poses | 7,776 | 5.56e−17 | 2.23e−16 | 1.39e−17 |

On a bent eccentric net, the native matrix's mixed blocks differ from their transposes by up to **0.0007572 kg m**. This is visible directly in the native fixture. PhysJS retains a symmetric kinetic-energy matrix. The two approaches also differ in how they project rotation through a varying director field.

### Transient motion

Use one or two spans with degree 2 or 3. The two-span interior knot is 0.39. Clamp the first control. Run `ChSystemSMC` with sparse LU, implicit Euler, no gravity or damping and 32 steps of 2 ms. Apply 0.8 N and 0.002 N m along X to the last control through step 9. Release through step 15, reverse through step 24 and release again. Repeat with each offset and both mass rules. Record displacement, scalar-first quaternion, linear velocity and world angular velocity. The [trajectory fixture](../../functions/tests/fixtures/chrono-spline-inertia.csv) contains three of these 24 runs.

With `span-log` rotations and `average` moments the peak absolute differences over 768 states were as follows. Position and rate errors are component maxima. Orientation error is the relative quaternion angle.

| Configuration | States | Displacement (m) | Angle (rad) | Velocity (m/s) | Spin (rad/s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Consistent, centered | 128 | 7.33e−16 | 1.56e−15 | 5.15e−14 | 1.96e−16 |
| Lumped, centered | 128 | 8.15e−16 | 1.12e−15 | 4.30e−14 | 2.05e−16 |
| Consistent, eccentric | 256 | 1.43e−5 | 4.65e−5 | 5.91e−4 | 0.002291 |
| Lumped, eccentric | 256 | 1.88e−6 | 3.99e−6 | 8.16e−5 | 0.000149 |

With the default cumulative interpolation and variational moments, eccentric consistent motion differed by up to 1.43e−5 m and 4.63e−5 rad. The centered axial and torsional cases are especially simple because every control spins about X. The eccentric controls exercise bending and transverse acceleration. The matrix and time histories above show the remaining differences. No equivalence is assumed for other geometries or time steps.

## Limits

Consistent mass is available on the higher-order spline formulation. Ordinary and two-node spatial members retain nodal mass. Each spline has a uniform mass section. Tapered inertia, rational weights and periodic geometry remain outside this model. Large offsets relative to small centroidal moments can lose positive definiteness in floating point. The spatial initializer checks the equivalent centroidal inertia. Verify convergence in space and time for the actual section and load history.
