# Beams with rotating section axes

A spar can have one stiff bending direction, a ballast inertia aligned in a different direction and a built-in twist along its span. Specify the orientations in the **undeformed member**. The initial shape is stress free. The angle fields leave the node positions, orientations and load components unchanged.

Use the same section fields in `createFrame`, `createSpatialBeam` and `createSparseSpatialBeam`, including version 1 JSON and YAML. Run [the example](../../examples/beam-axes.ts) with `bun examples/beam-axes.ts` after building. It checks a pretwisted cantilever under a moment, then reads a sparse dynamics model from YAML and applies a pulse.

## Section convention

The reference X axis runs from the first node to the second. Project `up` perpendicular to X to obtain Y, then use Z = X × Y. A positive angle θ about X turns Y toward Z. The section directions are Y′ = cos θ Y + sin θ Z and Z′ = −sin θ Y + cos θ Z. All [center offsets](TAPERED_BEAMS.md) use **reference Y and Z**, even for a rotated section. `frameSection` and `spatialBeamSection` return force, moment, strain and curvature in the member axes.

| Field | Meaning | Default |
| --- | --- | --- |
| `elasticAngle` | Orientation of the bending and shear data, radians | 0 |
| `iyz` | Signed product ∫ y′ z′ dA about the elastic center, m⁴ | 0 |
| `shearCoupling` | Off-diagonal of the effective shear stiffness, N | 0 |
| `massAngle` | Orientation of the mass data, radians | `elasticAngle` |
| `massProduct` | Signed product ∫ ρ y′ z′ dA about the mass center, kg m²/m | `density × iyz`, or 0 with explicit `massInertia` |

The material-axis stiffness and centroidal inertia blocks are

```text
bend    = E [[iy, −iyz], [−iyz, iz]]
shear   =   [[GAy, shearCoupling], [shearCoupling, GAz]]
inertia =   [[Jyy, −massProduct], [−massProduct, Jzz]].
```

Supply GAy and GAz in `shearRigidity`, already corrected for shear. Use `massInertia` for [measured centroidal moments](BEAM_MASS.md). Jyy + Jzz gives the polar inertia per unit length. A nonzero product couples the two directions in the specified axes. If the supplied diagonal data are principal values, set the corresponding product to zero. For products measured in the member axes, use a zero angle. Never apply the same rotation to the data and again through an angle field.

Each block must be positive definite. The magnitude of its off-diagonal divided by the geometric mean of its diagonal terms must be below one, with a 16 machine-epsilon margin. `shearCoupling`, an `endSection` or a shifted elastic or shear center requires `shearRigidity`. A prismatic shear-rigid section with angle or product data uses Rayleigh bending with rotary inertia. Omitting all profile fields keeps the original mass model.

## Built-in twist and integration

Here is one element of a version 1 scenario.

```yaml
nodes: [0, 1]
up: [0, 1, 0]
young: 1000
shear: 400
density: 1.25
area: 0.8
iy: 0.001
iz: 0.002
torsion: 0.003
shearRigidity: [8, 12]
elasticAngle: 0.4
massAngle: -0.35
massCenter: [0.03, -0.02]
massProduct: 0.00037
endSection:
  elasticAngle: -0.4
  massAngle: 0.35
  massProduct: -0.00013
```

Explicit fields at A carry over to B unless overridden by `endSection`. Omitted values derive from the data at each end. For example, omitting both mass angles makes the mass axes follow the elastic axes. Interpolate each angle linearly in radians **without wrapping**. A change from 0 to π represents half a turn. Divide the member if either change exceeds 2π. The limits on [elastic rotation relative to the chord](SPATIAL_BEAMS.md) still apply during deformation.

Interpolate the entries of each material-axis block and the centers linearly in reference distance. Rotate each block into the member frame by R D Rᵀ, using the appropriate angle. This represents different behavior from interpolating the two endpoint tensors in the reference frame. Under a tip wrench p with the other end fixed, the complementary energy is

```text
U = ½ ∫ (B p)ᵀ D⁻¹ (B p) dx
```

Here B transfers the wrench to a cut and shifts to the [elastic and shear centers](TAPERED_BEAMS.md#section-equilibrium-and-deformation). D combines axial, bending, shear and torsional stiffness at that cut. A constant elastic angle with zero couplings retains the analytic logarithmic flexibility integrals in the rotated basis. Other sections use eight-point Gauss quadrature, halving intervals until the angle change is at most π/4 and the stiffness in every material direction changes by at most a factor of two. An unresolved interval after 52 refinements raises an error. The six end deformations remove rigid motion before the stiffness acts.

The frame integrates consistent inertia using the displacement and rotation fields obtained by the same virtual-work calculation. The spatial model integrates rotated centroidal inertia with the linear nodal shares by default. `massLumping: 'endpoint'` samples only the end tensors. This rule can miss the entire variation of a half-turn. Both rules shift each tensor to the node line and rotate the assembled inertia with the node during motion. Use `spatialBeamInertia` to inspect the current 6 × 6 block.

## Independent checks

For the uniform elastic data above on a one-metre cantilever, set the elastic angle to πx, with x measured in metres. Apply a tip moment P about Y. With zero products and centered elasticity, the solution gives

```text
κy = P (3/4 + cos(2πx)/4)
κz = P sin(2πx)/4
v(1) = P/(8π)       w(1) = −3P/8
θy(1) = 3P/4        θz(1) = 0
U = 3P²/8.
```

The [tests](../../functions/tests/beam-axes.test.ts) check interior fields and tip values at P = 0.01 N m. For the same pretwist of the mass axes, zero mass offsets and products, the two nodal YZ entries are ±(Jyy − Jzz)/(4π) in the linear lumping rule. A rigid spin about Y at 1 rad/s gives the consistent kinetic energy (1/3 + 0.001875)/2 J.

A second control integrates the first-order section equations by classical fourth-order Runge–Kutta over 4,096 equal intervals. It uses case 12 below with `iyz` from 0.00042 to −0.00019 m⁴, shear coupling from 8 to −4 N, elastic center (14, −17) to (−16, 3) mm and shear center (−16, 13) to (5, 4) mm. Apply the wrench (0.32, −0.52, 0.46) N and (0.09, −0.21, 0.11) N m. Integrate θ′ = κ and u′ = (ε, γy + θz, γz − θy) from zero, together with elastic energy and the kinetic energy of a velocity field numerically equal to the displacement field per second. The resulting energies are 0.2370226630373 J and 0.0213135744583 J. This large-amplitude linear control checks the integration formulas. Use the spatial model to account for finite displacement.

## Project Chrono 10.0.0 controls

The [native matrices](../../functions/tests/fixtures/chrono-axes-matrices.csv) contain 64 pairs of local K and initial global M from `ChElementBeamTaperedTimoshenko`, using `GetKRMmatricesLocal(K,1,0,0,0)` and `ComputeKRMmatricesGlobal(M,0,0,1)`. Both are row-major 12 × 12. Use one member along X with identity rotations, lengths 1 and 0.25 m and both choices of `SetLumpedMassMatrixType`. Use `ChBeamSectionTaperedTimoshenkoAdvancedGeneric` with a `ChBeamSectionTimoshenkoAdvancedGeneric` at each end. Pass the elastic angle and mass-center coordinates in the constructor. Call `SetMainInertiasInMassReference(Jyy, Jzz, product, massAngle, 0, 0)` and `SetArtificialJyyJzzFactor(0)`. Use zero damping, no gravity, one thread and sparse LU in `ChSystemSMC`.

The reference section has EA, GJ, EIy, EIz, GAy, GAz of (800, 1.2, 1, 2, 8, 12) in SI units. Its line mass is 1 kg/m and the two centroidal line moments are (0.00125, 0.0025) kg m. A tapered case interpolates to (400, 0.65, 0.4, 0.65, 4, 6), 0.5 and (0.0005, 0.0008125) respectively. The elastic and shear centers are on the node line. Omitted products and offsets are zero. In the table t is the fractional distance along the whole cantilever. Let a(t) = 0.4 − 0.8t and b(t) = −0.35 + 0.7t in radians.

| Code | Elastic angle | Mass angle | Further changes |
| --- | --- | --- | --- |
| 0 | 0 | 0 | Baseline |
| 1, 2 | +0.4, −0.4 | 0 | |
| 3, 4 | 0 | +0.35, −0.35 | |
| 5 | 0.4 | 0.4 | |
| 6 | −0.4 | 0.35 | |
| 7, 8 | −0.4 | 0.35 | Mass offset ±(30, 20) mm |
| 9, 10 | 0 | 0 | Centroidal mass product ±0.00037 kg m |
| 11 | a(t) | b(t) | Taper |
| 12 | a(t) | b(t) | Taper, product 0.00037 − 0.00050t kg m, offset (30, −20) mm |
| 13 | a(t) at midpoint in Chrono | b(t) | Taper |
| 14 | a(t) | b(t) | Uniform rigidities and line moments |
| 15 | a(t) at midpoint in Chrono | b(t) | Uniform rigidities and line moments |

In cases 13 and 15, Chrono holds the elastic angle constant over each member at its midpoint value. In 11, 12 and 14, Chrono receives the two endpoint elastic angles. PhysJS always uses the smooth linear angle. Both use the endpoint mass angles.

The [tip history](../../functions/tests/fixtures/chrono-axes-paths.csv) contains 387 states for a clamped one-metre member divided into n equal elements. The columns after the applied wrench give tip displacement, principal rotation vector, world linear velocity and world angular velocity. Use n = 1, 4 for all cases and additionally 8, 16, 32 for the varying-angle statics.

- Loads 0 and 1 use `DoStaticLinear` with corotation and geometric stiffness disabled, respectively applying −0.01 N along Y and 0.01 N m about Y. The uniform codes agree to roundoff. For codes 1 and 2 the Y force produces opposite tip Z displacements ±0.448348 mm.
- Load 2 uses a force (0.25, −0.4, 0.32) N with corotation and geometric stiffness, n ≤ 8. Use `ChStaticNonLinearAnalysis` with 120 iterations and residual tolerance 10⁻¹¹. For all 37 native solves the norm of the summed forces and moments on free nodes was below 2 × 10⁻¹¹. PhysJS used four load increments. The code 6 tip displacement difference falls from 0.193 mm at one member to 0.0804 mm at four members.
- Load 3 uses `ChTimestepperEulerImplicit` with 80 iterations, absolute tolerance 10⁻¹² and relative tolerance 10⁻¹⁰. Apply (0, −0.002, 0.0015) N to the consistent linear frame or (0, −2, 1.5) N to the rotating endpoint-lumped model for six steps of 2 ms, then release. Read steps 1, 3, 6 and 10. Use backward Euler for both PhysJS models. These are peak Euclidean differences across the four samples for n = 4.

| Model and code | Displacement (m) | Rotation (rad) | Velocity (m/s) | Angular velocity (rad/s) |
| --- | ---: | ---: | ---: | ---: |
| Spatial 6 | 9.44 × 10⁻¹⁰ | 8.10 × 10⁻⁸ | 1.91 × 10⁻⁷ | 2.11 × 10⁻⁵ |
| Spatial 7 | 1.14 × 10⁻⁶ | 3.76 × 10⁻⁵ | 1.02 × 10⁻⁴ | 0.00443 |
| Spatial 8 | 1.14 × 10⁻⁶ | 3.76 × 10⁻⁵ | 1.03 × 10⁻⁴ | 0.00441 |
| Frame 6 | 2.33 × 10⁻⁸ | 8.06 × 10⁻⁸ | 1.81 × 10⁻⁶ | 1.10 × 10⁻⁵ |
| Frame 7 | 2.51 × 10⁻⁸ | 1.13 × 10⁻⁷ | 1.98 × 10⁻⁶ | 1.38 × 10⁻⁵ |
| Frame 8 | 4.09 × 10⁻⁷ | 6.79 × 10⁻⁶ | 3.38 × 10⁻⁵ | 0.000685 |

## Numerical differences and limits

**Uniform sections and inertia.** Across codes 0–10 the largest stiffness entry difference was 7.11 × 10⁻¹⁵ in SI units. The largest endpoint mass difference across all codes was 1.09 × 10⁻¹⁹. The PhysJS initial spatial tangent and linear frame stiffness agreed within 1.78 × 10⁻¹⁵. Consistent mass differs by up to 0.01346 in SI entries. For example, the native average section reports Jyz = +0.00037 for code 9 and +0.000074 for code 10. PhysJS preserves the sign of the centroidal product and reflection symmetry of consistent mass. The endpoint mass matches in both cases. The different transient histories show that agreement of initial lumped mass alone does not guarantee identical dynamics.

**Variable elastic angle.** With code 14 and L = 1, adding the two columns of the native local K corresponding to Y translation gives a vector of norm 7.389 in SI entries. Rigid translation would give zero. In code 15 with the same elastic angle at each end of a member the sum is zero. PhysJS preserves all six rigid modes for both cases. The table reports the larger of the two Euclidean tip displacement differences for the linear static load cases, in mm.

| Elements | Taper, endpoint angles (11) | Taper, midpoint (13) | Uniform, endpoint angles (14) | Uniform, midpoint (15) |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1.66573 | 1.20564 | 1.23475 | 0.338112 |
| 4 | 1.43666 | 0.078316 | 1.23475 | 0.018861 |
| 8 | 1.44043 | 0.019671 | 1.23475 | 0.004704 |
| 16 | 1.44170 | 0.004924 | 1.23475 | 0.001175 |
| 32 | 1.44204 | 0.001231 | 1.23475 | 0.000294 |

Between 16 and 32 elements the observed convergence orders for the midpoint controls are 1.9995 and 2.0002. With the nonlinear force at eight elements the corresponding discrepancies are 0.147 and 0.226 mm, while the endpoint-angle controls differ by 137 and 118 mm. For code 12 at four elements, peak spatial pulse differences reach 0.129 mm, 0.00327 rad, 0.0171 m/s and 0.413 rad/s. These controls quantify the observed behavior under these input conventions. They do not establish agreement for arbitrary axis variations or dynamics.

This model describes straight reference members with small local strains. The angle variation describes an initially stress-free material orientation. It introduces no initial torsional stress, warping, yielding or arbitrary six-component coupling. Use [warping frames](WARPING_FRAMES.md) for restrained torsion of prismatic open sections at small rotations. Resolve rapid changes in section data and deformed rotation with additional members. Check convergence for severe taper or nearly singular coupled tensors.
