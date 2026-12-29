# Engine comparison and validation targets

PhysJS implements native TypeScript and AssemblyScript models. The comparison below identifies overlapping functionality and known gaps. It does not establish full feature parity, API compatibility, equivalent performance or numerical equivalence. The reference engines are absent from the runtime and development dependency trees.

## Comparison scope

| Reference | Available in PhysJS | Significant remaining differences |
| --- | --- | --- |
| [Chrono 10.0.0](https://github.com/projectchrono/chrono/tree/10.0.0/src) | Multibody constraints, rigid and compliant contacts, principal inertia, small-strain truss and tetrahedral FEA, modes, stress recovery, SPH, discrete coupling, granular DEM, ray-wheel drivetrain, ideal instruments and a URDF subset | Nonlinear shells, beams and solids, material libraries, adaptive stiff solvers, peridynamics, distributed and GPU FSI/DEM, tracked vehicles, terrain and tyre models, photorealistic sensors, CAD, FMI, ROS, Synchrono and Chrono file formats |
| [Rapier 2D and 3D](https://github.com/dimforge/rapier/tree/475caa3ff4646fd9a796b67d14116256f4962bc7) | Rigid bodies, kinematics, motion locks, groups, sensors, contact hooks, casts and projection, translational CCD, joint drives, slide and snap character motion, ray wheels and snapshots | Reduced-coordinate multibodies, full compound and rounded shape catalog, automatic stairs and obstacle pushing, nonlinear rotational CCD, deformable geometry, parallel islands and cross-platform determinism |
| [Box2D 3.2.0](https://github.com/erincatto/box2d/blob/v3.2.0/include/box2d/box2d.h) | Planar circles, capsules, convex polygons and chains, queries, motors, wheels, constraints, contact impulses, triggers, explosions, recordings and debug drawing | Native 2D manifold generation, one-sided ghost-edge smoothing, mover and pogo constraints, contact recycling, SIMD and job scheduling, event and recording formats |
| [Box3D 0.1.0](https://github.com/erincatto/box3d/blob/v0.1.0/include/box3d/box3d.h) | Spatial bodies, hulls, meshes, collision queries, angular momentum transport, parallel, motor, spherical, hinge, slider and wheel constraints, replay and contact callbacks | Full spherical and wheel limits, exact collision geometry and manifold equivalence, multithreaded world scheduling, performance counters and native binary replay |

## What to run

Use `bun install --frozen-lockfile`, `bun run build`, `bun run typecheck`, `bun run test`, `bun run lint` and `bun run format:check`. The tests check PhysJS against analytical results, invariants and regression cases. They do not load an upstream solver. Version changes should pass the same checks from a clean install.

| Capability | Guide | Evidence in the repository |
| --- | --- | --- |
| Contact, casts, momentum and controlled movement | [Motion](MOTION.md), [query index](QUERY_INDEX.md) | [Motion and CCD](../../functions/tests/motion.test.ts), [mobility](../../functions/tests/mobility.test.ts), [solver](../../functions/tests/solver.test.ts) |
| Shapes, compound mass, interaction masks and surfaces | [Colliders](COLLIDERS.md) | [Interactions](../../functions/tests/interactions.test.ts), [terrain](../../functions/tests/terrain.test.ts) |
| Motors, steering, limits and reactions | [Constraints](CONSTRAINTS.md) | [Constraint cases](../../functions/tests/constraints.test.ts) |
| Fluid, structural and granular simulation | [Scientific solvers](CONTINUUM.md) | [Numerical checks](../../functions/tests/continuum.test.ts) |
| Vehicle, robotics and sensing | [Driveline](VEHICLE.md), [URDF](URDF.md), [instruments](INSTRUMENTS.md) | [Vehicle dynamics](../../functions/tests/vehicle.test.ts), [robot import](../../functions/tests/urdf.test.ts), [measurements](../../functions/tests/instruments.test.ts) |
| Diagnostics and deterministic restart | [Replay](DIAGNOSTICS.md) | [Playback](../../functions/tests/diagnostics.test.ts), [backend checks](../../functions/tests/wasm.test.ts) |

## Further validation

1. Capture independent reference trajectories in SI units with source version, timestep, inertia, world scale, material mixing and solver settings. Keep reference packages outside the workspace. Compare rigid impact impulse, stacked-body penetration, pendulum period and joint drift, reporting absolute and relative errors separately.
2. Bound the angular CCD error on a rotating thin blade and add a continuous rotation sweep. Check seams with sliding bodies on a tessellated slope. Benchmark broadphase and island scheduling for sparse, dense and sleeping scenes.
3. For new scientific models, require mesh and timestep convergence studies, conservation and dissipation checks and representative experimental or independently computed benchmarks. A passing rigid-body suite cannot validate continuum or vehicle models.
