# Three-dimensional ANCF cables

The absolute nodal coordinate formulation (ANCF) describes a slender elastic cable by its centerline and material slope, with an optional seventh nodal twist coordinate for Saint-Venant torsion. This model resolves large bending rotations, extension, compression, torsion and consistent inertia on a cubic curve. Use it for a flexible wire, tether, or slender cantilever in space. For coupled asymmetric cross-section warping or transverse shear, use a spatial beam or a [fully parameterized ANCF beam](ANCF_BEAMS.md). A rope model supports tension-only constraints.

Run [the example](../../examples/ancf-cable.ts) with `bun examples/ancf-cable.ts` after building. Its [two-element YAML input](../../examples/ancf-cable.yaml) describes a 1 m cantilever with a (1, −8, 4) N end load. The static tip is approximately (0.960281, −0.241514, 0.120757) m. The example releases the tip, repeats a controlled 20 ms pulse and then applies a point load between nodes.

Use [axial springs and dashpots](ANCF_SPRINGS.md) to connect material points or support a span. Use [hinged junctions](ANCF_HINGES.md) to join branches while allowing independent slopes. See [moving cable supports](ANCF_CABLE_FRAMES.md) to attach a position or align the slope while retaining local stretch. [Two-way rigid attachments](ANCF_CABLE_WORLD.md) transfer cable forces and moments to moving bodies.

## State and loads

Use `createAncfCable(options)` or `createSparseAncfCable(options)`. Both support version 1 JSON and YAML through `serializeContinuum` and `loadContinuum`, with types `ancf-cable` and `sparse-ancf-cable`. Scenarios store initial conditions.

Each node has a world `position` in m and a dimensionless `slope` equal to the derivative of that position with respect to unstretched length X. Connect consecutive elements in the same material direction. Sharing a node enforces continuity of both vectors. The six entries per node in `rest` store initial xyz followed by initial slope xyz. Add `displacement` to obtain the current values. The entries of `velocity` are in m/s and 1/s. Supply these six initial values per node using the optional `velocity` field.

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

Derivatives are with respect to X. Extension uses five Gauss points, exact for the degree-eight integrand. Bending uses three Gauss points per element. With the default straight reference and no damping, `ancfCableResponse` and `sparseAncfCableResponse` return the positive energy gradient as `internal`, the analytic energy Hessian as `tangent`, the energy split and kinetic energy. Section output includes slope, unit tangent, stretch, Green strain, curvature vector, curvature magnitude, `axialForce` EA ε conjugate to Green strain and `bendingMoment` EI |κ|. Uniform stretch λ gives a physical end force λ EA ε.

The consistent `massMatrix` is integrated exactly and held in CSR on both paths. `mass` contains its diagonal for inspection. Sum physical mass using `totalMass`. The optional `damping` rate α in 1/s contributes a force α M v on the left hand side.

| Operation | Dense | Sparse |
| --- | --- | --- |
| Static equilibrium | `solveAncfCable` | `solveSparseAncfCable` |
| Backward Euler | `stepAncfCable` | `stepSparseAncfCable` |
| Controlled step size | `stepAdaptive` | `stepAdaptive` |

Static `steps` ramp loads from `previousLoad` to `load`. Successful equilibrium clears velocity. Dynamic `steps` subdivide the supplied time interval at constant applied load. Both ramp prescribed coordinates to their targets and commit only after all steps succeed. Without contact, adaptive integration defaults to SDIRK2 and also accepts `method: 'backward-euler'`. Its displacement and velocity tolerances apply numerically to slopes and slope rates too. Split calls at load discontinuities. For a support velocity jump Δv_c at the start of a ramp, the consistent matrix couples the free coordinates through M_ff Δv_f + M_fc Δv_c = 0 in the impulsive limit. The second SDIRK2 stage extrapolates both velocity blocks together.

The dense path allows 256 nodes and uses MathTS LU. The sparse path assembles only free coordinates in each Newton correction and checks the residual of MathTS MINRES with Jacobi scaling by default. Sparse response queries assemble the full CSR tangent. Refine both time and mesh, especially for large stiffness ratios or high curvature. Provide sufficient static supports. The solver can encounter singular tangents near buckling. Curvature is undefined where r′ vanishes. Subdivision of quadratic derivative bounds rejects unresolved or vanishing tangents anywhere in an evaluated element, including between quadrature points. It tests individual configurations only.

Use [spherical probes and pairs of cable patches](ANCF_CONTACT.md) for sliding loads, impact, two-way reactions with rigid bodies and self-contact between selected folds. Use [distributed line contact](ANCF_LINES.md) to discover contacting spans automatically and resolve extended or parallel overlaps.

## Optional cable torsion (7-DOF mode)

Supplying a positive shear modulus `shear` (Pa) on every element activates a seventh nodal twist angle coordinate θ (rad) per node (`model.dofsPerNode === 7`, 14 DOFs per element) while keeping 6-DOF cables bit-for-bit unchanged when omitted. Optional element fields are `torsion` (Saint-Venant constant J in m⁴, default `2 * inertia`), `polarInertia` (I_p in m⁴, default `2 * inertia`), `torsionDamp` (Kelvin–Voigt torsional time constant in s, default `alphaDamp`), and `lineTorque` (distributed axial torque in N m/m). Optional node fields are `twist` (initial θ in rad, default 0) and `rotaryInertia` (lumped torsional inertia in kg m²); nodal `fixed`, `prescribed`, `load`, and `velocity` take seven entries (index 6 is twist).

The twist is an independent torsional bar along the centerline. Linear interpolation θ(t) = (1 − t)θ_A + t θ_B contributes ½ GJ L (τ − τ₀)² to `strainEnergy` (reported separately as `torsion`), consistent rotary inertia (ρ I_p L / 6) [[2, 1], [1, 2]] to `massMatrix`, and Kelvin–Voigt damping β_t GJ L τ̇² to `materialPower`. Use `ancfCablePointTorque(model, elementIndex, t, torque)` for concentrated axial torques between nodes, `ancfCableSection` for `twist`, `twistRate`, `torsionStrain`, `torsionalMoment`, and `viscousTorsionalMoment`, and optional `twist` targets on `AncfCableFrame` (`twistTorque` reaction). This formulation omits transverse shear, cross-section warping, permanent set and follower loads. Gravity and point masses are supported.

The torsional bar has these limits:

- Torsion and bending do not couple. On a curved cable, the twist adds no centerline force and no bending moment, and the curvature and its rotation in space add no twist. The end torques of a curved element act about different tangents, and no bending couple balances that difference.
- The rotary inertia includes only the twist rate. It omits the section spin that a turning centerline causes.
- Contact does not read the twist. [Sphere, pair](ANCF_CONTACT.md) and [line](ANCF_LINES.md) contact ignore the twist rate in the slip velocity, and contact friction applies no torque to the twist coordinate.

Use a spatial beam or a [fully parameterized ANCF beam](ANCF_BEAMS.md) when these effects are important.

## Choosing the elastic reference

Set `reference` on each element. Adjacent elements can use different references.

| Reference | Setup | Appropriate use |
| --- | --- | --- |
| `straight` (default) | Stress-free axial strain and curvature are zero. | A straight wire or a deliberately prestrained shape. |
| `initial-strain` | Capture Green strain ε₀ and curvature magnitude k₀ = \|κ₀\| at each integration point. | A naturally curved, free-to-rotate centerline. |
| `chrono-10` | Store the initial elastic force vector f₀ in world axes and subtract it at every evaluation. | Reproducing Chrono 10.0.0 setup and reactions. |

Run `bun examples/ancf-arc.ts` after building to [load and release a curved wire](../../examples/ancf-arc.ts). The [YAML input](../../examples/ancf-arc.yaml) restrains motion to the xy plane. In `initial-strain` mode the elastic energy density becomes ½ EA (ε − ε₀)² + ½ EI (k − k₀)². The section query exposes `referenceStrain` and `referenceCurvature`. Elastic `axialForce` and `bendingMoment` use the signed differences. Rigid translations and rotations preserve this energy.

The scalar curvature model has no section director. Changing the bending plane at unchanged curvature magnitude costs no bending energy. A planar, naturally curved wire can have zero linear stiffness for out-of-plane motion, even when its root is clamped. Restrain those modes for static equilibrium or use a spatial beam when bending direction matters. At zero curvature the gradient of k is undefined. If k₀ is nonzero, a trial that straightens that integration point exactly is rejected. No test traces the path through intermediate configurations.

In `chrono-10` mode `strainEnergy` and elastic section forces use the straight constitutive law. If a node supplies initial velocity, f₀ includes the associated material damping force. Setting velocity on the model after creation leaves f₀ unchanged. The corrected elastic `potential` subtracts the setup energy and the work f₀ · displacement for these elements. At zero initial speed its gradient vanishes at setup. At nonzero speed the gradient plus the current damping force vanishes instead. The offset leaves the elastic Hessian unchanged. The offset is a fixed generalized force, so this potential need not be positive and can change under a rigid rotation. This convention can generate a net moment during motion. Use it for native comparison and keep the default chord length to reproduce Chrono's setup. For the other references `potential` equals `strainEnergy` before adding any contact pressure energy.

## Material damping

Set `alphaDamp` per element to a nonnegative material time constant β in seconds. Zero is the default. This follows `ChElementCableANCF.SetAlphaDamp`. It is independent of mass-proportional `damping` and affects dynamics only. Each axial and bending strain s contributes the following generalized force and loss at a quadrature point, with K equal to EA or EI multiplied by its integration weight and g the derivative of s with respect to coordinates q.

```text
ṡ = gᵀ v
f_viscous = β K ṡ g
P_loss = β K ṡ²
D = ∂f_viscous/∂v = β K g gᵀ
∂f_viscous/∂q = β K (ṡ H + g (H v)ᵀ),   H = ∂g/∂q
```

The bending strain is curvature magnitude k. A rigid spin or a pure change in bending plane therefore dissipates no energy. At a straight point the rate law uses zero bending damping. PhysJS also treats kL ≤ 64 machine epsilons as straight for the rate law and initial curvature, avoiding an arbitrary axis from roundoff. Native probes still produced damping for tiny nonzero curvature. This scalar rate law has a discontinuity at zero curvature. A step beginning at an inflection may require smaller increments.

`ancfCableResponse(model, displacement?, velocity?)` and its sparse equivalent combine the elastic gradient and material `dampingForce` in `internal`. Inputs default to the current state. `materialPower` is the nonnegative power loss in W. `tangent` holds the derivative at fixed velocity. `dampingMatrix` holds D when material damping is enabled. Neither matrix includes inertia or mass-proportional damping. The section query also gives `strainRate`, `curvatureRate`, `viscousAxialForce` and `viscousBendingMoment`.

Implicit stages evaluate the rate at the trial velocity and add D/h to the position tangent for stage duration h. The resulting matrix is generally nonsymmetric. For a sparse dynamic step with any positive `alphaDamp` or a `sphereContact` or `selfContact` configuration, use the sparse LU controls `linear.ordering` and `linear.maxRefinements`. Other sparse cable solves use MINRES. Both support residual tolerances. Static solves ignore the current velocity. A fixed setup offset remains active, including any contribution from the initial velocity.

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

### Material damping and curved setup

The [curved cable comparisons](../../functions/tests/ancf-material-chrono.test.ts) use the same material, solver, engine version and thread count. PhysJS selects `reference: 'chrono-10'` for these controls.

In the [imposed state table](../../functions/tests/fixtures/chrono-ancf-rates.csv), each of three starting geometries uses the setup positions and slopes from case zero. For every row, set all 12 coordinates q and rates v after setup. Read `ComputeInternalForces` and the center strain outputs. Seven cases cover the assembled state, a rigid quarter turn, spatial deformation, axial and transverse motion, a change in bending plane and a rigid spin. Each case uses four settings of element `SetAlphaDamp` and section `SetRayleighDamping`. Setting only the latter to 0.04 gave the undamped response. Across these 84 cases the maximum difference in 1,008 generalized restoring components was 2.85 × 10⁻¹³ N or N m. Maximum differences in twice the Green strain and curvature were 1.12 × 10⁻¹⁵ and 3.34 × 10⁻¹⁶ m⁻¹.

For a 1 m chord along x with initial slopes (0.8, 0.6, 0) and (0.8, −0.6, 0), the native root restoring force changed from zero to (−75.192434, 75.192434, 0) N after a rigid 90° turn about z. The fixed setup force convention reproduces this result. With `initial-strain`, the [independent rigid-motion test](../../functions/tests/ancf-material.test.ts) instead bounds the full generalized residual norm by 10⁻¹⁰.

For the [tip control](../../functions/tests/fixtures/chrono-ancf-arc.csv), sample θ from 0 to 0.7 rad in one, two or four equal intervals. Use positions (sin θ, 1 − cos θ, 0) / 0.7 m and slopes (cos θ, sin θ, 0). Clamp the first node. PhysJS uses the sparse solver at two elements and dense otherwise. Rows marked −1 are static with zero damping, with loads (1, −2, 1), (1, −8, 4), then (0, 0, 0) N. The other rows use 1 ms fully implicit Euler steps at β = 0, 0.006 or 0.025 s. Start at rest with a (1, −8, 4) N load for 20 ms, then release for 40 ms. Record the tip every 5 ms.

| Control | Tip samples | Position error (m) | Slope error | Velocity error (m/s) | Slope rate error (1/s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Static | 9 | 1.07 × 10⁻¹⁰ | 1.87 × 10⁻¹⁰ | — | — |
| Undamped | 36 | 5.67 × 10⁻¹³ | 1.89 × 10⁻¹¹ | 8.67 × 10⁻¹¹ | 2.93 × 10⁻⁹ |
| β = 0.006 s | 36 | 1.04 × 10⁻¹¹ | 6.98 × 10⁻¹¹ | 8.23 × 10⁻¹⁰ | 5.66 × 10⁻⁹ |
| β = 0.025 s | 36 | 9.50 × 10⁻¹² | 1.17 × 10⁻¹⁰ | 9.05 × 10⁻¹⁰ | 2.18 × 10⁻⁸ |

The [moving setup control](../../functions/tests/fixtures/chrono-ancf-startup.csv) uses the same three reference geometries and β = 0.025 s. Before setup set the tip velocity to (−0.5, 1, 0.2) m/s and the slope rate to (0.5, −1, 0.34) per second. Record the force, then reset the rates to zero and record again without changing geometry. In the straight case the native root restoring force goes from zero to 16.25 N along x. This illustrates the fixed setup offset even in an initially straight element.

The controls measure forces and motion over the specified states. They do not establish equivalence for passage through a zero-curvature point or other cable formulations.
