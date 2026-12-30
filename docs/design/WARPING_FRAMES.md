# Restrained torsion of open sections

A clamp that prevents the flanges of an I-beam moving axially can make the beam much stiffer in torsion. The constraint creates axial stress that varies across the section. Use a **warping frame** to model this stress, release the restraint independently of twist, or apply a bimoment to the flanges.

Run [the steel I-beam example](../../examples/warping-frame.ts) with `bun examples/warping-frame.ts` after building. For a 2 m beam with 100 N m at the tip, free warping gives 0.03045809 rad. Restraining root warping gives 0.01943208 rad with twelve elements. The closed-form value is 0.01943210 rad. At the root the equilibrated bimoment is 72.40 N m². The interpolated warping stress at the selected flange tip is 21.63 MPa. Refine near the restraint when local stress matters.

For axial shortening and nonlinear torsional stiffening with a restrained sectorial mode, see [Wagner frames](WAGNER_FRAMES.md).

See [coupled warping](FPM_WARPING.md) for general tapered six-channel stiffness and inertia matrices and their interaction with restrained torsion.

## Defining the model

For version 1 JSON and YAML use `warping-frame` or `sparse-warping-frame`. This example models a one-metre cantilever under a positive torque and a negative end bimoment.

```yaml
version: 1
type: sparse-warping-frame
options:
  nodes:
    - position: [0, 0, 0]
      fixed: [true, true, true, true, true, true, true]
    - position: [1, 0, 0]
      load: [0, 0, 0, 0.03, 0, 0, -0.002]
  elements:
    - nodes: [0, 1]
      up: [0, 1, 0]
      young: 1024
      shear: 128
      density: 2
      area: 1
      iy: 0.002
      iz: 0.004
      torsion: 0.03125
      warpingConstant: 0.000244140625
```

The first six entries of each node's `displacement` are translations and small rotations in world axes. The seventh is the scalar twist derivative θ′ along a member in 1/m. For node i the index of θ′ is `7*i + 6`. The `velocity` buffer uses their time derivatives. The seven entries of `load` and `reaction` use force in N, moment in N m and a generalized bimoment in N m².

- **Rigid restraint** uses `true` for the seventh `fixed` flag. It enforces the prescribed slope, initially zero. For example, hold a nonzero value by setting the corresponding displacement on a restrained coordinate.
- **Free warping** uses `false` for the seventh flag. If the first six flags are true, the support clamps all rigid motion while allowing opposite axial movement of the flanges.
- **Finite restraint** uses a free seventh coordinate and a positive nodal `warpingSpring` in N m³. The support applies −k θ′. A bimoment applied at a free coordinate also enters that equation. Check the spring action from the solved slope, since the reaction buffer reports constrained coordinates only.

Use the usual frame section properties and `up` vector. See [Eccentric loading of open sections](WARPING_OFFSETS.md) for distinct elastic, shear and mass centers, local force densities and the channel example. The projection of `up` onto the plane perpendicular to the member defines Y. Local X runs from A to B. The right-handed basis has Z = X × Y. Specify a positive Saint-Venant torsion constant `torsion` in m⁴ and a separate positive sectorial second moment `warpingConstant` = Cw in m⁶. For the normalized sectorial coordinate ω, Cw = ∫ ω² dA. Use the same sectorial function and sign convention throughout a connected line. `warpingMass` overrides the sectorial mass moment per length in kg m³. The default is ρ Cw. Set it to zero to omit inertia from axial warping velocities.

To include distributed loads, set `torqueDensity: [qA, qB]` in N m/m and `bimomentDensity: [pA, pB]` in N m²/m on a member. Both vary linearly in local X. Their virtual work is ∫(q δθ + p δθ′) dx. For example, a constant p gives equal and opposite equivalent end **torques**, since the integral is p times the difference of end twists. Initial `load` includes these equivalent forces and gravity. Use `setWarpingFrameLoads(frame, memberIndex, loads)` to replace a member’s applied load distribution. Pass `{}` to remove it while retaining gravity, nodal loads and motion. Direct edits to the assembled buffer behave like nodal changes and leave the distribution used in section equilibrium recovery unchanged.

## Solving and reading results

| Operation | Dense | Sparse |
| --- | --- | --- |
| Assemble | `createWarpingFrame(options)` | `createSparseWarpingFrame(options)` |
| Static | `solveWarpingFrame(f)` | `solveSparseWarpingFrame(f, solverOptions)` |
| Transient | `stepWarpingFrame(f, dt, method)` | `stepSparseWarpingFrame(f, dt, method, solverOptions)` |
| Undamped modes | `warpingFrameModes(f)` | `sparseWarpingFrameModes(f, count, modeOptions)` |

Dense assembly supports up to 256 nodes. The sparse path accumulates 14 × 14 element contributions directly in CSR stiffness and inertia matrices. Static and dynamic sparse solves use preconditioned conjugate gradients and check the residual of the assembled equations before committing motion. `SparseSolveError.report` supplies convergence diagnostics. The test with 320 spans uses 2,247 coordinates. Keep forces, moments and bimoments in consistent units when interpreting a single residual norm.

Both solvers support `'implicit-midpoint'` by default and `'backward-euler'` for additional numerical damping. Reactions correspond to the midpoint and endpoint respectively. `damping` is mass proportional in 1/s. `warpingFrameEnergy(f)` returns elastic energy including springs and kinetic energy including the sectorial mass contribution. Modal frequencies are in Hz. The sparse mode solver returns mass-normalized modes and residuals. For a chain ordered by node the default preconditioner keeps every lower-triangular position from the first nonzero in a row to its diagonal. The extra locations matter when neighboring members cancel a twist–slope entry in the stiffness while the Cholesky factor needs that entry. If the bandwidth below the diagonal exceeds 13, the solver uses incomplete Cholesky with zero fill. Explicit `preconditioner` settings take priority.

`warpingFrameForces(f)` returns fourteen local generalized actions per member, the seven at A followed by the seven at B, after subtracting equivalent member loads. `warpingFrameSection(f, element, t, omega)` samples the member at fractional distance t ∈ [0, 1]. The optional sectorial coordinate `omega` in m² selects a location on the cross section. Its default is zero.

| Result | Definition |
| --- | --- |
| `rotation[0]`, `curvature[0]`, `twistRateGradient` | θ, θ′ and θ″ |
| `saintVenantTorque` | S θ′ with S = GJ |
| `bimoment` | B = H θ″ with H = E Cw |
| `warpingTorque` | −H θ‴ |
| `shearCenterTorque` | Total torque T = S θ′ − B′ about the shear center |
| `moment[0]` | Torque about the node line, T + shear force lever arm |
| `warpingDisplacement`, `warpingStress` | Axial −ω θ′ and −E ω θ″ from warping alone |
| `equilibratedTorque`, `equilibratedBimoment` | Static shear-center torque and bimoment reconstructed from local end actions and span loads |
| `equilibratedForce`, `equilibratedMoment` | Static resultants about the node line including eccentric forces and self-weight |

The sign of B is that of work on **positive-end** δθ′. With this convention ∫ ω σ dA = −B. Direct torque and bimoment use derivatives of the approximate twist. In static equilibrium the recovered fields instead follow (T − p)′ = −q and B′ = S θ′ − T. When expressed at the shear center, the end actions at B on δθ and δθ′ are T − p and B. At A they have the opposite signs. These relations account for the consistent span loads at each boundary. The recovered fields omit distributed inertia and damping in dynamics.

## Interpolation and checks

The formulation uses the ordinary frame interpolation for the axial and transverse fields. The twist field is a cubic Hermite polynomial interpolating θ and θ′ at both ends. For coincident mass and shear centers, four Gauss points exactly integrate the following uniform-section torsional energies and the specified line loads. [Offset centers](WARPING_OFFSETS.md) also couple transverse motion and twist.

```text
elastic = ½ ∫ [S (θ′)² + H (θ″)²] dx
kinetic = ½ ∫ [Ip (∂t θ)² + Iw (∂t θ′)²] dx
```

Ip is the sum of the two centroidal line moments. Iw is the sectorial line inertia. For the [example](../../examples/warping-frame.ts) the thin-wall estimates are J = (2 b tf³ + h tw³)/3 and Cw = tf b³ h²/24. Here b is flange width, h is the distance between flange midplanes, and tf and tw are flange and web thicknesses. The selected flange point has ω = −b h/4.

For a root-fixed cantilever of length L with θ(0) = θ′(0) = 0, tip torque F, tip bimoment P and λ = √(S/H), solve H θ⁗ − S θ″ = 0. The exact fields at the two ends are

```text
θ(L)  = F/S [L − tanh(λL)/λ] + P/S [1 − sech(λL)]
θ′(L) = F/S [1 − sech(λL)] + P/(H λ) tanh(λL)
B(0)  = F/λ tanh(λL) + P sech(λL).
```

The following are absolute errors for the scenario above on uniform meshes. Root bimoment uses the support reaction. The [tests](../../functions/tests/warping-frame.test.ts) also check a finite spring and a manufactured cubic twist with linearly varying distributed torque and bimoment.

| Elements | Tip angle (rad) | Tip slope (1/m) | Root bimoment (N m²) |
| ---: | ---: | ---: | ---: |
| 1 | 9.07 × 10⁻⁵ | 2.69 × 10⁻⁴ | 3.63 × 10⁻⁴ |
| 4 | 1.12 × 10⁻⁶ | 4.65 × 10⁻⁷ | 4.49 × 10⁻⁶ |
| 8 | 7.57 × 10⁻⁸ | 3.68 × 10⁻⁸ | 3.03 × 10⁻⁷ |
| 16 | 4.82 × 10⁻⁹ | 2.43 × 10⁻⁹ | 1.93 × 10⁻⁸ |
| 32 | 3.03 × 10⁻¹⁰ | 1.54 × 10⁻¹⁰ | 1.21 × 10⁻⁹ |

For pure torsion with both ends held against twist and free to warp, k = j π/L gives frequency √((S k² + H k⁴)/(Ip + Iw k²))/(2π). For the same uniform section the first two exact frequencies are 9.80466984 and 21.05825933 Hz. On 32 elements the dense values are 9.80467008 and 21.05827478 Hz. The checks isolate torsion by fixing the five remaining DOFs at each node.

## Project Chrono 10.0.0 controls

Chrono's `ChElementBeamEuler` has six coordinates per node. A pure tip torque on this member checks free Saint-Venant torsion directly. The [36-member capture](../../functions/tests/fixtures/chrono-warping.csv) also uses a mathematical equivalence to check the **restrained** operator. Its native transverse stiffness under axial tension has the same quadratic form as nonuniform torsion after the substitutions

```text
transverse deflection → θ
section rotation     → θ′
EIzz                 → H
tensile force        → S.
```

The substitution matches numerical coefficients. The underlying quantities have different physical units. In particular, the native tensile force is an auxiliary load for the bending control. The PhysJS member has no axial preload.

To reproduce the measurements with the Chrono C++ API, use a one-element cantilever on X, identity rotations and an Euler simple section. Choose `ChSystemSMC`, sparse LU, one thread, zero damping and zero gravity. Sweep lengths 1, 1/2, 1/4, 1/8, 1/16 and 1/32 m, S = 1, 4, 16 and H = 0.25, 0.03125. Use E = 1024, G = 128, A = 1, Iyy = 0.005, Izz = H/1024, J = S/128 and density 2. Enable geometric stiffness. The table stores these controls in row-major order.

1. Apply a 0.01 N m tip torque about X and call `DoStaticLinear`. The `saintVenantTwist` column is the measured X rotation vector component. With a free root slope, the maximum absolute PhysJS difference is 1.49 × 10⁻¹⁶ rad or less.
2. Remove the torque, reset the tip rotation and move the tip to L(1 + S/1024) on X. Call `Update` and read the axial entry of `ComputeInternalForces`. The measured `prestress` equals S in every case. Extract rows and columns 1, 5, 7, 11 of `ComputeKRMmatricesGlobal(K,1,0,0)`, counting from zero. The largest absolute difference divided by the largest absolute native entry in each K is at most 1.82 × 10⁻¹⁶.
3. Evaluate `ShapeFunctions` at the four Gauss points on [−1, 1]. Use returned components (1, 2, 4, 5) for θ and (6, 8, 7, 9) for θ′. The rotations are quadratic, so centered differences at parameter offsets ±0.25 multiplied by 4/L give θ″ exactly in real arithmetic. Integrate the stiffness, the consistent inertia with Ip = 0.012 and Iw = H/512, and the load profiles q = (0.010, 0.002), p = (−0.004, 0.002). These are the `shapeK`, `M`, `torque` and `bimoment` blocks. PhysJS differs by at most 5.91 × 10⁻¹⁶ in relative stiffness, 6.94 × 10⁻¹⁸ in absolute mass entries and 1.09 × 10⁻¹⁹ in absolute load entries. The inertia and loads use measured native shape functions with the Vlasov energy and work definitions.

**Independent transient calculation.** The [54 reference states](../../functions/tests/fixtures/warping-operator-response.csv) are solutions of the equivalent equations using native K and the shape-derived M from above. They are separate from the direct Chrono captures. For the scenario in this guide, assemble K and M in twist and slope coordinates only. Eliminate both root coordinates. Use the six meshes above for statics. For 1, 2, 4 and 8 elements apply both tip loads for six steps of 2 ms, then release through step 40. Sample steps 1, 3, 6, 10, 20 and 40. A separate Python standard-library Cholesky calculation solves for new displacement y using old displacement u, velocity v and step load f. Set c = 1 for backward Euler or 2 for implicit midpoint and a = c/Δt.

```text
(K + a² M) y = c f + M [a (a u + c v)] − (c − 1) K u
new velocity = a (y − u) − (c − 1) v.
```

The comparison used the PhysJS velocity formulation with dense Cholesky and sparse conjugate gradients (relative tolerance 10⁻¹⁰, absolute 10⁻¹³, maximum 2,000 iterations). Across 108 comparisons the peak differences were 3.71 × 10⁻¹⁴ rad in tip twist, 3.06 × 10⁻¹⁴/m in tip slope, 2.22 × 10⁻¹³ in the two rates and 5.24 × 10⁻¹⁶ J in total energy or less. In the 32-element simply supported modal check, retaining the narrow lower triangle reached a relative residual tolerance of 10⁻⁹ for two modes in eight iterations. Zero-fill incomplete Cholesky reached the 160-iteration limit at this tolerance.

## Limits

Use straight prismatic members and small displacements, rotations and strains. The normalized sectorial function must have zero area mean and zero first moments so that warping is independent of extension and bending. Its geometry and Cw are supplied by the user. Every connected member shares the node's seventh coordinate. Use a common compatible section and normalization along a member chain, or restrain warping at a rigid diaphragm. This scalar continuity law does not model transfer through arbitrary joints between dissimilar sections.

Use [endWarping](WARPING_TAPER.md) to vary sectorial amplitude, stiffness and inertia. For ordinary `WarpingBeamElement` members, the other section properties stay constant. Omit `endSection` there. [FPM members](FPM_WARPING.md) can vary both line matrices along the member. [Rotated section axes and signed products](BEAM_AXES.md), [offset centers and loads](WARPING_OFFSETS.md), elastic-center offsets with shear flexibility and nodal mass or inertia are supported. There is no cross-section distortion, local plate buckling, plasticity or large-rotation warping. For large rotations without warping use [spatial beams](SPATIAL_BEAMS.md).
