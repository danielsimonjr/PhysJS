# Sliding and friction after shell delamination

Add `sliding` to a [cohesive interface](COHESIVE_SHELLS.md) to let a failed upper ply slide over the current lower surface, contact another panel and leave a free edge. The material points switch independently at complete damage. By default an interface without this option retains its paired compression law. For automatic two-sided contact after full release, use [shell self-contact](SHELL_CONTACT.md) with optional [friction and damping](SHELL_FRICTION.md). Both `spatial-shell` and `sparse-spatial-shell` use the same version 1 JSON and YAML inputs.

## Try a release and a moving brake

Run `bun run build` followed by `bun examples/shell-sliding.ts`. The [driver](../../examples/shell-sliding.ts) uses two specimens.

- In the [YAML example](../../examples/shell-sliding.yaml) lift the upper panel by 25 mm to break the bond, close to 4 mm compression and slide across a neighboring support. With four prescribed increments per target, the measured actuator forces are below. Negative z means a downward push.
- The [JSON brake](../../examples/sliding-brake.json) starts fully damaged. Guide a 4 kg panel along x at an initial 0.5 m/s with the same compression. Under a shear force of 20 N it slows by 0.05 m/s per 10 ms step. At 50 ms its speed is 0.25 m/s, travel is 17.5 mm and cumulative friction loss is 0.31 J. The recoverable tangential spring stores another 0.02 J.

| Horizontal travel (m) | Active points on original panel | Active points on neighbor | x reaction (N) | z reaction (N) |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 4 | 0 | 0 | −80 |
| 0.001 | 4 | 0 | 10 | −80 |
| 0.010 | 4 | 0 | 20 | −80 |
| 0.5 | 2 | 2 | 20 | −80 |
| 1 | 0 | 4 | 20 | −80 |
| 1.5 | 0 | 2 | 10 | −40 |
| 2 | 0 | 0 | 0 | 0 |

## Interface options

```yaml
interfaces:
  - lower: 0
    upper: 1
    normalStiffness: 20000
    shearStiffness: 10000
    strength: 100
    fractureEnergy: 1
    sliding: { friction: 0.25, memory: elastic, neighbors: [2] }
```

`friction` is a nonnegative Coulomb coefficient. Set it to zero for smooth contact. The normal and tangential penalty stiffnesses Kₙ and Kₜ come from the interface, in Pa/m. Set `initialDamage: 1` to start unbonded. Otherwise the original mixed-mode law applies up to local failure. The increment that completes failure starts with zero tangential contact traction. The peak opening history stops advancing once that point releases.

`neighbors` lists additional lower panels by index. The original lower panel is already included. Use adjacent, consistently oriented faces on a single support surface. Upper and lower nodes can both move. Previously matching points can separate indefinitely. Compression resumes wherever the upper point has a valid projection onto the listed surface. An unprojected point outside the patch generates no force.

- The default `memory: elastic` retains recoverable tangential displacement between accepted increments. Reversing direction unloads the spring before shear changes sign. On opening or leaving the patch its stored energy enters the friction loss and the spring is cleared. Linear estimates of gap closure and edge entry exclude the portion of a step spent approaching the surface.
- `memory: one-step` uses only the current increment, including the full tangential approach displacement. It reproduces the uncoupled tangential spring term of Chrono 10 SMC OneStep with zero dashpot coefficients and a negligible slip threshold. The tangential work goes into loss each step. Holding position gives zero shear on the next evaluation. This law depends on step size. Use fixed load or time increments. Adaptive stepping rejects one-step memory because step doubling changes the friction law itself.

Use `solveSpatialShell`, `stepSpatialShell` or their sparse counterparts for equilibrium or backward Euler. [Adaptive backward Euler](CONTINUUM.md#adaptive-implicit-dynamics) with elastic memory controls recoverable slip using `separationTolerance` and cumulative friction loss divided by fracture energy using `damageTolerance`. Contact, cohesive, support and pressure history advance only on accepted steps. Failure rolls the entire call back.

## Inspecting the contact

Read `spatialShellResponse(s, u, q)` or `sparseSpatialShellResponse(s, u, q)` for a trial displacement and quaternion field starting at the committed pose. Each released point in `interfaces[i].points` exposes `sliding` with the projected `panel`, natural `coordinates`, `state` and cumulative `frictionDissipation` in J/m². States are `outside`, `open`, `smooth`, `stick` and `slip`. An outside point has a null panel and zero normal and gap. On the patch the reported gap is the vector from the projection to the upper point. The reported `slip` is tangential traction divided by Kₜ.

`traction` is the internal resisting vector per reference area on the upper side. Its negative is the physical force density on that side. Multiply by `area` before summing points. `dissipated` includes fracture and friction. The flat `slidingHistory` buffer contains four entries per interface point when any sliding law is active. These are the world xyz components of recoverable slip in m and cumulative friction loss in J/m².

A response at the committed pose evaluates a zero displacement increment. In one-step mode this gives zero tangential traction. Use the converged `reaction` for the last step at a restrained support, or evaluate the solved pose against a copy of the previous state.

## Geometry, work and tangent

The four upper Gauss points carry the interface reference area. Each point p includes the rotated half-thickness offset. Project it onto a lower top face q(r,s) by solving qᵣ · (p − q) = qₛ · (p − q) = 0. The face is bilinear in its four moving, offset corners. The normal n is the normalized cross product qᵣ × qₛ. Accept interior or boundary minima on a face with compatible orientation. Among candidates choose the smallest absolute normal distance. The signed gap g = n · (p − q) is negative in compression.

The pressure is P = Kₙ max(−g,0). To measure incremental slip, evaluate the current lower material coordinates on the previous face and subtract the previous upper point. Project into that face's old tangent plane, add the previous elastic slip and rotate into the current plane using an orthonormal basis aligned with qᵣ. This removes common rigid rotation. Project the resulting tangential displacement onto the disk of radius μP/Kₜ. For returned displacement e, the internal traction is f = −P n + Kₜ e. Elastic memory stores Kₜ |e|² / 2 per area. Friction work during sliding uses the returned shear magnitude times the rejected tangential distance.

Both sides apply the force at p. With lower interpolation weights Nᵢ the contact virtual work per area is f · (δp − Σ Nᵢ δxᵢ − g δn). The last term transports the opposite action from q to p through the penetration depth. Omitting it leaves a friction couple. Each offset force also contributes its director moment to the nodal equations. The Newton matrix differentiates the projection by its implicit two-variable system, then the frame, return map, offset moments and redistribution of lower forces by forward differentiation. This tangent is generally nonsymmetric. A contact-enabled solve uses residual backtracking, with sparse LU on the sparse path.

The [analytical tests](../../functions/tests/shell-sliding.test.ts) check near-zero total force and moment, frictional work, free equilibrium, moving supports, reversal, rigid rotation, seam passage, rollback and load transfer between two unconstrained sliders. They compare 6,912 tangent entries against central differences in smooth contact, sticking and sliding. The largest absolute entry discrepancy was below 1.8 × 10⁻⁷ in SI units. Entries have differing units because translations and rotations share the matrix.

## Independent Chrono 10.0.0 measurements

Run `cd functions && bun test tests/shell-sliding*.test.ts`. The [reference replay](../../functions/tests/shell-sliding-chrono.test.ts) needs only numerical data. An isolated Linux C++ run used four 1 kg `ChNodeFEAxyz` nodes in [ChContactSurfaceNodeCloud](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChContactSurfaceNodeCloud.h), each with a 12.5 mm collision sphere. Place them at the four Gauss stations of a 1 m square centered over a fixed 1 × 1 × 0.1 m box with its top at z = 0.

Use `ChSystemSMC` with one thread, Bullet, default collision envelope 0, margin 0.1 mm, gravity zero, Hooke, OneStep, `UseMaterialProperties(false)`, explicit nonstiff contact evaluation, friction 0.25 and slip threshold 10⁻¹⁰ m/s. Both materials have Kₙ = 5000 N/m and Kₜ = 2500 N/m per node, one quarter of the area stiffnesses in the PhysJS model. Damping and adhesion are zero. Use sparse LU, `EULER_IMPLICIT_LINEARIZED` and 1 ms steps.

**Patch forces.** The [72 states](../../functions/tests/fixtures/chrono-shell-sliding.csv) vary square center, initial vertical gap and velocity. The first two displacement columns after the gap give initial velocity times the step. Capture the first box force and torque at the center of mass and the summed loss of nodal momentum divided by the time step. These independent force readings agree within 4.8 × 10⁻¹³ N. Dense and sparse PhysJS assemblies reproduced every active count (4, 2, 1 or 0) with maximum force difference 8.06 × 10⁻⁵ N. The largest raw moment difference was 0.064001 N m. Chrono applied the box reaction at its top surface. After adding (0, 0, g) × F to refer that measurement to the same point p, the maximum moment difference was 2.33 × 10⁻⁵ N m.

**Sliding motion.** Apply −20 N vertically to each native node at 4 mm penetration. Give all nodes the same initial x speed. Capture the [mean motion and box force](../../functions/tests/fixtures/chrono-shell-sliding-motion.csv) after steps 1, 2, 5, 10, 20, 50 and 100. PhysJS uses a 0.1 m thick shell, E = 100 kPa, ν = 0.25, density 40 kg/m³ and free x and z translations at each upper corner, with the same force per node. The following values bound the maximum component differences across both PhysJS assembly paths.

| Initial speed (m/s) | Mean x (m) | Mean speed (m/s) | Mean vertical gap (m) | x force (N) | z force (N) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 0.5 | 1.34 × 10⁻⁵ | 2.44 × 10⁻⁴ | 4.7 × 10⁻⁹ | 0.0126 | 5.8 × 10⁻⁵ |
| 2.25 | 1.47 × 10⁻⁵ | 5.52 × 10⁻⁴ | 4.1 × 10⁻⁹ | 0.0387 | 6.7 × 10⁻⁵ |
| 3 | 2.81 × 10⁻⁴ | 0.0173 | 2.90 × 10⁻⁴ | 2.74 | 19.51 |

Under full support the PhysJS velocity satisfies 4 (v₁ − v₀) / h = −min(20, 10000 h v₁) in SI units. Chrono's nonstiff contact uses the previous speed and gap. At 3 m/s the leading pair leaves the support before 100 ms. The native nodes move independently while the shell transfers load between corners. The resulting force discrepancy limits this comparison to the contact law and fully supported motion. The reference contains no cohesive fracture model.

## Limits

This is one-sided point-to-face contact over explicitly selected panels. Four Gauss points per interface approximate contact area, so force changes in discrete increments at free edges. Refine the mesh and time step near release, changes of support or sharp folds. A local Newton projection from the face center can miss minima on highly warped faces. Back faces, unresolved projections and edge-only contacts are excluded. Elastic shear transport across a sharp normal discontinuity is approximate. A step can miss entry and exit within the same interval. The sliding law omits continuous collision detection, global self-contact search, impact restitution, rolling resistance and finite-thickness edge collision. Compression permits penetration, so choose stiffness and step size together.
