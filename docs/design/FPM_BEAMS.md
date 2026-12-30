# Fully populated Timoshenko beam sections

Use a fully populated matrix (FPM) section when a single force excites several deformation modes. For example, a composite spar can twist under tension and shear when bent. The four elastic constants, offsets and axis rotations of an [ordinary tapered beam](TAPERED_BEAMS.md) cannot express every such coupling.

Run `bun examples/fpm-beam.ts` after building the workspace. The [example](../../examples/fpm-beam.ts) loads a tapered cantilever in tension, switches to an interior point force and solves a geometrically nonlinear version of the same member.

## Inputs and results

Create a member with `nodes`, `up`, `rigidityMatrix` and `massMatrix`. Supply either or both matrices at B in `endSection`. Each entry varies linearly from A to B. Omitted matrices retain their start values. Specify all properties in the local reference axes. The local X axis points from A to B and Y points along the transverse projection of `up`. Express any rotations and eccentricities in the matrices themselves.

- `createFrame` takes a `FrameInput` with a mixture of conventional members and `FpmFrameElement` members. It assembles consistent mass, gravity, stiffness and optional directional damping. `frameModes` gives the undamped modes.
- `createSpatialBeam` and `createSparseSpatialBeam` take a `SpatialBeamInput` with optional `FpmSpatialElement` members. These use the same local energy in the [corotating frame](SPATIAL_BEAMS.md). The axial extension and two end rotations relative to the chord determine the six independent elastic deformations. By default spatial dynamics lump the line inertia by integrating each node's linear share. Use `massLumping: 'endpoint'` to sample each end with half the reference length. Both preserve the off-diagonal entries, including first moments. `spatialBeamInertia` returns the resulting nodal matrix. Select `massRule: 'consistent'` on a member for distributed inertia.
- The previous `FrameOptions` and `SpatialBeamOptions` remain valid for conventional sections. Version 1 `frame`, `spatial-beam` and `sparse-spatial-beam` scenarios support the new elements through `serializeContinuum` and `loadContinuum` in JSON and YAML. A spatial checkpoint includes the reference matrices and chosen formulation in its compatibility check.

Both matrices must be symmetric positive definite and well resolved after scaling by the square roots of their diagonals. The stiffness matrix C maps the six strains to the six work-conjugate resultants, in this order.

| Component | Strain | Resultant |
| --- | --- | --- |
| 0 | Axial strain | Normal force in N |
| 1, 2 | Engineering shear along Y, Z | Shear forces in N |
| 3 | Twist per metre | Torque in N m |
| 4, 5 | Curvature about Y, Z in 1/m | Bending moments in N m |

The inertia acts on the three velocities followed by the three angular velocities. For mass per length m, first moments y = ∫ Y ρ dA and z = ∫ Z ρ dA, and moments of inertia **about the reference line** in kg m, use

```text
[m   0   0   0         z   -y ]
[0   m   0  -z         0    0 ]
[0   0   m   y         0    0 ]
[0  -z   y   Jyy+Jzz   0    0 ]
[z   0   0   0         Jyy  h ]
[-y  0   0   0         h    Jzz]
```

Here h = −∫ Y Z ρ dA. The mass center is (y/m, z/m) and can move nonlinearly when the section tapers. The solver checks this physical inertia form, including the polar moment relation.

### Interpolation and forces

The default `formulation: 'equilibrated'` enforces section equilibrium for unloaded spans. If p is the wrench applied at end B, T(x)p is the wrench at a cut. Its force is unchanged and its moment gains (L−x) eₓ × F. The reduced stiffness is the inverse of ∫ Tᵀ C⁻¹ T dx. Integrating the strain field with a virtual load at each cut gives the displacement. The eight-point Gauss rule subdivides until the stiffness in every strain direction changes by at most a factor of two on each interval. This resolves a rapid change in a coupled soft mode even if all diagonal entries are constant.

Choose `formulation: 'chrono-10'` to use four Gauss points and the tapered FPM interpolation of Project Chrono 10. The axial and torsional fields are linear. At a station t = x/L, the transverse fields are cubic Hermite interpolants plus L t(1−t)(1−2t) times the two unknown shear strains. Solve those two strains using Vy + Mz′ = 0 and Vz − My′ = 0 at that station. Hold C and the shears fixed while differentiating the local polynomial to form B. For strongly coupled or tapered members this B can differ from the derivative of the sampled displacement field. The stiffness follows from ∫ Bᵀ C B dx.

`frameSection` and `spatialBeamSection` return local strains and elastic resultants Cε for the elastic model. The shear contribution to the energy, ½(Vy γy + Vz γz), can be negative for coupled sections. The total energy remains nonnegative. With Chrono interpolation the local stress recovery can differ from the end wrench determined by assembled equilibrium. Use `frameForces` for elastic end actions less equivalent self-weight, or `reaction` for support loads including dynamic terms.

`fpmShapeFunctions(frame, element, t)` returns the local 6 × 12 `shape` and `strain` matrices plus the 6 × 6 section matrices at t in [0, 1]. Apply the transpose of `shape` to a local point wrench, rotate each triple of the result into world coordinates and add those generalized loads to the two frame nodes. This preserves virtual work and total moment. For accuracy across an interior load discontinuity, insert a node at that station.

### Directional damping

Frames and spatial members accept six nonnegative `dampingFactors` in square-root seconds. Optionally override them at B with `endDampingFactors`. The factors b vary linearly in strain order. With D = diag(b), the assembled `frame.dampingMatrix` is ∫ Bᵀ D C D B dx. A common b gives stiffness-proportional damping with coefficient b². Global `damping` still adds the mass-proportional term. By default both contributions are zero. To match Chrono's directional inputs (bx, by, bz, bt) and shear multiplier s, set b = [bx, s by, s bz, bt, bz, by]. Use six factors of 0.001 for the Chrono 10 constructor defaults.

The implicit midpoint and backward Euler solves include the matrix in the effective system and support reactions at the same time level. Without applied loads, midpoint dissipates exactly Δt vₘᵀ (R + αM) vₘ up to solver error. The [tests](../../functions/tests/fpm-beam.test.ts) verify this energy identity and the full support wrench.

## Linear frame controls in Project Chrono 10.0.0

An independent C++17 client used `ChElementBeamTaperedTimoshenkoFPM`, `ChBeamSectionTaperedTimoshenkoAdvancedGenericFPM`, `ChBeamSectionTimoshenkoAdvancedGenericFPM` and `ChSystemSMC`. Members start along +X with identity rotations, fixed A, consistent mass, zero gravity, sparse LU and one thread. Corotation and geometric stiffness were disabled. The native default quadrature uses four points. A second run reproduced all 245 records exactly.

For the most coupled case, let a be 0 at the root and 1 at the tip. The diagonal rigidities are [800−420a, 12−7a, 8+3a, 2−1.3a, 1.2−0.55a, 1+0.6a]. For zero-based i > j, set Cij = Cji to 0.042 ((5i+2j) mod 6 − 2.5) (1−1.6a) √(Cii Cjj). Set m = 1−0.45a, y = m (0.014−0.02a), z = m (−0.017+0.03a), Jyy = 0.006−0.003a, Jzz = 0.01+0.004a and h = 0.001−0.0024a. Interpolate entries **after** forming the endpoint matrices. Use (bx, by, bz, bt) = (0.023−0.016a, 0.017+0.012a, 0.032−0.018a, 0.009+0.01a) and s = 1.5.

The other cases are diagonal and undamped, prismatic with C03 = C30 = 12 and native default damping, fully coupled prismatic, and coupled tapered with centered mass. The package includes representative [matrix](../../functions/tests/fixtures/chrono-fpm-matrices.csv), [shape](../../functions/tests/fixtures/chrono-fpm-shapes.csv) and [trajectory](../../functions/tests/fixtures/chrono-fpm-paths.csv) records from the eccentric taper. Peak absolute component differences below refer to the full comparison with `chrono-10` interpolation.

| Observable | Cases | Peak absolute differences |
| --- | ---: | --- |
| Stiffness, mass, damping at L = 0.25, 1, 3 m | 15 | 9.10e−13, 5.00e−16, 6.67e−16 |
| Shape and strain matrices at t = 0, 0.25, 0.5, 0.87, 1 | 75 | 1.15e−15, 1.07e−14 |
| Static tip translation and rotation | 75 | 3.36e−16 m, 4.65e−16 rad |
| Pulse translation, rotation, velocity and angular velocity | 80 | 1.05e−13 m, 7.10e−11 rad, 1.46e−11 m/s, 8.32e−9 rad/s |

Static loads on a 1 m cantilever were 1 N along X, −0.01 N along Y, and a combined wrench [0.01, −0.002, 0.001, 0.001, −0.0004, 0.0005] in N and N m. The meshes used 1, 2, 4, 8 and 16 elements. The pulse used the first four meshes and the force part of that combined wrench with X reduced to 0.001 N. It lasted six 2 ms implicit Euler steps followed by four unloaded steps. Samples are from steps 1, 3, 6 and 10. Chrono updates orientation using finite node rotations even in these small-motion controls. PhysJS frames evolve linear rotation coordinates.

### Why the default differs

Against the same native records, the equilibrated formulation differs by up to 0.0006335 m and 0.0009043 rad in statics and 7.58e−7 m and 2.42e−6 rad in the pulse. To distinguish interpolation error from a difference in physical parameters, independently solve C(t) ε(t) = [0, −0.01, 0, 0, 0, −0.01(1−t)] at each station of the eccentric taper. Direct elimination and Simpson integration on 2,048 intervals give a tip Y displacement of −0.004160570514664325 m and rotation about Z of −0.004221988474973809 rad. Halving the interval count changed the six-component result by less than 1e−14. One equilibrated element agrees within 1e−13. Native mesh refinement approaches these values.

| Members | Native Y displacement in m | Native Z rotation in rad |
| ---: | ---: | ---: |
| 1 | −0.0035271163 | −0.0035755892 |
| 2 | −0.0039230460 | −0.0039962087 |
| 4 | −0.0040919738 | −0.0041582616 |
| 8 | −0.0041426934 | −0.0042054889 |
| 16 | −0.0041560525 | −0.0042178257 |

## Spatial mass and damping

Use the following options on a spatial member to move the material points with their sections and resolve inertial coupling between nodes.

```ts
const moving: FpmSpatialElement = {
  ...member,
  massRule: 'consistent',
  dampingFactors: [0.023, 0.0255, 0.048, 0.009, 0.032, 0.017],
  endDampingFactors: [0.007, 0.0435, 0.021, 0.019, 0.014, 0.029],
}
```

These settings are member-specific, so a mesh may mix distributed FPM, lumped and spline members. For a distributed model, `spatialBeamMass(beam, gravity)` returns the instantaneous world matrix, generalized momenta, kinetic energy and gravity loads. The diagnostic gravity argument defaults to zero. The node arrays then contain lumped summaries. The time integrator uses the distributed operator for the chosen members and the remaining nodal contributions once each.

- `velocityRule: 'objective'` is the default. At each station, evaluate the interpolated translation and rotation vector in the current chord frame. Exponentiate the rotation vector and rotate the centroid offset before differentiating its world position. The columns of B are the derivatives of that position. The columns of J are the station spin, computed from the derivatives of the three section axes. The integrated inertia is ∫ (m Bᵀ B + Jᵀ Ic J) dx, where Ic is the centroidal tensor in world axes. The first moments enter through the centroid position. This gives the same reference matrix as the linear frame.
- `velocityRule: 'chrono-10'` applies one moving basis to the reference velocity and strain-rate operators. The X axis follows the current chord. The Y axis follows the transverse projection of the two end Y directors' sum. This setting and `formulation: 'chrono-10'` together reproduce the native matrix transport and reference interpolation. They are independent choices. **Transported damping can resist rigid spin on an already bent member.** Prefer objective velocities for physical damping. An ambiguous mean director causes a failed trial.
- `massRule: 'lumped'` retains the previous spatial mass and `massLumping` behavior. Directional damping can still be used independently. An explicit velocity rule requires either consistent mass or damping factors.

`spatialBeamDamping(beam)` returns the global resistance, power loss, velocity and configuration tangents and Gauss station rates, stresses and weights. The objective rate comes from differentiating the same strain field as the elastic energy, so superposed rigid velocities contribute no sectional dissipation. The transported rate uses the current basis applied to the reference strain operator. Mass-proportional damping remains separate.

The implicit solve advances the world momentum of each centroid and the spin about that centroid. It projects both changes into the nodal equations at the trial pose. The Jacobian differentiates both velocity maps, the rotated tensor, the projection and the rotation increment logarithm. Adaptive stages extrapolate station momenta. Failed stages leave the accepted state unchanged. The [spatial tests](../../functions/tests/fpm-motion.test.ts) compare these derivatives with centered differences, check gravity moment and kinetic energy on a bent member, compare dense and sparse results, and transfer an accepted checkpoint through JSON and YAML.

### Moving controls in Project Chrono 10.0.0

The same five native sections were run with corotation and geometric stiffness enabled. For the [matrix controls](../../functions/tests/fixtures/chrono-fpm-spatial-operators.csv), rotate both angular blocks of `ComputeKRMmatricesGlobal` from node coordinates to world coordinates, for rows and columns. The four-point member starts along +X with a 1 m length. After the initial sample, apply a common 1.12 rad rotation about (0, 0.6, 0.8). For three more poses, superimpose a local tip shift of (0.042, −0.105, 0.079) m and a local rotation of 0.22 rad about (0.6, 0.8, 0), scaling both by 0.001, 0.1 and 1 before the common rotation.

Across all 25 poses the transported rule matched the native mass within 3.34e−16 and damping within 2.23e−16 per entry. The objective rule matched both undeformed poses within 2.23e−16. At full deformation its largest mass and damping differences reached 0.00853 and 0.000484 per entry. Rotating each native initial matrix with the measured chord and mean Y director independently reproduced the native operators to roundoff.

For the [motion controls](../../functions/tests/fixtures/chrono-fpm-spatial-motion.csv), apply (0.35, −1, 0.55) N times the specified scale for ten steps, then remove it for six steps. Record the fixed-root cantilever tip at steps 1, 4, 10 and 16. The reference uses implicit Euler with 4 ms steps, sparse LU, no gravity and zero mass-proportional damping. Each row below gives the largest absolute component differences over the five section cases and meshes of 1, 2, 4 and 8 elements. A second native run reproduced all 240 motion states and all 25 matrix pairs exactly.

| Velocity rule | Scale | Displacement (m) | Rotation (rad) | Velocity (m/s) | Spin (rad/s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Objective | 0.001 | 7.29e−11 | 7.88e−10 | 2.78e−9 | 5.16e−8 |
| Objective | 0.1 | 7.29e−7 | 7.82e−6 | 2.79e−5 | 5.10e−4 |
| Objective | 1 | 7.31e−5 | 7.17e−4 | 2.77e−3 | 4.54e−2 |
| Transported | 0.001 | 7.00e−11 | 1.19e−9 | 2.11e−9 | 5.32e−8 |
| Transported | 0.1 | 6.71e−7 | 1.18e−5 | 2.02e−5 | 5.27e−4 |
| Transported | 1 | 4.38e−5 | 1.09e−3 | 1.88e−3 | 4.57e−2 |

These pulse runs use `formulation: 'chrono-10'` and `massRule: 'consistent'` throughout. The differences shrink approximately quadratically at low amplitudes. Matching the two instantaneous operators still leaves differences in the nonlinear motion. PhysJS differentiates the corotating elastic energy and advances station momenta, retaining its own nonlinear equilibrium and time stepping.

Straight two-node sections default to linear elasticity and rigid cross sections. Spatial members support [station plasticity](FPM_PLASTICITY.md) and retain the [local rotation limits](SPATIAL_BEAMS.md). Use [coupled warping frames](FPM_WARPING.md) for independent warping with the six-channel line matrices.
