# Shear-flexible frames and spatial beams

Use Timoshenko members for short beams or sections with low transverse shear stiffness. A transverse tip force F on a straight cantilever gives two contributions to the small-displacement solution,

```text
tip displacement = F L³ / (3 EI) + F L / S
tip section rotation magnitude = |F| L² / (2 EI)
```

Here S is the effective transverse shear rigidity in N. With L = 1 m, EI = 2 N m², S = 8 N and F = −0.01 N, bending contributes −1.66667 mm and shear contributes −1.25 mm. The [example](../../examples/timoshenko.ts) computes both contributions, then loads and releases a four-element spatial cantilever. Run `bun examples/timoshenko.ts` after building.

## Setting section properties

Add `shearRigidity` to any `BeamElement` in a `frame`, `spatial-beam` or `sparse-spatial-beam` model. The same input works in version 1 JSON and YAML.

```ts
const member = {
  nodes: [0, 1],
  up: [0, 1, 0],
  young: 1000,
  shear: 400,
  area: 0.8,
  density: 1.25,
  iy: 0.001,
  iz: 0.002,
  torsion: 0.003,
  shearRigidity: [8, 12],
};
```

- Enter two finite positive values in **local translation order Y, Z**. The first couples to bending about Z with `iz`. The second couples to bending about Y with `iy`. Local X joins the end nodes. The transverse part of `up` sets Y and the cross product X × Y sets Z.
- For a homogeneous beam use S = κ G A for each direction. Supply the correction factor κ as part of the value. The `shear` modulus still controls the torsional rigidity GJ. The example uses independent numerical stiffnesses for comparison purposes.
- Omit `shearRigidity` to keep the existing Euler–Bernoulli stiffness and mass. Members of both kinds can share a node. A [planar beam](SOLID_MECHANICS.md#planar-beams-with-finite-rotation) takes one scalar shear rigidity.
- `createFrame` uses small displacements, consistent inertia, modal analysis and implicit midpoint or backward Euler stepping. For large rotations use [spatial beams](SPATIAL_BEAMS.md) with dense or sparse Newton solves, fixed steps or [adaptive stepping](ADAPTIVE_SPATIAL.md). A failed solve leaves the last accepted state and load history unchanged.

## Reading the fields

Call `frameSection(model, element, t)` or `spatialBeamSection(model, element, t)` at a zero-based element index and normalized reference coordinate 0 ≤ t ≤ 1. Both queries support members without shear flexibility. They return the following values.

| Field | Meaning |
| --- | --- |
| `position` | Centerline position in world metres |
| `displacement`, `rotation` | Local displacement in m and section rotation vector in radians |
| `strain` | Axial strain, engineering shear strain along Y, shear strain along Z |
| `curvature` | Twist rate and two bending curvatures in m⁻¹ |
| `force`, `moment` | Local section resultants on the positive X face in N and N m |
| `elasticDensity`, `shearDensity` | Total elastic energy and its shear contribution per unit reference length in J/m |

For the linear frame, the reference axes stay fixed. The spatial query uses the [corotating chord](SPATIAL_BEAMS.md#element-and-tangent), so common rigid rotation is absent from the reported local angles. These fields interpolate the two nodal values with the homogeneous beam solution. They omit load-specific particular solutions inside each span. For assembled support loads use `reaction`. For local end actions including the self-weight correction use `frameForces`. For the actual world forces and moments of a rotating element, including geometric effects, use the `endActions` in `spatialBeamResponse` or `sparseSpatialBeamResponse`.

## Interpolation, energy and inertia

Consider either transverse displacement w. Use s = 1 and θ = θ_z for motion along Y, or s = −1 and θ = θ_y for motion along Z. The following interpolation solves the prismatic beam equations between end loads. Its engineering shear strain is constant and the bending moment varies linearly. Primes denote derivatives with respect to the material coordinate x = L t.

```text
φ = 12 EI / (S L²)
λ = 1 / (1 + φ)
c = (w_B − w_A) / L − s (θ_A + θ_B) / 2
θ(t) = (1 − t) θ_A + t θ_B + 6 s λ t (1 − t) c
γ = w′ − s θ = φ c / (1 + φ)
Q = 12 EI λ c / L²
M = EI θ′
2 U = EI / L [(θ_B − θ_A)² + 12 λ c²]
```

Integrating w′ from w_A yields a cubic transverse shape. In the slender limit λ tends to one and this recovers cubic Hermite bending without shear locking. In the rotating frame both ends lie on the chord. Each squared sum of end angles in the spatial bending energy therefore has coefficient 3λ in place of 3. The existing first and second derivatives propagate through the moving chord and both rotation logarithms. The physical tangent also includes the change of moment basis under left rotation increments.

In a linear frame, four Gauss points integrate the kinetic energy using ρ A ẇ² and ρ I θ̇². This is exact for the polynomial interpolation, including transverse rotary inertia. Axial speed and twist rate use the existing linear interpolation. Increasing S to a very large value retains this rotary inertia even when the elastic shear deflection becomes negligible.

For the nonlinear beam, each end carries half the translational mass and the local reference inertia tensor

```text
ρ L / 2 diag(Iy + Iz, Iy, Iz).
```

Each member's principal axes rotate this tensor into the common node reference axes before assembly. At the current pose the spatial integrator rotates it with the node. It differences world angular momenta across a step and differentiates the rotated tensor in the implicit residual. This lumped approximation does not couple neighboring node accelerations. An Euler–Bernoulli member continues to contribute its original isotropic lumped rotary inertia.

## Independent checks

The [mechanics tests](../../functions/tests/timoshenko.test.ts) recover the exact fields under simultaneous axial load, bending, shear and twist. They also check uniform self-weight, pure bending, axis permutation, rigid spin kinetic energy, midpoint conservation, integrated section energy, finite differences of all physical action derivatives and failed-step rollback in the sparse solver.

The vibration control uses the continuous clamped-free beam. For a mode with angular frequency ω take θ positive toward the transverse slope. Integrate

```text
w′ = θ + Q/S
θ′ = M/(EI)
Q′ = −ρA ω² w
M′ = −ρI ω² θ − Q .
```

Start with w = θ = 0 and independent unit Q and M at the clamp. The first positive zero of the determinant mapping those two inputs to tip Q and M gives the fundamental frequency in that plane. For the one-metre member above, the continuous frequencies are 0.531793979 Hz along Y and 0.473038837 Hz along Z. Eight linear members are within 0.2% on both axes. The tests check improvement between one, four and eight elements.

## Project Chrono 10.0.0 measurements

The [matrix fixture](../../functions/tests/fixtures/chrono-timoshenko-matrices.csv) contains 24 independent 12 × 12 stiffness and mass pairs. The [tip fixture](../../functions/tests/fixtures/chrono-timoshenko-paths.csv) contains 40 static and 96 time-dependent observations. The [comparison tests](../../functions/tests/timoshenko-chrono.test.ts) check every matrix entry, all 48 consistent-inertia time samples and a subset of rotating controls. The maxima below use the full independent replay.

Use `ChSystemSMC`, one thread, sparse LU, no gravity or damping and `ChElementBeamTaperedTimoshenko` along X. Set both ends to identical `ChBeamSectionTimoshenkoAdvancedGeneric` sections with zero offsets and orientation, EA = 800 N, GJ = 1.2 N m², (EIyy, EIzz) = (1, 2) N m², mass 1 kg/m and (Jyy, Jzz) = (0.00125, 0.0025) kg m per unit length. Use `SetArtificialJyyJzzFactor(0)`. Compare (GAyy, GAzz) of (8, 12) and (160, 120) N.

### Matrices

Use lengths 0.4, 1 and 2.3 m. Set `SetLumpedMassMatrixType` to each boolean and also repeat after exchanging the two bending and inertia values (`reverse = 1`). Request `GetKRMmatricesLocal(K, 1, 0, 0, 0)` and `ComputeKRMmatricesGlobal(M, 0, 0, 1)` at the undeformed pose. Both PhysJS rest stiffness formulations agree within 4.27 × 10⁻¹⁴ in absolute SI component values. The spatial lumped inertia agrees within 2.23 × 10⁻¹⁶ on every lumped case. The linear consistent inertia agrees to the same tolerance on the six cases with Iy < Iz.

**Ordering matters in the native consistent mass control.** With reversed bending and inertia values, the native mass principal angle becomes −π/2. For L = 1 m and (8, 12) N it reports mass shear parameters (10, 0.3) while the elastic parameters are (1.5, 2). The largest absolute consistent mass discrepancy across the six reversed cases is 0.03886 in SI matrix entries. By default PhysJS uses the elastic interpolation in both inertia orderings. A 90° rotation of the section axes accompanied by swapping both inertias and both shear rigidities leaves its assembled world matrices unchanged.

### Optional native consistent mass

Select `massInterpolation: 'chrono-10'` on an individual `FrameBeamElement` or conventional `WarpingBeamElement`. The [example](../../examples/timoshenko-mass.ts) compares the two interpolations on the same release test. Use it in version 1 JSON or YAML for `frame`, `warping-frame` or `sparse-warping-frame`. The default `'elastic'` keeps the preceding invariant behavior.

The compatibility option requires a prismatic Timoshenko member with coincident centers and diagonal section properties aligned to local Y and Z. It allows independent `massInertia: [Jy, Jz]` in kg m per unit length. Otherwise Jy and Jz equal density times iy and iz. Omit endSection. The convention does not apply to spatial lumped masses, inclined section axes, fully populated matrices or variable sections.

Use elastic shear parameters φy = 12 E Iz / (Sy L²) and φz = 12 E Iy / (Sz L²). The following rule reproduces the measured kinetic parameters of Chrono 10.0.0 with artificial inertia disabled.

| Aligned inertias | Principal mass angle | Kinetic parameters for Y, Z |
| --- | ---: | --- |
| Jy ≤ Jz | 0 | φy, φz |
| Jy > Jz | −π/2 | 5 φz, φy / 5 |

Each bending block integrates the velocity shapes using its kinetic parameter. Rotary weights remain Jz for Y displacement and Jy for Z displacement. This preserves the kinetic energy of a rigid mode. The ordering dependence is empirical. A small perturbation across equal inertias can change the result discontinuously. Keep the elastic default for models requiring invariance to a relabeling of principal axes.

Read `model.elements[i].massInterpolation` on the compatibility path for the selected `massAngle`, `parameters` and `bendingFraction`. Stiffness and elastic fields keep their usual interpolation. The selected matrix participates in gravity, mass damping, modal analysis, dynamics and energy. In a warping frame only the two transverse bending blocks change. The original independent twist and warping field remains in use.

The [ordering tests](../../functions/tests/timoshenko-mass.test.ts) include the twelve original consistent controls and [independent line inertia controls](../../functions/tests/fixtures/chrono-timoshenko-ordering.csv). The new native sweep varied EA, GJ, both shear rigidities, both bending rigidities and both line inertias independently, including a tie and opposite bending and mass orders. It sampled 14 sections at 0.45, 1 and 1.8 m. Across the 42 matrix pairs the largest absolute stiffness difference was 9.10e−13. The peak mass difference fell from 0.04689 to 1.12e−15 in SI matrix entries. The dense and sparse warping members agreed to the same tolerance in the 10 × 10 blocks excluding twist. Chrono's two-node reference does not test the warping field.

A second control used one, two and four elements, four sections and steps of 1 or 2 ms. Disable native corotation and geometric stiffness. Apply a world force (0, −0.002, 0.0015) N at the free tip for 12 ms then release for 8 ms. Across the 96 samples the maximum transverse position discrepancy was 6.67e−17 m for the dense frame, 2.77e−14 m for sparse warping. Maximum Y and Z angular velocity differences were 1.55e−13 and 7.68e−11 rad/s respectively. The native result also had small X rotations and angular velocities, with peak differences of 1.15e−10 rad and 9.87e−9 rad/s. These linear members have zero twist for this centered transverse loading.

### Static and transient paths

Use a clamped one-metre cantilever with 1, 2, 4 or 8 equal elements. Apply forces in world axes and torques in node axes. Run `ChStaticNonLinearAnalysis` with at most 120 iterations and residual tolerance 10⁻¹¹. Native assembled free residual norms were below 1.41 × 10⁻¹¹. PhysJS uses four load increments, absolute and relative tolerances 10⁻¹⁰. The table lists maximum Euclidean tip differences over both sections and the four meshes.

| Loading | Displacement (m) | Rotation vector (rad) |
| --- | ---: | ---: |
| −0.001 N along Y or +0.001 N along Z | 2.44 × 10⁻¹³ | 3.11 × 10⁻¹³ |
| +0.9 N m about local Z | 3.15 × 10⁻¹⁵ | 1.73 × 10⁻¹⁵ |
| −1 N along Y | 9.19 × 10⁻⁵ | 8.33 × 10⁻⁵ |
| (0, −1, 0.75) N and +0.2 N m about local X | 0.00836 | 0.0281 |

With 8 elements and default corotation the largest mixed-load differences are 0.00422 m and 0.0103 rad. The two finite-rotation formulations use different corotating frames and force transformations. This disparity persists after mesh refinement in the low-shear case.

For the release test use 1, 2 and 4 elements, time steps of 1 or 2 ms and a 12 ms tip load followed by 8 ms of free motion. Record states at 2, 6, 12 and 20 ms. Chrono uses `ChTimestepperEulerImplicit` with 80 iterations, absolute tolerance 10⁻¹² and relative tolerance 10⁻¹⁰. Both PhysJS solvers use backward Euler.

- With native corotation and geometric stiffness disabled and consistent mass enabled, apply −0.002 N along Y. The linear frame matches all 48 observations within 3 × 10⁻²⁰ m translation and 2.6 × 10⁻¹⁷ rad/s angular velocity.
- With native corotation, geometric stiffness and lumped mass enabled, apply (0, −2, 1.5) N. Across 48 observations the maximum tip differences are 3.53 × 10⁻⁹ m, 3.79 × 10⁻⁶ rad, 6.0 × 10⁻⁷ m/s and 4.59 × 10⁻⁴ rad/s. The short pulse exercises the near-rest dynamic response only.

### Matching Chrono's mixed bending and torsion convention

For a direct comparison with `ChElementBeamTaperedTimoshenko`, set `corotation: 'chrono-10'` on a conventional `SpatialBeamElement`. Use a straight prismatic member, centered and aligned section properties, `shearRigidity`, and the ordinary density and area moments for inertia. This option excludes the profile, Cosserat and fully populated section models. It works in both spatial solvers, including version 1 JSON and YAML, checkpoints and adaptive stepping. An explicit `'energy'` selects the original formulation. Omit the option on other kinds of members.

Run [the sparse example](../../examples/timoshenko-corotation.ts) with `bun examples/timoshenko-corotation.ts`. It compares the two conventions under a simultaneous transverse force and a follower torque. For example, a single member with (Sy, Sz) = (8, 12) N under the preceding mixed load gives the following tip displacement with the compatibility option.

```text
(−0.07933792448, −0.25702848927, 0.29582865043) m
```

The two conventions use different axes and rules for transforming end actions. For the compatibility path, set X along the current chord, project the sum of the two rotated Y directors onto the transverse plane and normalize it to obtain Y. Set Z = X × Y. Compute both local rotation vectors by taking the principal logarithm in this frame. Apply the local linear stiffness to chord extension and these rotations. Rotate the four resulting forces and moments directly into world axes. The Newton tangent differentiates this entire map, including the moving axes, and can be nonsymmetric. The line search uses residual reduction. Increase load increments for strong load reversals. The usual local rotation limit applies, and opposite Y directors can make the frame undefined.

**Use the default for angular momentum and energy balance.** The direct rule retains the reference length L in the local shear lever arm. When the chord reaches length l, its end actions sum to zero force but can leave a net moment (l − L) X × Fᵦ. The reported elastic energy integrates local section energy. Its derivative generally differs from these direct end actions. Use `endActions` for world forces. The default uses a symmetric fit of both transverse director pairs and computes actions by virtual work. Under that convention the same rigid motion does no internal work.

[Regression controls](../../functions/tests/timoshenko-corotation.test.ts) include [imposed poses](../../functions/tests/fixtures/chrono-timoshenko-imposed.csv) and [load histories](../../functions/tests/fixtures/chrono-timoshenko-mixed.csv). The full experiment used Project Chrono 10.0.0, the same two sections as above with Iy < Iz, lumped inertia, corotation and geometric stiffness enabled. In 78 imposed poses at lengths 0.6, 1 and 2 m, `GetAbsoluteRotation` and the rotational parts of `GetStateBlock` matched within 9.40e−16 in Euclidean norm. For `ComputeInternalForces`, negate the restoring loads and rotate each torque from node to world coordinates. The largest norm of the twelve action differences was 4.04e−13 in SI components. The largest residual internal moment was 1.965 N m in both native and compatibility runs, below 1.84e−14 N m with the default.

The nonlinear static control loaded, reversed to −50% and unloaded the four cantilever meshes. The oblique case used (0.45, 0.35, −0.48) N and (−0.13, 0.17, 0.26) N m in world and tip axes respectively. Native free residuals stayed below 1.70e−11 with a 180-iteration cap. Use four load increments per target in PhysJS, at most 120 Newton iterations and absolute and relative tolerances of 1e−10. Across the 72 states both dense and sparse solvers gave these maximum Euclidean tip differences.

| Loading | Displacement (m) | Rotation vector (rad) |
| --- | ---: | ---: |
| Mixed | 2.58e−12 | 5.38e−12 |
| Transverse | 1.12e−13 | 1.69e−13 |
| Oblique | 2.56e−12 | 8.20e−12 |

For dynamic comparison also select [`rotaryRule: 'chrono-10'`](BEAM_ROTORS.md) on the model. Use the same implicit Euler settings as above, a 2 ms step, one, two and four members. For six steps apply (0, −2, 1.5) N in world axes and (0.2, 0, 0) N m at the tip in its own axes. Release for six more steps. Across 72 native states, the peak differences were 2.37e−13 m, 1.24e−10 rad, 2.35e−11 m/s and 1.26e−8 rad/s. This short pulse does not test long-time spin stability.

## Scope

The prismatic formulation assumes a straight reference and coincident mass, elastic and shear centers. See [tapered beams](TAPERED_BEAMS.md) for varying end data and offset elastic or shear centers, and [beam mass](BEAM_MASS.md) for eccentric mass and coupled inertia. Use mesh refinement for large rotations and high-frequency response. These beam models omit section warping, plasticity, arbitrary coupled section matrices and contact. Local rotations in each spatial member must remain below 90°. For large strain or cross-section distortion consider the [ANCF beam elements](ANCF_BEAMS.md).
