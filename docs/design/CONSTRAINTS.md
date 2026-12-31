# Joint constraints and solver tuning

A joint connects two different bodies. Both anchors are world points at creation. If `anchorB` is omitted, both anchors start at `anchorA`. Each body carries its anchor in local coordinates. Set `collideConnected: true` to keep collision response between the two bodies. Axis inputs use a nonzero world vector and are normalized.

| Type | Dimensions | Motion and parameters |
| --- | --- | --- |
| `fixed` | 2, 3 | Welded frames with optional independent linear and angular compliance |
| `filter` | 2, 3 | Suppress collisions while leaving every degree of freedom unconstrained |
| [`generic`](GENERIC_JOINTS.md) | 2, 3 | Lock individual joint axes and give the remaining axes independent limits and motors |
| `spherical` | 2, 3 | Coincident anchors, [per-axis angular controls](GENERIC_JOINTS.md), optional 3D swing and twist limits, spring and angular drive |
| `distance` | 2, 3 | Fixed `restLength` by default, optional axial spring, limits and motor |
| `rope` | 2, 3 | Tension only up to `maxLength`, defaulting to the initial anchor separation |
| `spring` | 2, 3 | Explicit force (default) or implicit backward-Euler constraint (`springModel: 'force' \| 'acceleration'`) along the anchor line using `stiffness`, optional `damping` and `restLength`, editable at runtime via `setJointSpring` |
| `prismatic` | 2, 3 | Translation along A's `axis` at fixed relative orientation |
| `cylindrical` | 3 | Translation and free twist about A's `axis`, with optional linear drive |
| `revolute` | 2 | Coincident anchors, rotation about +z |
| `hinge` | 3 | Coincident anchors, rotation about `axis` |
| `wheel` | 2, 3 | Suspension along `axis` and spin about +z in 2D or `axle` in 3D, with optional rotary drive |
| `parallel` | 3 | Aligns the two bodies' copies of `axis` with optional spring and torque cap. Translation and twist are free. |
| `motor` | 2, 3 | Independent bounded linear and angular drives and springs |
| `mover` | 2 | Relative centre velocity with independent horizontal and vertical force caps |
| `pogo` | 2 | Spring between anchors with separate compression and tension caps |

Hard anchor constraints solve the Cartesian velocity error as a coupled three-row system on each sweep. This accounts for the rotational response of off-centre attachments. Diagonal and nearly singular systems retain scalar projection. Motors, unilateral stops and compliant rows keep their individual bounds and softness. See the [measured pivot drift](REFERENCE_MECHANISMS.md) and [parallel solver](PARALLEL.md).

## Controls

The following wheel hangs under gravity from a fixed frame. The vertical displacement approaches −0.2 m because the 2 kg mass experiences 20 N of weight and the spring stiffness is 100 N/m.

```ts
import {
  addBody, addJoint, createWorld, getJointReaction,
  setJointLimits, setJointMotor, step,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, -10], solver: { iterations: 12 } });
const frame = addBody(world, { type: 'static' });
const wheel = addBody(world, { type: 'dynamic', mass: 2, inertia: [1] });
const axle = addJoint(world, {
  type: 'wheel', bodyA: frame, bodyB: wheel, anchorA: [0, 0], axis: [0, 1],
  stiffness: 100, damping: 20, limits: [-0.5, 0.1],
  motorSpeed: 3, maxMotorTorque: 4,
});
for (let i = 0; i < 300; i++) step(world, 0.01);
console.log(getJointReaction(world, axle));
setJointMotor(world, axle, -2, 4);
setJointLimits(world, axle, [-0.4, 0.1]);
```

- `motorSpeed` sets B's velocity relative to A. Supply `maxMotorForce` in N for prismatic, cylindrical and distance drives (m/s), or `maxMotorTorque` in N m for hinges, revolute joints and wheels (rad/s). Zero speed with a positive cap brakes. Omit both arguments to `setJointMotor(world, handle)` to disengage.
- `limits: [lower, upper]` bounds the signed projection of B's anchor relative to A's onto A's axis in metres for sliders and wheel travel. For revolute and hinge joints it bounds twist relative to the initial orientation in radians. Angular stops must lie strictly inside (−π, π) unless `continuousAngle` is enabled. Omit the final argument to `setJointLimits(world, handle)` to disengage the stops.
- A wheel's `restLength` is the signed suspension offset in metres, defaulting to its initial axial projection. `stiffness` and `damping` default to zero. A backward Euler spring row solves suspension forces together with contact impulses. Motors and stops bound accumulated impulses across all solver sweeps.
- In 3D, set a wheel's `axle` perpendicular to its suspension axis. `steeringAngle` and `setWheelSteering(world, handle, radians)` turn the alignment target around the suspension axis. The solver applies drift correction to steering. `maxMotorTorque` controls the spin drive alone.
- To drive a distance, prismatic, cylindrical, hinge or revolute coordinate toward a position, supply `motorTarget`, `motorStiffness` and optional `motorDamping` in place of `motorSpeed`. Keep the same force or torque cap. Use `setJointServo(world, handle, target, stiffness, damping, maxEffort)` to switch modes or change target. Angular targets use the same interval as angular stops. The servo is an implicit damped spring with a force or torque limit. A distance servo also supports a pure damper. Set `motorStiffness: 0`, supply positive `motorDamping` in N s/m and use a nonnegative `motorTarget`. In this case the target contributes no force. Damping acts along the instantaneous line between the anchors, opposing extension and compression up to `maxMotorForce`. Other scalar servos require positive stiffness.
- A parallel joint aligns axes rigidly by default. Specify `stiffness` in N m/rad and `damping` in N m s/rad to soften the alignment. `maxTorque` optionally caps the resulting torque magnitude.
- For a vector motor velocity drive, provide `linearVelocity` with `maxMotorForce`, `angularVelocity` with `maxMotorTorque`, or both pairs. Linear velocity is measured at the anchors. A planar angular velocity is a one-element array. The solver divides each impulse budget among the orthogonal component rows in proportion to their initial impulse requests.
- `setJointEnabled(world, handle, enabled)` and `isJointEnabled(world, handle)` pause or resume a joint without destroying its handle or drive configuration (matching `enabled: false` in `addJoint`). Disabled joints do not apply forces/rows, do not exclude body-body collisions, and wake both endpoints on toggle.
- `getJointReaction` returns world force (N) and pure couple (N m) on B at its anchor averaged over the last solve. A planar torque has one component. Pass `'motor'`, `'spring'` or `'steering'` as a third argument for that contribution alone. For example, `getJointReaction(world, axle, 'motor')` isolates the spin drive even while the steering spring and travel stops are active. Position servos count as motors and steering springs count as steering. Sleeping or immovable pairs receive no new impulses. Positive `breakForce` and `breakTorque` thresholds remove a joint once exceeded. The breaking impulse or spring load still acts during that step. Check `getJoint(world, handle)` for removal before requesting a reaction.
- `setJointFrames(world, handle, edit)` updates a joint's anchors, axes, secondary axis, wheel axle or relative `reference` orientation in place (in `'world'` or authored body-`'local'` coordinates) while preserving the handle, warm-start/graph assignment and drive settings, and wakes both endpoints. `getJointSeparation(world, handle)` returns the instantaneous non-negative `linear` (m) and `angular` (rad) constraint separation across every joint family.

## Counting complete revolutions

The [two-turn winch](../../examples/winch.yaml) sets `continuousAngle: true` on a planar revolute joint and drives it to 4π radians. The same option works for a 3D hinge. The initial relative angle is zero. Read the accumulated value with `getJointCoordinate`. Motor targets, spring targets and stops all use this signed angle, including when changed at runtime. For example, after reaching 4π a new target of zero requests two turns back.

The world records the equivalent twist nearest the last accepted angle after each step, including kinematic targets, and stores it in snapshots. Keep the relative angular change strictly below π per step. A larger jump or teleport cannot be distinguished from a shorter turn in the opposite direction. Use substeps for fast rotors. Generic and spherical joint coordinates keep their existing angle conventions.

[Tests](../../functions/tests/turns.test.ts) measure the 2D and 3D motion of a driven rotor against Rapier JS 0.21.0. The independent reference uses a fixed pivot, a radius 0.5 ball of density 2, gravity and sleep off, one solver iteration, and a revolute velocity motor with damping 10⁷. It runs 180 steps at 9.5 rad/s then 300 steps at −10.25 rad/s at 120 Hz. Summing the signed shortest orientation differences of the reference rotor gives −11.34261 rad in 2D and −11.36687 rad in 3D. PhysJS gives the analytical −11.375 rad. Across eight samples per dimension the maximum discrepancies are below 0.033 rad and 0.009 rad, respectively. This compares measured travel, independently of either engine's internal angle representation.

## Independent springs and travel limits

`getJointCoordinate(world, handle)` returns the current `position` and `speed`. For distance, rope and spring joints these are separation and separation rate in metres and m/s. Sliders and wheels report signed travel along the rail on A, including its motion. Revolute and hinge joints report angle and angular speed in radians and rad/s.

`setJointSpring(world, handle, settings)` replaces a joint's frequency-based springs and leaves motor commands and travel limits in place. The same spring fields are available in `addJoint`. Damping ratios are dimensionless. Zero is undamped and one is critically damped for a single isolated degree of freedom. The solver adjusts spring coefficients for the effective mass of each constraint row.

| Joint | Spring settings and behavior |
| --- | --- |
| `distance` | The default rigid length equals the initial anchor separation unless `restLength` is specified. A spring, motor or pair of `limits` switches to variable length. Use `hertz`, `dampingRatio` and optional signed bounds `lowerSpringForce` (tension ≤ 0) and `upperSpringForce` (compression ≥ 0) in N. Travel limits are nonnegative lengths. Setting `hertz` to zero lets the anchors move freely between stops. Removing all three controls restores the rigid length. |
| `prismatic`, `cylindrical` | Set `hertz`, `dampingRatio` and an optional `targetTranslation` in metres. |
| `revolute`, `hinge` | Set `hertz`, `dampingRatio` and an optional `targetAngle` in radians. Its default range is (−π, π). |
| `parallel` | Use `hertz` and `dampingRatio` as an alternative to absolute stiffness and damping. Zero Hz restores rigid alignment. |
| `fixed` | Set `linearHertz` and `linearDampingRatio` for anchor alignment, `angularHertz` and `angularDampingRatio` for orientation. Zero Hz or an omitted frequency makes that part rigid. |
| `motor` | Use the same frame settings as a fixed joint. Supply `maxSpringForce` or `maxSpringTorque` for each enabled spring. Omitted springs leave the corresponding axes free. `setMotorDrive(world, handle, commands)` replaces the separate velocity drives. |

For example, a powered cable can use `limits: [0.25, 2]`, `motorSpeed: -0.5` and `maxMotorForce: 100` to shorten its length at up to 0.5 m/s. A spring with `hertz: 2`, `dampingRatio: 1` and `upperSpringForce: 0` pulls during extension without pushing under compression.

## Character constraints

Use a `mover` to drive the centre of mass relative to another body. For example, `linearVelocity: [3, 0]` and `maxVelocityForce: [100, 0]` drive right at 3 m/s with up to 100 N and leave vertical motion free. The anchors have no lever arm in this drive. Change both vectors with `setMoverDrive(world, handle, velocity, forceCaps)`.

Use a `pogo` between a support A and a character B. Supply a world contact `normal`, a frequency `hertz` and a `maxCompressionForce` in newtons. Optional `maxTensionForce` defaults to zero, so the support only pushes. The measured length is the signed anchor separation projected onto B's `axis`, initially world +y by default. The spring's `restLength` defaults to this initial projection. On slopes the normal keeps the force perpendicular to the ground while the axis measures character height.

`setPogoSpring(world, handle, restLength, hertz, dampingRatio)` retunes the spring. `getPogoState(world, handle)` returns the current `length` in metres, internal `velocity` in m/s and normal `impulse` in N s. When moving to a new ground contact, pass the last two values to the replacement joint to preserve continuity. The solver advances the spring speed separately from body velocity. Disabling warm starts discards the cached impulse at solve time.

## Spatial rotation controls

- A 3D spherical joint measures swing between two copies of the initial world `axis` (default +z). Set `coneAngle` from 0 to π and `twistLimits` within ±0.99π, in radians. `getSphericalAngles(world, handle)` returns `coneAngle` and signed `twistAngle`. At opposite axes the twist is undefined and reports zero. `setSphericalLimits(world, handle, { coneAngle, twistLimits })` replaces both limits, releasing omitted ones.
- Command the relative world vector `motorVelocity` in rad/s with a resultant `maxMotorTorque` in N m. Add a spring using `hertz`, `dampingRatio` and an optional `targetRotation` quaternion in [w, x, y, z] order. This rotation offsets the original relative orientation in A's frame. Identity restores the initial orientation. `setSphericalDrive(world, handle, settings)` replaces both motor and spring commands. Omit a command to release it.
- Wheel suspension accepts `suspensionHertz` and `suspensionDampingRatio` as an alternative to absolute stiffness and damping in both dimensions. Use `setWheelSuspension(world, handle, hertz, dampingRatio)` to retune. The solver uses each row's effective mass. Zero Hz disengages the suspension and the damping ratio defaults to zero.
- A 3D wheel accepts `steeringLimits: [lower, upper]` in radians within ±π. Change them using `setWheelSteeringLimits(world, handle, limits)`. The steering drive accepts `steeringHertz`, `steeringDampingRatio` and `maxSteeringTorque` in N m, both on creation and as the optional fourth argument of `setWheelSteering`. Omitting this argument preserves the drive. Passing an empty object restores rigid steering. Zero steering frequency allows passive steering between the stops. `getWheelState(world, handle)` returns suspension `travel`, `steeringAngle` (zero in 2D) and `spinSpeed`.

## Per-world controls

Pass a partial `solver` object to `createWorld` or include it in the scenario's `world`. The same settings apply to both steppers and survive snapshot replay. Missing numerical controls use `SOLVER_DEFAULTS`.

| Control | Meaning |
| --- | --- |
| `iterations` | Positive integer sweeps per step. More sweeps can reduce error in joint chains and stacks. |
| `baumgarte`, `jointBaumgarte` | Contact and joint drift correction fractions in [0, 1] |
| `slop`, `contactMargin`, `warmStartRadius` | Allowed penetration, speculative contact distance and cached point matching radius in metres |
| `restitutionThreshold` | Minimum closing speed for bounce in m/s |
| `warmStart` | Reuse cached contact and pogo impulses, default true |
| `sleeping` | Allow resting bodies to sleep, default true |
| `sleepLinearSpeed`, `sleepAngularSpeed`, `sleepTime` | Speed and duration thresholds in m/s, rad/s and seconds |

Distance and rope constraints act on the instantaneous line between anchors. Tangential motion and rapid rotations can introduce drift during a finite step. Use smaller timesteps for fast mechanisms, stiff explicit springs and near-stop motion. The solver uses a finite iteration budget, so reaction estimates depend on timestep and convergence.

### Contact search and friction

Select `solver.broadphase` for [sweep or tree collision search](QUERY_INDEX.md#dynamic-broadphase) and `solver.frictionModel` for [total-impulse Coulomb friction, compression-only friction or associated cone projection](REFERENCE_IMPACT.md#oblique-impact-with-sticking-and-sliding). Existing worlds keep the sweep and total-impulse law.
