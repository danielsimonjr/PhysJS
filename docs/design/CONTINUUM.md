# Structural, fluid and granular simulation

These CPU solvers use SI units and double precision. Each solver owns an independent state and clock. JSON and YAML documents contain version 1, a type (`structure`, `solid`, `frame`, `shell`, `peridynamics`, `fluid` or `granular`) and the corresponding options. Use `createContinuum` for typed initial conditions, `serializeContinuum` to save those conditions and `loadContinuum` for text. Runtime vectors use consecutive xyz triples. Frame and shell nodes also have three rotations. The rigid-body snapshot codec covers rigid worlds only.

## Structural finite elements

[Steel bar example](../../examples/truss.yaml)

```ts
import { readFileSync } from 'node:fs';
import { loadContinuum, solveStatic, elementStress, structureModes, stepStructure } from '@danielsimonjr/physjs';

const mesh = loadContinuum(readFileSync('examples/truss.yaml', 'utf8'), 'yaml');
if (mesh.type !== 'structure') throw Error('Expected a structure');
solveStatic(mesh);
console.log(mesh.displacement[3], mesh.reaction[0]); // 0.0001 m, -10000 N
console.log(elementStress(mesh)[0], structureModes(mesh)[0]?.frequency);
mesh.load[3] = 0; // release the stretched bar
stepStructure(mesh, 1e-5);
```

A node supplies its reference `position`, optional `fixed` booleans for each axis, optional point `mass` and persistent `load`. Elements reference zero-based node indices. Trusses take two nodes, Young's modulus `young` in Pa, `density` in kg/m³ and `area` in m². Tetrahedra take four nodes, `young`, `density` and Poisson's ratio `poisson` in (−1, 0.5). Set `gravity` explicitly to add self-weight to the initial load. It defaults to zero.

`createStructure` assembles the dense stiffness matrix K and a diagonal mass matrix M by distributing element mass equally to its nodes. Trusses use axial strain. Tetrahedra use constant strain with linear isotropic elasticity. `solveStatic` uses MathTS Cholesky factorization on free axes, resets velocities, and recovers the support reactions K u − f. The model needs enough supports to eliminate rigid motion and mechanisms. `stepStructure` applies backward Euler to M u″ + α M u′ + K u = f, where `damping` sets α in s⁻¹. This method damps high frequencies numerically. To preserve quadratic energy in undamped, unforced systems, use the second-order implicit midpoint rule with `stepStructure(mesh, dt, 'implicit-midpoint')`. Refine the time step until the response converges.

`structureEnergy` returns kinetic and elastic energy. `elementStress` recovers axial force and stress for trusses and Cartesian strain, stress and von Mises stress for tetrahedra. `structureModes` solves K φ = ω² M φ for undamped vibration and returns mass-normalized shapes and frequencies in Hz. This small-strain model supports up to 512 nodes because of dense storage and cubic factorization cost. Large rotations, buckling, plasticity, nonlinear contact and mesh generation require other formulations.

## Finite strain, frame and shell structures

[Finite-strain solids, beams and flat shells](SOLID_MECHANICS.md) covers hyperelastic tetrahedra, geometric trusses, beam bending and torsion, orthotropic laminates, membrane and plate response, implicit dynamics and how to check convergence. The example inputs are [solid.yaml](../../examples/solid.yaml), [frame.json](../../examples/frame.json), [shell.yaml](../../examples/shell.yaml) and [laminate.yaml](../../examples/laminate.yaml).

## Peridynamics

[Bond-based peridynamics](PERIDYNAMICS.md) covers the three-dimensional prototype microelastic brittle law, reference neighborhoods, support reactions, damage and irreversible fracture. Try the [tension example](../../examples/fracture.yaml).

## Smoothed particle hydrodynamics

[Fluid example](../../examples/fluid.json)

```ts
import { loadContinuum, fluidTimeStep, stepFluid, coupleFluid, step } from '@danielsimonjr/physjs';

const fluid = loadContinuum(await (await fetch('/examples/fluid.json')).text());
if (fluid.type !== 'fluid') throw Error('Expected fluid');
const dt = Math.min(1 / 1000, fluidTimeStep(fluid));
stepFluid(fluid, dt);
step(world, dt); // an existing 3D rigid world
coupleFluid(world, fluid, 0.035);
```

`createFluid` takes `positions`, optional `velocities`, uniform `particleMass`, support `radius` h, `restDensity`, `stiffness` c² in m²/s² and optional dynamic `viscosity` in Pa s. Gravity defaults to standard gravity along −Y. Optional `bounds` define minimum and maximum particle centre coordinates and a restitution coefficient in [0,1].

Density uses the 3D Poly6 kernel including the self term. Pressure is c² max(ρ − ρ₀, 0). Spiky pressure gradients and viscosity Laplacians produce equal and opposite pair forces. Both particle solvers use a uniform grid to visit neighboring pairs once. `stepFluid(state, dt, substeps)` applies semi-implicit Euler. `fluidTimeStep` estimates acoustic and viscous limits. Resolve the fastest boundary motion and forcing separately. Choose spacing, mass and h together so the interior kernel sum approximates the intended rest density.

`coupleFluid` is optional. Call it after each shared substep to project a particle sphere of the given physical radius out of active solids. Normal impulses account for rigid translation and spin and transfer momentum to dynamic bodies. The optional fourth argument filters collision and solver groups. Sensors are skipped. This discrete, frictionless contact model does not resolve a viscous boundary layer or continuous impacts. Box walls omit kernel support outside the box. Check convergence near walls before relying on computed pressures.

## Discrete elements

[Three grains example](../../examples/grains.yaml)

`createGranular` takes sphere `radius`, `particleMass`, `positions`, optional `velocities` and `spins` in rad/s, normal `stiffness` in N/m, optional normal `damping` in N s/m and Coulomb `friction`. Optional `bounds` are physical wall planes. Gravity defaults to standard gravity along −Y.

`stepGranular(state, dt, substeps)` advances equal spheres using non-attractive spring and dashpot contacts. Tangential friction is limited by both Coulomb friction and the impulse required to stop slip. Forces act at a shared point, including spin from tangential contact. No tangential spring history, rolling resistance, cohesion or nonspherical grains are modeled. Start with a substep much smaller than √(m/k) and the time to travel a particle radius. For the example, try `stepGranular(state, 0.001, 10)`.

## Validation

Run `cd functions && bun test tests/continuum.test.ts tests/solid.test.ts tests/frame.test.ts tests/shell.test.ts tests/laminate.test.ts tests/peridynamics.test.ts`. The tests check the analytic bar extension and fundamental frequency, oscillator convergence, constant-stress tetrahedra in opposite orientations, pairwise momentum, viscous dissipation, off-centre fluid impacts, granular torque balance and equilibrium on a floor.
