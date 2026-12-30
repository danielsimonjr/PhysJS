# Sparse planar beams and frames

Use `createSparsePlanarBeam(options)` or version 1 JSON or YAML with type `sparse-planar-beam`. The [planar beam node, member and load definitions](SOLID_MECHANICS.md#planar-beams-with-finite-rotation) work unchanged. Each node stores x and y translation in metres and an unwrapped rotation about z in radians. Applied forces use world axes. A shared node joins the ends rigidly.

Run `bun run build` followed by `bun examples/sparse-planar-beam.ts`. The [example](../../examples/sparse-planar-beam.ts) loads a [cantilever](../../examples/sparse-planar-beam.yaml) and a [frame with a moving roller](../../examples/sparse-planar-frame.json).

```ts
import { readFileSync } from 'node:fs';
import {
  loadContinuum, solveSparsePlanarBeam, sparsePlanarBeamResponse, stepAdaptive,
} from '@danielsimonjr/physjs';

const s = loadContinuum(readFileSync('examples/sparse-planar-beam.yaml', 'utf8'), 'yaml');
if (s.type !== 'sparse-planar-beam') throw Error('Expected a sparse planar beam');
const result = solveSparsePlanarBeam(s, { steps: 8 });
console.log(s.displacement.slice(-3), result.residual, result.linear.at(-1));
console.log(sparsePlanarBeamResponse(s).elements[0]?.moments);
s.load.fill(0);
const release = stepAdaptive(s, 0.002, { relativeTolerance: 0.01 });
console.log(s.displacement.at(-1), release.accepted);
```

The four-element cantilever bends under a 3 N transverse force and a 1 N m end moment. Its tip translates (−0.4500103, 0.7303301) m and turns 1.5660185 rad. The root section moment is 2.6499692 N m. Upon release, the adaptive solver takes ten accepted intervals to reach 2 ms and a tip angle of 1.5506891 rad. The separate frame mixes shear-corrected columns with Euler–Bernoulli rafters, gravity, an additional nodal mass and a prescribed support displacement. Moving the roller up 1 cm over twenty 1 ms steps gives a final vertical reaction of 21.35274 N.

## Assembly, integration and diagnostics

- `sparsePlanarBeamResponse(s, u)` returns elastic energy, the internal force vector, member results and the full Cartesian tangent in MathTS CSR format. It includes constraints' rows and columns, axial and geometric stiffness and the shear correction if specified. The trial displacement defaults to `s.displacement`. The query leaves the model unchanged.
- `solveSparsePlanarBeam(s, options)` ramps loads and fixed coordinates from their last accepted values. It recovers support reactions from the full internal actions. A static solve sets velocities to zero.
- `stepSparsePlanarBeam(s, dt, options)` uses backward Euler. The load stays constant over the interval. Fixed coordinates interpolate to their targets. Translational mass, rotary inertia and mass-proportional damping enter the effective tangent. Both planar solvers track the free displacement increments separately so tiny movements after large deflections retain precision when multiplied by the inertia term M/h².
- `stepAdaptive(s, dt, options)` supports [SDIRK2 and backward Euler](CONTINUUM.md#adaptive-implicit-dynamics). Supply linear controls under `newton.linear`. Absolute displacement and velocity tolerances apply to both translational and angular components. The report counts trial intervals and stage solves.

The Newton solve scatters member derivatives directly into free rows and columns. Only those entries reach the MathTS sparse LU solver. Static and fixed-step calls accept `SparsePlanarBeamSolverOptions` with the [same ordering, refinement and residual controls as spatial beams](SPARSE_SPATIAL.md#assembly-and-accuracy). Each entry of `result.linear` reports the actual residual norm, tolerance, free coordinates, CSR and factor entries and the number of solves with the factors. A singular or inaccurate correction raises `SparseSolveError`. A failed call leaves the motion, reactions, last accepted loads and clock intact, including when an earlier increment already converged.

## A large bending and release check

A clamped 1 m beam has E = 1000 Pa, area 1 m², second moment 0.001 m⁴, density 1 kg/m³ and shear rigidity 400 N. Apply an end moment of 0.6 N m in three increments. Its exact discrete equilibrium is an unstretched polygon. For n equal members and total angle θ = 0.6, let a = jθ/n and R = 1 / (2n sin(θ/(2n))). Node j has coordinates (R sin a, R (1 − cos a)) and angle a. The stored energy is 0.18 J.

Set `absoluteTolerance: 1e-8` on Newton and `linear: { relativeTolerance: 8e-8, absoluteTolerance: 1e-11 }` with natural node order. Remove the moment and take one 1 ms backward Euler step. Each pair below gives the reduced CSR and combined LU entries for the first correction of that phase.

| Members | Free coordinates | Loading CSR / LU | Release CSR / LU | Tip after release (rad) |
| ---: | ---: | ---: | ---: | ---: |
| 256 | 768 | 3,320 / 4,596 | 6,894 / 7,662 | 0.582264458 |
| 512 | 1,536 | 6,648 / 9,204 | 13,806 / 15,342 | 0.582227127 |
| 1,024 | 3,072 | 13,304 / 18,420 | 27,630 / 30,702 | 0.582217744 |

The [tests](../../functions/tests/sparse-planar-beam.test.ts) check all 1,025 node poses to 10⁻⁹ m and rad before release. They also compare the mixed frame against dense statics and dynamics, differentiate the deformed internal force vector to check the tangent and verify rollback after a failed factorization, an inaccurate correction, a collapsed chord and exhausted adaptive attempts.

A separate precision test fixes the tip position and frees its angle. The rotary stiffness is 4 N m/rad and rotary inertia is 1 kg m². Starting at 1 rad with zero angular velocity, a backward Euler step of h = 10⁻⁹ s gives angular velocity −4h/(1 + 4h²) rad/s. Both solvers recover this velocity to within 10⁻²¹ rad/s, even though the final angle rounds back to 1 rad.

## Project Chrono 10.0.0

[Independent native measurements](../../functions/tests/fixtures/chrono-planar-beam.json) store tip x and y displacements and z rotation. To reproduce the cases use Linux PyChrono 10.0.0 with a single-threaded `ChSystemSMC`, `ChSolverSparseQR`, zero gravity and zero damping. Use equally spaced `ChNodeFEAxyzrot` nodes along the 1 m x axis with identity orientation and the first node fixed. Connect them with `ChElementBeamEuler`, corotation and geometric stiffness enabled. Set `ChBeamSectionEulerSimple` to area 1, density 1, E = 1000, G = 400, Iyy = 0.002, Izz = 0.001 and J = 0.003 in SI units. Omit `shearRigidity` in PhysJS. Start each case from the undeformed beam. Load triples are (Fₓ, Fᵧ, Mz) in N, N and N m. The z axis is unchanged by planar rotation.

For statics use `ChStaticNonLinearAnalysis`, maximum 100 iterations and residual tolerance 10⁻¹⁰. PhysJS uses eight increments with `linear.relativeTolerance` of 10⁻⁸. For dynamics take twenty 1 ms steps from rest under the full load. Chrono uses `ChTimestepperEulerImplicit` with maximum 60 iterations and absolute and relative tolerances of 10⁻¹² and 10⁻¹⁰. PhysJS uses fixed-step backward Euler with default tolerances. Run `cd functions && bun test tests/sparse-planar-beam.test.ts` to compare the stored samples. The bounds below round up the largest Euclidean tip translation difference and absolute angular difference over the indicated meshes.

| Case | Members | Translation (m) | Rotation (rad) |
| --- | --- | ---: | ---: |
| Static (0, 0, π/2) | 4, 8, 16, 32, 64 | 2.34e−12 | 4.31e−12 |
| Static (−1, 2, −0.5) | 4, 8, 16, 32, 64 | 1.53e−4 | 2.66e−4 |
| Static (0, 3, 1) | 4, 8, 16, 32, 64 | 4.32e−4 | 5.65e−4 |
| Dynamic (1, 0, 0) | 4, 8, 16, 32 | 1.69e−16 | 0 |
| Dynamic (−1, 2, −0.5) | 4, 8, 16, 32 | 2.35e−4 | 7.60e−3 |
| Dynamic (0, 3, 1) | 4, 8, 16, 32 | 1.441e−3 | 1.251e−2 |

Under (0, 3, 1) with 64 members, the static tip y is 0.72475994 m in PhysJS, 0.72454990 m in Chrono and 0.72473918 m in the [extensible elastica solution](SOLID_MECHANICS.md#planar-beam-verification). At 20 ms with 32 members, the tip y is 0.02714059 m in PhysJS and 0.02571762 m in Chrono. Different corotational element and rotary inertia formulations affect mixed bending. Refining the mesh alone did not remove these discrepancies.

## Limits

The sparse model removes the 512-node dense cap. Sparse indices are signed 32-bit and memory depends on connectivity, ordering and pivot fill. Adjacent node numbering worked well on the tested strips. Long, finely subdivided Euler–Bernoulli beams can become ill-conditioned because transverse stiffness grows as the inverse cube of element length. In the 64-member quarter-turn example the default relative linear tolerance of 10⁻⁹ rejected a correction with a 2.41 × 10⁻¹⁰ residual and 1.96 × 10⁻¹⁰ target. Assess force and moment scales, residuals, mesh convergence and equilibrium before relaxing a tolerance. The shear correction models physical flexibility and changes the transient response.

Local rotations at either end must stay below π/2 relative to the current chord, and strains must remain small. This formulation omits plastic bending, self-contact, out-of-plane motion, follower loads and continuation through limit points.
