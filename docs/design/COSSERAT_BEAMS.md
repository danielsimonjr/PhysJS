# Yielding and permanent set in spatial beams

A bending moment can leave a beam curved after the moment is removed. Use a **Cosserat member** when that permanent set, a reversal of force or torque, or the path of plastic dissipation matters. By default it uses one material point at the midpoint of a two-node member. For higher-order interpolation, curved reference shapes and multiple material stations, see [B-spline beams](BEAM_SPLINES.md). Existing [spatial beam](SPATIAL_BEAMS.md) models select it with the `cosserat` member field. The same model can contain ordinary corotational members. For elastic coupling or varying endpoint rigidity, see [coupled sections](COUPLED_COSSERAT.md). For viscous force and moment resultants in dynamics, see [material damping](BEAM_DAMPING.md).

Run `bun examples/cosserat.ts` after building. This [cantilever example](../../examples/cosserat.ts) applies a moment with the dense solver, then transfers the plastically deformed beam through YAML to the sparse solver. At 0.42 N m the tip rotates 0.924286 rad. Releasing the moment leaves 0.714286 rad. After reversal to −0.42 N m and a second release, the residual angle is 0.306122 rad and the accumulated plastic curvature is 1.122449/m.

## Section data and loads

This version 1 scenario uses numerical section values chosen for simple reference calculations. Change the type to `sparse-spatial-beam` for sparse assembly. Set `cosserat: {}` for the elastic midpoint member. Omitting `cosserat` uses the existing chord-based element.

```yaml
version: 1
type: spatial-beam
options:
  nodes:
    - position: [0, 0, 0]
      fixed: [true, true, true, true, true, true]
    - position: [1, 0, 0]
      load: [10.4, 0, 0, 0, 0, 0]
  elements:
    - nodes: [0, 1]
      up: [0, 1, 0]
      young: 1000
      shear: 400
      density: 1.25
      area: 0.8
      iy: 0.001
      iz: 0.002
      torsion: 0.003
      shearRigidity: [40, 24]
      cosserat:
        plasticity:
          yield: [8, 0.8, 0.72, 0.048, 0.05, 0.12]
          hardening: [160, 4.4, 2.88, 0.168, 0.17, 0.3]
          kinematicHardening: [40, 2.8, 2.16, 0.096, 0.04, 0.12]
```

All six-component section arrays follow this order. The first three yield thresholds are forces in N and the last three are moments in N m. Use strictly positive thresholds. The two hardening arrays are nonnegative and default to zero, giving perfect plasticity.

| Index | Resultant | Deformation | Elastic rigidity K |
| ---: | --- | --- | --- |
| 0 | Axial force N | Axial strain | EA |
| 1, 2 | Shears Vy, Vz | Engineering shear strains | `shearRigidity` along Y, Z |
| 3 | Torque T | Twist per metre | GJ |
| 4, 5 | Moments My, Mz | Curvatures per metre | EIy, EIz |

Both hardening slopes have the same units as the corresponding K. Each channel has its own yield surface. For example, an axial load of 10.4 N in this scenario gives a plastic strain of (10.4 − 8)/(160 + 40) = 0.012 and an elastic strain of 10.4/800 = 0.013. The total extension is 0.025 m. Unloading to zero gives a residual extension of 0.012 m. A perfectly plastic channel can lose its load-controlled equilibrium at yield. Use prescribed motion to continue through a plateau.

### Constitutive update

Call `cosseratSectionResponse(rigidity, strain, plasticity, previous)` to exercise the section directly. Omit `previous` for the first sample and pass the returned response to the next call. It reads only `plasticStrain` and `accumulated` from that history. The inputs and the supplied state remain unchanged. With total deformation ε, prior signed plastic deformation p, accumulated plastic deformation a, initial threshold Y, isotropic slope H and backstress slope B, each component performs the following return.

```text
ξ = K (ε − p) − B p
Δγ = max(0, |ξ| − Y − H a) / (K + H + B)
p_new = p + sign(ξ) Δγ
a_new = a + Δγ
σ = K (ε − p_new)
```

The algorithmic slope is K on the inactive branch and K(H + B)/(K + H + B) during plastic flow. At a yield corner the implementation uses the elastic one-sided derivative within a floating-point tolerance. `stress` contains generalized forces and moments. `tangent` contains their six diagonal derivatives. Energies in a section response are per metre. The elastic contribution is ½ K(ε − p_new)². Stored hardening is ½(H a_new² + B p_new²). The irreversible increment is Y Δγ and total irreversible dissipation is Y a_new. The beam response sums these quantities times the reference member lengths.

### Finite rotations and solution

The reference X axis follows the segment and `up` supplies the Y direction. With reference length L and current chord d, the midpoint frame R is the shortest-arc quaternion midpoint of the two end orientations, including the initial basis. Its columns map local components to world coordinates. For current end frames A, B the deformations are

```text
axial and shear strains = Rᵀ d / L − [1, 0, 0]
twist and curvatures    = 2 log(Rᵀ B) / L.
```

Here log returns the rotation vector. The strains are invariant under a common rigid transformation. Keep the relative end rotation below π. A relative half-turn has no unique midpoint. Use more members or smaller increments for large total turns. Linear centerline interpolation and one-point strain integration give a piecewise constant approximation of the section response. Mesh refinement resolves the motion of a plastic zone along the beam.

The default `momentRule: variational` differentiates the generalized strains through the moving frame, including the logarithm. For strain derivative D, the internal action is L Dᵀ σ. The tangent includes the material derivative, the second derivatives of the strain fields and the spatial moment correction. The [tests](../../functions/tests/cosserat.test.ts) compare all twelve columns against centered differences and check incremental work during plastic flow.

Use `momentRule: average` to match the native end-moment transfer in the controls below. With F and M the midpoint resultants in world coordinates, the end forces are −F and F and the end moments are −M − ½ d × F and M − ½ d × F. This rule also balances force and moment. Under mixed finite rotations it can differ from the gradient of the incremental potential. Its tangent differentiates the end wrenches directly and its Newton line search uses the residual.

The standard dense and sparse static, backward Euler and [adaptive](ADAPTIVE_SPATIAL.md) functions work with plastic sections. Newton trials read the previous accepted substep. An entire failed solve or adaptive interval leaves the caller's pose, rates, reactions and plastic history unchanged. Plastic history requires backward Euler in adaptive stepping. `strainTolerance` applies to both signed and accumulated plastic deformation.

The default `historyRule: converged` updates material state at converged endpoints. An optional `historyRule: velocity-predictor` inside `cosserat` adds a material excursion before every dynamic substep. Free coordinates advance provisionally by the previous velocity times the step, with world angular velocity applied through the rotation exponential. Fixed coordinates use the requested substep target. The constitutive update at that prediction becomes the base of the endpoint solve. A predicted overshoot can leave extra irreversible strain and dissipation even when the endpoint stays inside the yield surface. This option approximates the native implicit trajectories below. It has no effect in statics. Its work is also private until the whole step succeeds.

### Reading results

`spatialBeamResponse(frame)` or `sparseSpatialBeamResponse(frame)` returns the global tangent, internal loads and trial `plasticHistory`. Each resultant-based plastic station occupies twelve entries, six signed followed by six accumulated deformations in member order. A [fiber section](FIBER_BEAMS.md) stores one signed and one accumulated value per integration fiber instead. A two-node plastic member has one station. The response also reports `elastic`, `kinetic`, `hardening`, `dissipated` and `dissipation` in joules. Evaluating at an already accepted state usually gives zero incremental `dissipated`. Take differences of cumulative `dissipation` for energy lost between accepted states.

For a two-node member read `response.elements[i].cosserat` or `spatialBeamSection(frame, i, t).cosserat` for the midpoint history and resultants. The sample parameter t runs from 0 to 1. The section's position follows the straight current chord, its rotation vector is relative to the midpoint axes, and its strain and stress are the single midpoint sample at every t. Use node reactions for support loads.

## Restart and transfer

`spatialBeamCheckpoint(frame)` returns independent plain arrays. They include the pose, rates, loads, previous load targets, reactions, time and plastic state. Store this object in the `checkpoint` field of the original options for JSON or YAML. Alternatively call `restoreSpatialBeam(frame, checkpoint)` to replace an existing state after validation. The checkpoint carries a reference description of the local assembly. It checks geometry, supports, materials, mass and history layout. The dense and sparse models accept each other's checkpoints. Restore requires the same model and coordinate ordering. It does not interpolate history to a different mesh.

## Project Chrono 10.0.0 comparisons

These are direct C++ measurements with one thread and an external Project Chrono installation. Neither the package nor the tests load Chrono. The complete experiment comprised 616 section responses, 48 further shear probes, 396 whole-member states and 720 time steps. Repeating the captures on the same build produced identical numbers. The regression suite contains the full section table and selected whole-member and dynamic paths.

### Six independent yield laws

Use `ChElasticityCosseratSimple` and `ChInertiaCosseratSimple` with the YAML values above and shear correction factors 0.125 and 0.075. Attach `ChPlasticityCosseratLumped` to `ChBeamSectionCosserat`. Use six `ChFunctionRamp` yield functions with initial values from `yield` and slopes from `hardening`. Use a second set of ramps with zero intercept and the `kinematicHardening` slopes for backstress. Set tolerance 10⁻¹³ and 50 iterations. The [section table](../../functions/tests/fixtures/chrono-beam-section.csv) gives the total strain vector at every sample, the native stress and elastic strain, signed and accumulated plastic strain, and six tangent entries.

Call `ComputeStressWithReturnMapping` using a copy of the previous state at every sample. Advance that history once. For a derivative, perturb the corresponding input by ±10⁻⁷ using the same old state on both trials. Law codes 0, 1, 2 and 3 activate neither hardening slope, isotropic alone, kinematic alone and both, respectively. Channels 0 to 5 isolate one component at a time. Channel 6 combines all six. Each sequence has 22 samples including unloading and reversed flow.

For axial force, Z shear and all three moments, the maximum absolute stress difference was below 3.56 × 10⁻¹⁵. Signed and accumulated strain differences were below 5.56 × 10⁻¹⁷. Six of these 3,080 scalar comparisons lie at a yield corner. At those samples the native centered difference gives the average of the branch slopes. For example, at reverse axial yield the elastic slope is 800, the active tangent 160 and the measured centered derivative 480. The other 3,074 tangent differences were below 5 × 10⁻⁸.

**Y shear differs.** The measured native section retained an elastic Y shear and zero plastic shear even after crossing its programmed threshold. In 48 independent probes with zero initial state, vary axial threshold over 0.02, 2 and 8 N, Y threshold over 0.4 and 0.8 N, Z threshold over 0.1 and 2 N and pure Y shear over 0.015, 0.025, 0.055 and 0.25. With zero hardening the native force reached 10 N at 0.25 strain for every threshold combination. PhysJS applies the specified Y yield law. The largest Y force difference in the 616 cyclic samples was 1.752 N. This observation is specific to the tested implementation.

### Direct element measurements

Use a two-node `ChElementBeamIGA` with order one, knots (0,0,1,1), `SetIntegrationPoints(1,1)`, both hardening laws active, X-aligned initial geometry and zero velocities. At each of lengths 1 and 0.5 m, prescribe the second node position and both scalar-first quaternions while holding the first node at the origin. Read `GetStrainE`, `GetStrainK`, `GetStressN`, `GetStressM` and `GetPlasticData` after `ComputeInternalForces`. Negate the native loads and rotate each end moment into world axes. Call `EleDoIntegration` once per accepted state.

The [member samples](../../functions/tests/fixtures/chrono-beam-iga.csv) include a mixed path with a common rigid rotation vector (1.4, −0.9, 0.65) rad. Of the full 396 samples, 308 came from paths that kept Y shear below yield. Those strains and curvatures agreed within 2.03 × 10⁻¹⁵, resultants within 9.95 × 10⁻¹³ and material histories within 2.73 × 10⁻¹⁵. With `momentRule: average` all world end actions agreed within 9.86 × 10⁻¹³. The default variational rule had a peak end moment difference of 0.035884 N m or less under mixed rotation. The other two paths per length loaded Y shear past yield. Their peak resultant difference was 1.189 N or less.

### Implicit dynamics and reversal

Use a one-metre clamped cantilever with 1, 2 or 4 equal members. Choose `ChSystemSMC`, sparse LU, implicit Euler, maximum 35 iterations, relative tolerance 10⁻¹¹, absolute tolerance 10⁻¹³, zero damping and zero gravity. The tip receives 11 N along X, 0.085 N m about X, or both. Use 80 steps of 2 ms with multiplier +1 for steps 1–20, zero for 21–35, −1 for 36–55 and zero thereafter. The [one-member combined capture](../../functions/tests/fixtures/chrono-beam-dynamic.csv) records tip motion, root material history, root axial force and torque, and the native element mass diagonal entries for tip translation and twist. The PhysJS checks use Newton tolerances of 10⁻¹¹ and the variational moment rule.

The first unloaded step illustrates the difference between updates. At step 20 in the combined case, the displacement was 0.01418583382 m and velocity 0.5416779375 m/s. A material update at the next converged position would give a signed plastic strain of 0.00415912. Updating at the old-velocity prediction gives 0.00421535, matching the measured native state. An independent scalar check for either axial motion or twist uses the one-metre equation

```text
(m/h²) [u_next − (u + h v)] + σ(u_next) = applied load
v_next = (u_next − u) / h.
```

Use m = 0.5 kg for translation or 0.001875 kg m² for twist, and h = 0.002 s. Solve the two linear branches using the corresponding tangent, updating history at the velocity prediction first for the predictor option. The scalar predictor results reproduce the native combined path within 5.51 × 10⁻¹⁴ m and 9.27 × 10⁻¹⁵ rad.

The comparison below measures peak absolute differences over the three full paths at each mesh size. Both dense and sparse solvers gave these bounds.

| Members | Default displacement (m) | Default twist (rad) | Predictor displacement (m) | Predictor twist (rad) |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1.79 × 10⁻⁴ | 4.76 × 10⁻⁴ | 5.49 × 10⁻¹⁴ | 7.27 × 10⁻¹³ |
| 2 | 2.50 × 10⁻⁴ | 4.88 × 10⁻⁴ | 9.58 × 10⁻⁷ | 3.21 × 10⁻⁷ |
| 4 | 3.82 × 10⁻⁴ | 1.09 × 10⁻³ | 9.22 × 10⁻⁶ | 8.65 × 10⁻⁶ |

For four members, predictor-mode peak differences were below 0.000185 m/s, 0.000319 rad/s, 0.00337 N and 9.15 × 10⁻⁶ N m. The extra excursion explains the one-member result closely. The larger meshes still differ from the native solver. PhysJS keeps Newton iterates out of the accepted material path.

## Limits

The two-node formulation uses order-one reduced integration. Use two positive transverse shear rigidities with the default diagonal section, or supply a [full rigidity matrix](COUPLED_COSSERAT.md). Use `up` to orient the local axes. A taper specified by endpoint matrices is sampled at the midpoint. Independent mass offsets and centroidal inertia properties use the usual lumped spatial inertia. The native controls use centered inertia. Use [fiber sections](FIBER_BEAMS.md) to resolve axial yield and bending from local stress histories. Nonlinear tabulated hardening, damage and a smooth generalized yield surface are outside this model. A single material point may smear a plastic hinge. Refine the mesh and the loading path before using peak or residual values.
