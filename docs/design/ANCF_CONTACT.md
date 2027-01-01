# Sliding contact and impact on ANCF cables

Run `bun examples/ancf-impact.ts 2 1` after building. [The example](../../examples/ancf-impact.ts) drops a moving sphere onto a one-metre cable in zero gravity. Its two arguments select the number of elements and steps per millisecond. Each accepts 1, 2 or 4. The output contains the trajectory, loads and free tip position.

## Setting up a probe

Supply `sphereContact` to [either ANCF cable constructor](ANCF_CABLES.md) or a version 1 JSON or YAML cable scenario. The following probe moves at −1 m/s in z. A probe without motion stays in place.

```ts
const sphereContact = {
  cableRadius: 0.025,
  normalStiffness: 5000,
  normalDamping: 8,
  friction: 0.25,
  shearDamping: 2,
  shearStiffness: 2500,
  spheres: [{ center: [0.72, 0, 0.076], radius: 0.05, velocity: [0, 0, -1] }],
};
```

- The collision radius is independent of structural area and inertia. A sphere may also specify world `angularVelocity` (rad/s), `enabled` and a list of distinct zero-based `elements`. By default every span participates. Setting `enabled: false` turns off the force without stopping prescribed motion.
- Query `closestAncfCable(cable, point, elements?)` for the nearest centerline location, element, normalized parameter t and distance. It compares the endpoints and roots in [0, 1] of the quintic (r − c) · r′ = 0 on each chosen cubic span. Here c is the sphere center and r the centerline. Slopes determine the geometry between nodes.
- Each sphere generates **one** contact at the nearest point, including at a shared node. To press on separate folds at once, use multiple probes restricted to disjoint sets of spans. Independent overlapping probes can add duplicate loads. The search cost scales with the total number of selected spans over all spheres.
- `solveAncfCable` and `solveSparseAncfCable` apply elastic pressure with stationary spheres. Use `stepAncfCable` or `stepSparseAncfCable` for constant prescribed probe velocities. The accepted `sphereContact` contains updated centers. `lastContact` holds the final step's external generalized `load` on the cable, aggregate pressure energy and loss rates, and contact `points`. Each point reports the sphere and element indices, parameter, normal, depth, force **on the sphere**, torque about its center, slip and energy terms. Cable support forces are in the model's `reaction`.

For a moving rigid body, bind a sphere at its initial world center. Each binding stores an offset in the body's authored frame. Create these runtime bindings after constructing the world and cable.

```ts
const coupling = createAncfCableCoupling(world, cable, [{ sphere: 0, body: ball }]);
const report = stepCoupledAncfCable(coupling, 0.001);
console.log(report.iterations, report.forceResidual, report.loads);
```

This call advances **both** systems. Omit a separate rigid step. Multiple probes can share a body and unbound probes retain prescribed velocities. Each entry of `loads` gives net contact force and torque about that body's center of mass at the end of the step. Dynamic bodies feel these loads. Static and kinematic supports report their loads. Disabled bodies have no active probes. These bindings only address the configured spheres and do not infer geometry from colliders.

The solver repeats a rigid step and an implicit cable solve from the same saved state until force and moment on each dynamic body agree with the applied guess. It commits both results together. On failure reduce the time step or use a smaller `relaxation`. Defaults are 24 iterations, relaxation 1, relative tolerance 10⁻⁷, force tolerance 10⁻⁷ N and torque tolerance 10⁻⁸ N m. Use `newton` to set the inner cable tolerances. The probe follows a straight chord between body poses and uses the rotation increment divided by step size for spin. Keep angular increments small. Turns of π or greater are unsupported.

## Forces, rates and work

The common point p lies on the sphere surface along the normal toward the cable. If penetration consumes the cable radius, p is clamped to the centerline. The normal n points from cable to sphere. With overlap δ > 0, relative point speed vₙ along n, tangential relative velocity u and step h, the force F on the sphere is

```text
a  = 1 (Hooke) or √δ (Hertz)
P  = a kₙ δ
Fₙ = max(0, P − a cₙ vₙ)
F  = Fₙ n − min(a (cₜ + h kₜ), μ Fₙ / |u|) u .
```

The tangential term is zero at zero slip. The default `law: 'hooke'` uses stiffnesses in N/m and damping in N s/m. For `'hertz'` both include another factor of m⁻¹ᐟ². `normalStiffness` is required. Damping and friction default to zero. Enable tangential resistance by giving a positive `friction` μ and at least one positive shear coefficient. The optional `shearStiffness` models one step of relative travel. There is no stored tangential displacement or static sticking constraint. During implicit updates the damping law bounds the approach speed by δ/h, so a fresh impact damps only the penetrating part of the motion.

Let s = r′ be the material slope, w its material rate and Ω the sphere spin. Contact does not read the optional twist coordinate of a [7-DOF cable](ANCF_CABLES.md#optional-cable-torsion-7-dof-mode). Use the sphere's spin along s to close the contact kinematics. With ℓ = p − r, the resulting angular velocity, moment and work-conjugate load are

```text
ω = (s × w + s (s · Ω)) / (s · s)
M = ℓ × (−F)
g = (M × s) / (s · s)
cable load on coordinate group i = −Nᵢ F + Nᵢ′ g
sphere torque about c = (p − c) × F + s (s · M) / (s · s) .
```

The relative velocity uses the two point velocities at p including ω × ℓ on the cable. Nᵢ are the cubic shape functions for positions and slopes. The bending contribution `cableMoment` is s × g. The axial moment returns to the sphere. This balances total force and moment at the current geometry and prevents friction under a common rigid rotation. `pressureEnergy` integrates P over δ. `dampingPower` and `frictionPower` give nonnegative losses in W. The pair's instantaneous power is P vₙ minus those losses. The implicit integrator has additional numerical dissipation.

Use `ancfCableResponse(cable, displacement, velocity, h)` or `sparseAncfCableResponse` to sample forces at the supplied configuration without advancing time. A positive h enables instantaneous rate terms and sets the one-step shear scale. An instantaneous measurement has no previous configuration for approach clipping. Omitting h selects elastic contact. `internal` subtracts `contact.load`, and `potential` adds pressure energy to the elastic potential. `tangent` includes the contact derivative at fixed velocity. `dampingMatrix` covers material damping only.

The implicit tangent differentiates the moving closest point, contact normal, rate and Coulomb limit within each smooth branch. Sparse dynamic steps use LU and static solves use MINRES. `stepAdaptive` supports prescribed probes with backward Euler when `shearStiffness` is zero. Use fixed steps for one-step shear or two-way world coupling.

At a closest-feature switch, the derivative can jump. Ambiguous interior projections with vanishing second derivative and excessive penetration are rejected. The default `maxPenetrationFraction` is 0.9 of the combined radii. A sweep checks linearly interpolated cubic control points and sphere center for hidden strikes between clear endpoints and excessive overlap during motion. It rejects unresolved steps without computing an impact time. Refine the step for contact onset, fast rotation or large deformation. Pair contacts between flexible spans use the separate configuration below. Neither model uses a twist coordinate.

## Contact between strands or folds

For automatic pair discovery, compressed parallel strands or a contact pressure distributed over the material length, see [distributed cable contact](ANCF_LINES.md).

Put both strands in the same model, sharing a time step and one implicit solve. A **patch** is a list of zero-based cable element indices. Each entry in `selfContact.pairs` locates one crossing anywhere between two patches. They can belong to separate strands or nonadjacent portions of one folded cable. The following example allows the first patch to engage two separate regions simultaneously.

```ts
const selfContact = {
  cableRadius: 0.025,
  normalStiffness: 5000,
  normalDamping: 20,
  friction: 0.25,
  shearDamping: 5,
  pairs: [
    { a: [0, 1], b: [4, 5] },
    { a: [0, 1], b: [8, 9] },
  ],
};
```

Both sides of a pair must be nonempty, with no shared nodes. Repeating the same unordered element pair is rejected. Use one pair across a seam to keep the reaction single as the crossing slides onto a neighboring element. Separate regions that require distinct simultaneous contacts. Unlisted pairs cannot collide. Overlapping contacts defined on different element pairs can still duplicate a hit at a shared boundary.

Version 1 JSON and YAML support this configuration with both dense and sparse cable models. Run `bun examples/ancf-crossing.ts 2 1` to [simulate two free cables](../../examples/ancf-crossing.ts). The lower cable initially rests along x. The upper cable approaches it along −z. Both change shape and exchange momentum.

- `closestAncfCablePair(model, a, b)` returns centerline `distance` and, for each side, its element, parameter and position. The query works without contact settings.
- Inspect `model.lastSelfContact` after a successful solve or `response.selfContact` in a response query. Each reported point has a `pair` index, a normal from A to B, overlap, force magnitude along the normal, slip and power terms. Each side reports its actual force and bending moment about the centerline. The combined generalized `load` includes both sides and all crossings. When using spherical probes too, sum `lastContact.load` and `lastSelfContact.load` for the total cable contact load.
- The pressure and friction parameters, sparse solvers, adaptive restrictions and response conventions follow those of the spherical probes. Both sides use `cableRadius`. All configured pairs also participate in `stepCoupledAncfCable` when the same network is bound to rigid bodies. Failed trials leave the last accepted force reports intact.

### Geometry and angular balance

For each span pair, the difference Δ = r_B − r_A is a bicubic surface with sixteen Bézier controls. The solver first minimizes the four boundary curves using the quintic point-to-curve equation. Interior Newton iterations supply candidate minima. Recursive subdivision and separating planes of the control hulls bound the remaining search to a distance tolerance of 2 × 10⁻¹² times the largest difference control norm. A sweep interpolates the same sixteen controls from the preceding accepted configuration. It rejects a hidden strike between clear endpoints or excessive overlap. Search and sweep work can grow with the product of the two patch sizes. Subdivide long spans when the search budget is exhausted.

A contact needs an isolated nearest pair. Parallel spans with a continuum of equal closest points have no unique point-load solution. Such an active contact, a singular friction frame or a degenerate interior projection can cause a solve to fail. The tangent is local to the selected elements, endpoint constraints and slip branch. It includes the variation of both closest material coordinates from the two stationarity conditions. It can jump at a switch. Use the separate `automatic` mode for distributed line pressure and topology-filtered pair discovery.

To evaluate slip without introducing twist coordinates, fit a common angular velocity Ω to the two slopes. With unit tangents tᵢ, normal n, centerline separation d, relative material velocity v = v_B − v_A and P(x) = I − x xᵀ for a unit vector x, use

```text
λ = max(0, 1 − |t_A × t_B|² / 0.04)²
G = P(t_A) + P(t_B) + λ P(n)
G Ω = t_A × ṫ_A + t_B × ṫ_B + λ n × v / d
relative point velocity = v − Ω × Δ .
```

The last term uses the rotating line of centers to constrain missing spin for nearly parallel slopes. The threshold is a model choice. Apply the pressure and Coulomb law above to obtain F. The transpose of the velocity map gives the work-conjugate loads

```text
G m = F × Δ
force_B = F + λ m × n / d
force_A = −force_B
gᵢ = m × sᵢ / (sᵢ · sᵢ)
load on group j of side i = Nⱼ forceᵢ + Nⱼ′ gᵢ .
```

Here sᵢ is the unnormalized material slope on side i. The moments sᵢ × gᵢ cancel the net moment of the force pair. The rotation fit removes any common rigid spin from slip. This preserves instantaneous contact power and keeps each couple perpendicular to its own slope. For nearly parallel directions the correction can reduce effective tangential resistance. The model ignores twist and has no retained tangential history.

[Mechanical tests](../../functions/tests/ancf-pairs.test.ts) check curved and competing minima, simultaneous crossings on a folded strand, guided-beam compliance, virtual work, implicit tangents, momentum balance, mixed sphere coupling and rollback. With no external load, backward Euler balances linear impulses and angular impulses taken at the final configuration. Angular momentum about the origin also changes by the discrete transport term h Σ v₁ × p₀, with p₀ = M v₀ and the sum taken over both position and slope triples.

## Project Chrono 10.0.0 measurements

The [native fixture](../../functions/tests/fixtures/chrono-cable-contact.csv) has 113 rows from an independent C++ client. Use one thread, `ChSystemSMC`, Bullet, zero gravity, suggested envelope zero, margin 0.0001 m, sparse LU and `EULER_IMPLICIT_LINEARIZED`. Use the Hooke model with material-property estimation and stiff contact disabled, `OneStep` tangential displacement and slip threshold 10⁻¹⁰. Both objects use Kₙ = 5000, Kₜ = 2500, Gₙ = 40, Gₜ = 10 and μ = 0.25. The 0.25 kg sphere and 1 kg segment contact mass give 0.2 kg reduced mass, hence cₙ = 8 and cₜ = 2 in the PhysJS input.

Build `ChElementCableANCF` elements with `ChBeamSectionCableANCF` diameter 0.05 m, then set area 0.01 m², inertia 0.0001 m⁴, density 500 kg/m³ and Young's modulus 100 kPa. Use `ChContactSurfaceSegmentSet.AddAllSegments` with radius 0.025 m and a `ChBodyEasySphere` of radius 0.05 m. Native translational supports use 10⁹ kg nodal masses and free slopes. PhysJS constrains the translations exactly and uses `reference: 'chrono-10'`.

### Local loads and curved geometry

The [comparison tests](../../functions/tests/ancf-contact-chrono.test.ts) check 23 straight-span initial states. Set the initial sphere center and velocity from the CSV, take one native step of 1 ms divided by `rate`, and read contact force and torque. Shift the reported torque to the starting center by adding (c₁ − c₀) × F. Against the instantaneous PhysJS response, maximum absolute component differences were 4.87 × 10⁻⁵ N and 1.34 × 10⁻⁶ N m. This includes separation, end contact, slip and Coulomb saturation.

For the next 18 controls, sample r(t) = (t(0.8 + 0.6t − 0.4t²), 0.6t(1 − t), 0) and its derivative at equal fractions of [0, 1]. Use initial chord lengths for the element lengths. Position the stationary sphere 0.065 m above the crest, the straight chord midpoint, or r(0.37).

With one span the cubic shape predicts 50, 0 and 50 N along z respectively. Chrono's straight collision segment yields 0, 50.000027 and 0 N. At the crest, 2, 4, 8 and 16 native segments each give two hits totaling 100.000054 N. At 32 segments four hits total 113.026498 N. PhysJS retains one 50 N hit at the crest throughout. The [mechanics tests](../../functions/tests/ancf-contact.test.ts) independently check the cubic projection, cantilever compliance, force, moment, power, finite-difference tangents, sweeps and failed-step rollback.

### Coupled strike

Start the sphere at (0.72, 0, 0.076) m with velocity (0, 0, −1) m/s over a straight cable on the x axis from 0 to 1 m. Restrain only the root translations. For each mesh and time step, record the position, velocity, contact loads and tip position at 1, 2, 3, 5, 10, 15, 20 and 25 ms. The table gives final sphere z velocity in m/s, PhysJS followed by Chrono.

| Elements | 1 ms | 0.5 ms | 0.25 ms |
| ---: | ---: | ---: | ---: |
| 1 | 0.390858 / 0.264859 | 0.442655 / 0.257383 | 0.471533 / 0.253522 |
| 2 | 0.376195 / 0.515235 | 0.425167 / 0.513067 | 0.452641 / 0.512592 |
| 4 | 0.345601 / 0.499335 | 0.391418 / 0.492041 | 0.417553 / 0.488710 |

Maximum absolute component differences across 72 samples were 12.267 N, 0.002670 m in sphere position, 0.218012 m/s and 0.008398 m in tip position. With one span and 1 ms steps, PhysJS first develops significant force at 2 ms (12.267 N) while Chrono first reports contact at 3 ms. PhysJS uses an implicit endpoint force with cubic position and slope loads. The native client uses linearized integration and straight contact segments. Refining time alone leaves a large difference for a single span. These comparisons measure discretization differences and do not establish equivalent trajectories. Default tests limit the transient check to the first three coarsest steps. Run all nine argument pairs of the example to inspect the full 525-step comparison.

### Two flexible strands

A second [independent Chrono capture](../../functions/tests/fixtures/chrono-cable-pairs.csv) uses the same stepper, section and contact material with two one-metre ANCF strands and no rigid bodies. The lower strand A has n elements along x or follows the arch above. The upper strand B has 2n elements at equal intervals on a straight line through the recorded center at the recorded xy angle. Both have 0.025 m collision radius. Chrono assigns 1 kg contact mass to each contactable, giving effective cₙ = 20 and cₜ = 5 with the same Gₙ and Gₜ. Sum `GetContactableForce` over each surface after every recorded step.

With `ChContactSurfaceSegmentSet` on both strands, this Chrono 10.0.0 Bullet build reported zero hits across 84 observations. These include straight crossings on separate meshes (type 0), both strands sharing a mesh (type 3) and moving strands on separate meshes (type 2). This observation applies to this collision setup. For a positive control retain the segments on A and put the central node of B in a `ChContactSurfaceNodeCloud`. The [reference tests](../../functions/tests/ancf-pairs-chrono.test.ts) use this second setup to compare forces.

- The 24 straight controls (type 4) use 10⁹ kg nodal masses. They include an oblique crossing, approach, unloading, capped slip and two step sizes. Against the instantaneous two-cubic law, the maximum difference in any of six force components was 8.20 × 10⁻⁶ N.
- The ten curved controls (type 5) place the central node 0.04 m above the crest or r(0.37). With a single lower span, the native node-to-chord control misses both crossings. With 2, 4, 8 or 16 lower spans, native crest contact gives two hits totaling 100.000016 N. PhysJS gives one 50 N vertical load in each of the ten configurations.
- In free motion (type 6), omit the additional masses. B starts parallel to y at (0.37, 0, 0.051) m moving at −1 m/s along z. Sample at the same eight times as the rigid strike. Use the nine combinations of n and steps per millisecond in the crossing example. PhysJS uses dense dynamics for n = 1 and sparse otherwise. The table gives maximum absolute component differences over the eight samples of each 0.25 ms run.

| Lower / upper elements | Force (N) | Tip A position (mm) | Tip B position (mm) | Tip A speed component (m/s) | Tip B speed component (m/s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 / 2 | 31.0831 | 9.6540 | 0.2944 | 1.05933 | 0.06818 |
| 2 / 4 | 14.2801 | 2.4954 | 0.0868 | 0.23891 | 0.00756 |
| 4 / 8 | 9.3038 | 0.7160 | 0.0475 | 0.08417 | 0.01883 |

The upper node tracks one material point. The cubic crossing can slide on both sides, and the nodal forces and slope couples differ from a chord-based load. The implicit force also activates earlier in the coarsest time step. Across all 72 moving observations, the largest lower-tip component difference was 10.025 mm at n = 1 and 1 ms. Refining the mesh reduced the measured differences in lower-tip displacement, with appreciable trajectory and force discrepancies remaining. These are comparisons of distinct contact discretizations. The short test covers the first three steps of the coarsest mesh.
