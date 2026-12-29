# Reduced-coordinate multibodies

A multibody represents a branched rigid mechanism with a fixed or freely moving base. Joints share one generalized position and speed each. The [articulation example](../../examples/articulation.json) drives a turntable, pivot and extension carrying a rigid tool.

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
- Set initial `coordinate` and `speed` in radians and rad/s, or metres and m/s. Both default to zero. The initial coordinate must satisfy any `limits` pair [lower, upper]. Equal limits lock the coordinate. Angular coordinates are unwrapped.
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

## Motion and loads

`forwardKinematics(model, accelerations?)` returns world COM poses, linear and angular velocities and accelerations, joint origins and axes in link order. Joint accelerations default to zero, retaining all velocity-dependent terms. `multibodyJacobian(model, id, point?)` returns the six world velocity rows of a point on the chosen link, linear first. Supply a world point or omit it for the link COM.

`multibodyGeneralizedForce(model, id, force, point?, torque?)` returns the joint efforts Jᵀ [force, torque]. The point defaults to the COM and the optional torque is a free couple. `applyMultibodyImpulse` takes equivalent impulse arguments, changes the coupled velocities immediately and leaves positions unchanged. Stops and drives act during the next step.

`inverseDynamics(model, accelerations)` computes H a + b by recursively propagating each subtree's Newton–Euler wrench. The bias b includes gravity, Coriolis, centrifugal and gyroscopic terms. `multibodyMassMatrix(model)` assembles H from the COM Jacobians and world inertias. `forwardDynamics(model, efforts)` solves H a = efforts − b using MathTS Cholesky factorization. Both dynamics queries exclude drive and stop efforts.

`multibodyEnergy(model)` reports kinetic energy, gravitational potential energy relative to the world origin, and their sum, in joules. This excludes work supplied by actuators and external loads.

## Inverse kinematics

`inverseKinematics(model, targets, options?)` finds a configuration using damped least squares and joint bounds. It starts at the current pose and leaves the model unchanged. Each target names a link by `id` and requests a world `position`, world quaternion `rotation` or both. An optional `offset` expresses a point relative to the COM in principal axes. Positive `positionWeight` and `rotationWeight` scale the squared residuals. They default to one.

```ts
import { inverseKinematics, setMultibodyDrive } from '@danielsimonjr/physjs';

const fit = inverseKinematics(model, [{ id: 'tool', position: [1.2, 1, -0.4] }]);
if (fit.converged) {
  for (const link of model.links) {
    if (link.drive) {
      setMultibodyDrive(model, link.id, { ...link.drive, target: fit.position[link.qIndex]! });
    }
  }
}
```

The solver uses the shortest quaternion error and a backtracking line search. It checks weak directions when the first derivative vanishes near a straight elbow. This local method can stall at a local minimum. Inspect `converged`, `iterations`, `positionError` (metres) and `rotationError` (radians) before using the returned `position`. The two errors are maxima across targets. Defaults are `maxIterations: 64`, `tolerance: 1e-6` for both errors, `damping: 1e-3` and `maxStep: 0.35` per coordinate per iteration. Set `lockBase: true` to hold a floating root fixed during fitting. The result enforces position stops only. It does not plan a collision-free path or check actuator capacity.

## Time stepping and control

`stepMultibody(model, dt, efforts?, substeps?)` advances by dt seconds and holds the supplied generalized efforts constant across the substeps. The defaults are zero effort and one substep. It updates velocity before position, using a quaternion exponential for the floating base. The state and clock are committed after all substeps succeed.

A movable link may specify `drive` with `target`, optional `speed`, nonnegative `stiffness`, `damping` and `maxEffort` in N or N m. At least one of stiffness and damping must be positive. A drive requests stiffness × (target − coordinate) + damping × (speed − velocity), evaluated at the end of the substep and clipped to ±maxEffort. For speed control, set stiffness to zero. Use `setMultibodyDrive(model, id, drive)` to update a controller and omit the last argument to switch it off.

Each substep solves all drive and stop impulses together through the relevant columns of H⁻¹. An active-set solve enforces motor bounds and unilateral stops. It limits velocity so that no coordinate passes a stop during the substep. Read `model.motorEffort` for mean actuator efforts and `model.limitImpulse` for total signed stop impulses over the most recent step. Reduce dt or use more substeps to check convergence. Dense solves suit small mechanisms and can become expensive for long chains. Closed loops and spherical joints are outside this tree formulation.

## URDF and contact

`multibodyFromUrdf(robot)` reads a [URDF import](URDF.md) at its authored zero pose, converts principal frames and axes, and retains gravity, stop bounds and fixed or floating root choice. Initial coordinates are clamped to the nearest allowed value if zero lies outside the limits. Actuator ratings remain available on `robot.ratings`.

```ts
import {
  createUrdfMultibodyScene,
  importUrdf,
  multibodyContactFeedback,
  setMultibodyTargets,
  step,
} from '@danielsimonjr/physjs';

const robot = importUrdf(documentWithRobotElement);
const { world, multibody, bodies } = createUrdfMultibodyScene(robot);
const postSolve = multibodyContactFeedback(multibody, bodies);
const dt = 1 / 240;
stepMultibody(multibody, dt);
setMultibodyTargets(world, multibody, bodies);
step(world, dt, { postSolve });
```

The scene creates a fresh world with the imported collision geometry, a root handle and a map of link IDs to kinematic-position bodies. A fixed root remains static and is omitted from the map. You can provide a partial map for your own 3D world or an XY mechanism in a 2D world. Queue targets before each rigid-world step.

The optional post-solve callback returns the signed contact impulse, including friction, to the mechanism for the next step. This is staggered coupling. The contact solver treats the proxies as prescribed motion, so it cannot account for the mechanism's finite effective mass during impact. Light links and large steps can gain spurious energy. Omit feedback for purely prescribed motion. Continuous joint-space contact, simultaneous contact and joint impulse solves, and collisions between prescribed links are unsupported.
