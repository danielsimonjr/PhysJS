# Gears, open belts and elastic ropes

The [three-shaft example](../../examples/transmission.yaml) couples an input flywheel to an intermediate wheel by a belt and drives an output gear in reverse. Load it with `loadScenario(text, 'yaml')` or use the same fields in a JSON scenario. The example uses rigid joints. For separate reduced-coordinate mechanisms use [scene gears and belts](MULTIBODY.md#belts-and-gears) or [elastic scene ropes](MULTIBODY.md#elastic-ropes) with the same pitch geometry and tension law. Use revolute joints in 2D or hinges in 3D to mount the shafts. Without these bearings, belt and gear forces can move the shaft centres.

```ts
const belt = addJoint(world, {
  type: 'pulley',
  bodyA: input,
  bodyB: middle,
  anchorA: [0, 0],
  anchorB: [3, 0],
  radiusA: 0.5,
  radiusB: 1,
});
addJoint(world, {
  type: 'gear',
  bodyA: middle,
  bodyB: output,
  anchorA: [3, 0],
  anchorB: [6, 0],
  ratio: 2,
});
step(world, 1 / 240);
const line = getTransmissionState(world, belt);
const load = getJointReaction(world, belt);
```

## Geometry and forces

Place both shaft centres in the same plane perpendicular to their common world `axis` (default +Z, omit the field in 2D). The anchors and axes follow the two bodies. The solver matches the projected surface velocities at `pointA` and `pointB` along the common tangent `direction`. The readback includes these world vectors, the two signed speeds in m/s and `slip = speedB - speedA`. Positive and negative slip indicate which point moves faster in the given direction.

- `pulley` requires two positive pitch radii in metres. It uses the exterior tangent on the side of the axis crossed with the centre separation. With stationary centres the angular speed of B is the speed of A times `radiusA / radiusB`.
- `gear` requires a positive pitch radius `ratio` of A to B. The pitch circles meet on the line between the two centres. Their radii sum to the current centre distance. With stationary centres the angular speed of B is minus the speed of A times `ratio`.
- The reaction on B includes the line force and its torque about the shaft centre. The usual `breakForce` and `breakTorque` checks apply. The constraint uses velocities, including translation and off-centre moments. An initial speed mismatch dissipates energy as the shafts synchronize.

The initial geometry must support a tangent. A collapsed span, a nested pulley pair without an exterior tangent, or a loss of shaft alignment disengages the constraint until valid geometry returns. The readback then returns `undefined`. The alignment tolerance is 1 microradian for shaft direction and one millionth of the centre span for axial offset. The model omits angular phase correction, tooth engagement, backlash, pressure angles, belt stretch and slip limits. It represents a single belt run and permits signed force. It does not model two independently tensioned spans.

## Planetary gears and open differentials

The [axle example](../../examples/planetary.yaml) uses three rotary joints. The two outputs can turn at different speeds while their average follows the carrier. Apply a load to one output to see the speed split change.

```ts
import { readFileSync } from 'node:fs';
import { applyTorque, getPlanetaryState, loadScenario, step } from '@danielsimonjr/physjs';

const { world, bodies } = loadScenario(readFileSync('examples/planetary.yaml', 'utf8'), 'yaml');
for (let i = 0; i < 60; i++) {
  applyTorque(world, bodies.get('carrier')!, [12]);
  if (i >= 30) applyTorque(world, bodies.get('left')!, [-4]);
  step(world, 1 / 240);
}
const axle = getPlanetaryState(world, 'axle');
console.log(axle.speeds);  // approximately [0.45, 0.55, 0.35] rad/s
console.log(axle.torques); // approximately [-9.6, 4.8, 4.8] N m
```

In a [named scenario](SCENARIOS.md) use joint IDs for `ports`. For a live world, call `addPlanetary(world, { id, ports, ratios })` with the handles of three existing revolute or hinge joints. Create each with `continuousAngle: true`. The scenario loader enables winding automatically. Use [link IDs on a reduced mechanism](MULTIBODY.md#planetary-gears). The port order is carrier, first wheel and second wheel. A port speed is the signed angular speed of its joint, relative to its own parent. Choose consistent axes, accounting for reversed mounts. At most one port may be `{ fixed: true }`, a stationary shaft that still reports its reaction.

- `ratios` defaults to [−2, 1, 1]. Each entry must be finite and nonzero. The three coefficients must sum to zero within a relative tolerance of 10⁻¹² to admit uniform rotation.
- Instead of `ratios`, set `ordinaryRatio` to the speed of wheel 2 divided by that of wheel 1 when the carrier is fixed. For a ratio t, the coefficients are [1 − t, t, −1]. For example, `ports: [carrier, sun, { fixed: true }]` and `ordinaryRatio: -0.25` give a fixed-ring reducer with a carrier speed one fifth of the sun speed.
- The constraint enforces r₁ω₁ + r₂ω₂ + r₃ω₃ = 0. The three reaction torques are proportional to the coefficients. Their instantaneous power sums to zero for compatible speeds. Starting with inconsistent speeds can dissipate kinetic energy on the first solve.
- The initial weighted angle sets the assembly phase. The rigid solver uses `solver.jointBaumgarte` for position recovery. Set `avoidPhaseDrift: false` to constrain speeds alone. To resolve full turns, keep rigid hinge travel below π rad per substep.
- `getPlanetaryState(world, id)` returns port `positions`, `speeds`, signed angular `impulses` and `torques` in port order. Its `phase`, `error` and `speed` use the original weighted equation. Use `getJointReaction(world, joint, 'planetary')` for a bearing's net planetary reaction in world axes. Rigid reactions describe the latest solver substep.
- Disabling a participating body suspends the constraint and clears its reactions. Removing a bearing removes the constraint. Use `removePlanetary(world, id)` to release the shafts while retaining their bearings. A scenario checkpoint preserves phase, winding and reactions.

This model describes an ideal gear train with no additional inertia. Assign inertia to the shafts. It omits limited-slip friction, clutches, tooth geometry, backlash and losses. In a rigid world, competing drives, contacts or extreme inertia ratios may require extra sweeps. The vehicle wheel controller retains its existing torque distribution.

### Independent planetary measurements

[Recorded data](../../functions/tests/fixtures/chrono-planetary.json) use Chrono 10.0.0, `ChSystemSMC`, `SPARSE_QR` and `ChShaftsPlanetary` with phase tracking. Set the three shaft inertias to 2, 1 and 3 kg m² respectively. Start at zero angles and speeds except for the stated initial spin. Sample positions, speeds and all three signed torques at steps 1, 30, 60 and 90 at 240 Hz.

| Case | Input | Measured result |
| --- | --- | --- |
| Differential | `SetTransmissionRatios(-2, 1, 1)`. Apply [12, 0, 0], then [12, −4, 0], then [0, 0, −6] N m for 30 steps each | Speeds change from [0.30, 0.45, 0.15] at step 30 to [0.45, 0.55, 0.35] at step 60 and [0.375, 0.625, 0.125] rad/s at step 90 |
| Fixed ring | `SetTransmissionRatioOrdinary(-0.25)`. Fix port 3 and apply 10 N m at port 2 | At step 90 the carrier turns at 0.694444 rad/s. The ring reaction is −2.962963 N m |
| Initial spin | Differential starting at [0, 2, 0] rad/s with no applied load | First step gives [0.6, 1.4, −0.2] rad/s and [288, −144, −144] N m |

Maximum absolute differences in the [regression tests](../../functions/tests/planetary.test.ts) over these 12 samples were 3.22e−15 rad, 2.09e−14 rad/s and 2.22e−12 N m on both rigid steppers. The reduced solver differed by at most 3.11e−15 rad, 2.31e−14 rad/s and 2.79e−12 N m. These measurements cover isolated coaxial shaft dynamics. The tests separately exercise a six-body worker solve and an offset wheel impact.

## Tension-only compliance

A rigid `rope` gains elasticity when given positive `stiffness` in N/m. Optional nonnegative `damping` in N s/m applies only to changes in extension. Omit both for a hard maximum length.

```ts
addJoint(world, {
  type: 'rope',
  bodyA: frame,
  bodyB: loadBody,
  anchorA: [0, 0],
  anchorB: [1.2, 0],
  maxLength: 1,
  stiffness: 100,
  damping: 3,
});
```

For extension `e = max(0, distance - maxLength)`, the implicit tension is `max(0, k * eNext + c * (eNext - e) / dt)`. A slack cable can start pulling within a step. Shortening can release tension and the cable never pushes. The solver linearizes the direction at the beginning of the step. Use smaller steps for rapid transverse motion. This two-anchor model omits cable mass, wrapping, sag and bending.

## Chrono measurements

[Recorded results](../../functions/tests/fixtures/chrono-transmission.json) use Project Chrono 10.0.0 `ChSystemNSC` with `ChLinkLockPulley` or `ChLinkLockGear`, phase enforcement off, zero gear pressure angle and maximum penetration recovery speed zero. Gravity, collision and sleep are off. The two body origins are 3 m apart along X, with shafts along Z. Masses are 2 and 4 kg, isotropic inertias are 3 and 1 kg m² and initial spins are 5 and 0 rad/s. Pulley B has radius 1 m. The step is 1/240 s.

| Ratio | Mounted input (rad/s) | Mounted belt output (rad/s) | Mounted gear output (rad/s) |
| ---: | ---: | ---: | ---: |
| 0.5 | 4.615384615 | 2.307692308 | −2.307692308 |
| 1 | 3.750000000 | 3.750000000 | −3.750000000 |
| 2 | 2.142857143 | 4.285714286 | −4.285714286 |

[Tests](../../functions/tests/transmission.test.ts) check speed at frame 60 for revolute mounts and the first impulse for free centres. Chrono first changed the velocities on frame 2. PhysJS responds on frame 1. The free tests also compare X and Y velocity of A. The sampled components match within 5 × 10⁻⁹ in SI units on both steppers. Recovery settings matter. With Chrono's default recovery speed, equal mounted pulleys gave 3.6 and 4.2 rad/s at frame 60. PhysJS enforces equal line speeds.

For the elastic rope, the tensioned segment of a Chrono `ChLinkTSDA` trajectory starts with a stationary 2 kg mass at 1.2 m, rest length 1 m, stiffness 100 N/m and damping 3 N s/m. At 0.1 s and 960 Hz Chrono gave 1.153862367 m and −0.853737029 m/s. PhysJS uses backward Euler and agrees within 0.25 mm and 0.004 m/s. Tests check convergence from 120 to 960 Hz. Separate analytical tests check release and slack take-up.
