# Generic joints and independent axis motors

Use a `generic` joint to choose which relative motions two rigid bodies may perform. The [feed mechanism](../../examples/generic-joint.json) lets a tool advance and rotate on the same shaft. Its linear motor presses against a travel stop while an angular servo sets the tool angle. A `spherical` joint also accepts independent controls on its angular axes.

```ts
import {
  addBody, addJoint, createWorld, getJointAxisCoordinate, getJointReaction,
  JointAxesMask as M, setJointAxisMotor, step,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const head = addBody(world, { type: 'dynamic', mass: 2, inertia: [0.2, 0.2, 0.2] });
const feed = addJoint(world, {
  type: 'generic', bodyA: base, bodyB: head, anchorA: [0, 0, 0],
  axis: [1, 0, 0],
  lockedAxes: M.LinY | M.LinZ | M.AngY | M.AngZ,
  axisControls: {
    LinX: { limits: [0, 0.25], motor: { speed: 0.5, maxEffort: 12 } },
    AngX: {
      limits: [-1.2, 1.2],
      motor: { target: 0.8, stiffness: 64, damping: 16, model: 'acceleration', maxEffort: 6 },
    },
  },
});
for (let i = 0; i < 120; i++) step(world, 1 / 120);
console.log(getJointAxisCoordinate(world, feed, 'LinX')); // 0.25 m and 0 m/s
console.log(getJointAxisCoordinate(world, feed, 'AngX').position); // about 0.7969 rad
console.log(getJointReaction(world, feed, 'motor').force[0]); // 12 N at the stop
setJointAxisMotor(world, feed, 'LinX', { speed: -1, maxEffort: 15 });
```

## Mask and frame

Combine the entries of `JointAxesMask` with bitwise OR (`|`). Each set bit locks a coordinate to zero. The default mask is zero. The example's mask is 54, which also works as a number in JSON and YAML. Unlocked coordinates are free unless they have controls.

| Axis | Bit | Coordinate | Dimensions |
| --- | ---: | --- | --- |
| `LinX` | 1 | X translation | 2, 3 |
| `LinY` | 2 | Y translation | 2, 3 |
| `LinZ` | 4 | Z translation | 3 |
| `AngX` | 8 | X rotation | 3 |
| `AngY` | 16 | Y rotation | 3 |
| `AngZ` | 32 | Z rotation | 2, 3 |

For example, mask 34 in 2D or 62 in 3D leaves only X translation. Mask 3 in 2D or 31 in 3D leaves only Z rotation. A spherical joint already holds its anchors together. Give it `axisControls` for angular coordinates only. Planar spherical joints support `AngZ`.

Supply anchors in world coordinates. B's anchor defaults to A's. The generic frame turns with A. Its X direction starts at the normalized world `axis`, default +X. In 2D the Y direction is X rotated 90° counterclockwise. In 3D supply an optional perpendicular world `secondaryAxis` for Y. Otherwise the shortest rotation from +X to `axis` carries +Y to its new direction. At −X the frame turns 180° about +Y. Spherical controls use body A's local axes. The existing spherical `axis` field independently sets the swing and twist direction.

Linear positions are components of B's anchor displacement from A's in metres. Their derivatives include the frame's angular velocity. By default angular positions are components of the shortest rotation vector from the initial relative orientation, expressed in the moving frame. The derivative of the rotation logarithm converts relative spin to coordinate rates. This accounts for the interaction of different rotation axes at large angles. The coordinates use a single branch with a discontinuity at a relative half-turn. For position control through this branch or a multi-turn target, select one continuous axis. Use smaller timesteps near stops, especially when several angular coordinates move together.

## Tracking complete turns

Set `continuousAxis` when creating a generic or spherical joint. In 2D use `'AngZ'`. In 3D choose `'AngX'`, `'AngY'` or `'AngZ'` in the joint frame. The selected coordinate measures signed twist relative to the creation pose, including full revolutions. Its targets and stops are absolute, even with the motor or the limits switched off. For example, a target of zero after two turns requests two turns back.

```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const base = addBody(world, { type: 'static' });
const rotor = addBody(world, { type: 'dynamic', mass: 2, inertia: [0.25] });
const shaft = addJoint(world, {
  type: 'generic', bodyA: base, bodyB: rotor, anchorA: [0, 0],
  lockedAxes: M.LinX | M.LinY,
  continuousAxis: 'AngZ',
  axisControls: {
    AngZ: {
      limits: [-2 * Math.PI, 2 * Math.PI + 0.25],
      motor: { speed: 7.25, damping: 20, maxEffort: 4.5 },
    },
  },
});
for (let i = 0; i < 240; i++) step(world, 1 / 120);
console.log(getJointAxisCoordinate(world, shaft, 'AngZ')); // 6.5331853 rad, 0 rad/s
```

The angle is updated once per accepted step using the equivalent twist nearest the previous angle. Queries leave this history unchanged. Scenarios, checkpoints and live changes to motors, limits and lock masks retain the winding. Disabling either body pauses tracking. Motion while disabled cannot be reconstructed. On resuming, the nearest equivalent angle is used.

Keep the relative twist change strictly below π per step. Teleports, fast motors and motion close to an opposing-axis singularity can make a complete turn indistinguishable from a smaller one. Reduce the step size in those cases. When a newly applied lock or stop is several turns away, the solver caps its positional correction at π/2 per step. A unilateral stop still allows motion away from it. Use equal stops to hold one angle. Hinge and revolute joints retain their separate `continuousAngle: true` setting.

### Spatial swing and twist

The other two angular coordinates are components of the shortest swing vector. They stay independent of shaft winding. For example, select `'AngX'` and lock `AngY` and `AngZ` to build a shaft about an oblique world `axis`. Spherical joint `axisControls` use the axes of body A. Its separate cone, `twistLimits` and `getSphericalAngles` still follow the spherical joint's own axis and principal-angle conventions.

Let `n` be the selected axis carried by A and `e` the corresponding axis carried by B. The relative rotation factors as `R = S T`, where the twist `T` rotates about `n` and the swing `S` carries `n` to `e`. The twist rate is the dot product of relative spin with `g = (n + e) / (1 + n · e)`. The swing rate comes from applying the inverse left Jacobian of the swing rotation vector to relative spin minus `e` times twist rate. The solver uses the same derivatives for readback and reaction torques.

At opposing axes the twist is undefined. When `1 + n · e ≤ 1e−10`, PhysJS holds the last accepted twist, reports zero twist speed and suspends the selected motor, stop and lock rows. The remaining swing controls use that held twist to remove spin before measuring swing. Tracking resumes on the nearest branch once the axes leave this region. The swing vector itself has a half-turn ambiguity at the pole. Avoid relying on a unique path through it.

## Motor settings and live changes

Each entry in `axisControls` contains a `motor`, a pair of `limits`, or both. Lower and upper stops are signed metres or radians, in ascending order. Angular stops and targets must lie strictly inside (−π, π) except on the selected continuous axis, which accepts any finite value. The solver restricts approach speed to the remaining travel per step. An already violated stop recovers using `solver.jointBaumgarte`.

- Set `speed` in m/s or rad/s to request a bounded velocity. Add positive `damping` for a gradual response. A zero speed with no damping applies a brake.
- For a servo set `target` and positive `stiffness`. Optional `damping` and `speed` default to zero. With a nonzero speed the implicit step predicts the target at `target + dt × speed`. The stored target stays unchanged between steps.
- The default `model: 'force'` uses physical spring and damping gains in N/m and N s/m, or N m/rad and N m s/rad. With `model: 'acceleration'`, gains in s⁻² and s⁻¹ multiply the row's effective mass or inertia. Other constraints can change the realized acceleration.
- Every motor requires a finite nonnegative `maxEffort`. The cap in N or N m applies to each motor separately, including when the angular coordinate gradient has non-unit length. Separate motor torques can add. Swing and twist stops, spherical springs and vector motors remain active if configured. Conflicting controls can saturate or leave residual error.
- `getJointAxisCoordinate(world, joint, axis)` returns `position` and `speed`. Use `getJointReaction(world, joint, 'motor')` for all motor contributions or omit the last argument for the net reaction, including the stops.
- `setJointAxisMotor(world, joint, axis, command)` and `setJointAxisLimits(world, joint, axis, bounds)` change one setting. Omit the final argument to remove it. `setJointLockedAxes(world, joint, mask)` replaces a generic mask and preserves the original reference pose. Remove controls from an axis before locking it. Invalid changes leave the joint and sleeping state unchanged.

The [named scenario](../../examples/generic-joint.json) can be loaded with `loadScenario` and accessed as `scene.joints.get('feed')`. Its original document can be serialized with `serializeScenario`. Use `snapshotScenario` and `restoreScenario` for a running mechanism including live changes, or `snapshot` and `restore` for the world alone.

## Checks against Rapier 0.21.0

The [captured values](../../functions/tests/fixtures/rapier-axes.json) came from independent runs of the Rapier 2D and 3D compatibility packages. The [tests](../../functions/tests/reference-axes.test.ts) use the numbers directly. All cases use 1/120 s steps, no gravity or sleeping, and a 2 kg disk or sphere of radius 0.5 m attached at its centre to a fixed parent. The origins coincide initially. The planar inertia is 0.25 kg m² and each spatial principal inertia is 0.2 kg m².

For the mask test Rapier 3D used `JointData.generic` and four default solver iterations. The joint X direction is [0.6, 0.8, 0]. Initial linear velocity is [1, 2, 3] m/s and spin is [4, 5, 6] rad/s. With only X translation locked, PhysJS projects the linear velocity to [−0.32, 0.24, 3] m/s. Across the six single-bit masks and masks 49, 14 and 63, the largest absolute component differences after one step were below 2 × 10⁻⁷ m/s and 2.5 × 10⁻⁶ rad/s.

For the drive tests Rapier used one solver iteration to apply the motor over one full step. PhysJS retained its default velocity sweeps. Rapier's 2D JavaScript API has no generic constructor and its 3D generic wrapper has no motor setters. The linear and rotary comparisons use equivalent prismatic and revolute impulse joints along X and around Z, respectively. For the spatial ball motor, a `SphericalImpulseJoint` wrapper around the handle returned for `JointData.spherical` exposed the `JointAxis.AngZ` motor methods.

Starting from rest, each position drive used `configureMotor(0.5, 0.1, 64, 16)` with a cap of 1000 and stops [−1, 0.25] except on the spherical joint, which had no stops. A separate uncoupled travel test used `configureMotorVelocity(5, 50)` capped at 12 N with no stops. Each run used both force and acceleration models in separate trials. Samples contain step, position and speed at steps 1, 12, 24, 60 and 120.

| Trial | Largest sampled position difference | Largest sampled speed difference |
| --- | ---: | ---: |
| Prismatic servo with stops, 2D and 3D | <2.74 × 10⁻⁸ m | <1.66 × 10⁻⁷ m/s |
| Capped velocity, 2D and 3D | <4.89 × 10⁻⁷ m | <1.67 × 10⁻⁶ m/s |
| Revolute servo with stops, 2D | <9.02 × 10⁻⁶ rad | <2.51 × 10⁻⁵ rad/s |
| Revolute servo with stops, 3D | <2.14 × 10⁻⁶ rad | <7.31 × 10⁻⁶ rad/s |
| Spherical Z servo, 3D | <2.40 × 10⁻⁶ rad | <9.48 × 10⁻⁶ rad/s |

These comparisons cover isolated axis motion and one-step mask projections. The [additional tests](../../functions/tests/generic-joints.test.ts) check moving-frame derivatives, offset anchor momentum, loading against a wall, simultaneous angular drives, all planar and spatial masks, and checkpoint replay.

### Multi-turn measurements

The [turn captures](../../functions/tests/fixtures/rapier-turns.json) come from independent Rapier 0.21.0 runs using the same mass, shape, timestep and one solver iteration. For 2D use a revolute joint. For 3D use `JointData.generic` with direction [0.6, 0.8, 0] and mask 55. The spatial trials used the raw impulse joint set's `jointConfigureMotorModel`, `jointSetMotorMaxForce`, `jointConfigureMotorVelocity`, `jointConfigureMotorPosition` and `jointSetLimits` on `JointAxis.AngX`. All trials used the force model with a 4.5 N m cap. Sum the signed incremental rotations from each frame to measure native winding. For a spatial rotor, first compute twice the two-argument arctangent of the quaternion vector projected on the shaft and the quaternion scalar.

- Drive at 7.25 rad/s with damping 20. Before step 211, command −8.5 rad/s. Across ten samples ending at step 540, the maximum differences were below 0.01468 rad in 2D, 0.00413 rad in 3D and 7.6 × 10⁻⁶ rad/s in either dimension.
- In a separate trial drive at 7.25 rad/s with limits [−2π, 2π + 0.25]. Both Rapier builds accepted the limits and passed the requested upper stop. A third trial used a position target of 4π + 0.5 rad, stiffness 10 and damping 4 with no limits. Both native rotors continued past the target. PhysJS tracks absolute turns with `continuousAxis`, so the [regressions](../../functions/tests/generic-turns.test.ts) check those results against the specified angles. The table shows accumulated radians after 540 steps.

| Trial | Rapier 2D | PhysJS 2D | Rapier 3D | PhysJS 3D |
| --- | ---: | ---: | ---: | ---: |
| Upper stop at 6.5331853 | 31.155729 | 6.533185 | 31.475501 | 6.533185 |
| Target of 13.0663706 | 60.288788 | 13.066537 | 60.199828 | 13.066320 |
