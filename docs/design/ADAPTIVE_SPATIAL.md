# Adaptive dynamics of spatial beams and shells

`stepAdaptive(model, dt, options)` advances [spatial beams](SPATIAL_BEAMS.md), [spatial shells](SPATIAL_SHELLS.md) and [their sparse versions](SPARSE_SPATIAL.md) by a requested interval in seconds. It chooses internal step sizes by comparing a full step with two half steps. The same version 1 JSON and YAML scenarios work with either fixed or adaptive integration. Pass the integration controls at the call site.

On beams with [consistent spline inertia](SPLINE_INERTIA.md), the second SDIRK stage extrapolates linear and angular momenta at the mass integration points. This preserves the coupling between controls. A beam with plastic history uses adaptive backward Euler.

Run `bun run build` followed by `bun examples/adaptive-spatial.ts`. The [example](../../examples/adaptive-spatial.ts) applies combined force and torque to a [beam](../../examples/spatial-beam.yaml), then solves a separate [four-panel strip](../../examples/sparse-spatial-shell.json).

```ts
import { readFileSync } from 'node:fs';
import { loadContinuum, stepAdaptive } from '@danielsimonjr/physjs';

const s = loadContinuum(readFileSync('examples/sparse-spatial-shell.json', 'utf8'));
if (s.type !== 'sparse-spatial-shell') throw Error('Expected a sparse shell');
const report = stepAdaptive(s, 0.01, {
  relativeTolerance: 0.01,
  newton: { linear: { ordering: 'NATURAL' } },
});
console.log(report.accepted, report.rejected, s.displacement.at(-1));
```

The strip tip moves 0.01555693 m in Z. This run accepted 54 trial intervals and rejected 23. The [controller settings and diagnostics](CONTINUUM.md#adaptive-implicit-dynamics) apply, including `initialStep`, `maxStep`, `minStep`, `maxAttempts` and `AdaptiveStepError.report`. For sparse models, `newton.linear` accepts [spatial LU settings](SPARSE_SPATIAL.md#assembly-and-accuracy). The adaptive report counts stage solves. The fixed-step spatial APIs still provide individual LU reports.

## Pose and history

The default for elastic models is second-order `sdirk2`. The first-order `backward-euler` method is also available. Shells with cohesive interfaces or [plastic plies](SHELL_PLASTICITY.md) and [beams with plastic sections](COSSERAT_BEAMS.md) always use backward Euler, including during unloading. This preserves the chronological sequence of peak openings and plastic strains. Any attempt to select SDIRK2 for them raises an error.

Translations and world velocities follow the [two-stage SDIRK equations](CONTINUUM.md#implicit-stages-and-error-control). Rotations use products of unit quaternions. With γ = 1 − 1/√2, stage angular velocities ω₁ and ω₂, and Exp taking a world rotation vector in radians, the orientations are

```text
q₁ = Exp(γ h ω₁) q₀
q₂ = Exp(γ h ω₂) Exp((1 − γ) h ω₁) q₀
```

Each diagonal stage is an implicit spatial solve. For smooth angular velocity, the first omitted commutator is of order h³. Retries shorten steps when prescribed rotation changes or estimated turns approach π. Use `maxStep` to resolve rapid spin, reversals and changes of loading. The local beam and shell deformation limits still apply.

World loads, local torque components and pressure magnitudes remain constant over the call. Follower loads rotate during each stage. Support translations and rotation vectors interpolate from the last accepted targets to `prescribed` over the requested interval. Fully restrained rotations use the exponential of the interpolated vector. When the support rotation axis changes, the solver also checks its angular velocity using a first-order estimate because the reported velocity is an endpoint secant.

The controller takes the largest scaled error over free motion, plastic strains and interface history. The angular distance between two unit quaternions a and b is 4 asin(min(‖a − b‖, ‖a + b‖) / 2). The relative scale uses their larger principal rotation angle from the reference orientation. The metric treats opposite quaternion signs as the same orientation and crosses half turns continuously.

| Additional option | Default | Absolute error floor |
| --- | --- | --- |
| `rotationTolerance` | `displacementTolerance` | Angular distance in rad |
| `angularVelocityTolerance` | `velocityTolerance` | World angular velocity components in rad/s |
| `strainTolerance` | 1e−8 | Plastic strains and accumulated multipliers per depth, or signed and accumulated beam strains and curvatures |
| `separationTolerance` | 1e−8 | Peak effective separation per interface quadrature point in m |
| `damageTolerance` | 1e−6 | Fraction of interface stiffness lost |

A maximum opening may occur inside a step even when endpoint histories agree. The controller fits a quadratic to the instantaneous effective openings at the start, midpoint and end of the two-half-step path. An interior maximum above the sampled peak is checked against both separation and damage tolerances. It can trigger refinement. Only a converged sampled state may change the accepted damage. This estimate cannot detect every excursion between samples. Reduce `maxStep` around rapid contact or separation events.

On failure the original pose, velocity, reactions, clock, accepted load and support arrays, pressure, torque, plastic strains and damage history are unchanged. The requested targets remain available for retry. Angular step restrictions and failed Newton or sparse solves count towards `solverFailures`. A turn can be rejected before a stage solve starts.

## Independent checks

Run `cd functions && bun test tests/adaptive-spatial.test.ts`. The [regressions](../../functions/tests/adaptive-spatial.test.ts) include dense and sparse agreement, a curved panel with pressure, a support rotation exceeding one revolution, sign-equivalent quaternions, failed trials and a transient damage peak under completely prescribed motion.

### Noncommuting rotations

A tip with unit isotropic rotary inertia starts with angular velocity (1.7, 0, 0) rad/s. Its local torque is (0, 1.5, 0) N m. A negligible beam stiffness of 10⁻¹² gives the isolated-rotor limit. In body axes ω = (1.7, 1.5 t, 0). Independent SciPy DOP853 and RK45 integrations of q′ = q (0, ω) / 2 from the identity to 1 s agree to 5 × 10⁻¹⁵ per quaternion entry. The following runs use loose absolute tolerances to force the indicated step ceiling.

| Maximum step (s) | SDIRK2 angular error (rad) | Backward Euler angular error (rad) |
| ---: | ---: | ---: |
| 0.25 | 2.095e−3 | 1.498e−1 |
| 0.125 | 5.278e−4 | 7.366e−2 |
| 0.0625 | 1.325e−4 | 3.652e−2 |
| 0.03125 | 3.318e−5 | 1.818e−2 |

### Project Chrono 10.0.0 and analytical torsion

The native measurements use the [Euler beam and Reissner shell settings](SPARSE_SPATIAL.md#project-chrono-1000) on four elements. Start from rest under constant loads. Use PyChrono 10.0.0 with implicit Euler, sparse QR, one thread and zero gravity and damping. The finest comparison uses 5,120 steps to 20 ms on the beam and 2,560 steps to 10 ms on the strip. Each step is 3.90625 µs. PhysJS uses adaptive SDIRK2. These comparisons include differences in element kinematics, mass models and integration error.

For a pure 0.3 N m rotating X torque, set `load` to zero on the YAML beam. The four-mode lumped shaft has frequencies ωⱼ = 160 sin((2j + 1)π/16) rad/s for j = 0…3. Its tip twist is Σⱼ 200 (1 − cos(ωⱼ t)) / ωⱼ². At 20 ms this gives 0.10679407899 rad. Chrono gave 0.10675410162 rad at 1,280 steps and 0.10678407598 rad at 5,120 steps. First-order Richardson extrapolation gives 0.10679406744 rad. That extrapolation is an estimate.

| Relative tolerance | Accepted / rejected | PhysJS twist (rad) | Absolute error against modal solution (rad) |
| ---: | ---: | ---: | ---: |
| 0.01 | 16 / 6 | 0.10677177325 | 2.231e−5 |
| 0.001 | 26 / 4 | 0.10678742736 | 6.652e−6 |
| 0.0001 | 39 / 3 | 0.10679157108 | 2.508e−6 |

With the additional (0, −1, 0.75) N world force and relative tolerance 0.001, the tip displacement vectors differ by 45.2 µm and the principal rotation vectors by 0.664 mrad. For the strip with 1 N total tip force in Z and relative tolerance 0.01, the measured Z tip displacement is 0.015405216 m in Chrono and 0.015556926 m in PhysJS. Y rotations are −0.053749628 and −0.054178323 rad respectively. Tighter integration tolerances alone cannot remove model differences.

### Cohesive damage

Two 1 m × 0.2 m sheets separated by a cohesive interface start with zero gap. They have thickness 0.1 m and density 1 kg/m³. Normal and shear stiffnesses are 10,000 and 100 Pa/m. Strength is 100 Pa and fracture energy is 2.5 J/m². Under opposing 14 N forces, uniform separation z satisfies z″ = 1400 − 200000 z until z = 0.01 m. It then satisfies z″ = 50000 (z − 0.022) with initial speed √8 m/s. At 8 ms the exact opening is 0.017071068 m. Start with relative tolerance 0.01, displacement and opening floors 10⁻⁴ m, velocity floor 0.01 m/s and damage floor 0.02. Reducing these tolerances by factors of four gave 0.015076612, 0.016070336 and 0.016570736 m in 12, 24 and 47 accepted steps. The first-order method can require many steps near a damage transition.

A separate prescribed-motion test rotates both sheet directors through 0.6 rad while the midsurfaces stay 0.113 m apart in the direction of the midpoint normal. The start and end openings are below the 0.01 m onset. The maximum opening is 0.013 m. With purely absolute error control the computed peak was 0.012999997 m and the final damage was 0.28846132, compared with 0.28846154 analytically.
