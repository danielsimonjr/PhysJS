# Moving and distributed beam loads

A `SpatialBeamWrench` applies a force and couple on a [two-node Cosserat member](COSSERAT_BEAMS.md) or [B-spline beam](BEAM_SPLINES.md). The solver evaluates each application point at the current Newton pose. An offset follows the material section. A follower load also turns the force and couple with that section. Use this for equipment carried along a member, thrust from a mounted nozzle, or a load per reference metre over part of the span.

## Use

```ts
const wrenches: SpatialBeamWrench[] = [
  {
    member: 0,
    at: 0.2,
    frame: 'section',
    offset: [0, 0.06, 0.05],
    wrench: [0, -0.2, 0.05, 0.01, 0, 0],
  },
  { member: 0, interval: [0.15, 0.85], wrench: [0, -0.07, 0, 0, 0, 0] },
]
const beam = createSpatialBeam({ nodes, elements, wrenches })
solveSpatialBeam(beam, { steps: 3 })
setSpatialBeamWrench(beam, 0, [0, -0.2, 0.05, 0.01, 0, 0], 0.83)
stepSpatialBeam(beam, 0.024, { steps: 8 })
const outlet = spatialBeamWrench(beam, 0, 'accepted')
```

Run the [example](../../examples/beam-wrench.ts) with `bun examples/beam-wrench.ts` after building. It transfers a pending load change from a dense beam to a sparse beam through a checkpoint.

- `member` indexes the original `options.elements` array. On a spline this selects the whole member, even when it expands into multiple spans.
- Use exactly one of `at` and `interval`. A point coordinate ranges from 0 to 1. An interval must have increasing endpoints within that range. These coordinates are linear in normalized knot parameter, which can differ from arc length. At an interior knot a point selects the span on the right. The final endpoint belongs to the last span.
- `wrench` is [Fx, Fy, Fz, Mx, My, Mz]. Point loads use N and N m. Line loads use N/m and N m/m of **reference** arc length. The optional `frame` is `world` by default or `section` for follower components.
- `offset` is a three-component vector in local section metres, even for a world load. A world force through a rotating arm therefore changes the effective moment about the centerline. The supplied couple acts about the application point.
- `setSpatialBeamWrench` updates the six components. Its optional fourth argument sets the next point coordinate. A line interval is fixed. Static increments ramp the components from their previously accepted values, initially zero. Dynamic solves apply the new components throughout the requested interval. Both interpolate point motion between the accepted coordinate and the target at each substep. Adaptive stepping evaluates the path at the actual stage times.
- `spatialBeamWrench` returns the target by default. Pass `'accepted'` for the last successful load and position. Each station includes its world position, axes, weight and weighted world force and couple. A line station contributes its integration length times the local load density. The returned `nodal` array has six world components per model node. The resultant `force` and `moment` refer to these nodal actions about the world origin. The beam applies these loads automatically.
- Use the same descriptors in version 1 JSON or YAML. Beam checkpoints retain pending and accepted magnitudes and positions. Restore checks the member, frame, offset, interval and convention. A failed solve or rejected adaptive trial preserves the accepted values and keeps the pending change available.

## Mechanics

For reference coordinate t let r be the interpolated centerline, R the orthonormal section frame and a the supplied local offset. The load acts at x = r + c with c = R a. Write F and M for the world force and couple at x. For each control, Nᵢ denotes its translation shape and Jᵢ maps its world rotation increment into the virtual section rotation. The variation of x contains both the centerline variation and the rotation of c.

```text
δx = Σ Nᵢ δuᵢ + (Σ Jᵢ δθᵢ) × c
δW = F · δx + M · Σ Jᵢ δθᵢ
fᵢ = Nᵢ F
mᵢ = Jᵢᵀ (M + c × F)
```

The default `variational` convention uses the same angular derivatives as consistent beam inertia. The two-node member uses linear centerline interpolation and geodesic orientation interpolation. On splines the rotation rule of the member determines Jᵢ. The projection preserves virtual work, force and total moment independently of the internal section moment rule.

For a section rotation increment ψ, a follower force changes by ψ × F, and the effective couple L = M + c × F changes by ψ × L. For world components only the arm contributes, giving δL = (ψ × c) × F. The tangent also includes the derivative of Jᵢᵀ. The solver uses a residual line search because follower loads can do nonconservative work. Dense and sparse paths assemble the same span-local blocks.

Each distributed interval is split at the original knots and integrated using degree plus one Gauss points per intersected span. Curved geometry, section rotation and load variation can make the integrand nonpolynomial. Check convergence by refining the beam and stepping the moving load more finely. Moving the application coordinate drives an external load. It adds no mass, travel resistance or actuator dynamics.

## Native compatibility

Select `convention: 'chrono-10'` on a spline wrench to reproduce the measured Project Chrono 10.0.0 loader and assembly conventions. This independently controls external loading. It does not change the constitutive or inertia rule of the beam.

1. The distributed loader uses one midpoint per span. The rotating frame uses the normalized weighted quaternion sum observed in `ChElementBeamIGA::EvaluateSectionFrame`. Avoid opposite quaternion signs in this mode.
2. Native generalized torque components are shape-weighted and passed to each node in that node's body axes. Consequently the applied world couple can differ from the user-specified world vector. The default variational projection avoids this discrepancy.
3. In the native load container, only active controls advance the cursor into the local projected vector. A fully fixed leading control can therefore shift forces onto other controls. The native mode reproduces this behavior for an exact comparison. It can change the total applied load. Use the default convention for a physical load transfer.

The `projected` field shows all nominal control loads before active-block mapping, in world axes. The `nodal` field shows what the solver receives. In the first clamped quadratic observation, a moving point at parameter 0.1733333333 applies 1.8 N along X. The first three nominal X components were 0.41472, 1.14192 and 0.24336 N. Chrono's `ChLoadContainer::IntLoadResidual_F` gave 0, 0.41472 and 1.14192 N instead. On the free assembly nominal and assembled loads matched exactly. The public tests check both cases.

## Project Chrono 10.0.0 comparisons

The [public fixture](../../functions/tests/fixtures/chrono-beam-wrench.csv) retains 128 steps, including motion of a follower load across both interior knot boundaries. The full native run includes both free and clamped first controls, 768 steps and 4,128 control observations.

To reproduce the model, use a straight one-metre `ChElementBeamIGA` assembly on X with three equal spans, degrees two and three, Greville controls, identity orientations, clamped open knots and degree-many Gauss stations. Use `ChElasticityCosseratSimple` with Iy = 0.001 m⁴, Iz = 0.002 m⁴, J = 0.003 m⁴, G = 400 Pa, E = 1000 Pa, area = 0.8 m², shear factors 0.125 and 0.075 and `ChInertiaCosseratSimple` at 1.25 kg/m³. Start at rest. Use sparse LU, one thread, no gravity or damping and implicit Euler with 20 maximum iterations and absolute tolerances 1e−13. On the PhysJS side use `rotaryRule: 'chrono-10'`, `momentRule: 'average'`, equal mass lumping and span-log rotations. Keep these material and inertia choices fixed while varying only the external wrench convention.

- The point uses `ChLoadBeamWrench` at global parameter 0.14 + 0.8 t / 0.096 with t in seconds. Activate the current span and use local coordinate U = 2 (3 parameter − span index) − 1. The line uses `ChLoadBeamWrenchDistributed` on every span.
- Use components F = (1.8, 1.4, −1.9) alone, then F with M = (0.24, −0.12, 0.08), in world axes. These are N and N m at a point, or the corresponding densities per metre on a line.
- Repeat the pair with a follower law. Two custom native loader subclasses use `EvaluateSectionFrame` to turn F and M + a × F with the section, where a = (0.04, 0.075, −0.03) m. These cases exercise an offset law supplied by the client through the native loader interface.
- Scale both vectors by 1 to 48 ms, 0 to 64 ms and −0.6 to 96 ms. Run at 4 ms and repeat the two quadratic follower cases at 2 ms. Record `ChLoader::Q` and the assembled residual of the load container separately. Rotate each rotational block into world axes using that node's quaternion before comparing.

The independent tests also check the work of a finite variation of the offset point and section directors, compare every angular column of the external tangent to central differences, and verify a two-node axial solution. Partial load intervals, initially curved splines and geodesic two-node sections have analytical or numerical verification only. The native controls use a straight reference, full line intervals, no plasticity and no contact.

### Measured projection and trajectory differences

The table aggregates peak absolute differences across both dense and sparse models using `convention: 'chrono-10'`. The angle is the shortest relative orientation between the two quaternions. The remaining columns use maximum absolute XYZ components. The forces and moments refer to **assembled** control actions in world axes.

| Supports | Native cases | Control observations | Position (m) | Angle (rad) | Force (N) | Moment (N m) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Free | Point and line force | 528 | 5.20e−13 | 7.03e−12 | 5.56e−16 | 0 |
| Clamped | Point and line force | 528 | 5.54e−13 | 9.52e−12 | 5.56e−16 | 0 |
| Free | Force with couple | 528 | 2.77e−13 | 5.62e−12 | 5.56e−16 | 2.38e−13 |
| Clamped | Force with couple | 528 | 3.80e−13 | 5.05e−12 | 5.56e−16 | 1.73e−13 |
| Free | Offset follower | 1,008 | 3.86e−13 | 9.57e−12 | 2.18e−12 | 5.24e−13 |
| Clamped | Offset follower | 1,008 | 2.73e−13 | 8.19e−12 | 4.74e−12 | 4.27e−13 |

Peak linear and angular velocity differences were below 1.97e−11 m/s and 1.64e−9 rad/s. The largest control rotation was 0.215 rad. Close agreement with the native projection does not imply balance of the requested station wrench. On free beams, body-axis assembly changed the net world moment by up to 0.0155 N m. On clamped beams, active-block indexing changed the applied force and moment by up to 0.883 N and 0.424 N m.

Repeating all cases with the default `variational` wrench rule kept the force and moment differences from the quadrature station sums below 4.45e−16 N and 4.45e−16 N m, including at fixed controls. The changed projection, rotation rule for the load and higher-order line integration changed positions relative to Chrono by up to 1.13 mm on free and 4.30 mm on clamped beams. Peak relative angles were 0.00570 rad and 0.0316 rad respectively. The curved partial-line test integrates 0.607784532624 m of a quadratic reference spline, with less than 1.1e−6 N error relative to the analytical arc-length integral.
