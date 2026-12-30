# Coupled and tapered Cosserat sections

An anisotropic spar can twist under an axial load or bend under a torque. Use `cosserat.rigidityMatrix` to supply the full six-by-six elastic section law. Give `endRigidityMatrix` as well when that law varies linearly between the member ends. Both fields work with the [two-node midpoint beam](COSSERAT_BEAMS.md) and [B-spline beams](BEAM_SPLINES.md), including yielding, mixed members, implicit motion and [distributed inertia](SPLINE_INERTIA.md).

Run `bun run build` and `bun examples/coupled-cosserat.ts`. The [example](../../examples/coupled-cosserat.ts) loads a one-metre tapered beam, saves the loaded state in YAML, restores it and reverses the load. An axial load of 12 N and a torque of 0.09 N m lead to the following results.

| Applied load factor | Tip extension (mm) | Twist (rad) | Cumulative dissipation (J) |
| ---: | ---: | ---: | ---: |
| 1 | 30.3972 | 0.159091 | 0.167636 |
| 0 | 20.0001 | 0.159091 | 0.167636 |
| −1 | 1.60282 | 0.0433883 | 0.237190 |
| 0 | 12.0000 | 0.0433883 | 0.237190 |

## Input and results

This member fragment uses the example's material data. Both JSON and YAML version 1 spatial beams accept these fields. Use `spatial-beam` or `sparse-spatial-beam` and supply the nodes, section dimensions and reference frame as in the example.

```yaml
cosserat:
  rigidityMatrix:
    - [800, 0, 0, 6, 0, 0]
    - [0, 40, 0, 0, 0, 0]
    - [0, 0, 24, 0, 0, 0]
    - [6, 0, 0, 1.2, 0, 0]
    - [0, 0, 0, 0, 1, 0]
    - [0, 0, 0, 0, 0, 2]
  endRigidityMatrix:
    - [1600, 0, 0, 12, 0, 0]
    - [0, 80, 0, 0, 0, 0]
    - [0, 0, 48, 0, 0, 0]
    - [12, 0, 0, 2.4, 0, 0]
    - [0, 0, 0, 0, 2, 0]
    - [0, 0, 0, 0, 0, 4]
  plasticity:
    yield: [8, 0.8, 0.72, 0.048, 0.05, 0.12]
    hardening: [160, 4.4, 2.88, 0.168, 0.17, 0.3]
    kinematicHardening: [40, 2.8, 2.16, 0.096, 0.04, 0.12]
  spline:
    degree: 2
    integration: full
    massRule: consistent
```

- Columns correspond to axial strain, two engineering shear strains, twist and two curvatures. Rows correspond to axial force, Y and Z shears, torque, Y and Z moments. The local material frame follows the beam. Units are N in the upper-left block, N m in the cross blocks and N m² in the lower-right block.
- Each matrix must be finite, symmetric and positive definite. The implementation checks symmetry to roundoff relative to the geometric mean of the corresponding diagonals. It rejects equilibrated Cholesky pivots at or below 128 times machine epsilon.
- The matrix supplies the entire local elastic law. `shearRigidity` is optional and the matrix takes precedence. Keep the normal positive geometry, density, Young and shear modulus inputs required by the beam constructor. Density, area and inertia data determine mass independently. Put signed elastic coupling, eccentricity effects and rotated elastic axes in the matrix. The ordinary beam's `endSection`, `elasticCenter`, `shearCenter`, `elasticAngle`, `iyz` and `shearCoupling` fields are unavailable on Cosserat members.
- With endpoint matrices C₀ and C₁ the local law is C(t) = (1−t)C₀ + t C₁. For a spline with parameter u on [a,b], t = (u−a)/(b−a) spans the entire original knot domain, including nonuniform intervals. This matches normalized distance only for constant parameter speed. The midpoint member samples t = ½. Its sections report that one material state along the member. Refine the mesh for a strong taper.
- The endpoint law changes stiffness only. Inertia, yield thresholds and hardening slopes remain uniform within a member. Independent station histories allow different portions to yield and unload at different times.

To evaluate one material point, pass a `CosseratMatrix` as the first argument of `cosseratSectionResponse(C, strain, plasticity, previous)`. Omit plasticity for an elastic sample. For a matrix input, `response.tangentMatrix` contains the full six-by-six algorithmic derivative. `response.tangent` always contains the six diagonal entries. The existing six-number rigidity input retains the original uncoupled implementation. The stress array holds generalized section resultants.

For a structure, inspect `spatialBeamSection(model, element, t).cosserat`. On a plastic spline use actual Gauss coordinates, available in each compiled span's `spline.stations`. The total elastic energy density is ½ σᵀ εₑ. With cross terms, partial quantities such as `shearDensity` are signed work contributions. Only the total is required to be nonnegative.

## Simultaneous plastic flow

The six yield surfaces are bounds on the signed resultants shifted by their backstresses. Because C couples the strains, changing plastic twist can unload the axial face. Clipping each trial component separately can leave other resultants outside their bounds.

Let p and a denote the previous signed and accumulated plastic strains or curvatures. Let ε be the total deformation vector. Use fixed positive Y for the initial thresholds and nonnegative H and B for isotropic and kinematic hardening slopes. Products among vectors below are componentwise.

```text
A = C + diag(H + B)
f = C (ε − p) − B p
y = Y + H a
d = arg min [ ½ dᵀ A d − fᵀ d + Σ yᵢ |dᵢ| ]
p′ = p + d
a′ = a + |d|
σ = C (ε − p′)
```

This strictly convex local problem has one minimizer. At that solution every component satisfies |σᵢ − Bᵢ p′ᵢ| ≤ Yᵢ + Hᵢ a′ᵢ. A nonzero increment places the shifted resultant on its bound with the same sign as the increment. The active-set solver adds the most violated face after diagonal scaling, solves the simultaneous equations and releases a face if the solution would reverse its increment. At a corner with no new flow it takes the elastic one-sided derivative within roundoff.

For active indices S, the material tangent is C − C[:,S] A[S,S]⁻¹ C[S,:]. The implementation reuses the small equilibrated Cholesky factor and differentiates active consistency directly to resolve small hardening slopes. A perfectly plastic active row has zero slope. Load-controlled equilibrium can cease to exist at a plateau. Use prescribed motions to trace it.

The variational member uses the Hessian of the incremental potential, including mixed second derivatives. The `average` rule differentiates the end wrench transfer. Both include director motion. The same station histories feed dense and sparse Newton solves, the optional velocity predictor and [adaptive backward Euler](ADAPTIVE_SPATIAL.md). A failed interval preserves accepted histories. [Checkpoints](COSSERAT_BEAMS.md) also check both rigidity matrices and their ordering.

## Independent checks

### Tapered extension and torque

Use the YAML elastic data above without plasticity and set length to 1 m. Apply 8 N and 0.11 N m along the X axis of a straight cantilever. Its axial and torsion block is (1+x) [[800,6],[6,1.2]] for x in [0,1]. The section force and torque are constant. Integrating the strain gives the exact extension and twist.

```text
u = log(2) (1.2 × 8 − 6 × 0.11) / 924 = 0.00670642402 m
φ = log(2) (800 × 0.11 − 6 × 8) / 924 = 0.03000637145 rad
```

The table gives absolute tip rotation errors in radians using equal spans, Greville controls, one-point linear members and full quadrature for higher degrees. The 16-span absolute extension errors were 1.181e−6 m, 1.926e−10 m and 9.75e−14 m respectively. These are errors of a tip functional on a smooth straight beam.

| Spans | Linear | Quadratic | Cubic |
| ---: | ---: | ---: | ---: |
| 1 | 1.14634e−3 | 3.63415e−5 | 1.10335e−6 |
| 2 | 3.21770e−4 | 3.37115e−6 | 6.36435e−8 |
| 4 | 8.34324e−5 | 2.20805e−7 | 1.28478e−9 |
| 8 | 2.10661e−5 | 1.38149e−8 | 2.44981e−11 |
| 16 | 5.27992e−6 | 8.61342e−10 | 4.35912e−13 |

### Plasticity and assembly

A separate Python calculation minimized the same incremental potential by cyclic scalar soft thresholding, starting from zero history and using only the prescribed strains. At each iteration it updates dᵢ using the signed excess of fᵢ − Σⱼ≠ᵢ Aᵢⱼ dⱼ over yᵢ divided by Aᵢᵢ. Iteration stops when the largest coordinate change is below 1e−16. For the 1,188 section states below, the peak differences from PhysJS were 8.89e−15 or less in SI resultants and 1.12e−16 or less in deformation history. The peak yield violation was 5.33e−15 or less.

The [regression tests](../../functions/tests/coupled-cosserat.test.ts) also solve a two-channel plastic consistency equation analytically, check release of a previously active face and differentiate the section and assembled systems by centered differences. A uniform beam with the first example matrix and loads (12 N, 0.09 N m) retains plastic extension (12−8)/(160+40) = 0.02 m and twist (0.09−0.048)/(0.168+0.096) = 0.1590909 rad after unloading.

## Project Chrono 10.0.0 comparison

An external C++ client measured `ChElasticityCosseratGeneric`, `ChPlasticityCosseratLumped` and `ChElementBeamIGA`. Repeating the run produced identical values for 1,188 section states and 432 dynamic samples. The [section fixture](../../functions/tests/fixtures/chrono-coupled-sections.csv) and [motion fixture](../../functions/tests/fixtures/chrono-coupled-motion.csv) retain representative complete paths.

Set K=(800,40,24,1.2,1,2), R=(0.45,−0.22,0.33,0.76,−0.28,0.56) and Cᵢᵢ=Kᵢ(1+t Rᵢ). For i<j set Cᵢⱼ=Cⱼᵢ=(1−1.75t) aᵢⱼ √(Kᵢ Kⱼ). The strict upper triangle of a in row order is

```text
0.015, −0.08, 0.22, −0.12, 0.15
0.08, 0.11, 0.06, −0.13
−0.1, 0.06, 0.04
−0.12, 0.08
0.07
```

### Section responses

At t = 0, 0.37 and 1 assign C to `Ematrix()`. For each configuration use six unit directions and three additional vectors (1,−1.1,0.65,−0.9,1.35,0.8), (1,0,0,0.79,0,0) and (−0.94,0,0,0,0,0.53). Multiply each component by Yᵢ/Kᵢ and by the 22 successive ratios in the section fixture. Call `ComputeStress` for the elastic paths. For plasticity set the six yield and backstress ramps to the example's Y,H,B values. Set the native iteration cap to 50 and tolerance to 1e−13. Call `ComputeStressWithReturnMapping` with a copy of the previous state and commit it once per sample.

| Native control | Samples | Peak resultant difference (N or N m) | Peak signed deformation difference |
| --- | ---: | ---: | ---: |
| Elastic | 594 | 7.11e−15 | 0 |
| Plastic, isolated Z shear or one curvature | 264 | 4.45e−16 | 3.47e−17 |
| Plastic, isolated Y shear | 66 | 1.031 | 0.02577 |
| Plastic, isolated axial or combined inputs | 264 | 1.095 | 0.04866 |

An axial input alone can activate multiple bounds. In 133 of the 594 native plastic responses at least one bound was exceeded by more than 1e−10. For example, on the axial and torque path at t=0 and ratio 2.5 the measured torque was 0.0867786 N m while the native plastic history gave an upper bound of 0.0688560 N m. PhysJS returned 0.0725357 N m with its corresponding updated bound. It maintains simultaneous consistency even when this differs from the measured native law.

### Implicit motion

Use a straight one-metre clamped beam with 1, 2 or 4 equal spans, degrees 1 to 3, Greville coordinates and p integration points for degree p. Use C(0) throughout. Repeat the degree-one runs with C sampled at each span midpoint, giving independent native sections for the linear taper. Use `ChInertiaCosseratSimple` with the example density, area and area moments. Use lumped mass, gyroscopic terms, sparse LU, implicit Euler, zero gravity and zero damping with the elastic law. Run 36 steps of 2 ms. The native iteration cap was 45, relative tolerance 1e−11 and absolute tolerance 1e−13. Apply a world tip force (0.85,−0.11,0.069) N and a local tip torque (0.002,−0.001,0.003) N m. The load factor is +1 through step 10, zero through 17, −1 through 27 and zero thereafter.

PhysJS used sparse assembly, Newton tolerances 1e−11 and the equal spline mass rule. These are componentwise peak differences, with orientation measured as a relative rotation angle. Average uses span-relative logarithms and basis-weighted moments. Variational uses the default cumulative rotation and work-conjugate moments.

| Rule and geometry | States | Displacement (m) | Rotation (rad) | Velocity (m/s) | Spin (rad/s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Average, uniform midpoint | 108 | 3.59e−8 | 1.64e−6 | 1.19e−6 | 5.59e−5 |
| Average, tapered midpoint | 108 | 3.21e−8 | 5.07e−7 | 9.31e−7 | 2.53e−5 |
| Average, quadratic and cubic | 216 | 6.62e−8 | 1.77e−6 | 2.68e−6 | 9.37e−5 |
| Variational, uniform midpoint | 108 | 4.23e−8 | 1.90e−6 | 1.56e−6 | 6.66e−5 |
| Variational, tapered midpoint | 108 | 3.44e−8 | 4.56e−7 | 9.36e−7 | 4.00e−5 |
| Variational, quadratic and cubic | 216 | 9.25e−8 | 2.08e−6 | 3.03e−6 | 1.44e−4 |

The dynamic comparisons cover small mixed rotations on elastic beams. The independent taper study checks a continuously varying spline law. The native midpoint comparison samples a separate constant section on each element. No native continuously tapered IGA element is assumed.

## Limits

This is a finite-rotation rod with linear elastic section coefficients and optional generalized plastic strains. The section yield domain is a box in shifted resultant space. For triangular geometry, integrated section rigidity and axial plasticity by material point, use [fiber sections](FIBER_BEAMS.md). Cross-sectional damage, continuum finite-strain plasticity in the section and a smooth axial-bending interaction surface are outside the resultant model. Strongly ill-conditioned section data can lose accuracy. Check convergence with respect to both space and load increments.
