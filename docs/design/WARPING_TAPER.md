# Restrained torsion with a changing sectorial mode

Use `endWarping` on a [warping beam](WARPING_FRAMES.md), a [coupled matrix member](FPM_WARPING.md) or a [Wagner member](WAGNER_FRAMES.md). It describes the axial warping of an open section that changes along a straight member. This affects the seventh coordinate, the twist derivative k = θ′. The six ordinary section properties stay independent. Use FPM `endSection` for changes to the six stiffness and inertia channels.

Run [the example](../../examples/warping-taper.ts) with `bun examples/warping-taper.ts` after building. It reports tip rotation, restraining bimoment and stresses along a one-metre member. Dense and sparse models accept the same data, including version 1 JSON and YAML.

## Endpoint data

The top-level `young`, `warpingConstant` and `warpingMass` describe end A. Supply a `WarpingEndSection` for B. Omitting it retains a uniform sectorial mode.

```ts
const sectorial = {
  young: 800,
  warpingConstant: 0.12 / 800,
  warpingMass: 0.0004,
  endWarping: {
    modeScale: 1.6,
    warpingConstant: 0.03 * 1.6 ** 2 / 800,
    warpingMass: 0.0002 * 1.6 ** 2,
  },
}
```

| End field | Meaning | Default |
| --- | --- | --- |
| `warpingConstant` | Physical sectorial second moment Cw at B in m⁶, positive | Required |
| `warpingMass` | Physical sectorial mass moment μ at B in kg m³, nonnegative | μA CwB / CwA |
| `young` | Young's modulus E for this mode at B in Pa, positive | E at A |
| `modeScale` | Positive ratio r = ωB / ωA for corresponding fibers | 1 |

The ratio describes how a material point's signed sectorial coordinate ω changes. Both endpoints use **physical** second moments, already including that amplitude. If the warping function keeps its shape and amplitude while thickness or density changes, use r = 1. A changing amplitude also strains fibers at a uniform twist rate.

At local fraction t set s = 1 + (r − 1)t. Interpolate E, C and μ₀ linearly between their endpoint values. The endpoint pairs for C and μ₀ are (CwA, CwB / r²) and (μA, μB / r²). The physical moments along the member are C s² and μ₀ s². To refine a member, sample these physical moments at the new ends. Use the local ratio s(tB) / s(tA) on each submember. Keep the signed mode continuous through shared nodes.

## Forces, stress and energy

For a fiber with coordinate ωA in m² the axial warping displacement is −ωA s k. All derivatives below are with respect to reference distance x. Write H = E C and g = (s k)′ = s k′ + s′ k. The additional strain and kinetic energies per unit length are H g² / 2 and μ₀ s² (∂k/∂time)² / 2. The resulting quantities are

- Axial stress from warping equals −E ωA g.
- Bimoment B = H s g, conjugate to k.
- The torque term conjugate to k in the strain energy is H s′ g.
- The net warping torque is H s′ g − B′ = −s (H g)′.

For constant k and H, the changing amplitude produces stress and bimoment while the net warping torque vanishes. Omitting the product derivative would lose that stress. The assembly integrates both terms of the derivative, and includes the torque term H s′ g in the static bimoment balance. For this mode, cubic Hermite twist gives a stiffness integrand of degree at most six and a mass integrand of degree at most seven. Four Gauss points suffice. FPM members retain their own integration rule for the remaining terms.

Give `warpingFrameSection` and `wagnerFrameSection` the signed coordinate at A. Their `sectorial` result reports local physical properties, scale s, `modeGradient` g and `modeTorque` H s′ g whenever `endWarping` is present. Use the fields `equilibratedTorque` and `equilibratedBimoment` for static cut equilibrium, and the constitutive fields for stress recovery. The static cuts omit inertial forces.

The `loadSectorialCoordinate` of a distributed axial load also refers to A. Its generalized bimoment density is −ωA s fx. Multiplying two linear profiles can give a quadratic distribution even when direct `bimomentDensity` cancels its endpoint values. Both member load assembly and static cut recovery include the quadratic term. Direct applied torque and bimoment densities remain linear.

## Independent checks

### Chrono 10.0.0 bending and geometric stiffness controls

Chrono's tapered Timoshenko FPM element has six coordinates at each end. This check uses its bending block and the measured geometric stiffness of a prestressed Euler beam as a mathematical analogue of the two torsion coordinates. There is no direct native seventh-coordinate measurement here.

The comparison covers 124 members from four one-metre profiles split into 1, 2, 4, 8 and 16 equal intervals. Use GJ = 2, E = 800, polar line inertia 0.016 − 0.006 x and μ₀ = 0.0004 − 0.0002 x in SI units. In order, the (H, s) pairs are (0.12 − 0.09 x, 1), (0.04 + 0.14 x, 1), (0.12 − 0.09 x, 1 + 0.6 x) and (0.04 + 0.14 x, 1 − 0.4 x).

1. Use a Chrono `ChElementBeamEuler` on X, with axial rigidity 800 and extension 0.0025 times the member length. Subtract its unstressed stiffness from its stressed stiffness on local transverse translation Y and rotation Z at both ends. The measured tension differs from 2 N by at most 4.27e−14 N. This supplies the analogue of GJ.
2. Measure the same block of `ChElementBeamTaperedTimoshenkoFPM` with shear rigidities 1e10, bending stiffness H s², line mass equal to the polar line inertia, rotary inertia μ₀ s² and consistent mass. Add the geometric stiffness above. With s = 1, the largest relative block errors were 5.38e−8 for stiffness and 1.03e−7 for inertia. The norm here is the largest absolute entry. When s varies, simply interpolating endpoint moments misses the amplitude derivative and changes the interpolation of mass. Differences reached **6.16%** and **0.946%**, respectively.
3. For a second control, sample Chrono's Euler displacement and slope shape functions. Scale each slope by s and differentiate by a centered five-point stencil in natural coordinates with spacing 1/16. Integrate the slope derivative products with H, the scaled slope products with μ₀ and the displacement products with polar line inertia using four Gauss points. Add the same native geometric stiffness. Maximum relative differences in the resulting operators across all 124 members were 1.66e−14 for stiffness and 9.76e−16 for mass.

The [fixture](../../functions/tests/fixtures/chrono-warping-taper.csv) retains both pairs of row-major 4 × 4 blocks for one and two members. The [response controls](../../functions/tests/fixtures/warping-taper-response.csv) use independent Cholesky solves of the second pair. Fix twist and twist rate at the root. Apply 0.31 N m and −0.024 N m² at the tip, initially at rest. For dynamics, hold these loads for six steps and release through step 24. Use a 2 ms step. The sweep includes static meshes through 16 members and transient meshes through eight, with six observations per transient path. These compare the assembled equations and time integration with independent solutions. Chrono did not directly advance a restrained torsion model.

| Maximum absolute difference | Angle (rad) | Twist rate (1/m) | Spin (rad/s) | Time derivative of twist rate (1/(m s)) |
| --- | ---: | ---: | ---: | ---: |
| Dense and sparse static | 1.59e−13 | 4.46e−13 | 0 | 0 |
| Dense backward Euler and implicit midpoint | 5.15e−15 | 1.83e−14 | 2.26e−13 | 1.13e−12 |
| Sparse backward Euler | 1.09e−12 | 3.25e−12 | 2.72e−10 | 1.78e−9 |
| Sparse implicit midpoint | 2.26e−11 | 1.24e−9 | 3.13e−9 | 3.41e−7 |

The sparse solves used relative tolerance 1e−10 and absolute tolerance 1e−11. Midpoint retains short-period motion after release and is more sensitive to linear solver tolerances.

### Independent continuum solution

For the same tip loads, integrate θ′ = k, k′ = B / (H s²) − (s′/s) k and B′ = 2 k + (s′/s) B − 0.31. Start at θ = k = 0. Combine shots with root B = 0 and 1 to enforce B(1) = −0.024. Doubling fourth-order Runge–Kutta steps from 512 to 1024 changed the three [control values](../../functions/tests/fixtures/warping-taper-shooting.csv) by at most 2.43e−11. The largest absolute discrepancies across all four profiles and both solvers were

| Members | Root bimoment (N m²) | Tip angle (rad) | Tip twist rate (1/m) |
| ---: | ---: | ---: | ---: |
| 1 | 1.56e−2 | 7.77e−3 | 1.18e−2 |
| 2 | 4.10e−3 | 2.05e−3 | 8.15e−3 |
| 4 | 6.39e−4 | 3.20e−4 | 1.49e−3 |
| 8 | 6.29e−5 | 3.15e−5 | 1.52e−4 |
| 16 | 4.64e−6 | 2.32e−6 | 1.13e−5 |

## Limits

The model follows one normalized mode whose change is a common scalar across fibers. It assumes that mode remains uncoupled from mean extension and bending at every station. It cannot represent warping functions changing sign along a fiber, shape distortion, independent modes at a branch, or local buckling. The nonlinear Wagner law keeps its ordinary axial, polar and torsion properties uniform on each member. A changing sectorial mode does not introduce finite rotations of a bent centerline.
