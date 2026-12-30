# Enhanced assumed strain bricks

A thin [eight-node brick](HEXAHEDRA.md) can resist bending much too strongly. For example, the ordinary fully integrated brick predicts 0.003920 mm for a nearly incompressible cantilever whose tip corners should move 5 mm. Set `enhancedStrain: 'eas9'` to let the element relax spurious shear and thickness stresses. The enhanced brick gives 4.999999997 mm in the same one-cell test.

Run `bun run build` and `bun examples/hexa-enhancement.ts` for the [plane-strain example](../../examples/hexa-enhancement.ts).

## Choosing an element

Keep the original eight corner indices and material properties. The following element can be used in version 1 JSON or YAML [continuum scenarios](CONTINUUM.md).

```yaml
type: hexa
nodes: [0, 1, 2, 3, 4, 5, 6, 7]
young: 2700000
poisson: 0.49
density: 2700
enhancedStrain: eas9
```

- `structure` and `sparse-structure` use small strains. `solid` and `sparse-solid` accept `material: stvk` or [`material: mooney-rivlin`](MOONEY_RIVLIN.md) for finite rotations. Static, modal and transient solvers assemble the condensed tangent. The solid solvers also support `stepAdaptive`.
- `eas9` keeps the mode directions fixed in the reference cell. This preserves a uniform strain field even on warped cells. Choose this for general use.
- `chrono-10` follows the orthonormal tangent frame of the reference map at each point, matching the local basis of Project Chrono 10.0.0. On a warped cell the variation of that frame can perturb a uniform strain field.
- Both variants retain 24 translational coordinates. Lumped mass remains the default on meshes without curvature. Set `massModel: consistent` for inertia coupling. This uses 3 × 3 × 3 quadrature for `eas9` and the native 2 × 2 × 2 rule for `chrono-10`. These rules agree on affine cells.
- Omit the option for an ordinary brick. You can mix formulations in the same mesh. A single element cannot combine enhanced assumed strain with [free curvature](HEXA_CURVATURE.md). The latter adds nine dynamic coordinates that change the actual displacement field.

## Fields and tangent

The eight trilinear shape functions still give position, displacement, velocity and deformation gradient. The strain used for stress is the compatible small strain or Green–Lagrange strain E plus a local correction Gα. This leaves the geometry for `hexaPoint`, face loads and inversion checks unchanged.

Use `hexaStressAt` for linear structures and `solidStressAt` for finite rotations. Results include `enhancement.parameters`, the nine dimensionless amplitudes, and `enhancement.addition`, the symmetric 3 × 3 tensor Gα at the requested point in reference Cartesian axes. The returned small strain includes this addition. For StVK with finite rotations, the second Piola stress is S = C(E + Gα), first Piola stress is FS and the Cauchy stress is FSFᵀ/det F. The reported deformation gradient F remains kinematic. At the element center, `elementStress`, `solidResponse` and `sparseSolidResponse` report all nine parameters with a zero local addition.

Let r, s, t be parent coordinates and R, S, T the unit directions of their reference gradients at the center. Each column of G is a symmetric dyad multiplied by one coordinate and det J(center)/det J(point), where J is the reference map Jacobian. The products below use sym(A ⊗ B) = (A ⊗ B + B ⊗ A)/2. The parameter order is

```text
r RR, s SS, r RS, s RS, t TT, r RT, t RT, s ST, t ST
```

In the fixed frame, the determinant factor cancels the integration weight variation and every column has zero mean. The native frame option rotates R, S, T from the center tangent frame to the local one. In either case the integration uses eight Gauss points. For linear elasticity and StVK, a scaled 9 × 9 Cholesky solve minimizes the elastic energy on every trial. Mooney–Rivlin uses a nonlinear local solve with a variable tangent.

```text
H = ∫ Gᵀ C G dV         H α = −∫ Gᵀ C E dV
D = ∫ Gᵀ C B dV         B = ∂E/∂u
K = K(fixed α) − Dᵀ H⁻¹ D
```

The finite-rotation geometric stiffness uses the enhanced stress. The parameters have no mass or history, so rejected trials and failed time steps leave no stored local updates. The local condensation adds no global rows in either solver.

## Plane-strain bending check

A one-metre beam has width 0.2 m and depth h. Fix every Y translation and all root corners. Apply traction (−E'κz, 0, 0) on the free end, with E' = E/(1−ν²), E = 2.7 MPa and κ = 0.01 m⁻¹. Take z from the mid-plane. The exact plane-strain bending field is

```text
uₓ = −κ x z
uᵧ = 0
u_z = κ x²/2 + ν κ (z² − h²/4) / [2(1−ν)]
σₓₓ = −E' κ z        σᵧᵧ = ν σₓₓ        σ_zz = 0
```

The tip corners move 5 mm. For one layer across each transverse direction and n equal cells along X, the ordinary displacement element constrains thickness strain and incurs artificial shear. Its corner deflection divided by the exact value is E' / [λ + 2μ + μ/(nh)²] with Lamé coefficients λ and μ and h expressed in metres. The enhanced modes cancel the linear shear error and supply the Poisson thickness strain. The trilinear displacement between corners still lacks the quadratic terms.

| One 0.1 m deep cell | Ordinary corner deflection | Enhanced corner deflection |
| --- | ---: | ---: |
| ν = 0 | 0.098039 mm | 5 mm |
| ν = 0.24 | 0.127842 mm | 5 mm |
| ν = 0.49 | 0.129853 mm | 5 mm |
| ν = 0.4999 | 0.003920 mm | 5 mm |

Over these four Poisson ratios, depths 0.1 and 0.2 m and n = 1, 2, 4, 8, the largest relative errors were 1.21 × 10⁻⁹ for the enhanced corner deflection and 6.62 × 10⁻¹⁰ for top axial stress. This check isolates bending. There is no independent pressure field. General incompressibility, severe distortion and large material strains require separate convergence and material checks. Exactly ν = 0.5 is unsupported. Plastic and neo-Hookean materials and corotational kinematics are outside this formulation.

## Project Chrono 10.0.0 comparison

A standalone C++ control used eight ChNodeFEAxyz corners, ChElementHexaANCF_3813, zero initial local parameters, Mooney–Rivlin disabled, zero damping, E = 2.7 MPa, density 2,700 kg/m³ and consistent inertia. The six reference cells were a unit cube, a 1.4 × 0.48 × 0.31 m brick, its rigid rotation, a skew parallelepiped, a warped brick and its rotation. The reference rotation vector was (0.61, −0.27, 1.14) rad. At ν = 0.24, 0.49 and 0.4999, five imposed states covered rest, rigid motion, affine extension with shear, a nonuniform deformation and its rotated copy. The [force fixtures](../../functions/tests/fixtures/chrono-eas-fields.csv) retain four cells at ν = 0.49, including the actual reference positions and displacements.

The native resistance is the negative of ComputeInternalForces. To check tangent actions, use du[i] = cos(0.193(i+1)) from index zero, with centered differences at ±2 × 10⁻⁶ du. For the three orthogonal cells, peak resistance error was 1.02 × 10⁻⁶ N. On the rotated reference brick at ν = 0.24, native ComputeKRMmatricesGlobal differed from the centered derivative of the native resistance by up to 87,491 N in K du. The PhysJS derivative differed by at most 0.000523 N for the same three cells and Poisson ratio, rising to 0.803 N at ν = 0.4999 where K du reaches 2.52 × 10⁹ N.

For motion, fix corners 0, 3, 4, 7 and use ν = 0.24 and 0.49. Apply (240−90z, −110+120y, 270−35i) N at free corners i, using y,z ∈ {0,1} before scaling or rotation. Use nine loaded steps, five off, nine reversed and nine off. Step by 3 ms with implicit Euler, zero gravity and a sparse solve. Chrono used sparse LU with a 45-iteration limit and relative and absolute tolerances of 10⁻¹⁰ and 10⁻¹¹. Compare all four free corners at every time, giving 768 displacement vectors per reference geometry group. The [motion fixture](../../functions/tests/fixtures/chrono-eas-motion.csv) retains corner 6 of the rotated orthogonal brick at ν = 0.49.

| Maximum component difference against native motion | Orthogonal cells | Skew and warped cells |
| --- | ---: | ---: |
| Ordinary displacement brick | 4.090 mm | 7.941 mm |
| Fixed-frame EAS9 | 1.94 × 10⁻¹² m | 0.766 mm |
| Native-frame EAS9 | 1.94 × 10⁻¹² m | 0.743 mm |

### Why the skewed cells differ

In the [native normal-strain derivative](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChElementHexaANCF_3813.cpp#L397), one shear term uses `strainD_til(5)` for every column. Its coefficient vanishes for orthogonal reference cells. On the skewed and warped cells, the largest component of the sum of the eight native internal force vectors was 46,467 N at ν = 0.49 and 4.705 MN at ν = 0.4999. The variational PhysJS forces summed to within 1.50 × 10⁻⁸ N over all 90 poses. In the affine strain check the largest amplitude was 0.01009 in the native frame on warped cells and below 2.46 × 10⁻¹⁴ in the fixed frame.

Use `chronoHexaEASForces(model, elementIndex, dimensions, displacement?)` for a raw force comparison at an imposed configuration of a `chrono-10` enhanced StVK or Mooney–Rivlin cell. Pass the three positive nominal lengths supplied to SetInertFlexVec. The optional displacement is the global Float64Array. The result gives 24 entries in local corner order for the balanced `internal` resistance, the derivative `correction` and their sum `native`, plus the three-component `resultant` of that raw sum. This reconstruction matched all 2,160 native force components within 1.76 × 10⁻⁶ N. It is a diagnostic only. All Newton solves, reactions, energies and modes retain the balanced derivative.
