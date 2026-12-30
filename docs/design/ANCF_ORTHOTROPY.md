# Directional elasticity in ANCF beams

Use an orthotropic [fully parameterized beam](ANCF_BEAMS.md) for a rectangular member whose stiffness depends on material direction. For example, a strip with fibers at 30° to its centerline can deflect sideways during axial loading. Run `bun examples/ancf-orthotropic.ts` after building. The [example](../../examples/ancf-orthotropic.ts) pulls the end of a 1 m cantilever with 15 N, then reverses to 7.5 N in compression. In a four-element model, changing the material angle from −30° to +30° reverses the tensile lateral displacement from +1.499859 to −1.499859 mm. The aligned strip stays on axis.

## Specify the material

Both dense and sparse solvers accept the same `AncfOrthotropicBeamElement`. Use `orthotropic` in place of the scalar pair `young`, `poisson`. An assembly may contain either kind of element. The following YAML is one entry in the `options.elements` list of a version 1 `ancf-beam` or `sparse-ancf-beam` scenario. The same fields work in JSON and TypeScript.

```yaml
- nodes: [0, 1]
  width: 0.1
  height: 0.08
  density: 500
  orthotropic:
    young1: 7400000
    young2: 900000
    young3: 860000
    poisson12: 0.28
    poisson13: 0.24
    poisson23: 0.19
    shear12: 430000
    shear13: 415000
    shear23: 290000
  materialRotation: [0.9659258262890683, 0, 0, 0.25881904510252074]
  shearFactorY: 0.76
  shearFactorZ: 0.83
```

- The Young and shear moduli are positive, in Pa. Under uniaxial stress along i, νᵢⱼ is minus the transverse strain in j divided by the axial strain in i. Reverse ratios follow νⱼᵢ = νᵢⱼ Eⱼ / Eᵢ. Negative values and values above 0.5 can be admissible. All nine inputs are required.
- The normal compliance H has Hᵢᵢ = 1/Eᵢ and Hᵢⱼ = Hⱼᵢ = −νᵢⱼ/Eᵢ for i < j. The element inverts H once. To detect unphysical or nearly singular combinations it checks positive principal minors of D H D with Dᵢᵢ = √Eᵢ and requires a determinant above 10⁻¹². Shear stresses multiply engineering shear strains by kᵧG₁₂, k𝓏G₁₃ and G₂₃. The two correction factors default to one.
- A unit `materialRotation` quaternion in [w,x,y,z] order rotates the three material axes inside the selected reference frame. The default is identity. The default frame follows the initial section at each integration point. For material axes fixed in the initial world coordinates choose `materialFrame: 'chrono-10'`. The rotation changes the constitutive law. It leaves the shape and mass distribution unchanged.
- `ancfBeamPoint` returns the three material directions as `basis`, their Green strain, and second Piola stress `stress` including strain-rate damping. The deformation gradient F maps material coordinates into current world coordinates. `jacobian` is det F and `cauchy` is F S Fᵀ / det F. The von Mises output is a stress invariant. Directional failure requires a separate strength model.

The prepared member exposes `orthotropic.normalStiffness` and copies of the nine constants. The common member fields `young`, `lambda`, `shear`, `shearY` and `shearZ` contain E₁, the 12 entry of H⁻¹, G₂₃, kᵧG₁₂ and k𝓏G₁₃ respectively.

## Integration and resolution

The default `integration: 'selective'` matches the native tests. At 3 × 2 × 2 Gauss points it uses the three Young moduli as separate normal stiffnesses plus the shear terms. At 3 × 1 × 1 points it adds H⁻¹ − diag(E₁,E₂,E₃) to the normal block. The same split applies to strain-rate damping and the implicit tangent.

Choose `integration: 'full'` to apply the complete stiffness at 5 × 3 × 3 Gauss points. This integrates the quartic strain energy exactly for an affine reference map and constant material axes. Its polynomial degrees in the element coordinates are at most eight, four and four. For a curved initial map both rules are approximate. Compare refinements when transverse contraction, strong stiffness contrast or locking affects the result. Full integration can increase locking with this affine section interpolation. The native measurements below use selective integration only.

A homogeneous element or each ply of a [bonded stack](ANCF_LAYERS.md) uses one elastic material, with large rotations and modest strains. The model omits independent warping, plastic flow and damage variables. The [independent tests](../../functions/tests/ancf-orthotropic.test.ts) exercise the compliance in three directions, all shear moduli, rotated Cauchy stresses, isotropic limits, both tangent derivatives, damping power, scenarios and failure rollback. Two additional controls separate integration error from material error.

- For a 1 m beam with axial displacement c t³ / 3, Green strain is c t² + c² t⁴ / 2. The full rule recovers energy V (H⁻¹)₁₁ (c²/5 + c³/7 + c⁴/36) / 2 and its derivative.
- Leave only the tip Y-director z component free in one element of length L, area A and width w. The mode displacement is q t Y along z. Its generalized stiffness is A (k𝓏G₁₃ w²/(12 L) + G₂₃ L/3) and its mass is ρ A L w²/36. Both eigensolvers recover the corresponding frequency.

## Project Chrono 10.0.0 measurements

An external C++ client used `ChMaterialBeamANCF(500, E, nu, G, k1, k2)` with `ChElementBeamANCF_3243` continuous integration. The [beam controls](ANCF_BEAMS.md#project-chrono-1000-controls) specify node ordering, geometry, quadrature convention, arc sampling and time integrator. Material constants below use MPa for both kinds of moduli. The order of ν and G is 12, 13, 23. The measured xy coefficient is k₂ and the xz coefficient is k₁.

| Index | E | ν | G |
| --- | --- | --- | --- |
| 0 | 2.1, 1.1, 0.7 | 0, 0, 0 | 0.61, 0.39, 0.32 |
| 1 | 2.1, 1.1, 0.7 | 0.21, 0.17, 0.13 | 0.61, 0.39, 0.32 |
| 2 | 1.2, 2.4, 1.8 | 0.09, 0.21, −0.08 | 0.31, 0.45, 0.54 |
| 3 | 7.4, 0.9, 0.86 | 0.28, 0.24, 0.19 | 0.43, 0.415, 0.29 |

The [120 imposed states](../../functions/tests/fixtures/chrono-ancf-ortho-local.csv) cover all four materials with unit shear factors or (k₁,k₂) = (0.83,0.76), including a damped set with β = 0.004 s. Compare the negative of PhysJS internal load with native restoring force and use the point (t,η,ζ) = (0.62,−0.5,0.7). These are maximum absolute component differences. Generalized loads have units N or N m.

| Initial shape and material frame | Cases | Load | Green strain | Second Piola stress (Pa) |
| --- | ---: | ---: | ---: | ---: |
| Straight, either | 84 | 7.28 × 10⁻¹² | 2.03 × 10⁻¹⁶ | 1.50 × 10⁻⁹ |
| Curved, Chrono | 36 | 6.83 × 10⁻¹² | 2.23 × 10⁻¹⁶ | 1.29 × 10⁻⁹ |
| Curved, section | 36 | 1,418.66 | 2.78 × 10⁻¹⁶ | 331,949 |

For the last row the section tensors were transformed into fixed reference axes. Large differences remain because the material orientation varies around the arc in this model. Use the Chrono frame to reproduce fixed directions.

The [torsion measurements](../../functions/tests/fixtures/chrono-ancf-ortho-tip.csv) use materials 1–3, 1, 2 and 4 elements, native shear factors (0.83,0.76) and the [same tip couples and load histories](ANCF_BEAMS.md#project-chrono-1000-controls). For static equilibria use `ChStaticNonLinearAnalysis` with 40 iterations maximum and residual tolerance 10⁻¹⁰. PhysJS uses four increments, absolute tolerance 10⁻¹⁰ and zero relative tolerance.

| Tip history | Observations | Position (m) | Gradient | Velocity (m/s) | Gradient rate (1/s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Static | 45 | 2.56 × 10⁻¹⁵ | 1.09 × 10⁻¹² | — | — |
| Undamped | 72 | 3.22 × 10⁻¹⁴ | 5.12 × 10⁻¹² | 1.11 × 10⁻¹¹ | 6.56 × 10⁻¹⁰ |
| β = 0.003 s | 72 | 1.32 × 10⁻¹⁴ | 5.84 × 10⁻¹² | 1.07 × 10⁻¹² | 8.46 × 10⁻¹⁰ |

For the [18 tension and compression states](../../functions/tests/fixtures/chrono-ancf-ortho-tension.csv), use material 3, the same meshes and shear factors, and the example's two axial forces. Rotate by ±π/6 about z or by 0.71 rad about (1,2,3)/√14. PhysJS rotates the material by Q. The native client rotates the initial mesh and force by Qᵀ and transforms the resulting tip vectors and restoring vectors back with Q. Native material tensors already have the desired components. Maximum differences were 5.84 × 10⁻¹⁴ m in tip position, 9.68 × 10⁻¹⁴ in gradients, 1.08 × 10⁻⁸ Pa in stress and 2.77 × 10⁻¹¹ in final-element loads. Static stopping criteria matter. With native `DoStaticNonlinear(40)` and default PhysJS tolerances the peak tip difference was 8.01 × 10⁻⁹ m.

The [automated comparisons](../../functions/tests/ancf-orthotropic-chrono.test.ts) cover all imposed and rotated states plus one complete torsion history per material. The tables report the full external run. These errors compare implementations on identical meshes. For instance, the 30° tensile lateral displacement changes from −1.36926 to −1.49986 mm as the mesh goes from one to four elements.
