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

Run `cd functions && bun test tests/ancf-shell-coupling.test.ts` for a subset of native samples, analytical checks, frictional impulse transfer, multiple probes on a rotating body, swept contact rejection, rollback and checkpoint replay.
