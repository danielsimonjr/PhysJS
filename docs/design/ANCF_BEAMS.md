# Torsion and shear in fully parameterized ANCF beams

For a cable or strip that must transmit torque, choose a fully parameterized absolute nodal coordinate formulation (ANCF) beam. Each node stores its position and three material gradients in world coordinates. The two transverse gradients describe section orientation and deformation independently of centerline bending. This gives twelve coordinates per node and 24 per element. The [six-coordinate ANCF cable](ANCF_CABLES.md) remains useful for efficient bending and sliding contact. It has no twist coordinate.

Run `bun examples/ancf-twist.ts` after building. [The example](../../examples/ancf-twist.ts) clamps a one-metre strip, twists its tip using four edge forces, and releases the load. The initial tip twist is 0.1174523 rad. The actual end moment is 0.397278 N m and the clamped reaction is −0.397278 N m. After 40 ms of damped motion, the angle is 0.004974 rad.

For the three-node formulation use [quadratic ANCF beams](ANCF_QUADRATIC.md). These share the same operations and material models. The setup and equations below describe the default two-node Hermite formulation.

## Setup and operations

Use `createAncfBeam(options)` or `createSparseAncfBeam(options)`. Version 1 JSON and YAML scenarios accept `ancf-beam` and `sparse-ancf-beam`. The scenario describes the initial configuration.

- A node supplies `position` in m and the dimensionless vectors `slope`, `directorY`, `directorZ`. For an initially straight beam along x, use (1,0,0), (0,1,0), (0,0,1) respectively. Orient adjacent elements consistently. A shared node also shares all gradients. For a naturally curved beam, sample centerline positions, tangents and transverse directions and give each element its reference arc length. The interpolated initial volume is stress free.
- Node arrays `fixed`, `load`, `velocity` and `prescribed` use 12 entries in the same order, with xyz components in each triple. Position loads are forces in N. Gradient loads in N m act on changes in material gradients. Velocities are in m/s and gradient rates in 1/s. Prescribed changes on fixed coordinates are relative to `rest`. The optional point `mass` adds translational inertia only.
- Each element gives two ordered `nodes`, full rectangular `width` along Y and `height` along Z, nominal `length` in m (initial chord by default), `young` in Pa, `poisson` in (−1, 0.5), and `density` in kg/m³. For directional stiffness replace `young` and `poisson` with the [nine orthotropic constants](ANCF_ORTHOTROPY.md). Use [bonded layers](ANCF_LAYERS.md) for varying stiffness, orientation, density and damping through the height. Optional positive `shearFactorY` and `shearFactorZ` multiply the material 12 and 13 shear stiffnesses respectively. Both default to one. `alphaDamp` in seconds sets the strain-rate coefficient. Global `damping` in 1/s multiplies the mass matrix. Uniform `gravity` in m/s² contributes to the initial load.
- The model exposes flat `rest`, `displacement`, `velocity`, `load`, `prescribed` and `reaction` buffers. The current coordinates equal rest plus displacement. `massMatrix` is the full consistent CSR matrix. `mass` stores its diagonal for inspection. `totalMass` is the physical mass.

| Operation | Dense | Sparse |
| --- | --- | --- |
| Static equilibrium | `solveAncfBeam` | `solveSparseAncfBeam` |
| Backward Euler | `stepAncfBeam` | `stepSparseAncfBeam` |
| Current response and derivatives | `ancfBeamResponse` | `sparseAncfBeamResponse` |
| Undamped vibration modes | `ancfBeamModes` | `sparseAncfBeamModes` |
| Adaptive SDIRK2 or backward Euler | `stepAdaptive` | `stepAdaptive` |

The dense constructor allows 128 nodes. Sparse Newton corrections use reduced MathTS LU, accepting `linear.ordering`, `linear.maxRefinements` and residual tolerances. Static `steps` ramp from the previous load and clear velocity at equilibrium. Dynamic `steps` subdivide the supplied time interval at a constant load. Prescribed coordinates follow linear ramps. Failed solves roll back the interval. Adaptive tolerances apply to the gradient entries as well as translation. Split calls at discontinuous changes in loading.

Response queries accept optional displacement and velocity buffers. `internal` is the elastic gradient plus material damping. `tangent` is its derivative at fixed velocity. `dampingMatrix` differentiates with respect to velocity. Neither derivative includes global mass damping or acceleration. `strainEnergy`, `kinetic` and `materialPower` report J, J and W respectively. Modes use the current elastic tangent with the full mass matrix. Evaluate them near stable equilibria. The sparse mode solver takes the requested number of low modes and returns convergence diagnostics.

## Applying and measuring torque

Use `ancfBeamPointLoad(model, element, t, eta, zeta, force)` to compute a full generalized load vector at a material point. The longitudinal fraction t runs from 0 to 1. Transverse coordinates η and ζ run from −1 to 1. Opposite forces at two edges of the tip apply a couple with zero resultant. Accumulate these loads in the model's `load` vector. A dead force has fixed world components, so its moment changes as the beam twists.

For each node, the moment about its current position is the sum of each gradient crossed with its conjugate load. Use `ancfBeamMoment(model, node)` for applied loads and `ancfBeamMoment(model, node, model.reaction)` for support moments. To sum moments about an external origin, also add each current position crossed with its translational force.

`ancfBeamPoint(model, element, t, eta?, zeta?)` gives the interpolated position, velocity, basis, deformation gradient, Green–Lagrange strain, strain rate, second Piola–Kirchhoff stress including material damping and its von Mises equivalent. The field `cauchy` gives stress in current world coordinates and `jacobian` gives the local deformed volume ratio. The last two arguments default to zero. The three `basis` vectors are the reference axes used for the tensors. The deformation maps components in that basis to world vectors. The point stress uses the full constitutive matrix. The force integration defaults to the selective rule below.

For a [layered beam](ANCF_LAYERS.md), `ancfBeamLayerPoint` evaluates either side of an interface. `ancfBeamSection` integrates the world force and moment on a cut at fixed t for each layer and for the complete section. A homogeneous section uses a single layer.

## Kinematics and constitutive law

For material coordinates X = t L, Y = η width / 2 and Z = ζ height / 2, let r be the [cubic Hermite centerline](ANCF_CABLES.md#mechanics-and-integration). Let dᵧ and d𝓏 be the linear interpolants of the nodal transverse gradients. Then

```text
p(X,Y,Z) = r(X) + Y dᵧ(t) + Z d𝓏(t)
J = [p,X  p,Y  p,Z]
F = J J₀⁻¹
E = (Fᵀ F − I) / 2
S = C (E + β Ė)
M = ∫ ρ Nᵀ N dV₀ .
```

Here J₀ is the initial Jacobian, C the isotropic or orthotropic Saint Venant–Kirchhoff tensor with the stated shear factors, β the material damping time and N the eight scalar position interpolation functions. The shape functions give consistent rotational as well as translational inertia. Six axial Gauss points and two across each section dimension integrate the mass exactly for this polynomial geometry.

With the default `integration: 'selective'`, internal forces use three axial and two Gauss points per transverse direction. The normal block at those points has the directional Young moduli on the diagonal and zeros elsewhere. Three section-center points integrate the difference between the full normal elasticity matrix and this block. The split reduces Poisson locking. The optional [full integration rule](ANCF_ORTHOTROPY.md#integration-and-resolution) uses all constitutive terms at 45 points. With B the derivative of engineering strain with respect to nodal coordinates, the residual integrates Bᵀ S. Its linearization includes the stress-dependent geometric term and the derivative of B v for material damping. Implicit steps include the velocity variation δv = δq / h. Damping generally produces a nonsymmetric position derivative.

The default `materialFrame: 'section'` uses the reference X tangent, a normal from the cross product of the reference X and Y tangents, and the corresponding orthogonal Y axis at each integration point. `materialFrame: 'chrono-10'` applies shear factors and the Poisson split in fixed reference world coordinates. Both choices are invariant under a subsequent rigid motion of the current state. With the latter convention, reorienting the initial mesh can change the response.

The determinant of J varies affinely across each section and quartically along X. The solver checks the endpoints and stationary points along the four longitudinal corner lines, rejecting collapse or inversion even between quadrature stations. This check applies to each evaluated configuration. Refine large load increments to follow the intended rotation branch. Use enough elements to resolve twist, since interpolating nearly opposite directors can collapse a section. The section can deform affinely. The model omits independent section warping, permanent deformation and contact probes. The constitutive model is intended for modest material strains with large rotations.

## Verification

[Independent tests](../../functions/tests/ancf-beam.test.ts) check axial extension, rotational inertia, rigid motion of a curved beam, force couples, tangent derivatives, free fall, inversion, failure rollback, scenarios and vibration modes. For a small prescribed twist with undistorted end sections, stiffness approaches G A (kᵧ height² + k𝓏 width²) / (12 L). This is a constrained section result. A freely warping rectangular bar can have different torsional stiffness.

For a square section, free only the Y-gradient z and Z-gradient y coordinates away from a clamped root. The antisymmetric branch is a torsional wave of speed c = √(G / ρ) with unit shear factors. For n equal linear director intervals the first mode satisfies

```text
ω² = 6 c² (n/L)² (1 − cos(π/(2n))) / (2 + cos(π/(2n))) .
```

The test verifies the discrete prediction at n = 1, 2, 4, 8 and 16. At n = 16 the relative frequency error against the continuous limit c / (4 L) is below 0.041%.

### Project Chrono 10.0.0 controls

The [native comparisons](../../functions/tests/ancf-beam-chrono.test.ts) use an external C++ client with `ChElementBeamANCF_3243`, `ChNodeFEAxyzDDD`, `ChMaterialBeamANCF`, continuous integration, one thread, zero gravity and sparse LU. The gradient-deficient `ChElementCableANCF` lacks torsional stiffness. The present tests measure the fully parameterized element. Use a 1 m beam of width 0.1 m and height 0.08 m with Young's modulus 1 MPa and density 500 kg/m³. The native shear coefficients k₁ and k₂ were measured to scale xz and xy respectively. Set `shearFactorY` to k₂, `shearFactorZ` to k₁ and `materialFrame` to `'chrono-10'` for reproduction.

The [imposed-state table](../../functions/tests/fixtures/chrono-ancf-beam-local.csv) uses one clamped element. Cases 0–6 start straight along x. Cases 7–9 use the endpoints of the arc (sin θ, 1 − cos θ, 0) / 0.6 for θ = 0 and 0.6. The corresponding slope is (cos θ, sin θ, 0), with Y director (−sin θ, cos θ, 0) and Z director (0,0,1). Use L = 1 m in both cases. After setup impose the 12 listed tip coordinates and 12 rates. Read `ComputeInternalForces` with opposite sign to PhysJS `internal`, `GetGreenLagrangeStrain` and `GetPK2Stress` at normalized coordinates (0.24, −0.5, 0.7), and the x-coordinate block of `ComputeMmatrixGlobal`. PhysJS uses t = 0.62. The table below gives maximum absolute component differences. Force components use N or N m. Mass entries have units of kg, kg m or kg m².

| Setup | States | Generalized force | Green strain | Stress (Pa) | Mass entries |
| --- | ---: | ---: | ---: | ---: | ---: |
| Straight, either frame | 42 | 9.10 × 10⁻¹³ | 2.03 × 10⁻¹⁶ | 2.39 × 10⁻¹⁰ | 1.56 × 10⁻¹⁵ |
| Curved, Chrono frame | 18 | 1.01 × 10⁻¹² | 2.23 × 10⁻¹⁶ | 4.99 × 10⁻¹⁰ | 1.12 × 10⁻¹⁵ |
| Curved, section frame | 18 | 58.45 | 2.78 × 10⁻¹⁶ | 13,568 | 1.12 × 10⁻¹⁵ |

The section-frame tensors were rotated into fixed reference axes before comparison. The curved discrepancy is a constitutive and selective-integration convention, even when the geometric strain agrees.

The [cantilever table](../../functions/tests/fixtures/chrono-ancf-beam-tip.csv) uses straight meshes of 1, 2, 4 and 8 elements. Use Poisson ratio 0.3 and native shear factors 0.83 and 0.76. Set the tip Y-gradient z load to T/2 and Z-gradient y load to −T/2. The root is fixed. PhysJS uses dense dynamics for one element and sparse otherwise.

- Apply nominal T = 0.002, 0.1, 0.4, −0.15 and 0 N m successively via `DoStaticNonlinear(40)` in Chrono and four load increments in PhysJS. At 0.4 N m, the PhysJS Y-director angle in the yz plane is 0.0886894 rad with one element and 0.1175255 rad with eight.
- Start each transient from rest. Apply T = 0.4 N m for 20 ms and release for 20 ms. Use 1 ms implicit Euler steps, sampling every 5 ms. In Chrono use `ChTimestepperEulerImplicit`, 60 iterations maximum, absolute tolerance 10⁻¹² and relative tolerance 10⁻¹⁰. Use β = 0 or 0.003 s.

| Control | Tip observations | Position (m) | Gradient | Velocity (m/s) | Gradient rate (1/s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Static | 20 | 1.89 × 10⁻¹³ | 5.62 × 10⁻⁹ | — | — |
| Undamped | 32 | 1.56 × 10⁻¹³ | 9.69 × 10⁻¹² | 3.84 × 10⁻¹¹ | 1.17 × 10⁻⁹ |
| β = 0.003 s | 32 | 6.53 × 10⁻¹⁴ | 7.69 × 10⁻¹² | 6.84 × 10⁻¹² | 1.58 × 10⁻⁹ |

These figures measure agreement between the two numerical implementations on the specified meshes. The change of loaded twist under refinement is considerably larger than the difference between implementations.
