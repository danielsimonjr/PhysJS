# Two-sided contact between flexible shells

Use `selfContact` on a [spatial shell](SPATIAL_SHELLS.md) for contact on either side of a fold, between separate meshes in the same model, or after [delamination](COHESIVE_SHELLS.md). Both panels deform. A panel can move past a free edge, turn over and recontact the other side. Dense and sparse solvers support the same version 1 JSON and YAML options.

Use [sphere contact](SHELL_SPHERES.md) for a rigid indenter or a probe attached to a World body. Its sweep covers the entire target panel.

The default law is linear and frictionless. See [friction and impact damping](SHELL_FRICTION.md) for two-sided Coulomb friction, shear memory, normal and tangential damping and the nonlinear Hertz law.

## Try two cantilevers

Build with `bun run build`, then run `bun examples/shell-contact.ts`. The [input](../../examples/shell-contact.yaml) puts two square panels 2 mm apart, clamped along one edge. The [driver](../../examples/shell-contact.ts) applies 2 N downward at one free corner of the upper panel over six increments and then unloads. It sums the contact forces on the upper panel and checks them against the reaction at the lower clamp.

| Measured quantity | Loaded | Unloaded |
| --- | ---: | ---: |
| Upper corner displacement z (m) | −0.0778591 | within 10⁻¹⁸ of zero |
| Lower corner displacement z (m) | −0.0680309 | within 10⁻¹⁸ of zero |
| Upward force on upper panel (N) | 1.356831 | 0 |
| Lower clamp reaction z (N) | 1.356831 | within 10⁻¹⁸ of zero |
| Normal contact energy (J) | 0.000195186 | 0 |

These are coarse, one-element panels. Load transfer is concentrated near the applied force. The [tests](../../functions/tests/shell-contact.test.ts) compare dense and sparse displacements, check the sum of the support reactions and show how contact quadrature affects narrow patches.

## Configuration

Set `options.selfContact` in either `spatial-shell` or `sparse-spatial-shell`. Omit the option to retain previous behavior.

```yaml
selfContact:
  normalStiffness: 20000
  subdivisions: 2
  maxPenetrationFraction: 0.9
  exclude: []
```

- `normalStiffness` in the default law is the positive slope of normal pressure with respect to penetration in Pa/m. Choose it from the acceptable penetration at the expected pressure. Increasing stiffness raises the frequencies that a transient solve needs to resolve.
- `subdivisions` is an integer from 1 to 32. The default of 1 uses the four standard Gauss stations. A value of n applies a 2 × 2 Gauss rule on each of n × n subcells in the panel's natural coordinates, for both contact and sweep checks. It leaves the structural degrees of freedom and material integration unchanged.
- `maxPenetrationFraction` is strictly between zero and one and defaults to 0.9. It sets a rejection threshold on accepted increments. It does not clip the pressure law.
- `exclude` lists additional unordered pairs of zero-based element indices to ignore, for example `[[0, 7], [2, 5]]`. Pairs sharing any node are always skipped. Exclude nearby material neighbors if the panel spacing is small compared with the thickness.

For a [cohesive interface](COHESIVE_SHELLS.md), the original compression law applies while **any** of the four stations remains bonded. At full release the interface reports `detached: true`, its traction and recoverable energy vanish and it retains its fracture work. Automatic proximity takes over normal forces, unless the pair is excluded. The old paired gap is then diagnostic only. Exactly opposed directors give a zero mean normal. The stored peak stops advancing upon release. For example, on a 1 m² specimen at 4 mm compression, an intact interface of 40,000 Pa/m carries 160 N. After complete opening and reclosure the example contact stiffness gives 80 N and 0.16 J of recoverable energy. A change of geometry or stiffness at release can change stored compression energy. Avoid large simultaneous opening, shearing and closure increments.

For dry friction on a prescribed support use [interface sliding](SHELL_SLIDING.md). It releases individual stations and uses different geometry and tangential history. The loader rejects combining `sliding` and `selfContact` in the same model.

## Forces, energy and tangent for the default law

A sweep along the longest extent of the model compares axis-aligned panel boxes expanded by half the respective thicknesses. Each eligible pair is integrated in both directions, using half the source reference area per pass. This gives the correct area for full flat overlap without making the result depend on which panel is listed first. On a seam, a station takes the deepest hit and suppresses other targets sharing nodes with that target. It can still receive simultaneous hits from distinct sheets.

For source station p, minimize the distance to the current target midsurface q(u,v) = a + bu + cv + duv over [0,1]². The search includes all four boundary segments and corners. For each v, the interior minimizing u is a ratio of quadratics. The remaining stationarity equation after clearing denominators has degree at most five. The solver partitions that polynomial at its derivative roots and tests all admissible minima.

Let d = |p − q|, h be the sum of the two half thicknesses, g = d − h and A the half-weighted reference area. In compression the pressure is −Kₙg, the stored energy is KₙAg²/2 and the force on p is −KₙAg(p − q)/d. Tension gives zero force. The two forces lie on the same line. Each side distributes its force using its own shape weights, preserving total force and moment. The radius is independent of the nodal directors, so the normal penalty contributes only translational entries. The exact tangent on a smooth branch eliminates the free projection coordinates by a Schur complement, using two coordinates on a face, one on an edge and none on a corner. It changes branch at contact, feature and nearest-target switches.

Read `spatialShellResponse(s).selfContact` or `sparseSpatialShellResponse(s).selfContact` for the candidate pair count, stored energy in J and loaded `points`. The shell's `elastic` total already includes contact energy. Each point reports the following.

- `source`, `target`, `station`, target natural `coordinates` in [−1,1]² and `feature` (`face`, `edge` or `corner`). Stations are ordered by cell, first natural axis fastest, then Gauss points in corner order.
- `sourcePoint` and `targetPoint` on the current midsurfaces, `gap` in m, reference `area` in m², `pressure` in Pa and a target-to-source unit `normal`.
- `force` in N on the **source**. Use `sourceWeights` to reconstruct the nodal forces. Apply the opposite force with `targetWeights` to the target. The shell's `internal` vector uses the opposite residual sign.

A skew, warped target with simultaneous face, edge and corner hits gave net force and moment norms below 10⁻¹¹ in SI units. Central differences with a 1 μm translational perturbation gave maximum energy-gradient error 3.43 × 10⁻⁹ N and tangent error 1.83 × 10⁻⁷ across 1,152 entries. Rows include both forces and moments.

## Swept motion

Each converged time or load increment checks the straight path between its two nodal configurations. The broadphase uses boxes enclosing both endpoints. For each source station and moving target, any bilinear point's relative travel is bounded by the greatest relative corner travel T. Endpoint distances d₀ and d₁ therefore give the lower bound (d₀ + d₁ − T)/2 on the distance throughout the increment. A supporting plane can also certify clearance. The check bisects unresolved intervals, rejecting a step if the bound cannot be certified within 1,024 splits or depth 40.

The distance must stay at least h × (1 − `maxPenetrationFraction`). If both endpoints are clear, an intervening overlap deeper than 10⁻⁷h also rejects the increment. This catches a sampled strike even if the final configuration has already passed through the other sheet. The guard runs after convergence, before history commit. A failed solve rolls back the entire call. A direct response query evaluates only its supplied configuration.

For dynamics, `stepAdaptive(s, dt, options)` uses backward Euler and retries rejected steps with smaller intervals. SDIRK2 is unavailable for swept contact. In a 3 m/s closing test starting with 20 mm clearance, one 90 ms fixed step would exchange the panel ordering and is rejected. With relative tolerance 0.01, velocity tolerance 0.001 m/s and displacement tolerance 0.1 mm, both solvers resolve a rebound to 1.29848 m/s per panel. The initial speed per panel was 1.5 m/s. Backward Euler dissipates energy during contact, so refine the time step when rebound speed matters.

## Spatial resolution

Two 1 m squares with h = 0.1 m, midsurface distance z = 0.096 m and a strip overlap L = 0.125 m illustrate the role of quadrature. At the rounded edge the contact extends another a = √(h² − z²) = 0.028 m. Integrating the vertical pressure gives Kₙ[(h − z)L + z(h asinh(a/z) − a)] per metre of width. For Kₙ = 20,000 Pa/m the exact resultant is 11.474958 N.

| Subdivisions per axis | 1 | 2 | 4 | 8 | 16 | 32 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Vertical force (N) | 0 | 20 | 10 | 10.52066 | 11.91675 | 11.44474 |

The standard stations miss this strip. A finer rule resolves the rounded edge at a cost proportional to n² per candidate. Refine the structural mesh too when bending varies within the patch.

## Project Chrono 10.0.0 comparison

Run `cd functions && bun test tests/shell-contact.test.ts tests/shell-impact.test.ts`. The [replay](../../functions/tests/shell-impact.test.ts) reads [84 numerical samples](../../functions/tests/fixtures/chrono-shell-impact.csv) from an isolated Linux C++ client. The benchmark compares uniform normal contact between two moving FEA surfaces. The native nodes have no in-plane elements, so this measures the penalty law and time integration only.

- Create two `ChMesh` objects, each with four `ChNodeFEAxyz` masses in a [ChContactSurfaceNodeCloud](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChContactSurfaceNodeCloud.h). Put nodes at the Gauss locations (±0.5/√3, ±0.5/√3) on each 1 m square. The default point proxies generated zero mutual contacts. Replace each proxy's collision shape with a `ChCollisionShapeSphere` of radius 0.05 m, retaining the FEA contactable. The lower nodes each weigh 1 kg and the upper nodes each weigh 1 or 2 kg.
- Use one thread, zero gravity, `ChSystemSMC`, Bullet, zero collision envelope, margin 0.1 mm, `Hooke`, `UseMaterialProperties(false)`, `SetContactStiff(false)`, sparse LU and `EULER_IMPLICIT_LINEARIZED`. Set both materials to Kₙ = 5,000 N/m per node, zero tangential stiffness, friction and damping. Full support gives 20,000 N/m. The PhysJS unit squares use thickness 0.1 m, density 40 or 80 kg/m³ and a reversed upper corner order.
- For the first 12 samples, use upper nodes of 2 kg and rotate the assembly by 0, 0.6 or 1.8 radians about Y. Set the initial gap to −20, −8, −1 or +2 mm. From rest, reconstruct forces by total mass times mean velocity after the first 1 ms step divided by that duration. Maximum component difference was 0.000193 N for forces up to 400 N.
- Start the rebound with 3 mm clearance and initial velocities ±0.5 m/s along Z. Compare mean positions and velocities at 1, 2, 3, 5, 10, 15, 20, 25, 30, 35, 40 and 45 ms. Both mass ratios are included in each maximum below.

| Step (ms) | Maximum position difference (mm) | Maximum velocity difference (m/s) |
| ---: | ---: | ---: |
| 1 | 0.819519 | 0.0846751 |
| 0.5 | 0.413607 | 0.0438386 |
| 0.25 | 0.207349 | 0.0222871 |

The time of force evaluation explains the differences. For relative velocity v, time step Δt and ω² = KₙA(1/m₁ + 1/m₂) using full area A, the native nonstiff run matches v′ = v − Δt ω² min(g,0) within 2.31 × 10⁻⁷ m/s. The PhysJS backward Euler solve uses the new gap g′ = g + Δt v′ in this law. It matches the implicit recurrence within 2.0 × 10⁻¹⁴ m/s, with total momentum error below 3 × 10⁻¹³ kg m/s. The first-order differences shrink with step size.

## Limits

The model thickens the bilinear midsurface by a fixed radius. Sharp physical corners, exact director offsets, thickness stretch and a prescribed coefficient of restitution require other models. Contact is sampled. A crossing between stations or pure edge-to-edge strike can be missed. The sweep bounds apply to nodal chords, so use small increments during fast rotations. They provide neither an exact impact time nor a global nonintersection guarantee. Coincident midsurfaces, singular projections and excessive overlaps can fail a solve. Reduce increments around changes of contact, and check mesh, quadrature, stiffness and time-step convergence independently.
