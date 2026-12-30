# Higher-order Cosserat beams

Use a B-spline when a beam starts curved, its directors vary along the member or you need several independent yielding sections within a smooth displacement field. The same control net works with dense and sparse [spatial beams](SPATIAL_BEAMS.md), load ramps, implicit dynamics, [material damping](BEAM_DAMPING.md), [adaptive stepping](ADAPTIVE_SPATIAL.md) and [checkpoints](COSSERAT_BEAMS.md).

Use [beam wrenches](BEAM_WRENCHES.md) for a moving thrust point, an eccentric force or distributed loads with section rotation inside Newton iterations.

Use [sliding supports](BEAM_SLIDERS.md) for a prescribed eyelet that follows the current spline, including reaction loads and restart.

Run `bun run build` and `bun examples/beam-spline.ts`. The [example](../../examples/beam-spline.ts) applies a 0.26 N point force at 70% of a one-metre beam and removes it. The free tip deflects 52.23 mm, then retains 23.33 mm of deflection. The material dissipates 0.00309049 J. The control points carry the load even though the loaded point lies between them.

## Defining a control net

This version 1 YAML input defines the same unloaded beam as the example. Pass it to `loadContinuum(text,'yaml')`. JSON accepts the same fields. Change the type to `spatial-beam` for a dense model.

```yaml
version: 1
type: sparse-spatial-beam
options:
  nodes:
    - position: [0, 0, 0]
      fixed: [true, true, true, true, true, true]
    - position: [0.13333333333333333, 0, 0]
    - position: [0.4666666666666666, 0, 0]
    - position: [0.8, 0, 0]
    - position: [1, 0, 0]
  elements:
    - nodes: [0, 1, 2, 3, 4]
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
        spline:
          degree: 3
          knots: [0, 0, 0, 0, 0.4, 1, 1, 1, 1]
        plasticity:
          yield: [8, 0.8, 0.72, 0.048, 0.05, 0.12]
          hardening: [160, 4.4, 2.88, 0.168, 0.17, 0.3]
```

- Put all control node indices in order in one member. Each has three Cartesian displacement and three world rotation degrees of freedom. Clamped endpoints interpolate the first and last controls. Interior controls generally lie off the beam. A restraint on one of them holds that generalized coordinate.
- `cosserat.spline.degree` accepts 2, 3 or 4. A net with n distinct controls needs n ≥ p+1 and n+p+1 knots for degree p. Omit `knots` for open uniform knots on [0,1]. Otherwise give a finite nondecreasing sequence, with each endpoint repeated p+1 times and internal multiplicities up to p. Multiplicity m gives C^(p−m) continuity of the centerline. For a straight beam parameterized at constant speed, place control i at the mean of knots i+1 through i+p, scaled into its physical range.
- The chord between the first and last controls defines X. Project `up` onto its transverse plane for Y and complete a right-handed frame. For a curved or pretwisted beam provide `spline.referenceRotations`, one scalar-first unit quaternion per control. Each rotates that common triad in world coordinates. Omission keeps all reference directors parallel. Tangents and directors are independent. The reference axial, shear, twist and bending measures are subtracted at each sample so the initial state is stress-free.
- `spline.integration` defaults to `reduced` with p Gauss points per nonempty knot span. Use `full` for p+1. Both integrate all strain modes at the same stations. More points can improve geometric accuracy but can also increase shear locking on slender beams.
- `spline.massRule` defaults to `integrated`. Control i receives the quadrature sum of Nᵢ times the line mass or rotary inertia in its own reference axes. The optional `equal` rule assigns each of the p+1 active controls an equal share of every span, as in the native lumped model. Select [consistent mass](SPLINE_INERTIA.md) to retain the off-diagonal blocks. All three options support mass offsets, products of inertia and independent mass axes. The beam-level tapered `massLumping` option has no effect on splines.

## Spans, sections and point loads

Construction expands each spline into one model element per nonempty span, in increasing knot order. For the cubic example the two supports are controls 0 through 3 and 1 through 4. Ordinary two-node elements can coexist with these spans. The index for all queries addresses `model.elements` after expansion. Each `element.spline` records its original `member` index, knot `interval` and integration `stations`.

- `spatialBeamSplineFrame(model, span, t)` samples any local coordinate t from 0 to 1, including endpoints on a plastic span. It returns position, director axes, basis values, shape derivatives with respect to reference arc length, the reference Jacobian ds/dt and current derivative dr/ds. The coordinate is linear in knot parameter. On a curve it need not be linear in distance.
- `spatialBeamSplineLoad(model, span, t, [Fx,Fy,Fz,Mx,My,Mz])` projects a world wrench on the centerline to a flat array of six loads per active control in element order. Add them to `model.load` at the corresponding node indices. A force uses Nᵢ. By default a couple uses the derivative of the interpolated orientation, so its virtual work equals the sum of the control works. Both mappings conserve the total wrench. The function samples the current pose and leaves the model untouched. The solver treats any supplied control loads as fixed world loads. A projected interior couple can change as the beam rotates. Update it between increments if needed. For a force per reference metre multiply by the quadrature weight including ds/dt.
- `spatialBeamSection(model, span, t)` gives strain, curvature, section resultants, directors and material state. The displacement and principal rotation relative to the reference at t are expressed in the current section axes. For a plastic span, query only actual station coordinates. Interpolating a signed history across a yield front could create a fictitious stress. The geometry query remains available everywhere.
- In `spatialBeamResponse` and `sparseSpatialBeamResponse`, read `elements[span].stations` in increasing t. Each entry includes the integration weight in metres, world position, directors and a complete `cosserat` section response. The element's scalar strain, axial force and torsion moment are reference-length means. Twist is the integral of the material twist rate. `axes` is the midpoint frame, `localRotations` contains the logarithmic control increments and `endActions` contains all six world actions per active control.
- A plastic station owns six signed and six accumulated [resultant history values](COSSERAT_BEAMS.md) or one signed and one accumulated value per [axial fiber](FIBER_BEAMS.md). State transfer checks the same geometry, quadrature and material. Dense and sparse checkpoints transfer in both directions. A failed Newton solve or rejected adaptive trial leaves all accepted histories unchanged. Remeshing requires a separate material transfer.

## Interpolation and virtual work

The centerline uses the B-spline basis Nᵢ. Reference arc length comes from the norm of the initial spline derivative. At every station the material measures are the current local tangent and body curvature less their respective initial values. The default `rotationRule` is `cumulative`. Starting with the first active director frame, multiply successive increments exp(Bⱼ aⱼ), where aⱼ is the principal rotation from control j−1 to j and Bⱼ is the sum of all active basis values from j onward. Transport the curvature through the inverse of each increment and add (dBⱼ/ds) aⱼ. At a simple knot the departing rotation factor reaches its full value and the new factor starts at identity. The orientation stays continuous across spans even under mixed finite rotations.

The default `cosserat.momentRule` is `variational`. The derivative of each section strain times its stress gives the generalized forces. Second derivatives include geometric stiffness. The material tangent comes from the local return mapping. Spatial moments include the correction from left rotation increments. The sparse path assembles only local control couplings. Each dense element block has 6(p+1) rows and columns.

For comparisons with Project Chrono 10, set `spline.rotationRule` to `span-log`, `spline.massRule` to `equal` and `cosserat.momentRule` to `average`. The span frame uses the weighted average of rotations relative to the first active control. Curvature uses the basis derivatives times the logarithms from that frame to each control. A new first control at a knot can introduce a small director jump for noncommuting rotations. The average rule distributes moments from the shear force by basis weight and section moments by basis derivative. It also projects external couples with basis weights. This convention conserves total moment, but mixed rotations can give a different virtual work from the derivative of the stored energy.

## Numerical checks

### Pure bending

For the elastic section above, apply 1.3 N m about Z at the tip of a one-metre straight cantilever. Use uniform knots, Greville control positions, reduced quadrature, three load steps and absolute and relative tolerances 10⁻¹⁰. The exact angle is θ = ML/EI = 0.65 rad. The tip is at (sin θ, 1−cos θ, 0)/θ metres. The following values are Euclidean tip errors in metres with default interpolation and sparse assembly.

| Degree | One span | Two spans | Four spans |
| --- | ---: | ---: | ---: |
| 2 | 4.115e−5 | 1.671e−5 | 2.598e−7 |
| 3 | 3.729e−8 | 2.386e−6 | 3.980e−8 |
| 4 | 1.787e−11 | 6.536e−8 | 1.273e−9 |

For a single span the reduced rule can satisfy zero axial and shear strains exactly at the integration points under this loading. Its small endpoint error does not imply monotonic convergence. The two-to-four span refinement reduces errors at each degree. The maximum absolute error in the reaction moment over these nine solves was 4.36e−11 N m.

### Project Chrono 10.0.0

An external C++ client used `ChElementBeamIGA`, `ChElasticityCosseratSimple`, `ChInertiaCosseratSimple` and `ChPlasticityCosseratLumped`. Use the material above with shear factors 0.125 and 0.075. Add kinematic slopes [40, 2.8, 2.16, 0.096, 0.04, 0.12] in the same channel order. Use each consecutive support of p+1 nodes and its 2p+2 local knots with `SetNodesGenericOrder`. Set both integration counts to the number of Gauss stations. The captures used 22 imposed states per case, including reversal, with controls initially on the straight line or on a curved net.

| Case | Degree | Interior knots | Stations per span | Initial geometry |
| --- | ---: | --- | ---: | --- |
| 0 | 2 | none | 2 | Straight |
| 1 | 3 | 0.27, 0.71 | 3 | Straight |
| 2 | 4 | 0.43 | 5 | Straight |
| 3 | 3 | 0.27, 0.71 | 4 | Curved |
| 4 | 2 | 0.52, 0.52 | 2 | Curved |
| 5 | 3 | none | 4 | Straight |
| 6 | 3 | 0.27, 0.71 | 3 | Straight with low Y threshold |

The [control](../../functions/tests/fixtures/chrono-spline-net.csv) and [station](../../functions/tests/fixtures/chrono-spline-stations.csv) fixtures contain the first six states of cases 3, 4 and 6. Step zero gives the reference positions and absolute quaternions. For each following step prescribe the position and orientation, read `ComputeInternalForces`, station data and plastic histories, then call `EleDoIntegration` once per element. Negate native internal forces, rotate moments into world axes and assemble. Native Gauss order runs from right to left.

- **Cases 0–5** raised the Y threshold to 100,000 N with zero isotropic slope to isolate the other five yielding modes. Using the native conventions above, maximum absolute differences over 902 stations were 9.55e−15 for strains and curvatures, 1.18e−12 for resultants and 8.33e−15 for history. Across 660 control records, peak errors were 9.37e−13 N in force, 1.86e−14 N m in moment and 1.67e−16 kg in mass. With default interpolation and integrated inertia, the respective control differences were 0.00723 N, 0.05513 N m and 0.00715 kg.
- **Case 6** used the original 0.8 N Y-shear threshold. Native Y shear stayed elastic above that threshold. PhysJS applied the specified return mapping. This produced a peak difference of 5.799 N in Y shear and 5.037 N in the assembled forces over 198 stations and 132 control records. The physical yield rule is unchanged.
- **Point loads** used `EvaluateSectionPoint` and `ComputeNF` at step 3 for t = 0, 0.27, 0.5, 0.83 and 1, with input components [1.2, −2.3, 3.4, −0.4, 0.5, 0.6]. Use η = 2t−1 and double the native Jacobian. The [load fixture](../../functions/tests/fixtures/chrono-spline-load.csv) covers cases 3, 4 and 6. Across all 295 records, position and Jacobian differences stayed below 5.56e−16 m. The average rule matched native shape-weighted wrenches within 2.73e−15. Default work-conjugate couples differed by up to 0.03288 N m.
- **Dynamics** used `ChSystemSMC` with implicit Euler, sparse LU, no gravity, no damping and 40 steps of 4 ms. Use straight degree 2 and 3 beams with one span or knots 0.27 and 0.71 and p stations per span. Apply simultaneous tip force 11 N along X and torque 0.085 N m about X through step 10, release through step 16, reverse through step 30 and release through step 40. The [trajectory fixture](../../functions/tests/fixtures/chrono-spline-dynamic.csv) includes two of the eight runs. The native interpolation, moment and mass conventions gave peak errors below 6.25e−16 m or rad on the 160 elastic states. Across the 160 plastic states the default converged-only history differed by up to 0.001780 m and 0.006255 rad. The optional `cosserat.historyRule` of `velocity-predictor` reduced those differences to 3.94e−5 m and 2.25e−5 rad. Plastic excursions during the native implicit iterations are not reproduced exactly.

## Limits

The model accepts open polynomial splines of degrees 2 through 4, with a nonzero overall chord and nonvanishing tangent. It checks tangent collapse throughout each span. It uses principal logarithms, so refine the net or load path near a relative half turn. Use [coupled section matrices](COUPLED_COSSERAT.md) for signed elastic coupling or a stiffness taper linear in knot coordinate. Use [triangulated sections](FIBER_BEAMS.md) for progressive axial yielding. Rational weights, periodic closure and varying inertia are outside this formulation. Check the sensitivity of slender or localized plastic response to both quadrature and refinement.
