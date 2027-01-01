# URDF rigid-link import

`importUrdf` accepts a parsed XML document and returns a loaded 3D scenario. The [pendulum example](../../examples/arm.urdf) has a stationary base, a hinge and a box-shaped arm. Run the following code in a browser with the example available at the indicated path.

```ts
import { importUrdf, step, urdfLinkPose, serializeScenario } from '@danielsimonjr/physjs';

const response = await fetch('/examples/arm.urdf');
const doc = new DOMParser().parseFromString(await response.text(), 'application/xml');
const robot = importUrdf(doc);
for (let i = 0; i < 60; i++) step(robot.world, 1 / 120);
console.log(urdfLinkPose(robot, 'arm'));
const initialYaml = serializeScenario(robot.scenario, 'yaml');
```

XML parsing belongs to the caller. In other environments provide a compatible document with `documentElement` and element nodes implementing `nodeType`, `nodeName`, `childNodes` and `getAttribute`. Configure the parser to reject external entities. PhysJS loads no external resources.

## Coordinate and inertia conventions

- Physical link names become instance and body keys. Joint names become joint keys for simulated joints. The importer resolves a single connected tree independently of element order. Joints start at zero displacement except where a [mimic relation](#mimic-joints) sets a different home pose.
- Lengths are metres, masses are kilograms and angles are radians. The importer retains authored coordinates. Gravity defaults to MathTS standard gravity along negative Z. Override with `{ gravity: [gx, gy, gz] }`.
- Origins use XYZ translation and fixed-axis roll, pitch and yaw. Joint axes are specified in the joint frame. The default axis is local +X.
- The root is static by default. Pass `{ fixedBase: false }` for a floating base. Place either kind of base with `rootPose: { position: [x, y, z], rotation: [w, x, y, z] }`. The importer normalizes the quaternion. Each dynamic link needs positive mass and a valid positive-definite symmetric inertia tensor about its centre of mass. MathTS diagonalizes the tensor, and the importer transforms each collider and joint into the corresponding principal frame.
- Use `urdfLinkPose(robot, name)` to recover the authored frame from the current principal body pose. The returned position is in world coordinates and its rotation is a wxyz quaternion. `robot.linkFrames` holds the fixed local offsets for rendering. PhysJS derives no mass from imported collision geometry.

## Coverage

| URDF input | PhysJS representation |
| --- | --- |
| Fixed | Fixed joint for a link with inertia. Weld a massless link to its nearest physical ancestor. |
| Floating | Unconstrained six-axis joint, with collision between the connected bodies enabled |
| Planar | Two translations and rotation about the specified normal. Set `planarMode: 'pointPlane'` to constrain a point on the parent to a plane carried by the child, as in Chrono 10. |
| Revolute | Hinge with required lower and upper stops measured in continuous radians, including multiple turns |
| Continuous | Hinge with a continuous angle and no stops |
| Prismatic | Slider with required lower and upper stops |
| Mimic | Signed linear relation with an optional offset between two scalar joint coordinates |
| Mesh | Caller-supplied triangles, convex hull, decomposed solid or sphere cloud |
| Box, sphere | Native solid collider |
| Capsule extension | Native capsule aligned with the authored local Z axis |
| Cylinder | Circular cylinder by default. Set `cylinderSides` to request an inscribed polygonal hull. |

Velocity and effort ratings, when present, appear in `robot.ratings` for controllers. The passive solver enforces the position stops. Use `commandUrdfMotor` to apply these ratings to motor commands. The scenario export contains physics state and joint descriptors. Retain the separate frame, owner, motor and actuator maps for URDF-specific lookup.

The [adapter example](../../examples/adapter.urdf) welds a massless frame to a stationary base. A fixed child with no inertial element or with exactly zero mass and inertia adds its collisions to the ancestor. Use `robot.linkOwners.get(name)` to find the physical instance. `urdfLinkPose` works on either name, even after motion. A physical child of the adapter still has its own body and joint.

## Contact materials and bounds

Use `defaultContactMaterial` to choose coefficients for imported collisions and `bodyContactMaterials` to replace the default for individual physical bodies. The map keys are link names. An override replaces the whole material, with any omitted coefficients taking normal PhysJS defaults. Supplied friction and restitution use minimum mixing when both sides specify that rule. A welded link uses its physical owner's settings, even if an entry names the welded frame. These settings are saved with the resolved colliders.

```ts
import { importUrdf, urdfCollisionBounds } from '@danielsimonjr/physjs';

export function bound(doc: Document) {
  const robot = importUrdf(doc, {
    defaultContactMaterial: { friction: 0.33, restitution: 0.125 },
    bodyContactMaterials: new Map([['base', { friction: 0.62, restitution: 0.25 }]]),
  });
  return urdfCollisionBounds(robot);
}
```

`urdfCollisionBounds(robot, name?)` returns the union of current world-axis collider bounds over the robot or the selected physical body. A welded name selects all shapes on its owner. Empty geometry returns `undefined`. Bounds can be conservative after rotation.

The [regression](../../functions/tests/urdf.test.ts) adds a 2 × 4 × 1 m base box and a 0.2 m tool sphere to the adapter example. Rotate the root 90° about Z and translate it by (1, 2, 3) m. ChParserURDF 10 reports friction and restitution (0.62, 0.25) for the box and welded sphere, and (0.33, 0.125) for the tool. Its aggregate Z range is [2.8, 3.2] m. PhysJS retains [2.5, 3.5] m to enclose the entire box. Both agree on X [−1.2, 3] and Y [1, 3] m. This compares geometry and material assignment only.

## In-memory meshes

The [mesh example](../../examples/mesh.urdf) uses a [triangulated OBJ cube](../../examples/unit-box.obj). Map the exact filename to geometry you already have. The optional second argument to the resolver identifies the authored link. Resolve package URIs and any file access in the application.

```ts
import { importUrdf, parseUrdfObj, parseUrdfStl } from '@danielsimonjr/physjs';

export function assemble(doc: Document, cube: string, panel: Uint8Array) {
  return importUrdf(doc, {
    resolveMesh(filename) {
      if (filename === 'unit-box.obj') return { ...parseUrdfObj(cube), mode: 'convexHull' };
      if (filename === 'panel.stl') return parseUrdfStl(panel);
      throw new Error('Unrecognized mesh ' + filename);
    },
  });
}
```

`parseUrdfObj` accepts XYZ vertices and triangular faces, including negative relative indices. Texture coordinates, normals and groups do not affect collisions. Triangulate polygonal faces before import. `parseUrdfStl` reads ASCII or binary STL and joins exactly coincident vertices. Alternatively, supply an array of XYZ vertices and flat zero-based index triples directly.

| Mode | Collision geometry |
| --- | --- |
| `triangles` (default) | Two-sided surface with one collider per triangle |
| `convexHull` | One solid enclosing the vertices |
| `decompose` | Multiple solids for a closed mesh accepted by [decomposeMesh](DECOMPOSITION.md) |
| `points` | One sphere per vertex. The default `pointRadius` is 0.002 metres. |

By default, scale acts along mesh axes before the collision transform. An odd number of negative factors reverses the winding. The importer translates each part into the principal frame and keeps authored link inertia. JSON and YAML export include all the resolved colliders.

## Motor commands

`commandUrdfMotor(robot, name, command)` accepts the name of a revolute, continuous or prismatic joint. Submit a position command before each step, sampling a trajectory at the end of the interval. For example, the following code moves the continuous joint in [adapter.urdf](../../examples/adapter.urdf).

```ts
import { commandUrdfMotor, step, type UrdfRobot } from '@danielsimonjr/physjs';

export function turn(robot: UrdfRobot) {
  const dt = 1 / 240;
  for (let i = 1; i <= 60; i++) {
    commandUrdfMotor(robot, 'drive', {
      mode: 'position',
      target: 1.25 * i * dt,
      dt,
      maxEffort: 800,
    });
    step(robot.world, dt);
  }
  commandUrdfMotor(robot, 'drive');
}
```

| Mode | Target | Lifetime |
| --- | --- | --- |
| `position` | End-of-step metres or radians, bounded by passive stops | Converts displacement over `dt` to a velocity drive. Resample each step, including to hold still. |
| `speed` | Metres or radians per second | Persists until changed or released |
| `effort` | Newtons or newton metres | Releases the velocity drive and adds opposite loads for the next step only |

Omit the command to release the drive. This leaves any accumulated loads intact. Speed and position commands require an effort rating or a finite nonnegative `maxEffort`. The smaller of the two limits applies. The velocity rating caps requested speeds. Effort commands accumulate and ratings apply to each request individually. The function returns the limited speed or effort. A finite effort budget can prevent reaching the requested speed or position.

For selected joints, `importUrdf(doc, { chronoMotors: ['drive'] })` adopts the actuator convention of ChParserURDF 10.0.0. A positive rotational command turns the child about the negative joint axis. The prismatic motor uses the negative third vector of Chrono's joint basis, taking the cross product of the declared axis and local Y, with a fallback when parallel. With a local +Z axis this drives the child along +X. These joints omit passive stops and ignore URDF ratings. Specify `maxEffort` for speed and position commands. Use the default settings to retain the authored axes and limits.

[Native motor samples](../../functions/tests/fixtures/chrono-urdf-motors.json) use the tool below with zero initial speeds. ChParserURDF's `SetJointActuationType` and `SetMotorFunction` prescribe a ramp of slope 1.25, constant speed 1.25 or constant force or torque 4. Both PhysJS steppers use an effort cap of 800 and compare displacement and velocity at steps 1, 12 and 60. All 27 observations agree within 1e-9 per component. This comparison covers an isolated tool under a constant or ramp input. In contact or under changing loads, a capped discrete drive can depart from Chrono's prescribed motion.

## Mimic joints

In the [coupled shafts example](../../examples/mimic.urdf), the follower starts at 0.375 rad. Turning the driver by 0.1 rad moves the follower to 0.175 rad. Either shaft can supply effort and the other shaft's inertia resists that motion.

```xml
<mimic joint="driver" multiplier="-2" offset="0.375"/>
```

```ts
import {
  commandUrdfMotor, getJointCoordinate, getJointReaction, importUrdf, step
} from '@danielsimonjr/physjs';

const xml = await (await fetch('/examples/mimic.urdf')).text();
const robot = importUrdf(new DOMParser().parseFromString(xml, 'application/xml'));
const { world, joints } = robot;
const follower = joints.get('follower')!;
commandUrdfMotor(robot, 'driver', { mode: 'effort', target: 5 });
step(world, 1 / 240);
console.log(getJointCoordinate(world, follower));
console.log(getJointReaction(world, follower, 'mimic').torque[2]); // about −2.143 N m
```

For multiplier k and offset b, follower displacement is k times source displacement plus b. The defaults are 1 and 0. Negative k reverses travel. Zero k fixes the follower at b. Each coordinate uses its own units of radians or metres, so a slider following a hinge has k in metres per radian. Offsets are in follower units. Revolute, continuous and prismatic joints can be sources or followers. Transmission commands still refer to the commanded joint's own coordinate.

For a robot with mimic joints, `robot.mimics` maps each follower name to the source joint name, multiplier and offset. Forward references, multiple followers and chains are supported. PhysJS propagates the followers' travel intervals back to the independent source, picks the feasible source value nearest zero and then positions all descendants, including welded and collision geometry. Invalid numbers, cycles, missing or nonscalar sources, duplicate mimic elements and incompatible limits fail at import. Both joints must use authored axes. Selecting either with `chronoMotors` raises an error.

PhysJS enforces the relation as a passive bilateral constraint during the same sweeps as stops, motors and contacts. A reaction λ on the follower produces −kλ on the source, conserving power at compatible velocities. The rigid solver includes both bodies of each joint, combining Jacobian terms at any shared body. Use `getJointReaction(world, handle, 'mimic')` for the net coupling force or torque on a joint. The total reaction also includes this contribution. A long chain, competing drives or large inertia ratios can require additional sweeps. Positional recovery uses `solver.jointBaumgarte`. Keep each hinge increment below π radians per substep for unambiguous turn counting.

[Named scenarios](SCENARIOS.md) retain the coupling and initial pose in JSON and YAML. Checkpoints retain current winding, motor settings and reactions. Removing a source releases the follower while leaving its physical joint intact. Disabling a participating body suspends a nonzero coupling until re-enabled. The [reduced-coordinate solver](MULTIBODY.md#scalar-mimic-constraints) also enforces the relation in contact and inverse kinematics. The default is an ideal coupling without clearance, losses or compliance.

### Optional backlash

Use `mimicBacklash` to give a follower free travel around its nominal position. This is a PhysJS import option. Keep the standard URDF mimic element unchanged.

```ts
import { importUrdf, type UrdfNode } from '@danielsimonjr/physjs';

export function withClearance(doc: { documentElement: UrdfNode }) {
  return importUrdf(doc, { mimicBacklash: new Map([['follower', 0.01]]) });
}
```

The map key is the follower **joint** name. Its finite nonnegative value h gives the half-width in follower units. For [mimic.urdf](../../examples/mimic.urdf), 0.01 leaves 0.02 rad of total lost motion at the follower. Write `backlash: 0.01` inside a named scenario or reduced link's `mimic` descriptor for the same behavior. Zero or omission retains the exact coupling.

Let e be the follower position minus k times the source position minus b. With clearance, the solver bounds e to [−h, h]. A lower stop can push the follower in the positive direction and an upper stop in the negative direction. Neither pulls the shafts back to the centre. Inside this interval a stationary follower can remain still while the source reverses, until the other flank engages. A zero multiplier makes the two stops fixed around b. The importer includes this slack in its search for a feasible initial pose. At either flank, the source still receives −k times the signed follower reaction.

The stop is rigid and inelastic with no tooth geometry, compliance or separate rotor inertia. A discrete step limits relative speed before it would cross the boundary, so take smaller substeps to resolve engagement timing. Reduced scenes also offer [acceleration-aware stepping](MULTIBODY.md#scalar-mimic-constraints). JSON and YAML scenarios retain the half-width. Checkpoint replay resumes at the current positions and speeds with no separate engagement flag.

An independent [Chrono clearance capture](../../functions/tests/fixtures/chrono-urdf-clearance.csv) uses a `ChLinkLockPrismatic` between free 2 and 3 kg bodies with relative Z limits ±0.025 m. Both start at the origin with gravity off. Set the source speed to +1 m/s and the follower speed to zero, then set the source to −1.6 m/s immediately before step 21. Chrono 10.0.0 `ChSystemNSC` uses PSOR at 240 Hz, relaxation 1, tolerance 1e−13 and up to 300 iterations. The follower receives +1.2 N s at step 7 and −2.4 N s at step 27, measured by mass times its velocity change. Both rigid steppers and the reduced solver with k = 1, b = 0 agreed within 1.25e−14 per position, speed and impulse over all 40 steps. This compares one physical clearance joint. It makes no assumption about parser support.

### Independent checks

urdfdom 6.0.1 parsed the example as `driver`, −2, 0.375. Omitting both numeric attributes gave `driver`, 1, 0. For the independent dynamics check, the [recorded measurements](../../functions/tests/fixtures/chrono-mimic.json) use Chrono 10.0.0 with `ChSystemSMC`, the sparse QR solver, two `ChShaft` inertias of 2 and 3, and a `ChShaftsGear` constraint. The shaft coordinates start at 0 and 0.375 with zero speeds. Set the ratio to −2, 0.5 or 1. Apply +5 to the source for 30 steps and then −4 to the follower for 30 steps at 240 Hz. Only one shaft receives an applied load at a time. Sample each shaft's position, speed and constraint reaction at steps 1, 30 and 60.

Maximum absolute differences in the [tests](../../functions/tests/urdf-mimic.test.ts) across all samples, including equivalent prismatic cases, were as follows.

| Solver | Displacement | Speed | Coupling effort |
| --- | ---: | ---: | ---: |
| Rigid TypeScript and WASM | 4.52e−16 | 9.37e−15 | 2.66e−12 |
| Reduced | 3.34e−16 | 4.13e−15 | 6.49e−12 |

The shaft comparison checks projected inertia and load transfer for isolated axes. It uses an explicit Chrono gear and does not establish automatic mimic support in ChParserURDF. Tests also cover a serial hinge with a shared moving body, four moving bodies on workers and an elastic impact on a slider coupled to a shaft.

## Single-actuator transmissions

A [reversing gearbox](../../examples/gearbox.urdf) connects one actuator to a revolute joint using ROS Control's `transmission_interface/SimpleTransmission`. The same mapping works for continuous and prismatic joints. For transmission elements a DOM adapter must supply `textContent` on leaf elements. The reduction is required, finite and nonzero. The optional joint offset defaults to zero. The importer rejects duplicate transmission names or actuators and a second drive for the same joint. A transmission uses authored URDF axes and cannot share its joint with `chronoMotors`.

```ts
import {
  commandUrdfActuator, getUrdfActuatorCoordinate, importUrdf, step
} from '@danielsimonjr/physjs';

const text = await (await fetch('/examples/gearbox.urdf')).text();
const robot = importUrdf(new DOMParser().parseFromString(text, 'application/xml'));
commandUrdfActuator(robot, 'drive', { mode: 'position', target: 1.25, dt: 0.25 });
step(robot.world, 0.25);
console.log(getUrdfActuatorCoordinate(robot, 'drive')); // position 1.25, speed -1
commandUrdfActuator(robot, 'drive'); // release
```

For signed reduction n, joint position equals actuator position divided by n plus offset. Divide actuator speed by n and multiply actuator effort by n. This preserves instantaneous power. Effort caps use the absolute reduction. The robot's joint ratings and position stops still apply. `commandUrdfActuator` accepts the same commands as `commandUrdfMotor`, expressed entirely in actuator units. It returns the limited actuator speed or effort. Position requests set a speed for the given interval. Release or update the motor before the next interval.

`robot.transmissions` maps actuator names to bindings. Hardware interface names are metadata. The mapping adds no rotor inertia, backlash, compliance or loss. It is separate from mechanical gear constraints. A serialized rigid scenario retains the physical joint and omits the XML bindings. Retain the bindings separately for controller use. `transmissionToJoint` and `transmissionToActuator` accept a plain `{ reduction, offset }` object and a `{ position, speed, effort }` state.

The [tests](../../functions/tests/urdf.test.ts) use the [ROS Control 0.20.0 C++ implementation](https://github.com/ros-controls/ros_control/blob/0.20.0/transmission_interface/include/transmission_interface/simple_transmission.h) and the [loader convention](https://github.com/ros-controls/ros_control/blob/0.20.0/transmission_interface/src/simple_transmission_loader.cpp). For each reduction 2.5, −4 and 0.2, set the joint offset to 0.375. Transform actuator (1.25, 1.875, −3.25) to joint space and separately transform joint (0.55, −0.75, 1.5) to actuator space. All 18 components match the double-precision samples. Both rigid steppers also exercise speed limits, position tracking and the effort cap on a slider and a hinge. These measurements cover ROS transmission semantics independently of the Chrono motor comparisons below.

## Two-actuator transmissions

The [paired drive](../../examples/differential.urdf) uses ROS Control's `transmission_interface/DifferentialTransmission`. Use `transmission_interface/FourBarLinkageTransmission` for the second supported pairing. Supply exactly two actuator and two joint elements with child `role` values `actuator1`, `actuator2`, `joint1` and `joint2`. Role numbers determine array order regardless of XML order. Each actuator needs a signed nonzero `mechanicalReduction`. Each joint can supply its own signed nonzero `mechanicalReduction` (default 1) and `offset` (default 0). A name cannot appear in two transmissions as a joint or in two as an actuator. The same scalar joint and authored axis rules apply as for a single actuator.

```ts
import {
  commandUrdfTransmission, getUrdfTransmissionState, importUrdf, step
} from '@danielsimonjr/physjs';

const xml = await (await fetch('/examples/differential.urdf')).text();
const robot = importUrdf(new DOMParser().parseFromString(xml, 'application/xml'));
const requested = commandUrdfTransmission(robot, 'pair', {
  mode: 'speed', target: [1.5, -0.5], maxJointEffort: [20, 30],
});
step(robot.world, 1 / 240);
const { joints, actuators } = getUrdfTransmissionState(robot, 'pair');
console.log(requested, actuators, joints);
commandUrdfTransmission(robot, 'pair');
```

Read the resolved binding from `robot.coupledTransmissions?.get('pair')`. Both directions of `coupledTransmissionToJoints` and `coupledTransmissionToActuators` use pairs of `{ position, speed, effort }` states. Given actuator reductions a and b, joint reductions u and v, joint positions x and y **after subtracting joint offsets**, and actuator efforts A and B, the relations are as follows.

| Family | Actuator positions | Physical joint efforts |
| --- | --- | --- |
| Differential | a(ux + vy), b(ux − vy) | u(aA + bB), v(aA − bB) |
| Four-bar | aux, b(x + vy) | auA + bB, bvB |

Speeds follow the same linear map without offsets. Physical efforts use the transpose of that map, conserving instantaneous power in either direction. Both conversion functions accept a third argument `'ros'` to reproduce ROS Control 0.20.0 effort conversions. For a four-bar the ROS joint efforts are auA and v(bB − auA). In native sample 0 for that family the actuator power is 23.3203125 W and those efforts give 106.283854 W at the joints. Live commands always use the power-preserving convention. `coupledTransmissionSensors(binding, absolutePosition, torqueSensor)` reproduces the native sensor mappings, including the ROS effort convention. Adding `<ignoreTransmissionAbsoluteEncoder/>` to both differential joint elements swaps absolute channels and bypasses their reduction and offset.

- Supply a complete pair of actuator targets to `commandUrdfTransmission`. Single-actuator commands cannot control half a pair. `getUrdfActuatorCoordinate` accepts either actuator name for readout.
- Speed and position commands use the same lifetime and per-joint velocity, effort and travel limits as `commandUrdfMotor`. Position needs `dt`. Pass `maxJointEffort` for explicit per-joint caps, required if the URDF lacks ratings. The return value gives the resulting speed requests in actuator coordinates. Actual speeds depend on loads and effort limits.
- Effort commands accept optional actuator caps `maxEffort` and optional joint caps `maxJointEffort`. Both torques scale by the same fraction until all caps and joint ratings are respected. The returned pair gives the accepted actuator efforts. Each call releases both velocity drives and adds loads for one step. Omit the command to release both drives without clearing accumulated loads.
- `getUrdfTransmissionState` reports the last solved velocity motor reactions. Pass an optional pair of measured joint efforts as the third argument to reflect one-shot loads or external sensors into actuator space. Checkpoints preserve the joint motors, accumulated loads and reactions. Keep XML bindings alongside serialized scenarios.

These mappings have no independent rotor states. They do not simulate a geometric four-bar linkage or constrain actuator effort simultaneously during closed-loop speed control. Use mechanical constraints for additional shaft inertias or physical linkage closure.

### Independent checks

The [paired tests](../../functions/tests/urdf-paired.test.ts) reproduce all 240 output components in [15 ROS Control 0.20.0 samples](../../functions/tests/fixtures/ros-control-paired.csv) from the native [differential](https://github.com/ros-controls/ros_control/blob/0.20.0/transmission_interface/include/transmission_interface/differential_transmission.h) and [four-bar](https://github.com/ros-controls/ros_control/blob/0.20.0/transmission_interface/include/transmission_interface/four_bar_linkage_transmission.h) classes, including absolute encoder bypass. The differential uses the example values. The four-bar uses actuator reductions (4, −2), joint reductions (−1.5, 0.5) and offsets (−0.3, 0.1).

The [motion samples](../../functions/tests/fixtures/chrono-urdf-paired.csv) use two independent Chrono 10.0.0 `ChShaft` inertias of 2 and 3 kg m² with zero initial positions and speeds, `ChSystemSMC`, sparse QR and implicit Euler at 240 Hz. To obtain physical joint efforts, set each joint speed in turn to 1 rad/s with the other at rest and take the dot product of native ROS actuator velocities and commanded torques. Apply (1.5, −0.5) N m to the actuators for 40 steps, then (−0.75, 1.25) N m for 40 steps. Set actuator torques to zero and apply (3, −2) N m directly to the shafts for the last 40 steps. Across both families at the start and end of each interval, both rigid steppers differed by at most 8.89e−16 per component. The experiment checks conversion and isolated joint dynamics independently of XML loading. ChParserURDF does not supply these mappings.

## General transmission networks

Use `createTransmissionNetwork` when a drive has more than two joints, or more actuators than joints. Each row of `matrix` gives one actuator: `a = R (q − offsets)`. The matrix needs at least as many rows as columns and full column rank. The rank test scales each column first, so joints in metres and radians can be mixed.

- `transmissionNetworkToJoints` and `transmissionNetworkToActuators` convert states. Joint effort is `Rᵀ` times actuator effort. This conserves power when a joint motion can produce the actuator speeds. With more actuators than joints, other positions and speeds are projected to the least-squares joint motion, and the power then differs.
- With more actuators than joints, the joint-to-actuator effort map has the smallest norm. Add `nullspaceEffort` for tendon pre-tension. Only the part that applies no joint load is used.
- `composeTransmissionNetworks` joins stages by port name.
- `commandUrdfTransmissionNetwork` commands all joints of the network together. It returns actuator efforts in effort mode and actuator speeds in the other modes. One common factor limits all efforts. Speed and position limits apply to each joint separately.
- Speed and position targets that do not agree give the least-squares joint motion.
- A joint listed in `chronoMotors` is rejected because its motor axis differs from the URDF axis.

The [network tests](../../functions/tests/urdf-transmission-network.test.ts) cover these conversions and commands.

## Reference checks

[Native measurements](../../functions/tests/fixtures/chrono-urdf.json) use [ChParserURDF 10.0.0](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono_parsers/ChParserURDF.cpp) with urdfdom 6.0.1 and ChSystemNSC. Gravity and sleeping were disabled. A 2 kg tool with unit principal moments starts 1 m along local X, with velocity (1, −2, 3) m/s and spin of 1 rad/s about world Z or X. Tests cover the six joint types and an extra continuous joint on a welded adapter. The joint axis is local Z. Slider and hinge stops are −4.5 and 5.

The [tests](../../functions/tests/urdf.test.ts) compare body and joint counts, positions, velocities, spin and link poses at steps 0, 1 and 60 at 240 Hz. Both steppers agree within 1e-9 per component except for the tilted point-plane case at step 60. There the maximum deviations are 0.043 mm in position, 0.074 mm/s in velocity, 0.000086 rad/s in spin and 0.000014 in quaternion components. A separate test checks the default planar rotation lock. The reduced-coordinate importer accepts fixed, prismatic and hinge joints with a fixed or floating base. Planar and floating joint elements currently require the rigid world.

With the example mesh, Chrono's local collision bounds run from (3, 5, 6) to (4, 6, 7) for both triangles and hulls. Its eight point spheres span −0.002 to 1.002 on each axis. Set `meshPlacement: 'chrono10'` to omit collision mesh scaling and skip the collision origin for point clouds, reproducing these placements. This comparison checks bounds only. Chrono's triangle mesh contact margin, contact manifolds and solver are distinct.

XML visual elements and their rendering materials are ignored. Joint dynamics, other transmission families and simulator-specific extensions raise errors. The importer does not expand Xacro or load a controller.
