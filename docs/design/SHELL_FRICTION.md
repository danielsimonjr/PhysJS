# Friction and impact damping between flexible shells

Use [two-sided contact](SHELL_CONTACT.md) to find nearby panels automatically during bending, sliding and recontact after complete delamination. The options below add a compression dashpot and a tangential spring limited by Coulomb friction. The solver applies equal and opposite forces at a common point between the two midsurfaces. Both shells receive the corresponding bending moments.

## Try the example

Run `bun run build`, then `bun examples/shell-friction.ts`. The [example](../../examples/shell-friction.ts) loads a version 1 YAML model with two 1 m squares. Each panel is 0.1 m thick and weighs 4 kg. The initial midsurface clearance is 96 mm, giving 4 mm of compression. Use the following options in either `spatial-shell` or `sparse-spatial-shell`. JSON accepts the same fields.

```yaml
selfContact:
  normalStiffness: 20000
  normalDamping: 80
  friction: 0.25
  shearStiffness: 10000
  memory: elastic
```

The first part holds both squares flat, then moves the upper square in x under 80 N of normal force. The spring reaches its 20 N friction limit after 2 mm of tangential travel. The next increments reverse the drive and finally lift the upper square by 10 mm.

| Travel x (mm) | Lift (mm) | Actuator x (N) | Contact elastic energy (J) | Cumulative friction loss (J) |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 0 | 10 | 0.165 | 0 |
| 4 | 0 | 20 | 0.180 | 0.040 |
| 3 | 0 | 10 | 0.165 | 0.040 |
| 1 | 0 | −10 | 0.165 | 0.040 |
| 1 | 10 | 0 | 0 | 0.045 |

The second part starts both panels free at opposite horizontal velocities of 1 m/s. Contact excites spin and bending. In 6 ms of adaptive motion, nine accepted macro steps gave 0.16769 J of friction loss and 0.007503 J of normal damping loss. Both measurements depend on the selected tolerances.

## Select a law

Let δ be positive indentation in m, Kₙ the normal stiffness coefficient and Cₙ the damping coefficient. Let f = 1 for the default `law: hooke` and f = √δ for `law: hertz`. The pressure is max(0, f(Kₙδ + Cₙδ̇)). A rapid release can therefore reach zero force before the surfaces separate. The solver evaluates δ̇ by backward difference of positive indentation, counting only the part of an approach after contact begins.

| Setting | Meaning |
| --- | --- |
| `normalStiffness` | Required positive Kₙ in Pa/m for Hooke or Pa/m³ᐟ² for Hertz |
| `normalDamping` | Nonnegative Cₙ in Pa s/m for Hooke or Pa s/m³ᐟ² for Hertz. Default zero |
| `friction` | Nonnegative Coulomb coefficient μ. Default zero |
| `shearStiffness` | Kₜ in Pa/m for elastic memory. With one-step memory use the units of Kₙ |
| `shearDamping` | Cₜ for one-step memory in the units of Cₙ. Default zero |
| `memory` | `elastic` by default for a spring or `one-step` by default with shear damping |

A positive friction coefficient requires a positive shear stiffness or shear damping. The solver rejects negative coefficients and a shear dashpot with elastic memory. Static solves omit all dashpot forces. The normal elastic energy per reference area is Kₙδ²/2 for Hooke and 2Kₙδ⁵ᐟ²/5 for Hertz. The Hertz coefficients are effective surface parameters. Select them for the contact geometry and units being modeled.

- **Elastic memory** retains tangential spring extension at each station. It adds the current tangential displacement, then returns the spring to the Coulomb bound μ times pressure. Its stiffness stays constant with indentation, including with a Hertz normal law. Elastic unloading can reverse the tangential force. Contact lost at an edge, separation or a zero normal force releases the remaining spring energy into the loss total.
- **One-step memory** limits the magnitude of f(Kₜ + Cₜ/Δt) times the current tangential displacement. It charges the work as dissipation, with no retained extension. Holding the station fixed gives zero shear next time. A nonzero Kₜ in this mode makes the law step-size dependent. Use fixed increments. With Kₜ = 0 and Cₜ positive, the law is a regularized velocity-dependent Coulomb model suitable for adaptive stepping.

## Reading and controlling the solve

Read `s.lastContact` for the last accepted forces, elastic slip and losses when friction or damping is enabled. It is initially absent. Treat this state as read-only. The solver uses it for the next increment and replaces it only after a successful solve.

Use `spatialShellResponse(s, u, q, 0, 0, dt)` or `sparseSpatialShellResponse` to evaluate a **trial** from the accepted pose to displacement u and quaternion field q in dt seconds. Omit the final argument for a static trial. A new static query can differ from the last accepted dynamic load because the dashpots no longer act and one-step shear has no retained extension.

- `selfContact.elastic` includes both normal and tangential stored energy. `frictionDissipation` and `dampingDissipation` include accumulated loss through the trial. The shell's energy totals include these contributions already.
- Each station's `force` includes shear. Its optional `shear` reports tangential force, `sourceMoment` and `targetMoment` in N m, `elasticSlip` in world metres, stored energy, incremental loss in J and `state`. The state is `stick` for an unsaturated elastic spring, `one-step` for unsaturated one-step shear and `slip` at the active limit.
- Distribute the reported force to the source nodes with `sourceWeights` and its opposite to the target nodes with `targetWeights`. Use the same weights for each side's own moment. Both moments can point in the same direction.

Backward Euler uses the actual substep duration. `stepAdaptive` compares total stored contact energy, the two loss totals and matching elastic slip vectors between coarse and fine solves. The optional `contactEnergyTolerance` sets the absolute energy floor in J, default 10⁻⁶. Slip uses the displacement floor. Failed solves preserve pose, velocity, time, reactions, stored slip and losses. Use smaller increments when contact switches abruptly.

## Material motion, moments and energy

The closest target point moves during sliding. To measure slip, evaluate the previous material separation at the **current** target coordinates. Transport that vector and the old spring through the weighted increments of the two panels' nodal rotations. Project the relative displacement onto the current tangent plane. A shared rigid rotation transports the stored slip and produces no new shear. When an elastic station enters contact, a linear gap estimate scales its displacement to the portion of the increment in contact. During cohesive rupture, shear work belongs to the cohesive law. Contact friction starts on the increment after full release.

Match each old spring to the same source station and target, or a neighboring target sharing a node as the station crosses a seam. A previous contact is consumed at most once. Any unmatched stored spring energy enters the loss total. Rapid changes of surface normal and nonuniform nodal rotations can shorten a transported vector. The resulting change in its stored energy is counted as a transport loss. Refining increments and the mesh reduces this approximation. Avoid crossing several panels in a single step.

For midsurface points p and q with radii rₛ and rₜ, both forces act at p − rₛ(p − q)/(rₛ + rₜ). With equal radii, 96 mm spacing and 10 N of tangential force, each midsurface receives a 0.48 N m couple. The implementation differentiates both lever arms, projection coordinates, shape weights, transported rotations, damping and the active Coulomb branch. The resulting nonsymmetric tangent uses residual backtracking. The [tests](../../functions/tests/shell-friction.test.ts) compare 6,912 entries against central differences on a warped patch with face, edge and corner hits. Maximum absolute discrepancy was 2.19 × 10⁻⁵ in SI units across translational and rotational entries. Combined net force and moment norms were below 10⁻⁹.

A free impact still has time integration error. With zero net endpoint moment, backward Euler gives ΔL = Δt Σ m(vₙ₊₁ × vₙ) because positions advance with the new velocity. The free example over 6 ms gave angular momentum changes of 0.000767, 0.000393 and 0.000199 kg m²/s with 1, 0.5 and 0.25 ms steps. Subtracting the predicted change left a residual below 10⁻⁸. Reported material losses exclude numerical damping from integration.

## Chrono 10.0.0 measurements

Run `cd functions && bun test tests/shell-friction*.test.ts`. The [native comparison](../../functions/tests/shell-friction-chrono.test.ts) uses [336 captured rows](../../functions/tests/fixtures/chrono-shell-friction.csv) from an isolated Linux C++ program. It uses the same [two moving FEA node clouds](SHELL_CONTACT.md#project-chrono-1000-comparison), sphere proxies, mass ratios, solver, time integrator and sampling times as the undamped comparison.

The native setup used `ChSystemSMC` with explicit coefficients, `SetContactStiff(false)`, tangential `OneStep`, slip threshold 10⁻¹⁰ m/s and friction 0.25. Both Hooke materials used Kn = 5000, Kt = 2500, Gn = 40 and Gt = 10. The [native FEA contactables](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono/fea/ChContactSurfaceNodeCloud.h) report a contact mass of 1 kg even when the integrated node has mass 2 kg. The reduced mass for the dashpots is therefore 0.5 kg. Four stations per square metre give PhysJS coefficients Kₙ = 20,000, Kₜ = 10,000, Cₙ = 80 and Cₜ = 20 in one-step mode. For Hertz the probe multiplied the four native inputs by 400. With the measured default effective curvature radius of 0.1 m, the matching PhysJS coefficients are 40 times the Hooke values.

The first 192 rows measure initial forces. Combine each law with indentations of 4 or 10 mm, closing speeds of 0, 0.5, −0.25 or −3 m/s, tangential speeds of 0, 0.25 or 4 m/s along (0.6, 0.8, 0), mass ratios of 1 or 2 and steps of 1 or 0.5 ms. Reconstruct patch force as mass times the first velocity change divided by the step. Use the same velocities and evaluation gap for the PhysJS trial. Maximum component differences were 0.0000418 N for Hooke and 0.000268 N for Hertz. Rapid unloading at −3 m/s suppressed both normal and tangential forces.

The other 144 samples measure normal rebound from 3 mm clearance at 1 m/s closing speed. The table shows maximum differences across both masses and the twelve observation times per case.

| Law | Step (ms) | Position difference (mm) | Speed difference (m/s) |
| --- | ---: | ---: | ---: |
| Hooke | 1 | 0.67118 | 0.051876 |
| Hooke | 0.5 | 0.34098 | 0.026701 |
| Hooke | 0.25 | 0.17187 | 0.013512 |
| Hertz | 1 | 1.92788 | 0.076234 |
| Hertz | 0.5 | 1.01703 | 0.040357 |
| Hertz | 0.25 | 0.52671 | 0.020813 |

The native trajectories agree within 5.3 × 10⁻⁷ m/s with a scalar update using the earlier gap and velocity. The PhysJS relative speeds agree within 2.87 × 10⁻⁹ m/s with a separate scalar bisection solve of the backward Euler law. For equal masses under the linear law the independent damped oscillator has ζ = 0.2. Truncate the compressive force when it first vanishes. The exact relative rebound speed is exp(−ζ(π − 2 asin ζ)/√(1 − ζ²)) = 0.571740 m/s. Refining from 1 to 0.25 ms brings the PhysJS speed from 0.498313 to 0.552182 m/s and the native speed from 0.581338 to 0.573950 m/s.

The native masses have translational degrees of freedom only. This comparison verifies the initial friction and damping laws and the uniform normal motion. Moment transfer, persistent elastic slip, full release and contact search are covered by separate mechanical tests. The sampled surface and swept-motion [limits](SHELL_CONTACT.md#limits) still apply. The law does not impose an exact restitution coefficient, rolling resistance or adhesion.
