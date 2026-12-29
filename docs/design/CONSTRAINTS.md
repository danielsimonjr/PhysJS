# Joint constraints and solver tuning

A joint connects two different bodies. Both anchors are world points at creation. If `anchorB` is omitted, both anchors start at `anchorA`. Each body carries its anchor in local coordinates. Set `collideConnected: true` to keep collision response between the two bodies. Axis inputs use a nonzero world vector and are normalized.

| Type | Dimensions | Motion and parameters |
| --- | --- | --- |
| `fixed` | 2, 3 | Coincident anchors and fixed relative orientation |
| `spherical` | 2, 3 | Coincident anchors and free rotation |
| `distance` | 2, 3 | Fixed `restLength`, defaulting to the initial anchor separation |
| `rope` | 2, 3 | Tension only up to `maxLength`, defaulting to the initial anchor separation |
| `spring` | 2, 3 | Explicit force along the anchor line using `stiffness`, optional `damping` and `restLength` |
| `prismatic` | 2, 3 | Translation along A's `axis` at fixed relative orientation |
| `cylindrical` | 3 | Translation and free twist about A's `axis`, with optional linear drive |
| `revolute` | 2 | Coincident anchors, rotation about +z |
| `hinge` | 3 | Coincident anchors, rotation about `axis` |
| `wheel` | 2, 3 | Suspension along `axis` and spin about +z in 2D or `axle` in 3D, with optional rotary drive |
| `parallel` | 3 | Aligns the two bodies' copies of `axis` with optional spring and torque cap. Translation and twist are free. |
| `motor` | 2, 3 | Bounded world-frame commands for relative anchor velocity and angular velocity |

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

- `motorSpeed` sets B's velocity relative to A. Supply `maxMotorForce` in N for prismatic and cylindrical drives (m/s), or `maxMotorTorque` in N m for hinges, revolute joints and wheels (rad/s). Zero speed with a positive cap brakes. Omit both arguments to `setJointMotor(world, handle)` to disengage.
- `limits: [lower, upper]` bounds the signed projection of B's anchor relative to A's onto A's axis in metres for sliders and wheel travel. For revolute and hinge joints it bounds twist relative to the initial orientation in radians. Angular stops must lie strictly inside (−π, π). Omit the final argument to `setJointLimits(world, handle)` to disengage the stops.
- A wheel's `restLength` is the signed suspension offset in metres, defaulting to its initial axial projection. `stiffness` and `damping` default to zero. A backward Euler spring row solves suspension forces together with contact impulses. Motors and stops bound accumulated impulses across all solver sweeps.
- In 3D, set a wheel's `axle` perpendicular to its suspension axis. `steeringAngle` and `setWheelSteering(world, handle, radians)` turn the alignment target around the suspension axis. The solver applies drift correction to steering. `maxMotorTorque` controls the spin drive alone.
- To drive a prismatic, cylindrical, hinge or revolute coordinate toward a position, supply `motorTarget`, `motorStiffness` and optional `motorDamping` in place of `motorSpeed`. Keep the same force or torque cap. Use `setJointServo(world, handle, target, stiffness, damping, maxEffort)` to switch modes or change target. Angular targets use the same interval as angular stops. The servo is an implicit damped spring with a force or torque limit.
- A parallel joint aligns axes rigidly by default. Specify `stiffness` in N m/rad and `damping` in N m s/rad to soften the alignment. `maxTorque` optionally caps the resulting torque magnitude.
- For a vector motor joint, provide `linearVelocity` with `maxMotorForce`, `angularVelocity` with `maxMotorTorque`, or both pairs. Linear velocity is measured at the anchors. A planar angular velocity is a one-element array. The solver divides each impulse budget among the orthogonal component rows in proportion to their initial impulse requests.
- `getJointReaction` returns world force (N) and pure couple (N m) on B at its anchor averaged over the last solve. A planar torque has one component. Sleeping or immovable pairs receive no new impulses. Positive `breakForce` and `breakTorque` thresholds remove a joint once exceeded. The breaking impulse or spring load still acts during that step. Check `getJoint(world, handle)` for removal before requesting a reaction.

## Per-world controls

Pass a partial `solver` object to `createWorld` or include it in the scenario's `world`. The same settings apply to both steppers and survive snapshot replay. Missing numerical controls use `SOLVER_DEFAULTS`.

| Control | Meaning |
| --- | --- |
| `iterations` | Positive integer sweeps per step. More sweeps can reduce error in joint chains and stacks. |
| `baumgarte`, `jointBaumgarte` | Contact and joint drift correction fractions in [0, 1] |
| `slop`, `contactMargin`, `warmStartRadius` | Allowed penetration, speculative contact distance and cached point matching radius in metres |
| `restitutionThreshold` | Minimum closing speed for bounce in m/s |
| `warmStart` | Retain and reuse contact impulse caches, default true |
| `sleeping` | Allow resting bodies to sleep, default true |
| `sleepLinearSpeed`, `sleepAngularSpeed`, `sleepTime` | Speed and duration thresholds in m/s, rad/s and seconds |

Distance and rope constraints act on the instantaneous line between anchors. Tangential motion and rapid rotations can introduce drift during a finite step. Use smaller timesteps for fast mechanisms, stiff explicit springs and near-stop motion. The solver uses a finite iteration budget, so reaction estimates depend on timestep and convergence.
