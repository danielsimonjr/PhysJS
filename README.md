# PhysJS

**A TypeScript physics engine built on [MathTS](https://github.com/danielsimonjr/MathTS).**

**Website** [PhysJS](https://danielsimonjr.com/PhysJS/) · [API reference](https://danielsimonjr.com/PhysJS/api/) · [Build the site](docs/README.md#website) · [Buy me a coffee](https://buymeacoffee.com/danielsimonjr)

[![npm version](https://img.shields.io/npm/v/@danielsimonjr/physjs.svg)](https://www.npmjs.com/package/@danielsimonjr/physjs)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

PhysJS simulates 2D and 3D rigid bodies with collision detection, friction, restitution, joints, queries and snapshot replay. Use the TypeScript stepper or opt into an AssemblyScript WebAssembly kernel. MathTS supplies physical constants, shape properties and quaternion operations.

The [engine comparison](docs/design/ENGINE_COMPARISON.md) tracks supported features, tests and remaining differences from Chrono, Rapier, Box2D and Box3D. PhysJS has no dependency on those engines.

| Task                                             | API and examples                                                                                                                                                                                       |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Move bodies, cast shapes and handle fast impacts | [Motion, CCD and contact callbacks](docs/design/MOTION.md)                                                                                                                                             |
| Build compounds, sensors and terrain             | [Collider geometry and groups](docs/design/COLLIDERS.md)                                                                                                                                               |
| Split concave shapes and edit voxel grids        | [Convex decomposition](docs/design/DECOMPOSITION.md), [voxel terrain](docs/design/COLLIDERS.md#editable-voxel-grids)                                                                                   |
| Select a broadphase or query an AABB tree        | [Dynamic and captured trees](docs/design/QUERY_INDEX.md)                                                                                                                                               |
| Drive a mechanism                                | [Joints and solver settings](docs/design/CONSTRAINTS.md), [URDF robot import](docs/design/URDF.md), [mimic joints](docs/design/URDF.md#mimic-joints)                                                   |
| Set up a multi-axis joint or a rotating winch    | [Generic joints](docs/design/GENERIC_JOINTS.md), [winch example](examples/winch.yaml)                                                                                                                  |
| Control a fixed or floating robot                | [Spherical joints, loop closures, inverse kinematics and contact](docs/design/MULTIBODY.md)                                                                                                            |
| Drive a hydraulic cylinder or a hoist            | [Hydraulics](docs/design/HYDRAULICS.md), [guided cables](docs/design/MULTIBODY.md#guided-cables)                                                                                                       |
| Simulate a vehicle and take measurements         | [Vehicle dynamics](docs/design/VEHICLE.md), [instruments](docs/design/INSTRUMENTS.md)                                                                                                                  |
| Record robot telemetry                           | [Clocked acquisition](docs/design/INSTRUMENTS.md#clocked-acquisition), [ROS 2 and MCAP](docs/design/ROS2.md)                                                                                           |
| Simulate wheels and tracks on soil               | [Tires](docs/design/VEHICLE.md), [tracks](docs/design/TRACKS.md), [soil](docs/design/SOIL.md)                                                                                                          |
| Parallelize collisions and constraint solving    | [Workers and contact recycling](docs/design/PARALLEL.md)                                                                                                                                               |
| Analyze structures and simulate particles        | [Adaptive structural dynamics, SPH and DEM](docs/design/CONTINUUM.md), [WebGPU compute](docs/design/WEBGPU_PARTICLES.md)                                                                               |
| Model deformation and fracture                   | [Plasticity, beams and layered shells](docs/design/SOLID_MECHANICS.md), [peridynamics](docs/design/PERIDYNAMICS.md)                                                                                    |
| Solve large rotations of 3D beams and shells     | [Spatial beams](docs/design/SPATIAL_BEAMS.md), [nonlinear shells](docs/design/SPATIAL_SHELLS.md), [adaptive time steps](docs/design/ADAPTIVE_SPATIAL.md), [peel tests](docs/design/COHESIVE_SHELLS.md) |
| Simulate rope, cloth and deformable solids       | [Soft bodies](docs/design/SOFT_BODIES.md), [mesh binding and picking](docs/design/SOFT_SKINS.md)                                                                                                       |
| Compare experimental results                     | [Impacts](docs/design/REFERENCE_IMPACT.md), [pendulums and stacks](docs/design/REFERENCE_MECHANISMS.md)                                                                                                |
| Record and inspect a run                         | [Populated Box recordings, command replay and diagnostic drawing](docs/design/DIAGNOSTICS.md)                                                                                                          |

## Quick start

```sh
npm install @danielsimonjr/physjs
# or
bun add @danielsimonjr/physjs
```

```ts
import { addBody, applyForce, createWorld, getPosition, step } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 }); // gravity [0, -9.80665, 0] from MathTS
const ball = addBody(world, {
  type: 'dynamic',
  mass: 1,
  inertia: [0.1, 0.1, 0.1],
  position: [0, 5, 0],
});
applyForce(world, ball, [2, 0, 0]); // newtons, for the next step only
step(world, 1 / 60);
getPosition(world, ball); // [x, y, z] in metres
```

Rotations are unit quaternions `[w, x, y, z]`, the MathTS convention. Body types, per-body fields, integrators and shapes are data tables in `core/src/catalog/`.

## Run a scenario

```ts
import { readFileSync } from 'node:fs';
import { createWasmStepper, loadScenario, uptMechanics } from '@danielsimonjr/physjs';

const source = readFileSync('examples/drop.yaml', 'utf8');
const { world, bodies } = loadScenario(source, 'yaml');
const advance = createWasmStepper();
for (let i = 0; i < 60; i++) advance(world, 1 / 120);
console.log(uptMechanics(world, bodies.get('left')!));
```

- [JSON and YAML scenarios](docs/design/SCENARIOS.md) compose reusable bodies and colliders into named instances with joints and [vehicle controllers with checkpoints](docs/design/VEHICLE_SCENARIOS.md).
- [Scalar and SIMD AssemblyScript integration](docs/design/WASM.md) preserves the TypeScript contact and joint solver.
- [fourJS, WebGL, WebGPU and WebRTC](docs/design/SCIENTIFIC_ENGINE.md) consume poses without changing the world.
- [UPT and Physlib](docs/design/TENSOR.md) expose classical observables and generate a conditional Lean theorem for a free particle.

## Packages

| Package                      | Directory    | Contents                                                                            |
| ---------------------------- | ------------ | ----------------------------------------------------------------------------------- |
| `@danielsimonjr/physjs`      | `functions/` | The public API: worlds, collisions, constraints, queries, scenarios and adapters    |
| `@danielsimonjr/physjs-core` | `core/`      | Types, data catalogs (body types, body fields, integrators, shapes), world defaults |

## The Lean proofs moved to UPT

The Lean 4 proofs of the Universal Physics Tensor bridge dictionaries that used to live here are now maintained in **[Universal-Physics-Tensor `lean/`](https://github.com/danielsimonjr/Universal-Physics-Tensor/tree/master/lean)**, which is canonical (merged with their full history in UPT 11.0.0). They were removed from PhysJS in 0.0.0; the tag [`lean-archive`](https://github.com/danielsimonjr/PhysJS/tree/lean-archive) marks the last PhysJS commit that changed them, and the git history keeps everything.

## Development

Start with the [architecture guide](docs/architecture/OVERVIEW.md).
Run `bun run tools:deps` to refresh the [architecture reports](docs/architecture/).
The alias `bun run tools:deps:full` includes the same test data.

```sh
bun install
bun run build
bun run docs:site
bun run test        # bun test in each package, then the root vitest suites
bun run typecheck
bun run lint
bun run format:check
```

## Contributing

Read the [contribution guide](CONTRIBUTING.md) before you change the engine.
For changes to a published package, run `bun run changeset` to add a [changeset](.changeset/README.md).
CI opens the release pull request.

See the [project changelog](CHANGELOG.md) for repository changes.
The [engine changelog](functions/CHANGELOG.md) and [core changelog](core/CHANGELOG.md) list package releases.

## License

[MIT](LICENSE)
