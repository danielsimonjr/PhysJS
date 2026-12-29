# Engine comparison and validation targets

PhysJS implements native TypeScript and AssemblyScript models. The comparison below identifies overlapping functionality and known gaps. It does not establish full feature parity, API compatibility, equivalent performance or numerical equivalence. The reference engines are absent from the runtime and development dependency trees.

## Comparison scope

| Reference | Available in PhysJS | Significant remaining differences |
| --- | --- | --- |
| [Chrono 10.0.0](https://github.com/projectchrono/chrono/tree/10.0.0/src) | Fixed and floating mechanisms, inverse dynamics and kinematics, rigid and compliant contacts, trusses, finite-strain solids, beams, static MITC4 shells, modal analysis, brittle bonds, SPH, granular DEM, ray-wheel drivetrain, ideal instruments and URDF import | Nonlinear beams and shells, inelastic and layered materials, sparse and adaptive stiff solvers, distributed and GPU FSI/DEM, tracked vehicles, deformable terrain and tyre models, photorealistic sensing, CAD, FMI, ROS, Synchrono and Chrono file formats |
| [Rapier 2D and 3D](https://github.com/dimforge/rapier/tree/475caa3ff4646fd9a796b67d14116256f4962bc7) | Rigid bodies, kinematics, motion locks, groups, sensors, hooks, coefficient mixing, projections, rotating casts and CCD, reduced-coordinate trees, drives, character slides, stairs, snapping and pushing, ray wheels and snapshots | Closed loops and spherical reduced joints, simultaneous joint and contact solve for reduced coordinates, full compound and rounded shape catalog, deformable geometry, parallel islands and cross-platform determinism |
| [Box2D 3.2.0](https://github.com/erincatto/box2d/blob/v3.2.0/include/box2d/box2d.h) | Native planar distance and contact manifolds, circles, capsules, convex polygons and one-sided chains with ghost vertices, movers, pogo, filters, springs, welds, motors, wheels, contact caching, conveyors, triggers, explosions, recordings and debug drawing | Manifold recycling without fresh narrowphase, exact chain ownership rules under topology edits, SIMD and job scheduling, event and recording formats |
| [Box3D 0.1.0](https://github.com/erincatto/box3d/blob/v0.1.0/include/box3d/box3d.h) | Spatial bodies, hulls, meshes, casts, angular momentum transport, parallel, motor, spherical, hinge, slider and wheel constraints, swing, twist and steering limits, suspension, replay and callbacks | Collision geometry and manifold equivalence, multithreaded world scheduling, performance counters and native binary replay |

[Independent impact measurements](REFERENCE_IMPACT.md) cover one unequal-mass collision in all five engines. Both PhysJS steppers are checked against measured data. Box3D reverses velocity a step later in this experiment. The other capabilities below have analytical or regression checks unless a separate reference experiment is linked.

## What to run

Use `bun install --frozen-lockfile`, `bun run build`, `bun run typecheck`, `bun run test`, `bun run lint` and `bun run format:check`. The tests check PhysJS against analytical results, invariants and regression cases. They do not load an upstream solver. Version changes should pass the same checks from a clean install.

| Capability | Guide | Evidence in the repository |
| --- | --- | --- |
| Impact response | [Reference settings and results](REFERENCE_IMPACT.md) | [External captures](../../functions/tests/fixtures/head-on.json), [comparison](../../functions/tests/reference-impact.test.ts) |
| Rotating sweeps and automatic stairs | [Motion](MOTION.md) | [Analytic impact times](../../functions/tests/rotation.test.ts), [orbital and stair regressions](../../functions/tests/collision-properties.test.ts), [characters](../../functions/tests/character.test.ts) |
| Native planar contacts and material response | [Colliders](COLLIDERS.md) | [2D witnesses](../../functions/tests/planar-contacts.test.ts), [seams](../../functions/tests/chain.test.ts), [materials](../../functions/tests/materials.test.ts), [contact persistence](../../functions/tests/persistence.test.ts) |
| Contact, casts, momentum and controlled movement | [Motion](MOTION.md), [query index](QUERY_INDEX.md) | [Motion and CCD](../../functions/tests/motion.test.ts), [mobility](../../functions/tests/mobility.test.ts), [solver](../../functions/tests/solver.test.ts) |
| Shapes, compound mass, interaction masks and surfaces | [Colliders](COLLIDERS.md) | [Interactions](../../functions/tests/interactions.test.ts), [terrain](../../functions/tests/terrain.test.ts) |
| Motors, steering, limits and reactions | [Constraints](CONSTRAINTS.md) | [Constraint cases](../../functions/tests/constraints.test.ts), [controls](../../functions/tests/joint-controls.test.ts), [springs](../../functions/tests/joint-springs.test.ts) |
| Articulated mechanisms | [Multibody dynamics](MULTIBODY.md) | [Kinematics, forces, momentum and drives](../../functions/tests/multibody.test.ts) |
| Finite elements and fracture | [Solid mechanics](SOLID_MECHANICS.md), [peridynamics](PERIDYNAMICS.md) | [Finite strain](../../functions/tests/solid.test.ts), [frames](../../functions/tests/frame.test.ts), [shells](../../functions/tests/shell.test.ts), [brittle bonds](../../functions/tests/peridynamics.test.ts) |
| Fluid, structural and granular simulation | [Scientific solvers](CONTINUUM.md) | [Numerical checks](../../functions/tests/continuum.test.ts) |
| Vehicle, robotics and sensing | [Driveline](VEHICLE.md), [URDF](URDF.md), [instruments](INSTRUMENTS.md) | [Vehicle dynamics](../../functions/tests/vehicle.test.ts), [robot import](../../functions/tests/urdf.test.ts), [measurements](../../functions/tests/instruments.test.ts) |
| Diagnostics and deterministic restart | [Replay](DIAGNOSTICS.md) | [Playback](../../functions/tests/diagnostics.test.ts), [backend checks](../../functions/tests/wasm.test.ts) |

## Further validation

1. Extend the measured trajectories to oblique impacts, stacked-body penetration, pendulum period and joint drift. Report absolute and relative errors separately. Keep reference packages outside the workspace.
2. Check accelerated angular CCD on jointed bodies and seam behavior on tessellated slopes in 3D. Benchmark broadphase and island scheduling for sparse, dense and sleeping scenes.
3. For new scientific models, require mesh and timestep convergence studies, conservation and dissipation checks and representative experimental or independently computed benchmarks. A passing rigid-body suite cannot validate continuum or vehicle models.
