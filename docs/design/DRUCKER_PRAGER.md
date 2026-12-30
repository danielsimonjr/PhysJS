# Pressure-dependent plasticity in solids

Use the associated Drucker–Prager law where compressive confinement increases the shear stress needed for yielding and plastic flow leaves a permanent increase in volume. Each tetrahedron can choose its own law. Omitting `druckerPrager` retains [J2 plasticity](SOLID_MECHANICS.md#small-strain-j2-plasticity). Trusses support axial plasticity only.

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

## History and integration

The response of a Drucker–Prager tetrahedron includes `druckerPrager.meanStress`, `plasticVolumetricStrain`, `yieldFunction` and `branch`. `yieldFunction` is the corrected q + m p − k R in Pa. A negative value is inside the cone. Inspect a proposed displacement with a response call before solving to distinguish `cone` and `apex` returns. Re-evaluating an accepted boundary point uses `elastic` and zero `increment` for unloading.

1. Compute trial pₜ and qₜ with the preceding accepted history. In finite strain the trial mean is K (log J − log Jₚ) for bulk modulus K and volume ratio J.
2. For a positive excess Y = qₜ + m pₜ − k R beyond roundoff, start with Δλ = Y / (3μ + K m² + k² H), where μ is the shear modulus. The corrected mean is pₜ − K m Δλ. On the smooth cone, scale the deviator by 1 − 3μ Δλ / qₜ.
3. When m > 0 and 3μ Δλ ≥ qₜ, set q = 0 at the tensile apex. Replace Δλ with (m pₜ − k R) / (K m² + k² H) and use the corrected mean k (R + H k Δλ) / m. This removes the entire trial deviator even when the initial shear is tiny.
4. Increase `equivalentPlasticStrain` α by k Δλ. It is the accumulated strain conjugate to R in plastic work. At the apex it can increase under pure dilation. The dilatation tr εᵖ in small strain or log Jₚ in finite strain equals m α / k. The inverse plastic metric therefore has determinant exp(−2 m α / k). Stored hardening and dissipation per reference volume are H α² / 2 and σ₀ α.

The dense and CSR assemblers differentiate the same update, including the coupling of pressure and shear. With the default reference-volume forces, associated flow gives a symmetric tangent for MINRES. Rejected Newton trials and adaptive refinements discard their trial history. The [tests](../../functions/tests/drucker-prager.test.ts) check both derivatives of the incremental energy after a change in loading direction, analytical inertia and reactions, unloading, mixed J2 meshes and failure rollback.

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

## Limits

The law assumes associated flow, constant friction angle and linear isotropic hardening. Independent dilatancy, cap compaction, damage, kinematic hardening and viscous regularization are outside this model. Associated flow may overpredict dilation in granular media. For m ≥ 3 the cone gives no yield in uniaxial compression. At zero angle PhysJS uses the pressure-independent limit, while the Chrono brick substitutes small nonzero coefficients.

The apex loses deviatoric stiffness. With H = 0 it also loses the material bulk tangent. Prefer prescribed displacements and smaller increments near the plateau. Extremely distorted or inverted cells and ill-conditioned plastic metrics can make an increment fail. The finite model requires J > 10⁻¹². Use the small-strain model only for small strains and rotations.
