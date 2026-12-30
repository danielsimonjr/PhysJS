# Plastic bending and stretching in laminated shells

The [spatial shell](SPATIAL_SHELLS.md) can retain a permanent bend after unloading. Set `plasticity` on a homogeneous panel or on individual plies of a laminate. Each selected ply has independent plastic strains through its thickness. Other plies remain elastic. Both `spatial-shell` and `sparse-spatial-shell` accept the same material data in TypeScript and version 1 JSON and YAML scenarios.

## Bend and release a strip

After `bun run build`, run [`bun examples/shell-plastic.ts`](../../examples/shell-plastic.ts). The [three-panel cantilever](../../examples/shell-plastic.yaml) has an elastic lower ply and an orthotropic upper ply. Each tip node carries −0.65 N in Z. The example applies the forces in eight increments, then removes them in eight increments.

| Quantity | Loaded | Released |
| --- | ---: | ---: |
| Positive-Y tip displacement in Z, mm | −104.205 | −15.504 |
| Root panel central curvature XX, m⁻¹ | 0.775503 | 0.149032 |
| Root upper face stress 11, Pa | 1261.89 | −497.57 |
| Root upper face plastic strain 11 | 0.0177413 | 0.0177413 |
| Accumulated plastic dissipation, J | 0.0137065 | 0.0137065 |
| Stored elastic and hardening energy, J | 0.0602775 | 0.00296589 |

Bonding constrains the permanent strain of the upper material. The residual stress therefore need not vanish when the resultant applied force reaches zero. The sparse and dense tests compare all nodal displacements and all stored plastic components after both phases.

```ts
import { readFileSync } from 'node:fs';
import {
  loadContinuum, solveSparseSpatialShell, sparseSpatialShellResponse
} from '@danielsimonjr/physjs';

const strip = loadContinuum(readFileSync('examples/shell-plastic.yaml', 'utf8'), 'yaml');
if (strip.type !== 'sparse-spatial-shell') throw Error('Expected a sparse spatial shell');
solveSparseSpatialShell(strip, { steps: 8 });
strip.load.fill(0);
solveSparseSpatialShell(strip, { steps: 8 });
const released = sparseSpatialShellResponse(strip);
const root = released.elements[0]!;
console.log(root.layers[1]!.points!.at(-1)!.plasticStrain, released.plasticDissipation);
```

## Material inputs

Use `ShellPlasticity` on the element when specifying `young`, `poisson`, `density` and `thickness`. When using `layers`, put the option inside each applicable `SpatialShellLayer`. Omit it for purely elastic response. Linear `shell` elements retain their elastic law.

```yaml
plasticity:
  yieldStress: 1000
  hardening: 12000
  points: 17
  hill: { f: 0.7, g: 0.5, h: 0.5, n: 1.7 }
```

- `yieldStress` is the positive initial equivalent yield stress in Pa. `hardening` is the nonnegative isotropic hardening modulus in Pa. The default is zero for perfect plasticity.
- `points` is an odd integer from 3 to 65 per plastic ply, default 9. Composite Simpson integration includes both faces. Adjacent plies have separate states at their common depth. Refine this number to resolve the elastic core and moving yield fronts.
- Omit `hill` for associated von Mises J2 flow. The optional `ShellHillYield` coefficients define a Hill 1948 plane-stress surface in the local 1, 2 axes of the ply. Use positive f, g, n and nonnegative h. The isotropic values are f = g = h = 0.5 and n = 1.5. Elastic orthotropy and yield anisotropy are independent.
- With current threshold R the uniaxial strengths in directions 1 and 2 are R/√(g+h) and R/√(f+h), and the in-plane shear strength is R/√(2n). The material `angle` rotates both the elastic and plastic axes.

## Fields and history

`spatialShellResponse` and `sparseSpatialShellResponse` return the response for a trial pose without changing the accepted model. The central result for a plastic panel has an additional `stations` array of four load-bearing sections. Their natural coordinates `r, s` follow corner order scaled by 1/√3. The center has its own strain history for diagnostics and zero integration weight. Query coordinates for a mesh with plastic plies must be the center or one of these four Gauss points. Arbitrary interpolation across unloading or advancing yield fronts can violate local consistency.

The `points` of each plastic layer run from its bottom to its top. Each `ShellPlasticPoint` gives `z` in m, total `strain`, `elasticStrain`, `plasticStrain`, `stress` in Pa, `equivalentStress` and current `yieldStress` in Pa, `equivalentPlasticStrain` and the trial `increment` of this last scalar. Vectors use material order 11, 22, 12 with engineering shear strain. The layer's `bottom` and `top` include the corrected stress. Elastic layers omit `points`.

The model's `plasticHistory` holds four doubles per site in the order plastic strain 11, plastic strain 22, plastic engineering shear 12, accumulated multiplier α. Storage runs by panel, plastic ply, station (four Gauss points then center), then increasing depth. A response returns a separate trial `plasticHistory`. The scenario describes the initial model. To continue an analysis, keep its accepted pose, loads, support targets, velocities, time and histories together.

Each Newton trial starts from the preceding converged increment. Only completion of the requested solve commits all increments. Fixed-step dynamics uses backward Euler. [Adaptive stepping](ADAPTIVE_SPATIAL.md) also requires backward Euler and includes every plastic strain component and α in the error estimate using `strainTolerance` (default 10⁻⁸). A rejected step restores the preceding history. Use several increments through yield and changes of loading direction. Resolve load reversals explicitly.

## Constitutive integration

Use the material-axis vector ε = T (ε₀ + z κ), where T transforms engineering strains. With plane-stress compliance S, previous plastic strain p and hardening modulus H, define

```text
q² = g σ₁₁² + f σ₂₂² + h (σ₁₁ − σ₂₂)² + 2 n τ₁₂² = σᵀ P σ
R = yieldStress + H α
```

If the trial stress S⁻¹(ε − p) has q ≤ R, keep the history unchanged. For yielding, the backward associated flow rule gives Δp = χ P σ and Δα = χ q. The solver uses safeguarded Newton iteration for nonnegative χ with

```text
D = (S + χ P)⁻¹
σ = D (ε − p)
(1 − H χ) q = R
```

The consistent in-plane tangent is D − (1 − H χ) d dᵀ / [(1 − H χ) (P σ)ᵀ d + H q²], with d = D P σ. Integration with A = [T, z T] gives membrane forces and bending moments from Aᵀσ and a coupled section tangent from Aᵀ C A. The full spatial tangent also includes the strain Hessians and the spatial moment correction. Transverse shear and drilling retain their elastic terms.

`elastic` measures the recovered elastic strain energy, `hardening` the stored H α² / 2 contribution, and `plasticDissipation` the irreversible yieldStress × α contribution, each integrated to J. `dissipated` already includes plastic dissipation along with any [cohesive fracture](COHESIVE_SHELLS.md) and sliding losses. The line search includes hardening and irreversible work. The [tests](../../functions/tests/shell-plastic.test.ts) differentiate the incremental potential and all 24 physical actions of a rotated mixed layup after yielding.

## Analytical checks

With E = 1000 Pa, ν = 0.25, initial strength 40 Pa and H = 100 Pa, uniaxial stress 50 Pa gives α = 0.1 and total strains (0.15, −0.0625, 0). Elastic unloading leaves (0.1, −0.05, 0). Reversal to −55 Pa gives α = 0.15 and plastic strain (0.05, −0.025, 0). The force-controlled tests include the current stretch in the applied nodal forces and add the exact lumped inertial load for a 0.02 s transient.

For perfect plasticity under equal and opposite curvatures ±κ, use half-thickness b, shear modulus G and yield strength Y. The in-plane stresses have opposite signs and magnitude min(2Gκ|z|, Y/√3). With elastic core half-width c = Y/(2√3 G κ) below b, the moment magnitude per width is 4Gκc³/3 + Y(b² − c²)/√3. For b = 0.05 m, G = 400 Pa, Y = 40 Pa and κ = 1.8 m⁻¹ the exact value is 0.05575508772 N. Relative errors at 3, 9, 17, 33 and 65 depths are 30.97%, 0.256%, 0.0337%, 0.0655% and 0.0104%. The yield front crosses quadrature intervals, so refinement can be nonmonotone.

## Project Chrono 10.0.0 measurements

The installed Chrono 10.0.0 headers define abstract return-mapping interfaces in `ChPlasticityReissner` and `ChPlasticityKirchhoff`. The [288-row capture](../../functions/tests/fixtures/chrono-ply.csv) uses a native `ChElementHexaANCF_3813_9` material probe with implemented J2 plasticity. It measures plane-stress material histories independently of the shell interpolation.

1. Use a unit brick with Hencky strain, J2 enabled, Drucker–Prager disabled, zero damping, zero gravity, density 1 kg/m³, one thread, zero curvature node and all eight initial plastic metric columns set to flattened identity matrices. Set ν = 0.25. The lower ply spans [−0.05, −0.01] m with E = 1000 Pa, Y = 40 Pa, H = 100 Pa. The upper spans [−0.01, 0.05] m with E = 1600 Pa, Y = 70 Pa, H = 180 Pa.
2. For each of nine equally spaced depths per ply, follow the eight consecutive rows of the chosen path in the CSV. Set ε₁ = ex + z kx, ε₂ = ey + z ky. On path 0 the strains are equal and opposite and ε₃ is zero. On path 1 solve for ε₃ by 48 bisections on [−0.5, 0.5] to annul the normal stress. Initialize a fresh brick for each trial, replaying every preceding accepted state before evaluating the trial.
3. Place each corner at F times its reference position for F = diag(exp ε₁, exp ε₂, exp ε₃). Call `ComputeInternalForces` once per state. Take the negative sum of the four positive-face corner forces in each axial direction i. Multiply by Fᵢᵢ / det(F) to recover the Kirchhoff stress from the native current-volume assembly.
4. Prescribe matching material strains in a centered 0.2 m square shell. Apply midsurface stretches √(1+2ex) and √(1+2ey) and choose the in-plane director components kx X/√(1+2ex), ky Y/√(1+2ey). Complete each unit director with positive Z. Compare the plane stresses at every depth. Reconstruct the diagnostic normal strain for isotropic J2 as −p₁₁ − p₂₂ − ν(σ₁₁ + σ₂₂)/E. Integrate the measured stresses by the same Simpson weights to compare section resultants.

The largest absolute differences across the two paths, dense and sparse solves, four Gauss stations and centers were 2.39 × 10⁻¹² Pa for in-plane stress, 3.26 × 10⁻¹⁵ for the reconstructed thickness strain, 7.07 × 10⁻¹⁴ N/m for membrane force and 9.72 × 10⁻¹⁶ N for bending moment per width. These bounds are rounded upward. The reference stresses use matched numerical strain histories under coaxial stretches. The physical deformations differ because the shell uses Green strains and the native brick uses logarithmic strains. This comparison does not measure native plastic shell dynamics, Hill yielding or whole-panel force agreement.

## Limits

The law assumes small additive material strains in a rotating frame, associated rate-independent flow and linear isotropic hardening. It omits kinematic hardening, transverse shear yielding, thickness stretch, plastic damage and multiplicative finite-strain flow. In-plane yield ignores transverse stresses. Plies in one stack stay bonded. Use separate panels and interfaces to model delamination. Large strains in the numerical checks exercise the constitutive update and should not be treated as a material calibration.

Force control near a plastic mechanism can produce a singular tangent. Use displacement control, smaller increments and mesh refinement. Unsupported drilling rotations can also limit convergence under applied moments. In the default director model on this mesh, replacing the two tip forces with world-Y moments of 0.3 N m each hit the Newton iteration limit in eight load increments with both elastic and plastic upper plies. The [Reissner example](REISSNER_SHELLS.md#end-moment-and-springback) solves that world moment with all free-node rotations unrestricted by selecting the six-field formulation. It leaves 25.87 mm of permanent tip deflection after release.
