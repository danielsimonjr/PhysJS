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
