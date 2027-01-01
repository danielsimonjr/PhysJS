# Axial stretch and nonlinear torsion with restrained warping

Twisting stretches longitudinal fibers away from a member's axis. A bar free to slide can shorten as a result. Preventing this shortening adds axial force and raises the torque required for the same twist. The Wagner frame couples this effect to the seventh coordinate of a [Vlasov warping frame](WARPING_FRAMES.md).

Run `bun examples/wagner-frame.ts` after the package build. The [example](../../examples/wagner-frame.ts) compares a member braced against extension at each node with one that can slide. Both have a root that prevents twist and warping. Apply 3 N m, then release the torque for 20 ms.

## Inputs and results

Use version 1 JSON or YAML with type `wagner-frame` or `sparse-wagner-frame`. The linear warping model and its solvers stay unchanged.

```yaml
version: 1
type: sparse-wagner-frame
options:
  nodes:
    - position: [0, 0, 0]
      fixed: [true, true, true, true, true, true, true]
    - position: [1, 0, 0]
      fixed: [false, true, true, false, true, true, false]
      load: [0, 0, 0, 3, 0, 0, 0]
  elements:
    - nodes: [0, 1]
      up: [0, 1, 0]
      young: 1000
      shear: 400
      area: 0.4
      density: 3
      iy: 0.003
      iz: 0.003
      torsion: 0.005
      warpingConstant: 0.0005
      polarFourthMoment: 0.0005
```

Each node has world translations and rotations followed by the twist derivative in 1/m. A positive local twist follows the right-hand rule about the reference axis from A to B. Supply matching sectorial coordinates across a chain. Each seven-entry `prescribed` array can set constrained displacements, rotations and the twist derivative. Its free components must be zero. The corresponding entries of `load` and `reaction` use N, N m and N m². A `warpingSpring` provides finite restraint against the twist derivative in N m³.

For each member define straight warping beam data (including optional `elasticCenter`, `shearCenter`, `massCenter`, `elasticAngle`, `massAngle`, `iyz`, `shearRigidity`, `shearCoupling`, `massInertia` and `massProduct`), torsion constant J in m⁴, sectorial moment Cw in m⁶, `polarFourthMoment` I₄ = ∫ ((y − Sy)² + (z − Sz)²)² dA about the shear center S in m⁶, and optional asymmetric moments `polarThirdMoment` [∫ (y − Cy)((y − Cy)² + (z − Cz)²) dA, ∫ (z − Cz)((y − Cy)² + (z − Cz)²) dA] in m⁵ (member Y,Z axes about C) and `wagnerSectorialMoment` Rω = ∫ ω r_S² dA in m⁶. Let s = S − C and Iₚ = Iy + Iz + A |s|². With shear-center third moments R_y = I_{y,3} − 2 s_y I_z − 2 s_z I_{yz} and R_z = I_{z,3} − 2 s_z I_y − 2 s_y I_{yz} (in member axes), `polarFourthMoment` must satisfy the exact Cauchy–Schwarz bound I₄ ≥ Iₚ²/A + [R_y, R_z] G_{yz}⁻¹ [R_y, R_z]ᵀ + Rω²/Cw. Use the physical torsion constant J independently of Iₚ. For thin open sections they can differ greatly. Specify a positive area and moments. The centered rectangular I₄ for half-widths a and b is A [(a⁴ + b⁴)/5 + 2 a² b²/9]. The sample uses idealized independent stiffnesses for verification.

| Operation | Dense | Sparse |
| --- | --- | --- |
| Build | `createWagnerFrame` | `createSparseWagnerFrame` |
| Equilibrium | `solveWagnerFrame` | `solveSparseWagnerFrame` |
| Backward Euler | `stepWagnerFrame` | `stepSparseWagnerFrame` |
| Internal actions and tangent | `wagnerFrameResponse` | `sparseWagnerFrameResponse` |

Both paths retain constant reference stiffness and consistent mass in compressed sparse row form. The response functions return the current tangent, internal forces and elastic energy, optionally at an independent displacement. The dense solver limits models to 256 nodes. The sparse solver assembles only free entries for LU and reports residuals and factor sizes per Newton correction.

Use `steps` for equal static increments from `previousLoad` to `load`, or equal time steps with constant applied load. Prescribed displacements advance uniformly to their targets. Solver controls include `maxIterations`, `relativeTolerance` and `absoluteTolerance`, plus `linear` for sparse LU. A failed solve preserves motion, reactions, previous load and time. Caller-supplied load and motion targets remain available for retry.

Use `setWagnerFrameLoads` for member forces, torques, distributed bimoments and lever arms as in [linear warping](WARPING_OFFSETS.md). `wagnerFrameForces` gives the local end actions after subtracting consistent gravity and distributed loads. `wagnerFrameEnergy` gives kinetic and elastic energies. Sample `wagnerFrameSection(model, index, t, sectorialCoordinate)` at a fractional reference coordinate from 0 to 1. Besides the linear section fields, inspect `axialGreenStrain` on the member line and `wagnerTorque` in N m. The constitutive torque `moment[0]` includes Saint-Venant, Wagner and warping contributions. The equilibrated fields integrate the weak end actions under static loading. They omit distributed inertia and damping.

## Mechanics

Use centroidal axial extension e = du_C/dx, Green strain α = e + e²/2, bending curvatures κy, κz, twist rate k = dθ/dx and sectorial mode gradient κω (reducing to k′ for untapered modes). A fiber at radius r_S from the shear center S gains axial strain r_S² k²/2. With polar second moment Iₚ = Iy + Iz + A |S − C|², shear-center third moments R_y, R_z, sectorial-polar moment Rω and q = E (R_z κy − R_y κz − Rω κω), the nonlinear Wagner energy increment per unit undeformed length is

```text
U_nl = EA e³(1 + e/4)/2 + (E Iₚ α + q) k²/2 + E I₄ k⁴/8
ΔN   = E [A e²(3 + e)/2 + Iₚ (1 + e) k²/2]
ΔMyC = E R_z k²/2,    ΔMzC = −E R_y k²/2,    ΔB = −E Rω k²/2
T_w  = (E Iₚ α + q + E I₄ k²/2) k
```

For centered doubly symmetric sections (C = S = 0, R_y = R_z = Rω = 0), q vanishes and the equations reduce identically to the classical symmetric Wagner law. For eccentric or monosymmetric sections, bending moment shifts torsional stiffness linearly through q (asymmetric Wagner stiffening/softening) and pure twist induces nonlinear bending curvature proportional to k². With uniform twist and no axial force on a centered symmetric bar, the extension is √(1 − Iₚ k²/A) − 1 on the positive stretch branch. Reject nonpositive axial stretch. Compression or adverse bending can soften torsion and produce an indefinite tangent. A converged residual alone does not establish stability.

The implementation integrates linear displacement and cubic Hermite twist with a five-point Gauss rule, exact through degree nine. The strain energy reaches degree eight. Its two variations give the coupled residual and tangent. The model keeps the reference mass, warping inertia and mass-proportional damping. Refine near constrained ends since the axial strain is constant on each member.

## Independent restraint checks

These checks use [mathematical controls](../../functions/tests/fixtures/wagner-restraint.csv). Project Chrono's IGA element has no independent Vlasov slope coordinate. For a one-metre beam with extension fixed at every node use GJ = 2 N m², E Cw = 0.5 N m⁴ and E I₄ = 0.5 N m⁴. The torsional equation at constant torque is −E Cw k″ + GJ k + E I₄ k³/2 = T.

- **Analytical spring restraint.** Put ℓ = √(E Cw/GJ), c = √(4 GJ/(E I₄)), a = 0.8 m. At T = 0 the exact solution k(x) = c / sinh((L + a − x)/ℓ) has θ(x) = c ℓ log[tanh((L + a)/(2ℓ)) / tanh((L + a − x)/(2ℓ))]. Set θ(0) = 0. Use the root spring B(0)/k(0) = 1.00149428723 N m³ and tip bimoment B(L) = 1.82691256580 N m².
- **Numerical clamp control.** Fix θ(0) = k(0) = 0 and apply T = 3 N m with B(L) = 0. A separate shooting solver bisects the initial bimoment, integrates the three first-order equations with RK4 and gives θ(L) = 0.73135677921 rad. Increasing 512 intervals to 1024 changed the three quantities at 17 sampled positions by at most 1.76e−12.

Maximum angle errors over the same 17 positions in both solvers were

| Members | Spring (rad) | Clamp (rad) |
| ---: | ---: | ---: |
| 1 | 1.70e−2 | 1.27e−2 |
| 4 | 2.12e−4 | 9.08e−5 |
| 8 | 1.73e−5 | 6.30e−6 |
| 16 | 2.27e−7 | 1.15e−7 |

At 16 members the sampled positions are nodes. The largest equilibrated bimoment errors were 7.29e−8 and 2.12e−7 N m². The interpolated curvature gave larger errors of 0.004382 and 0.001730 N m². These are static comparisons.

## Project Chrono 10.0.0 controls

The [tests](../../functions/tests/wagner-frame.test.ts) use [native resultants](../../functions/tests/fixtures/chrono-wagner-sections.csv) and a [trajectory subset](../../functions/tests/fixtures/chrono-wagner-paths.csv). An external section driver imposes axial stretch and twist on the center plane of `ChElementBeamANCF_3243` as in the [Green strain experiment](FIBER_BEAMS.md#independent-chrono-controls). Integrate transformed native second Piola stresses by 3 × 3 Gauss quadrature. Use a 0.16 × 0.08 m rectangle, E = 62500 Pa, Poisson ratio zero and unit shear correction. This control suppresses cross-section warping and uses J = Iₚ. Across 30 strain pairs from −0.12 to 0.19 extension and −5 to 6 rad/m twist, maximum force and torque differences were 2.28e−13 N and 3.56e−15 N m.

Supply that section driver to degree-one `ChElementBeamIGA` on a 0.45 m cantilever. Use density 78.125 kg/m³, two integration points, consistent mass, sparse LU and no damping or gravity. PhysJS uses free end slopes, negligible Cw = 1e−13 m⁶ and zero warping mass. Compare one, two, four, eight and sixteen members. For statics use torque 3.25 N m with either zero or 48 N axial load and factors 0.5, 1, −0.5 and 0. The largest differences over 40 states were 3.13e−13 m and 6.03e−12 rad.

For dynamics, run 48 implicit Euler steps of 2 ms. Each block of twelve steps uses the next factor from 1, 0, −0.7 and 0. Under 85 N axial force alone the 240 tip states agreed within 2.19e−12 m and 2.15e−10 m/s. Under 18 N and 0.75 N m together, the native linear rotation interpolation and the cubic twist field differ substantially on coarse meshes. Peak absolute differences were

| Members | Displacement (m) | Angle (rad) | Speed (m/s) | Spin (rad/s) |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 4.81e−4 | 0.18368 | 0.06360 | 20.294 |
| 2 | 1.66e−4 | 0.03825 | 0.01816 | 8.087 |
| 4 | 4.79e−5 | 0.00984 | 0.00573 | 3.310 |
| 8 | 1.25e−5 | 0.00282 | 0.00144 | 1.064 |
| 16 | 3.13e−6 | 0.000739 | 0.000354 | 0.289 |

These controls test free torsion and the axial constitutive law. They do not verify restrained dynamics against a native seventh coordinate.

## Limits

The model assumes a straight reference and uniform ordinary section properties per member; elastic, shear and mass centers, principal axis angles, products of inertia and asymmetric Wagner moments may all be nonzero. [The sectorial mode](WARPING_TAPER.md) may vary through `endWarping`. Fully coupled `FpmWarpingElement` rigidity matrices remain linear-only. Transverse bending stays in the small-rotation frame while axial stretch, bending–twist Wagner coupling and twist about S are nonlinear. The model omits finite rotations of a bent centerline, local plate distortion, yielding and mode changes at joints. For general finite rotations and yielding without a sectorial coordinate use [spatial fibers](FIBER_BEAMS.md).
