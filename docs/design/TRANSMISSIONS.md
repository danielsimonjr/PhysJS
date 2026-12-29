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
