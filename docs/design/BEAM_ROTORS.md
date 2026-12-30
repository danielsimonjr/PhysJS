# Spatial beam nodal inertia and body spin

Use `inertiaTensor` on a [spatial beam node](SPATIAL_BEAMS.md) for a centered flywheel, equipment mount or other rigid payload whose principal moments differ. The optional `rotaryRule` on a beam model controls the angular time discretization. Run [the free bearing example](../../examples/beam-rotor.ts) with `bun examples/beam-rotor.ts` after building.

```ts
const rotor: SpatialBeamNode = {
  position: [0, 0, 0],
  mass: 2,
  inertiaTensor: [
    [0.5, 0.07, -0.03],
    [0.07, 0.6, 0.05],
    [-0.03, 0.05, 0.8]
  ]
}
const model = createSparseSpatialBeam({
  nodes: [rotor, support], elements, rotaryRule: 'chrono-10'
})
model.velocity.set([1.8, -0.6, 3.7], 3)
stepSparseSpatialBeam(model, 0.004)
const { spin, kinetic } = spatialBeamInertia(model, 0)
```

The symmetric tensor gives the actual entries of the inertia matrix about the node in its reference axes in kg m². In the usual integral convention the XY entry is −∫ x y dm. The matrix must be positive definite with principal moments satisfying the triangle inequalities. Planar bodies with equality are allowed. Choose either this tensor or the existing scalar `inertia`. Member contributions add to the nodal values. `velocity` and `spin` always use world axes. Supply the same options for dense and sparse solvers and version 1 JSON or YAML. Checkpoint restore requires the same inertial model. Omitted and explicit `'world'` rules are equivalent.

## Angular equations

The default `rotaryRule: 'world'` takes the difference of angular momenta in inertial coordinates. Under zero applied moment an unconstrained centered node conserves world spin up to solver tolerance. The optional `'chrono-10'` uses the body-coordinate Euler equations measured for ChNodeFEAxyzrot. It supports centered, lumped nodes. Keep the default with [offset mass centers](BEAM_MASS.md) or distributed consistent mass.

Let R be the new node orientation relative to the reference, J the constant reference inertia, h the step size, α mass damping, Ω world angular velocity and ω = Rᵀ Ω. Subscripts 0 refer to the previous step. The body-coordinate rule adds the following world moment to the residual.

```text
Ω = log(R R₀ᵀ) / h
ω₀ = R₀ᵀ Ω₀
moment = R [ J ((ω − ω₀)/h + α ω) + ω × Jω ]
```

Newton derivatives include the changing frame, the logarithm and the gyroscopic term. A body-fixed torque uses `localTorque` and a world moment uses the last three entries of each six-component `load`. The two rules solve the same continuous balance for a centered mass. At finite time steps, body-coordinate backward Euler can change world angular momentum and dissipate rotational energy even for a free node. Both integrators require resolvable angular increments below π. Adaptive SDIRK2 extrapolates the body spin between stages and expresses it at the second stage base orientation.

For a torque-free symmetric top with J = diag(A,A,C), the third body rate is constant and the transverse body spin rotates at ν = (C − A) ωz / A. One body-coordinate backward Euler step multiplies ωx + i ωy by 1/(1 − i ν h). [Tests](../../functions/tests/beam-rotor.test.ts) check this discrete identity, second-order convergence to the continuous solution, the full inertia Jacobian, the distinct world-momentum default, dense/sparse checkpoint transfer and failed-step rollback.

## Chrono 10.0.0 comparison

Use ChSystemSMC, one free ChNodeFEAxyzrot of 2 kg, no gravity, ChSolverSparseQR and ChTimestepperEulerImplicit at 1e−13 absolute and 1e−12 relative tolerances. Start at Rx(0.7) Rz(−0.4) radians with world rate (1.8, −0.6, 3.7) rad/s. The three inertia cases are 0.5 times identity, diag(0.5, 0.6, 0.8) and the full matrix above. Run 40 steps at 4 and 10 ms, either freely or with a local torque (−0.8, 1.2, −1.4) N m applied for the first 20 steps. PhysJS uses a centered translational bearing whose wrench stays zero, Newton tolerances 1e−10 absolute and 1e−11 relative.

For the 480 native step records the maximum body torque residual was 2.28e−11 N m including the gyroscopic term. Omitting that term gave 1.892 N m. Peak absolute component differences against the native histories were as follows.

| PhysJS rule | Quaternion | World rate (rad/s) | Body rate (rad/s) |
| --- | ---: | ---: | ---: |
| World momentum | 3.92e−3 | 3.18e−2 | 3.71e−2 |
| Chrono body balance, dense and sparse | 9.08e−13 | 2.04e−11 | 2.02e−11 |

The [offset bushing controls](BEAM_BUSHINGS.md#comparison-with-project-chrono-1000) separate this angular update from the force convention. Combining both native options reduced the maximum nodal moment discrepancy across 240 moving samples from 1.38e−5 to 1.91e−8 N m and the position discrepancy from 2.10e−9 to 2.35e−11 m. Each setting is independent. The Chrono bushing force convention can introduce a net moment even with the body update.
