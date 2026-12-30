# Sparse finite-rotation beams and shells

The sparse solvers use the element laws and node data of [spatial beams](SPATIAL_BEAMS.md) and [director shells](SPATIAL_SHELLS.md). They handle meshes beyond the 256-node dense limit. The [shaft example](../../examples/sparse-spatial-beam.ts) solves for equilibrium, removes the tip torque and integrates the first millisecond of release. Run `bun run build` then `bun examples/sparse-spatial-beam.ts`.

| Operation | Beam | Shell |
| --- | --- | --- |
| Version 1 scenario | [`sparse-spatial-beam`](../../examples/sparse-spatial-beam.yaml) | [`sparse-spatial-shell`](../../examples/sparse-spatial-shell.json) |
| Construct | `createSparseSpatialBeam(options)` | `createSparseSpatialShell(options)` |
| Static load increments | `solveSparseSpatialBeam(s, options)` | `solveSparseSpatialShell(s, options)` |
| Backward Euler | `stepSparseSpatialBeam(s, dt, options)` | `stepSparseSpatialShell(s, dt, options)` |
| Trial response | `sparseSpatialBeamResponse(s, u, q)` | `sparseSpatialShellResponse(s, u, q, r, t)` |

Use the existing `SpatialBeamOptions` and `SpatialShellOptions` objects or change the type of a version 1 JSON or YAML scenario. The trial pose defaults to the current displacement and quaternion arrays. The shell station defaults to the center. Responses include a full MathTS CSR internal tangent, forces, energies and section results. The internal tangent excludes external loads and inertia. The rotation helpers `spatialBeamRotation`, `spatialShellRotation` and current pressure query `spatialShellPressure` accept both forms.

This [four-panel strip](../../examples/sparse-spatial-shell.json) starts at rest with a total force of 1 N along Z on the tip edge.

```ts
import { readFileSync } from 'node:fs';
import { loadContinuum, stepSparseSpatialShell } from '@danielsimonjr/physjs';

const s = loadContinuum(readFileSync('examples/sparse-spatial-shell.json', 'utf8'));
if (s.type !== 'sparse-spatial-shell') throw Error('Expected sparse shell');
const result = stepSparseSpatialShell(s, 0.01, {
  steps: 10,
  linear: { ordering: 'NATURAL', relativeTolerance: 1e-9 },
});
console.log(s.displacement.at(-1), result.residual, result.linear.at(-1));
```

## Assembly and accuracy

Each Newton trial scatters its element blocks directly to triplets on free coordinates. The same assembly includes the spatial moment correction, rotating torques, shell pressure derivative, cohesive interface coupling and the angular increment Jacobian in dynamics. Forces on fixed coordinates remain available for reactions. Only small element blocks are dense. The solve uses the reduced CSR matrix and MathTS sparse LU with partial pivoting. These generally nonsymmetric matrices retain the complete derivatives under spatial rotation.

`SparseSpatialSolverOptions` accepts the dense Newton controls `steps`, `maxIterations`, `relativeTolerance` and `absoluteTolerance`. Additional `linear` controls apply to each Newton correction.

| Option | Default | Meaning |
| --- | --- | --- |
| `ordering` | `NATURAL` | Preserve node order. Try `MMD_AT_PLUS_A` or `COLAMD` if many factors fill in. |
| `relativeTolerance` | 1e−9 | Fraction of the right-hand-side norm. |
| `absoluteTolerance` | 1e−12 | Absolute floor on the free force and moment residual. |
| `maxRefinements` | 2 | Maximum extra solves with the same factors to reduce the actual residual. |

The solver recomputes ‖b − A x‖₂ in the original coordinates. It accepts the update if this norm is at most max(absoluteTolerance, relativeTolerance × ‖b‖₂). Each entry in `result.linear` gives the free DOF count, tangent `nonzeros`, combined L and U `factorNonzeros` including their diagonals, `residual`, `rhsNorm`, `tolerance` and triangular solve count `iterations`. A zero pivot or a failed residual check raises `SparseSolveError` with a report. Failure of an increment rolls back the complete call, including support, torque, pressure and cohesive histories. Input targets remain available for retry.

Keep adjacent nodes nearby in the numbering of long strips and shafts. Storage depends on the triplet count and LU fill. Highly connected meshes, poor ordering and pivoting can make the factors expensive. Sparse indices are signed 32-bit. A small residual alone cannot establish uniqueness. Check restraints, refine the mesh and reduce increments near unstable branches. Use fixed increments or [adaptive stepping](ADAPTIVE_SPATIAL.md). These solvers use isotropic lumped rotary inertia and the same element and rotation limits as the dense models.

## Verification

Run `cd functions && bun test tests/sparse-spatial.test.ts`. The [tests](../../functions/tests/sparse-spatial.test.ts) compare dense and sparse tangents at identical poses, then compare equilibria, transient responses and rollback. They include rotating torque on a moving support, a curved panel, a pressure-loaded laminate and irreversible delamination.

### Scaling and analytical checks

A 1 m shaft with GJ = 1.2 N m² and rotary mass per unit length 0.003 kg m twists by 1.5 rad at 1.8 N m. The shaft is clamped at one end and carries the local torque at the other. Release it for a single backward Euler step of 1 ms. The torsional wave speed is 20 m/s. For n equal members the homogeneous correction to the initial twist at node j is proportional to sinh(j k), where cosh k = 1 + 1/(2 (0.02 n)²). The free tip has half the interior rotary mass. Its angle is 1.5 (1 − tanh(n k)/(n sinh k)) rad. The continuum limit for this time step is 1.47 rad.

| Members | Free DOFs | Static CSR / LU entries | Release CSR / LU entries | Released tip (rad) |
| ---: | ---: | ---: | ---: | ---: |
| 128 | 768 | 3,314 / 4,968 | 6,876 / 9,652 | 1.4705563373 |
| 256 | 1,536 | 6,642 / 9,744 | 13,788 / 19,380 | 1.4701420360 |
| 512 | 3,072 | 13,298 / 19,200 | 27,612 / 38,836 | 1.4700356990 |

The 512-member solve recovered the initial twist within 8 × 10⁻¹³ rad. All three release results agree with the discrete formula to 10⁻¹⁰ rad. Entry counts above use natural ordering. The tests also solve a 1 m square sheet with 16 × 16 panels, 289 nodes and 1,632 free DOFs. Clamp the x = 0 edge, use E = 60,000 Pa, thickness 0.1 m and zero Poisson ratio. The opposite edge carries 3000 λ (λ² − 1) N/m for λ = 1.002, with half weights at the corners. Every nodal displacement agrees with the affine extension within 10⁻¹⁰ m. Across three corrections the largest LU storage was 229,530 entries with natural row-by-row node order and 642,575 with `MMD_AT_PLUS_A`. Ordering performance depends on the mesh.

### Project Chrono 10.0.0

The sparse solver reproduces the [existing static beam comparisons](SPATIAL_BEAMS.md#project-chrono-1000). For an independent transient comparison, use the same 1 m `ChElementBeamEuler` cantilever, section, gravity, damping and sparse QR settings. Start from rest. Apply the loads immediately and use `ChTimestepperEulerImplicit` with maximum 60 iterations, absolute tolerance 1e−12 and relative tolerance 1e−10. Take 20 steps of 1 ms. For pure torsion apply 0.3 N m along the moving tip X axis. For combined loading also apply (0, −1, 0.75) N in world axes. The last two columns compare tip vectors by Euclidean norm at 20 ms.

| Members | Chrono pure twist (rad) | Absolute twist difference (rad) | Combined displacement difference (m) | Combined rotation difference (rad) |
| ---: | ---: | ---: | ---: | ---: |
| 4 | 0.1044459552 | 4.16e−17 | 4.49e−5 | 5.67e−4 |
| 8 | 0.0993152910 | 5.55e−17 | 1.19e−4 | 9.08e−4 |
| 16 | 0.1000402134 | 2.78e−17 | 1.48e−4 | 1.01e−3 |

Pure torsion agrees to roundoff. The combined-load differences grow over this refinement range. At 16 members the Y displacements are −0.002610204 m in Chrono and −0.002479273 m in PhysJS. The sparse and dense PhysJS velocities agree within 10⁻⁹ in the same run. The different element and inertia formulations remain relevant when interpreting a transient comparison.

For the JSON strip above the Z tip displacement at 10 ms is 0.016421102 m. The [Chrono Reissner strip](SPATIAL_SHELLS.md) gave 0.016261703 m. The corresponding Y rotations were −0.054429136 and −0.053838716 rad. These comparisons use isolated native measurements. The tests require no Chrono installation.
