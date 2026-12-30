# Consistent mass for trusses and tetrahedra

Use `massModel: 'consistent'` to integrate inertia with the same displacement shape functions used to interpolate nodal motion. A node's acceleration then affects the forces at its neighbors. This matters when comparing natural frequencies, resolving curved boundaries or computing the force needed to accelerate a support. Omitting the option retains the default `'lumped'` model, which assigns equal shares of the element mass to its nodes.

## Comparing the two models

Run `bun run build` and `bun examples/consistent-mass.ts`. The [example](../../examples/consistent-mass.ts) uses a [curved tetrahedron](../../examples/consistent-mass.yaml) with all four corners fixed. Nodes AB and CD carry forces of (1, −2, 0.3) and (0, 0.8, −0.7) N. The BC edge node sits at (0.6, 0.5, 0) m. Each solve starts from rest, computes the lowest three undamped modes, then takes 100 implicit midpoint steps of 0.2 ms.

| Model | Three lowest frequencies (Hz) | AB displacement along y at 20 ms (mm) | Kinetic energy at 20 ms (mJ) |
| --- | --- | ---: | ---: |
| Lumped | 11.1840, 12.3224, 18.4814 | −1.714266 | 0.810445 |
| Consistent | 9.8673, 10.0331, 12.7054 | −1.580344 | 1.098175 |

Both use the physical isoparametric stiffness and have total mass 0.55 kg. The two results differ because they distribute inertia differently. Use a mesh and time step convergence study when choosing a model.

## Options and state

Set `massModel` in the options passed to the TypeScript constructor or under `options` in version 1 JSON or YAML. The following models support both choices.

| Model | Supported calculations |
| --- | --- |
| `structure`, `sparse-structure` | Linear equilibrium with self-weight, backward Euler and implicit midpoint steps, strain and kinetic energy, undamped modes |
| `solid`, `sparse-solid` | Finite deformation, gravity, implicit and adaptive dynamics, modes of the tangent including prestress |
| `plastic`, `sparse-plastic` | Small-strain trusses and tetrahedra with plastic history, support motion, implicit and adaptive backward Euler |
| `finite-plastic`, `sparse-finite-plastic` | Hencky tetrahedra with plastic history, support motion, implicit and adaptive backward Euler |

The consistent option adds `model.massMatrix`, a MathTS `CsrMatrix` in kg with all xyz coordinates, including constrained rows. It is available on both dense and sparse models. For a velocity field `v`, use `model.massMatrix.matvec(Array.from(v))` for nodal momenta. Kinetic energy is ½ vᵀ M v. The existing `model.mass` buffer continues to show equal shares of each element's mass plus any point mass. When a consistent matrix exists it supplies the actual inertia. Editing the summary buffer cannot update the assembled matrix. Recreate the model to change densities, point masses or geometry.

## Assembly

For constant density ρ in each element, Mₐᵦ = ρ ∫ Nₐ Nᵦ dV times the 3 × 3 identity. Each optional nodal `mass` adds to the three diagonal entries of that node. For a linear simplex with n nodes the scalar block is ρ V (1 + δₐᵦ) / (n (n + 1)). A truss uses n = 2 and V = area × length. A four-node tetrahedron uses n = 4.

For a [ten-node tetrahedron](QUADRATIC_TETRAHEDRA.md), each product Nₐ Nᵦ has degree four, and the physical reference Jacobian determinant can have degree three. The solver integrates the resulting degree-seven polynomial analytically. It expands the determinant in the same cubic Bernstein basis used for fold detection. The reference-simplex integral of a barycentric monomial with exponents kᵢ is ∏ kᵢ! / (3 + ∑ kᵢ)!. The products of each Bernstein basis function with Nₐ Nᵦ are integrated once, then combined with the determinant coefficients for each cell. This handles curved cells and either consistent orientation.

The `'chrono-10'` stiffness and corotation options normally use the four-corner volume for lumping. Setting `massModel: 'consistent'` explicitly selects physical reference inertia even with that stiffness convention. `element.quadratic.massVolume` reports the volume used in the calculation. The [current-volume plastic force convention](SOLID_MECHANICS.md#current-volume-force-convention) also leaves the matrix in the original reference configuration.

A uniform gravity vector g produces the equivalent load M g with the same acceleration at every node. A straight quadratic cell has signed row sums of −ρ V / 20 at each corner and ρ V / 5 at each edge node. This represents virtual work for quadratic interpolation. The matrix remains positive definite. Replacing it with a diagonal of those row sums would give negative corner inertia. The default equal-share model avoids this issue.

## Dynamics and modes

The nonlinear backward Euler system adds (1/h² + α/h) M to the tangent for time step h and mass damping coefficient α. Moving prescribed coordinates enter the free equations through the off-diagonal mass blocks. Support reactions include the full inertia and damping terms. For consistent linear dynamics, `reaction` gives the force at the integration point in time, the end of a backward Euler step or the midpoint of an implicit midpoint step. Hold constrained axes at zero in linear models. Use the plastic models for prescribed ramps. Nonlinear failures preserve the accepted state.

Dense modal analysis solves the free symmetric generalized problem K φ = λ M φ. The [sparse mode solver](CONTINUUM.md#sparse-vibration-modes) uses D = diag(M), A = D⁻¹ᐟ² K D⁻¹ᐟ² and B = D⁻¹ᐟ² M D⁻¹ᐟ². It constructs a B-orthonormal trial space using sparse matrix-vector products. This yields φᵢᵀ M φⱼ = δᵢⱼ in physical coordinates. The convergence test uses ‖D⁻¹ᐟ² (K φ − λ M φ)‖₂. For lumped mass B is the identity. The reported nonzero count refers to reduced stiffness. Inspect `model.massMatrix.nnz` for full inertia storage.

The consistent option adds assembly and matrix-vector work. It introduces no dense global storage in the sparse path. Inertia stays fixed after assembly. Variable density within an element, remeshing with momentum transfer and a choice of different mass models within a single mesh are outside this interface. Beam, frame and shell models have separate mass formulations.

## Analytical checks

The [tests](../../functions/tests/consistent-mass.test.ts) check the following cases and support reactions, adaptive rejection, failure rollback and a 641-node sparse calculation.

- For X = (±r(1 + 0.2 r), s(1 + 0.3 s), t(1 + 0.4 t)) and v = (r², 0, 0), integrate r⁴ (1 + 0.4 r)(1 + 0.6 s)(1 + 0.8 t) term by term. Both orientations recover this degree-seven kinetic integral. Uniform gravity on a free straight cell gives the same acceleration at all ten nodes.
- Free only the AB x axis on a straight unit right tetrahedron with ρ = 3 kg/m³, E = 12000 Pa and ν = 0.25. The stiffness is 6400 N/m. The consistent mass is 8ρ V / 105 = 4/105 kg, giving ω² = 168000 s⁻². The default lumped value gives 128000 s⁻². The midpoint test checks energy conservation and second-order convergence to the analytical cosine motion.
- A fixed-free bar with n = 640 equal members of length h has squared frequencies ω² = 6 E (1 − cos θ) / (ρ h² (2 + cos θ)), where θ = (j + ½) π / n for zero-based j. The sparse test checks the lowest five modes, their independent residuals and mass inner products. Separate curved-cell tests recover six rigid modes and compare dense and sparse vibration under prestress.

## Chrono 10.0.0 comparison

The native [ChElementTetraCorot_10](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChElementTetraCorot_10.cpp) uses equal shares of its corner mass. An isolated C++ harness ran that native control and a second case with an **externally supplied consistent matrix**. The second case used the element's public `ShapeFunctions` and 125 Gauss points. Both retained Chrono's original stiffness, sparse LU solver and implicit linearized time stepper.

1. Read the three sets of 30 xyz coordinates from the [mass fixture](../../functions/tests/fixtures/chrono-mass.csv). Use E = 12000 Pa, ν = 0.25, ρ = 3 kg/m³, no gravity, zero damping and one thread. Hold the corners fixed and use the two edge loads from the example.
2. For the supplied matrix, use the tensor product of five-point Gauss–Legendre rules on [0, 1]³. Map (a, b, c) to r = a, s = (1 − a)b, t = (1 − a)(1 − b)c with weight factor (1 − a)² (1 − b). At each point evaluate the reference position X from native shapes. Compute each Jacobian column as X(ξ + ½ eᵢ) − X(ξ − ½ eᵢ), exact for this polynomial. Integrate the shape products times ρ and the absolute physical determinant. Supply this matrix through `ComputeKRMmatricesGlobal` and `ComputeMmatrixGlobal`.
3. Record the 10 × 10 scalar inertia block in row order. Advance from rest for 100 steps at 0.2 ms and record the 18 free displacement components at steps 1, 5, 10, 20, 50 and 100. The [motion fixture](../../functions/tests/fixtures/chrono-mass-motion.csv) labels each row with the geometry, supplied-mass flag and step.
4. Run `cd functions && bun test tests/consistent-mass*.test.ts` after building. The [replay](../../functions/tests/consistent-mass-chrono.test.ts) selects `quadraticConvention: 'chrono-10'` and backward Euler. Fixed corners keep the native rotation constant. The sparse solver uses absolute tolerance 10⁻¹⁵ and relative tolerance 10⁻¹².

| Maximum absolute difference across three geometries | Native lumped control | Supplied consistent matrix |
| --- | ---: | ---: |
| Scalar mass entry (kg) | 0 | 6.94 × 10⁻¹⁷ |
| Dense displacement (m) | 3.38 × 10⁻¹⁶ | 2.83 × 10⁻¹⁶ |
| Sparse displacement (m) | 3.57 × 10⁻¹⁶ | 3.65 × 10⁻¹⁵ |

The table rounds up the largest errors across 600 scalar matrix entries and 648 displacement samples in a Linux x86-64 run. It checks the chosen linearized loading paths with fixed corners. The comparison leaves arbitrary rotations, plastic behavior and coupled contact outside its scope.
