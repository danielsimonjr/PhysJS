# Elastic and plastic solids, beams and flat shells

These models use SI units and the version 1 [continuum file format](CONTINUUM.md). Their clocks advance only during time integration. External loads remain constant until you change the load buffer. The dense systems are intended for small meshes.

## Finite-strain solids

The [compression example](../../examples/solid.yaml) pushes the free vertex of a tetrahedron toward its fixed face. The first undamped Newton trial would invert the element.

```ts
import { readFileSync } from 'node:fs';
import { loadContinuum, solveSolid, solidResponse, stepSolid } from '@danielsimonjr/physjs';

const s = loadContinuum(readFileSync('examples/solid.yaml', 'utf8'), 'yaml');
if (s.type !== 'solid') throw Error('Expected a solid');
const report = solveSolid(s);
console.log(report.residual, report.backtracks, s.reaction[0]); // about 1500 N at the support
const e = solidResponse(s).elements[0];
if (e?.type === 'tetra') console.log(e.jacobian, e.stress[0][0]);
s.load.fill(0);
stepSolid(s, 0.001, { steps: 4 });
```

`createSolid` takes the same reference nodes, trusses, tetrahedra, [eight-node bricks](HEXAHEDRA.md), point masses, loads, gravity and damping as `createStructure`. A mesh may mix these elements. The optional `material` selects the common solid constitutive law. Young's modulus and Poisson's ratio determine each element's Lamé coefficients λ and μ. Tetrahedra use four linear shapes by default or [ten quadratic shapes](QUADRATIC_TETRAHEDRA.md) with `order: 2`. The reference volume, mass and shape gradients at each integration point stay fixed while the deformation gradient F = I + Σ uₐ ⊗ ∇Nₐ changes with displacement. J = det F is the local volume ratio.

- `neo-hookean` is the default. Its energy per reference volume is μ (F ∶ F − 3) / 2 − μ log J + λ (log J)² / 2.
- [`mooney-rivlin`](MOONEY_RIVLIN.md) uses two isochoric invariants and a quadratic volume penalty. Use `mooneyRivlin(c10,c01,bulkModulus?)` to set the element fields.
- `stvk` uses Saint Venant–Kirchhoff elasticity with Green strain E = (FᵀF − I) / 2 and energy μ E ∶ E + λ tr(E)² / 2. This law is objective under finite rotations but can soften unrealistically in compression.
- [`corotational`](COROTATIONAL_SOLIDS.md) uses the local polar rotation and elastic Biot strain. The optional `corotation: 'chrono-10'` reproduces the evolving four-corner frame on ten-node tetrahedra, including its distinct stiffness geometry and mass. On bricks it uses one centroid-based frame per cell.
- Trusses use current length l, reference length L, reference area A and axial strain (l − L) / L. Tension is Young's modulus times A times axial strain. Changes in direction contribute to the tangent.

`solidResponse(s, displacement)` evaluates stored energy in joules, internal nodal forces in N, their analytic tangent in N/m, and element results without advancing time. The optional trial vector defaults to the current displacement. For each volume element, `piola` is the first Piola–Kirchhoff stress P per reference area. The true stress `stress` is P Fᵀ / J. Both use Pa. In the Chrono 10 element-frame convention the forces can differ from the energy gradient and the stress push-forward can be nonsymmetric. Element results describe the parametric center. Use [`solidStressAt`](QUADRATIC_TETRAHEDRA.md#sampling-and-face-loads) to evaluate any point in a tetrahedron or [brick](HEXAHEDRA.md#face-loads-and-fields).

`solveSolid` solves equilibrium on free axes using pivoted LU and a backtracking Newton iteration. `steps` ramps all applied loads, including gravity, in equal fractions from zero to full load. Fixed components hold their current displacement throughout, so you can impose a support offset before solving. Static convergence clears velocities. `stepSolid(s, dt)` uses backward Euler with lumped or [consistent mass](CONSISTENT_MASS.md) and mass-proportional damping. In dynamics `steps` divides dt into equal time intervals under full load.

Each increment stops once the free force residual norm falls below `absoluteTolerance` in N plus `relativeTolerance` times its initial norm. Both default to 1e−9. The default limit is 30 Newton corrections per increment. A report gives total accepted corrections, rejected trial steps and the final residual norm. Inverted or collapsed elements are inadmissible. Failure leaves the input state unchanged. Retry with smaller load increments or time steps and check supports. Load control may fail at buckling or a limit point. Linear tetrahedra can lock close to incompressibility. These elastic elements lack plasticity and self-contact.

`solidModes(s)` solves the undamped eigenproblem at the current configuration, including geometric stiffness by default. The Chrono 10 convention holds element rotations fixed for modal analysis. First equilibrate the mesh to study small vibrations under prestress. Negative eigenvalues beyond roundoff indicate instability and cause a range error.

### Sparse finite-strain solids

Use `createSparseSolid` with the same options as `createSolid`, or set the version 1 JSON or YAML scenario type to `sparse-solid`. Both paths support the same truss, tetrahedron and brick elements, neo-Hookean, Saint Venant–Kirchhoff, Mooney–Rivlin and corotational materials, load stepping and support offsets. The [mixed example](../../examples/sparse-solid.yaml) combines two tetrahedra and an axial member. Its last node carries a point mass.

```ts
import { readFileSync } from 'node:fs';
import {
  loadContinuum, solveSparseSolid, sparseSolidResponse, sparseSolidModes, stepSparseSolid,
} from '@danielsimonjr/physjs';

const s = loadContinuum(readFileSync('examples/sparse-solid.yaml', 'utf8'), 'yaml');
if (s.type !== 'sparse-solid') throw Error('Expected a sparse solid');
const report = solveSparseSolid(s);
console.log(report.iterations, report.linear.map(r => r.iterations)); // 3, [6, 6, 6]
console.log(s.displacement[11]); // about 0.022555 m
console.log(sparseSolidResponse(s).tangent.nnz); // full tangent with supported axes
console.log(sparseSolidModes(s, 2).modes.map(m => m.frequency)); // about 1.435 and 2.480 Hz
s.load.fill(0);
stepSparseSolid(s, 0.01, { steps: 2, linear: { relativeTolerance: 1e-10 } });
```

`sparseSolidResponse(s, displacement)` evaluates the elastic energy, nodal force vector and element stresses at the supplied displacement or current state. Its full tangent is a MathTS compressed sparse row (CSR) matrix. `sparseSolidModes` applies the [sparse modal solver](CONTINUUM.md#sparse-vibration-modes) to that tangent at the current configuration, including geometric stiffness for the pointwise models and frozen element rotations for the Chrono 10 convention. Equilibrate the mesh before interpreting prestressed frequencies.

During a solve, the element routines accumulate tangent entries only for free rows and columns. They evaluate internal forces on all axes for reaction recovery. If h is a backward Euler step, each free diagonal also receives m (1/h + α) / h for mass m and mass-proportional damping α. The sparse path avoids global dense matrices and keeps the reduced tangent sparse throughout the Newton solve. Assembly storage includes the element contributions before duplicate entries are combined. Connectivity, sparsity pattern, the number of free axes and the iteration count all affect runtime.

The outer Newton controls and residual reports match the dense path. Solids with a [Chrono 10 ten-node corner frame](COROTATIONAL_SOLIDS.md#matching-the-chrono-10-corner-frame) or [brick frame](HEXAHEDRA.md#integration-and-solver-choices) require sparse LU because their tangent is generally nonsymmetric. All other meshes use MathTS MINRES on the symmetric tangent A for each Newton correction. This permits indefinite geometric stiffness in compression. The default `linear.preconditioner` is `'jacobi'`, with Dᵢᵢ = 1/√|Aᵢᵢ| or 1 on a zero diagonal. The solver computes (DAD)y = D b and returns Δu = Dy. Set `linear.preconditioner` to `'none'` for unit scaling. The solver recomputes ‖b − A Δu‖₂ in N and requires it to be at most the larger of `linear.absoluteTolerance` (default 10⁻¹² N) and `linear.relativeTolerance` (default 10⁻⁹) times ‖b‖₂. The default `linear.maxIterations` is twice the free dimension bounded to 100–10000.

The result's `linear` array gives a [sparse solve report](CONTINUUM.md#sparse-structural-finite-elements) for each accepted Newton correction. An unsuccessful linear solve raises `SparseSolveError` with its residual report. A failed increment leaves the whole call uncommitted. [Adaptive integration](CONTINUUM.md#adaptive-implicit-dynamics) also accepts sparse solids. Use `stepAdaptive(s, dt, { newton: { linear: { maxIterations: 500 } } })` to control its stage solves. The controller retries failed linear solves at a smaller time step.

A small residual does not establish uniqueness or stability. Constrain mechanisms and inspect the tangent near buckling. The dense formulation remains useful for small problems and as a reference. The sparse path has the same element limitations, including volumetric locking near incompressibility. Sparse beam and shell bending are outside this model. The [sparse J2 model](#sparse-j2-plasticity) supports small-strain plastic flow.

#### Accuracy and workload

The [regression tests](../../functions/tests/sparse-solid.test.ts) compare element forces and stresses, every tangent entry, finite differences, static and transient displacements, reactions and prestressed frequencies for the neo-Hookean and Saint Venant–Kirchhoff laws. The [corotational checks](COROTATIONAL_SOLIDS.md#independent-checks) also measure internal moments and compare native Chrono 10.0.0 forces and motion. On the [35 ms compression benchmark](CONTINUUM.md#adaptive-integration-checks) with relative time tolerance 10⁻⁵, the sparse and dense displacements differed by less than 4 × 10⁻¹⁵ m. Both were within 0.054 mm of the independent Radau and DOP853 solution.

For a larger analytical check, divide a unit cube into n³ cells with six tetrahedra per cell. Restrain the normal component on each coordinate plane through the origin. Apply uniform outward nominal traction on the other three faces. With μ = λ = 2400 Pa and stretch a = 1.1, the neo-Hookean traction is 2400 (a − 1/a + 3 ln(a)/a) Pa. The exact displacement is 0.1 times each reference coordinate and the volume ratio is a³.

The following counts come from one Bun run with the default settings. Each sparse solve took four Newton corrections. The MINRES counts are the iterations per correction. The dense column gives the square of the free dimension, including the theoretical count for the largest case, which exceeds the dense 512-node limit.

| n | Tetrahedra | Free axes | Dense entries | Peak reduced CSR entries | MINRES iterations | Largest displacement error (m) |
| ---: | ---: | ---: | ---: | ---: | --- | ---: |
| 2 | 48 | 54 | 2916 | 1026 | 12, 12, 12, 13 | 6.94 × 10⁻¹⁷ |
| 4 | 384 | 300 | 90000 | 8652 | 33, 32, 33, 29 | 5.56 × 10⁻¹⁷ |
| 8 | 3072 | 1944 | 3779136 | 69552 | 71, 67, 67, 57 | 1.12 × 10⁻¹⁶ |

The dense and sparse solutions on the first two meshes agreed within 7 × 10⁻¹⁷ m. The largest sparse mesh had a final free residual of 6.90 × 10⁻¹³ N or less. The tests allow 10⁻¹⁰ m displacement error on that mesh to accommodate floating-point variation.

## Pressure-dependent plasticity

For confinement-dependent strength, set `druckerPrager` on individual tetrahedra or bricks. Set [`dilationAngle`](DRUCKER_PRAGER.md#independent-dilation) in radians to control irreversible volume change independently. A non-associated material anywhere in the model selects residual-based Newton iterations with LU, including the sparse small-strain path. The [Drucker–Prager guide](DRUCKER_PRAGER.md) covers calibration, small and finite strains, sparse assembly, loading examples and measured Chrono 10 force differences. The following J2 models remain the default.

## Small-strain J2 plasticity

The [two-bar example](../../examples/plastic.yaml) pulls two bars in series to 110 N. Both stretch elastically. Only the first yields, leaving a permanent 1 mm extension when unloaded.

```ts
import { readFileSync } from 'node:fs';
import { loadContinuum, solvePlastic, plasticResponse } from '@danielsimonjr/physjs';

const s = loadContinuum(readFileSync('examples/plastic.yaml', 'utf8'), 'yaml');
if (s.type !== 'plastic') throw Error('Expected a plasticity model');
solvePlastic(s, { steps: 5 });
console.log(s.displacement[6], plasticResponse(s).dissipated); // 0.0032 m, 0.1 J
s.load.fill(0);
solvePlastic(s, { steps: 4 });
console.log(s.displacement[6]); // 0.001 m
```

`createPlastic` accepts the same geometry, supports, loads and masses as `createStructure`. Add a positive `yieldStress` σ₀ and optional nonnegative `hardening` H to each truss, tetrahedron or brick, both in Pa. H measures the increase in yield stress per unit equivalent plastic strain α. Omit H for perfect plasticity. New models begin stress free. Version 1 JSON and YAML scenarios of type `plastic` describe initial conditions. Reuse the same model to retain the converged plastic history between calls.

Set a node's optional `prescribed` xyz displacement in metres on fixed axes. Change the corresponding entries in `s.prescribed` to move supports after creation. The [shear example](../../examples/plastic-shear.json) imposes 3 mm of lateral displacement over 1 m. Its shear stress reaches 100 / √3 Pa. Setting `s.prescribed[6] = -0.003` and solving again reverses the yield direction.

- `solvePlastic(s, { steps })` ramps from the last accepted loads and displacements to the new load and support targets. Static equilibrium clears velocities.
- `stepPlastic(s, dt, { steps })` uses backward Euler with lumped or [consistent mass](CONSISTENT_MASS.md) and mass-proportional damping. Loads remain constant during dt and support targets interpolate linearly. Dynamic support reactions include inertia and damping.
- Both return the Newton report described above. Each trial uses the history of the preceding converged increment. The solver commits the complete sequence together. On failure, time, displacements, velocities, reactions, accepted loads and plastic history stay unchanged. The caller's targets remain available for retry.

For varying strain fields, [ten-node tetrahedra](QUADRATIC_PLASTICITY.md) retain 14 independent integration histories and [bricks](HEXAHEDRA.md) retain eight. Each linear tetrahedron has one constant strain tensor ε = sym ∇u. The trial deviatoric stress is s = 2μ dev(ε − εᵖ), with equivalent stress q = √(3 s ∶ s / 2). The yield radius is σ₀ + Hα. If q exceeds the radius, the return increment Δα is the excess divided by 3μ + H. The plastic strain increases by 3 Δα s / (2q). The corrected stress keeps the trial hydrostatic part. The truss uses signed axial plastic strain and divides the excess absolute stress by E + H. Its post-yield axial modulus is E H / (E + H).

`plasticResponse(s, displacement)` evaluates a trial without changing the model. It returns internal nodal forces, the consistent tangent and per-element total, elastic and plastic strains, stress, equivalent stress, updated yield stress and equivalent plastic strain. Tensor entries use world axes and tensorial shear. Truss force and stress are positive in tension. The optional displacement defaults to the converged state, where the trial `increment` vanishes and points on the yield surface use the elastic unloading tangent. `elastic`, `hardening` and `dissipated` are volume integrals of recoverable elastic energy density, Hα²/2 and σ₀α respectively, in joules.

Use small strains and rotations. This rate-independent model uses linear isotropic hardening. The dense solver accepts up to 512 nodes. It omits kinematic hardening, damage and finite-strain plastic flow. A perfectly plastic member can lose stiffness under force control. Prescribe displacement to follow a yield plateau. Use smaller increments to resolve changes in loading direction.

### Sparse J2 plasticity

Use `createSparsePlastic` with the same `PlasticOptions` as `createPlastic`, or choose `sparse-plastic` in a version 1 JSON or YAML scenario. The [example tetrahedron](../../examples/sparse-plastic.yaml) has a 1 m edge on each coordinate axis. Applying 110 / 6 N at the x tip gives 110 Pa uniaxial tension.

```ts
import { readFileSync } from 'node:fs';
import { loadContinuum, solveSparsePlastic, sparsePlasticResponse } from '@danielsimonjr/physjs';

const s = loadContinuum(readFileSync('examples/sparse-plastic.yaml', 'utf8'), 'yaml');
if (s.type !== 'sparse-plastic') throw Error('Expected a sparse plastic model');
const report = solveSparsePlastic(s, { steps: 3, linear: { relativeTolerance: 1e-10 } });
console.log(report.linear.map(r => r.residual)); // free force residuals in N
console.log(s.displacement[3], s.history[0]!.equivalentPlasticStrain); // 0.0021 m, 0.001
s.load.fill(0);
solveSparsePlastic(s, { steps: 3 });
console.log(s.displacement[3], sparsePlasticResponse(s).dissipated); // 0.001 m, about 0.01667 J
```

`sparsePlasticResponse(s, displacement)` evaluates the same return mapping and energy terms as `plasticResponse` and returns a full CSR tangent. The optional displacement defaults to the current one. Trial responses leave the committed plastic strain and hardening unchanged. Both `solveSparsePlastic(s, options)` and `stepSparsePlastic(s, dt, options)` assemble only the free tangent entries, including the derivative of the radial return during plastic loading. They use the same [MINRES controls and residual reports](#sparse-finite-strain-solids) as sparse hyperelastic solids. A singular tangent can prevent a load-controlled solve even when a displacement-controlled equilibrium exists. A failed solve discards every increment in the call.

`stepSparsePlastic` integrates with backward Euler. For adaptive backward Euler, use `stepAdaptive(s, dt, { strainTolerance: 1e-7, newton: { linear: { maxIterations: 500 } } })`. Each full step and pair of half steps starts from the last accepted material history. The error estimate includes every component of plastic strain and the equivalent plastic strain, even on elements where all displacements are prescribed. Rejected trials contribute no permanent deformation or dissipation. SDIRK2 remains unavailable for plasticity.

#### Sparse verification

The [sparse tests](../../functions/tests/sparse-plastic.test.ts) reproduce the four MOOSE cases below under mixed control. For each case, one axial coordinate is free. The test applies the corresponding published stress as a nodal force and solves for the missing strain. The resulting axial strains agree within 10⁻¹⁴, and the three normal stresses within 10⁻¹¹ Pa. A separate mixed truss and tetrahedron test compares the consistent tangent with finite differences after yielding. Changing load direction and moving a support also reproduce the dense static and transient histories.

A 1 m cube divided into 8³ cells with six tetrahedra per cell tests the sparse path beyond the dense limit. The three planes through the origin restrain their normal displacements. The positive x face carries uniform axial traction. For E = 100000 Pa, ν = 0.25, σ₀ = 100 Pa and H = 10000 Pa, the axial plastic strain p gives total axial strain σ/E + p and transverse strain −νσ/E − p/2.

| Traction (Pa) | Axial strain | Transverse strain | Axial plastic strain p | Accumulated strain α |
| ---: | ---: | ---: | ---: | ---: |
| 110 | 0.0021 | −0.000775 | 0.001 | 0.001 |
| 0 | 0.001 | −0.0005 | 0.001 | 0.001 |
| −120 | −0.0012 | 0.0003 | 0 | 0.002 |
| 0 | 0 | 0 | 0 | 0.002 |

A Bun run with the default controls gave maximum absolute errors of 3.1 × 10⁻¹³ m in displacement and 6.5 × 10⁻¹³ in α over this cycle. The largest reduced tangent stored 69570 entries for 1944 free axes. The equivalent dense matrix has 3779136 slots. The regression allows absolute errors of 10⁻¹⁰ in displacement and α.

For a transient reference, a 1 m long bar with unit area, a 1 kg free tip mass and the same material starts at rest under a 131 N step load. The elastic angular frequency is √100000 rad/s. The exact elastic solution first reaches yield at 4.211802532 ms. Continuing from that displacement and velocity with the post-yield stiffness 100000 / 11 N/m gives the following values at 10 ms. The adaptive runs use the default absolute tolerances.

| Method | Tip displacement (m) | Tip velocity (m/s) | α |
| --- | ---: | ---: | ---: |
| Analytical | 0.003719484 | 0.5132011 | 0.002472258 |
| Relative tolerance 10⁻² | 0.003666691 | 0.4947378 | 0.002424264 |
| Relative tolerance 10⁻⁴ | 0.003709325 | 0.5101907 | 0.002463023 |
| Relative tolerance 10⁻⁵ | 0.003715192 | 0.5119434 | 0.002468357 |

### Verification

[Plasticity tests](../../functions/tests/plastic.test.ts) exercise cyclic yielding, transient axial and shear motion, a 48-tetrahedron constant-stress patch, finite differences of the tangent and rollback after yielding. Four independent stress targets come from the published [MOOSE J2 regression tables](https://github.com/idaholab/moose/tree/5c358bfd900d49d32734012f541f61d419a518f1/modules/solid_mechanics/test/tests/j2_plasticity/gold). The comparison reproduces their affine displacement gradients on one tetrahedron with E = 2 MPa, ν = 0 and H = 0. The small-strain results agree with the printed normal stresses from the finite-strain tests at these tiny increments. All shear stresses are zero.

| MOOSE table | Normal strains (µε) | σ₀ (Pa) | Normal stresses (Pa) |
| --- | --- | --- | --- |
| `small_deform1` | 1, 1, 1 | 1 | 2, 2, 2 |
| `small_deform2` | 0, 0, 3.5 | 1 | 2, 2, 3 |
| `small_deform3` | −3.5, 0, 0 | 1 | −3, −2, −2 |
| `hard1` | −2.5, 0, 0 | 2 | −3, −1, −1 |

## Finite-strain J2 plasticity

Use this model when a solid retains permanent deformation after large rotations, stretch or shear. The [YAML specimen](../../examples/finite-plastic.yaml) and [loading script](../../examples/finite-plastic.ts) pull the x tip of a tetrahedron and release it. Run `bun run build` and `bun examples/finite-plastic.ts` from the repository root.

Each four-node tetrahedron, [ten-node tetrahedron](QUADRATIC_PLASTICITY.md) or [eight-node brick](HEXAHEDRA.md) takes `young`, `poisson`, `density`, positive initial `yieldStress` σ₀ and optional nonnegative `hardening` H. The moduli and yield stress use Pa. Omitting H gives perfect plasticity. Nodes accept the same loads, masses, supports and prescribed displacements as the [small-strain model](#small-strain-j2-plasticity). Set `prescribed` only on fixed axes, in metres relative to the original mesh. Version 1 JSON and YAML describe initial conditions. Keep the model between calls to retain plastic deformation.

| Operation | Dense | Sparse |
| --- | --- | --- |
| Scenario type | `finite-plastic` | `sparse-finite-plastic` |
| Construct from `FinitePlasticOptions` | `createFinitePlastic` | `createSparseFinitePlastic` |
| Static equilibrium | `solveFinitePlastic(s, options)` | `solveSparseFinitePlastic(s, options)` |
| Implicit dynamics | `stepFinitePlastic(s, dt, options)` | `stepSparseFinitePlastic(s, dt, options)` |
| Evaluate without committing | `finitePlasticResponse(s, u)` | `sparseFinitePlasticResponse(s, u)` |

The static solver ramps from the previous accepted load to `s.load` over `options.steps` increments. The dynamic solver uses backward Euler with constant external forces, lumped or [consistent mass](CONSISTENT_MASS.md) and optional mass-proportional damping. Both interpolate support motion over the call and return the [Newton report](#finite-strain-solids). The default sparse path assembles the free tangent directly and reports [MINRES convergence](#sparse-finite-strain-solids). Each Newton trial starts from the previous converged history. Failed calls leave the accepted state, reactions and time unchanged.

For adaptive backward Euler use [`stepAdaptive`](CONTINUUM.md) on either model. Its error estimate compares free motion, equivalent plastic strain and the six independent components of the inverse plastic metric relative to the identity. This also controls errors in a fully prescribed shear test. Split the interval at load reversals.

### Stress, history and tangent

The deformation gradient factors as F = Fₑ Fₚ. Each material point stores the symmetric inverse plastic metric Cₚ⁻¹ = Fₚ⁻¹ Fₚ⁻ᵀ in reference axes and the accumulated equivalent plastic strain α. They start at the identity and zero. Plastic flow preserves volume, so det Cₚ⁻¹ = 1. With shear modulus μ, bulk modulus K and J = det F, one increment uses

1. Trial elastic left stretch squared b = F Cₚ⁻¹ Fᵀ and logarithmic strain e = ½ log b.
2. Trial deviatoric Kirchhoff stress s = 2μ dev e, equivalent stress q = √(3 s ∶ s / 2) and Δα = max(0, (q − σ₀ − Hα) / (3μ + H)).
3. Radial return factor f = 1 for elastic steps or (σ₀ + H(α + Δα)) / q for plastic steps. The corrected Kirchhoff stress is τ = K log(J) I + f s. The corrected elastic strain is e′ = log(J) I / 3 + f s / (2μ).
4. During plastic flow update Cₚ⁻¹ = F⁻¹ exp(2e′) F⁻ᵀ and accumulate Δα.

The optional trial displacement `u` defaults to the accepted `s.displacement`. The response reports `deformation` F, `jacobian` J, `elasticStrain` e′, `kirchhoff` τ, `piola` P = τ F⁻ᵀ and `stress` σ = τ/J. Public tensors are arrays of rows. `vonMises` and `yieldStress` use Kirchhoff stress. `cauchyVonMises` uses σ. History fields are `inversePlasticMetric` and `equivalentPlasticStrain`. `increment` gives Δα.

By default the internal nodal forces integrate P over reference volume. The full dense or CSR tangent differentiates the logarithm in principal axes, including the repeated-eigenvalue limit, the radial return and the geometric contribution from F⁻ᵀ. Exactly on the yield surface a zero increment selects the elastic unloading tangent. The `elastic`, `hardening` and `dissipated` totals in joules integrate ½ τ ∶ e′, Hα²/2 and σ₀α over the original mesh. Holding the previous history fixed, their sum gives the incremental potential used in the default line search.

Use displacement control near force maxima. Large compression, extreme distortion or perfect plastic flow can make the tangent singular or indefinite. Inversion and J ≤ 10⁻¹² are invalid. Linear tetrahedra may lock under nearly incompressible response. The J2 law assumes rate-independent isotropic hardening and omits pressure dependence, damage, plastic spin evolution and kinematic hardening. Dense storage caps the mesh at 512 nodes.

### Current-volume force convention

For comparisons with Chrono 10's Hencky ANCF brick, set `forceVolume: 'current'` in `FinitePlasticOptions` or under `options` in a version 1 JSON or YAML scenario. This choice applies to every J2 or [Drucker–Prager](DRUCKER_PRAGER.md) tetrahedron in the finite-strain model, including static, backward Euler and adaptive steps. **Use the default `'reference'` for energy-consistent work.** The current-volume option can produce nonzero work on a closed elastic cycle.

```ts
import { readFileSync } from 'node:fs';
import { loadContinuum, solveSparseFinitePlastic } from '@danielsimonjr/physjs';

const data = JSON.parse(readFileSync('examples/finite-drucker-prager.json', 'utf8'));
data.options.forceVolume = 'current';
const s = loadContinuum(JSON.stringify(data));
if (s.type !== 'sparse-finite-plastic') throw Error('Expected sparse finite plasticity');
// The same 50 Pa Kirchhoff stress requires J times the reference tip load.
s.load[3] = 50 * Math.exp(0.075 - 0.15) / 6;
solveSparseFinitePlastic(s, { steps: 8, linear: { ordering: 'COLAMD' } });
console.log(1 + s.displacement[3]!); // 1.161834243 m
```

Each integration point contributes fₐ = V₀ J P ∇Nₐ with its own volume ratio J, reference weight V₀ and original shape gradients. For L = δF F⁻¹ the derivative is δfₐ = V₀ J (δP + tr(L) P) ∇Nₐ. The extra term generally makes the tangent nonsymmetric, even at J = 1. The stress tensors, history update, reference mass and material energy totals keep their original definitions. At a given displacement and history only the force and its derivative change. Solving under the same applied load can therefore change the equilibrium and subsequent history.

Current-volume Newton iterations require a reduction in the force residual. The dense path uses LU. The sparse path assembles the free equations directly and uses pivoted LU. Its `linear` options include `ordering` (`NATURAL`, `COLAMD` or `MMD_AT_PLUS_A`), `maxRefinements` (default 2), `absoluteTolerance` and `relativeTolerance`. The linear report includes `factorNonzeros` and counts triangular solve pairs in `iterations`. MINRES controls `preconditioner` and `maxIterations` within `linear` apply only to associated flow with the reference convention. The outer Newton `maxIterations` applies to either.

The [force tests](../../functions/tests/finite-plastic-volume.test.ts) check all entries of the tangent by central differences, solve for the analytical static and transient loads, and measure cyclic work. On a unit-axis tetrahedron with μ = 400 Pa, use elastic F = diag(a, b, 1) and follow the rectangle (1, 1) → (1.2, 1) → (1.2, 1.05) → (1, 1.05) → (1, 1). The curl of the current-volume axial loads is 2μ V₀ (log b − log a). Integrating around this loop gives −0.092447858 J of internal work, while the reference convention gives zero. The energy fields remain reference-volume diagnostics in both cases. This work difference occurs without yielding.

### Analytical and Chrono checks

The [regressions](../../functions/tests/finite-plastic.test.ts) differentiate the incremental potential and internal forces, check rigid rotations, reverse the load and compare dense, sparse and adaptive histories. In the example E = 1000 Pa, ν = 0.25, σ₀ = 40 Pa and H = 100 Pa. At a uniaxial Kirchhoff stress of 50 Pa, α = 0.1. The 1 m edge stretches to exp(50/E + α) = 1.161834243 m. The required tip force is 50 / (6 exp(0.15)) N. Removing it leaves exp(α) = 1.105170918 m and 2/3 J dissipated. A separate confined transient test adds the exact inertial load for a 0.1 m displacement in one 0.02 s backward Euler step.

An isolated Linux C++ run of [Project Chrono 10.0.0](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChElementHexaANCF_3813_9.cpp) measured corner forces on one `ChElementHexaANCF_3813_9` unit cube. PhysJS used both a single tetrahedron at the prescribed F and a cube with 12 tetrahedra connecting the triangulated faces to one free central node. This comparison covers homogeneous deformation only.

- Use a fresh brick for each path and H = 0 or 100 Pa. Use the example E, ν and σ₀, density 1 kg/m³, zero gravity, zero damping and one thread. Select Hencky strain, enable plasticity and J2, and disable Drucker–Prager. Initialize the curvature node to zero and every column of `SetCCPInitial` to the flattened 3 × 3 identity.
- For each F, set the eight corner positions to F X and call `ComputeInternalForces` once. For each positive coordinate face sum the negative internal forces at its four corners. The unit reference face area makes each vector numerically comparable to the corresponding column of P. The tests include the measured values.
- The axial path uses F = diag(exp(h), exp(−h/2), exp(−h/2)) at h = 0, 0.02, 0.2, 0.17, 0.05, −0.1 and 0. The second path uses simple xy shear of 0.05, 0.4 and 0.35, then F = [[1, 0.2, 0], [0.1, 1, 0], [0, 0, 1.1]], then zx shear of 0.3 and finally the identity. Shear xy means F₁₂ changes from zero to the specified value.

Across the 24 states with J = 1, the largest absolute difference was 8.96 × 10⁻¹³ Pa for the single tetrahedron and 9.28 × 10⁻¹³ N for the cube reactions, rounded up. At the two states with J = 1.078 the native brick uses the current volume determinant in its Hencky force integral. Measured loads follow J P, giving a 7.8% difference relative to the PhysJS default. For H = 100 Pa the z reaction on the positive z face was 85.952303 N in Chrono and 79.733119 N with the PhysJS default. Both histories again agree on the next constant-volume step.

With `forceVolume: 'current'` the sparse cube reproduced all 234 directly measured J2 force components across the 26 states within 9 × 10⁻¹³ N. The [Drucker–Prager replay](DRUCKER_PRAGER.md#project-chrono-1000-measurements) covers another 90 states with associated flow and [270 with varying dilatancy](DRUCKER_PRAGER.md#varying-the-dilatancy). These comparisons use fully prescribed boundary paths and test element forces, with no claim about matching the dynamic integrators.

## Planar beams with finite rotation

The [rolling cantilever](../../examples/planar-beam.yaml) has length 1 m and bending rigidity EI = 1 N m². A 2π N m tip moment turns its tip through one complete revolution. The exact centerline is a circle. With eight elements the nodes trace a regular octagon with the same total turning angle.

```ts
import { readFileSync } from 'node:fs';
import { loadContinuum, planarBeamResponse, solvePlanarBeam } from '@danielsimonjr/physjs';

const s = loadContinuum(readFileSync('examples/planar-beam.yaml', 'utf8'), 'yaml');
if (s.type !== 'planar-beam') throw Error('Expected a planar beam');
solvePlanarBeam(s, { steps: 24 });
console.log(s.displacement.slice(-3)); // about [−1 m, 0 m, 6.283 rad]
console.log(planarBeamResponse(s).elastic); // about 19.74 J
s.load.fill(0);
solvePlanarBeam(s, { steps: 24 }); // straighten
```

Use `createPlanarBeam` or a version 1 JSON or YAML scenario with type `planar-beam`. Supply each `position` as an x, y pair in metres. Each node has three degrees of freedom, x translation, y translation and counterclockwise rotation about z. Give `load` as two world force components in N and a moment in N m. A true entry in `fixed` imposes the corresponding `prescribed` displacement in metres or radians, defaulting to zero. Shared nodes form rigid connections. Optional `mass` and `inertia` add point mass in kg and rotary inertia in kg m².

Each member joins two node indices. Supply `young` in Pa, `area` in m², `iz` in m⁴ and `density` in kg/m³. The default Euler–Bernoulli member neglects transverse shear. Supply `shearRigidity` S = κGA in N for a Timoshenko shear correction. The current chord defines a rotating local frame. Its rotation φ from the reference orientation is unwrapped to the branch nearest the average nodal rotation. For reference length L and current length l, the stored energy consists of

- axial stretch EA (l − L)² / (2L),
- bending EI (θ₂ − θ₁)² / (2L),
- relative rotation 6EI ((θ₁ + θ₂)/2 − φ)² / (L (1 + ψ)), with ψ = 12EI / (SL²) for the shear correction and zero otherwise.

`planarBeamResponse(s, displacement)` returns that energy, its gradient and its full Cartesian Hessian, including geometric stiffness. Omit the trial displacement to evaluate the current model. The element results include chord rotation, length, axial strain, tension, shear, end section moments and curvatures. Positive shear points along the chord's left normal at the first node. Section moments are positive for increasing section angle along the member. The internal nodal moments equal the negative first section moment and positive second section moment.

Change the `load` or `prescribed` buffers between calls. `solvePlanarBeam(s, { steps })` increments from the previous accepted loads and positions. `stepPlanarBeam(s, dt, { steps })` uses backward Euler under constant applied loads with linearly moving supports. Each member assigns half of ρAL and ρIL to each end as translational mass and rotary inertia. Optional `gravity` is an x, y acceleration pair. `damping` is mass proportional in s⁻¹.

Newton backtracking accepts sufficient decrease in the residual norm or in total potential along a descent direction. This permits some temporary axial residual while bending a slender member. The convergence test still requires force and moment equilibrium. It takes the Euclidean norm of the numerical components in N and N m, so use tolerances appropriate to the model's scale. Failure rolls back all increments. Retry with smaller increments or a finer mesh.

Use small local strains and refine the mesh to resolve curvature. Each end's rotation relative to its chord must stay below π/2 in magnitude. A collapsed chord is invalid. The dense model supports 2 to 512 nodes. For larger models use [sparse planar beams](SPARSE_PLANAR.md) with the same input data, sparse LU and fixed or adaptive time stepping. Both formulations omit self-contact, plastic bending, torsion, follower loads and continuation through limit points.

### Planar beam verification

The [beam tests](../../functions/tests/planar-beam.test.ts) check rigid rotations beyond one revolution, the energy gradient and tangent by central differences, closed-loop bending, unloading, dynamic inertia and rollback. Both small-deflection targets in [Project Chrono 10's static beam test](https://github.com/projectchrono/chrono/blob/10.0.0/src/tests/unit_tests/fea/utest_FEA_beams_static.cpp) are reproduced across its five loads from −2 to −10 N and meshes of three to seven members. The largest relative error against the published Euler–Bernoulli and shear-corrected formulas is below 6 × 10⁻⁷. These comparisons use the analytical targets in the test source.

For an independent large-rotation check, a clamped 1 m beam with EA = 1000 N and EI = 1 N m carries tip force (Fₓ, Fᵧ) and moment M. With reference arc length r and stretch λ = 1 + (Fₓ cos θ + Fᵧ sin θ) / EA, the extensible elastica satisfies

- dx/dr = λ cos θ and dy/dr = λ sin θ,
- EI d²θ/dr² = λ (Fₓ sin θ − Fᵧ cos θ),
- x(0) = y(0) = θ(0) = 0 and EI dθ/dr at r = 1 equals M.

The reference values below were computed separately with SciPy 1.17 `solve_bvp`, tolerance 10⁻¹¹, starting from 10 uniform points with θ = r and other fields zero. The tests store the resulting coordinates and angles. PhysJS uses 16 members and eight increments between consecutive loads.

| Fₓ, Fᵧ, M (N, N, N m) | Reference tip x, y, θ (m, m, rad) | PhysJS tip x, y, θ (m, m, rad) |
| --- | --- | --- |
| 0, 3, 0 | 0.746307, 0.605014, 0.987074 | 0.746379, 0.605215, 0.987364 |
| 0, 3, 1 | 0.549107, 0.724739, 1.555645 | 0.549173, 0.725072, 1.556279 |
| −1, 2, −0.5 | 0.867568, 0.459292, 0.603180 | 0.867693, 0.459311, 0.603169 |

## Three-dimensional frames

The [cantilever example](../../examples/frame.json) has a 2 m span, a fully clamped root and a −300 N tip force. Its tip displacement is −4 mm and its support moment is +600 N m.

```ts
import { readFileSync } from 'node:fs';
import { loadContinuum, solveFrame, frameModes, frameForces, stepFrame } from '@danielsimonjr/physjs';

const frame = loadContinuum(readFileSync('examples/frame.json', 'utf8'));
if (frame.type !== 'frame') throw Error('Expected a frame');
solveFrame(frame);
console.log(frame.displacement[7], frameForces(frame)[0][5]);
console.log(frameModes(frame)[0]?.frequency); // Hz
frame.load.fill(0);
stepFrame(frame, 0.001);
```

`createFrame` accepts up to 256 nodes. Each node has an xyz reference position. Its six entries in `displacement`, `velocity`, `fixed`, `load` and `reaction` use world translations x, y, z followed by rotations about x, y, z. Use radians, N and N m. Nodes can carry point `mass` and three principal moments of `inertia` about the world axes.

Each member's two node indices define local +X. The component of `up` perpendicular to X defines local +Y. Local +Z completes the right-handed frame. Supply `young` and `shear` in Pa, `density` in kg/m³, `area` in m² and section properties `iy`, `iz`, `torsion` in m⁴. The first two moments control bending about local Y and Z. The Saint-Venant torsion constant controls twist. The polar area moment for torsional inertia is iy + iz.

The Euler–Bernoulli member interpolates axial motion and twist linearly and bending with cubic Hermite functions. Its consistent mass also distributes optional gravity as equivalent nodal forces and moments. `frameForces` returns one vector of two local six-component end actions per element, including the self-weight correction and excluding inertia. `frameModes` solves the generalized symmetric eigenproblem and returns mass-normalized shapes and frequencies in Hz. `frameEnergy` returns kinetic and elastic energy in joules.

`stepFrame` defaults to implicit midpoint. For a linear unforced system without damping, midpoint preserves quadratic energy up to roundoff. Pass `'backward-euler'` for numerical damping. The optional frame `damping` is mass-proportional in s⁻¹. Reactions correspond to the midpoint or end of the step respectively. Use small rotations. For transverse shear and rotary inertia set [`shearRigidity`](TIMOSHENKO.md) on the member. Use `frameSection` to sample fields within a span. Section warping and geometric stiffening are outside this linear formulation.

## Flat quadrilateral shells

The [bending example](../../examples/shell.yaml) applies a total moment of 1 N m to a clamped strip 2 m long, 1 m wide and 10 mm thick. The Poisson ratio is zero. The analytical curvature is 0.01 m⁻¹ and the tip deflects −20 mm.

```ts
import { readFileSync } from 'node:fs';
import { loadContinuum, solveShell, shellResponse } from '@danielsimonjr/physjs';

const strip = loadContinuum(readFileSync('examples/shell.yaml', 'utf8'), 'yaml');
if (strip.type !== 'shell') throw Error('Expected a shell');
solveShell(strip);
console.log(strip.displacement[8], shellResponse(strip)[0]?.curvature);
```

`createShell` takes up to 256 nodes with the same six-component `fixed` and `load` layout as frames. Each element connects four coplanar nodes in convex perimeter order. Local X follows the first edge. The cross product of that edge with the vector from the first to the fourth node defines local +Z. Local +Y completes the right-handed basis. Use consistent winding across adjacent facets. An isotropic element supplies `thickness` in m, `young` in Pa, `poisson` and `density` in kg/m³. For laminated sections, supply `layers` as described below. Optional `pressure` acts along local +Z in Pa. Optional global `gravity` adds self-weight. Both distributed loads are integrated over the reference area.

`solveShell` holds fixed components at their current displacements and solves for free components and support reactions. `shellResponse(shell, r, s)` returns one result per facet. Natural coordinates range from −1 to 1 and default to the center. In-plane strain and force per length, curvature and bending moment per length use local xx, yy, xy order with engineering shear and twist. The transverse shear vectors use xz, yz order.

The element combines bilinear plane-stress membrane kinematics with the [Bathe–Dvorkin MITC4 interpolation](https://doi.org/10.1002/nme.1620210213) for a shear-flexible plate. Transverse shear uses edge-midpoint tying to reduce locking in thin plates. Integration uses four Gauss points and a shear correction factor of 5/6. A small penalty of 10⁻⁵ Σ G₁₂ t ties rotation about the normal to the membrane spin. Drilling stiffness is numerical stabilization. Use physical supports to remove rigid motions. The linear model assumes small rotations and flat facets. It excludes curved interpolation, geometric buckling and delamination.

### Orthotropic laminates

The [two-ply strip](../../examples/laminate.yaml) bends under a purely axial load. Its upper layer is three times as stiff as the lower one in the loading direction, so the lower surface extends farther. The geometric midsurface is the reference plane for displacements, moments and layer coordinates.

```ts
import { readFileSync } from 'node:fs';
import {
  loadContinuum, shellEnergy, shellResponse, solveShell, stepShell
} from '@danielsimonjr/physjs';

const plate = loadContinuum(readFileSync('examples/laminate.yaml', 'utf8'), 'yaml');
if (plate.type !== 'shell') throw Error('Expected a shell');
solveShell(plate);
const [response] = shellResponse(plate);
console.log(response?.curvature, response?.layers[0]?.bottom.stress);
plate.load.fill(0);
stepShell(plate, 0.0002);
console.log(shellEnergy(plate));
```

A `LayeredShellElement` takes four node indices, optional `pressure` and a nonempty array of `layers` ordered from local −Z to +Z. The sum of the individual ply thicknesses determines the section thickness. Reversing the winding changes both the normal and the interpretation of material axes. Use one consistent orientation throughout the mesh.

| Layer property | Meaning |
| --- | --- |
| `thickness`, `density` | Positive thickness in m and mass density in kg/m³ |
| `angle` | Rotation in radians from facet X toward Y to material direction 1, default zero |
| `young1`, `young2` | Young's moduli in the two in-plane material directions, Pa |
| `poisson12` | Negative transverse-to-axial strain ratio under uniaxial stress along direction 1 |
| `shear12`, `shear13`, `shear23` | In-plane and transverse engineering shear moduli in Pa, with direction 3 along local Z |

Each ply uses a plane-stress constitutive law with reciprocal Poisson ratio ν₂₁ = ν₁₂ E₂ / E₁ and requires ν₁₂ ν₂₁ < 1. The strain transform T maps local engineering strain components into material axes. Its transpose maps material stresses back to facet axes. The rotated stiffness Q̄ = Tᵀ Q T is integrated through the thickness using exact moments of each ply. The section stores the resulting A, B and D matrices as `membrane`, `coupling` and `bending`. Their units are N/m, N and N m.

```text
A = ∫ Q̄ dz         B = ∫ z Q̄ dz       D = ∫ z² Q̄ dz
ε(z) = ε₀ + z κ
N = A ε₀ + B κ     M = B ε₀ + D κ
```

The same matrices enter both equilibrium and stress recovery. Symmetry about the midsurface cancels B. Equal thicknesses of matching positive and negative angle plies cancel extension–shear terms in A, although coupling in B or D may remain. The rotated transverse shear matrix is stored separately as `transverse`.

In the example, A₁₁ = 40,000,000 N/m, B₁₁ = 100,000 N and D₁₁ = 4,000/3 N m. The load of 1,300 N/m with zero applied moment gives ε₀ₓ = 0.00004 and κₓ = −0.003 m⁻¹. The tip moves 0.08 mm along X and 6 mm along Z. At the interface the axial strain is continuous and the stress jumps from 40 kPa to 120 kPa.

`shellResponse` returns `layers` in input order. For every layer its `bottom` and `top` faces report signed distance `z`, material-axis `strain` in 11, 22, 12 order with engineering shear and `stress` in the same order in Pa. An isotropic element produces one layer aligned with the facet. The ply's `transverseStrain` and `transverseStress` use material directions 13, 23. These are effective constant shear values with the 5/6 stiffness correction. Interlaminar failure and surface shear profiles require a different through-thickness model.

### Shell dynamics

`solveShell` resets velocities at static equilibrium. `stepShell(shell, dt)` advances the undisturbed or released state with implicit midpoint. Pass `'backward-euler'` for numerical damping. An optional global `damping` in s⁻¹ adds mass-proportional damping. Reactions correspond to the midpoint or end of the step, respectively. `shellEnergy` gives kinetic and elastic energies in J.

The consistent mass accounts for each ply's density, offset from the midsurface and rotary inertia. Unequal densities can couple translation to rotation and produce gravitational moments. Drilling about the surface normal has numerical stiffness and zero physical inertia. For reliable transient results, start with compatible displacements, refine the time step and check energy and support reactions.

## Verification

Run `cd functions && bun test tests/solid.test.ts tests/frame.test.ts tests/shell.test.ts tests/laminate.test.ts`. The tests compare finite differences of stored energy and internal forces against both analytic tangents, verify zero stress under rigid rotation and enforce finite extension and support balance. Time refinement checks an axial oscillator. A cantilever checks extension, both bending planes, torsion and distributed self-weight. Mesh refinement checks convergence to the first bending frequency 1.875104…² √(EI / ρA) / (2π L²).

The prestressed bar test checks the transverse frequency against its tension and current length. Shell tests check constant membrane strain, thin-strip pure bending, a rigid rotation of a skew facet and mesh convergence to a cantilever deflection that includes transverse shear.

Laminate tests compare isotropic and rotated-ply stiffnesses, balanced and symmetric stacks, the analytical strip solution, off-axis shear and face stresses. Dynamics tests check the moments from eccentric mass, rigid free fall, second-order time convergence of a membrane oscillator and energy conservation at midpoint.

## Independent static comparisons with Chrono

The [finite-element regression](../../functions/tests/reference-fea.test.ts) uses two sets of recorded solutions from the [Chrono 10.0.0 build](REFERENCE_IMPACT.md#capture-settings). Both runs used PyChrono FEA in a `ChSystemSMC` with one thread, no gravity, no automatic mesh gravity, `ChSolverSparseQR` and `DoStaticLinear`. PhysJS evaluates the same loads with its own solvers. All lengths are in metres, forces in N and moments in N m.

### Cantilever

The [beam measurements](../../functions/tests/fixtures/chrono-beam.json) use the 2 m cantilever and section constants in [frame.json](../../examples/frame.json). Divide it into n = 1 or 4 equal elements along X with the origin clamped. In Chrono use `ChNodeFEAxyzrot` with identity initial orientations, `ChBeamSectionEulerSimple` without Rayleigh damping and `ChElementBeamEuler` with corotation and geometric stiffness disabled. Apply the six-component tip load in force XYZ then moment XYZ order. Subtract the initial tip position from the resulting position and read the rotation vector in radians.

| Tip force | Tip moment | Chrono displacement Y (mm), one element | Chrono rotation Z (mrad), one element |
| --- | --- | ---: | ---: |
| (0, −300, 0) | (0, 0, 0) | −4.0 | −3.0 |
| (200, −300, 100) | (400, 0, 0) | −4.0 | −3.0 |
| (0, 0, 0) | (0, 50, 150) | 1.5 | 1.5 |

The test compares all six displacement and rotation components for all six solutions. The maximum absolute differences observed were 2.84e−16 m and 1.73e−16 rad.

### Tetrahedral mesh

Use five `ChNodeFEAxyz` nodes at (0,0,0), (1,0,0), (0,1,0), (0,0,1), (1,1,1). Fix the first three. Apply forces (2,−3,5) and (−1,4,−2) to the fourth and fifth nodes. Connect zero-based node sets (0,1,2,3) and (1,2,3,4) using `ChElementTetraCorot_4` and a `ChContinuumElastic` material with Young's modulus 1 MPa, Poisson ratio 0.3 and density 1000 kg/m³.

Both the dense and [sparse solver](CONTINUUM.md) reproduced the [measured displacements](../../functions/tests/fixtures/chrono-tetra.json) within 9.62e−17 m per component. The sparse solution took six iterations and the final residual norm was 1.41e−13 N. The regression allows 1e−13 absolute displacement or rotation error to accommodate floating-point variation. These cases validate small linear static loads only.
