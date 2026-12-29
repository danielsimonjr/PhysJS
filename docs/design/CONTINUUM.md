# Structural, fluid and granular simulation

The CPU solvers use SI units and double precision. The optional [WebGPU particle stepper](WEBGPU_PARTICLES.md) runs fluid and granular models in single precision. Each solver owns an independent state and clock. JSON and YAML documents contain version 1, a type (`structure`, `sparse-structure`, `solid`, `plastic`, `planar-beam`, `frame`, `shell`, `peridynamics`, `fluid` or `granular`) and the corresponding options. Use `createContinuum` for typed initial conditions, `serializeContinuum` to save those conditions and `loadContinuum` for text. Planar beams store x, y and angle at each node. Three-dimensional displacement vectors use consecutive xyz triples. Frame and shell nodes also have three rotations. The rigid-body snapshot codec covers rigid worlds only.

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

## Sparse structural finite elements

The [two-element steel bar](../../examples/sparse.yaml) has the same extension as the single-element dense example. The middle node contributes to both elements. Assembly combines the shared stiffness entries in a MathTS compressed sparse row matrix.

```ts
import { readFileSync } from 'node:fs';
import {
  loadContinuum, solveSparseStatic, stepSparseStructure,
  structureEnergy, elementStress, SparseSolveError
} from '@danielsimonjr/physjs';

const mesh = loadContinuum(readFileSync('examples/sparse.yaml', 'utf8'), 'yaml');
if (mesh.type !== 'sparse-structure') throw Error('Expected a sparse structure');
try {
  const report = solveSparseStatic(mesh, { relativeTolerance: 1e-10 });
  console.log(report.iterations, report.residual, mesh.stiffness.nnz);
  console.log(mesh.displacement[6], mesh.reaction[0]); // 0.0001 m, −10000 N
  mesh.load.fill(0);
  stepSparseStructure(mesh, 1e-5, 'implicit-midpoint', { maxIterations: 200 });
  console.log(structureEnergy(mesh), elementStress(mesh));
} catch (error) {
  if (error instanceof SparseSolveError) console.error(error.report);
  throw error;
}
```

`createSparseStructure` uses the same nodes, zero-displacement supports, linear trusses, tetrahedra, gravity, point masses and damping as `createStructure`. The sparse path collects local contributions as coordinate triplets and directly assembles `stiffness` as a MathTS `CsrMatrix`. It keeps full rows for support reactions and extracts a free-axis sparse matrix for each solve. Diagonal inertia enters the free equations directly. No dense global stiffness, mass or reduced system is allocated. Peak storage depends on the number of element contributions as well as the final nonzero count. The CSR indices are 32-bit signed integers.

`solveSparseStatic(mesh, options)` solves K u = f on free components and clears velocity on success. `stepSparseStructure(mesh, dt, method, options)` defaults to backward Euler and also accepts `'implicit-midpoint'`. The unknown is the end or average velocity respectively. With h equal to dt for backward Euler and dt/2 for midpoint, the dynamic equations are

```text
[(1 + h α) M + h² K] x = M v + h (f − K u).
```

Both calls use MathTS preconditioned conjugate gradients. The initial guess is the current displacement for statics or velocity for dynamics, with zero used when the right hand side vanishes. Options are

| Option | Default | Meaning |
| --- | --- | --- |
| `preconditioner` | `'jacobi'` | Diagonal scaling. Use `'none'` to disable it. |
| `relativeTolerance` | 1e−9 | Relative to the free right hand side norm. |
| `absoluteTolerance` | 1e−12 | Absolute tolerance in N for statics and N s for dynamics. |
| `maxIterations` | twice the free DOF count, bounded to 100–10,000 | Maximum PCG iterations per call. |

The solver recomputes the Euclidean norm of b − A x before accepting a result. The larger of the absolute and relative bounds is the acceptance threshold. The returned report includes `iterations`, `residual`, `rhsNorm`, `tolerance`, `freeDofs`, reduced `nonzeros`, `converged` and `reason`. A nonpositive diagonal, solver breakdown, iteration limit or excessive recomputed residual raises `SparseSolveError` with a `report`. A failed solve leaves displacement, velocity, reactions and simulation time unchanged.

PCG assumes a symmetric positive-definite free system. Constrain rigid modes and mechanisms before a static solve. A small residual alone cannot certify uniqueness, especially under balanced loads. Jacobi scaling may converge slowly on slender meshes, large stiffness contrasts or near-incompressible material. Check both the residual and mesh convergence. The sparse formulation covers small-strain trusses and tetrahedra.

### Sparse vibration modes

Use `sparseStructureModes(mesh, count, options)` to find the lowest undamped frequencies of a sparse structure. Request at least one mode and at most the number of free axes. The [steel bar](../../examples/sparse.yaml) has two free axes.

```ts
import { readFileSync } from 'node:fs';
import { loadContinuum, sparseStructureModes, SparseModeError } from '@danielsimonjr/physjs';

const mesh = loadContinuum(readFileSync('examples/sparse.yaml', 'utf8'), 'yaml');
if (mesh.type !== 'sparse-structure') throw Error('Expected a sparse structure');
try {
  const { modes, report } = sparseStructureModes(mesh, 2);
  console.log(modes.map(mode => mode.frequency)); // 614.851 and 1484.382 Hz
  console.log(report.iterations, report.residuals, report.tolerances);
} catch (error) {
  if (error instanceof SparseModeError) console.error(error.report);
  throw error;
}
```

The solver extracts the free equations of K φ = λ M φ and applies the symmetric scaling A = M⁻¹ᐟ² K M⁻¹ᐟ² with lumped masses. It finds low eigenpairs of A using locally optimal block preconditioned conjugate gradients (LOBPCG). Each iteration combines current approximations, preconditioned residuals and previous search directions. Two passes of modified Gram–Schmidt remove dependent directions. MathTS `eigh` solves the small projected eigenproblem. For n free axes and block size b, working storage scales as O(nnz + nb + b²). The largest dense eigenproblem has dimension at most min(n, 3b). Keep b small compared with n on large models. Asking for the entire spectrum incurs dense costs.

Frequencies are √λ / (2π) in Hz. Shapes are mutually mass orthonormal with zeros on fixed axes. Their signs are arbitrary. Repeated frequencies admit multiple equivalent bases. Rigid modes and mechanisms count toward the requested total. Values within 32 machine epsilons times the infinity norm of A are treated as zero, so check scaling when resolving very soft modes. External loads, damping and the current deformed state do not affect these linear modes.

| Option | Default | Meaning |
| --- | --- | --- |
| `blockSize` | min(n, count + min(3, count)) | Number of retained vectors. Increase it to capture a cluster. |
| `maxIterations` | 160 | Maximum number of subspace expansions. |
| `relativeTolerance` | 1e−7 | Relative to λ. |
| `absoluteTolerance` | 128 machine epsilons times ‖A‖∞ | Absolute residual bound in s⁻², particularly important for zero modes. |
| `preconditioner` | `'ic0'` | Incomplete Cholesky with zero fill. Alternatives are `'jacobi'` and `'none'`. |

For each mass-normalized shape, the solver recomputes ‖M⁻¹ᐟ²(K φ − λ M φ)‖₂ on the free axes and requires it to be at most max(absoluteTolerance, relativeTolerance × λ). The report includes these `residuals`, their `tolerances`, the iteration count, block and largest subspace sizes, free dimension and reduced nonzero count. If incomplete Cholesky encounters a nonpositive or tiny pivot, it retries with a diagonal shift. The report gives that `shift` in s⁻². It affects only the preconditioner and preserves the original eigenproblem.

An iteration limit, rank breakdown or materially negative eigenvalue raises `SparseModeError` with a report. A converged residual measures accuracy of an approximate eigenpair. It cannot prove a particular eigenvalue was never missed. Increase the block size and compare results for closely spaced frequencies. The analysis leaves the structure unchanged in all cases.

### Sparse modal verification

The [regression tests](../../functions/tests/sparse-modes.test.ts) compare dense and sparse solutions, fixed and free chains, and two meshes from the [Chrono 10.0.0 build](REFERENCE_IMPACT.md#capture-settings). A fixed-free 1 m bar with E = 1000 Pa and ρ = 2 kg/m³ has discrete frequencies n √(E/ρ) sin((2j + 1)π/(4n)) / π for n equal members and j starting at zero. With 4096 members the first three frequencies agree within 10⁻⁹ relative error. The test checks the sine shapes as well. The free cube case verifies six rigid modes followed by a repeated positive frequency.

The [reference data](../../functions/tests/fixtures/chrono-modes.json) contain six frequencies and mass-normalized free shapes for each supported mesh. PyChrono supplied the mass and stiffness matrices. SciPy 1.17 `eigh(K, M)` computed the reference eigenpairs offline. To reproduce them, use the [two-tetrahedron setup](SOLID_MECHANICS.md#tetrahedral-mesh) with zero nodal loads. For the second case, use the same material and element on a 1 m cube split into 2 × 2 × 2 cells. Clamp the x = 0 face. Number nodes with x varying fastest, then y, then z. Split each cell into the six positively oriented tetrahedra along all permutations of coordinate steps from its lowest to highest corner. Use one thread, zero gravity, disabled mesh gravity, `ChSolverSparseQR` and a zero-load `DoStaticLinear` initialization. Export the free matrices with `WriteSystemMatrices(True, True, False, False, prefix, True)` and read the one-based row, column, value entries. The tests check all free components via the absolute mass inner product and allow 5 × 10⁻⁹ Hz error per frequency.

| Mesh | Free axes | First six frequencies in Hz, rounded |
| --- | ---: | --- |
| Two tetrahedra | 6 | 3.088647, 4.767842, 6.242570, 7.187953, 8.768742, 11.813627 |
| Clamped cube, 48 tetrahedra | 54 | 3.740773, 3.947786, 5.519532, 7.984263, 8.758075, 8.916461 |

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

Run `cd functions && bun test tests/continuum.test.ts tests/sparse-structure.test.ts tests/solid.test.ts tests/frame.test.ts tests/shell.test.ts tests/laminate.test.ts tests/peridynamics.test.ts`. The tests check the analytic bar extension and fundamental frequency, oscillator convergence, constant-stress tetrahedra in opposite orientations, pairwise momentum, viscous dissipation, off-centre fluid impacts, granular torque balance and equilibrium on a floor.

Sparse regressions compare both time integrators and static equilibrium to dense solves on mixed meshes. They also verify the displacement and energy of a 3,072-tetrahedron cube under uniform traction, a connected 1,024-element chain and a 49,152-degree-of-freedom set of parallel bars with 32,768 nonzero stiffness entries.
