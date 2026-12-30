# Moving capsules on flexible shells

Add a `halfAxis` vector to a [sphere contact probe](SHELL_SPHERES.md) when a rod, pin or rounded tool can strike a panel along its length. A capsule has a finite cylindrical section and two hemispherical caps. Its side can touch a curved panel while both end caps are clear.

## Try an oblique impact

Build with `bun run build`, then run `bun examples/shell-capsule.ts 4`. The [driver](../../examples/shell-capsule.ts) reads the [YAML model](../../examples/shell-capsule.yaml) and launches a 250 g body at 1 m/s against a cantilever. The selected step is 0.5 ms divided by the argument, one of 1, 2, 4, 8 or 16. Each output line gives the time, center position, velocity, spin, force, active feature and free corner coordinates in SI units. Try 16 to resolve the small upward rebound.

```yaml
sphereContact:
  surface: triangles
  normalStiffness: 5000
  spheres:
    - node: 4
      radius: 0.025
      halfAxis: [0.08, 0.02, 0.06]
```

- `halfAxis` is the vector in metres from the center to the positive cap center, in the initial node frame. The two cap centers are at ±`halfAxis` relative to the node. Total end-to-end length is twice its norm plus two radii. Omit it for a sphere. A supplied vector must be finite, nonzero and have norm at least 10⁻¹² times the radius.
- For a massive capsule in the shell system set the center node's positive `mass` and scalar `inertia`. The example uses 0.002 kg m² of isotropic test inertia. A uniform capsule would generally have different axial and transverse inertias. Use a [World binding](SHELL_SPHERES.md#spherical-probes-on-world-bodies) with the body's own mass properties for that case. Give the probe a massless fully fixed node and use `stepCoupledShell`. The binding captures the node's frame at creation. Several probes may belong to one body. Overlapping probes add their forces independently.
- Dense and sparse spatial shells use the same version 1 JSON and YAML fields. Static and transient increments use the existing load and support controls. Adaptive stepping applies to the standalone shell. Coupled World stepping retains its fixed step and force iteration controls. Contact laws, exclusions, shared-edge selection, damping and shear memory follow the [sphere model](SHELL_SPHERES.md#geometry-and-constitutive-law).
- Read `shell.lastSphereContact.points` after a successful step. On each capsule point, `center` is the node position and `spine.position` is the centerline point selected for contact. `spine.parameter` lies between −1 and 1. The `spine.feature` is `cap`, `barrel` or `parallel`. The separate `feature` identifies the panel face, edge or corner. Force acts on the capsule. Its torque about the center is (spine position − center) × force plus `shear.sourceMoment` when friction is active. The World coupling already includes this torque and any offset to the rigid center of mass.

## Geometry, torque and sweep

Let c denote the current center and a the rotated half-axis. Minimize the distance from c + sa, −1 ≤ s ≤ 1, to the complete bilinear patch or the two contact triangles. Both endpoints are candidates. For a free s, project the panel onto the plane normal to a and find all interior stationary points, projected edge minima and vertices. Recover s by axial projection and retain only candidates within the finite segment. The best point on the infinite line alone can lie beyond an end cap.

At a unique barrel contact the solver differentiates both the panel coordinates and s. It eliminates the panel coordinates first, then solves the scalar equation for the sliding axial coordinate. The moment derivative includes changes in both the lever arm and the force. The tangential law evaluates the same material point at the previous pose using the current s. The normal dashpot uses the previous minimum distance. This separates sliding of the contact location from actual slip.

Parallel contact can have a whole interval of equally near points. The solver uses its midpoint when that point has the minimum distance. This gives a single centered force for full overlap on a plane. The tangent holds the selected axial coordinate fixed on this nonunique branch. Stiffness and torque can jump under small tilts or on feature switches. Reduce the increment if the active point changes repeatedly. The law uses a single resultant per eligible panel after seam filtering. It does not integrate a distributed pressure or represent a rigid body's other colliders.

The sweep follows linear center and corner paths plus the shortest spherical interpolation of the capsule orientation. A bound on relative travel adds ‖a‖ times the angle to the maximum relative corner travel. A separating-plane check accounts for the maximum deviation of the rotating spine from its chord. The solver bisects unresolved intervals and rejects excessive penetration, hidden strikes between clear endpoints, ambiguous half turns or inconclusive bounds. It rolls back the caller's entire attempted step. Large rotations of a body carrying an off-center probe still need short steps because the probe **center** follows a chord. A rejection requests smaller increments and supplies no impact time.

## Verification

[Analytical and numerical tests](../../functions/tests/shell-capsule.test.ts) compare 3,600 dense and sparse tangent entries to central differences, including sliding friction, end-cap torque, barrel contact at a corner or edge, and tangency to a curved patch. Tests also check rigid motion of stored shear, total force and moment, dynamic body reactions, failed coupling rollback, adaptive stepping and JSON/YAML.

- On z = 0.2(x − 0.5)(y − 0.5) m for a unit square, the center (0.48,0.52,0.044) m with half-axis (0.25,−0.25,0) m has both caps clear. Its barrel touches above (0.5,0.5,0) at s = 0.08. With 50 mm combined radius and K = 5000 N/m the upward force is 30 N. The physical x and y moments about the center are both −0.6 N m.
- A 100 mm half-axis rotates 90° about y at center height 140 mm. At either endpoint the lowest cap center is 69.29 mm above the panel. At mid-turn its height is 40 mm. The sweep rejects a single increment across this 10 mm overlap and a 16-step calculation records positive dissipation.

### Project Chrono 10.0.0

The [reference tests](../../functions/tests/shell-capsule-chrono.test.ts) use [154 native observations](../../functions/tests/fixtures/chrono-shell-capsule.csv) from a separate C++ capture. Use the [Reissner panel, material, Bullet and solver settings](SHELL_SPHERES.md#project-chrono-1000) from the sphere benchmark. The supported nodes have additional masses and isotropic inertias of 10⁹ in SI units. PhysJS fixes them. Chrono uses a ChBody of mass 0.25 kg and isotropic inertia 0.002 kg m² carrying a ChCollisionShapeCapsule of radius 0.025 m. Rotate the shape's local z axis onto (ax,ay,az) in the fixture and set its cylindrical height to twice that vector's length.

The first 64 one-step runs use a stationary body against the supported square. The fixture gives each initial center, half-axis and native system contact count. Compare the native first-step force and torque with the initial-configuration PhysJS response. The two agree on which 42 poses are in contact. Six parallel strikes across a shared diagonal produce two native contacts, each with the full normal law. PhysJS counts one. The maximum component difference per contact is 0.000199 N after dividing those six native resultants by two.

The 46 clear or nonparallel rows agree in torque within 0.000018 N m. The 18 parallel hits have nonunique application points. At center (0.68,0.58,0.042) m with half-axis (0.08,0,0) m, both give 40 N. Chrono reports −3.2 N m about y and PhysJS reports zero because it centers the force. The largest raw torque difference is 12.000003 N m at a duplicate diagonal contact. These differences matter for roller spin.

The remaining 90 rows measure a strike from (0.68,0.58,0.111) m along −z with no initial spin. Use the half-axis in the YAML above. Sample 0.5, 1, 1.5 and 2.5 ms, then every 2.5 ms through 30 ms. The table reports maximum absolute component differences over the 15 measurements per run. The last two rows use 30 additional external native observations and the public example at rates 8 and 16.

| Supports | Step (ms) | Center (mm) | Velocity (m/s) | Spin (rad/s) | Free corner (mm) |
| --- | ---: | ---: | ---: | ---: | ---: |
| All | 0.5 | 1.004 | 0.07622 | 0.76626 | — |
| All | 0.25 | 0.515 | 0.03959 | 0.39825 | — |
| All | 0.125 | 0.260 | 0.02017 | 0.20288 | — |
| x = 0 | 0.5 | 1.018 | 0.07465 | 0.75038 | 0.103 |
| x = 0 | 0.25 | 0.527 | 0.03907 | 0.39306 | 0.208 |
| x = 0 | 0.125 | 0.272 | 0.02023 | 0.20366 | 0.262 |
| x = 0 | 0.0625 | 0.141 | 0.01052 | 0.10603 | 0.290 |
| x = 0 | 0.03125 | 0.076 | 0.00560 | 0.05658 | 0.304 |

Backward Euler damping affects even the **sign** of the small vertical rebound on the cantilever. At 0.125 ms the final vertical velocity is −0.01153 m/s in PhysJS and +0.00870 m/s in Chrono. At 0.03125 ms it is +0.00304 and +0.00865 m/s respectively, with y spin 10.17524 and 10.23182 rad/s. Refinement reduces the trajectory and velocity differences. The corner difference grows slightly. The comparison leaves element inertia, structural formulation and time integration effects combined. It covers one frictionless mesh and one deliberately isotropic inertia.
