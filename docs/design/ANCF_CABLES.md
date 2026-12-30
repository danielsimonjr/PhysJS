# Three-dimensional ANCF cables

The absolute nodal coordinate formulation (ANCF) describes a slender elastic cable by its centerline and material slope. This model resolves large bending rotations, extension, compression and inertia on a cubic curve. Use it for a flexible wire or a slender cantilever in space. Choose a spatial beam for section twist or a rope model for tension-only constraints.

Run [the example](../../examples/ancf-cable.ts) with `bun examples/ancf-cable.ts` after building. Its [two-element YAML input](../../examples/ancf-cable.yaml) describes a 1 m cantilever with a (1, −8, 4) N end load. The static tip is approximately (0.960281, −0.241514, 0.120757) m. The example releases the tip, repeats a controlled 20 ms pulse and then applies a point load between nodes.

## State and loads

Use `createAncfCable(options)` or `createSparseAncfCable(options)`. Both support version 1 JSON and YAML through `serializeContinuum` and `loadContinuum`, with types `ancf-cable` and `sparse-ancf-cable`. Scenarios store initial conditions.

Each node has a world `position` in m and a dimensionless `slope` equal to the derivative of that position with respect to unstretched length X. Connect consecutive elements in the same material direction. Sharing a node enforces continuity of both vectors. The six entries per node in `rest` store initial xyz followed by initial slope xyz. Add `displacement` to obtain the current values. The entries of `velocity` are in m/s and 1/s.

- Set six `fixed` flags to clamp a node or only the first three for a position support. On fixed coordinates, `prescribed` sets changes relative to `rest`. The corresponding `reaction` entries include inertia and damping during motion.
- The first three components of `load` are a world force. The remaining three are generalized forces in N m doing work against changes in slope. A slope can stretch and rotate, so these entries cannot be read directly as physical torques. For a rigid virtual rotation, a slope s and conjugate load g contribute a moment s × g.
- The optional point `mass` is translational. Each element supplies an ordered node pair, `young` in Pa, `density` in kg/m³, `area` in m², equal-axis area moment `inertia` in m⁴ and unstretched `length` L in m (default initial chord). A stress-free straight state has unit slopes along the chord and chord length L. Curved input or an incompatible length can introduce prestress.
- Uniform `gravity` in m/s² and element `lineLoad` in world N/m of unstretched length are integrated into the initial `load`. Preserve a copy if changing only applied forces. For a concentrated dead force at fraction t ∈ [0, 1], add the vector from `ancfCablePointLoad(model, elementIndex, t, force)` to `load`. The same interpolation evaluates position and velocity in `ancfCableSection(model, elementIndex, t)`, preserving the virtual work of the force.

## Mechanics and integration

With t = X/L and u = 1 − t, the position r is a linear combination of the two positions and two slopes in nodal order, with coefficients

```text
N = [u² (1 + 2t), L t u², t² (1 + 2u), −L t² u].
ε = (r′ · r′ − 1) / 2
κ = (r′ × r″) / |r′|³
U = ½ ∫ (EA ε² + EI κ · κ) dX
M = ρ A ∫ Nᵀ N dX   (each Cartesian direction)
```

Derivatives are with respect to X. Extension uses five Gauss points, exact for the degree-eight integrand. Bending uses three Gauss points per element. The tangent is the analytic Hessian of this quadrature energy. `ancfCableResponse` and `sparseAncfCableResponse` return the positive energy gradient as `internal`, full tangent, energy split and kinetic energy. Section output includes slope, unit tangent, stretch, Green strain, curvature vector, curvature magnitude, `axialForce` EA ε conjugate to Green strain and `bendingMoment` EI |κ|. Uniform stretch λ gives a physical end force λ EA ε.

The consistent `massMatrix` is integrated exactly and held in CSR on both paths. `mass` contains its diagonal for inspection. Sum physical mass using `totalMass`. The optional `damping` rate α in 1/s contributes a force α M v on the left hand side.

| Operation | Dense | Sparse |
| --- | --- | --- |
| Static equilibrium | `solveAncfCable` | `solveSparseAncfCable` |
| Backward Euler | `stepAncfCable` | `stepSparseAncfCable` |
| Controlled step size | `stepAdaptive` | `stepAdaptive` |

Static `steps` ramp loads from `previousLoad` to `load`. Successful equilibrium clears velocity. Dynamic `steps` subdivide the supplied time interval at constant applied load. Both ramp prescribed coordinates to their targets and commit only after all steps succeed. Adaptive integration defaults to SDIRK2 and also accepts `method: 'backward-euler'`. Its displacement and velocity tolerances apply numerically to slopes and slope rates too. Split calls at load discontinuities. For a support velocity jump Δv_c at the start of a ramp, the consistent matrix couples the free coordinates through M_ff Δv_f + M_fc Δv_c = 0 in the impulsive limit. The second SDIRK2 stage extrapolates both velocity blocks together.

The dense path allows 256 nodes and uses MathTS LU. The sparse path assembles only free coordinates in each Newton correction and checks the residual of MathTS MINRES with Jacobi scaling by default. Sparse response queries assemble the full CSR tangent. Refine both time and mesh, especially for large stiffness ratios or high curvature. Provide sufficient static supports. The solver can encounter singular tangents near buckling. Curvature is undefined where r′ vanishes. Subdivision of quadratic derivative bounds rejects unresolved or vanishing tangents anywhere in an evaluated element, including between quadrature points. It tests individual configurations only.

This formulation omits transverse shear, torsion, section rotary inertia, permanent set, contact, self-collision and follower loads. Gravity and point masses are supported. Chrono's material strain-rate damping and curved stress-free initial geometry are outside this model.

## Project Chrono 10.0.0 controls

The [native comparison tests](../../functions/tests/ancf-cable-chrono.test.ts) use external PyChrono observations with `ChSystemSMC`, one thread, sparse QR, zero gravity and no contact. Build a straight x-axis `ChMesh` from `ChNodeFEAxyzD` nodes with slope (1, 0, 0), clamping the first node. Connect each pair with `ChElementCableANCF` and `ChBeamSectionCableANCF` using E = 100 kPa, A = 0.01 m², I = 0.0001 m⁴ and ρ = 500 kg/m³.

For the [local control](../../functions/tests/fixtures/chrono-ancf-local.csv), use one element of length 0.5, 1 or 1.7 m. After setup apply each of seven prescribed tip positions and slopes from the first seven columns, then sample `ComputeInternalForces` and `EvaluateSectionStrain(0, ...)`. Chrono returns restoring forces with the opposite sign to the energy gradient and twice the Green strain in its first section component. The second component is curvature magnitude. Maximum absolute differences across 21 configurations were 2.28 × 10⁻¹³ in the 252 generalized force components (N or N m), 2.23 × 10⁻¹⁶ in doubled strain and 1.34 × 10⁻¹⁵ m⁻¹ in curvature.

For the [cantilever control](../../functions/tests/fixtures/chrono-ancf-tip.csv), discretize 1 m into 1, 2, 4 or 8 equal elements. PhysJS uses the sparse solver at two elements and dense otherwise. All maxima below are componentwise absolute differences against Chrono across the four meshes.

- Static loading follows (1, −2, 1), (1, −8, 4), (−2, −18, 9) and (0, 0, 0) N. Use `DoStaticNonlinear(40)` for each target and eight load increments per PhysJS solve.
- Start each transient from rest. Apply (1, −8, 4) N for 20 ms, release for 20 ms and sample every 5 ms. Use `ChTimestepperEulerImplicit` with a 60-iteration limit, absolute tolerance 10⁻¹², relative tolerance 10⁻¹⁰ and equal PhysJS and Chrono time steps. The last three CSV columns are material slope rates in 1/s.

| Control | Tip samples | Position (m) | Slope | Velocity (m/s) | Slope rate (1/s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Static | 16 | 1.11 × 10⁻⁸ | 1.69 × 10⁻⁸ | — | — |
| 1 ms | 32 | 4.25 × 10⁻¹⁴ | 1.33 × 10⁻¹² | 2.12 × 10⁻¹¹ | 1.32 × 10⁻⁹ |
| 0.5 ms | 32 | 2.53 × 10⁻¹⁵ | 4.11 × 10⁻¹⁴ | 6.37 × 10⁻¹³ | 3.59 × 10⁻¹¹ |

These figures measure agreement between discretizations using the same spatial and time integration choices. They do not estimate continuum error. [Independent tests](../../functions/tests/ancf-cable.test.ts) check uniform extension, the small-load cantilever limit, both energy derivatives, rigid transformations, angular balance, exact rotational inertia, gravity and load transfer, singular geometry, failed solves and adaptive free fall.
