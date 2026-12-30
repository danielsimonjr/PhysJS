# ANCF shell and rigid World coupling

Use a 3D `World` to send a sliding tool, a stack of balls or a rigid assembly against an [ANCF shell](ANCF_SHELLS.md). The shell pushes back on the bodies. Constraints, contact with other rigid objects and applied loads can all influence the resulting indentation.

Build PhysJS and run `bun examples/ancf-shell-world.ts`. The example drops two overlapping balls onto a free panel. The lower ball touches both the panel and its neighbor. The upper one loads the plate through the lower one. The example also saves and resumes a coupled simulation across the TypeScript and WASM rigid steppers.

## Bind the probes

In the dense or sparse shell options, add one or more [spherical probes](ANCF_SHELL_CONTACT.md) without mass. Set each center in world coordinates at the time of binding. These options work in version 1 continuum JSON and YAML.

```yaml
sphereContact:
  normalStiffness: 5000
  shearDamping: 4
  friction: 0.22
  spheres:
    - center: [0.37, 0.32, 0.047]
      radius: 0.025
    - center: [0.37, 0.32, 0.095]
      radius: 0.025
```

Bind the corresponding rigid body handles at runtime. Call the coupled step once per time interval. It advances both systems.

```ts
import {
  createAncfShellCoupling,
  stepCoupledAncfShell,
  createWasmStepper,
  snapshotAncfShellCoupling,
  restoreAncfShellCoupling,
} from '@danielsimonjr/physjs';

const coupling = createAncfShellCoupling(world, shell, [
  { sphere: 0, body: lowerBall },
  { sphere: 1, body: upperBall },
]);
const advance = createWasmStepper();
const dt = 0.0005;
const report = stepCoupledAncfShell(coupling, dt, { advance });
console.log(report.iterations, report.loads, report.points);
const bytes = snapshotAncfShellCoupling(coupling);
const copy = restoreAncfShellCoupling(otherWorld, otherShell, bytes);
stepCoupledAncfShell(copy, dt);
```

- Each probe can have one binding. Several probes may share a body. The binding stores each probe center in the body's authored local frame and accounts for an offset center of mass. Unbound probes can still be prescribed or have their own mass.
- Supply inertia, initial velocities and any external force or torque on the rigid body. Mass and direct `shell.load` entries on a bound probe are rejected. The rigid pose supplies its targets. Gravity is specified separately for the shell and the World.
- Add colliders in the World for ordinary rigid interactions. For a physical ball use the same sphere geometry in both systems. With a uniform sphere, density is 3m/(4πR³). A probe alone makes contact only with the shell. A body without a collider can carry probes if the body has the required mass and inertia.
- Rigid contact materials, masks and events apply within the World. Shell forces use `sphereContact`, including its `elements` and `patches` selections. Disabling a body excludes its probes during the coupled step. Use `report.points` for that accepted set. A standalone shell query has no access to body enable flags.
- Pass `advance: createWasmStepper()` to run the rigid step with WASM. The default is TypeScript. The finite elements and coupling iteration run in TypeScript for either choice. A custom stepper must advance its trial World by exactly one step and avoid side effects outside the trial.

## Force and moment transfer

For a sphere with center S on a body with mass center C, the velocity at S is V + ω × (S − C). The shell contact law also includes spin at the contact point. Each hit contributes its force F and its torque about S plus (S − C) × F to the load about C. The shell receives the opposite force and the balancing couple through its nodal position and gradient coordinates. This preserves the power of a moving force under a change of reference point.

`report.loads` contains one total per bound body in order of first binding. Forces are in N and torques in N m, both expressed in world axes. For an enabled dynamic body this is the shell load already coupled into the rigid step. Static and kinematic bodies report the contact load for computing support or actuator reactions. For position targets the solver recovers velocity and spin from the two poses. The massless probe's six reaction entries carry the opposite contact force and moment about its center.

`report.points` includes contacts on unbound probes. `pressureEnergy` is the shell contact potential in J, while `frictionPower` and `dampingPower` are dissipated powers in W. These exclude the energy and dissipation of rigid contacts. Free motion conserves linear impulse up to iteration and integration errors. The scheme has numerical dissipation. Finite-step angular momentum drift can remain even when the instantaneous moments balance.

## Iteration, sweeps and restart

Each pass starts from the same unconsumed World and shell state. It advances a private rigid trial with an estimate of the loads, then solves the shell by backward Euler at the trial poses and velocities. For each dynamic body the solver checks the force and torque corrections separately. Each correction magnitude must be at most the absolute tolerance plus the relative tolerance times the greater of the old and new vector magnitudes. `forceResidual` and `torqueResidual` report the largest absolute vector differences at acceptance.

| Option | Default | Purpose |
| --- | ---: | --- |
| `maxIterations` | 24 | Outer force iterations |
| `relaxation` | 1 | Fraction of the correction used on the next pass |
| `forceTolerance` | 10⁻⁷ N | Absolute force tolerance |
| `torqueTolerance` | 10⁻⁸ N m | Absolute torque tolerance |
| `relativeTolerance` | 10⁻⁷ | Relative load tolerance |

Use `newton` to set the inner shell tolerances and iteration limit, including `linear` options on a sparse shell. Very light bodies and stiff supports can require a shorter step or reduced relaxation. Failed solves retain both clocks, pending loads, motion targets, reactions and rigid contact caches. Trial cloning and repeated rigid solves make this more expensive than integrating an isolated shell.

The sweep guard assumes linear interpolation of the mass center and shell controls and the shortest rotation between body poses. For an eccentric sphere it bounds the difference from the chord by rθ²s²/8, with perpendicular offset r, step angle θ and normalized subinterval width s. It checks curved trajectories that enter and leave the panel even when the chord stays clear. Keep rotation below π radians per step. Split fast, reversing or multi-turn motion into smaller steps. The guard cannot reconstruct intermediate rigid substeps. Contact loads use the accepted endpoint. There is no impulse at a computed time of impact.

The local binary checkpoint contains the World snapshot, binding offsets, shell time, displacements, rates, reactions, support targets and current and previous loads. Restore trusted checkpoints into a compatible 3D World and a shell constructed from the matching reference definition. Reuse the returned coupling. A compatible dense shell can receive a sparse state and vice versa. Subsequent steps may differ in roundoff. The checkpoint excludes callbacks and step options. JSON and YAML describe the shell and probes, while binding handles are runtime data.

## Locate an impact within a longer interval

An initially clear sphere can hit the shell and rebound before the end of a proposed step. A single `stepCoupledAncfShell` call rejects an unresolved crossing. For this case use `stepAdaptiveCoupledAncfShell` on the same coupling. This opt-in controller retries shorter intervals and integrates the compliant contact force through the impact. Both dense and sparse shells and both rigid steppers are supported.

```ts
import { stepAdaptiveCoupledAncfShell } from '@danielsimonjr/physjs';

const result = stepAdaptiveCoupledAncfShell(coupling, 0.026, {
  contactStep: 0.000125,
  eventTolerance: 0.000005,
});
for (const { type, lower, upper, point } of result.events) {
  console.log(type, point.sphere, point.patch, lower, upper);
}
console.log(result.bodies[0]?.linear, result.last.points.length);
```

Run `bun examples/ancf-shell-rebound.ts` for a 250 g ball approaching a fixed panel at 6 m/s. A single 26 ms free flight would pass through the panel and finish clear on the far side. The example finds first contact between 4.99878 and 5.00195 ms, then separation between 11.28857 and 11.29248 ms. At 26 ms the ball is moving away at 5.4518 m/s. `last.points` is empty, while the integrated impulse is 2.8630 N s along Z.

### Select resolution

Use the fixed-step coupling options above, including `advance` and `newton`, plus these controls. Times are in seconds.

| Option | Default | Purpose |
| --- | --- | --- |
| `maxStep` | `dt` | Upper bound for free flight and for all other dynamics |
| `contactStep` | Smaller of `maxStep` and `dt / 32` | Upper bound while any shell contact is active |
| `eventTolerance` | `contactStep / 32` | Largest accepted time bracket for patch entry or release |
| `maxDepthChange` | Unbounded | Maximum change in positive penetration of any patch per substep, in metres |
| `minStep` | Smaller of `dt / 2²⁴` and `eventTolerance` | Floor for subdivision |
| `maxAttempts` | 4,096 | Accepted and rejected substeps together |

The controller halves a trial after a failed clearance proof, excessive depth change, inadmissible deformation, unresolved load iteration or a transition spanning too much time. It can double the next interval after success. Each attempt repeats the coupled solve. An active patch keeps its identity across a change of nearest panel, using the [same patch grouping](ANCF_SHELL_CONTACT.md) as the fixed solver. Disjoint patches and different spheres can enter or leave during the same bracket. No artificial impulse is added at the transition.

Set `contactStep` from the fastest relevant contact period and check convergence. For a mass m against a linear spring of stiffness k on a fixed plane, contact lasts π√(m/k) in the undamped limit. A small `eventTolerance` alone cannot resolve the force history. The bracket describes a change of sign of the gap on the **accepted numerical trajectory**. It does not bound the time error relative to the exact continuum solution. The controller has no general truncation error estimator for free vibration or ordinary rigid contacts. Limit `maxStep` separately for these motions. Transitions while one patch is continuously represented as active can be missed, including departure and re-entry within one substep. The sweep assumptions above still apply to each trial.

The rigid force and torque accumulators are held across the interval. Pending position targets follow linear translation and shortest-path spherical interpolation from the initial pose. Exact half turns of bound position targets remain ambiguous and must be split explicitly. Fixed shell coordinates interpolate linearly to their prescribed values. Applied shell loads and surface fields stay at their targets. Replace nonzero one-step `shearStiffness` with `shearDamping` because the effective damping of the one-step law depends on the varying substep length.

### Read the report and retry safely

- `steps` lists accepted durations. `accepted` counts the actual rigid steps, including changes to `world.steps`. `rejected` includes `sweepFailures` and `solverFailures` as well as resolution retries. Rigid events and contact caches follow the accepted substeps.
- `events` contains `begin` and `end` transitions with elapsed `lower` and `upper` times relative to the requested interval. `point` describes the active endpoint. Initial overlaps enter the active set without a synthetic begin event. An immediate release can refer to the initial static geometric contact.
- `maxContacts` counts simultaneous active patches. `last` contains the final fixed-step report. `bodies` integrates the shell loads on bound bodies. `linear` is the linear impulse and `spin` integrates the torque about the moving mass center. `peakForce` is the greatest magnitude of that body's total shell force over accepted endpoints.
- `patches` contains each sphere and patch active at any accepted right endpoint, including unbound spheres. `normalImpulse` integrates compressive force. `linear` and `angular` integrate the force and its moment about the world origin. `peakNormalForce` and `peakDepth` are sampled maxima. `frictionLoss` and `dampingLoss` integrate the shell contact loss powers in J. These sums use the same endpoint rule as the implicit shell solve. Numerical integration losses are separate.
- Only a complete interval commits. `AncfShellImpactError` reports `reason`, `accepted`, `rejected` and `elapsed` on an attempt limit, minimum-step failure or loss of clock resolution. The elapsed value describes discarded trial progress. Adjust resolution, the physical inputs or the attempt budget before retrying. Other input errors propagate directly. A failed interval preserves pending targets, loads, solver caches and both original states.

## Independent checks

For a sphere initially at rest with penetration d on a fixed plane, stiffness k, mass m and step h, backward Euler gives an end force kd/(1 + h²k/m). The sum of kinetic and penalty energy falls by the same factor 1/(1 + h²k/m) relative to its initial value. With a second equal sphere on top and both contacts closed, the implicit velocity system has diagonal entries 1 + 2a and 1 + a and off-diagonal entries −a, where a = h²k/m. Both rigid steppers match those two vertical velocities within 10⁻⁹ m/s in the regression test.

### Project Chrono 10.0.0

A separate C++17 client ran `ChSystemSMC`, Bullet and `ChElementShellANCF_3443` with continuous integration on a free 1 m square panel. One 50 mm layer had density 40 kg/m³, E = 60 kPa and ν = 0.2. The boundary triangles had swept radius 25 mm. Each spherical contact shape had radius 25 mm on a 250 g body. The lower center started at (0.37, 0.32, 0.047) m. Normal stiffness was 5 kN/m throughout. Gravity and normal damping were zero.

| Case | Initial conditions |
| --- | --- |
| Normal | Velocity (0, 0, −0.30) m/s and zero spin |
| Sliding | Velocity (0.35, −0.20, −0.30) m/s and spin (1, −3, 2) rad/s |
| Pair | Normal case plus an upper sphere at (0.37, 0.32, 0.095) m moving at −0.75 m/s along Z |
| Eccentric | Sliding case with sphere offset (55, 25, −15) mm from the center of mass and inertia 0.002 kg m² per axis |

Centered bodies had isotropic inertia 2mR²/5. Sliding and eccentric contacts used friction 0.22 with one-step tangential stiffness 4/h in Chrono and `shearDamping: 4` in PhysJS. The other contacts were frictionless. Chrono used linearized implicit Euler, sparse LU and `SetContactStiff(false)`. PhysJS used `formulation: 'chrono-10'`, `surface: 'triangles'`, the sparse shell solver and compliant World sphere contact with zero margin. Outer tolerances were 10⁻⁸ relative, 10⁻⁸ N and 10⁻⁹ N m absolute.

Two native generations agreed exactly across all 108 rows. The TypeScript and WASM rigid steppers produced byte-identical comparison summaries for the 12 trajectories. Each of four cases used three step sizes, sampled every 0.5 ms from 0 to 4 ms. These are the maximum absolute component differences across the four cases at each step size. The center column tracks the lower sphere geometry separately from the rigid mass centers.

| Step | Rigid mass center | Sphere center | Panel corner | Rigid velocity | Spin | Total energy |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0.500 ms | 32.61 µm | 33.15 µm | 88.03 µm | 0.01577 m/s | 0.09182 rad/s | 1.754 mJ |
| 0.250 ms | 15.90 µm | 15.09 µm | 40.14 µm | 0.00799 m/s | 0.04587 rad/s | 0.920 mJ |
| 0.125 ms | 7.84 µm | 7.22 µm | 19.75 µm | 0.00401 m/s | 0.03482 rad/s | 0.494 mJ |

Total energy includes rigid and consistent shell kinetic energy, elastic strain energy and both normal contact potentials. The native client integrated the elastic force along the straight path from rest to the current configuration with two-point Gauss quadrature, exact for the undamped cubic internal force. At 0.125 ms the energy measurements were as follows.

| Case | Initial | Chrono at 4 ms | PhysJS at 4 ms |
| --- | ---: | ---: | ---: |
| Normal | 33.7500 mJ | 33.0078 mJ | 32.7854 mJ |
| Sliding | 54.5000 mJ | 51.3786 mJ | 51.1552 mJ |
| Pair | 114.0625 mJ | 113.4009 mJ | 112.9403 mJ |
| Eccentric | 68.0625 mJ | 64.9897 mJ | 64.4958 mJ |

Across these trajectories PhysJS required at most six outer iterations. The maximum linear momentum drift was 1.70 × 10⁻¹⁰ kg m/s. Angular momentum included the shell gradient contributions. The largest component drift fell from 8.86 × 10⁻⁶ to 2.29 × 10⁻⁶ kg m²/s under refinement in PhysJS. Chrono's peak drift over those cases changed from 1.45 × 10⁻⁴ to 1.44 × 10⁻⁴ kg m²/s. Frictional spin and energy loss still differ between the two algorithms. These short, initially compressed contacts do not establish long-term energy behavior or impact accuracy for general tools.

### Full impact and rebound

A separate experiment released a 250 g sphere of radius 25 mm from (0, 0, 0.08) m at (0, 0, −6) m/s. Each 1 m square panel had one 50 mm layer, density 1,000 kg/m³, E = 6 MPa and ν = 0.2. Gravity, friction and damping were zero. Contact used 25 mm swept radius and 62.5 kN/m Hooke stiffness. A 26 ms fixed step rejected the crossing in every configuration.

The fixed plane starts at Z = 0. The two panels of the V have unit normals (±0.6, 0, 0.8). A sphere centered at (0, 0, 0.05) m touches both contact envelopes. The staggered V lowers the second plane by 4 mm. In these three cases Chrono added 10⁸ kg at each corner translation and retained free gradients. PhysJS fixed all panel coordinates. The fourth configuration released the entire horizontal panel in both engines.

For the fixed horizontal plate, the exact angular frequency of contact is 500 rad/s. Contact starts at 5 ms and ends at 5 ms + π/500 s. Peak force is 750 N. For the symmetric V the vertical stiffness is 2 × 0.8² times that of a single patch. The vertical force peaks at 848.53 N. Both ideal rebounds produce a 3 N s impulse.

The same native integration and collision settings as the preceding comparison were used with self-collision of the panel mesh disabled. Two Chrono 10.0.0 runs reproduced all 20 measurements exactly, covering five fixed steps from 250 down to 15.625 µs. PhysJS used the sparse shell with connected patches, one adaptive interval of 26 ms and a transition tolerance of one sixteenth of each contact step cap. The table compares each refinement with the 15.625 µs native reference. Position, velocity and impulse are the largest absolute component differences at 26 ms. Force compares peak magnitudes and separation compares the upper time bracket with the first native sample clear of contact.

| Contact cap | Position | Velocity component | Impulse | Peak force | Separation |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 250 µs | 17.715 mm | 1.1361 m/s | 0.28403 N s | 82.24 N | 70.31 µs |
| 125 µs | 9.517 mm | 0.6130 m/s | 0.15325 N s | 44.07 N | 28.32 µs |
| 62.5 µs | 4.968 mm | 0.3208 m/s | 0.08019 N s | 22.84 N | 11.23 µs |
| 31.25 µs | 2.531 mm | 0.1636 m/s | 0.04090 N s | 11.59 N | 12.57 µs |

| Panel | Chrono exit Z speed | PhysJS exit Z speed at 31.25 µs cap | Chrono peak force | PhysJS peak force | Accepted / rejected |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fixed horizontal | 6.0000 m/s | 5.8552 m/s | 750.01 N | 740.91 N | 224 / 25 |
| Symmetric V | 6.0001 m/s | 5.8365 m/s | 848.53 N | 836.94 N | 202 / 26 |
| Staggered V | 5.9473 m/s | 5.7878 m/s | 834.68 N | 823.34 N | 230 / 38 |
| Free horizontal | 4.9671 m/s | 4.8326 m/s | 713.55 N | 704.55 N | 217 / 25 |

All 16 adaptive runs bracketed the first 5 ms touch. The two V supports engaged in one bracket in the symmetric case. Lowering one panel delayed the second contact and deflected the ball laterally. At the finest cap PhysJS gave 0.7811 m/s in X against Chrono's 0.7936 m/s. The largest component difference between integrated force and measured sphere momentum change in PhysJS was 8.71 × 10⁻⁹ N s.

Peak force, impulse and exit velocity differences decreased under refinement in each configuration. Sampled event times can differ by a native step, and their errors need not decrease monotonically. The implicit endpoint integration still loses rebound speed even when entry and release are localized tightly. Compare successive resolutions before treating contact timing as evidence of force or energy accuracy.

Run `cd functions && bun test tests/ancf-shell-coupling.test.ts tests/ancf-shell-impact.test.ts` for fixed and adaptive regressions. Alongside the native subset, the tests cover a rotating eccentric tool with two analytically known crossing times, a free panel's impulse balance, a compliant rigid pair, work under imposed motion, backend replay and failure after partial progress.
