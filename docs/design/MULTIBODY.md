# Reduced-coordinate multibodies

A multibody represents a branched rigid mechanism with a fixed or freely moving base. Additional point and distance constraints can close kinematic loops between branches. Scalar joints have one coordinate and one speed each. A spherical joint has one quaternion and three angular speeds. The [articulation example](../../examples/articulation.json) drives a turntable, pivot and extension carrying a rigid tool.

```ts
import { readFileSync } from 'node:fs';
import {
  createMultibody,
  forwardKinematics,
  multibodyGeneralizedForce,
  stepMultibody,
} from '@danielsimonjr/physjs';

const model = createMultibody(JSON.parse(readFileSync('examples/articulation.json', 'utf8')));
for (let i = 0; i < 120; i++) {
  const effort = multibodyGeneralizedForce(model, 'tool', [0, -2, 0]);
  stepMultibody(model, 1 / 120, effort, 2);
}
console.log(forwardKinematics(model).find((frame) => frame.id === 'tool'));
```

## Coordinates and state

List each link after its parent. Use unique string IDs and supply positive `mass` in kg and three positive principal moments of `inertia` in kg m² about the centre of mass (COM). Each principal moment must be at most the sum of the other two. The parent frame is its COM and principal axes. A missing `parent` attaches to the base, which defaults to the stationary world frame. The default gravity is standard gravity along −Y.

- `origin` is the joint position in the parent frame at zero displacement. `rotation` is the child-to-parent quaternion [w, x, y, z] at zero displacement. `center` runs from the joint to the child COM in child axes. Offsets default to zero and rotations to identity.
- A `hinge` turns about an `axis` in the parent frame. A `revolute` turns about parent +Z. A `prismatic` slides along the parent-frame `axis`. Axes are normalized on input.
- For a scalar joint, set initial `coordinate` and `speed` in radians and rad/s, or metres and m/s. Both default to zero. The initial coordinate must satisfy any `limits` pair [lower, upper]. Equal limits lock the coordinate. Angular coordinates are unwrapped.
- A `spherical` joint holds the pivot fixed in the parent and can turn in three dimensions. Set its initial `orientation` and `angularVelocity` as described below.
- A `fixed` joint moves with its parent and contributes physical mass and inertia. It has no coordinate, speed, axis, limits or drive.

`model.position` and `model.velocity` are mutable Float64Arrays in movable-link order. A floating base prepends seven positions [x, y, z, w, qx, qy, qz] and six velocities [vx, vy, vz, ωx, ωy, ωz]. The base velocities are expressed in world axes at the base COM. Each entry of `model.links` gives the indices `qIndex` and `dof` into the two arrays, or −1 for fixed joints. Accelerations, impulses and efforts follow the velocity order, including the world force and torque about the floating root COM.

```ts
const free = createMultibody({
  gravity: [0, 0, 0],
  floatingBase: { id: 'hub', mass: 2, inertia: [1, 1, 1] },
  links: [{ id: 'rotor', type: 'revolute', mass: 1, inertia: [0.5, 0.5, 0.5] }],
});
stepMultibody(free, 0.1, [0, 0, 0, 0, 0, 0, 1]);
// Hub angular speed is −0.1 rad/s. The rotor turns at +0.3 rad/s relative to the hub.
```

## Spherical joints

The [spatial pendulum](../../examples/spherical-pendulum.json) starts with its centre 0.6 m to the right and 0.8 m below a fixed pivot. An angular velocity of [−0.8, −0.6, 0] rad/s gives an initial velocity of 1 m/s along +Z. Gravity then swings the bob through three dimensions.

```ts
import { readFileSync } from 'node:fs';
import { createMultibody, forwardKinematics, stepMultibody } from '@danielsimonjr/physjs';

const pendulum = createMultibody(
  JSON.parse(readFileSync('examples/spherical-pendulum.json', 'utf8'))
);
for (let i = 0; i < 4; i++) {
  stepMultibody(pendulum, 0.25, undefined, 60);
  console.log(pendulum.time, forwardKinematics(pendulum)[0]!.position);
}
```

Set `type: 'spherical'` to give one link a three-axis pivot. The optional `orientation` quaternion [w, x, y, z] defaults to identity. It occupies four entries of `position` starting at `qIndex`. The optional `angularVelocity` defaults to zero and occupies three entries of `velocity` starting at `dof`. Use those same three slots for angular acceleration, torque, motor effort and angular impulse. The joint quantities are expressed in **parent principal axes**, or world axes for a fixed-base joint with no parent.

The world orientation is the product of the parent's world rotation, the joint's `orientation` and the link's rest `rotation`, in that order. The integrator left-multiplies the relative quaternion by the incremental rotation and renormalizes. The three Jacobian columns rotate with the parent. The acceleration includes the cross product of the parent's angular velocity and the relative rate in world coordinates. This convention also applies when a spherical link is mounted on a floating base.

### Limits and orientation control

The optional `axis` gives the twist axis in the rest pose and defaults to parent +X. Set `coneAngle` to the maximum swing away from that axis in radians, between zero and π. A zero cone permits pure twist. Supply `twistLimits` as an ordered pair of signed angles strictly inside (−π, π). Equal endpoints hold a constant twist. At a 180° reversal there is no unique twist and the solver reads it as zero. Use a smaller swing limit for applications that require continuous twist control. The initial orientation must satisfy the supplied bounds.

```ts
import { createMultibody, setMultibodySphericalDrive } from '@danielsimonjr/physjs';

const shoulder = createMultibody({
  links: [{
    id: 'arm', type: 'spherical', mass: 2, inertia: [0.1, 0.3, 0.3],
    center: [0.5, 0, 0], axis: [1, 0, 0], coneAngle: 1.2, twistLimits: [-0.5, 0.5],
  }],
});
setMultibodySphericalDrive(shoulder, 'arm', {
  target: [Math.cos(0.3), 0, 0, Math.sin(0.3)],
  stiffness: 100, damping: 15, maxEffort: 20,
});
```

A `sphericalDrive` uses a relative quaternion `target`, optional three-component `speed` in rad/s, nonnegative `stiffness` and `damping`, and `maxEffort` in N m **per parent axis**. The controller uses the shortest rotation vector to the target and an implicit linearization of the error over the substep. Set stiffness to zero for rate control. Omit the last argument of `setMultibodySphericalDrive` to disable the servo.

Swing speed is constrained in a two-dimensional tangent disk. The radius is the cone angle divided by the substep duration, and the centre accounts for the current swing. The solver finds the compressive disk reaction together with the twist stop, motors and contact impulses. It projects the resulting quaternion onto the permitted angular range to correct curvature error. IK applies the same orientation bounds to its trial poses. Reduce the step near a stop when swing and twist change quickly. Several simultaneously active cones can require repeated dense solves.

### Reference measurements

The [spherical regression tests](../../functions/tests/multibody-spherical.test.ts) compare the spatial pendulum against Chrono 10.0.0 and Rapier 3D 0.21.0. Both runs used a solid sphere of radius 0.1 m and density 10 kg/m³, gravity [0, −9.81, 0] m/s², the initial pose and rates above, a fixed support and a spherical joint at the world origin. Sleeping was disabled and the time step was 1/240 s. Chrono used `ChSystemNSC` and `ChLinkLockSpherical`. Rapier used `JointData.spherical` with its default solver settings. The largest centre-position differences at 0.25, 0.5, 0.75 and 1 s were below 0.25 mm against Chrono and 3.2 mm against Rapier. The tests also compare a planar release against the recorded periods for Box3D, Chrono and Rapier 3D.

## Closed mechanisms

Keep the parent list acyclic. Use `loops` to join two points after defining the links. The [four-bar example](../../examples/four-bar.json) has a 0.6 m crank, a 2.1 m coupler and a 1.2 m rocker. The crank and rocker pivot on a fixed support 2 m apart. A point constraint joins the far end of the coupler to the tip of the rocker. A speed drive on the crank turns the linkage.

```ts
import { readFileSync } from 'node:fs';
import { createMultibody, multibodyLoopState, stepMultibody } from '@danielsimonjr/physjs';

const fourBar = createMultibody(JSON.parse(readFileSync('examples/four-bar.json', 'utf8')));
let largestGap = 0;
for (let i = 0; i < 840; i++) {
  stepMultibody(fourBar, 1 / 240);
  largestGap = Math.max(largestGap, multibodyLoopState(fourBar, 'pin').error);
}
console.log(largestGap, multibodyLoopState(fourBar, 'pin').force);
```

Each loop has a unique `id` and a `linkA`. Omit `linkB` to hold the second point fixed in the world. Both `anchorA` and `anchorB` default to [0, 0, 0]. Specify them in the corresponding link's principal axes relative to its COM. With no `linkB`, supply `anchorB` in world coordinates. All anchors use three components.

- A `'point'` loop makes the two anchors coincide. Their relative orientation remains free.
- A `'distance'` loop maintains a positive `length` in metres. It can pull or push. Keep the two anchors distinct so that the direction is defined. For example, `{ id: 'rod', type: 'distance', linkA: 'bob', length: 1 }` constrains the bob's COM to a unit sphere around the world origin.
- An `'angular'` loop locks relative orientation to `referenceRotation` (captured from the initial pose by default) while leaving translation free. It accepts no anchors.
- A `'fixed'` loop locks both anchor coincidence and full relative orientation.
- A `'revolute'` loop locks anchor coincidence and the two orientation axes perpendicular to `axis` (in link A's frame, defaulting to `+Z`), leaving rotation about `axis` free with exact rotating-axis precession bias.
- A `'prismatic'` loop locks full relative orientation and the two translation axes perpendicular to `axis` (in link A's frame, defaulting to `+X`), leaving translation along `axis` free with exact rotating-rail Coriolis bias.
- A `'cylindrical'` loop locks the two translation axes and two orientation axes perpendicular to `axis` (in link A's frame, defaulting to `+X`), leaving translation and rotation along `axis` free.

The scalar `stabilization` ranges from 0 to 1 and defaults to 0.25. For a closure error C and substep duration h, the target relative speed is −stabilization × C / h. Start close to a feasible pose. A large initial mismatch can generate a large corrective impulse. Zero stabilization constrains velocity alone. Curved trajectories retain some position drift. Reduce h to improve closure.

`multibodyLoopState(model, id)` returns the current world points `pointA` and `pointB`, `error` in metres and `speed` in m/s, plus `angularError` in radians and `angularSpeed` in rad/s. For a point, fixed or revolute loop, `error` and `speed` are the norms of separation and relative velocity; for a distance loop they are signed extension and extension rate; for a prismatic or cylindrical loop they are the transverse separation and rail-frame transverse speed norms; for an angular loop they are zero. The returned `impulse` / `force` and `angularImpulse` / `torque` are the total world impulses and mean world reactions over the most recent step, acting on endpoint B. Endpoint A receives the opposite reaction.

For the stacked closure Jacobian J, the solver factors J H⁻¹ Jᵀ with a MathTS singular value decomposition. It uses the minimum-norm reaction for redundant rows, including the redundant out-of-plane direction of a planar pin. The solver projects the responses of drives, stops, impulses and scene contacts into the same admissible velocity space. At singular configurations or with incompatible geometry it can only correct the accessible components of the error. Monitor `error` to detect an infeasible assembly. The root and link arrays retain the coordinates of the underlying tree.

### Four-bar checks

The [closed-loop tests](../../functions/tests/multibody-loops.test.ts) reconstruct the coupler pin independently by intersecting circles about the moving crank tip and the fixed rocker pivot. They compare both simulated pin positions with this construction over 3.5 s, more than one crank revolution.

| Step frequency | Largest gap between the two anchors | Largest error from the geometric solution |
| --- | ---: | ---: |
| 120 Hz | 0.280 mm | 0.359 mm |
| 240 Hz | 0.070 mm | 0.090 mm |

A separate gravity release uses the same masses, inertias, initial geometry and four pins, with the crank drive disabled and gravity [0, −9.81, 0] m/s². Chrono 10.0.0 used `ChSystemNSC`, four `ChLinkLockRevolute` joints about +Z, sleeping disabled and `ChSolverPSOR` with at most 300 iterations and tolerance 1e−12. With both engines at 240 Hz, the largest difference between corresponding COM positions of the three moving links at 0.25, 0.5, 0.75 and 1 s was below 1.5 mm.

## Motion and loads

`forwardKinematics(model, accelerations?)` returns world COM poses, linear and angular velocities and accelerations, joint origins and axes in link order. Joint accelerations default to zero, retaining all velocity-dependent terms. `multibodyJacobian(model, id, point?)` returns the six world velocity rows of a point on the chosen link, linear first. Supply a world point or omit it for the link COM.

`multibodyGeneralizedForce(model, id, force, point?, torque?)` returns the joint efforts Jᵀ [force, torque]. The point defaults to the COM and the optional torque is a free couple. `applyMultibodyImpulse` takes equivalent impulse arguments, changes the coupled velocities immediately and leaves positions unchanged. Stops and drives act during the next step.

`inverseDynamics(model, accelerations)` computes H a + b by recursively propagating each subtree's Newton–Euler wrench. With loops, this is the total required tree effort before distributing it between actuators and loop reactions. The bias b includes gravity, Coriolis, centrifugal and gyroscopic terms. `multibodyMassMatrix(model)` assembles H from the COM Jacobians and world inertias. `forwardDynamics(model, efforts)` solves H a = efforts − b using MathTS Cholesky factorization, then imposes the loop acceleration conditions including the changing normal of a distance constraint. This query omits position stabilization. `applyMultibodyImpulse` projects the instantaneous change in velocity through the same loops. Both dynamics queries exclude drive and stop efforts.

`multibodyEnergy(model)` reports kinetic energy, gravitational potential energy relative to the world origin, and their sum, in joules. With compliant planetary teeth, it also reports `elastic` and includes this energy in `total`. This excludes work supplied by actuators and external loads.

## Inverse kinematics

`inverseKinematics(model, targets, options?)` finds a configuration using damped least squares and joint bounds. It starts at the current pose and leaves the model unchanged. Each target names a link by `id` and requests a world `position`, world quaternion `rotation` or both. An optional `offset` expresses a point relative to the COM in principal axes. Positive `positionWeight` and `rotationWeight` scale the squared residuals. They default to one.

```ts
import { inverseKinematics, setMultibodyDrive, setMultibodySphericalDrive } from '@danielsimonjr/physjs';

const fit = inverseKinematics(model, [{ id: 'tool', position: [1.2, 1, -0.4] }]);
if (fit.converged) {
  for (const link of model.links) {
    if (link.spherical?.drive) {
      setMultibodySphericalDrive(model, link.id, {
        ...link.spherical.drive,
        target: fit.position.slice(link.qIndex, link.qIndex + 4),
      });
    } else if (link.drive) {
      setMultibodyDrive(model, link.id, { ...link.drive, target: fit.position[link.qIndex]! });
    }
  }
}
```

The solver uses the shortest quaternion error and a backtracking line search. It checks weak directions when the first derivative vanishes near a straight elbow. This local method can stall at a local minimum. Inspect `converged`, `iterations`, `positionError` (metres) and `rotationError` (radians) before using the returned `position`. The two errors are maxima across targets. Loop residuals also contribute to the fit and the maximum position error. Inspect `converged` before using a result with conflicting targets or loop geometry. Defaults are `maxIterations: 64`, `tolerance: 1e-6` for both errors, `damping: 1e-3` and `maxStep: 0.35` per coordinate per iteration. Set `lockBase: true` to hold a floating root fixed during fitting. The result enforces position stops only. It does not plan a collision-free path or check actuator capacity.

## Time stepping and control

`stepMultibody(model, dt, efforts?, substeps?)` advances by dt seconds and holds the supplied generalized efforts constant across the substeps. The defaults are zero effort and one substep. It updates velocity before position, using a quaternion exponential for the floating base and each spherical joint. The state and clock are committed after all substeps succeed.

A scalar joint may specify `drive` with `target`, optional `speed`, nonnegative `stiffness`, `damping` and `maxEffort` in N or N m. At least one of stiffness and damping must be positive. A drive requests stiffness × (target − coordinate) + damping × (speed − velocity), evaluated at the end of the substep and clipped to ±maxEffort. For speed control, set stiffness to zero. Use `setMultibodyDrive(model, id, drive)` to update a controller and omit the last argument to switch it off.

Each substep solves all drive and stop impulses together through the relevant columns of H⁻¹. An active-set solve enforces motor bounds and unilateral stops. It bounds the speed of each scalar joint by the remaining distance to its stops divided by the substep duration. Read `model.motorEffort` for mean actuator efforts and `model.limitImpulse` for total signed stop impulses over the most recent step. Reduce dt or use more substeps to check convergence. Dense solves suit small mechanisms and can become expensive for long chains.

## Contact with a PhysJS world

Use `stepMultibodyScene` when an impact should change the motion of the mechanism and its surroundings in the same step. In the [elastic impact example](../../examples/articulation-contact.json), a 2 kg slider moving at 3 m/s strikes a stationary 1 kg sphere. The two bodies leave at 1 and 4 m/s. The contact transfers 4 N s and preserves the original 9 J of kinetic energy.

```ts
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  createMultibody,
  createMultibodyScene,
  createWorld,
  getLinearVelocity,
  stepMultibodyScene,
  type ColliderDescriptor,
} from '@danielsimonjr/physjs';

const input = JSON.parse(readFileSync('examples/articulation-contact.json', 'utf8'));
const world = createWorld(input.world);
const mechanism = createMultibody(input.model);
const shapes = new Map(Object.entries<ColliderDescriptor[]>(input.colliders));
const scene = createMultibodyScene(world, mechanism, shapes);
const sphere = addBody(world, input.obstacle.body);
addCollider(world, sphere, input.obstacle.collider);
const points = stepMultibodyScene(scene, 0.01);
console.log(points[0]?.normalImpulse, mechanism.velocity[0], getLinearVelocity(world, sphere)[0]);
```

`createMultibodyScene(world, mechanism, shapes)` adds a kinematic-position proxy for each link ID in the map. Supply collider descriptors in the link's COM frame. Unmapped links still contribute inertia. Link mass and inertia come from the mechanism. The example uses `contributesMass: false` on the ordinary sphere to retain its explicit mass and inertia. Set gravity on both the mechanism and the world. In a 2D world use planar collider descriptors and keep the mapped poses in the XY plane. The mechanism continues to use three-component vectors.

`stepMultibodyScene(scene, dt, options?)` advances both clocks once and updates the mapped poses. Pass generalized `efforts` in velocity order, a positive integer `iterations` for contact sweeps, or a `selfCollision` policy. Efforts default to zero and sweeps default to the world's solver iteration count. The default `'nonAdjacent'` policy skips collisions between parents and children and between the endpoints of each loop. Choose `'all'` to include those pairs or `'none'` to suppress all self contact. Collider groups, sensors and the normal world event queue still apply. Read link velocities through `forwardKinematics` and use `drainEvents(world)` to consume queued contact and sensor events.

Each returned point identifies its `contact` manifold, world `position` and optional `linkA` and `linkB` IDs. An undefined ID indicates an ordinary world body, including a static URDF root. The vector `impulse` acts on body B and its opposite on A. It includes the tangential impulse. The scalar `normalImpulse` divided by the contact solve duration (`substep.dt` in continuous mode, otherwise dt) gives `normalForce` in N. The separate `angularImpulse` on B captures rolling and twisting resistance. Contact points within the speculative margin can have zero impulse.

Both scene steppers honor the collider [contact report thresholds](COLLIDERS.md#contact-reports). A hit uses the approach speed before the articulated contact sweeps. Force reports include the final normal impulse after rebound. A contact loaded indirectly through another mechanism can therefore report a force without a hit. Rigid contacts report first, then articulated contacts.

### How the solve works

For each contact direction, the solver subtracts the two link point Jacobians, so motion shared by both links cancels. Applying the inverse mass matrix to this row gives the change in generalized velocity per unit impulse. The ordinary body's inverse mass and world inverse inertia add their response at the same point. A static or prescribed obstacle contributes its point speed and zero inverse mass.

The solver factors the mechanism's mass matrix once, then projects each trial velocity through the active joint stops and bounded implicit drives. It searches for the normal impulse that achieves the requested separation speed, limiting rebound to the speed the stops allow. The tangential impulse is bounded by the coefficient of friction times the compressive normal impulse. The scene uses the world's restitution threshold, penetration correction, contact margin, optional spring and damper, collider material combination rules and prescribed surface velocities. Final drive efforts and stop impulses are available on the mechanism.

The world's `solver.frictionModel` applies to link contacts. The default `'coulomb'` mode bounds friction by the current normal impulse including rebound. With `'compression'`, the solver freezes the sliding and rolling budgets at maximum compression. Rebound may add normal impulse at each contact point and cannot withdraw the compression impulse at a neighbouring point. With `'cone'`, the solver projects the normal and tangential impulses together using the joint and rigid-body effective masses. This associated friction law can add separation speed during sliding. The solver uses the unconstrained inverse mass matrix to bound each update, then reapplies joint stops and drives. Strong drives, active stops and large mass ratios can require extra iterations.

Both sweep and tree broadphases include mapped colliders directly. A nearby sleeping body stays asleep until a link is predicted to close its gap, requires penetration correction, or transfers an impulse. Geometry recycling retains contact points at unchanged poses while rechecking self-contact and solver filters.

### Reusing contact impulses

The world's `solver.warmStart` setting defaults to true. Both scene steppers warm start normal and sliding impulses for link contacts, including self-contact, contacts between mechanisms, and contacts against ordinary bodies. They also retain [rolling and twisting impulses](COLLIDERS.md#rolling-resistance-and-angular-impulse). A rolling impulse has a circular bound in the tangent plane and twist has its own limit about the normal. Radius-scaled resistance contributes a separate, shared couple per manifold. Each point carries its share of this couple, so a changing number of contacts cannot multiply its budget. Read `point.persisted` to see whether a point matched the previous step. This flag can be true even when the old reaction was zero or a joint stop absorbed the old load.

The pair key and participating link IDs must agree. Both body-local anchors must lie within `solver.warmStartRadius` (default 0.05 m), and the two normals must point into the same hemisphere. Each old point can match only once. Reordering the mechanisms keeps these bindings intact. A proxy switching to ordinary rigid contact starts cold. Link impulses scale by the ratio of the new and old time steps. The solver projects the previous world-space sliding impulse onto the current tangent directions and clamps it to the current friction budget.

The solver stores each angular impulse in world coordinates and projects it onto the new contact axes and mobile directions before applying it. Cached couples scale with the step interval and respect the updated normal load. Axes with no angular response cannot carry an old torque through a lock. For example, apply a steady 0.01 N m twist about Y to the upper of two touching 1 kg spheres of radius 0.25 m and inertia 0.025 kg m² above a fixed support. Gravity is 10 m/s² and both contacts have `spinningFriction: 0.05` m. After a converged 10 ms step, one warm sweep at 20 ms transmits 0.0002 N m s through both contacts and holds both spins at zero. A cold sweep leaves both spinning at 0.004 rad/s. The [tests](../../functions/tests/persistent-resistance.test.ts) cover rigid bodies, independently ordered mechanisms and a link on an ordinary support. Use more iterations when the load or active constraints change rapidly.

A world snapshot includes the link impulse cache, and `worldCounters(world).cachedPoints` includes its points. Disabling a body, toggling a sensor, changing collision masks or replacing a shape clears affected impulses. Filtered pairs leave the cache at the next solve. A saved impulse alone cannot wake an inactive support. Set `solver.warmStart` to false for cold solves. Geometry recycling remains independent.

Use a single scene step per time increment. Additional calls to `step` or `stepMultibody` would advance those records again. Mapped proxies cannot also have pending kinematic targets or ordinary world joints. A failed step restores the world and leaves all participating mechanisms unchanged. Use a [coordinated checkpoint](#coordinated-checkpoints) to save the world together with its mechanisms.

### Continuous link contacts

Set `continuous: true` in either scene stepper to split the requested interval at impacts involving a mapped link. This includes self-contact, other mechanisms and moving rigid bodies. In the [thin-wall example](../../examples/articulation-continuous.json), a 100 m/s slider would cross the entire wall in one discrete step. Its 5 cm radius and the wall's 1 cm half-width leave a gap of 0.94 m. At 9.4 ms the slider rebounds and travels another 1.06 m in the opposite direction.

```ts
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  createMultibody,
  createMultibodyScene,
  createWorld,
  getPosition,
  stepMultibodyScene,
} from '@danielsimonjr/physjs';

const input = JSON.parse(readFileSync('examples/articulation-continuous.json', 'utf8'));
const world = createWorld(input.world);
const model = createMultibody(input.model);
const scene = createMultibodyScene(world, model, new Map([['slider', [input.collider]]]));
addCollider(world, addBody(world, { type: 'static' }), input.wall);
const [impact] = stepMultibodyScene(scene, input.dt, input.options);
console.log(impact?.substep?.offset, impact?.normalImpulse); // about 0.0094 s and 200 N s
console.log(getPosition(world, scene.bodies.get('slider')!)[0]); // about -1.12 m
```

Use `continuous: { substeps: 4, maxSubsteps: 40 }` for four regular intervals and room for up to 36 extra collision splits. The defaults are one regular interval and up to 32 extra splits. Both values must be positive integers with `maxSubsteps >= substeps`. Each accepted interval increments `world.steps` and advances the warm-start cache. A rejected trial publishes no events or reactions. Exceeding the budget or failing to converge restores the whole call, including all mechanisms, scene joints, pending targets and loads.

The stepper first solves the forces, drives, limits, loops, scene joints and existing contacts for a trial duration. It sweeps the resulting motion against eligible colliders and retries for a shorter duration when necessary. Link sweeps follow the generalized rates through forward kinematics, including whole turns, translating pivots and collider offsets. At a compound joint the sweep bounds angular and linear accelerations along the chain. The solver leaves separated speculative link pairs to the sweep so they retain their incoming speed until impact. Contact skins, solver groups, disabled bodies, self-contact and joint exclusions apply. Use `coupleRigidBodies: true` as usual to transmit a link impact through an ordinary stack in the same solve.

Applied forces, torques and generalized efforts act over the full requested duration. Queued kinematic poses interpolate over that duration. Returned contacts appear in chronological order and include `substep.offset` in seconds from the start of the call and `substep.dt` for that interval. A contact can appear several times. Sum its impulses and divide by the requested duration for the mean force. Mechanism and scene-joint reactions already report total impulses and time-averaged efforts for the call. Ordinary rigid joint readback covers the final accepted interval.

Only pairs involving a mapped link trigger collision splits. Ordinary rigid pairs and sensors still use discrete detection at accepted interval boundaries. The link sweep is independent of per-body `ccdEnabled`. An impact at the very end can be resolved at the start of the next call. By default generalized rates are constant along each trial path. Increase `substeps` to refine this approximation or enable acceleration below. Each trial repeats the shared solve and stores a world copy, so use this option selectively.

#### Accelerated link trajectories

Use `continuous: { acceleration: true }` with either scene stepper when a link can reverse direction within a step. This changes how the solver advances the reduced coordinates even during free flight. Run the code above with [articulation-acceleration.json](../../examples/articulation-acceleration.json) for a 100 ms step in which both free-flight endpoints are clear of a wall. The slider starts at 0 m with speed 20 m/s and a constant −400 N load on 1 kg. Its unobstructed path `x(t) = 20t − 200t²` passes through 0.375 m at 25 ms, reaches 0.5 m at 50 ms and returns to 0 m. The example wall and ball first touch at 0.375 m. The incoming speed is 10 m/s, so an elastic impact delivers 20 N s. The remaining 75 ms under load bring the slider to −1.5 m at −40 m/s.

For a trial of duration `h`, the solver evaluates inertia, bias and gravity at the start, solves for final generalized velocity `v1`, then assumes a linear change from the starting rate `v0`. At fraction `s` the displacement is `h s (v0 + s (v1 − v0) / 2)`. This integrates constant acceleration exactly in a free scalar coordinate. The same mean rate advances the committed pose. Local PD drives use the terminal rate and the corresponding predicted displacement. For a floating or spherical joint the rotational increment uses the exponential of the integrated rotation vector. The sweep differentiates this exponential when the axis changes. Forward kinematics includes translating pivots, curved prismatic travel and offsets. The sweep bounds velocity and acceleration over the entire interval and reevaluates dynamics on retries.

The solver also checks quadratic crossings of **local scalar joint stops** after trial contact impulses. A stop at 0.32 m in the example arrests the slider at 20 ms with −12 N s, before it reaches the wall. Its inelastic stop removes 72 J. A stop at 0.45 m stays inactive because the wall intervenes first. The tests check kinetic energy plus `400 x` joules against 128 J and 200 J respectively, with errors below 0.0001 J.

For an approaching hard contact or an outward velocity at a stop, a short impulse interval of `1e-8` times the requested duration separates the abrupt velocity change from subsequent acceleration. It counts toward `maxSubsteps`. Positional drift correction is deferred during this interval, and the impact impulse is left out of the next link force estimate. A resting contact can support a sustained force without generating restitution. Use `normalImpulse` for impacts because the reported instantaneous force depends on the short numerical duration.

Independent [Rapier 2D and 3D 0.21.0 measurements](../../functions/tests/fixtures/rapier-accelerated-link.json) used a prismatic multibody joint, zero gravity and friction, restitution one, four solver iterations, CCD enabled, `maxCcdSubsteps = 16` and sleeping disabled. Each reference slider started at rest at −0.00325 m. A 200 kN force for 0.1 ms followed by 0.1 ms of coasting initialized the measured position and velocity to 0 m and 20 m/s. The timed runs then applied −400 N for 100 ms. Both dimensions returned the same numbers at the precision shown.

| Solver | Impact or first sample with negative velocity (s) | Final x (m) | Final velocity (m/s) |
| --- | ---: | ---: | ---: |
| Elastic solution | 0.025000 | −1.500000 | −40.000000 |
| PhysJS 2D and 3D, one accelerated call | 0.025000 | −1.500000 | −39.999999 |
| Rapier, one step | 0.100000 | −0.317275 | −12.406250 |
| Rapier, 2,000 steps | 0.025050 | −1.498033 | −39.974686 |
| Rapier, 4,000 steps | 0.025025 | −1.499070 | −39.985672 |

Rapier's sample time is an upper bound on the observed sign change. At 25 µs per reference step the endpoint difference is under 1 mm and 0.015 m/s. The coarse result differs substantially.

The acceleration model is local to the reduced mechanisms. Ordinary rigid targets retain their existing trial motion. Nonlinear inertia, changing rotation axes, loop geometry and unsaturated drives can change the prediction as the duration changes. Spherical cones, inter-mechanism bounds and compliant contacts still rely on the velocity solve and endpoint projection where applicable. Use regular subdivisions for those cases, repeated impacts, large initial constraint errors or rapid force changes. Impact speed and energy are approximate at the collision tolerance and over the short impulse interval.

#### High-speed slider checks

The table reports the left slider's final x position in metres and x velocity in m/s after 20 ms. Each slider has mass 1 kg, radius 0.05 m and an X prismatic joint to a separate fixed support. Gravity and friction are zero and restitution is one. The wall uses the example dimensions. In the pair test the wall is absent and a second slider starts at +1 m travelling at −100 m/s. The expected impact times are 9.4 ms and 9.5 ms, respectively.

| Solver | Wall (x, v) | Pair (x, v) |
| --- | --- | --- |
| Elastic solution | −1.12, −100 | −1.10, −100 |
| PhysJS 2D and 3D, one continuous call | −1.120000, −100 | −1.100000, −100 |
| Rapier 2D 0.21.0, one step | −0.905375, −100 | +1.000000, +100 |
| Rapier 3D 0.21.0, one step | +0.010246, −1.312294 | +1.000000, +100 |
| Rapier 2D and 3D 0.21.0, 800 steps | −1.1200006, −100 | −1.1000004, −100.0000153 |

Independent Rapier JS runs used `createMultibodyJoint`, CCD enabled on each slider, four solver iterations, `maxCcdSubsteps = 16` and sleeping disabled. To initialize the reduced velocities, each slider started at rest at ±1.01625 m, received a 1 MN force toward zero for 0.1 ms and coasted for 0.1 ms. The measured starting states for the timed step were (−1, +100) and (+1, −100). The coarse Rapier pair passed through in both builds. With 25 µs steps both reference builds agreed with the single PhysJS call to within 1 µm and 0.00002 m/s in these cases. The tests also check a full turn of a floating base and an elbow whose counterrotating tool keeps a fixed orientation.

### Contacts between mechanisms

Use `stepMultibodyScenes(scenes, dt, options?)` to advance multiple mechanisms in one world. Each entry can be a scene or a scene with its own `efforts` and `selfCollision` settings. Set the common `iterations` in the last argument. The [two-pendulum example](../../examples/articulation-pair.json) uses a pair of spherical joints with the same link ID.

```ts
import { readFileSync } from 'node:fs';
import {
  createMultibody,
  createMultibodyScene,
  createWorld,
  stepMultibodyScenes,
  type MultibodyDescriptor,
} from '@danielsimonjr/physjs';

const input = JSON.parse(readFileSync('examples/articulation-pair.json', 'utf8'));
const world = createWorld(input.world);
const scenes = (input.models as MultibodyDescriptor[]).map((model) =>
  createMultibodyScene(world, createMultibody(model), new Map([['bob', [input.collider]]]))
);
const points = stepMultibodyScenes(scenes, input.dt, { iterations: 12 });
console.log(points[0]?.sceneA, points[0]?.sceneB, points[0]?.normalImpulse); // 0, 1, 3.3 N s
console.log(scenes.map((s) => s.multibody.velocity[2])); // 1.5 and 3 rad/s
```

Each point includes `sceneA` and `sceneB`, zero-based indices into the submitted array. An ordinary body outside the submitted scenes has an undefined index. A static URDF root has its scene's index and an undefined link ID. Self-contact filtering applies within each scene. Collisions between different mechanisms still follow the world's collider and solver filters.

Each mechanism factors its own mass matrix. At a contact between independently moving mechanisms, their inverse responses add. For mechanisms joined by a bilateral constraint, the solver projects their combined Jacobian through that constraint. Applying the impulse updates both sets of joint velocities through their respective closed loops, drives and stops before the next contact is solved. This lets impulses propagate along chains of mechanisms during the same step. Read the final motor, limit and loop reactions from the corresponding models.

Include every participating mechanism in one call. An omitted mechanism's proxies remain ordinary kinematic obstacles. Supply at least one scene and use distinct models and body handles. The world and each participating mechanism advance once. All final poses, reactions and clocks must validate before the states are published.

#### Pendulum impact check

The 2 kg and 1 kg spheres start in contact with their centres 1 m below fixed spherical pivots. Their initial angular speeds are 3 and 0 rad/s about +Z. Gravity and friction are zero. The inertias about the pivots are 2.2 and 1.1 kg m². With restitution `e`, the impulse is `2.2 (1 + e)` N s. The outgoing angular speeds are `2 − e` and `2 + 2e` rad/s. PhysJS evaluates the final COM velocities at the advanced joint angles, so the X speed is `ω cos(ω dt)` in m/s for each 1 m arm.

The table reports measured COM X velocities in m/s, left and right, after one 1/240 s step. The independent runs used sphere radius 0.5 m, density `6 mass / π`, no sleeping, and matching initial COM and angular velocities. Chrono 10.0.0 used `ChSystemNSC`, Bullet collision detection, `ChLinkLockSpherical` and PSOR with a 300-iteration cap and tolerance 10⁻¹². Rapier 3D 0.21.0 used spherical impulse joints with its default solver settings.

| Restitution | PhysJS | Chrono | Rapier 3D |
| --- | --- | --- | --- |
| 0 | 1.999931, 1.999931 | 2.000004, 1.999991 | 1.989215, 2.021392 |
| 0.5 | 1.499971, 2.999766 | 1.500000, 3.000000 | 1.499941, 2.999941 |
| 1 | 0.999991, 3.999444 | 1.000000, 4.000000 | 0.999941, 3.999941 |

Angular velocity differs across solvers on this step. PhysJS and Chrono agree within 0.00001 rad/s in these runs. Rapier reported about 1.989255 and 2.021429 rad/s at all three restitution settings. For the fully elastic impact its right sphere differs from PhysJS by about 1.979 rad/s. These measurements cover the first impact only.

### Joints between mechanisms

Use `createMultibodySceneJoint(a, b, descriptor)` to connect two different mechanisms in the same world. The [floating pair example](../../examples/articulation-joint.json) pins two bodies together at a shared point. Both use the link ID `base`. A link can carry an anchor without having a collider or a proxy body.

```ts
import { readFileSync } from 'node:fs';
import {
  createMultibody,
  createMultibodyScene,
  createMultibodySceneJoint,
  createWorld,
  multibodySceneJointState,
  stepMultibodyScenes,
} from '@danielsimonjr/physjs';

const input = JSON.parse(readFileSync('examples/articulation-joint.json', 'utf8'));
const world = createWorld(input.world);
const a = createMultibodyScene(world, createMultibody(input.a), new Map());
const b = createMultibodyScene(world, createMultibody(input.b), new Map());
const pin = createMultibodySceneJoint(a, b, input.joint);
stepMultibodyScenes([a, b], input.dt, { joints: [pin] });
const result = multibodySceneJointState(pin);
console.log(result.impulse, result.error); // [0, 8/9, 0] N s and about 0.000027 m
```

Give every active joint a unique `id`. Name the two links with `linkA` and `linkB`. The optional `anchorA` and `anchorB` offsets use the corresponding principal COM frames and default to zero. Both fixed-base and floating-base mechanisms are supported. A fixed link in a fixed-base tree can serve as a stationary attachment.

- `type: 'point'` constrains all three components of the anchor separation and allows relative rotation.
- `type: 'distance'` holds the anchors a positive `length` apart in metres. Supply distinct initial anchor positions so the line of action is defined.
- `stabilization` is between zero and one, defaulting to 0.25. For signed error `e`, the target relative speed is `−stabilization × e / dt`. A point joint applies this rule along each world axis. A distance joint uses the current separation direction. Start near closure to avoid a large correction impulse.
- By default the two linked colliders are excluded from collision detection. Set `collideConnected: true` to allow ordinary filtering and contact. This setting only affects that pair of links.

Include the joint in `options.joints` on each shared step that should enforce it. Binding follows model identity if you change scene order. Omit a joint to disconnect it. `multibodySceneJointState` returns current world points, `error` and `speed`, plus the world impulse and mean force on B from its last successful active step. For a two-point connector A receives the opposite impulse. Point errors and speeds are magnitudes. Distance errors are signed extensions and speeds are signed rates. A failed step preserves the previous reactions. To replay from a saved world and model states, retain the joint descriptors and reconstruct handles for the restored models.

The solver groups connected trees and concatenates their velocity coordinates. Each tree retains its gravity, bias and mass factor. Local loops and joints between trees are projected together for each contact, servo and stop trial. The minimum-norm solve shares reaction across duplicate bilateral constraints. It can leave residual error for conflicting constraints or immobile directions. Inspect the measured error as well as the reaction. The joint handles apply during `stepMultibodyScenes` only. Single-model dynamics and inverse kinematics queries consider the model's own loops.

#### Angular locks, travel limits and ropes

The [driven carriage](../../examples/articulation-travel.json) uses the same setup as the floating pair. Load `examples/articulation-travel.json` as `input` and construct `world`, `a` and `b` as above. Then run the carriage to its upper stop.

```ts
const carriage = createMultibodySceneJoint(a, b, input.joint);
for (let i = 0; i < input.steps; i++) {
  stepMultibodyScenes([a, b], input.dt, { joints: [carriage] });
}
const state = multibodySceneJointState(carriage);
console.log(state.coordinate, state.driveEffort, state.limitImpulse); // 1.1 m, 10 N, −0.1 N s
```

The 10 N drive and opposing stop reaction cancel over the last 0.01 s step. Both bodies stay at rest and their combined centre of mass remains at X = 0.5 m.

| `type` | Constrained motion | Measured `coordinate` |
| --- | --- | --- |
| `angular` | Relative rotation only. Omit both anchors. | None |
| `fixed` | Coincident anchors and locked relative rotation | None |
| `revolute` | Coincident anchors and aligned hinge axes | Signed twist about A's local `axis`, default +Z, in radians |
| `prismatic` | Locked relative rotation and zero transverse separation | Projection of B's anchor minus A's onto A's local `axis`, default +X, in metres |
| `rope` | Tension above `length` or `maxLength`. Slack permits free motion. | Total path length in metres |

The first four types capture B's orientation in A's principal frame at creation. Set `referenceRotation` to a quaternion `[w, x, y, z]` to specify a different rest orientation or reproduce the original zero angle when rebuilding handles. Set `anchorA` and `anchorB` explicitly for offset attachments. A fixed joint with zero offsets joins the centres of mass.

Revolute and prismatic joints accept `limits: [lower, upper]` and a scalar `drive` with `target`, optional `speed`, `stiffness`, `damping` and `maxEffort`. Equal limits hold one coordinate. The drive uses the same implicit PD law as a local joint. Call `setMultibodySceneJointDrive(joint, drive)` between steps to replace it or omit the second argument to disable it. A hinge without limits takes the shortest angular path. Hinge limits must lie strictly inside (−π, π). Twist uses a principal angle and cannot count turns. At exact axis reversal the twist is undefined and the solver assigns the rotation to swing.

The solver predicts a stop crossing using the current velocity Jacobian, then corrects existing excess travel by the configured `stabilization` fraction per step. A rope pulls only. A direct rope acts along the current separation, falling back to the relative velocity direction or A's +X at coincident anchors. The controls and local limits share one bounded solve during each contact trial. A contact can make a slack connector taut or release an existing stop. Large transverse movements and rotating axes can cause residual drift because the rows are linearized once per step. Reduce the step size for rapid motion. Hard stops omit restitution. Without [guides](#guided-cables) the rope runs straight between the two anchors.

`multibodySceneJointState` reports `coordinate` and its signed derivative `rate` where available. For a slider, `error` and `speed` describe transverse displacement and velocity in the rotating rail frame. For a rope, they give excess length and the signed change in length per second. For an angular lock both linear residuals are zero. The fields `angularError` and `angularSpeed` measure the constrained rotation and angular speed. The signed `limitError` is positive above the upper stop and negative below the lower one.

`impulse` and `force` include both motor and limit contributions. The world-space `angularImpulse` and mean `torque` on B exclude the moment of the anchor force. A receives the opposite couple. The slider applies both forces at B's anchor to account for the rotating rail's moment arm. The signed `limitImpulse` is negative at an upper stop or under rope tension. The signed `driveEffort` is the mean motor torque in N m or force in N.

#### Elastic ropes

A `rope` accepts either `length` or `maxLength`. Supply a positive `stiffness` in N/m to allow stretch and optional nonnegative `damping` in N s/m. An elastic rope may have zero rest length. A hard rope requires positive length. Damping requires stiffness.

```ts
const cable = createMultibodySceneJoint(a, b, {
  id: 'cable',
  type: 'rope',
  linkA: 'base',
  linkB: 'base',
  maxLength: 1,
  stiffness: 100,
  damping: 3,
});
stepMultibodyScenes([a, b], 0.01, { joints: [cable] });
const tension = -multibodySceneJointState(cable).limitImpulse / 0.01; // N
```

The implicit [tension law](TRANSMISSIONS.md#tension-only-compliance) replaces position stabilization for an elastic rope. The damper acts on changes in positive extension. Rapid shortening can release the rope even when stretched. At 0.8 m separation with a fixed support, a 2 kg mass moving outwards at 3 m/s takes up 0.2 m of slack during a 0.1 s step. The settings above give a mean tension of 13 / 1.65 ≈ 7.879 N. The signed `limitImpulse` is about −0.788 N s. Rope tension contributes no `driveEffort`.

#### Guided cables

Add `guides` to a scene `rope` to route it through frictionless points in order from A to B. The [hoist example](../../examples/articulation-cable.json) passes a 3 m cable down through a moving hook, up to a fixed point and horizontally to a sliding carriage. Use the imports from [Joints between mechanisms](#joints-between-mechanisms).

```ts
const input = JSON.parse(readFileSync('examples/articulation-cable.json', 'utf8'));
const world = createWorld(input.world);
const fixed = createMultibodyScene(world, createMultibody(input.fixed), new Map());
const carriage = createMultibodyScene(world, createMultibody(input.carriage), new Map());
const load = createMultibodyScene(world, createMultibody(input.load), new Map());
const hoist = createMultibodySceneJoint(fixed, carriage, {
  ...input.rope,
  guides: [{ scene: load, link: 'hook' }, { point: [0, 0, 0] }],
});
stepMultibodyScenes([fixed, load, carriage], input.dt, { joints: [hoist] });
const result = multibodySceneJointState(hoist);
console.log(result.cable?.tension); // 10 N
console.log(result.cable?.points[1]?.force); // [0, 20, 0] N on the moving hook
```

Each guide names a fixed world `point` or a `scene` and `link` with an optional `anchor` offset in the link's principal COM frame. Use three components in metres even in planar scenes. Supply every participating model to `stepMultibodyScenes` exactly once. A route may revisit a link or return to the starting mechanism. The `collideConnected` setting affects only the two endpoints. The guide links retain their normal collision policy.

All spans share one nonnegative tension. A cable slides freely through the guides. The solver adds the span lengths and applies the hard stop or [elastic tension law](#elastic-ropes) to this total. Only the total extension takes up slack. The derivative of each span is the relative attachment velocity projected along the span. A guide receives the vector sum of the two pulls toward its neighbours. The resulting forces and moments enter the same reduced-coordinate solve as contacts, motors and travel stops.

In the example, length increases at carriage speed minus twice the upward hook speed. The 1 kg carriage and 2 kg load give an inverse effective mass of 1 + 4/2 = 3 kg⁻¹. An initial 3 m/s carriage speed requires 1 N s of tension impulse. The carriage slows to 2 m/s and the load rises at 1 m/s. A fixed guide carries the reaction where the rope changes direction. With all attachments on free bodies, the cable conserves total linear and angular momentum. Taking up slack can dissipate kinetic energy.

`coordinate` and `rate` give the current total length and its derivative. The `cable` field is present for guided ropes. It gives current span `lengths` and `slack` in metres, nonnegative `tensionImpulse` in N s and mean `tension` in N. The `points` array lists A, the guides and B. Each entry gives current world position and velocity, the impulse and mean force from the last successful step, and their moments `angularImpulse` and `torque` about the attached link's COM. A world point has zero local moment. The top-level `force` is the force on B. The signed `limitImpulse` equals the negative tension impulse. Continuous steps sum impulses and average forces over accepted slices, including slack intervals.

The cable has no mass, bending stiffness, sag, friction or collision geometry. By default guides act as points. Supply a [pulley radius](#circular-pulley-guides) to specify a circular wrap. A collapsed point-to-point span uses its outgoing relative velocity to choose a direction, or contributes zero if stationary. Avoid coincident points where a unique load direction matters. The solver linearizes directions at the start of a slice. Reduce the step size for rapid transverse motion.

[Chrono measurements](../../functions/tests/fixtures/chrono-guided-cable.json) and [regression tests](../../functions/tests/multibody-cable.test.ts) cover a symmetric V with fixed ends at X = ±1 m and a 2 kg guide initially at (0, −1, 0) m. Gravity, collisions and sleep were off. PhysJS used a 2.4 m rope with stiffness 100 N/m and damping 3 N s/m. Both spans stay equally extended and in tension throughout the first 0.1 s. That symmetry permits a comparison with two independent Chrono 10.0.0 `ChLinkTSDA` springs of rest length 1.2 m, stiffness 200 N/m and damping 6 N s/m in `ChSystemNSC`. The comparison covers this symmetric motion only. Tension samples use the magnitude of one spring's force after the last step.

| Step rate | Chrono guide Y (m) | PhysJS guide Y (m) | Chrono tension (N) | PhysJS tension (N) |
| --- | --- | --- | --- | --- |
| 120 Hz | −0.863647 | −0.870036 | 15.60564 | 16.76678 |
| 240 Hz | −0.868947 | −0.871965 | 16.31244 | 16.87175 |
| 480 Hz | −0.871569 | −0.873033 | 16.66143 | 16.93573 |
| 960 Hz | −0.872873 | −0.873594 | 16.83488 | 16.97069 |

At 960 Hz both 2D and 3D PhysJS runs differed from Chrono by 0.721 mm in height, 0.01466 m/s in speed and 0.00553 N s in accumulated tension impulse.

#### Circular pulley guides

Set a guide's `radius` to the positive pitch radius in metres to route a rope around a wheel. The [moving pulley example](../../examples/articulation-pulley-guide.json) starts with two vertical 1 m runs joined by a half turn of radius 0.25 m. The initial cable length is 2 + π/4 m. Use the imports from [Joints between mechanisms](#joints-between-mechanisms).

```ts
const input = JSON.parse(readFileSync('examples/articulation-pulley-guide.json', 'utf8'));
const world = createWorld(input.world);
const a = createMultibodyScene(world, createMultibody(input.support), new Map());
const b = createMultibodyScene(world, createMultibody(input.carriage), new Map());
const load = createMultibodyScene(world, createMultibody(input.load), new Map());
const hoist = createMultibodySceneJoint(a, b, {
  ...input.joint,
  guides: [{ ...input.guide, scene: load }],
});
stepMultibodyScenes([a, b, load], input.dt, { joints: [hoist] });
const hub = multibodySceneJointState(hoist).cable?.points[1];
console.log(hub?.pulley?.angle, hub?.pulley?.arcLength); // π rad, π/4 m
console.log(hub?.force); // [0, 20, 0] N
```

A wheel uses the guide position as its centre. The optional `axis` defaults to +Z and uses world coordinates on a fixed guide or local coordinates on an attached link. As the route runs from A to B, `winding` is counterclockwise (`'ccw'`, the default) or clockwise (`'cw'`) viewed from the positive axis tip. Two parallel wheels with the same winding use an exterior common tangent. Reverse one winding or one axis to select the interior tangent.

The cable's `lengths` array gives the straight runs between tangent points. The joint `coordinate` adds all the circular arc lengths. A pulley point's `pulley` field gives its world `axis`, `radius`, `winding`, world `entry` and `exit` tangent points, `angle` in radians and `arcLength` in metres. Read `entryForce` and `exitForce` for mean world forces on the pulley, and `entryImpulse` and `exitImpulse` for their integrated impulses. Each side carries 10 N in the example. The equal tensions cancel each other's moments about the axle. An offset mount transmits the moment of the resultant force about the link COM. The hub can spin freely. Use a [belt transmission](#belts-and-gears) for a constraint on wheel speeds.

The route must stay physically valid even while slack.

- Each adjacent point or wheel centre must lie in the wheel's plane within 10⁻⁹ of the in-plane centre distance. Adjacent wheel axes must be parallel or antiparallel to within 10⁻⁹ rad. In a planar scene the world axle must align with ±Z. A point guide between wheels can redirect the cable into a different plane.
- Centre distance must exceed the sum of pitch radii by a relative margin of 10⁻⁹, using zero radius for a point. Avoid overlapping disks and straight runs that cut through other disks in the same route. A wrap must stay more than 10⁻⁹ rad away from zero and one full turn.
- The solver checks the geometry at attachment and at the start and accepted end of a step or CCD slice. It rejects wrap angle jumps above π and centre chords that intersect a neighbouring wheel. A failed solve restores the previous poses and reactions. Subdivide rapid changes. These checks do not sweep the cable through intermediate configurations or detect cable self-contact, obstacles or unlisted pulleys.

[Chrono tangent captures](../../functions/tests/fixtures/chrono-cable-pulleys.json) use `ChLinkLockPulley` in Chrono 10.0.0 `ChSystemNSC` with stationary shafts at X = 0 and 3 m, +Z axes, phase enforcement off, zero gravity and one 1/240 s step. The [tests](../../functions/tests/multibody-cable-pulleys.test.ts) reproduce all four tangent points to within 10⁻¹² m for radius pairs (0.3, 0.6), (0.5, 0.5) and (0.75, 0.25) m. This comparison covers open-belt geometry.

A [second measurement](../../functions/tests/fixtures/chrono-pulley-load.json) fixes both ends of the example and releases a 2 kg floating hub at Y = −1 m. PhysJS uses rest length 1.6 + π/4 m, stiffness 25 N/m and damping 0.75 N s/m. The two tangent loads remain vertical, equal and tensile. In this symmetric case two Chrono `ChLinkTSDA` legs at X = ±0.25 m are equivalent, each with rest length 0.8 m, stiffness 50 N/m and damping 1.5 N s/m. After 0.1 s at 960 Hz, PhysJS gave −0.954007 m, 0.850439 m/s and 6.42467 N per side. Chrono gave −0.953862 m, 0.853737 m/s and 6.41251 N. The height difference fell from 1.303 mm at 120 Hz to 0.144 mm at 960 Hz. Neither hub acquired measurable spin.

#### Belts and gears

The [three-shaft example](../../examples/articulation-transmission.json) connects three independently mounted rotors. Use the imports from [Joints between mechanisms](#joints-between-mechanisms).

```ts
const input = JSON.parse(readFileSync('examples/articulation-transmission.json', 'utf8'));
const world = createWorld(input.world);
const a = createMultibodyScene(world, createMultibody(input.a), new Map());
const b = createMultibodyScene(world, createMultibody(input.b), new Map());
const c = createMultibodyScene(world, createMultibody(input.c), new Map());
const belt = createMultibodySceneJoint(a, b, input.belt);
const gear = createMultibodySceneJoint(b, c, input.gear);
stepMultibodyScenes([a, b, c], input.dt, { joints: [belt, gear] });
console.log(a.multibody.velocity[0], b.multibody.velocity[0], c.multibody.velocity[0]);
console.log(multibodySceneJointState(gear).transmission?.slip);
```

A `pulley` uses the exterior tangent of two pitch circles with positive `radiusA` and `radiusB` in metres. A `gear` uses the positive pitch-radius `ratio` of A to B. With fixed shaft centres, the example's belt halves the angular speed and its gear doubles and reverses it. The effective inertia at the input is 3 + 1 × 0.5² + 2 × 1² = 5.25 kg m². Conservation of generalized momentum during synchronization gives speeds of 20/7, 10/7 and −20/7 rad/s.

Give `anchorA` and `anchorB` as local offsets of the shaft centres from the link COMs. The initial common `axis` uses world coordinates and defaults to +Z. Omit it in 2D. Each shaft then follows its own link frame. The ideal line-speed constraint uses both translation and rotation at the pitch points and participates in every drive, stop and contact trial. It uses no position stabilization, tooth phase, backlash, belt elasticity or slip limit.

Read `pointA` and `pointB` for the current shaft centres. The nested `transmission` field gives world pitch points, tangent `direction`, `speedA`, `speedB` and signed `slip` in m/s. The top-level `speed` equals slip while engaged. Initial invalid geometry is rejected. Losing [shaft alignment or tangency](TRANSMISSIONS.md#geometry-and-forces) disengages the constraint and leaves `transmission` undefined until the geometry recovers. Disengaged steps apply no impulse. Reaction `force` acts on B along the line and `torque` includes its moment about B's shaft centre at solve time. With free centres the tangent can change after integration, so the measured slip can differ from the residual solved at the start of the step.

The [reduced-coordinate tests](../../functions/tests/multibody-transmissions.test.ts) reuse the [independent Chrono measurements](TRANSMISSIONS.md#chrono-measurements) for both 2D and 3D. At ratios 0.5, 1 and 2 the mounted speeds at frame 60 and the free-shaft velocities at first response agree within 5 × 10⁻⁹ in SI units. The samples use Chrono's second frame for free shafts and PhysJS's first. The taut rope trajectory at 960 Hz agrees within 0.25 mm and 0.004 m/s at 0.1 s. Other checks include a remote stop and the change in effective contact inertia through a gear and an elastic rope.

#### Moving rail check

Two free bodies each have mass 1 kg and isotropic inertia 1 kg m². A starts at the origin and B at X = 1 m. A prismatic joint runs along +X. Only B moves initially, at 1 m/s along +Y. For common spin `ω` about +Z, the rail requires `vB − vA = ω`. Conservation of linear and angular momentum gives `vA + vB = 1` and `vB + 2ω = 1`. The first step gives 0.4 and 0.6 m/s and 0.2 rad/s. The transverse impulse on B is −0.4 N s and its angular impulse is +0.2 N m s.

An independent Chrono 10.0.0 run used `ChSystemNSC` with default solver settings, zero gravity, no collisions, sleeping disabled and `ChLinkLockPrismatic` initialized at B with its local Z axis along world +X. Both engines match the analytical first step. At 240 Hz after 1 s, B's Y position measured 0.6010554163 m in PhysJS and 0.6010555805 m in Chrono. The corresponding spin rates were 0.1984027158 and 0.1984026312 rad/s. Peak transverse drift over one second in PhysJS fell from 2.141 µm at 120 Hz to 0.544 µm at 240 Hz. These measurements cover free rail motion. The motor, stop and rope tests use analytical reactions and momentum checks.

#### Floating pair check

The two masses are 2 kg and 1 kg, with isotropic moments of 0.4 and 0.2 kg m². Their centres start at X = −0.5 and +0.5 m. The first body moves at 3 m/s along +Y, and the second starts at rest. Both anchors start at the origin. The inverse point mass in Y is `1/2 + 1 + 0.5²/0.4 + 0.5²/0.2 = 3.375` kg⁻¹. The first impulse on B is `3/3.375 = 8/9` N s. The resulting Z spin rates are −10/9 and −20/9 rad/s. Total linear momentum remains 6 kg m/s along +Y.

An independent Chrono 10.0.0 run used `ChSystemNSC`, `ChLinkLockSpherical`, no gravity, sleeping or collisions, and PSOR with a 300-iteration cap and tolerance 10⁻¹². The initial velocities agreed with the analytical solution. At 240 Hz the maximum difference between PhysJS and Chrono COM positions at 0.25, 0.5, 0.75 and 1 s was below 0.112 mm. Maximum PhysJS pin separation over one second fell from 0.424 mm at 120 Hz to 0.107 mm at 240 Hz.

### Rigid stacks supporting a mechanism

Set `coupleRigidBodies: true` in the options to `stepMultibodyScene` or `stepMultibodyScenes` when a mechanism loads several bodies in contact. The [stack example](../../examples/articulation-stack.json) places a 3 kg vertical slider on two free spheres of masses 2 and 1 kg. Gravity is 10 m/s². The floor must carry all 60 N from the first step.

```ts
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  createMultibody,
  createMultibodyScene,
  createWorld,
  drainEvents,
  stepMultibodyScene,
} from '@danielsimonjr/physjs';

const input = JSON.parse(readFileSync('examples/articulation-stack.json', 'utf8'));
const world = createWorld(input.world);
const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, floor, input.ground);
for (const body of input.bodies) addCollider(world, addBody(world, body), input.ball);
const scene = createMultibodyScene(
  world,
  createMultibody(input.mechanism),
  new Map([['press', [input.ball]]])
);
const [point] = stepMultibodyScene(scene, input.dt, input.options);
console.log(point?.normalForce); // 30 N at the slider
for (const event of drainEvents(world))
  if (event.type === 'contactForce' && event.bodyA === floor)
    console.log(event.totalForceMagnitude); // 60 N at the floor
```

Each sweep solves ordinary joints and contacts in the connected stack, followed by the link contacts. Both passes update the same linear and angular velocities. Changes reach the next sweep before any poses advance. In compression mode, rebound at either kind of contact can add impulse through neighbours while their friction budgets remain fixed. The solver measures approach speeds and restitution targets before warm-start impulses change the shared velocities.

`iterations` controls the number of shared sweeps and defaults to the world solver count. Raise it for longer chains, large mass ratios or tight force tolerances. The stack includes dynamic bodies reachable from a link through responding contacts or ordinary joints. Ordinary world joints (`addJoint` with `fixed`, `hinge`, `spherical`, `distance`, or `rope`) may connect mapped link proxies directly to dynamic, static, kinematic, or other multibody bodies; they are solved iteratively in the tangent-space link solver alongside contacts (with full reaction readback via `getJointReaction`, breakage, wake propagation, and `coupleRigidBodies` stack coupling), whereas `createMultibodySceneJoint` uses exact dense SVD projection between reduced trees. When you step the scene, other joint types and mimic sources throw a `RangeError`. The same check rejects `forceThreshold`, `torqueThreshold`, `constraintHertz`, and `constraintDampingRatio` on joints attached to mapped links. A common floor or prescribed support does not connect separate stacks. Unrelated rigid islands use the world count. Loads such as explicit springs still apply once per step. The returned array covers the link contacts. Set `contactForceThreshold` on participating colliders and use `drainEvents` for rigid contact loads, or `getJointReaction` for ordinary joints.

#### Stack checks against Chrono

Both runs used frictionless spheres of radius 0.5 m, zero restitution, sleeping disabled and steps of 1/120 s. Chrono 10.0.0 used `ChSystemNSC`, Bullet collision detection, `ChLinkLockPrismatic` for the 3 kg sphere and PSOR with at most 300 iterations and tolerance 10⁻¹². Chrono forces come from `ComputeContactForces` and `GetContactForce`. PhysJS used 160 shared sweeps. Over 120 steps, PhysJS retained the 60, 50 and 30 N loads at the three interfaces with less than 10⁻⁸ m of vertical drift.

| Vertical contact load | PhysJS step 1 | Chrono step 1 | PhysJS step 120 | Chrono step 120 |
| --- | ---: | ---: | ---: | ---: |
| Floor (N) | 60.000000 | 59.984873 | 60.000000 | 59.993955 |
| Slider (N) | 30.000000 | 29.990514 | 30.000000 | 29.996115 |

A second run put the 1, 2 and 3 kg spheres at X = 0, 1 and 2 m, aligned the slider with X, disabled gravity and moved the floor out of reach. Only the slider started in motion at −3 m/s. Conservation of linear momentum and zero relative speed predict −1.5 m/s for each sphere. After one step, PhysJS matched that value within 10⁻⁸ m/s and Chrono measured −1.499991, −1.499998 and −1.500004 m/s.

#### Warm starting with fewer shared sweeps

The same [press example](../../examples/articulation-stack.json) ran for 120 steps with fewer sweeps. The [independent measurements](../../functions/tests/fixtures/chrono-press.json) used Chrono 10.0.0 `ChSolverPSOR` at the listed iteration caps with `EnableWarmStart` off and on. PhysJS used `coupleRigidBodies: true` with `solver.warmStart` off and on. The table gives peak absolute vertical displacement across all three bodies. The engines use different iteration schedules and convergence criteria.

| Iterations | PhysJS cold (mm) | PhysJS warm (mm) | Chrono cold (mm) | Chrono warm (mm) |
| --- | ---: | ---: | ---: | ---: |
| 4 | 14.506 | 1.176 | 8.644 | 6.413 |
| 8 | 11.621 | 0.381 | 3.759 | 2.813 |
| 16 | 7.468 | 0.085 | 1.499 | 1.151 |

At four iterations PhysJS reported 13.075 N on the slider at step one in both modes. At step two it reported 20.451 N cold and 27.828 N warm. Chrono measured 1.888 N at step one, then 8.006 and 9.194 N. Warm starting can overshoot transiently. For example, PhysJS reached 39.234 N on step four of the warm run. At step 120 all six PhysJS cases were within 0.055 N of their corresponding Chrono slider loads. Use more sweeps for accurate impact and startup loads.

#### Reduced slider checks against Rapier 2D and 3D

The [measured samples](../../functions/tests/fixtures/rapier-mixed.json) come from independent runs of the Rapier 2D and 3D 0.21.0 compatibility packages. Each run used a fixed parent at the origin and `createMultibodyJoint(JointData.prismatic(...), parent, slider, true)` for the 3 kg body. The parent anchor was at the initial slider centre and the child anchor at local zero. The 1 and 2 kg bodies were free. The tests use the same masses, radii, floor dimensions, timestep and material settings as the Chrono stack above, with circles and a rectangular floor in 2D. Each Rapier ball collider used `setMass` and each dynamic body had sleeping disabled.

The default Rapier run used four solver iterations and one internal PGS iteration. A second run tested the stiff contact limit by keeping four solver iterations and setting `integrationParameters.numInternalPgsIterations = 40` and `integrationParameters.contact_natural_frequency = 100000`. PhysJS used the same 160 shared sweeps as the preceding example in both dimensions. These runs compare physical outcomes at the stated settings. Iterations in the two solvers have different costs and integration schedules.

Forces are magnitudes from contact events with threshold zero, using `totalForceMagnitude()` in Rapier. The fixture orders stack forces from the floor upwards. Drift is the largest absolute vertical displacement of any body over all 120 steps. Peak speed covers steps 91–120.

| Engine and settings | Floor at step 1 (N) | Floor at step 120 (N) | Drift (mm) | Peak speed (mm/s) |
| --- | ---: | ---: | ---: | ---: |
| PhysJS 2D and 3D | 60.000000 | 60.000000 | <0.00001 | <0.00001 |
| Rapier 2D default | 40.886703 | 60.004314 | 4.454136 | 0.649304 |
| Rapier 3D default | 40.879887 | 60.004311 | 4.454374 | 0.649308 |
| Rapier 2D stiff | 59.999756 | 59.999996 | 0 | 0.000189 |
| Rapier 3D stiff | 59.999813 | 59.999996 | 0 | 0.000188 |

Rapier's default floor reaction differed from PhysJS by up to 19.13 N on the first step and less than 0.0044 N on the last. The stiff runs agreed within 0.00025 N on the first step. Zero drift means the sampled single-precision positions stayed at their initial values.

The second check drives the assembly from the free end. With no floor or gravity and the slider along X, place the centres at 0, 1 and 2 m. Launch only the 1 kg body at +3 m/s. The perfectly inelastic solution has all three bodies moving at 0.5 m/s. Measure the first step and multiply the two event forces by 1/120 s to obtain impulses in order from the striking body to the slider. Both dimensions gave the same results at the precision shown.

| Engine and settings | X velocities in mass order (m/s) | Impulses (N s) |
| --- | --- | --- |
| PhysJS | 0.500000, 0.500000, 0.500000 | 2.500000, 1.500000 |
| Rapier default | 0.437993, 0.512401, 0.513914 | 2.562007, 1.537204 |
| Rapier stiff | 0.499995, 0.500001, 0.500005 | 2.500005, 1.500002 |

The [regression tests](../../functions/tests/reference-mixed.test.ts) check the analytical loads, drift, impact speeds and impulses separately from the differences to both captures. The largest impulse difference was 0.062007 N s at default Rapier settings and below 0.000005 N s in the stiff runs.

### Scope and numerical limits

Mechanisms can exchange contact impulses with one another and with ordinary static, kinematic and dynamic bodies. Scene joints can constrain translation, rotation and travel between separate models. By default the world solves rigid-only contacts and joints first. A subsequent link impulse reaches the rest of a stack on later steps. Enable `coupleRigidBodies` for same-step propagation. Discrete link detection with a speculative margin is the default. Fast motion can tunnel. Enable [continuous link contacts](#continuous-link-contacts) for fast links and increase solver sweeps for crowded contact patches. Use shorter scene steps to check convergence. Dense joint solves and the rollback snapshot make this path best suited to small mechanisms.

## Planetary gears

Use `planetaries` to connect three relative rotary coordinates in one mechanism. The [transmission guide](TRANSMISSIONS.md#planetary-gears-and-open-differentials) describes the coefficient signs, grounded ports, phase options and Chrono measurements. Refer to each shaft by its link ID.

```ts
import { createMultibody, multibodyPlanetaryState, stepMultibody } from '@danielsimonjr/physjs';

const model = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'carrier', type: 'revolute', mass: 1, inertia: [2, 2, 2] },
    { id: 'left', type: 'revolute', mass: 1, inertia: [1, 1, 1] },
    { id: 'right', type: 'revolute', mass: 1, inertia: [3, 3, 3] },
  ],
  planetaries: [{ id: 'axle', ports: ['carrier', 'left', 'right'] }],
});
stepMultibody(model, 1 / 240, [12, 0, 0]);
console.log(multibodyPlanetaryState(model, 'axle').torques); // [−7.2, 3.6, 3.6] N m
```

For an ideal planetary the solver projects the constant three-port Jacobian alongside bilateral loops and mimic constraints. The projected mobility applies to forward dynamics, impulses, drives, stops and scene contacts. For phase tracking, the reduced solver corrects weighted angle error over one ordinary substep and includes the phase residual in inverse kinematics. The impulse and mean torque arrays cover the last accepted step, including subdivisions. Positions and velocities retain the tree coordinates. As with loops, the mass matrix and inverse dynamics describe the open tree. Local descriptors bind all three ports to the same mechanism. Use a [shaft network](#shaft-networks-across-mechanisms) to span mechanisms. Use revolute or hinge links, with at most one stationary `{ fixed: true }` port.

Add `mesh: { stiffness: 240, damping: 8, backlash: 0.025 }` to the planetary descriptor for a [compliant gear with free travel](TRANSMISSIONS.md#tooth-compliance-damping-and-backlash). The tooth load uses the same constrained mobility as contacts, stops, drives and clutches. `multibodyPlanetaryState(model, id).mesh` reports relative tooth motion, stored energy and instantaneous dissipation. `multibodyEnergy(model).elastic` sums stored energy across all compliant gears. Smooth acceleration-aware slices use mean velocity for the implicit damper and spring displacement.

For hard flanks use `mesh: { backlash: 0.025 }`. Inverse kinematics enforces only the hard clearance bounds. It allows arbitrary compliant deflection. With `continuous: { acceleration: true }`, the scene checks both hard flanks for quadratic crossings. For example a stationary carrier, ratio −0.5, wheel inertias 1 and 3 kg m² and speeds −2 and 0 rad/s close the gap after 25 ms. The impact transmits 12/7 N m s to the output and removes 6/7 J. Direct `forwardDynamics`, `inverseDynamics` and `applyMultibodyImpulse` calls omit these finite-step tooth and bearing laws. Step the mechanism to resolve them.

## Shaft networks across mechanisms

A [two-stage gearbox](../../examples/shaft-network.yaml) drives an open differential. Its two meshes share an intermediate shaft. The differential and the second stage share the carrier. You can use the same named `planetaries`, `clutches`, [`shaftEngines`](POWERTRAIN.md#combustion-engines-on-physical-shafts), [`shaftGearboxes`](POWERTRAIN.md#stepped-shaft-gearboxes) and `torqueConverters` with either a rigid scenario or a set of independently assembled reduced mechanisms.

```ts
import { readFileSync } from 'node:fs';
import {
  createWorld,
  createMultibody,
  createMultibodyScene,
  createMultibodyShaftNetwork,
  loadScenario,
  multibodyShaftNetworkState,
  stepMultibodyScenes,
} from '@danielsimonjr/physjs';

const { scenario } = loadScenario(readFileSync('examples/shaft-network.yaml', 'utf8'), 'yaml');
const gravity = [0, 0, 0];
const world = createWorld({ dims: 3, gravity });
const rotors = { a: 0.18, b: 0.12, c: 0.2, l: 0.14, r: 0.26 };
const ports = Object.fromEntries(
  Object.entries(rotors).map(([name, j]) => {
    const model = createMultibody({
      gravity,
      links: [{ id: 'axle', type: 'revolute', mass: 1, inertia: [j, j, j] }],
    });
    return [name, { scene: createMultibodyScene(world, model, new Map()), link: 'axle' }];
  })
);
const shaftNetwork = createMultibodyShaftNetwork(ports, {
  planetaries: scenario.planetaries!,
  clutches: [{ id: 'pack', ports: ['l', 'r'], torqueLimit: 10, modulation: 0 }],
});
const loads = [24, 0, 0, 0, -3];
const entries = Object.values(ports).map(({ scene }, i) => ({ ...scene, efforts: [loads[i]!] }));
stepMultibodyScenes(entries, 1 / 240, { shaftNetwork });
const state = multibodyShaftNetworkState(shaftNetwork);
console.log(state.torques.get('b'), state.bearingPower, state.elasticEnergy);
```

Each name binds one scalar hinge or revolute link relative to its own parent. Use that name on every device that shares the shaft. A link may have only one name in the network. Several ports may use the same mechanism. Pass **each mechanism once**, in any order, to the shared step, including every bound mechanism. All must share a world. A `{ fixed: true }` port represents a stationary reference. Its reaction is available on the device. Use consistent mounting signs. No geometric alignment checks are made for scalar shafts.

Reusing the network preserves its assembly phase, clutch thermal history, gearbox shift phase and engine intake state. Use `setMultibodyShaftNetworkEngine(shaftNetwork, 'diesel', { throttle: 0.6, starter: false })` to command an engine named diesel. Call `setMultibodyShaftClutch(shaftNetwork, 'pack', { modulation: 0.5 })` between steps to change the clutch. All named mechanisms form one contact block. Local and network devices participate in the same projection as contacts, joint stops and optional scene joints. A failed trial discards all reactions, thermal updates and engine history changes. With CCD, impulse arrays accumulate over accepted slices and torque arrays report the means over the full call.

The `planetaries`, `clutches`, `shaftEngines`, `shaftGearboxes` and `torqueConverters` maps return individual states keyed by device ID. `torques` and `impulses` sum only the network loads on each named shaft in N m and N m s. Local devices and user efforts are separate. Add the network's `elasticEnergy` once to the energies of the individual trees. `bearingPower` and `meshDampingPower` are instantaneous positive losses in W and exclude converter, clutch, impact and integration losses. See [bearing drag and measured accuracy](TRANSMISSIONS.md#bearing-drag-and-multiple-meshes).

The network belongs to `stepMultibodyScenes`. Individual tree queries, IK, direct impulse calls and independent stepping omit its constraints. Use [coordinated checkpoints](#coordinated-checkpoints) to preserve phases and history across a restart. Avoid redundant ideal gear cycles that make reaction torques indeterminate. Supply physical inertia on every link.

## Coordinated checkpoints

The [five-shaft example](../../examples/reduced-network.yaml) keeps two differentials and a thermally limited clutch on five separate mechanisms. The left shaft carries an offset collision proxy. Load either JSON or YAML, advance the linked system once per increment, then restore the full checkpoint in a fresh process.

```ts
import { readFileSync } from 'node:fs';
import {
  loadScenario,
  restoreScenario,
  snapshotScenario,
  stepScenarioReduced,
  setMultibodyShaftClutch,
  multibodyShaftNetworkState,
} from '@danielsimonjr/physjs';

const start = loadScenario(readFileSync('examples/reduced-network.yaml', 'utf8'), 'yaml');
const dt = 1 / 240;
const efforts = { input: [24], right: [-3] };
for (let i = 0; i < 20; i++) stepScenarioReduced(start, dt, { efforts });
setMultibodyShaftClutch(start.reduced!.shaftNetwork!, 'pack', { modulation: 1 });
const bytes = snapshotScenario(start);
const resumed = restoreScenario(bytes);
stepScenarioReduced(resumed, dt, { efforts });
const pack = multibodyShaftNetworkState(resumed.reduced!.shaftNetwork!).clutches.get('pack')!;
console.log(pack.slipSpeed, pack.thermal!.generatedHeat);
```

### Named mechanisms

The optional `reduced` section uses [scenario version 1](SCENARIOS.md). Omitting it keeps the existing document and checkpoint format. The example has no ordinary bodies. Add ordinary assets and instances to the same document for rigid terrain, payloads or moving obstacles.

- Each `mechanisms` entry has a unique `id` and a `model` accepted by `createMultibody`. The default model gravity comes from the world. Model vectors still have three components in a planar world. Use `selfCollision` for a per-mechanism filter.
- Optional `proxies` entries name a `link` and its array of `colliders`. Each link may have one proxy list. Collider offsets and rotations use the link COM frame. These bodies are created as kinematic proxies and their handles are in `loaded.reduced.mechanisms.get(name).bodies`. Assign mass and inertia on the model.
- `shaftNetwork.ports` binds each `id` to a mechanism `scene` and a scalar rotary `link`. `planetaries`, `clutches`, [`shaftEngines`](POWERTRAIN.md#combustion-engines-on-physical-shafts), [`shaftGearboxes`](POWERTRAIN.md#stepped-shaft-gearboxes) and `torqueConverters` in that network use port IDs. Devices inside a model use local link IDs. Top-level rigid devices still use ordinary joint IDs.
- Optional `reduced.joints` entries are [scene joint](#joints-between-mechanisms) descriptors with two additional fields `sceneA` and `sceneB` naming the mechanisms. A routed guide can name a mechanism in `scene` and one of its links in `link`. A stationary guide takes its usual world point.
- `stepScenarioReduced(loaded, dt, options)` steps the common world with these bindings. Supply `efforts` as an object keyed by mechanism ID, each value ordered like that model's velocities. Omitted inputs are zero. Use `continuous`, `iterations` and `coupleRigidBodies` as in `stepMultibodyScenes`. Do not also step the world or individual models for this increment. Other subsystems that advance the world independently need their own integration.

`serializeScenario` saves initial conditions. For a running assembly, use `snapshotScenario` and `restoreScenario`. The latter constructs new models, recreates the original assembly phases before restoring current angles and returns fresh handles and bindings. Keep the authored document and proxy geometry unchanged. Per-step efforts, external controller code and future commands must be supplied again by the caller.

### Restore into live objects

For programmatic assemblies, keep a stable ordered list of models. Pass all active shared constraints on both calls. This example uses the objects above.

```ts
import { snapshotMultibodyScenes, restoreMultibodyScenes } from '@danielsimonjr/physjs';

const { mechanisms, shaftNetwork, joints } = resumed.reduced!;
const trees = [...mechanisms.values()];
const options = { shaftNetwork: shaftNetwork!, joints };
const saved = snapshotMultibodyScenes(trees, options);
stepScenarioReduced(resumed, dt, { efforts });
restoreMultibodyScenes(trees, saved, options);
```

This path also works for one mechanism without a shaft network. The restoration retains the model, position and velocity buffers, joint and shaft network identities. Rigid body handles remain valid. The world replaces its internal stores, so reacquire direct references to those stores. The packet includes the following state.

- The full rigid world including cached link and rigid impulses, pending motion, queued events, actuator settings and clocks.
- Per-tree clocks, generalized coordinates, quaternions, velocities, drive parameters and measured motor, stop, loop and mimic reactions.
- Local and shared device impulses, mean torques, viscous bearing loads, gearbox selections, transition timers, accumulated slip work, engine commands, intake opening, running latch, signed engine loads, clutch modulation, limits and thermal energies. Wear and fade are derived from those energies and the original material parameters.
- Scene joint controls, signed reactions and rope or pulley guide loads.

The binary envelope uses magic `PHYSJS-MULTIBODY`, reduced layout version 1 and the ordinary world snapshot codec. The reduced payload stores exact assembly bytes beside the ordered mutable state. Recreate the same topology, physical coefficients, winding references, initial gear phases, body handles, collider geometry, port aliases and ordered participants before calling the in-place restore. A changed topology, truncated payload or invalid reduced state rejects the restore before publication. A checkpoint from a version without angular loop reactions still loads for models whose loops are all `'point'` or `'distance'`. The restore sets their missing `angularImpulse` and `torque` to zero. Matching a network against new angles can reset its reference phase. Build at the original home pose. Objects outside the world and listed mechanisms, such as standalone vehicle controllers, are outside this packet.

Use trusted checkpoints on compatible PhysJS versions and platforms. The world codec preserves float64 values, signed zeros and typed array bytes. It uses host byte order for typed arrays. These tests use a single runtime on little-endian Linux. Cross-engine floating-point replay and cross-endian compatibility have not been established.

### Independent restart measurements

The [Chrono 10.0.0 capture](../../functions/tests/fixtures/chrono-shaft-restart.csv) compares 96 uninterrupted steps at 240 Hz with a second run that destroys and rebuilds the native system after steps 3, 29, 50 and 68. Each rebuild assembles shafts at zero phase and transfers time, five angles, five speeds and the host thermal variables. This is explicit state transfer. The probe does not read or write Chrono archives.

Both controls use the five inertias and time-varying loads in the [transmission measurements](TRANSMISSIONS.md#independent-five-shaft-measurements). Both use a native `ChShaftsPlanetary` differential. Every step records time, shaft angles and speeds, carrier reaction, clutch torque, plate temperature and cumulative generated heat.

- Mode 0 uses `ChSystemSMC`, sparse LU and implicit Euler. Start at rest. The first stage has ratio −1 and a custom `ChShaftsLoad` spring of 560 N m/rad outside ±0.015 rad. The second is a native compliant `ChShaftsGear` with ratio 0.75, stiffness 850 N m/rad and damping 3 N m s/rad. The first and fourth checkpoints fall in the clearance gap and the other two on a loaded flank.
- Mode 1 uses `ChSystemNSC`, PSOR with 300 iterations maximum, relaxation 1 and tolerance 10⁻¹³. A second native planetary splits the input. The two outputs start at +13 and −13 rad/s. A native `ChShaftsClutch` rated at 4 N m starts at 35% modulation. Set it to 100%, 0% and 85% before steps 21, 45 and 63. An independent host calculation integrates the example's thermal law with 32 RK4 subdivisions per step. Torque times mean slip gives the heat source. Fade and wear are host calculations.

The native split and continuous clutch histories matched exactly. For the compliant train they differed by at most 5.12 × 10⁻¹³ rad, 1.01 × 10⁻¹⁰ rad/s and 3.25 × 10⁻¹⁰ N m. PhysJS fresh and in-place restarts matched their uninterrupted paths byte for byte. Across all corresponding native comparisons, peak differences were below 2.2 × 10⁻¹² rad, 1.53 × 10⁻¹⁰ rad/s, 8.36 × 10⁻¹⁰ N m, 1.07 × 10⁻¹⁴ °C and 8.89 × 10⁻¹⁵ J. The [regressions](../../functions/tests/multibody-restart.test.ts) separately cover a supported wheel with active warm contacts, pending rigid motion, a spherical servo and moving guide loads. Those contacts and guides are outside the native shaft controls.

## Shaft clutches

Use `clutches` to synchronize two rotary links under a [finite torque limit](TRANSMISSIONS.md#shaft-clutches-and-brakes). The ports refer to hinge or revolute link IDs within one mechanism. A single stationary `{ fixed: true }` port turns the device into a brake. You can share both output shafts of a planetary differential.

```ts
import {
  createMultibody, multibodyClutchState, setMultibodyClutch, stepMultibody,
} from '@danielsimonjr/physjs';

const shafts = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'input', type: 'revolute', mass: 1, inertia: [1, 1, 1], speed: 2 },
    { id: 'output', type: 'revolute', mass: 1, inertia: [3, 3, 3] },
  ],
  clutches: [{ id: 'pack', ports: ['input', 'output'], torqueLimit: [-4, 12] }],
});
stepMultibody(shafts, 0.1, undefined, 10);
console.log(multibodyClutchState(shafts, 'pack').impulses); // [−0.4, 0.4] N m s
setMultibodyClutch(shafts, 'pack', { modulation: 0 });
```

The bounded row uses the difference of the two relative speeds. The solver considers it alongside stops, drives, loop constraints and contact impulses in every trial. A clutch can hold against a loaded stop and slip when its capacity runs out. The readback sums accepted impulses over all subdivisions, including continuous scene steps, and divides by the outer duration for mean torques. A failed trial leaves the previous reactions intact.

Set `thermal: { heatCapacity: 12 }` on the pack for an insulated 12 J/K assembly. With the example shaft inertias, start at 12 and 0 rad/s, apply no external loads and let the pack synchronize. Both shafts reach 3 rad/s. The pack converts 54 J into a 4.5 °C rise. `multibodyClutchState(model, id).thermal` reports cumulative heat, temperature, wear and the current bounds. The [thermal guide](TRANSMISSIONS.md#clutch-heat-fade-and-wear) describes cooling and fade.

The solver updates each pack from the final contact and drive solution once per accepted slice, including connected scene groups. Discarded collision trials and aborted continuous steps restore temperature, wear and mechanical state together. `multibodyEnergy` reports mechanical energy only. For an isolated clutch compare the mechanical loss with the rise in `storedEnergy` plus net `rejectedHeat`.

The clutch has no positional residual for inverse kinematics. Static mass and continuous dynamics queries omit this finite-step law. An instantaneous `applyMultibodyImpulse` has zero duration, so the clutch transfers no torque impulse until the next integration step. An impact solved inside a finite step can transfer at most the modulated capacity times that slice's duration. For example, two shafts of inertia 1 and 3 kg m² start at −2 rad/s. An elastic contact at a 1 m lever reverses the first shaft in 0.01 s. A pack rated for 1 N m passes only 0.01 N m s to the second shaft, giving a contact impulse of 4.01 N s. A pack capable of 1200 N m can reverse both shafts together with 16 N s. The [tests](../../functions/tests/clutch.test.ts) check both regimes and compare five [measured Chrono trajectories](TRANSMISSIONS.md#independent-clutch-measurements).

## Torque converters

A [hydrodynamic converter](TRANSMISSIONS.md#hydrodynamic-torque-converters) shares its three-port impulse with the existing drives, clutches, loop reactions, stops and scene contacts. Use distinct hinge or revolute link IDs within a model, or [network ports](#shaft-networks-across-mechanisms) across models. A stationary stator also reports its reaction.

```ts
import { createMultibody, multibodyTorqueConverterState, stepMultibody } from '@danielsimonjr/physjs';

const model = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'pump', type: 'revolute', mass: 1, inertia: [1, 1, 1], speed: 100 },
    { id: 'wheel', type: 'revolute', mass: 1, inertia: [2, 2, 2] },
  ],
  torqueConverters: [{
    id: 'fluid', ports: ['pump', 'wheel', { fixed: true }],
    capacityFactor: [[0, 10], [0.5, 12], [1, 22]],
    torqueRatio: [[0, 2], [0.5, 1.4], [0.9, 1], [1, 1]],
  }],
});
stepMultibody(model, 0.01);
console.log(multibodyTorqueConverterState(model, 'fluid').impulses); // [−1, 2, −1] N m s
```

The step applies the fluid load to the tree and solves any correction needed to prevent the load from reversing relative motion. `multibodyTorqueConverterState` reports total angular impulses and mean applied torques across all accepted subdivisions, alongside the instantaneous map evaluated at the current speeds. A failed trial preserves the previous reactions. As with clutches, direct `forwardDynamics`, `inverseDynamics` and `applyMultibodyImpulse` queries omit this finite-step coupling. Use `evaluateTorqueConverter` when you need only the instantaneous map.

## Scalar mimic constraints

A scalar link can follow the coordinate of another link on the same mechanism. Use the source **link ID** in `mimic.joint`. For [URDF imports](URDF.md#mimic-joints), PhysJS translates each source joint name to its child link ID automatically.

```ts
import { createMultibody, multibodyMimicState, stepMultibody } from '@danielsimonjr/physjs';

const model = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'spool', type: 'revolute', mass: 2, inertia: [2, 2, 2] },
    {
      id: 'slide', type: 'prismatic', axis: [1, 0, 0], mass: 3, inertia: [3, 3, 3],
      mimic: { joint: 'spool', multiplier: 0.5, offset: 0.25 },
    },
  ],
});
stepMultibody(model, 1 / 240, [0, 5]);
console.log(multibodyMimicState(model, 'slide'));
```

The follower starts at 0.25 m and travels 0.5 m per radian of spool rotation. Omit the follower's `coordinate` and `speed` to derive both from the source. Explicit values must agree with the coupling and limits. A zero multiplier locks the follower. Forward references and chains are supported. The source or follower can be a hinge, revolute or prismatic joint. A floating root may support the mechanism.

The tree arrays keep both coordinates. The solver projects the constraint row with coefficients −k on the source and +1 on the follower together with bilateral loops. This projection applies to forward dynamics, impulses, drives, limits and scene contacts. It recovers coordinate error over a substep. Inverse kinematics includes the residual in its objective and convergence checks. As with loops, `multibodyMassMatrix`, `multibodyJacobian` and `inverseDynamics` describe the open tree. Supply compatible positions and velocities when editing arrays directly.

`multibodyMimicState(model, followerId)` returns the source ID, multiplier, offset, signed displacement and speed errors, follower impulse and mean effort and the corresponding mean source effort. Each reading covers one edge and its last accepted step. A source with several followers receives the sum of their source efforts. In the example, the slider sees an effective mass of 3 + 2 / 0.5² = 11 kg. The [impact test](../../functions/tests/urdf-mimic.test.ts) verifies 44 N s against a fixed obstacle when the slider reverses from +2 to −2 m/s, with 32 N s transferred from the spool.

Set `mimic.backlash` to a positive half-width in **follower units** to use [two unilateral stops](URDF.md#optional-backlash) around the affine relation. Positions may start anywhere in that interval. A follower with clearance has its own initial speed, defaulting to zero. `multibodyMimicState` returns `backlash` together with the signed position error from the nominal relation and its rate, even during free travel. Inverse kinematics penalizes only travel beyond the stops.

These stops participate in the same constrained mass solve as drives, contacts, loops and other joint limits. A standalone `forwardDynamics` or `applyMultibodyImpulse` call applies bilateral projections only. The backlash reaction is resolved when stepping, like an ordinary travel limit. At 2 m/s against a stationary wall, the [contact regression](../../functions/tests/urdf-mimic.test.ts) requires 6 N s for a 3 kg follower alone and 10 N s once the 2 kg source engages. With `continuous: { acceleration: true }`, the scene solver forecasts both flanks using the relative trajectory and subdivides at engagement. For a 25 mm gap and initial source speed 1 m/s, the first 25 ms of a 100 ms step are free. Both masses then travel at 0.4 m/s for 75 ms.

## URDF and prescribed motion

`multibodyFromUrdf(robot)` reads a [URDF import](URDF.md) at its imported home pose, converts principal frames and axes, and retains gravity, stop bounds and fixed or floating root choice. Scalar joints outside mimic groups start at the nearest allowed value to zero. Mimic groups start at their common feasible home pose. Actuator ratings remain available on `robot.ratings`.

```ts
import { createUrdfMultibodyScene, importUrdf, stepMultibodyScene } from '@danielsimonjr/physjs';

const robot = importUrdf(documentWithRobotElement);
const scene = createUrdfMultibodyScene(robot);
const contacts = stepMultibodyScene(scene, 1 / 240);
```

The scene creates a fresh world with the imported collision geometry, a root handle and a map of link IDs to kinematic-position bodies. A fixed root remains static and is omitted from the map. Keep the scene's `root` field for self-contact filtering between the fixed base and its descendants.

For a prescribed animation, call `stepMultibody(mechanism, dt)`, then `setMultibodyTargets(world, mechanism, bodies)`, then `step(world, dt)`. You can supply a partial map of your own kinematic-position bodies. The optional `postSolve` callback from `multibodyContactFeedback(mechanism, bodies)` transfers the signed contact impulse to the mechanism for the next step. This staggered path treats the links as prescribed motion during collisions and can inject energy into light links. Use the coupled step above for finite-mass impacts and self contact.

### Rigid phases in WebAssembly

Pass `rigidStepper: createWasmStepper()` to `stepMultibodyScene`, `stepMultibodyScenes` or `stepScenarioReduced` to run eligible rigid integration and independent constraint pairs in WebAssembly. Keep the stepper and reuse it across frames. Omitting this option or passing `step` uses TypeScript. Other functions cannot supply the two phases that the solver needs to interleave rigid and reduced motion. A restored checkpoint can switch backends without changing the model.

```ts
const rigidStepper = createWasmStepper({ simd: 'auto' })
const hits = stepScenarioReduced(scene, 1 / 240, {
  rigidStepper,
  coupleRigidBodies: true,
  continuous: true,
  efforts: { input: [24] },
})
```

Use the [five-shaft scene](../../examples/reduced-network.yaml) with this call. The articulated dynamics, collision detection and coupled link impulses run in TypeScript. A scene containing only shaft mechanisms may have no eligible rigid rows. `rigidStepper.constraintPairs` counts the pairs evaluated during the call, including repeated sweeps and continuous collision trials. It resets on the next use.

The [dual press capture](../../functions/tests/fixtures/chrono-press.csv) uses two copies of the [stack](../../examples/articulation-stack.json) at X = ±1 m on a shared floor. Chrono 10.0.0 used the same prismatic joints and PSOR settings as the single stack above. During 120 steps at 120 Hz the left press changes from zero applied load to −8 and +6 N, the right to +4 and −12 N. The [test](../../functions/tests/multibody-wasm.test.ts) checks the full force and height histories. Maximum differences from Chrono were 0.0515 N for the total support, 0.0335 N for an individual press and 0.602 µm for height. PhysJS also recovered the static force balance to within 1 µN. Both WebAssembly paths executed 38,400 pair projections and matched TypeScript checkpoints byte for byte after switching at step 60. Separate swept tests recover a 120 N s impact after 7.5 ms in both dimensions.
