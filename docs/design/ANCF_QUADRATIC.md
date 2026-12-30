# Three-node ANCF beams

Choose `interpolation: 'quadratic'` for the three-node beam corresponding to Project Chrono's `ChElementBeamANCF_3333`. It interpolates the centerline and both section directors quadratically. An independent midpoint can carry loads, added mass and constraints. The model resolves bending, twist, axial extension, transverse shear and deformation of an affine rectangular section.

Run `bun examples/ancf-quadratic.ts` after building. The [example](../../examples/ancf-quadratic.ts) refines a cantilever, checks its static bending compliance against Timoshenko theory and computes its first longitudinal frequency.

## Mesh and operations

Use `createAncfBeam(options)` or `createSparseAncfBeam(options)` with `AncfQuadraticBeamOptions`. Both use the same [solvers and queries](ANCF_BEAMS.md#setup-and-operations) as the Hermite element. The following one-element YAML example also works as a version 1 JSON scenario after changing the syntax.

```yaml
version: 1
type: sparse-ancf-beam
options:
  interpolation: quadratic
  nodes:
    - position: [0, 0, 0]
      directorY: [0, 1, 0]
      directorZ: [0, 0, 1]
      fixed: [true, true, true, true, true, true, true, true, true]
    - position: [0.5, 0, 0]
      directorY: [0, 1, 0]
      directorZ: [0, 0, 1]
    - position: [1, 0, 0]
      directorY: [0, 1, 0]
      directorZ: [0, 0, 1]
      load: [6, -0.2, 0.15, 0, 0, 0.08, 0, -0.08, 0]
  elements:
    - nodes: [0, 2, 1]
      width: 0.1
      height: 0.08
      young: 1000000
      poisson: 0.3
      density: 500
      shearFactorY: 0.76
      shearFactorZ: 0.83
```

**Order the element nodes as start A, end B, midpoint C.** The positions in the example are listed along the beam, so the element connects indices 0, 2, 1. For n consecutive elements with the same ordering in the node array, use 2n + 1 nodes and connect (2i, 2i+2, 2i+1). Specify the nominal reference `length` for a curved member. It defaults to the A–B chord.

Each node stores nine entries in xyz triples for position, Y director and Z director. Use this order for `fixed`, `prescribed`, `velocity`, `load` and the model buffers. Position loads use N and director loads use N m. No axial slope is supplied. Adjacent elements share positions and both transverse gradients at a common node. The centerline derivative can differ across the joint. One mesh uses a single interpolation. The default `'hermite'` continues to use twelve coordinates per node. The model reports `interpolation` and `dofsPerNode`.

The element supports [orthotropic elasticity and rotated material axes](ANCF_ORTHOTROPY.md), [bonded layers and section resultants](ANCF_LAYERS.md), gravity, material damping and consistent inertia. Use `ancfBeamPointLoad` for loads anywhere in the volume. A centerline load at t = 0.5 acts only on the position of C. An offset force also acts on its directors. `ancfBeamMoment` sums each current director crossed with its conjugate load. For the moment about an external point, also include the lever arm of the position force.

## Interpolation and admissibility

For t = X/L, define the shape functions in A, B, C order.

```text
N = [(1−t)(1−2t), t(2t−1), 4t(1−t)]
p(X,Y,Z) = Σᵢ Nᵢ(t) (rᵢ + Y dᵧᵢ + Z d𝓏ᵢ)
```

The three vector quantities at each of the three nodes give 27 coordinates. The initial map is stress free. Forces and tangent matrices use the deformation gradient relative to this initial volume, including the material strain-rate term. Either selective or full integration is available. For consistent mass the implementation integrates ρ Nᵀ N times the reference determinant with six axial and two points in each transverse direction per ply.

The determinant of the map is affine across the section. Along each longitudinal corner the two quadratic directors give a quartic cross product. Its dot product with the linear axial derivative yields a polynomial of degree at most five. PhysJS checks both ends and all interior stationary points. This catches inversion even between the interpolation nodes and all integration points. It does not establish continuous admissibility throughout a time step or unique global geometry. Refine large changes in load or rotation as needed.

The Saint Venant–Kirchhoff material is intended for modest strains with large rigid rotations. Cross sections can stretch and shear. This formulation omits independent warping, plasticity, delamination and contact. It uses direct integration of current strains. Chrono's separate pre-integration optimization is outside these measurements.

## Analytical verification

For a straight element of length L, area A, density ρ and zero Poisson ratio, the axial stiffness and mass matrices in A, B, C order are

```text
K = E A / (3 L)   [[ 7,  1, −8], [ 1,  7, −8], [−8, −8, 16]]
M = ρ A L / 30    [[ 4, −1,  2], [−1,  4,  2], [ 2,  2, 16]] .
```

The [independent tests](../../functions/tests/ancf-quadratic.test.ts) verify those entries, rotary inertia, point-load work, uniform finite stretch, rigid spin of a curved layered beam, both tangent derivatives, step rollback, gravity, encoding and inversion. The following refinement study uses L = 1 m, width = 0.1 m, height = 0.08 m, ρ = 500 kg/m³, E = 1 MPa, Poisson ratio zero and kᵧ = 0.84.

For bending, release only centerline y and the x component of the Y director away from the root. With G = E/2 and I = A width² / 12, the small-load tip compliance is L³/(3EI) + L/(kᵧGA) = 0.05029761905 m/N. Apply 0.0001 N at the tip. Separately release just the axial translations to obtain the first clamped-free frequency √(E/ρ)/(4L) = 11.18033989 Hz.

| Elements | Tip compliance (m/N) | Relative error | Axial frequency (Hz) | Relative error |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 0.039127406 | 22.21% | 11.22231219 | 0.3754% |
| 2 | 0.048180683 | 4.209% | 11.18320247 | 0.02561% |
| 4 | 0.050028663 | 0.5348% | 11.18052305 | 0.001639% |
| 8 | 0.050274957 | 0.04506% | 11.18035140 | 0.000104% |
| 16 | 0.050296067 | 0.003087% | 11.18034061 | 0.00000645% |
| 32 | 0.050297519 | 0.000200% | 11.18033993 | 0.000000404% |

The routine tests run through 16 elements. A coarse quadratic mesh can be too stiff in bending, particularly with large shear stiffness. Check convergence of the quantity needed for the application.

## Direct Project Chrono 10.0.0 controls

An external C++ client used `ChSystemSMC`, one thread, `ChElementBeamANCF_3333` in continuous integration mode, `ChNodeFEAxyzDD` nodes and `ChMaterialBeamANCF`. Use a nominal length of 1 m divided equally between elements, width 0.1 m, height 0.08 m, density 500 kg/m³, k₁ = 0.83 and k₂ = 0.76. In PhysJS select `materialFrame: 'chrono-10'`, selective integration, `shearFactorY: 0.76` and `shearFactorZ: 0.83`. Fix all nine coordinates of the first node.

Material 0 uses E = 1 MPa and ν = 0.3. Material 1 uses [orthotropic constants](ANCF_ORTHOTROPY.md) E = (2.1, 1.1, 0.7) MPa, ν = (0.21, 0.17, 0.13) and G = (0.61, 0.39, 0.32) MPa with ν and G in 12, 13, 23 order. For each node at nominal fraction u, set θ = 0.6 u. Use the following initial geometries.

| Geometry | Position (m) | Y director | Z director |
| --- | --- | --- | --- |
| 0 | (u,0,0) | (0,1,0) | (0,0,1) |
| 1 | (sin θ, 1 − cos θ, 0) / 0.6 | (−sin θ, cos θ, 0) | (0,0,1) |
| 2 | (u,0,0) | (0,cos θ,sin θ) | (0,−sin θ,cos θ) |

The [72 imposed states](../../functions/tests/fixtures/chrono-ancf-3333-local.csv) use one element, damping times 0 and 0.003 s and six deformation cases. Set B and C to the listed coordinates and rates. Compare native restoring force with negative PhysJS internal load. Apply K and R to xⱼ = cos(0.71 j) in local element order with zero-based j. Query strain and second Piola stress at native normalized coordinates (0.24,−0.5,0.7), or t = 0.62 in PhysJS. Compare the x-coordinate mass block and all generalized gravity loads for (1,−9.81,0.5) m/s².

| Quantity | Maximum absolute component difference |
| --- | ---: |
| Generalized load (N or N m) | 4.55 × 10⁻¹² |
| Position derivative action Kx | 7.30 × 10⁻¹¹ |
| Rate derivative action Rx | 2.10 × 10⁻¹³ |
| Green strain | 3.06 × 10⁻¹⁶ |
| Second Piola stress (Pa) | 6.41 × 10⁻¹⁰ |
| Consistent mass entries | 1.78 × 10⁻¹⁵ |
| Generalized gravity load (N or N m) | 1.34 × 10⁻¹⁴ |

The [306 solution observations](../../functions/tests/fixtures/chrono-ancf-3333-paths.csv) cover both materials and all geometries with 1, 2 and 4 elements, sparse LU in Chrono, and zero gravity. Apply the tip load in the YAML example. Use static multipliers 0.15, 0.5, 1, −0.3 and 0. Chrono uses `ChStaticNonLinearAnalysis` with 50 iterations maximum and residual tolerance 10⁻¹⁰. PhysJS uses four increments per target with the same absolute tolerance and zero relative tolerance. For dynamics apply unit loading from rest for 15 ms and release for 15 ms. Use implicit Euler with 1 ms steps. Native settings are 60 iterations maximum, absolute tolerance 10⁻¹² and relative tolerance 10⁻¹⁰. Sample every 5 ms. PhysJS uses dense solves with one element and sparse solves on the larger meshes.

| Path | Observations | Position (m) | Gradient | Speed (m/s) | Gradient rate (1/s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Static | 90 | 1.09 × 10⁻¹² | 2.18 × 10⁻¹² | — | — |
| Undamped | 108 | 1.29 × 10⁻¹² | 8.32 × 10⁻¹² | 9.80 × 10⁻¹¹ | 1.03 × 10⁻⁹ |
| Damping time 0.003 s | 108 | 6.47 × 10⁻¹² | 6.04 × 10⁻¹¹ | 3.16 × 10⁻¹⁰ | 5.46 × 10⁻⁹ |

These maxima include both the endpoint and the midpoint of the final member. They compare implementations at fixed resolution. The [routine tests](../../functions/tests/ancf-quadratic-chrono.test.ts) use all imposed states and four representative solution paths.
