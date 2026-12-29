# Pivot drift and load-bearing contacts

The [measurements](../../functions/tests/fixtures/mechanisms.json) come from independent runs of five external engines. Each capture was repeated and produced identical numbers on the same machine. The [test](../../functions/tests/reference-mechanisms.test.ts) compares both PhysJS steppers with the captures and with independent analytical bounds. To repeat the PhysJS check, build the workspace then run `cd functions && bun test tests/reference-mechanisms.test.ts`.

## Common conditions

Use the [impact experiment builds and runtime settings](REFERENCE_IMPACT.md#capture-settings) and a fresh world for each scene. Set gravity to −9.81 m/s² along Y. Start with identity orientations, no velocities, damping or sleep. Run 480 steps at 120 Hz. Box2D and Box3D use one substep per world step, Rapier uses its default four solver iterations and Chrono uses the default nonsmooth system with Bullet collision detection. PhysJS uses ten sweeps. Initial Z coordinates are zero. There was no motion out of the XY plane.

## Physical pendulum

Place a fixed support at the origin without a collider. Give a dynamic disk (2D) or solid sphere (3D) a radius of 0.1 m, density 10 and initial centre (sin 0.2, −cos 0.2) m. Connect the support and the bob at the origin using a revolute joint in 2D or a spherical joint in 3D. Rapier uses impulse joints and Chrono uses `ChLinkLockSpherical`. Measure the time between the first two crossings of x = 0 from positive to negative using linear interpolation. The drift is the maximum absolute departure of the bob's distance from the origin from 1 m.

For a physical pendulum of length L, mass m and central moment I, the exact period is
`2π √((L² + I/m)/(g L)) / AGM(1, cos(θ₀/2))`, where AGM is the arithmetic-geometric mean. Here I/m is 0.005 m² for the disk and 0.004 m² for the sphere. The respective periods are 2.01611484 s and 2.01511154 s. Both PhysJS periods differ from the analytical value by less than 26 µs. The table compares each reference with PhysJS in the corresponding dimension. Relative differences use the PhysJS period as denominator.

| Engine | Period (s) | Absolute difference (µs) | Relative difference (%) | Maximum drift (mm) |
| --- | ---: | ---: | ---: | ---: |
| PhysJS 2D | 2.01608920 | — | — | 0.02699 |
| Box2D | 2.01612311 | 33.90 | 0.00168 | 0.32919 |
| Rapier 2D | 2.01610875 | 19.55 | 0.00097 | 0.00094 |
| PhysJS 3D | 2.01508592 | — | — | 0.02701 |
| Box3D | 2.01511986 | 33.93 | 0.00168 | 0.32920 |
| Rapier 3D | 2.01510576 | 19.83 | 0.00098 | 0.00104 |
| Chrono | 2.01507392 | 12.00 | 0.00060 | 0.01819 |

Solving three hard anchor rows together reduced the maximum drift from 0.529 mm in 2D and 0.765 mm in 3D. Rapier still maintains a smaller radial error and its first crossing occurs about 3.14 ms later. The test bounds the initial phase, period and drift independently.

## Stack under gravity

In order of increasing height, add four disks or spheres of radius 0.5 m and density 1, at y = −0.5, 0.5, 1.5 and 2.5 m on the same vertical line. Fix the lowest body. Set friction and restitution to zero. Chrono uses a 0.03 m suggested envelope and 0.01 m safe margin. Measure the maximum absolute vertical speed over frames 361–480 and the greatest overlap among the three adjacent pairs at frame 480. No horizontal drift occurred. Exact initial alignment matters because the stack is unstable to lateral perturbations.

| Engine | Final top height (m) | Absolute top difference (mm) | Maximum final overlap (mm) | Peak speed in last second (mm/s) |
| --- | ---: | ---: | ---: | ---: |
| PhysJS 2D and 3D | 2.49995935 | — | 0.02710 | < 1e−12 |
| Box2D | 2.49255037 | 7.4090 | 4.41438 | 0.00908 |
| Box3D | 2.49255037 | 7.4090 | 4.41426 | 0.00905 |
| Rapier 2D and 3D | 2.49814701 | 1.8123 | 1.09774 | 0.03713 |
| Chrono | 2.49996213 | 0.0028 | 0.01674 | 0.02561 |

Relative to the initial 2.5 m top height, the final top height differs from PhysJS by up to 0.297%. The measurements include each body's final height and velocity. Absolute tolerances for the near-zero speeds and overlaps avoid division by zero. These tests say little about lateral stability, frictional stacks or convergence under larger loads.
