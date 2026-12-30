# Material damping in finite-rotation beams

Use `cosserat.damping` to resist changes in extension, shear, twist or curvature. It works on [two-node members](COSSERAT_BEAMS.md) and [B-spline members](BEAM_SPLINES.md). By default a beam translating or spinning as a rigid body has zero instantaneous material damping. The existing model-level `damping` coefficient acts on momentum and can damp that motion too.

Run `bun run build` and `bun examples/beam-damping.ts`. The [example](../../examples/beam-damping.ts) strikes a quadratic cantilever with a 20 ms axial force and torsional couple. It compares the mechanical energy during free vibration with and without material damping. At 120 ms the damped and baseline runs retain 4.532 and 227.640 μJ respectively. Backward Euler contributes numerical dissipation in both runs.

## Configure a section

Use either coefficient set or both together. Omit `cosserat.damping` to disable this contribution. The same fields work in TypeScript, JSON and version 1 YAML scenarios using `spatial-beam` or `sparse-spatial-beam`. This member can replace the example member in the [Cosserat guide](COSSERAT_BEAMS.md).

```yaml
- nodes: [0, 1]
  up: [0, 1, 0]
  young: 1000
  shear: 400
  density: 1.25
  area: 0.8
  iy: 0.001
  iz: 0.002
  torsion: 0.003
  shearRigidity: [40, 24]
  cosserat:
    damping:
      linear: [14, 1.4, 0.9, 0.021, 0.032, 0.058]
      beta: 0.012
```

| Field | Units | Effect |
| --- | --- | --- |
| `cosserat.damping.linear[0..2]` | N s | Axial, Y shear and Z shear rates |
| `cosserat.damping.linear[3..5]` | N m² s | Torsion, Y bending and Z bending rates |
| `cosserat.damping.beta` | s | Stiffness-proportional damping, including off-diagonal couplings |
| `options.damping` | 1/s | Existing mass-proportional term across the model |

All numerical coefficients must be finite and nonnegative. The local matrix is D = diag(linear) + β C₀. C₀ is the virgin elastic stiffness at the station. It follows the interpolated [tapered section](COUPLED_COSSERAT.md) or the integrated stiffness of a [fiber mesh](FIBER_BEAMS.md). Yielding has no effect on D. The viscous stress acts in parallel with the elastic or elastoplastic resultants and stays outside the yield condition.

## Inspect the forces and loss

```ts
const response = cosseratDampingResponse(
  [800, 40, 24, 1.2, 1, 2],
  { beta: 0.012 },
  [0.5, 0, 0, 0, 0, 0]
)
// Axial resistance 4.8 N and power loss 2.4 W/m.
const loss = spatialBeamDamping(beam)
console.log(loss.power, loss.internal)
```

The independent response accepts six diagonal stiffnesses or a symmetric positive definite 6 by 6 matrix. The rate array uses 1/s for the first three entries and 1/(m s) for the last three. The returned `stress` is the local viscous force and moment vector. `power` is its dot product with the rates.

`spatialBeamDamping(beam, displacement?, rotation?, velocity?)` evaluates a trial state without changing the model. Omitted arrays use the current state. Each control has three displacements, one scalar-first unit quaternion and six world linear and angular velocity components. The returned `internal` vector is positive resistance, including reactions at fixed controls. The physical load applied to a free body has the opposite sign. The result includes

- `stations` with the compiled element index, normalized coordinate within the span, weight in metres and local material responses. Only damped members contribute.
- `power` in W, equal to the weighted sum of the station `mechanicalPower` values and to the dot product of velocity and `internal`. By default each station has `mechanicalPower` equal to its constitutive `power`.
- `velocityTangent` at fixed pose and `configurationTangent` at fixed world velocity, both including constrained controls. These are dense arrays for dense beams and CSR matrices for sparse beams. Use left rotation increments for configuration derivatives.

`spatialBeamResponse` and its sparse counterpart still report elastic and plastic response separately. The dissipation history there counts plastic work. To estimate viscous energy loss, integrate the power over accepted time steps, refining in time to check convergence. The instantaneous material query excludes model-level mass damping and numerical integration losses.

## Equations and checks

For the default `rateRule: objective`, let B map world velocities v to the six material rates. Each station contributes w Bᵀ D B v to the internal vector, with w the reference integration weight. This gives a symmetric positive semidefinite velocity derivative. Differentiating both occurrences of B at fixed v supplies the configuration derivative. The implicit step also differentiates the relative rotation logarithm that maps an end-pose change to angular velocity. The resulting Newton matrix can be nonsymmetric.

For `momentRule: variational`, B is the exact gradient of the discrete strains and curvatures. For `average`, use the rate dual to the same moment transfer as the elastic law. With section frame R, position r, translational velocity u, interpolated spin ω and primes denoting reference arc length derivatives,

```text
extension and shear rates = Rᵀ (u′ − ω × r′)
twist and bending rates   = Rᵀ ω′
```

The averaged rule interpolates angular velocities with the position basis. It can differ from the derivative of quaternion interpolation at finite rotations. Both rules annihilate instantaneous rigid motion and balance net force and moment. A finite backward difference of positions during a large rigid rotation can still have a spurious strain rate. Refine time steps for rapid spins. The quadrature order is the one selected for the elastic section. Underintegrated modes with zero sampled rate have zero material loss.

Static equilibrium ignores viscous resistance. Implicit Euler, adaptive implicit Euler and [adaptive SDIRK2](ADAPTIVE_SPATIAL.md) evaluate it within each nonlinear stage. The section has no extra time history. Checkpoints preserve the accepted motion and plastic history, and reject changes to material damping. Failed implicit solves leave the accepted state intact.

For the clamped one-metre two-node member above with only the tip X translation free, the tip has m = 0.5 kg, k = 800 N/m and c = 23.6 N s/m. Starting from zero displacement and 1 m/s, the exact displacement is exp(−γt) sin(ωt)/ω, with γ = c/(2m) and ω² = k/m − γ². At 40 ms, SDIRK2 step doubling gave the following errors. The norm combines the velocity error with 40/s times the displacement error.

| Maximum accepted interval | Error (m/s) |
| ---: | ---: |
| 10 ms | 0.00147725 |
| 5 ms | 0.000368400 |
| 2.5 ms | 0.0000919725 |

## Optional velocity-gradient replay

To reproduce Chrono 10's `ChElementBeamIGA` rate convention, use these options with the same section coefficients as the native model. The spline field applies only to higher-order members. Omit the field for the midpoint element.

```yaml
cosserat:
  momentRule: average
  spline: { degree: 3, rotationRule: span-log, massRule: equal }
  damping:
    rateRule: velocity-gradient
    beta: 0.012
```

**This replay option can add energy.** It requires the averaged moment rule. The [native rate calculation](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChElementBeamIGA.cpp#L559-L566) uses A v = (Rᵀ u′, Rᵀ ω′), omitting the section spin in the first three entries. The assembled force still includes the moment arm, giving w Bᵀ D A v. The velocity derivative can now be nonsymmetric. On each station, `rate` gives A v and `conjugateRate` gives B v. The signed loss `mechanicalPower` is (B v)ᵀ D A v. The independent section query takes a rate directly and only returns its constitutive power.

For example, on a straight one-metre X beam rotating at 1 rad/s about Z, let the Y velocity increase by 0.5 m/s from root to tip and set the Y coefficient to 1.4 N s. The material shear rate is −0.5/s and the velocity gradient is +0.5/s. The default rule dissipates 0.35 W. The replay rule gives a tip Y resistance of +0.7 N and a Z moment of −0.35 N m at each end. The signed loss is −0.35 W, matching the native energy input.

## Project Chrono 10.0.0 measurements

The external C++ control used `ChDampingCosseratLinear` with the six coefficients above and, in separate runs, `ChDampingCosseratRayleigh` with β = 0.012 s. The diagonal stiffness was (800, 40, 24, 1.2, 1, 2). A second matrix added the cross terms of the [coupled section](COUPLED_COSSERAT.md) at the first endpoint. The section checks used six unit directions and two mixed rates for each combination.

Each of the 32 [section observations](../../functions/tests/fixtures/chrono-damping-sections.csv) agreed within 8.89 × 10⁻¹⁶ N or N m. The beam check used a straight one-metre X span with degree 1 through 4, p integration points at degree p, three imposed poses and six velocity fields. It subtracted the moving native internal forces from the same pose with zero velocity and gyroscopic terms disabled. This isolates viscous resistance. Rotate the recorded nodal moments to world axes before comparing.

Across 144 fields, the replay option agreed within 1.47 × 10⁻¹⁴ N or N m and 8.0 × 10⁻¹⁵ W. The native resistance supplied energy in 24 fields. Under rigid spin with Z component 0.37 rad/s, the straight midpoint beam had 0.518 N of native Y tip resistance and zero net work. Objective damping kept every rigid-motion component below 3.53 × 10⁻¹⁵ N or N m, including the bent poses. Its peak overall difference from the native force and moment components reached 2.19 in SI units. The [velocity fixture](../../functions/tests/fixtures/chrono-damping-rates.csv) includes 54 fields, with 144 rows because each row represents one control.

The transient study used clamped one-metre cantilevers of degree 1, 2 and 3, one or two uniformly spaced spans, Greville controls, centered inertia as above, no gravity, lumped mass and gyroscopic terms enabled. PhysJS used equal spline mass sharing for all runs. The native solver was implicit Euler with sparse LU, 45 iterations and relative and absolute tolerances 10⁻¹¹ and 10⁻¹³. For both damping laws the tip received 10 positive steps, seven off, ten reversed and nine off, each 2 ms.

- The diagonal beam received 0.85 N on X and 0.021 N m about X. All three PhysJS conventions matched the 432 samples within 4 × 10⁻¹⁴ in the units below.
- The coupled beam received global force (0.85, −0.11, 0.069) N and local torque (0.002, −0.001, 0.003) N m. The table gives peak absolute errors over these 432 states. Position and velocity errors use the largest component. The rotation error uses the angle between orientations.

| Rate, moment and rotation rules | Position (m) | Rotation (rad) | Velocity (m/s) | Spin (rad/s) |
| --- | ---: | ---: | ---: | ---: |
| Objective, variational, cumulative | 6.306 × 10⁻⁵ | 8.633 × 10⁻⁴ | 0.002365 | 0.06662 |
| Objective, average, span-log | 6.306 × 10⁻⁵ | 8.633 × 10⁻⁴ | 0.002365 | 0.06662 |
| Velocity-gradient, average, span-log | 1.075 × 10⁻⁸ | 4.022 × 10⁻⁷ | 4.609 × 10⁻⁷ | 1.214 × 10⁻⁵ |

The [trajectory fixture](../../functions/tests/fixtures/chrono-damping-motion.csv) contains three complete 36-step runs. The [tests](../../functions/tests/beam-damping.test.ts) replay the cubic mixed case with the velocity-gradient rule. The convention accounts for most of the observed mixed-motion difference. The remaining dynamic discrepancy includes differences in rotational integration and solver behavior. These comparisons cover elastic beams with small transient rotations and larger imposed poses. They do not establish general agreement for strongly nonlinear viscous motion or combined plastic loading. The model has no frequency-dependent or hereditary rheology.
