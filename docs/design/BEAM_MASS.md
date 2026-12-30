# Beams with an offset center of mass

A spar with ballast can twist under its own weight even when the elastic and shear centers lie on the node line. Set `massCenter` on a beam section to model this eccentricity. Use `massInertia` if the principal mass moments require separate measurements. The options work in `frame`, `spatial-beam` and `sparse-spatial-beam`, including version 1 JSON or YAML. Run `bun examples/beam-mass.ts` after building for a [gravity and free-spin example](../../examples/beam-mass.ts).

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
massCenter: [0.03, -0.02]
massInertia: [0.00125, 0.0025]
```

- Measure the mass center in metres along local Y and Z from the node line. The default is [0, 0]. The [elastic and shear centers](TAPERED_BEAMS.md) can be different.
- Supply positive diagonal moments of inertia **about the mass center**, per unit reference length in kg m. Use mass-axis Y then Z. Their sum is the polar inertia about X. The defaults are density times `iy` and `iz`. PhysJS applies the parallel-axis theorem during assembly.
- For a [tapered member](TAPERED_BEAMS.md), supply overrides at B in `endSection`. The mass per length, two centroidal line inertias and two offset coordinates vary linearly. If A has an explicit `massInertia`, B inherits it unless overridden. Otherwise each end derives its inertias from that end's density and area moments.
- A prismatic member with `massCenter` or `massInertia` and no `shearRigidity` uses Rayleigh beam kinematics, with shear-rigid bending and rotary inertia. Taper and elastic or shear offsets require `shearRigidity`. Existing Euler–Bernoulli members without these new fields retain their previous mass model.

## Loads and state

A linear frame uses consistent inertia and includes equivalent gravity forces and moments in `load`. In a spatial model with at least one nonzero mass offset or [consistent spline inertia](SPLINE_INERTIA.md), `load` holds applied nodal loads. Gravity acts separately through the moving mass centers. The initial `gravity` option sets the editable acceleration array `model.eccentric.gravity`. Use `model.eccentric!.gravity.fill(0)` to switch gravity off, or `model.load.fill(0)` to clear applied nodal actions while retaining gravity. Static steps interpolate from the last accepted gravity. Dynamic steps hold the requested acceleration constant. Failed solves leave the accepted gravity and motion unchanged. Centered spatial models with purely lumped mass keep their existing convention with nodal weight included in `load`.

For a purely lumped beam, call `spatialBeamInertia(model, node)` to read the **current world-space** nodal quantities. All incident member contributions and any point mass or nodal inertia enter the same block. The raw `mass` buffer contains only the diagonal components in the reference configuration. The query returns the full block at the current orientation.

| Result | Meaning |
| --- | --- |
| `matrix` | 6 × 6 mass matrix, linear components followed by angular components |
| `offset` | Vector from the node to its combined mass center, m |
| `linearMomentum` | World linear momentum P, kg m/s |
| `angularMomentum` | Angular momentum H about the node, kg m²/s |
| `spin` | Angular momentum S about the combined mass center, kg m²/s |
| `kinetic` | Nodal kinetic energy, J |

For a node at x, its contribution to angular momentum about the world origin is H + x × P. Here x is the current position including displacement.

## Coupled inertia and motion

At a section, the velocity of the mass center is v + ω × r, where r is the section offset. The linear frame integrates the corresponding translational and centroidal rotary energy using the interpolated velocities. The ordinary spatial model lumps each section's spatial inertia to the adjacent nodes. With the default `massLumping: 'linear'`, three-point Gauss quadrature integrates the first moments and parallel-axis terms. The degree-four integrand includes a linear nodal weight, a linear mass density and two factors of the linearly varying offset. The alternative `'endpoint'` samples the respective end and assigns half the reference length to each node.

Let m be a nodal mass, d its first moment in world axes, r = d/m, and J the full world inertia about the node. Both d and J rotate with the node. For [d]× a = d × a,

```text
[P]   [m I   −[d]×] [v]
[H] = [[d]×    J  ] [ω]
S = H − r × P
kinetic = (P · P / m + ω · S) / 2
```

Each lump contributes its own parallel-axis tensor m((r · r)I − rrᵀ). Applying this shift before summing preserves the rotary inertia of opposing offsets even if their first moments cancel.

The spatial integrator advances P and S. Given nongravitational force F and moment T about the node, including elastic actions and reactions, mass-proportional damping c and acceleration g,

```text
P′ + c P = F + m g
S′ + c S = T − r × F
```

The Newton moment equation is written about the reference node, adding r crossed with the translational equation to the centroidal equation. Its derivative includes the changes of d, J and the finite rotation logarithm. Storing incremental motion alongside the global pose avoids subtracting nearly equal posed coordinates in very short dynamic steps. A centered finite difference check with 5 × 10⁻⁶ m or rad perturbations on the added coupling terms covered rotation increments (0, 0, 0), (0.34, −0.26, 0.57) and (2.5, 0.3, 0.9) rad with and without dynamics. Across 216 entries the maximum absolute tangent difference was 6.93 × 10⁻¹⁰ or less in SI units. The [adaptive SDIRK2](ADAPTIVE_SPATIAL.md) integrator extrapolates both world momenta and solves for velocities at the next stage's orientation using the centroidal inertia.

## Project Chrono 10.0.0 controls

The [automated checks](../../functions/tests/beam-mass.test.ts) use two captures from the C++ API. Use `ChSystemSMC`, one thread, sparse LU, zero gravity for the pulse and spin histories, no damping and `ChElementBeamTaperedTimoshenko` along X with identity initial rotations. Use `ChBeamSectionTimoshenkoAdvancedGeneric` at both ends. Set the mass center in the constructor and call `SetMainInertiasInMassReference(Jyy, Jzz, 0, 0, 0, 0)` and `SetArtificialJyyJzzFactor(0)`. Elastic and shear centers are zero. Use the section above as A.

For tapered cases, linearly interpolate EA, GJ, EIy, EIz, GAy, GAz from (800, 1.2, 1, 2, 8, 12) to (400, 0.65, 0.4, 0.65, 4, 6) in SI units. Interpolate mass per length from 1 to 0.5 kg/m and centroidal Jyy, Jzz from (0.00125, 0.0025) to (0.0005, 0.0008125) kg m. The offsets below are in millimetres.

| Code | Mass center at A | Mass center at B | Section |
| --- | --- | --- | --- |
| 0 | (0, 0) | Same | Uniform |
| 1, 7 | (+30, 0), (−30, 0) respectively | Same | Uniform |
| 2, 8 | (0, −20), (0, +20) respectively | Same | Uniform |
| 3 | (+30, −20) | Same | Uniform |
| 4 | (+30, −20) | Same | Tapered |
| 5 | (+30, −20) | (−15, +10) | Tapered |
| 6 | (+30, −20) | (−15, +10) | Uniform rigidities and inertia |
| 9, 10 | (+30, +20), (−30, +20) respectively | Same | Uniform |

**Mass and weight.** The [44 matrix controls](../../functions/tests/fixtures/chrono-offset-matrices.csv) use 1 and 0.25 m lengths, both native mass rules and all 11 sections. Compare `ComputeKRMmatricesGlobal(M, 0, 0, 1)` and `ComputeGravityForces` with acceleration (0.5, −2, 1) m/s². For all 22 endpoint-lumped cases, the largest mass entry difference was 4.34 × 10⁻¹⁹ in SI units. All gravity components matched. For the consistent cases 0, 1, 8 and 9 the largest entry difference was below 7 × 10⁻¹⁶ across the mass and gravity arrays.

**Signed offsets.** For a uniform line mass of 1 kg/m, a −20 mm Z offset gives an exact first moment of −0.02 kg. Chrono's averaged section reports Qy = −0.00666667 kg. Reflecting Z to +20 mm gives the expected +0.02 kg. A Y offset of −30 mm likewise gives Qz = −0.01 kg, while +30 mm gives +0.03 kg. On the 1 m single-element Z-negative case the largest absolute matrix entry difference is 0.00333333, and the largest gravity entry difference is 0.00433333. PhysJS integrates the signed offset directly. The reflected mass matrices obey the polar-vector and axial-vector reflection rules. The native consistent model also uses different interpolation for tapers. Its code 5 matrix entries differ by up to 0.01258.

**Pulse and release.** The [272-state capture](../../functions/tests/fixtures/chrono-offset-paths.csv) uses a 1 m cantilever with one or four members for loads 0–2. Use `ChTimestepperEulerImplicit` with 80 iterations, absolute tolerance 10⁻¹² and relative tolerance 10⁻¹⁰. Apply the force for six steps of 2 ms, then release it. Record steps 1, 3, 6 and 10. Loads 0 and 1 are (0, −0.002, 0.0015) and (0.005, 0, 0) N. Load 2 is (0, −2, 1.5) N. Linear cases disable corotation and geometric stiffness and use consistent mass. Rotating cases use endpoint mass. The table gives peak Euclidean tip differences across the indicated samples at four elements.

| Case | Loads | Displacement, m | Rotation vector, rad | Velocity, m/s | Angular velocity, rad/s |
| --- | --- | ---: | ---: | ---: | ---: |
| 1, linear | 0, 1 | 6.92 × 10⁻¹² | 6.42 × 10⁻¹¹ | 6.13 × 10⁻¹⁰ | 6.07 × 10⁻⁹ |
| 3, linear | 0, 1 | 1.08 × 10⁻⁷ | 2.85 × 10⁻⁶ | 1.60 × 10⁻⁵ | 4.44 × 10⁻⁴ |
| 3, spatial | 0, 1 | 5.45 × 10⁻¹² | 1.30 × 10⁻¹¹ | 4.54 × 10⁻¹⁰ | 1.82 × 10⁻⁹ |
| 3, spatial | 2 | 3.60 × 10⁻⁸ | 2.05 × 10⁻⁶ | 6.00 × 10⁻⁶ | 2.36 × 10⁻⁴ |
| 5, spatial | 2 | 1.38 × 10⁻⁶ | 2.22 × 10⁻⁴ | 1.33 × 10⁻⁴ | 1.77 × 10⁻² |

**Free spin.** For load 3, release both nodes of one uniform member and initialize angular velocity (4, 0, 0) rad/s with linear velocity −ω × r at both nodes. Codes 0 and 3 run with no applied load. The analytical solution is a rigid rotation R about the stationary mass line. Each node's displacement is r − Rr. The table compares the code 3 displacement at 20 ms. SDIRK2 uses step doubling with 0.01 absolute displacement and velocity tolerances so each indicated macro step is accepted as two half steps.

| Step, ms | Chrono implicit Euler error, m | PhysJS backward Euler error, m | PhysJS SDIRK2 error, m |
| ---: | ---: | ---: | ---: |
| 2 | 1.155 × 10⁻⁵ | 1.153 × 10⁻⁵ | 4.665 × 10⁻¹⁰ |
| 1 | 5.775 × 10⁻⁶ | 5.767 × 10⁻⁶ | 1.166 × 10⁻¹⁰ |
| 0.5 | 2.888 × 10⁻⁶ | 2.884 × 10⁻⁶ | 2.915 × 10⁻¹¹ |

These are smooth free-spin convergence results. The tests also cover a moving-gravity load path, equilibrium at a fixed root, a damped release and failure rollback. General deformation will have additional spatial discretization error.

## Limits

Use [massAngle and massProduct](BEAM_AXES.md) to orient the centroidal inertia independently of the elastic section and supply a signed product of inertia. Ordinary spatial members have full coupling within a node and lumped inertia between nodes. [Spline members](SPLINE_INERTIA.md) can couple controls through a consistent mass matrix. Use `spatialBeamMass(model, gravity)` for a full dense or sparse assembly on any spatial beam. Use member refinement for short waves and strong taper. Excessive offsets relative to a vanishing centroidal inertia can lose positive definiteness in floating point. The spatial constructor checks the centroidal factorization. The [limitations of the underlying beam law](TAPERED_BEAMS.md#limits) still apply.
