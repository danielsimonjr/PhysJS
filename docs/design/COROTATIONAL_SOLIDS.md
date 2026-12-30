# Corotational solids

Set `material: 'corotational'` in a dense `solid` or `sparse-solid` to model large rotations and small elastic stretches. The material resolves the local rotation from positions at each evaluation. It needs no incremental rotation history. Four-node and [ten-node](QUADRATIC_TETRAHEDRA.md) tetrahedra and [eight-node bricks](HEXAHEDRA.md) use the same `young`, `poisson` and `density` inputs as the [other solid models](SOLID_MECHANICS.md#finite-strain-solids). Trusses retain their axial law. Omitting `material` still selects neo-Hookean elasticity.

For the centroid-based frame in ChElementHexaCorot_8 and the brick validation data, see [hexahedra](HEXAHEDRA.md#integration-and-solver-choices). The following sections cover tetrahedra.

## Running a curved cantilever

Run `bun run build` and `bun examples/corotational.ts`. The [example](../../examples/corotational.ts) fixes face ACD of a curved ten-node tetrahedron and applies forces of (−2, 4, 0.7) N at B and (0, −0.8, 0.2) N at BC. It solves four static increments, samples stress in rotating axes, removes both forces and advances 5 ms with adaptive SDIRK2.

| Version 1 input | Static B displacement (mm) | Static free residual (N) | B displacement 5 ms after release (mm) |
| --- | --- | ---: | --- |
| [Pointwise JSON](../../examples/corotational.json) | (2.6901, 16.3402, 3.6263) | 5.53 × 10⁻¹³ | (2.9877, 15.7178, 3.5166) |
| [Chrono 10 YAML](../../examples/chrono-corotation.yaml) | (3.2847, 21.2242, 4.9831) | 3.08 × 10⁻¹² | (3.7446, 20.2533, 4.8121) |

The two cases share the same physical reference nodes. Their rotations and stiffness gradients differ. Nodal mass also changes from 0.07847984 to 0.05 kg, affecting the transient response. Both use E = 12000 Pa, ν = 0.25, density 3 kg/m³ and zero gravity and damping.

## Pointwise polar rotation

The default `corotation: 'pointwise'` uses one rotation at each material point. Four-node elements have a constant deformation gradient. Ten-node elements resolve variation using 14 integration points on the physical reference geometry. At each point the right polar decomposition F = R U gives a proper rotation R and symmetric positive stretch U. In reference axes the Biot strain is E = U − I and the stress is S = 2μE + λ tr(E) I. The energy density is S ∶ E / 2.

For this isotropic law S commutes with U. An infinitesimal rigid spin does no work. The first Piola stress is P = R S = 2μ F + (λ tr(E) − 2μ) R. The true stress P Fᵀ / det F is symmetric. The assembled `internal` vector is the derivative of `elastic` with respect to nodal displacement. Opposite internal forces and moments balance, including on curved cells.

For a quadratic cell the solver first evaluates the displacement gradient B at the parametric center. It then computes F = I + B + Σ (uₐ − u₀ − B (Xₐ − X₀)) ⊗ ∇Nₐ. This is algebraically identical to direct interpolation because Σ Xₐ ⊗ ∇Nₐ = I. Separating the affine part avoids subtracting large, nearly equal contributions from gradients through a small thickness. A 200 GPa cell with 1 m legs in the rotation plane and a 1 μm thickness gives zero residual in the exact 90° test. Arbitrary rotations and geometries still incur floating-point errors. Choose a force tolerance appropriate to the stiffness and length scale of the mesh.

The solver computes R with a scaled Newton polar iteration. In the variation δF = eⱼ ⊗ g, where g is one reference shape gradient, the infinitesimal rotation satisfies

```text
(tr(U) I − U) ω = g × (Rᵀ eⱼ)
δR = R [ω]×
δP = 2μ δF + λ tr(Rᵀ δF) R + (λ tr(E) − 2μ) δR
```

The three eigenvalues of the first coefficient matrix are sums of pairs of positive stretches. The derivative stays defined for repeated stretches and half turns. Newton iterations use this symmetric force derivative, including prestress, with dense LU or sparse MINRES.

## Matching the Chrono 10 corner frame

Set `corotation: 'chrono-10'` with the corotational material for comparison with [ChElementTetraCorot_4](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChElementTetraCorot_4.cpp) and [ChElementTetraCorot_10](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChElementTetraCorot_10.cpp). The four-node forces are unchanged. The ten-node element computes a single rotation R from the four corners, uses [Chrono's stiffness gradients and four-point quadrature](QUADRATIC_TETRAHEDRA.md#chrono-10-convention) and by default distributes the four-corner mass equally. Selecting [consistent mass](CONSISTENT_MASS.md) overrides the inertia calculation and keeps the corner frame for stiffness. A separate positive determinant check protects the corner map. Geometry, face loads and volume queries continue to use the supplied physical nodes.

For each node a, define yₐ = Rᵀ (xₐ − x₀) and dₐ = yₐ − (Xₐ − X₀) using current positions x and reference positions X. The strain is sym Σ dₐ ⊗ gₐ in the corner frame, using the native stiffness gradients gₐ. The local linear stress S gives rotated nodal forces through P = R S. Define H = Σ yₐ ⊗ gₐ and let C be the local linear elastic tensor. A change of the corner frame adds the term R (Ω S − C ∶ sym(Ω H)) to δP, with Ω = Rᵀ δR. The Newton derivative includes this term on the corner columns.

**Use the pointwise model when internal moment balance matters.** The ten-node corner force omits the work conjugate to changes in the frame. The resulting force derivative can be nonsymmetric. `elastic` is a local strain energy diagnostic, and its gradient can differ from `internal`. The measured native torque below illustrates this limitation even on straight edges. PhysJS retains it in the explicit comparison mode. Sparse meshes containing a ten-node element in this mode use a general sparse LU factorization. Set `linear.ordering` and `linear.maxRefinements` for LU. The returned `linear` entries include `factorNonzeros`. MINRES preconditioners and iteration limits do not apply to LU.

## Response and solver API

- `solidStressAt(s, index, [r,s,t], trial?)` samples a tetrahedron at the barycentric coordinates of B, C and D. The `corotational` field contains `rotation`, local `strain` and local `stress` in Pa. `rotation` maps local axes to world axes. The top-level `deformation` and `jacobian` always measure the physical map. In the ten-node corner convention, `piola` is the rotated nominal stress and `stress` its possibly nonsymmetric push-forward through that map.
- `solidResponse(s, trial?)` and `sparseSolidResponse(s, trial?)` include the current force derivative. Supply a third argument `{ freezeRotation: true }` to evaluate the rotated linear stiffness with the frames held fixed. This symmetric matrix matches Chrono's stiffness convention when using `'chrono-10'`. Forces and stress stay the same. The frozen approximation omits frame derivatives under load.
- `solidModes` and `sparseSolidModes` use the exact symmetric tangent in pointwise mode. Selecting `'chrono-10'` freezes the tetrahedron frames for modal analysis, including four-node elements. These frequencies approximate the local linear response and can miss prestress effects.
- Use `solveSolid` or `solveSparseSolid` for statics, `stepSolid` or `stepSparseSolid` for backward Euler and [`stepAdaptive`](CONTINUUM.md#adaptive-implicit-dynamics) for controlled integration. The dynamic Newton solve tracks increments separately to retain small velocity changes about a large deflection. Failed solves leave the input state unchanged.

The small elastic strain assumption limits accuracy at large stretches. The energy has no singular compression barrier. Every accepted tetrahedron still needs positive current to reference volume ratio above 10⁻¹², including between quadratic integration points. Highly distorted maps can fail geometric certification or the polar iteration. The model supports lumped and consistent translational inertia and excludes plastic history, self-contact and follower loads.

## Independent checks

Run `cd functions && bun test tests/corotational.test.ts tests/corotational-chrono.test.ts`.

The [analytical checks](../../functions/tests/corotational.test.ts) apply half turns, translations and repeated principal stretches, differentiate all 900 tangent entries in each curved model and check frame covariance of forces. A unit-axis four-node tetrahedron is rotated 90° about z, leaving B free to move along the rotated edge. Its effective stiffness is (λ + 2μ) V = 2400 N/m and mass 0.125 kg. A 60 N load extends the edge by 0.025 m. Upon release its extension is 0.025 cos(ωt) m for ω = √19200 rad/s. The dense and sparse modal solves give ω / (2π) Hz. After one fifth of a period, errors in the pair (extension, velocity / ω) are 3.129 × 10⁻⁵, 7.833 × 10⁻⁶ and 1.959 × 10⁻⁶ m for 4, 8 and 16 uniform SDIRK2 macro steps. Each refinement cuts the error by approximately four.

### Chrono 10.0.0 measurements

An isolated Linux C++ capture used one thread and the material, gravity and damping from the example. No engine library is required to [replay the data](../../functions/tests/corotational-chrono.test.ts). The two linear geometries are a unit-axis tetrahedron and an oblique one. Their quadratic counterparts use exact midpoints. Two further unit-axis meshes shift AB along its segment and move all six edge nodes off the straight edges, respectively.

1. The [force fixture](../../functions/tests/fixtures/chrono-corotational.csv) records eight imposed states per geometry. Set the node positions to X + u from the file, call `Update` and negate `ComputeInternalForces` for the resisting force f. States 0, 1 and 3 are rigid. The others add affine strain, with independent edge motion in states 5 through 7 on quadratic cells. Multiply the matrix from `ComputeKRMmatricesGlobal(K,1,0,0)` by δuⱼ = (((7j + state) mod 13) − 6) × 0.001 m, using zero-based xyz indices, to reproduce Kδu.
2. The [motion fixture](../../functions/tests/fixtures/chrono-corotational-motion.csv) fixes A, C, D and their shared edge nodes and applies the two example forces, omitting BC on four-node meshes. Use sparse LU. Step −1 uses `DoStaticNonlinear(60,false)` with its default stopping tolerance. Step 0 uses `ChStaticNonLinearAnalysis` with a 100-iteration limit and residual tolerance 10⁻¹¹. Start each solution at rest. For the remaining rows take 60 steps of 0.5 ms with `EULER_IMPLICIT`, 40 iterations available and `SetAbsTolerances(1e-12)`. Record displacements at steps 1, 5, 10, 20, 40 and 60.
3. PhysJS uses the Chrono 10 convention, four static load increments, backward Euler at the same step size and both dense and sparse assembly. Absolute and relative Newton tolerances are 10⁻¹¹. Sparse linear tolerances are 10⁻¹⁴ absolute and 10⁻¹² relative. Force comparisons use the current rotations. Matrix comparisons use frozen rotation only for the stiffness product.

Largest absolute component differences across both assembly paths are rounded up. Each of the three quantities f, Kδu and displacement has 1,152 measured components including constrained axes.

| Nodes and geometry | Force (N) | Kδu (N) | Static default (m) | Static tightened (m) | 30 ms history (m) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 4 unit axes | 1.25 × 10⁻¹¹ | 1.25 × 10⁻¹³ | 2.89 × 10⁻¹² | 2.40 × 10⁻¹⁵ | 1.88 × 10⁻¹⁴ |
| 4 oblique | 2.20 × 10⁻¹¹ | 2.28 × 10⁻¹³ | 2.99 × 10⁻⁹ | 2.17 × 10⁻¹⁵ | 2.18 × 10⁻¹⁴ |
| 10 unit axes | 1.30 × 10⁻¹¹ | 3.27 × 10⁻¹³ | 9.66 × 10⁻¹⁰ | 2.19 × 10⁻¹⁵ | 1.32 × 10⁻¹³ |
| 10 oblique | 2.15 × 10⁻¹¹ | 5.55 × 10⁻¹³ | 3.44 × 10⁻⁸ | 3.75 × 10⁻¹⁶ | 4.34 × 10⁻¹⁴ |
| 10 shifted AB | 1.39 × 10⁻¹¹ | 3.42 × 10⁻¹³ | 1.32 × 10⁻⁹ | 3.85 × 10⁻¹⁶ | 2.45 × 10⁻¹⁴ |
| 10 curved edges | 1.51 × 10⁻¹¹ | 4.27 × 10⁻¹³ | 5.28 × 10⁻⁸ | 7.67 × 10⁻¹⁶ | 2.57 × 10⁻¹⁴ |

The next table separates differences between the force laws from error in reproducing the native calculations. The net moment is the largest norm of Σ (Xₐ + uₐ) × fₐ over all eight states.

| Ten-node geometry | Pointwise vs native maximum force difference (N) | Native net moment (N m) |
| --- | ---: | ---: |
| Unit axes | 0.652803 | 0.457137 |
| Oblique | 0.782330 | 0.711596 |
| Shifted AB | 9.006873 | 6.900639 |
| Six curved edges | 7.842676 | 2.871966 |

Across all 48 imposed states the pointwise net moment was below 1.2 × 10⁻¹³ N m. The captures validate single-element responses for these supported and imposed motions. They leave mesh convergence, other mass and damping models and coupled contact outside the comparison.
