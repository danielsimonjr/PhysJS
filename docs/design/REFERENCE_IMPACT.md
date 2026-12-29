# Two-body impact comparison

[Measured samples](../../functions/tests/fixtures/head-on.json) record a single impact from five external runs. [The regression test](../../functions/tests/reference-impact.test.ts) checks the same experiment using both PhysJS steppers. No external engine runs in the build or tests.

## Experiment

Use SI units. Create a fresh world with gravity −9.81 along Y. Set both bodies moving freely, with no damping, rotation, initial angular velocity or other constraints. The planar shapes are disks and the spatial shapes are spheres. All Z components are zero. Each shape has radius 0.5, friction zero and restitution 0.75.

| Body | Initial centre (x, y) | Initial velocity (x, y) | Density |
| --- | --- | --- | --- |
| A | (−1, 2) | (2, 0) | 1 |
| B | (1, 2) | (−2, 0) | 2 |

Advance 120 times with a fixed 1/120 s external step. Read world positions and velocities immediately after steps 15, 30, 31, 32, 60 and 120. Each sample contains the step number followed by x, y, vx, vy for A and then B. Density is mass per unit area in 2D and mass per unit volume in 3D.

### Capture settings

Generate any replacement samples outside the workspace. The existing captures used these settings on Linux x86-64.

- [Box2D v3.2.0](https://github.com/erincatto/box2d/tree/v3.2.0) and [Box3D v0.1.0](https://github.com/erincatto/box3d/tree/v0.1.0) used the C APIs with GCC 14.2, single precision, native instructions and floating point contraction disabled. Start with default world, body and shape definitions. Disable sleeping, create A before B, set the shape material on each disk or sphere and request one substep in each world step.
- [Rapier 2D](https://www.npmjs.com/package/@dimforge/rapier2d-compat/v/0.21.0) and [Rapier 3D](https://www.npmjs.com/package/@dimforge/rapier3d-compat/v/0.21.0) used the standalone 0.21.0 WASM distributions with Node 24.22.3. Set the world timestep, create dynamic bodies with sleeping disabled and attach ball colliders. Leave solver iterations at their defaults.
- [Chrono 10.0.0](https://github.com/projectchrono/chrono/tree/10.0.0) used the Project Chrono Linux PyChrono build `py312h98ab86c_1198` with one OpenMP thread. Use `ChSystemNSC`, the Bullet collision backend and `ChBodyEasySphere` with collision enabled and visualization disabled. Share a `ChContactMaterialNSC` and call `DoStepDynamics` for each interval.
- PhysJS uses the default semi-implicit Euler integrator and contact settings with `step` or `createWasmStepper()`. Run `cd functions && bun test tests/reference-impact.test.ts` to check the captures.

## Results

Analytically the bodies touch at 0.25 s. Conservation of horizontal momentum and a relative separation speed of 3 m/s give outgoing velocities −8/3 and 1/3 m/s. PhysJS checks both invariants to ten decimal places. These are absolute differences at the sampled times, rounded up. Horizontal velocity comparisons exclude the one frame in which Box3D and PhysJS are on opposite sides of the impact.

| Reference | First sampled negative A vx | Largest x difference (m) | Largest y difference (m) | Largest vx difference after both bounce (m/s) |
| --- | ---: | ---: | ---: | ---: |
| Chrono | 31 | 2.2e−10 | 1e−13 | 3e−10 |
| Box2D | 31 | 0.01667 | 0.000003 | 4e−7 |
| Box3D | 32 | 0.05605 | 0.000003 | 2e−7 |
| Rapier 2D | 31 | 0.01667 | 0.03065 | 4e−7 |
| Rapier 3D | 31 | 0.01667 | 0.03065 | 2e−7 |

At step 31 Box3D still reports A moving at +2 m/s while PhysJS reports −8/3 m/s. The test checks the step of the reversal separately. Rapier accumulates a different vertical displacement even before first contact. The test bounds vertical error over time separately from horizontal contact error. These margins apply only to this scene. Oblique impacts, friction, dense stacks, articulated systems and material failure require their own comparisons.

## Oblique impact with sticking and sliding

The [second experiment](../../functions/tests/reference-oblique.test.ts) isolates friction during restitution. Use the same builds and step size as above, gravity zero, density 1 on both bodies, radius 0.5 m, zero initial spin and restitution 0.75. Begin touching at (−0.4, −0.3) and (0.4, 0.3) m with velocities (2, 0) and (−2, 0) m/s. Repeat with friction coefficients 0.4 and 0.05. The [external samples](../../functions/tests/fixtures/oblique.json) store vx, vy, angular velocity about Z for each body at step 12.

The relative normal closing speed is 3.2 m/s and the tangential speed is 2.4 m/s. Write jn and jt for the normal and tangential impulse magnitudes divided by the mass of one body. Tangential velocity changes by K jt, where K = 6 for disks and K = 7 for spheres including spin. With friction 0.4 all the models stop sliding, giving jn = 2.8 and jt = 2.4/K. At friction 0.05 sliding persists.

| Contact law at friction 0.05 | Normal impulse / mass (m/s) | Tangential impulse / mass (m/s) | Spin (rad/s) |
| --- | ---: | ---: | ---: |
| PhysJS default, disk | 2.800000 | 0.140000 | 0.560000 |
| PhysJS default, sphere | 2.800000 | 0.140000 | 0.700000 |
| Box2D and Rapier 2D | 2.800000 | 0.080000 | 0.320000 |
| Box3D and Rapier 3D | 2.800000 | 0.080000 | 0.400000 |
| Chrono NSC, sphere | 2.835192 | 0.141760 | 0.708798 |

Set the `frictionModel` field inside `solver` when creating the world. Each setting applies to rigid contact rows on both steppers and in workers.

- `'coulomb'` is the existing default. The tangential disk radius is μ times the entire normal impulse, including restitution.
- `'compression'` solves friction and rolling resistance during compression. Only contacts that carried positive normal impulse receive the separate normal restitution pass. In this test the friction budget is μ × 1.6, consistent with the measured Box and Rapier responses. The final normal pass does not re-solve the joint rows. Check joint drift when using this setting for impacts on constrained bodies.
- `'cone'` jointly projects the normal and two tangential impulses onto the friction cone using a diagonal effective-mass metric. The associated friction law couples sliding and normal separation. For the sliding test the normal impulse per mass is (5.6 + 2.4 μ)/(2 + K μ²), consistent with the measured Chrono response. This law can separate surfaces under tangential motion. Speculative contacts across a positive gap retain the ordinary disk projection.

The compression and cone settings reproduce the corresponding reference velocities to within 4e−7 m/s per component and spins to within 1.1e−5 rad/s across the two friction values. The largest angular difference occurs in the 3D Rapier sticking run. These bounds apply to isolated disks and spheres. More general inertia tensors, multi-contact friction and constrained rebounds require additional tests.
