# A sliding eyelet on a dynamic frame

The `frame` option on a [spline slider](BEAM_SLIDERS.md) couples a moving material point of a rigid frame to a flexible beam. The implicit system includes both bodies and the two constraint equations. A free carrier responds to the equal and opposite guide force and the moment about its center. It can also be a separate node of another member or a prescribed fixture.

## Use

Give the frame a separate spatial node with positive mass and rotational inertia. Use `inertia` for isotropic inertia and `inertiaTensor` for a full symmetric positive definite matrix about the node. Include the node in the model's `nodes` array and refer to its index in `frame`. Keep it outside the sliding member's control net. The `position` and optional `rotation` of the outlet are in the undeformed reference world frame.

```ts
const sliders = [{ member: 0, frame: 4, position: [0.4, 0, 0] }]
```

With the frame node at (0.34, −0.035, 0.04) m, this puts the eyelet at offset (0.06, 0.035, −0.04) m relative to its center. The vector and outlet axes follow the node's rotation. `setSpatialBeamSlider` changes the *reference* attachment location, so the target travels with the body. In the query, `position` is the actual world outlet location and `point` is the selected point on the spline. The returned `frameMoment` is the total moment about the carrier node. The `moment` field still refers to the outlet. Loads are in world axes. They are already applied in the coupled solve.

Run [the example](../../examples/moving-beam-slider.ts) with `bun examples/moving-beam-slider.ts` after building. Dense and sparse solvers, JSON and YAML scenarios and beam checkpoints use the same model definition.

## Moving frame mechanics

Let c be the carrier center, r the selected spline point and l = r − c. At fixed spline coordinate a virtual carrier translation δc and world rotation δφ change the relative position in rotating axes by

```text
v = δr − δc − δφ × l
```

For a regular crossing of the outlet plane with unit normal a, the change in local spline coordinate is δt = −a · v / (a · r′). The default rule eliminates δt. Each transverse force direction b is replaced by d = b − a (b · r′)/(a · r′). For a multiplier λ this gives Nᵢ λ d on each control, −λ d on the carrier and l × (−λ d) about its center. This construction cancels both the net force and net moment and does no work in free tangential sliding. The Newton tangent includes the rotation of the outlet axes, changes to the force arm, the first and second spline derivatives and the variation of the normal.

For each body the default world momentum formulation uses backward Euler. Discrete changes in angular momentum about the origin include the orbital increment h Σ vᵢ,new × pᵢ,old in addition to h times the applied moment at the end of the step. This term follows from taking positions and momenta at the end of a backward Euler step. The free-motion test checks that exact discrete identity. Use time refinement to compare the continuum balance.

## Project Chrono 10.0.0 controls

The [native fixture](../../functions/tests/fixtures/chrono-moving-slider.csv) is a subset of 432 observations from `ChLinkBeamIGAFrame` on `ChBody`. Use the same section, Greville control net and native constitutive settings as the [prescribed-slider controls](BEAM_SLIDERS.md#project-chrono-1000). Choose three spans, degree 2 or 3, mass 0.6 kg, isotropic frame inertia 0.015 kg m² and initial rotation equal to the identity. Use no gravity. The initial outlet is (0.4, 0, 0) m except in case 4, where it is (0.6, 0, 0) m. Set the body center to the outlet minus the stated arm.

| Case | First spline control | Initial arm (m) | Motion |
| --- | --- | --- | --- |
| 0 | Fixed | (0.06, 0.035, −0.04) | Standard loads |
| 1 | Fixed | Zero | Standard loads |
| 2 | Fixed | (−0.06, −0.035, 0.04) | Standard loads |
| 3 | Free | As in 0 | Balanced forces |
| 4 | Free | As in 0 | Balanced forces, carrier initially moving at 2 m/s in X |
| 5 | Free | As in 0 | Balanced forces, larger applied couple |

Apply (0.07, 0.14, −0.033) N to the spline tip. For clamped runs apply (−0.05, −0.2, 0.22) N to the body. For free runs apply the opposite of the tip force. Apply a couple (0.02, −0.07, 0.1) N m to the carrier, except for case 5 which uses (1.2, −0.6, 0.9) N m. Change the factor on all loads every 32 ms from 1 to 0 to −0.6. Use 4 ms steps over 96 ms with ten implicit Euler iterations. Repeat the three free quadratic runs at 2 ms. These are fixed-iteration trajectory comparisons.

### Frame conventions

The native comparison selects `rule: 'chrono-10'` on the guide, `rotaryRule: 'chrono-10'` on the beam, equal mass lumping, span-log rotations and averaged moments. The sampled support projects the transverse velocity change in the freely predicted frame. It still applies the reaction in the solved frame and uses the selected spline point as the force lever. As in the prescribed case there is no transverse drift correction. The projection approximates the native sequence of velocity corrections when the body turns significantly during one step. Use the default `normal` rule for position enforcement.

Native `AccumulateTorque` with a world input stores the torque in the initial body axes for the step. For the comparison, rotate that input into the starting frame and write it to the node's `localTorque`. This distinction matters even on a sphere. Write Q₀ and Q₁ for the starting and ending rotation matrices. For isotropic inertia J and no damping the world moment due to the slider at the new state is

```text
M = Q₁ Q₀ᵀ [J (ω₁ − ω₀) / h − τ_input]
```

The linear reaction is m (v₁ − v₀) / h minus the applied world force. These estimates use the native body trajectory independently of the link reaction getters. The resulting couple agrees with the actual selected point's lever arm crossed with the reaction within 3.01e−14 N m across the captures. Omitting Q₁ Q₀ᵀ gave a difference of 3.19e−4 N m in case 5 at 4 ms.

### Measured differences

The table gives peak differences from Chrono with the sampled guide, aggregated across both dense and sparse solves. Vector errors are maximum absolute components. The angular error is the shortest relative orientation angle. P and H refer to the whole assembly's linear momentum and angular momentum about the origin.

| Cases | Step (ms) | Observations | Center (m) | Angle (rad) | Force (N) | Couple (N m) | P (kg m/s) | H (kg m²/s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0–2 | 4 | 144 | 7.27e−12 | 2.93e−11 | 1.65e−9 | 1.11e−10 | 2.94e−11 | 5.49e−12 |
| 3–4 | 4 | 96 | 5.07e−12 | 1.93e−11 | 1.24e−9 | 1.08e−10 | 3.78e−15 | 2.24e−13 |
| 3–4 | 2 | 96 | 3.23e−13 | 1.23e−12 | 8.44e−11 | 7.65e−12 | 1.03e−14 | 6.66e−14 |
| 5 | 4 | 48 | 7.96e−9 | 2.99e−8 | 1.78e−6 | 1.19e−7 | 2.85e−16 | 2.15e−11 |
| 5 | 2 | 48 | 5.05e−10 | 1.90e−9 | 1.15e−7 | 7.59e−9 | 4.83e−16 | 1.10e−12 |

The fastest trajectory reaches an angle of 0.218 rad. Halving its step reduced the peak orientation error by about a factor of 16. With both support rules the computed frame reaction and couple satisfy the carrier equations within 2.30e−9 N and 2.86e−10 N m. Free linear momentum drift stays below 1.29e−14 kg m/s. Comparing H to the sum of the applied world impulses gives differences up to 4.66e−5 kg m²/s. This last diagnostic includes the orbital term above and the use of starting body axes for angular increments under the Chrono rotary convention.

Changing only the guide to the default normal rule keeps the transverse gap below 4.33e−14 m. The sampled guide permits 1.422 mm of transverse drift in this set. Enforcing the gap changes the comparison with native motion by up to 0.502 mm in center position, 0.00174 rad in orientation, 0.175 N in reaction and 0.0108 N m in moment.

The benchmark uses isotropic carrier inertia. Off-axis inertia products and anisotropic gyroscopic effects are outside this comparison. The guide allows frictionless travel and carries no independent torsional load. Keep the crossing regular and the selected span unambiguous for the normal rule. The carrier is a node of the same finite-element system and does not take an independent collision-world step.
