# Yielding in a coupled Timoshenko section

A composite member that twists under tension can acquire permanent twist or extension when either resultant reaches its yield limit. Use a [fully populated matrix (FPM) beam](FPM_BEAMS.md) with `plasticity` to model this at individual stations along a spatial member. Both `createSpatialBeam` and `createSparseSpatialBeam` support this material with static, transient and adaptive stepping, consistent or lumped inertia and directional damping.

Run [the example](../../examples/fpm-plastic.ts) with `bun examples/fpm-plastic.ts` after building. It loads a tapered-strength cantilever to 7 N and 0.055 N m, takes a checkpoint, restarts and releases the load. The residual extension is 2.94118 mm and the dissipated work is 0.0190686 J for this single-element discretization.

## Choosing the material

Set the following properties on an `FpmSpatialElement` in a `SpatialBeamInput`. Leave `plasticity` out to retain the elastic response. Each vector has six components ordered as axial, Y shear, Z shear, twist, Y bending and Z bending. Use the same reference line and local axes as the section matrices.

- `plasticity.yield` gives positive initial limits Y for the local resultants in N and N m.
- `plasticity.hardening` gives nonnegative isotropic slopes H. `plasticity.kinematicHardening` gives nonnegative backstress slopes K. Both default to zero and have units of N and N m².
- `endPlasticity` optionally overrides any of those vectors at B. Each entry interpolates linearly. This is independent of `endSection`, which varies the elastic and inertia matrices.
- `historyRule` defaults to `'converged'`. Select `'velocity-predictor'` to include a trial excursion extrapolated from the previous velocity before applying the implicit endpoint update. This affects dynamics only. It can introduce extra irreversible strain, especially for large steps. Keep the default for an endpoint return.

For local total strains e, signed plastic strains p and cumulative absolute increments a, the resultants are s = C(e − p). The six yield conditions are |sᵢ − Kᵢpᵢ| ≤ Yᵢ + Hᵢaᵢ. With d the increment of p, a increases by |d| componentwise. The [coupled return](COUPLED_COSSERAT.md) solves the simultaneous active constraints using the full C. This minimizes the sum of elastic energy, hardening energy ½Σ(Hᵢaᵢ² + Kᵢpᵢ²) and irreversible work ΣYᵢ|dᵢ|. The algorithmic tangent includes changes of all active strains and the member's geometric stiffness. For a diagonal law a monotonic uniaxial force F above yield gives p = (F − Y)/(H + K), provided H + K > 0. A perfectly plastic mechanism can have no unique load-controlled equilibrium.

The strain field uses the reference elastic interpolation throughout the step. The default `'equilibrated'` rule uses eight Gauss points per stiffness subdivision. The `'chrono-10'` rule uses four stations per element. Yielding can produce a narrow plastic zone within one interval. Refine the mesh to resolve it and check both displacements and section resultants. Equilibrium after yielding is enforced at nodes. A recovered point stress may vary between stations even with zero distributed load. These are generalized resultant bounds with linear hardening. They do not resolve fiber stresses, damage or warping.

## Results and transfer

Inspect `spatialBeamResponse(m).elements[i].fpmStations` or the sparse counterpart. Each `FpmPlasticStation` reports a fractional coordinate `t`, quadrature `weight` in metres, total and elastic strain, stress resultants, signed and accumulated plastic strains, tangent and energy densities. Use an actual station's `t` in `spatialBeamSection(m,i,t)` to retrieve position, local forces and moments and the station under `fpm`. Off-station history queries throw. Damping forces are reported separately by `spatialBeamDamping`.

The assembled response reports stored `elastic` and `hardening`, incremental `dissipated` and total `dissipation` in J. Evaluating a trial response leaves accepted history untouched. To measure work over a completed step, subtract cumulative totals before and after the step. A new trial at the accepted endpoint usually gives zero additional dissipation. A failed solve rolls back the entire history. Version 1 JSON and YAML scenarios accept these members in `spatial-beam` and `sparse-spatial-beam`. Use `spatialBeamCheckpoint` to transfer between the two on the same reference model. Changing limits, interpolation or mesh requires a new history.

## Project Chrono 10.0.0 controls

The [public tests](../../functions/tests/fpm-plastic.test.ts) include [native section data](../../functions/tests/fixtures/chrono-fpm-plastic-stations.csv), an [independent minimization](../../functions/tests/fixtures/chrono-fpm-plastic-minimum.csv) and [tip motion](../../functions/tests/fixtures/chrono-fpm-plastic-motion.csv). The full measurements below are two different controls. Chrono 10's `ChElementBeamTaperedTimoshenkoFPM` supplies elastic shape and section operators. Its `ChPlasticityCosseratLumped` is a separate section model.

For the station control, multiply the native `ShapeFunctionsTimoshenkoFPM` strain operator by the imposed end coordinates at each of the four Gauss points. Pass that strain and `GetKlawAtPoint` to `ChElasticityCosseratGeneric` and `ChPlasticityCosseratLumped`. Use the following unscaled parameters and linear ramp functions.

```text
Y = [8, .18, .15, .06, .036, .03]
H = [120, 1.4, 1.3, .24, .18, .13]
K = [50, .8, .42, .1, .09, .07]
```

A 1 m beam along X used diagonal stiffness [800, 12, 8, 2, 1.2, 1], the same section with C₀₃ = C₃₀ = 12, and the [fully coupled taper](../../functions/tests/fixtures/fpm-model.ts). Only the taper scales Y, H and K toward the tip by factors 0.6, 1.3 and 0.8. Five 20-increment paths with reversals covered extension, twist, bending, Y shear with bending and mixed loading. Across all 1,200 records, peak absolute strain difference was 8.61 × 10⁻¹⁶. A separate Python calculation minimized the incremental potential on measured strains by cyclic exact coordinate minimization. PhysJS agreed to 1.43 × 10⁻¹⁴ in resultants, 6.94 × 10⁻¹⁶ in signed history and 2.20 × 10⁻¹⁵ in accumulated history.

**Native differences matter.** Chrono returned stresses exceeding the programmed bounds by more than 10⁻¹⁰ in 243 records. The uncoupled bending path matched within 7 × 10⁻¹⁶ N m. On the diagonal Y-shear path the native return left Y shear elastic, giving a peak 0.122958 N difference. Coupled returns also differed, by up to 0.630206 N in axial force. PhysJS enforces the simultaneous yield conditions.

For whole-member dynamics, the native control used degree-one `ChElementBeamIGA`, one midpoint, lumped inertia, fixed root, unit line mass, rotary inertias [0.016, 0.006, 0.010], zero gravity and implicit Euler with a 2 ms step. Apply 13 N and 0.12 N m in X for 30 steps, release for 12, reverse for 38 and release for 30. The two prismatic sections each used 1, 2 and 4 elements. The table gives peak absolute tip differences in the 660 samples for both dense and sparse PhysJS solves.

| Section | History | Elements | Extension (m) | Twist (rad) |
| --- | --- | --- | ---: | ---: |
| Diagonal | Velocity predictor | 1 | 2.36 × 10⁻¹⁴ | 1.14 × 10⁻¹⁵ |
| Diagonal | Velocity predictor | 2 | 2.21 × 10⁻⁶ | 4.75 × 10⁻⁸ |
| Diagonal | Velocity predictor | 4 | 3.62 × 10⁻⁵ | 2.84 × 10⁻⁶ |
| Diagonal | Converged | 1, 2, 4 | 0.001417 | 0.000434 |
| Extension–twist | Velocity predictor | 1, 2, 4 | 0.001746 | 0.15724 |
| Extension–twist | Converged | 1, 2, 4 | 0.002036 | 0.15485 |

The close single-element diagonal match is specific to that motion. The predictor does not reproduce general native step history or remove the difference in coupled plasticity.
