# Mooney–Rivlin rubber

Use `material: 'mooney-rivlin'` in a dense or sparse [finite-strain solid](SOLID_MECHANICS.md#finite-strain-solids) for a reversible elastomer with two distortional coefficients and a finite bulk modulus. The law supports four- and ten-node tetrahedra, ordinary [eight-node bricks](HEXAHEDRA.md), [free curvature](HEXA_CURVATURE.md) and [enhanced assumed strains](HEXA_ENHANCEMENT.md). Each volume element can have its own coefficients. Trusses retain their axial law.

Run `bun run build` and `bun examples/mooney-rivlin.ts`. The [example](../../examples/mooney-rivlin.ts) pulls a 0.5 m strip to 0.7 m. Its width contracts from 0.1 m to 0.08484017 m. Removing the load and taking four 1 ms implicit steps brings the length to 0.69312644 m.

## Material inputs

The helper `mooneyRivlin(c10, c01, bulkModulus?)` converts measured coefficients in Pa to the three element fields. Use nonnegative C10 and C01 with a positive sum and a positive finite bulk modulus K. The default K = 100(C10+C01) matches Project Chrono 10.0.0. The following assigns C10 = 56 kPa, C01 = 14 kPa and K = 7 MPa.

```ts
import { createSparseSolid, mooneyRivlin } from '@danielsimonjr/physjs';

const model = createSparseSolid({
  nodes,
  material: 'mooney-rivlin',
  massModel: 'consistent',
  elements: [{
    type: 'hexa',
    nodes: [0, 1, 2, 3, 4, 5, 6, 7],
    density: 1000,
    enhancedStrain: 'eas9',
    ...mooneyRivlin(56000, 14000),
  }],
});
```

For version 1 JSON or YAML, set the same small-strain Young modulus and Poisson ratio, plus `secondInvariantFraction`. A fraction of zero suppresses the second invariant and retains the quadratic volume penalty. A fraction of one suppresses the first invariant. Other constitutive laws reject this field. The example element above corresponds to

```yaml
type: hexa
nodes: [0, 1, 2, 3, 4, 5, 6, 7]
density: 1000
enhancedStrain: eas9
young: 417218.54304635763
poisson: 0.4900662251655629
secondInvariantFraction: 0.2
```

The conversions are μ = 2(C10+C01), E = 9Kμ/(3K+μ), ν = (3K−2μ)/(6K+2μ) and fraction = C01/(C10+C01). Inspect `model.elements[i].mooneyRivlin` for the resolved `c10`, `c01` and `bulkModulus` in Pa. Use the helper to avoid rounding a nearly incompressible ν to 0.5.

## Energy and stress

The material metric is C = FᵀF for a compatible displacement field. With nine enhanced modes it becomes C = FᵀF + 2Gα. Let Jₘ = √det C, I₁ = tr C, I₂ = [(tr C)² − tr(C²)]/2 and d = Jₘ^(−2/3). The stored energy W per unit reference volume and second Piola–Kirchhoff stress S are

```text
W = C10 (d I₁ − 3) + C01 (d² I₂ − 3) + K (Jₘ − 1)²/2
S = 2 C10 d [I − I₁ C⁻¹/3]
  + 2 C01 d² [I₁ I − C − 2 I₂ C⁻¹/3]
  + K Jₘ (Jₘ − 1) C⁻¹
```

At each point `solidStressAt` returns the usual `deformation` F, `jacobian` det F, `piola` FS and `stress` FSFᵀ/det F. Its `mooneyRivlin` result adds `materialJacobian` Jₘ, `firstIsochoric` d I₁, `secondIsochoric` d² I₂, `energyDensity` W and `secondPiola` S. When strains are enhanced, det F continues to measure the actual change in volume. The pressure penalty acts on Jₘ. The element results from `solidResponse` and `sparseSolidResponse` sample the center.

The tangent differentiates both isochoric rescalings, the volume penalty and F in FS. For enhanced bricks the solver also enforces ∫ Gᵀ S dV = 0 at each trial, recomputes the local material tangent and condenses its nine variables. This changes both the residual and the tangent. Scaled pivoted LU handles the possibly indefinite local Hessian. The local solve starts at zero, allows 32 Newton corrections and halves a correction at most 16 times to preserve a positive definite metric and reduce the residual. Rejected trials carry no material history. Static Newton, implicit dynamics, adaptive stepping and modal analysis use the same tangent.

Large dilatation can destabilize enhanced strain modes. For a uniformly dilated cube, the local shear mode stiffness vanishes at K Jₘ(Jₘ−1) = μ. Under the default bulk law this occurs at stretch 1.00649612 along all three axes. The implementation rejects a numerically singular tangent. Beyond a loss of stability a stationary branch can be a saddle point, and the local solve need not be unique. Use the ordinary displacement formulation or refine and check an alternative mesh when the enhanced modes are unreliable. The law provides finite compressibility and elastic unloading. It excludes exact incompressibility, plasticity, hysteresis, damage and strain-rate dependence.

## Independent extension and compression

A traction-controlled unit cube has one symmetry plane per coordinate and free lateral contraction. For target axial stretch s and equal lateral stretches y, set J = sy², X = s²/J^(2/3), Y = y²/J^(2/3). The axial minus transverse Cauchy stress is

```text
D = (2/J) [C10 (X−Y) + C01 (1/Y−1/X)].
```

Solve K(J−1)−D/3 = 0 by scalar bisection on y. Apply nominal axial traction y²D on the reference end face. At s = 1.4 with the example material this gives y = 0.8484016899 and traction 116383.234 Pa. The resulting Cauchy stress is 161691.567 Pa. Over s = 0.72, 1.18, 1.4, 1.8, K = 0.7 or 7 MPa and the four coefficient pairs below, the sparse enhanced brick matched all 32 displacement fields within 8.09 × 10⁻¹³ m. Transverse stress residuals were below 5.10 × 10⁻⁸ Pa.

## Project Chrono 10.0.0 controls

A standalone C++ control used ChElementHexaANCF_3813, `SetMooneyRivlin(true)`, `SetMRCoefficients`, zero initial enhanced strain and zero damping. The coefficient pairs (C10,C01) in kPa were (56,14), (14,56), (70,0) and (0,70). The [native bulk penalty](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChElementHexaANCF_3813.cpp#L481) is 7 MPa for all four pairs. Density was 1,000 kg/m³. PhysJS used consistent inertia and `enhancedStrain: 'chrono-10'` for the direct comparison.

The six [reference cells](HEXA_ENHANCEMENT.md#project-chrono-1000-comparison) include rectangular, rotated, skew and warped geometries. The eight imposed states are rest, rigid motion, simple shear of 0.6, nonuniform deformation, a rotated copy, uniform stretch 0.91, isochoric extension 1.45 and uniform stretch 1.045. The [force fixtures](../../functions/tests/fixtures/chrono-rubber-fields.csv) include the actual reference and imposed displacements for three of the 24 shape and material combinations.

For motion, apply 0.075(240−90z, −110+120y, 270−35i) N to free corners i = 1, 2, 5, 6 with y,z ∈ {0,1} the unscaled corner coordinates. Fix the four other corners. Use the first two materials, zero gravity and 6 ms implicit Euler steps. Load for nine steps, remove for five, reverse for nine and release for nine. The native sparse LU run used 45 iterations at most, 10⁻¹⁰ relative and 10⁻¹¹ absolute tolerances. The [motion fixture](../../functions/tests/fixtures/chrono-rubber-motion.csv) retains corner 6 of the rotated rectangular brick for the first material.

| Peak component error vs Chrono | Orthogonal cells | Skew and warped cells |
| --- | ---: | ---: |
| Native-frame physical resistance | 1.87 × 10⁻⁹ N | 79,099 N |
| Raw force diagnostic | 1.87 × 10⁻⁹ N | 9.75 × 10⁻⁶ N |
| Native-frame motion | 7.99 × 10⁻¹³ m | 0.573 mm |
| Fixed-frame EAS9 motion | 7.99 × 10⁻¹³ m | 0.644 mm |
| Ordinary displacement brick motion | 3.379 mm | 6.197 mm |

On nonorthogonal reference cells the [native normal-strain derivative](HEXA_ENHANCEMENT.md#why-the-skewed-cells-differ) again produces unbalanced forces, reaching 27,212 N in one component of their sum. PhysJS keeps equilibrium forces balanced to within 3 × 10⁻¹⁰ N in the sweep. `chronoHexaEASForces` separately reconstructs raw resistance for imposed states. Use the balanced forces for solving.

### Tangent accuracy

Use du[i] = cos(0.193(i+1)) from index zero and centered differences at ±2 × 10⁻⁶ du. On the three orthogonal cells the PhysJS tangent action differed from the native centered force derivative by up to 3.391 N. Chrono stops its [local strain iteration](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChElementHexaANCF_3813.cpp#L1349) at an absolute residual of 10⁻⁵. Scaling both coefficients by 100 scales the stress and local residual by 100 at the same deformation. Dividing measured forces by 100 restores their original units and reduces the effect of this stopping threshold.

For the [scaled controls](../../functions/tests/fixtures/chrono-rubber-scaled.csv), the peak tangent discrepancy fell to 0.003745 N. The unscaled native stiffness action differed from that same measured derivative by 20.19 N on axis-aligned cells and 118,447 N on the rotated reference cell. PhysJS retains the analytical derivative. Against centered differences of its own physical force at ±10⁻⁶ du, peak tangent error was 0.0116 N over all six shapes and both enhanced frames. These controls cover the native enhanced brick. The other element families use the same material law and are checked analytically and by numerical differentiation in [the tests](../../functions/tests/mooney-rivlin.test.ts).
