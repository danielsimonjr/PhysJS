# Plasticity in ten-node tetrahedra

Use a quadratic displacement field to resolve bending, curved boundaries and different stages of yielding inside a cell. Add `order: 2` and the six edge nodes to an existing plastic tetrahedron. Both [J2](SOLID_MECHANICS.md#small-strain-j2-plasticity) and [Drucker–Prager](DRUCKER_PRAGER.md) work with small strains or finite deformation. Pressure-dependent materials can specify a separate dilation angle.

## Load and release an edge

Run `bun run build` and `bun examples/quadratic-plastic.ts`. The [YAML specimen](../../examples/quadratic-plastic.yaml) moves the BC midpoint from (0.5, 0.5, 0) to (0.55, 0.5, 0) m. Nine supports hold the curved tetrahedron while a transverse load deflects the AB midpoint. The material uses E = 1000 Pa, ν = 0.25, yield strength 40 Pa, hardening 100 Pa, friction angle 30° and dilation angle 18°. The [example](../../examples/quadratic-plastic.ts) applies and removes the load in four increments in each direction.

| AB force along y (N) | AB displacement along y (mm) | Sites with plastic strain | Peak equivalent plastic strain | Dissipated energy (J) |
| ---: | ---: | ---: | ---: | ---: |
| −9 | −77.170160 | 11 of 14 | 0.173817 | 0.396833 |
| 0 | −53.169692 | 11 of 14 | 0.173817 | 0.396833 |

The permanent displacement remains after elastic unloading. The most deformed material point began at approximately (0.735181, 0.092735, 0.092735) m. This single-cell example illustrates the state variables. Refine the mesh and loading increments before using a peak value for design.

## Inputs, state and integration

Set the following element inside `options.elements` in a version 1 JSON or YAML scenario. Use `plastic` or `sparse-plastic` for small strains, and `finite-plastic` or `sparse-finite-plastic` for Hencky plasticity. The same inputs work with their TypeScript constructors.

```json
{
  "type": "tetra",
  "order": 2,
  "nodes": [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  "young": 1000,
  "poisson": 0.25,
  "density": 1,
  "yieldStress": 40,
  "hardening": 100
}
```

Supply A, B, C, D, AB, BC, CA, AD, BD, CD in [connectivity order](QUADRATIC_TETRAHEDRA.md#connectivity-and-geometry). Adjacent elements sharing an edge must share its midside node. Four-node elements remain available by omitting `order`. Small-strain models may also contain trusses. All plastic cells use the physical reference geometry. The linear `quadraticConvention` and elastic `corotation` options are unavailable in these models.

- Each cell uses a positive 14-point rule of degree five on the parent tetrahedron. The physical reference volume contribution at each site is its normalized weight times the absolute reference Jacobian determinant divided by six. This factor weights the force, tangent and energy densities. The optional finite-strain [current-volume convention](SOLID_MECHANICS.md#current-volume-force-convention) multiplies the force density by the local volume ratio J and includes the derivative of J in the tangent. Energy reports retain reference weighting.
- `model.history[i]` holds the accepted history at the parametric center. For a ten-node cell `model.history[i].points` holds the 14 independent integration histories. The center tracks its own loading path and contributes zero weight to the force, stiffness and energy. Like any material point, it must admit a valid return map. The center can remain elastic while the surrounding material yields.
- The existing response functions return a trial center response in `result.elements[i]` and all trial quadrature responses in `result.elements[i].points`. No trial changes the committed history. Each point includes the same stress, plastic strain or inverse plastic metric, hardening and optional pressure diagnostics as a four-node element. Evaluate `tetraPoint(model, i, sample.coordinates!)` with `sample = model.elements[i].quadratic!.integration[j]!` to locate site j in the reference and current mesh. Narrow the element type to `'tetra'` first in a mixed model.
- A static increment or implicit time step updates every site from the preceding converged history. [Adaptive backward Euler](CONTINUUM.md#adaptive-implicit-dynamics) tests the largest normalized error across free motion, center and quadrature histories, including deviatoric work for non-associated flow. Failed solves restore every site and the accepted motion, reactions, loads and time. Keep the model between calls. Scenario files describe initial conditions.
- Assembly reduces all 14 contributions into a 30 × 30 element tangent before insertion into the global matrix. The sparse path uses MINRES for associated flow with reference weighting and sparse LU for non-associated flow or current weighting. The dense solver retains its 512-node limit.

The finite-strain model checks the determinant over the entire cell before updating any material point. It rejects folds between quadrature points and configurations where positivity cannot be certified. The small-strain model assumes small rotations and uses a fixed reference geometry. Both support [consistent mass](CONSISTENT_MASS.md) or equal nodal lumping, the default. A degree-five rule cannot integrate every nonlinear response exactly, especially across a moving yield front. The model does not automatically transfer history to a remeshed domain or reconstruct plastic stress at arbitrary points.

## Verification

Run `cd functions && bun test tests/quadratic-plastic*.test.ts` after building. The [mechanics tests](../../functions/tests/quadratic-plastic.test.ts) include the following independent checks.

1. For a unit right tetrahedron with εₓₓ = 0.08 + 0.1 x and zero other strain components, small-strain J2 gives α = (800 εₓₓ − 40) / 1300. The volume averages of x and x² are 1/4 and 1/10. These give closed-form elastic energy, hardening energy and accumulated dissipation. The test checks all three integrals and the plastic tensor at all sites, then unloads elastically.
2. Six elements with 27 shared nodes form a 1 m cube. Hold each zero coordinate plane in its normal direction. Apply uniform axial traction on x = 1 using `tetraFaceForces`. At 50 Pa axial stress, α = 0.1 and the total axial and transverse strains are 0.15 and −0.0625. After release they become 0.1 and −0.05. Use linear strains and 50 Pa reference traction for small strain. For finite deformation these are logarithmic strains and the applied nominal traction is 50 exp(−0.15) Pa. The maximum nodal displacement error over loading, unloading and both solvers was below 1.3 × 10⁻¹⁴ m in a local run.
3. Central differences check all 900 tangent entries on curved cells after nonuniform loading, including nonsymmetric flow. Additional checks cover the current-volume force derivative, a 520-node sparse truss and solid assembly, implicit dynamics, a fold at a corner with positive determinants at all 14 sites, and rejection driven solely by off-center plastic history.

### Chrono 10.0.0 material comparison

[ChElementTetraCorot_10](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChElementTetraCorot_10.h) exposes an elastic corotational element. This comparison uses the native finite plasticity of [ChElementHexaANCF_3813_9](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChElementHexaANCF_3813_9.cpp) as a material test at each site. It covers prescribed histories and an independent integration of their measured forces. The ten-node interpolation and the time integrator are outside the native comparison.

Use parent coordinates ξ = (r, s, t) and reference placement X = (r (1 + c s), s, t) m for c = 0 and 0.45. At each site and the center impose this displacement field in metres.

```text
u = (b r(s − 0.25), −0.45 b r² + a t r, a s t + 0.03 b r s)
(b, a) = (0.045, 0), (0.25, 0), (0.4, 0.07), (0.34, 0.07),
         (−0.18, 0.08), (−0.32, 0), (0, 0)
```

For each geometry, material and site, initialize a fresh native unit brick. Use Hencky strain, density 1 kg/m³, the elastic and hardening data above, zero damping, zero gravity and one thread. Set the curvature node to zero and initialize each plastic metric to identity. Run J2 and Drucker–Prager separately. For the latter set type 3, friction 30°, dilation **17°**, yield tolerance 10⁻¹² and iteration limit 40. Compute F = I + (∂u/∂ξ)(∂X/∂ξ)⁻¹ analytically. Set the brick corners to F times their original coordinates, call `ComputeInternalForces` once per step and retain the brick through all seven steps.

The [site fixture](../../functions/tests/fixtures/chrono-plastic-points.csv) records the negative sum of the four corner forces on each positive face, ordered by force axis then face normal. For the unit face these are numerically J P in SI units. Site 14 is the center. The [nodal fixture](../../functions/tests/fixtures/chrono-plastic-nodes.csv) uses Eigen to multiply the measured matrices by the reference shape gradients and volume weights, then sums over the 14 integration sites in connectivity order. The [PhysJS replay](../../functions/tests/quadratic-plastic-chrono.test.ts) uses `forceVolume: 'current'` to match the brick's weighting.

| Quantity | Components | Maximum absolute error across dense and sparse |
| --- | ---: | ---: |
| Native unit-brick face force | 3780 | 2.21 × 10⁻¹² N |
| Independently integrated nodal force | 840 | 1.62 × 10⁻¹³ N |

Errors are rounded up from a Linux x86-64 capture. These numbers quantify agreement for the chosen quadrature and load paths. They do not estimate discretization error against a continuum solution.
