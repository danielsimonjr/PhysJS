# Pressure-dependent plasticity in solids

Use the Drucker–Prager law where compressive confinement increases the shear stress needed for yielding. Choose associated flow or [control dilation independently](#independent-dilation). Each tetrahedron can choose its own law. Omitting `druckerPrager` retains [J2 plasticity](SOLID_MECHANICS.md#small-strain-j2-plasticity). Trusses support axial plasticity only.

## Loading and unloading a specimen

Run `bun run build` followed by `bun examples/drucker-prager.ts`. The [script](../../examples/drucker-prager.ts) loads a [small-strain YAML specimen](../../examples/drucker-prager.yaml) and a [finite-strain JSON specimen](../../examples/finite-drucker-prager.json), pulls each x tip in tension and releases the load. Both have 1 m edges on the coordinate axes, Poisson ratio 0.25 and a cone slope of 0.6.

| Model | Tip load (N) | Loaded length (m) | Released length (m) | Released width (m) | Plastic dilation | Dissipated (J) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Small strain | 18.333333 | 1.002100 | 1.001000 | 0.999750 | 0.0005 | 0.016667 |
| Finite strain | 7.172566 | 1.161834 | 1.105171 | 0.975310 | 0.05 | 0.666667 |

The following element works with all four version 1 scenario types, `plastic`, `sparse-plastic`, `finite-plastic` and `sparse-finite-plastic`. Each uses the existing [static, backward Euler and adaptive stepping APIs](SOLID_MECHANICS.md#finite-strain-j2-plasticity). Keep the model between solves to retain accepted history. JSON and YAML describe the initial model.

```ts
const element = {
  type: 'tetra',
  nodes: [0, 1, 2, 3],
  density: 1, // kg/m³
  young: 1000, // Pa
  poisson: 0.25,
  yieldStress: 40, // Pa
  hardening: 100, // Pa
  druckerPrager: { frictionAngle: Math.atan(0.6), calibration: 'tension' },
} as const;
```

## Stress convention and calibration

The mean stress p is **positive in tension**. With deviator s and q = √(3 s ∶ s / 2), yielding starts at q + m p = k R. Here m = tan(φ), R = σ₀ + H α, σ₀ is the positive `yieldStress`, and H is the nonnegative `hardening` slope. Omitting H gives perfect plasticity. Small strains use Cauchy stress, finite strains use Kirchhoff stress. Enter the Drucker–Prager slope angle φ as `frictionAngle` in radians, 0 ≤ φ < π/2. Converting a Mohr–Coulomb material requires a separate fit.

| `calibration` | k | Meaning of R | Chrono 10 `SetDPType` |
| --- | ---: | --- | ---: |
| `shear` (default) | 1 | q at zero mean stress, or √3 times the pure shear stress magnitude | 3 |
| `tension` | 1 + m/3 | Uniaxial tensile strength | 1 |
| `compression` | 1 − m/3 | Uniaxial compressive strength magnitude, requires m < 3 | 2 |

Under a uniaxial stress of magnitude T and sign d = ±1, q = T and p = d T/3. The corresponding calibration sets k = 1 + d m/3, giving T = R on the yield surface. Associated flow then gives axial plastic strain d α and transverse plastic strains (−d/2 + m/3) α / k on a monotonic path. In finite strain these are logarithmic plastic stretches. For the finite example, T = 50 Pa gives α = (50 − 40)/100 = 0.1. Adding the elastic logarithmic strain 50/1000 gives an axial stretch exp(0.15). The required force is 50 / (6 exp(0.15)) N. Unloading leaves axial and transverse stretches exp(0.1) and exp(−0.025).

## Independent dilation

Specify `druckerPrager.dilationAngle` ψ in **radians** to control permanent expansion separately from strength. Use 0 ≤ ψ ≤ φ. Omitting ψ or setting ψ = φ gives associated flow. Zero dilation gives isochoric plastic flow. With n = tan(ψ), the plastic strain increment follows the stress gradient of q + n p. The yield condition still uses m = tan(φ).

```ts
const material = {
  ...element,
  druckerPrager: {
    frictionAngle: Math.atan(0.6),
    dilationAngle: Math.atan(0.2),
    calibration: 'tension',
  },
} as const;
```

Run [`bun examples/dilation.ts`](../../examples/dilation.ts) after building. It uses a [small-strain YAML model](../../examples/dilation.yaml) and a [finite-strain JSON model](../../examples/finite-dilation.json) with the same tensile stress targets as above. Both use sparse assembly and 32 increments for each loading and unloading ramp.

| Model | Tip load (N) | Loaded length (m) | Released length (m) | Released width (m) | Plastic dilation | Dissipated (J) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Small strain | 18.333333 | 1.001989 | 1.000889 | 0.999639 | 0.000167 | 0.015432 |
| Finite strain | 7.252706 | 1.148996 | 1.092959 | 0.964533 | 0.016667 | 0.650832 |

For monotonic uniaxial loading with the matching calibration, λ = α / k. The axial plastic strain is (d + n/3) λ and each transverse component is (−d/2 + n/3) λ. At 50 Pa tensile Kirchhoff stress, α remains 0.1. The permanent logarithmic volume change drops from 0.05 to 1/60. The loaded axial stretch is exp(0.05 + 0.088889), so attaining the same stress now requires a slightly larger tip load.

## History and integration

The response of a Drucker–Prager tetrahedron includes `druckerPrager.meanStress`, `plasticVolumetricStrain`, `yieldFunction` and `branch`. `yieldFunction` is the corrected q + m p − k R in Pa. A negative value is inside the cone. Inspect a proposed displacement with a response call before solving to distinguish `cone` and `apex` returns. Re-evaluating an accepted boundary point uses `elastic` and zero `increment` for unloading.

1. Compute trial pₜ and qₜ with the preceding accepted history. In finite strain the trial mean is K (log J − log Jₚ) for bulk modulus K and volume ratio J.
2. For a positive excess Y = qₜ + m pₜ − k R beyond roundoff, start with Δλ = Y / D, where D = 3μ + K m n + k² H and μ is the shear modulus. The corrected mean is pₜ − K n Δλ. On the smooth cone, scale the deviator by 1 − 3μ Δλ / qₜ.
3. When m > 0 and 3μ Δλ ≥ qₜ, set q = 0 at the tensile apex. For K m n + k² H > 0, replace Δλ with (m pₜ − k R) / (K m n + k² H) and use the corrected mean k (R + H k Δλ) / m. This removes the entire trial deviator even when the initial shear is tiny.
4. Increase `equivalentPlasticStrain` α by k Δλ. This hardening coordinate is conjugate to R for associated flow. At the apex α can increase even in pure hydrostatic loading. The dilatation tr εᵖ in small strain or log Jₚ in finite strain equals n α / k. The inverse plastic metric has determinant exp(−2 n α / k).

With zero dilation and H = 0 the material can neither reduce pₜ nor expand its cone. The solver uses the cone limit at m pₜ = k R. It rejects trials above the apex and rolls back a failed call. With H > 0 and zero dilation the apex can move by increasing α without accumulating any plastic volume or hydrostatic plastic work.

### Work and dissipation

For m > 0 define w = n / m. For m = 0 use w = 1. Combining the yield equation with the plastic flow rule gives this expression for the plastic work increment per reference volume.

```text
(q + n p) dλ = w R dα + (1 − w) q dλ.
```

PhysJS stores w H α² / 2 as hardening energy and counts w σ₀ α + (1 − w) W as dissipation per reference volume. This choice stores only the hardening share supported even at the tensile apex and keeps dissipation nonnegative under compression and tension. Associated flow gives the original H α² / 2 and σ₀ α. For non-associated flow the history and element response include `deviatoricPlasticWork` W in Pa, the sum of the corrected q times Δλ on each accepted increment. This backward Euler quadrature is first order. Elastic unloading preserves W. Adaptive stepping includes W / σ₀ in its `strainTolerance` check.

An [analytical work test](../../functions/tests/dilation.test.ts) prescribes small-strain simple shear from first yield to engineering shear 0.2. With k = 1, E = 1000 Pa, ν = 0.25, σ₀ = 40 Pa, H = 100 Pa, m = 0.6 and n = 0.2, the cone gives q = 40 + 180 α and α = (400 √3 × 0.2 − 40)/1380. Hence W = 40 α + 90 α² = 3.31604448 Pa. Equal plastic increments give an overestimate of exactly 90 α² / N for N increments. At 8, 32 and 128 increments the computed values were 3.373434, 3.330392 and 3.319631 Pa.

### Tangent and solver selection

The dense and CSR assemblers differentiate the same stress update. On the smooth cone the mixed terms of the material tangent are −3μ K (m N ⊗ I + n I ⊗ N) / D with N = sₜ / qₜ. Different slopes generally give a nonsymmetric tangent and no scalar incremental potential. A model containing even one non-associated region uses residual-based Newton backtracking and LU. This selection also applies to elastic steps of that model. Sparse LU assembles the free tangent directly and accepts [ordering and refinement controls](SOLID_MECHANICS.md#current-volume-force-convention). Sparse associated flow with reference-volume forces retains MINRES.

The [associated tests](../../functions/tests/drucker-prager.test.ts) check the two derivatives of the incremental energy. The [independent dilation tests](../../functions/tests/dilation.test.ts) check the full force derivative after a change of loading direction on the cone and at the apex, backward Euler inertia, objective stress rotation, mixed J2 regions, unloading, rejected adaptive steps and Newton rollback.

A 128 × 1 × 1 m traction specimen uses 768 tetrahedra and 1028 free axes. At a uniform axial stress of 110 Pa the largest displacement errors were below 6 × 10⁻¹⁴ m at small strain and 9 × 10⁻¹⁵ m at finite strain. The final reduced tangents had 16,608 and 16,612 stored entries respectively. Their LU factors had 25,536 and 25,538 entries. Fill depends on ordering and mesh connectivity.

## Project Chrono 10.0.0 measurements

An isolated Linux C++ benchmark used a [Chrono ANCF brick](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChElementHexaANCF_3813_9.cpp) and recorded [90 homogeneous states](../../functions/tests/fixtures/chrono-drucker-prager.csv). The CSV gives each deformation gradient F and measured face forces R in row-major order. Force rows are the three Cartesian components and columns correspond to the three positive coordinate faces.

- Use a fresh 1 m cube for each path, calibration and H = 0 or 100 Pa. Use E = 1000 Pa, ν = 0.25, density 1 kg/m³, σ₀ = 40 Pa, zero gravity and damping and one thread. Set the curvature node to zero and every column of `SetCCPInitial` to the flattened identity.
- Select Hencky strain, enable plasticity and Drucker–Prager, and select the Drucker–Prager plasticity formulation. Use all three `SetDPType` values. Set both friction and dilatancy to 30 **degrees** in Chrono, the yield tolerance to 10⁻¹² and the iteration limit to 40. PhysJS uses φ = π/6.
- For each consecutive five-row path, move each corner to F X and call `ComputeInternalForces` once per row. Sum the negative internal forces at the four corners of each positive face. The paths cover shear and unloading with a change of principal axes, isotropic compression followed by expansion through the apex, and combined confinement and shear.
- Run `cd functions && bun test tests/drucker-prager.test.ts` for the PhysJS replay. It prescribes the same F on a dense tetrahedron and the corners of a sparse cube with 12 tetrahedra. The cube center is free in 75 states. In the 15 perfect-plastic dilation states the test prescribes the affine center and checks its reaction because a free-center solve lost convergence on the apex plateau.

The table shows the largest absolute component differences for the default reference-volume convention on each path. The reference face area is 1 m², so P = τ F⁻ᵀ is numerically the PhysJS face force. The native brick uses the current volume determinant in the Hencky force integral. On homogeneous deformation this gives J P. By default PhysJS integrates over the original volume to preserve the derivative of its incremental energy.

| Path | States | Largest raw difference (N) | Example J | Native force (N) | PhysJS default (N) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Shear | 30 | < 9 × 10⁻¹³ | 1 | 28.211679 | 28.211679 |
| Volume | 30 | 13.762182 | 1.161834 | 98.800936 | 85.038754 |
| Confined | 30 | 72.354098 | 0.784080 | −262.742688 | −335.096785 |

Across all 810 components the largest difference between J P and the recorded forces was below 9 × 10⁻¹³ N. Sparse cube reactions differed from the reference-volume single-tetrahedron prediction by less than 2 × 10⁻¹² N.

For a direct force comparison set [`forceVolume: 'current'`](SOLID_MECHANICS.md#current-volume-force-convention). The test repeats the same 90 states with this convention and compares reactions directly with the fixture, without multiplying the outputs by J. To express the dense axis tetrahedron's tip reactions per 1 m² face, divide by its 1/6 m³ reference volume and multiply by the 1 m edge length and 1 m² face area. For the cube, simply sum the reactions on each positive face. The largest absolute component errors were 8.49 × 10⁻¹³ N for the tetrahedron and 8.78 × 10⁻¹³ N for the cube, rounded up. Free-center Newton tolerances were 10⁻¹² N absolute and 10⁻¹⁴ relative, with linear tolerances of 10⁻¹⁴ N and 10⁻¹¹. These measurements cover homogeneous forces. The interpolation and time integrators differ. The current-volume convention can produce nonzero work on a closed elastic path.

### Varying the dilatancy

A second independent [Chrono force capture](../../functions/tests/fixtures/chrono-dilation.csv) keeps the same friction angle, calibrations, paths, hardening values and solver settings. Start each five-row group with a fresh brick and call `SetDilatancy` with the value from `dilationDegrees` before initialization. Run `cd functions && bun test tests/dilation-chrono.test.ts` to compare all 2,430 force components with PhysJS using `forceVolume: 'current'`. The [test](../../functions/tests/dilation-chrono.test.ts) uses the same dense tetrahedron and sparse cube as above, including a free cube center for 75 of 90 states per angle.

| Chrono dilatancy | PhysJS n | States | Largest dense error (N) | Largest sparse error (N) |
| --- | --- | ---: | ---: | ---: |
| 5° | tan(5°) | 90 | ≤ 1.283 × 10⁻¹² | ≤ 1.285 × 10⁻¹² |
| 17° | tan(17°) | 90 | ≤ 1.118 × 10⁻¹² | ≤ 1.154 × 10⁻¹² |
| 0° | √3 × 10⁻⁶ | 90 | ≤ 1.379 × 10⁻¹² | ≤ 1.448 × 10⁻¹² |

**Zero dilation differs between the two models.** The Chrono 10 brick substitutes 10⁻⁶ for a zero value of tan(ψ)/√3. To reproduce its forces, set `dilationAngle: Math.atan(Math.sqrt(3) * 1e-6)` in PhysJS. Setting `dilationAngle: 0` instead enforces exact isochoric plastic flow. For that choice the maximum dense force discrepancy was 0.000534 N over 78 comparable states.

Each of the three perfectly plastic volume paths becomes inadmissible at the second state under exact zero dilation. The remaining rows of those paths have no comparable history. For example, with k = 1 and log J = 0.14, pₜ = 93.333 Pa exceeds the apex pressure of 69.282 Pa. Chrono's small positive slope allows a very large plastic multiplier and a permanent log volume change of about 0.03608. Exact zero dilation cannot produce that change. These tests measure face forces under prescribed homogeneous deformation. They do not compare dissipation conventions, nonlinear transient solves or mesh convergence across engines.

## Limits

The law assumes constant friction and dilation angles and linear isotropic hardening. Cap compaction, damage, kinematic hardening, negative dilation angles and viscous regularization are outside this model. Associated flow may overpredict dilation in granular media. For m ≥ 3 the cone gives no yield in uniaxial compression. At zero friction angle PhysJS uses the pressure-independent limit, while the Chrono brick substitutes small nonzero coefficients.

Returning to the apex removes the deviatoric stiffness. With H = 0 and n > 0 the material bulk tangent also vanishes. Very small positive n can amplify roundoff in the plastic multiplier when H = 0. Prefer prescribed displacements and smaller increments near the plateau. Extremely distorted or inverted cells and ill-conditioned plastic metrics can make an increment fail. The finite model requires J > 10⁻¹². Use the small-strain model only for small strains and rotations.
