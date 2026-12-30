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

Let s = r′ be the material slope, w its material rate and Ω the sphere spin. A cable has no twist coordinate. Use the sphere's spin along s to close the contact kinematics. With ℓ = p − r, the resulting angular velocity, moment and work-conjugate load are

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

At a closest-feature switch, the derivative can jump. Ambiguous interior projections with vanishing second derivative and excessive penetration are rejected. The default `maxPenetrationFraction` is 0.9 of the combined radii. A sweep checks linearly interpolated cubic control points and sphere center for hidden strikes between clear endpoints and excessive overlap during motion. It rejects unresolved steps without computing an impact time. Refine the step for contact onset, fast rotation or large deformation. This model omits cable self-contact and section twist.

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
