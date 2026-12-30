# Tapered beams and offset section centers

Use `endSection` to vary a [Timoshenko beam](TIMOSHENKO.md) along its reference length. For a beam whose stiffness distribution is asymmetric about its mass line, set `elasticCenter` and `shearCenter` independently. An axial force can then bend the beam, and a transverse force can twist it.

Run `bun examples/tapered-beam.ts` after building. The [example](../../examples/tapered-beam.ts) measures bending from axial load, solves a spatial cantilever under three simultaneous forces and releases it. Use this member in version 1 YAML or its JSON equivalent for `frame`, `spatial-beam` and `sparse-spatial-beam`.

```yaml
nodes: [0, 1]
up: [0, 1, 0]
young: 1000
shear: 400
density: 1.25
area: 0.8
iy: 0.001
iz: 0.002
torsion: 0.003
shearRigidity: [8, 12]
elasticCenter: [0.012, -0.018]
shearCenter: [-0.01, 0.02]
endSection:
  area: 0.4
  iy: 0.0004
  iz: 0.00065
  torsion: 0.001625
  shearRigidity: [4, 6]
```

These benchmark inputs illustrate independent section properties. Choose material and geometry values appropriate to your application.

- The top-level `BeamSectionProperties` describe end A at the first node. `endSection` overrides any subset of those properties at B. Omitted fields inherit the start value. To bring an offset back to zero, supply `[0, 0]` at B.
- Use positive `shearRigidity` along both local transverse directions whenever supplying a taper or an offset elastic or shear center. Center coordinates are signed distances in metres along local Y and Z measured **from the reference line**. The mass center defaults to that line. Use [massCenter and massInertia](BEAM_MASS.md) to place the mass independently. A missing center at A defaults to zero.
- Supply bending moments of area about the elastic center. Use [elasticAngle and section products](BEAM_AXES.md) for rotated or coupled bending and shear. Each end supplies EA, GAy, GAz, GJ, EIy and EIz, plus line mass ρA and rotary inertias ρIy and ρIz. GAy and GAz already include shear corrections. The model linearly interpolates these products and the center coordinates. For a taper specified by physical dimensions, compute the section properties at enough intermediate nodes to resolve their variation. For example the bending rigidity of a rectangular section varies cubically with its depth at constant width and modulus.
- The spatial state exposes the assembled `profile` on each such member. Its `stiffness` is a coupled 6 × 6 matrix. The member's four original `stiffness` entries and `transverse` describe end A. In either linear or spatial models, omitting the taper, center and inertia overrides retains the prismatic formulation.

## Section equilibrium and deformation

For the local force and moment at B, write p = (N, Qy, Qz, T, My, Mz). Define C = (Cy, Cz) as the elastic center, S = (Sy, Sz) as the shear center and a = L − x. Section equilibrium and the center shifts give the independent constitutive resultants

```text
B(x) p = [N, Qy, Qz, T + Sz Qy − Sy Qz,
          My − a Qz − Cz N, Mz + a Qy + Cy N].
```

For aligned principal axes with D(x) the diagonal matrix of the six rigidities, the flexibility is the integral of Bᵀ D⁻¹ B from 0 to L. All its entries are sums of quadratics divided by linear functions. The implementation evaluates the integrals with logarithmic moments and a series near equal endpoint values, then uses a diagonally scaled MathTS Cholesky solve. For each element, K denotes the resulting inverse flexibility. The independent displacements are

```text
d = [uB − uA, vB − vA − L θAz, wB − wA + L θAy, θB − θA].
```

The internal energy is dᵀ K d / 2 and p = K d. In the corotating model the two endpoints lie on the moving chord. Its extension supplies uB − uA and θA, θB are local rotation vectors. Differentiating the complete energy through the chord and rotation maps gives the physical actions and tangent in both dense and sparse solves.

`frameSection` and `spatialBeamSection` evaluate displacements by virtual work with the unit load applied at the requested cut. `moment` reports moments about the reference line, so the Y and Z components are My − a Qz and Mz + a Qy. The curvature vector (τ, κy, κz) follows from the shifted section moments. For aligned principal axes, the local strains on that line are

```text
ε  = N / EA − Cz κy + Cy κz
γy = Qy / GAy + Sz τ
γz = Qz / GAz − Sy τ
```

These are work-conjugate to the reported forces. `shearDensity` includes only the two constitutive shear terms. `elasticDensity` includes all six modes. Use the element end actions to read physical world forces on a spatial member. Local section interpolation assumes no intermediate loads. Distributed gravity and inertia enter through nodal equivalent loads, so refine the mesh for their local effects.

## Inertia and convergence

Linear frames integrate the consistent mass with the same interpolated displacements and rotations. Eight-point Gauss quadrature on subintervals with at most a 2:1 rigidity ratio captures the non-polynomial fields. Spatial beams use rotating tensors at the nodes. For a line quantity μ varying from μA to μB, the model option `massLumping` controls each member's contribution.

| Spatial option | At A | At B | Preserved quantities |
| --- | ---: | ---: | --- |
| `'linear'` (default) | L(2μA + μB)/6 | L(μA + 2μB)/6 | Total and first moment |
| `'endpoint'` | LμA/2 | LμB/2 | Total |

The same choice applies to the transverse and polar rotary inertias. With a 1 m member tapering from 1 to 0.5 kg/m, the default places 1/3 kg at B. The endpoint rule places 0.25 kg there. In unit transverse gravity this changes the support moment by 1/12 N m on a single element.

For an independent axial vibration check, constrain every component except axial displacement. Use EA = 800 − 400x N and μ = 1 − x/2 kg/m on 0 ≤ x ≤ 1 m, clamped at zero. Integrate u′ = N/EA and N′ = −ω²μu starting at (u, N) = (0, 1) and bisect frequency in [0, 12] Hz to find the first N(1) = 0. Fourth-order Runge–Kutta with 1024 and 2048 intervals gives 8.0758864445904 and 8.0758864445901 Hz.

| Elements | PhysJS first axial frequency, Hz | Relative error |
| ---: | ---: | ---: |
| 1 | 9.27722112 | 14.88% |
| 2 | 8.35381449 | 3.441% |
| 4 | 8.14402063 | 0.844% |
| 8 | 8.09283622 | 0.210% |
| 16 | 8.08011866 | 0.0524% |
| 32 | 8.07694417 | 0.0131% |

## Project Chrono 10.0.0 measurements

The [tests](../../functions/tests/tapered-beam.test.ts) use captures from `ChElementBeamTaperedTimoshenko`, `ChBeamSectionTaperedTimoshenkoAdvancedGeneric` and `ChBeamSectionTimoshenkoAdvancedGeneric`. The reference system used `ChSystemSMC`, sparse LU, one thread, zero gravity, zero damping and `SetArtificialJyyJzzFactor(0)`. Nodes start along global X with identity rotations. The first node is fixed. The [matrix capture](../../functions/tests/fixtures/chrono-taper-matrices.csv) contains 32 pairs of local stiffness and global mass matrices, from all combinations of lengths 1 and 0.25 m, two inertia rules and eight section cases. The [tip capture](../../functions/tests/fixtures/chrono-taper-paths.csv) contains 432 states on the 1 m cantilever.

Use the section data above. A uniform case repeats A at both ends. For a tapered case, interpolate the rigidities, line mass and inertias to each mesh node. Use zero section rotation. C and S in the table denote the intended offsets from the beam line. For varying centers the values at B are C = (−0.008, 0.009) m and S = (0.020, −0.015) m.

| Fixture code | Rigidities and mass | Centers | Shear inputs passed to Chrono |
| ---: | --- | --- | --- |
| 0 | Uniform | Zero | Zero |
| 1 | Tapered | Zero | Zero |
| 2, 5 | Uniform | Constant | S for 2, S − C for 5 |
| 3, 6 | Tapered | Constant | S for 3, S − C for 6 |
| 4, 7 | Tapered | Varying | S for 4, S − C for 7 |

**Offset convention.** Under a −0.01 N Y force, constant sections with GJ = 1.2 N m² give a physical twist of −0.01 × 0.02 / 1.2 = −0.000166667 rad. Passing S into the native constructor gives −0.0000166667 rad, consistent with an effective lever of Sz + Cz = 0.002 m. Passing S − C recovers the physical result. The peak absolute stiffness entry difference across both lengths drops from 0.564245 to 9.93 × 10⁻¹⁵. The peak consistent mass entry difference remains 0.0045 in SI units. Keep both PhysJS centers measured from the beam line.

**Linear cantilever.** Disable corotation and geometric stiffness and call `DoStaticLinear`. Load 0 applies 1 N along X, load 1 applies −0.01 N along Y, and load 2 applies force (0.01, −0.002, 0.001) N with moment (0.001, −0.0004, 0.0005) N m. For code 1, the exact axial displacement is ln(2)/400 m. The force-based interpolation resolves both static fields in one element. The native solution changes with refinement.

| Mesh | Load 0, tip X displacement, m | Load 1, tip Y displacement, m |
| --- | ---: | ---: |
| PhysJS, 1 element | 0.001732868 | −0.003800075 |
| Chrono, 1 element | 0.001699057 | −0.004420932 |
| Chrono, 4 elements | 0.001730455 | −0.003832163 |
| Chrono, 8 elements | 0.001732259 | −0.003807950 |
| Chrono, 32 elements | 0.001732830 | −0.003800564 |

Across the three small-load cases at 32 elements, peak displacement vector differences were 0.489 µm for code 1 and 2.235 µm for code 6. With varying center offsets, codes 4 and 7 still differed by **4.61 mm**. The shear offset conversion alone does not resolve this discrepancy.

The [inclined-axis controls](../../functions/tests/fixtures/chrono-taper-axes.csv) repeat load 0 for codes 4 and 7. The `axes` mask uses bit 0 for `SetUseRc` and bit 1 for `SetUseRs`. With both native transformations enabled, the 32-element code 4 tip displacement is (2.01249, 4.84659, −8.06378) mm. PhysJS gives (1.86087, 1.41531, −4.98872) mm. Disabling the native shear-axis transformation alone leaves the difference at 4.61 mm. Disabling the elastic-axis transformation changes it to 11.59 mm with either shear setting. These controls isolate sensitivity to the native elastic-axis mapping. None of the four switch combinations reproduces the parallel-axis section model for this geometry.

**Spatial loads.** Enable corotation and geometric stiffness. Load 3 uses (0.25, −0.4, 0.32) N at the tip with no moment. Use `ChStaticNonLinearAnalysis` with 120 iterations and residual tolerance 10⁻¹¹. The maximum recomputed native free equilibrium residual norm over all 32 solves was 2.082 × 10⁻¹¹. PhysJS used four load steps with relative and absolute tolerances 10⁻¹⁰. These differences are norms of the three-component tip increments and rotation vectors.

| Case | Elements | Displacement difference, m | Rotation difference, rad |
| --- | ---: | ---: | ---: |
| Centered taper, 1 | 1 | 0.02985 | 0.03137 |
| Centered taper, 1 | 8 | 0.000315 | 0.001282 |
| Taper with constant offsets, 6 | 8 | 0.000900 | 0.001594 |
| Taper with varying offsets, 7 | 8 | 0.002240 | 0.003261 |

**Pulse and release.** Use backward Euler with 2 ms increments. For load 4, apply a tip force through step 6, release for four more steps and record steps 1, 3, 6 and 10. Use (0, −0.002, 0) N with consistent inertia in the linear controls, or (0, −2, 1.5) N with lumped inertia in the spatial controls. The native stepper was `ChTimestepperEulerImplicit`, with 80 iterations and absolute and relative tolerances of 10⁻¹² and 10⁻¹⁰. The following are peak norm differences over those four samples at eight elements.

| Case | Model and inertia | Displacement, m | Rotation, rad | Speed vector, m/s | Angular velocity, rad/s |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | Linear, consistent | 3.84 × 10⁻⁸ | 5.19 × 10⁻⁷ | 2.63 × 10⁻⁶ | 4.76 × 10⁻⁵ |
| 1 | Spatial, linear shares | 0.000503 | 0.001094 | 0.03526 | 0.08336 |
| 1 | Spatial, endpoint | 7.76 × 10⁻⁷ | 0.000150 | 0.000130 | 0.01148 |
| 6 | Spatial, endpoint | 3.69 × 10⁻⁶ | 0.000160 | 0.000303 | 0.01146 |
| 7 | Spatial, endpoint | 0.000290 | 0.000649 | 0.02072 | 0.05627 |

The endpoint rule reproduced the native lumped matrix entries within 5.43 × 10⁻²⁰ across all cases. Different elastic interpolation and finite-rotation mappings still affect the time histories. The [automated checks](../../functions/tests/tapered-beam.test.ts) cover the matrices, static refinement and representative nonlinear and transient loads. They also check derivative consistency on an oblique member and rollback after failed sparse and adaptive steps.

## Limits

The model assumes straight reference members, small local strains, and no warping or cross-section distortion. The offset terms change the sectional lever arms. The [elastic and mass axes](BEAM_AXES.md) can rotate independently while offsets remain in reference coordinates. The controls above use centered mass. [Offset masses](BEAM_MASS.md) also support coupled translational and rotational inertia. Use [fully populated matrix sections](FPM_BEAMS.md) for general constitutive coupling and [Cosserat beams](COSSERAT_BEAMS.md) for plasticity. Use mesh refinement to resolve time histories, strong tapers and large changes in local rotation. Each spatial end rotation in the corotating frame must remain below 90°.
