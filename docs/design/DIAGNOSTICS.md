# Recording, replay and diagnostics

A recording stores full local [world snapshots](../../functions/src/world/snapshot.ts). Each frame includes the simulation clock, bodies and handle generations, colliders, joints, pending loads, kinematic targets, contact caches, sleep state and event queue. Replaying a frame restores that state into the supplied world. No physics step runs during playback.

```ts
import {
  addBody, createRecording, createWorld, debugDraw, recordStep,
  replay, seekFrame, seekTime, worldCounters,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
addBody(world, { type: 'dynamic', position: [0, 5, 0], mass: 1 });
const history = createRecording(world, 240);
for (let i = 0; i < 120; i++) recordStep(world, history, 1 / 120);

seekFrame(world, history, 60);
console.log(worldCounters(world));
seekTime(world, history, 0.75);
replay(world, history, (state, frame) => {
  debugDraw(state, {
    body(handle, _type, position) {
      console.log(frame.index, handle, position);
    },
  });
}, 120, 0);
```

## Frame semantics

- `createRecording(world, capacity)` captures frame zero immediately. Capacity defaults to 600 frames, including that first sample. Storage scales with the sum of snapshot sizes. Use a short history or capture fewer samples for large simulations.
- `recordFrame(world, history)` saves the current state. `recordStep(world, history, dt, advance)` advances and then saves. Its default backend is `step`. A custom backend can call the WASM stepper, continuous collision detection or an application-specific wrapper.
- When capacity is reached the oldest frame drops out. Surviving frames keep their original indices. Indices count samples, which can differ from world step numbers.
- `seekFrame` takes an absolute frame index. `seekTime` takes world time in seconds and selects the last sample at or before that time. It performs no interpolation. Requests outside the retained interval throw. Times are binary64 values, so use a frame index to identify an exact sample.
- `replay` calls the visitor synchronously in either direction including both endpoints. It defaults to the full retained range, oldest first. The supplied world ends at the final frame. To preserve an active simulation, replay into a separate world with the same dimensions and integrator.
- Recording requires nondecreasing world time and step count. Start a new recording to branch from an earlier state. A restored world owns new data arrays and maps, so reacquire references after a seek.

Use only trusted, compatible local snapshots. Both `restore` and `restoreScenario` accept a Node `Buffer` or a `Uint8Array` view at any byte offset. After a successful restore you may reuse that input storage. Treat the frame list and its buffers as read-only. Application objects, external callbacks, random sources and external subsystem state must be captured separately by the caller.

## Diagnostics

`worldCounters(world)` reports time, steps, live and dynamic bodies, body capacity, sleepers, collider and joint counts, enabled collider and sensor counts, touching and sensor pair counts, cached contact points and queued events. Pair and cache counts reflect the last completed detection and solve. Sensor counts include disabled sensors.

`debugDraw(world, callbacks)` accepts any subset of the following callbacks.

| Callback | Arguments |
| --- | --- |
| `body` | Handle, body type, position, rotation, sleeping flag |
| `shape` | Enabled collider handle, copied local shape, composed world position and rotation, sensor flag |
| `line` | Collider handle and two world-space wireframe endpoints |
| `aabb` | Collider handle and world-space axis-aligned bounds |
| `joint` | Joint handle and two world-space anchors |
| `contact` | Current geometric contact manifold, including sensor overlaps |

World vectors use xyz and rotations use wxyz, even for planar worlds. Curves are approximated for wireframe display. Hull lines include triangulation edges. Planar broadphase bounds include the solver's embedding along z. Requesting contacts runs collision detection on a temporary sweep order without draining events or changing the world's checksum. This reports geometric overlap before application-specific filtering. Avoid changing the world from drawing callbacks.

### Packed line buffers

Use `debugRender` to pass a complete frame to a renderer, a worker or a file writer. It returns independent `Float32Array` buffers and leaves simulation time, state and events unchanged.

```ts
import { debugRender, QueryFilterFlags } from '@danielsimonjr/physjs';

const { vertices, colors } = debugRender(world, {
  flags: QueryFilterFlags.EXCLUDE_SENSORS,
});
const segmentCount = vertices.length / (2 * world.dims);
```

Two consecutive vertices form a line segment. A vertex has XY or XYZ coordinates in metres and four corresponding RGBA values with alpha 1. By default (`DebugRenderMode.DEFAULT`), the frame starts with half-metre body axes at the centre of mass (`RIGID_BODY_AXES`), followed by collider outlines (`COLLIDER_SHAPES`) and three lines per joint (`JOINTS`) from the authored origin through the two anchors to the other origin. Pass `mode` with `DebugRenderMode` bitmask flags to toggle individual layers or add world bounding boxes (`COLLIDER_AABBS`, skipping unbounded half-spaces) and contact normals/penetrations (`CONTACTS`). Sleeping objects appear dimmer and disabled ones appear grey.

The filter accepts the same flags, groups, body types, exclusions and predicate as [scene queries](QUERY_INDEX.md). It evaluates each eligible collider once. Use a pure predicate. A rejected shape hides its own outline, its body's axes and any joint attached to that body. Other accepted shapes remain visible. Bodies with no colliders retain their axes unless explicitly excluded by handle.

The [comparison tests](../../functions/tests/debug-render.test.ts) use [83 Rapier 0.21.0 frames](../../functions/tests/fixtures/rapier-debug.json) with all 32 masks in each dimension, mixed sensors, a rope, sleep and disabled states. They check 695 planar and 1,865 spatial segments in order. The peak coordinate difference was 1.41 µm and the largest colour difference was 1.05 × 10⁻⁷. Disabling a collider wakes its body in PhysJS. The control restores the body's sleep state before comparing colours. Both hosts use the same centres of mass.

The packed renderer uses twenty samples per circle. A planar disc includes a direction tick. The planar capsule follows Rapier's direct connection of the sampled cap endpoints. The callback renderer keeps its own outlines. Shapes outside the tested primitives, including general rounded hulls, can have different triangulation or edge ordering. These buffers describe a rigid world and its proxies. For individual contacts use `debugDraw`.

## Box command recordings

`inspectBoxRecording(bytes)` reads the header and counts framed commands and steps. `decodeBoxSnapshot(bytes)` reconstructs the initial world from a supported recording. `replayBoxRecording(bytes, options)` reconstructs it and runs the commands. These functions accept a Uint8Array (including a Node Buffer) or ArrayBuffer containing the complete recording. Use trusted local recordings only. A large file can request significant amounts of computation and memory.

```ts
import { readFileSync } from 'node:fs';
import { decodeBoxSnapshot, getPosition, replayBoxRecording, seekFrame } from '@danielsimonjr/physjs';

const bytes = readFileSync('functions/tests/fixtures/populated.b3rec');
const initial = decodeBoxSnapshot(bytes);
const ball = initial.bodies.get(8590000130n)!;
console.log(initial.config.stepIndex, getPosition(initial.world, ball));

const { world, history } = replayBoxRecording(bytes, { capacity: 6 });
seekFrame(world, history, 3);
console.log(world.time, getPosition(world, ball));
```

### Collision-only frames

A recorded Box2D or Box3D `World_Step(0, count)` refreshes contacts and sensors once. A teleport, filter edit or disabled body can produce an entry or exit while paused. Replay saves a new history frame and leaves `world.time` and `world.steps` unchanged. Use the frame index when seeking or resuming. The `advance` callback runs only on positive durations. Both direct PhysJS steppers still require a positive time step. Recording playback rejects negative or nonfinite durations and substep counts outside 1–1024.

The refresh preserves pending loads and skips sweeps, motion, sleep timers and velocity solving. With `constraintOrder: 'box'`, surviving contacts keep their cached impulses and graph slots. Separating and then bringing the same two shapes back together starts a cold contact. `contactImpulseHistory` contains no new samples during a pause, even though a native manifold can still show the last solved impulse. With `reportJointReactions: true`, the native force readback uses zero inverse duration on these frames.

The [regression tests](../../functions/tests/box-refresh.test.ts) replay Box2D 3.2.0 and Box3D 0.1.0 recordings from both construction and populated images. They use [directed sensor callbacks](#directional-sensor-filters) and restore a paused frame across the TypeScript and WASM backends. The four streams match 54 filter calls, 68 visitor lists, 39 sensor transitions and 22 solid contact transitions. A distance link reports −12 N and +9 N on the two 15 ms frames. In the separate [planar](../../functions/tests/fixtures/refresh-cache-b2.csv) and [spatial](../../functions/tests/fixtures/refresh-cache-b3.csv) controls the paused cache retains 0.06 N·s, clears on separation and later retains 0.09 N·s. The total normal impulse difference on solved frames is below 0.000001 N·s.

The sensor controls reject a single Box2D chain edge and a whole Box3D visitor mesh before child tests. Box3D 0.1.0 provides no convex proxy for a visiting mesh. PhysJS tests individual children when the callback accepts a nonconvex visitor. The controls cover a single worker without sweeps or sleeping.

### Embedded initial worlds

| Recording | Embedded image | Layout hash | Body, simulation, state and shape sizes in bytes |
| --- | --- | --- | --- |
| Box2D 3.13 | BNS2 version 13 | `0x8ed8d0ce` | 104, 96, 32, 280 |
| Box3D 2.2 | BNS3 version 1 | `0x8d583da6` | 144, 220, 56, 240 |

These layouts were measured on 64-bit, little-endian, single-precision builds with metres as the length unit. Both formats store raw structures. The reader checks the recording and image versions, pointer width, layout hash, precision, nested array bounds and exact image length. It checks sparse IDs, free slots, solver indices and body ownership of each shape. The initial state-hash command supplies the world slot used in native IDs. Box3D may also require geometry from the recording's trailing registry. A bare image lacks these parts.

- The imported world starts at time and step zero. `config.stepIndex` gives the native step counter as a bigint. Gravity, sleep and warm start switches, restitution and hit thresholds, contact recycling and continuous motion settings carry over. Bullet bodies use PhysJS sweeps when continuous motion is enabled. `config` also reports native speed caps, contact tuning, restitution iterations and propagation in 2D and speculative contacts in 3D. Pass the decoded image to `replayBoxCommands` to apply these settings to the recorded steps.
- Static, velocity-controlled kinematic and awake or sleeping dynamic bodies retain their poses, velocities, [axis locks](#body-type-changes-and-motion-locks), damping and gravity scale. Dynamic bodies also retain mass, principal moments, bullet flags, pending force and torque, sleep policy and timer. The native sleep threshold supplies both PhysJS speed thresholds. A fully locked native body with zero rotational inertia keeps its locks and uses geometric moments for a later unlock.
- Initial geometry supports the shapes below, including owned Box2D chains. This includes shape filters, sensors, material coefficients and per-face mesh and height field materials. Geometry and broadphase structures are rebuilt. The importer restores [active pairs and contact impulses](#contacts-and-sensors-in-the-initial-image). PhysJS rebuilds clipping geometry and island topology. Prior event queues and host callbacks are discarded.
- [Disabled bodies](#disabled-bodies-in-box-recordings) keep their type, geometry and joint bindings. Use [ordered island sleep](#ordered-island-sleep-and-body-events) for sleeping kinematic bodies. Locks on non-dynamic bodies are rejected. Dynamic bodies accept non-negative mass and either positive principal moments about the mass centre or an all-zero tensor. See [deferred mass](#deferred-mass-and-zero-inverse-response) for the zero cases. The importer retains the authored body origin separately and diagonalizes symmetric Box3D inertia tensors. See [mass frames](#body-origins-and-mass-frames) for positions and replay history.

The [2D](../../functions/tests/fixtures/populated.b2rec) and [3D](../../functions/tests/fixtures/populated.b3rec) recordings start after a 10 ms native step in the second world slot. They include six live bodies, recycled IDs, deleted slots, a sleeping body, a moving sensor, a locked bullet and a ball touching a static capsule. The tracked ball is in free flight. Its radius is 0.5 m, density 2, gravity scale 0.5 and initial spin 0.75 rad/s around Z in 2D or X in 3D. Gravity is −3 m/s² along Y. Before recording, the generator applies force (2.5, −0.5) N and torque 0.25 N m along the spin axis. It then runs five 20 ms frames with two substeps each. Frames 2–5 respectively raise friction, apply a +X impulse of 1 N s, remove the sensor shape and destroy the bullet body.

[Sample rows](../../functions/tests/fixtures/populated.json) include the initial state and each completed frame. Columns give position, angle or wxyz quaternion, linear and angular velocity, mass and principal moments. [Both steppers](../../functions/tests/box-snapshot.test.ts) produced identical PhysJS checksums. The largest absolute component differences from native samples for the tracked ball were as follows.

| Quantity | Box2D | Box3D |
| --- | ---: | ---: |
| Position | 0.239 μm | 0.202 μm |
| Angle or quaternion component | 1.54 × 10⁻⁶ rad | 1.53 × 10⁻⁷ |
| Linear velocity | 9.04 × 10⁻⁸ m/s | 1.03 × 10⁻⁷ m/s |
| Angular velocity | 1.65 × 10⁻⁸ rad/s | 6.07 × 10⁻⁸ rad/s |

These measurements cover the free-flight ball. They do not measure the effect of rebuilding contacts on stacks or bouncing bodies.

### Contacts and sensors in the initial image

`decodeBoxSnapshot` restores active solid pairs and the current sensor visitor buffer. A visitor must still have the same shape slot and generation. An ongoing overlap therefore continues across the first recorded step. Leaving it produces an end event even if no corresponding start occurred during playback. The ordinary PhysJS queue and the subscribed `pairEvents` stream both use that starting state. Clearing warm starting preserves the pair history.

The importer resolves awake and sleeping contact records, reconstructs local anchors using the saved rotations and converts impulses to PhysJS collider order. With warm starting enabled, `world.solver.cache` includes per-point normal and sliding impulses. Box3D stores friction at the manifold centre. PhysJS divides it equally across retained mesh points to recover the same moment, and in proportion to normal load on convex pairs. Points with a positive normal load and a known substep length store their load-weighted shares of rolling and twist impulses. These angular entries include the native substep length recovered as `1 / config.inverseSubstep`. Actual reuse depends on the active solver's friction and angular resistance laws.

Box3D compound child indices and per-point triangle IDs select the collider pair for each impulse. Height fields preserve native triangle numbering across holes. The importer checks these references on every manifold, including secondary manifolds on a single native contact. For a shape expanded into multiple colliders, overlap events still follow geometric contact on each part. At the next solve only matched points reuse their loads. A speculative native contact with a positive gap can end at the first PhysJS detection. Changes to an overlap between the previous native detection and the snapshot can also affect the first transition.

The [Box2D](../../functions/tests/fixtures/touching.b2rec) and [Box3D](../../functions/tests/fixtures/touching.b3rec) captures start after two 10 ms steps under −10 m/s² gravity along X. A radius 0.5 m ball of density 2 moves along a wall inside a sensor, with friction 0.7 and rolling resistance 0.05. A second ball sleeps against a fixed ball. The [native samples](../../functions/tests/fixtures/box-contacts.json) include the two contact records before recording. The moving ball's normal impulses were 0.157079637 and 0.104719751 N s. Rolling impulses were −0.00392699102 and −0.00261798967 N m s. The wall and ball have the opposite handle order in PhysJS, reversing the rolling signs.

[Both steppers](../../functions/tests/box-contacts.test.ts) match the native event counts. Frame one has no new transitions, frame two ends a contact and sensor overlap, and frame three restarts both. Over the three frames, X and Y position errors stay below 0.06 and 0.6 mm respectively. Ball velocity components agree within 0.000011 m/s and spin within 0.00005 rad/s.

A second [planar](../../functions/tests/fixtures/contact-patch.b2rec) and [spatial](../../functions/tests/fixtures/contact-patch.b3rec) pair of captures presses a moving unit box against the wall. The initial two and four individual normal loads match within 10⁻⁸ N s. The summed Y friction matches within 10⁻⁷ N s. On the first 20 ms replay step the spatial contact clipped down to one point, and the resulting X position differed by 1.85 mm. Recovering the initial impulses does not guarantee subsequent manifold or velocity agreement.

### Existing joints and chains

Use `decodeBoxSnapshot` to inspect joints and chains before any commands run. `initial.joints` and `initial.chains` resolve native IDs against that world. Keep the whole result if you intend to replay it. Its `jointState` map also holds the settings of disabled controls. Treat those arrays as read-only. The data supports `structuredClone`, and each replay uses a fresh copy of the controls.

```ts
import { readFileSync } from 'node:fs';
import { decodeBoxSnapshot, getJoint, replayBoxCommands, seekFrame } from '@danielsimonjr/physjs';

const bytes = readFileSync('functions/tests/fixtures/embedded.b2rec');
const initial = decodeBoxSnapshot(bytes);
const slider = initial.joints.get(30064771073n)!;
const { world, history } = replayBoxCommands(bytes, initial.world, initial);
for (const frame of [0, 1, 4]) {
  seekFrame(world, history, frame);
  console.log(frame, getJoint(world, slider)?.motor);
}
```

The motor is off at frame zero. Its original target of 0.75 m/s and force cap of 50 N return at frame 1. Frame 4 shows the reverse target of −0.6 m/s with a cap of 35 N. For direct playback `replayBoxRecording(bytes)` supplies all bindings automatically.

The importer pairs each 72-byte joint row with a simulation record of 252 bytes in 2D or 444 bytes in 3D. Awake joints are located by constraint graph color and local index. Other joints use the corresponding solver set. The importer checks each ID, type, owner and body link before installing the joint. It restores both local frames, collision policy, switches and control settings, including the Box2D pogo's persistent spring velocity and impulse. It leaves sleeping bodies asleep. The image retains common constraint tuning and event thresholds in each joint binding. By default, joint warm-start rows and prior reaction reports are discarded. The [loaded weld option](#loaded-welds-and-joint-checkpoints) restores both for welds. Ordered replay also restores [distance, prismatic and revolute impulses](#loaded-distance-prismatic-and-revolute-joints) and [drive and bearing impulses](#loaded-motors-wheels-and-bearings).

Box2D stores ordered segment IDs in each chain. Segment slots may have been recycled out of order. The importer recovers shared vertices and endpoint ghosts, checks adjacent segments and records the handle for every original segment in `shapeParts`. The image has no loop flag. Matching start and end points with consistent wraparound neighbours identify a loop. Broken ownership, inconsistent ghosts and self-intersections are rejected. Removing a chain retires its segment bindings.

The [planar](../../functions/tests/fixtures/embedded.b2rec) and [spatial](../../functions/tests/fixtures/embedded.b3rec) recordings begin after two native 1/60 s frames with two substeps each, in zero gravity. Each has all nine joint families, a recycled filter ID and a free joint slot. A rail and hinge are moving at capture. The distance joint connects a sleeping ball at X = 22 m to a fixed anchor at X = 20 m. Frame 2 wakes it and enables the spring with its previously inactive motor set to −0.5 m/s. Frame 4 changes the target to +0.25 m/s. Frame 7 removes the joint. The remaining commands include actuator changes, local frame edits, a filter removal and destruction of a body with a weld.

[Measured samples](../../functions/tests/fixtures/embedded.json) give the initial frame and 13 further frames. Columns are slider position and speed, hinge angle and speed, tethered body X and X speed, vector motor body X speed and wheel Z angular speed. The [replay tests](../../functions/tests/box-embedded.test.ts) check both steppers. Maximum absolute differences from native samples are rounded up below.

| Quantity | Box2D | Box3D |
| --- | ---: | ---: |
| Slider position | 1.538 mm | 1.680 mm |
| Hinge angle | 0.005381 rad | 0.007484 rad |
| Tethered body X | 9.16 μm | 9.16 μm |
| Tethered and motor body X speeds | < 10⁻⁷ m/s | < 10⁻⁷ m/s |
| Wheel Z angular speed | < 10⁻⁷ rad/s | 0.002414 rad/s |
| Slider speed on stop entry | 0.670 m/s | 0.450 m/s |
| Hinge speed on stop entry | 0.715 rad/s | 0.647 rad/s |

Both stops engage at frame 1. The native relaxation pass removes approach speed on that frame. PhysJS settles on the next frame. Excluding frame 1, slider and hinge speed errors stayed below 0.019 m/s and 0.05 rad/s in both runs.

The planar scene also contains an open chain and a triangle loop. In Box2D and PhysJS, downward rays from Y = −2 m at X = 1.5, −1.5 and 9 m hit Y = −3.5, −3.5 and −5 m. Initial friction was 0.25, 0.5 and 0.25. After frame 2 it was 0.25, 0.875 and 0.5. Removing the loop at frame 5 left the final ray with no hit.

### Supplying a world and replaying commands

`replayBoxCommands(bytes, initial, options)` executes supported commands on a private copy of a matching PhysJS world and skips the embedded image. This is useful for manually constructed starting states. With a decoded image, use `replayBoxCommands(bytes, initial.world, initial)` to reuse its native bindings and initial hit and continuous motion settings.

For bodies that already exist when recording starts, pass `bodies: new Map([[storedId, handle]])` in the options. Use the full unsigned 64-bit value from the native `StoreBodyId` as a bigint. New body and shape IDs are mapped automatically. For shapes already present, supply `shapeParts: new Map([[storedShapeId, [colliderHandle]]])`. A surface can have multiple handles. Each must belong to the same body. In the result, `shapes` gives the first collider per native shape and `shapeParts` gives all of them. Shape destruction removes all parts. Material edits follow the palette rules below. The returned maps describe the final world. Rewinding the history does not rewind these maps. Frame zero precedes the first command. Each native step adds one sample after all its substeps. Applied loads persist across those substeps. Set `advance` to use a custom synchronous PhysJS stepper. By default the history retains up to 600 frames.

Supported streams use little-endian single-precision positions, metres, and the command framing from [Box2D 3.2.0 format 3.13](https://github.com/erincatto/box2d/blob/v3.2.0/src/recording_ops.inl) or [Box3D 0.1.0 format 2.2](https://github.com/erincatto/box3d/blob/v0.1.0/src/recording_ops.inl). Both have a one-byte opcode and a three-byte payload length. The reader bounds each payload separately. For Box3D, it also indexes the trailing geometry registry. `inspectBoxRecording` reports the ordered `geometryKinds` array. Kinds 0, 1, 2 and 3 denote convex hulls, triangle meshes, height fields and static compounds. The reader checks the native layout version and array bounds before unpacking referenced geometry. It also reads the optional query-tag table.

- Supported operations include gravity, motion locks, hit thresholds and recycling changes, body creation and destruction, disabling and enabling bodies, transforms, velocities, damping, gravity scale, forces, torques, impulses, sleep, shape creation and removal, non-negative density changes on solid shapes, friction, restitution, [moving surface materials](#moving-surfaces-and-material-mixing), hit subscriptions and filter changes. Each frame can request 1–1024 substeps.
- The [ordered contact and joint option](#ordered-contact-and-joint-replay) reuses native graph colours. State hashes, custom data and display metadata do not drive PhysJS. The returned `hashes` contain the recorded values for comparison with native tools. Use PhysJS checksums for PhysJS replay.
- [Shape and query filters](#shape-and-query-filters) use all 64 bits. Unknown opcodes and malformed payloads cause a diagnostic with the opcode and byte offset. Commands are evaluated with PhysJS contact, mass and integration rules.

Native rolling coefficients map to dimensionless [rolling resistance](COLLIDERS.md#rolling-resistance-and-angular-impulse). The [2D](../../functions/tests/fixtures/rolling.b2rec) and [3D](../../functions/tests/fixtures/rolling.b3rec) captures use a moving ball of radius 0.25 m on a static ball of radius 0.75 m. Their coefficients are 0.1 and 0.05. After four 10 ms frames, both steppers match the measured angular velocity components within 3 × 10⁻⁷ rad/s in 2D and 4 × 10⁻⁵ rad/s in 3D.

### Moving surfaces and material mixing

Both engines store `userMaterialId` as an unsigned 64-bit value. Use a `bigint` even for small IDs. `decodeBoxSnapshot` and `replayBoxRecording` expose `surfaces`, a map from PhysJS collider handles to `BoxSurface`. Supply this map to `replayBoxCommands` with the other initial bindings for a populated world. `surfaceHistory.get(frame)` gives the bindings for a retained frame, including frame zero while retained. Changing a shape, editing an edge, or replacing a body updates the live map. Seeking the PhysJS world leaves this separate map at its final state. A Box3D evaluated query hit also reports the ID at query time.

In the pinned command streams, a material occupies 28 bytes in 2D or 36 bytes in 3D, including four display colour bytes. Box3D uses a 40-byte stride for aligned material arrays in snapshots and compound blobs. Opcode `0x53` updates just the ID in Box2D and the full material in Box3D. Box2D uses `0x54` for the full edit.

The recordings contain values and IDs. Supply the original application’s mixing functions at replay time if it used them. Both replay APIs accept these optional callbacks.

```ts
const replay = replayBoxRecording(bytes, {
  frictionCallback: (a, idA, b, idB) =>
    idA === 0xffffffffn || idB === 0xffffffffn ? 0.0625 : (a + b) / 2,
  restitutionCallback: (a, idA, b, idB) => {
    if (idA === 0xffffffffn || idB === 0xffffffffn) return 0.25
    if (idA === 0xffffffffffffffffn || idB === 0xffffffffffffffffn) return 0.75
    return a + b
  },
})
```

By default each `BoxMixCallback` receives the two current coefficients and IDs in PhysJS pair order. Use pure symmetric functions. Pair order and call counts may differ, especially with CCD trials. PhysJS calls mixers on eligible nonsensor solver pairs after filtering. Missing bindings use ID `0n` and zero motion. Return finite nonnegative friction. Restitution must be between 0 and 1 inclusive. The example uses the restitution sums from the captures below. Cap larger sums at 1. The default recorded colliders use geometric mean friction and maximum restitution.

- In 2D, the sum of both `tangentSpeed` values acts along `[normalY, -normalX]`. A material-ID edit preserves the speed. A full surface edit replaces it. Owned chains have one binding per edge.
- In 3D, each `tangentVelocity` rotates with the native body, including the correction for any principal mass frame. PhysJS subtracts B’s world velocity from A’s and projects the result onto the contact tangents. This also covers a rotated child collider on a compound.
- The additional target enters the ordinary rigid solver through `preSolve` as `relativeSurfaceVelocity`, a 2D or 3D world vector in m/s. It adds to existing collider-local `surfaceVelocity` targets. Tuned Box contacts set `contactResponse.frictionAfterMotion` to apply sequential sliding friction after position integration and normal relaxation, before restitution. Warm friction from the prior frame can still move the body. The coupled cone model retains simultaneous normal and tangent projection. Untuned recordings retain standard PhysJS timing unless `useContactDefaults` is enabled.

The [Box2D](../../functions/tests/fixtures/moving-surface.b2rec) and [Box3D](../../functions/tests/fixtures/moving-surface.b3rec) captures use a static ball at the origin and a dynamic ball of density 1 at Y = 1 m. Both radii are 0.5 m. Lock spin, disable sleep, recycling and gravity, set contact tuning to 30 Hz, damping ratio 10 and recovery speed 3 m/s. Reset the dynamic ball to its initial pose at −2 m/s along Y for each of five 10 ms steps with one substep. Planar speeds start at +0.25 and +0.125 m/s. In 3D the ground rotates +90° about Y with local +Z velocity 0.5 m/s. The slider has local +X velocity 0.125 m/s. The recordings change IDs and coefficients, reverse and stop the belt, replace the sliding shape, then retire the body.

The [native samples](../../functions/tests/fixtures/moving-surface.json) use two runs of each engine. With the callbacks above, the X speeds were 0.375, 0.125, −0.25, 0 and 0.25 m/s. With default mixing the second speed was 0.375 m/s. The Y rebound sequences in m/s were `[1, 0.5, 1.5, 1, 1]` with callbacks and `[0.75, 0.5, 0.5, 0.75, 0.75]` with defaults. Across 20 impacts both PhysJS steppers match the measured X and Y positions within 0.02 μm and velocity components within 0.13 μm/s.

A [Box3D compound](../../functions/tests/fixtures/moving-palette.b3rec) starts with two spheres whose original palette IDs were 100 and 101. An edit before recording changes the live first ID to 500. A second edit sets 600. Recorded and evaluated rays read 500/101, then 600/101, then 600 and a miss after replacement by a single sphere.

#### Box3D contact patches

Replay mixes a mesh or height field with each opposing solid after filters and sensor exclusions. It collects the triangles of that native shape, keeping compound children separate. Within each group it clusters contacts whose triangle normals and contact normals both have dot products above 0.996. It projects the points onto the face, selects the widest pair, then adds up to two points that span the largest area. A deeper point can break a tie. Each retained point has equal weight, including samples on a shared edge. Replay averages the **mixed** friction and restitution and the relative surface velocities over those samples. For example, with three points of friction 0.04 and one of 0.81 against a solid of friction 1, the default is `(3 × 0.2 + 0.9) / 4 = 0.375`.

Only the opposing solid contributes to the rolling resistance length for mesh contacts. Its coefficient multiplies the radius of a sphere or capsule, or the full inner radius of a hull. `BoxSurface.compoundChild` carries the native child index and local rotation for a compound mesh or hull. Preserve that field in `surfaceHistory` together with `shapeParts` and `filterHistory` on restart. Legacy compound bindings without that field retain per-triangle mixing and body-frame velocities. Ordinary PhysJS worlds and Box2D replay keep their existing material rules.

To reproduce the [reference comparisons](../../functions/tests/box-patch.test.ts), use a single-precision Box3D 0.1.0 build with zero gravity, sleep and warm starting disabled. Run one 10 ms step with one substep. For PhysJS use `useContactDefaults: true`.

- In the [mesh recording](../../functions/tests/fixtures/mesh-patch.b3rec), each lane has a static 4 m square centered on the origin of the lane in the XZ plane with a diagonal at X + Z = 0. The negative side has friction 0.04, restitution 0.1, rolling resistance 0.8 and local X velocity −0.4 m/s. The positive side has 0.81, 0.7, 0.6 and +0.8 m/s respectively. The moving solid has 1, 0.3, 0.15 and +0.2 m/s. Space the lanes 8 m apart on X and alternate which body is created first.
- Lock all rotations, set Y to 0.2 m and start with vertical speed −2 m/s. Use X offsets in metres of `[-1.2, -0.5, 0, 0.5, 1.2, 0, -0.5, 0.5, 0, 0.5]`. Start lanes 0–4 and 8 at +4 m/s along X and the others at rest horizontally. Lanes 0–7 use box hulls with half-extents (0.65, 0.2, 0.38) m. The last two use horizontal capsules with endpoints at X = ±0.65 m and radius 0.2 m.
- Repeat with friction and restitution callbacks returning 0.65 and 0.8 for either ID equal to `0x8000000000000025n` (the negative side) and 0.35 and 0.2 otherwise. In a separate default-mixing run, replace the floor with a [flat 3 × 2 height field](../../functions/tests/fixtures/mesh-grid.b3rec) scaled by (2, 1, 4) with the same two materials in consecutive cells. A [populated snapshot](../../functions/tests/fixtures/mesh-rotated.b3rec) uses a single compound mesh child rotated 180° around Y.

The [native measurements](../../functions/tests/fixtures/mesh-patch.json) record lane, XYZ velocity from `b3Body_GetLinearVelocity`, point counts by material from `b3Body_GetContactData`, friction, restitution, rolling length and relative belt speed X. The last four values come from the [native contact](https://github.com/erincatto/box3d/blob/v0.1.0/src/mesh_contact.c#L1092-L1185) identified by the returned contact ID. The first five lanes of the mesh retained 4, 3, 2, 1 and 0 points on the negative side out of four. The centered box left the floor at (2.9000001, 1, 0) m/s with the defaults and (3, 1, 0) m/s with callbacks. Across these 40 impacts TypeScript, scalar WASM and auto-selected WASM matched velocity components within 0.4 µm/s and each of the four contact properties within 10⁻⁷ in SI units.

With Box contact tuning or `useContactDefaults`, the sequential solver applies the mesh rolling limit after normal relaxation and before restitution. The [rolling capture](../../functions/tests/fixtures/mesh-roller.b3rec) uses the same mesh and time step. Drop four freely rotating spheres of radius 0.2 m onto alternating sides at X = ±0.5 m, starting on the negative side. Each sphere starts with zero sliding friction, 10 rad/s spin around X and a downward velocity of 2 m/s. For rolling resistance coefficients of 0.15, 0, 0.01 and 0.4, `b3Body_GetAngularVelocity` returned 6.25, 10, 9.75 and 0 rad/s respectively. All three PhysJS runs matched within 5 × 10⁻⁷ rad/s. The compression impulse removes up to `2 × coefficient / (0.4 × radius)` rad/s for these solid spheres.

#### Retained mesh contacts in Box3D replay

Direct scenes can select [live Box3D contact patches](COLLIDERS.md#live-box3d-contact-patches) for box and hull stacks and registered triangle meshes. Replay retains its own mesh grouping and split friction order.

With Box3D contact tuning active or `useContactDefaults: true`, the sequential solver uses the retained footprint for both material mixing and motion. Each cluster solves up to four points across all admitted triangles. Hull faces within the same 0.996 normal threshold are clipped to the triangle before reduction, so a small tilt can keep all four supporting corners. The mesh response uses a 5 mm rest offset. Queries, sensor tests, collision callbacks and begin/end events still use the original geometry and individual triangles. Untuned replay and the optional cone friction solver keep per-triangle constraints.

Each substep applies one soft compression pass, advances positions and relaxes normal loads. Twist resistance about the normal is bounded by the friction coefficient times the sum of each load multiplied by its distance to the centroid. Sliding friction uses a two-axis effective mass and a single Coulomb disk at the centroid before restitution. `postSolve` reports the retained points grouped by source triangle and assigns each an equal share of the central sliding impulse. The sum and moment of those shares reproduce the central impulse. A point can therefore have a nonzero sliding share with zero normal impulse.

On a fresh clip, hull corners match cached solid-frame anchors on the same triangle within 10⁻⁸ m. For single-precision anchors from a native image the tolerance rises to 10⁻⁶ times the larger of 1 m and the local anchor length, still bounded by the solver's warm-start radius. Clipped points retain the usual two-anchor distance check. Changing triangles starts a new normal impulse for that corner. If another anchor survives, cached sliding shares from participating triangles can still contribute to the central friction impulse.

With warm starting and contact recycling enabled, a hull on a static or translating mesh or static height field can reuse a complete footprint until its motion reaches the recycle distance. The default is 5 cm. Translation and a conservative bound on corner arcs are measured from the last clip. The hull must turn less than 10° and contact normals must stay aligned. The solver keeps the previous world-space lever arms and triangle assignments while updating separations from the transformed local anchors. This lets a corner travel a short distance across a seam before switching triangles. A missing or filtered owner, an incomplete footprint, a body opted out of recycling or an older snapshot without `CachedImpulse.meshAnchor` forces a fresh clip. New PhysJS snapshots preserve this optional metadata.

The [retention tests](../../functions/tests/box-patch-retention.test.ts) compare [Box3D 0.1.0 measurements](../../functions/tests/fixtures/mesh-retention.json) on TypeScript, scalar WASM and auto-selected WASM. The recordings use the two-triangle square and hull dimensions above. For [12 cold impacts](../../functions/tests/fixtures/mesh-retention.b3rec), use offsets −1.2, −0.5, 0 and 0.5 m in each group of four. Set mesh friction to 0.25, solid friction to 1 and restitution to zero. Start with the same vertical speed and locked rotations for the first group. The other eight have free rotation and horizontal velocity (3, −1) m/s along X and Z. Give the last group 25 rad/s spin around Y. All 48 anchors matched, with normal impulses within 0.00007 N s. For the spinning hull centered over the seam, the native Y spin fell to 21.1584396 rad/s.

In a [compound control](../../functions/tests/fixtures/mesh-children.b3rec), two adjacent mesh children carry a single box with independent belt targets of +0.6 and +0.2 m/s. The first child absorbs almost the entire load during compression. The small residual limits how far the second belt can change the speed. The measured box velocity was (0.599996984, 1.39998472, 0) m/s. PhysJS now matches within 0.00000006 m/s on each axis.

For the 40-step sliding tests enable warm starting and set gravity to −10 m/s² on Y. Start the three hulls at lane-relative (−0.8, 0.205, 0) m with X speed 4 m/s. The first has locked rotation and a frictionless floor. The two free hulls start with 0 and 4.5 rad/s spin around Y. Use `b3Body_GetContactData` after each 10 ms step to check triangle ownership and persistence. Each run retained 480 points, of which 462 matched a previous point. The table gives upper bounds on absolute component differences across the recorded frames.

| Native run | Position | Linear velocity | Angular velocity |
| --- | ---: | ---: | ---: |
| Cold impacts | 2 µm | 0.0000002 m/s | 0.0000004 rad/s |
| [Sliding, pose recycling off](../../functions/tests/fixtures/mesh-fresh.b3rec) | 12 µm | 0.0001 m/s | 0.00016 rad/s |
| [Sliding, default pose recycling](../../functions/tests/fixtures/mesh-drift.b3rec) | 12 µm | 0.0001 m/s | 0.00016 rad/s |

Triangle and persisted point counts matched for all 120 lane samples in each sliding run. The default recycle distance delayed some triangle changes by one or two steps in both engines. A control using ten compression sweeps with the same retained points increased the largest cold-impact speed difference to 0.0497 m/s and fresh sliding position error to 0.368 mm. These comparisons cover isolated impacts and slides. Stacks and joint-coupled contacts can require more iterations. Different edge rejection, face reconstruction, tie order, pose recycling and friction ordering across simultaneous patches can still change trajectories. Clusters above 256 candidate points use two linear scans to estimate the widest pair.

#### Starting a recording during a slide

The [replay tests](../../functions/tests/box-mesh-anchors.test.ts) compare [native measurements](../../functions/tests/fixtures/mesh-anchor.json) from Box3D 0.1.0 against TypeScript and scalar and automatic WASM stepping. To reproduce the [fresh](../../functions/tests/fixtures/mesh-anchor-fresh.b3rec) and [recycled](../../functions/tests/fixtures/mesh-anchor-recycled.b3rec) captures, use the three sliding lanes above. Create the middle solid before its floor to reverse collider order. Call `b3World_StartRecording` after step 15 and sample `b3Body_GetContactData`, position and both velocities for 25 more steps. Each initial image restored 12 points across six collider pairs. In each run 295 of 300 subsequent points persisted. Component differences stayed below 10 µm, 0.00009 m/s and 0.00003 rad/s. The tests also seek to frame zero and round-trip a snapshot during playback.

The [mixed capture](../../functions/tests/fixtures/mesh-anchor-mixed.b3rec) starts after one 10 ms impact step with recycling disabled. Six lanes 8 m apart cover a hull bridging two mesh children, a convex child, a third mesh child, a height field with a missing first cell, a sphere on a mesh and a hull in a two-slope trough. The surviving height-field triangles have IDs 2 and 3. The trough has two four-point manifolds on one native contact, including speculative points about 0.1625 m above the planes. PhysJS restored all 29 points across eight manifolds and ten collider pairs. Over the next two steps, component differences stayed below 70 µm, 0.020 m/s and 0.042 rad/s. The largest speed difference occurred on the sphere. The trough stayed within 0.000003 m/s. These bounds cover the sampled frames only. Moving meshes and simultaneous patches can produce different point selections and impulse order.

#### Box3D palette changes

When every part of a mesh, height field or compound selects a nonzero material index, shape-level material setters still write slot zero. PhysJS retains that entry in `BoxSurface.unusedSlotZero` on the first handle in `shapeParts`. Its friction, restitution, rolling resistance, material ID and local surface velocity remain separate from the visible triangles. Replacing the shape with a sphere or capsule activates the saved entry on the surviving handle.

When resuming at frame `i`, pass `surfaces: replay.surfaceHistory.get(i)` and the matching `shapeParts` in their original order. A replacement removes the other handles, so the final shape map cannot stand in for an earlier checkpoint. A complete recorded `b3Shape_SetSurfaceMaterial` also supplies the entry if older bindings omitted it. Replay rejects a replacement when the entry is missing and cannot be recovered. A binding cannot contain both a visible slot zero and a saved one for the same shape.

The [native captures](../../functions/tests/box-slot-zero.test.ts) use Box3D 0.1.0 with zero gravity and three 10 ms frames. Two triangles on a unit square both select material 1. A ray from (0.25, 2, 0.25) travels 5 m down before each step. The [mesh created during recording](../../functions/tests/fixtures/slot-zero-mesh.b3rec) and the [initial snapshot](../../functions/tests/fixtures/slot-zero-mesh-image.b3rec) both report IDs 75, 75, 25 after replacing the mesh with a sphere for the third ray. Editing slot zero before the second ray gives 75, 75, 123 with final friction 0.375, restitution 0.5 and local Z velocity 1.5 m/s. The [grid](../../functions/tests/fixtures/slot-zero-grid.b3rec) changes to a capsule with ID `0xfedcba9876543210n` and rolling resistance 0.125. The tests compare all 21 IDs and ray heights across seven replacements on TypeScript and WASM.

The initial snapshot captures indexed edits made before recording begins. In a [second snapshot](../../functions/tests/fixtures/slot-zero-indexed-image.b3rec), setting IDs 44 and 55 on indices 0 and 1 produces ray IDs 55, 55, 44 and changes the active friction from 0.625 to 0.875 on replacement.

During recording, Box3D 0.1.0 captures [shape-level material setters](https://github.com/erincatto/box3d/blob/v0.1.0/src/shape.c#L1237-L1279) but omits indexed `b3Shape_SetMeshMaterial` calls. In an [indexed edit](../../functions/tests/fixtures/slot-zero-indexed.b3rec) and [control](../../functions/tests/fixtures/slot-zero-control.b3rec), the only differing bytes are the material IDs in two recorded ray results. The friction and surface velocity edits leave no trace. If the host captured the edit separately, pass a list of `materialEdits` to either replay function. The following [indexed replay](../../functions/tests/box-slot-zero.test.ts) gives ray IDs 75, 123 and 123 and updates the friction and surface velocity on both triangles.

```ts
const replay = replayBoxRecording(bytes, {
  materialEdits: [{
    afterFrame: 1,
    shapeId,
    materialIndex: 1,
    userMaterialId: 123n,
    friction: 0.25,
    rollingResistance: 0,
    restitution: 0,
    tangentVelocity: [0, 0, 1.5],
  }],
});
```

Use the native stored shape ID as a bigint. Each entry supplies a complete replacement. The edit runs after the specified number of recorded steps and before the following command. Set `afterFrame: 0` for the initial image. The optional `afterCommands` skips that many intervening commands, including queries and tags, within the same frame interval. Multiple edits at one position run in array order. Frame counts are relative to the stream being replayed. When resuming, omit edits already applied and adjust the remaining counts.

Earlier frame bindings stay unchanged. A dormant slot zero can be updated before a future shape replacement. Edits to an unknown shape, an unbound slot or a position beyond the recording throw. Nonzero slots absent from all child geometry have no retained binding. PhysJS cannot infer the omitted commands from query results.

#### Host-supplied Box3D geometry

Box3D 0.1.0 records sphere and capsule replacements. Its [hull and mesh setters](https://github.com/erincatto/box3d/blob/v0.1.0/src/shape.c#L1568-L1634) leave no commands. To retain them, copy `byteCount` bytes beginning at each `b3HullData` or `b3MeshData` header at the time of the call. Pass these little-endian float assets in `geometryEdits` to either replay function. The binary data includes the native version, byte count and checksum. A mesh also needs the signed scale, with each magnitude clamped to the native minimum 0.01.

```ts
const run = replayBoxRecording(bytes, {
  geometryEdits: [
    { afterFrame: 1, shapeId, kind: 'hull', data: hullBytes },
    { afterFrame: 3, shapeId, kind: 'mesh', data: meshBytes, scale: [0.75, 0.2, 0.5] },
  ],
});
```

Positions use the same `afterFrame` and optional `afterCommands` as material edits. At one position replay applies geometry in array order before material writes. A replacement preserves the first collider, native shape ID and event subscriptions, retires old children and updates proxy bounds. Mass stays unchanged until a recorded rebuild. For replay starting from frame `i` use `shapeParts: run.shapePartHistory!.get(i)!` alongside that frame’s filters, surfaces, subscriptions, mass and optional ordered state. This extra handle history is retained only when supplying geometry edits. Trim and rebase both edit lists for the remaining stream.

The [controls](../../functions/tests/box-host-geometry.test.ts) compare [Box2D 3.2.0](../../functions/tests/fixtures/host-geometry-b2.csv) and [Box3D 0.1.0](../../functions/tests/fixtures/host-geometry-b3.csv) over nine 10 ms steps from creation and from a loaded contact. At step 3 a repeated planar polygon setter reports one end and one begin. The same shared hull in 3D reports neither. Repeating the mesh at step 6 reports both. A separate dynamic body keeps its old mass at step 2 and changes to 0.75 kg in 2D or 750 kg in 3D at step 3. TypeScript and WASM match the event counts and contact capacities, with errors below 5e-8 in ray fraction and m/s and 0.00005 kg in mass.

PhysJS identifies a shared hull by its ordered vertices and local placement. Native sharing also depends on baked topology. Reordering equivalent geometry or reframing a body can therefore change whether contacts persist. Mesh replacement uses currently bound palette entries, including saved slot zero. A single bound entry at zero applies to every triangle. Nonzero entries that vanished with previous geometry cannot be recovered from the stream. Use a matching native asset and retain those assignments at the host. The checksum detects accidental corruption and does not validate every native topology or acceleration structure.

### Native opcode coverage

The two pinned `recording_ops.inl` manifests above declare 154 Box2D and 159 Box3D opcodes. The [recording fixtures](../../functions/tests/fixtures/) exercise all 154 and 159 opcodes respectively. To reproduce the count, union the keys of `inspectBoxRecording(bytes).operations` across all `.b2rec` files and separately across all `.b3rec` files. Compare each set with the opcode column in the corresponding manifest. Each distinct command counts once, including metadata, markers and commands with restricted arguments. The counts describe command coverage. They do not measure numerical agreement.

The [automated inventory](../../functions/tests/box-opcodes.test.ts) replays each capture from its embedded snapshot through both steppers and compares final world checksums. It checks the union of replayed identifiers against the [pinned command lists](../../functions/tests/fixtures/box-opcodes.json). Each list contains the source URL, byte-level SHA-256 digest and the numeric identifier and name of each command. The test names every uncovered operation and fails on unknown identifiers, missing fixtures or unexpected changes to coverage.

| Group | Box2D accepted / declared | Box3D accepted / declared | Scope of playback |
| --- | ---: | ---: | --- |
| World | 14 / 14 | 13 / 13 | PhysJS integration and contact recovery. Box3D stores its speculative switch. |
| Bodies | 32 / 32 | 28 / 28 | Offset centres, deferred mass and zero inverse response. Sweep timing differs. |
| Shapes | 22 / 22 | 19 / 19 | 64-bit masks, signed groups and optional host filtering. |
| Chains | 4 / 4 | — | PhysJS owned chains and per-edge materials. |
| Steps | 1 / 1 | 1 / 1 | One history sample per native step, up to 1024 substeps. |
| Joints | 72 / 72 | 88 / 88 | PhysJS rows and reaction reports. See the tuning and threshold notes below. |
| Spatial queries | 7 / 7 | 8 / 8 | Native results and independent PhysJS evaluation. |
| Hash and bounds markers | 2 / 2 | 2 / 2 | Metadata. Native hashes cannot verify the PhysJS state. |

### Explosions and world settings

An explosion tests active dynamic shapes against the recorded category mask. The radial impulse acts at the closest surface point, or at the shape centroid if the origin is inside. It scales with the projected width in 2D and the projected area in 3D. A negative intensity pulls the body inward. Beyond the specified radius the impulse decreases linearly to zero over the falloff distance. A coincident centroid uses the body's local +X axis. For a manually supplied Box3D world, pass non-unit `explosionScales` as a map from native shape IDs to multipliers. A zero multiplier excludes that shape.

The [planar](../../functions/tests/fixtures/explosion.b2rec) and [spatial](../../functions/tests/fixtures/explosion.b3rec) captures use seven bodies at density 2. They include a capsule and a box hit off centre, a filtered ball, a ball at the origin and a ball in the falloff band. The first blast uses an intensity of 2, radius of 3 m and falloff of 3 m. The second moves 0.1 m along X and uses −1. A final frame caps speed at 0.5 m/s while applying a force to a moving body. Across three 20 ms frames, two substeps each, both steppers reproduce the [native positions, velocities and spins](../../functions/tests/fixtures/box-world.json) within 1 μm, 10 μm/s and 0.00004 rad/s.

The replay result's `settings` gives the final maximum linear speed, normal spring frequency, damping ratio and recovery speed. Box2D also has restitution iterations and propagation. Box3D 0.1.0 records the speculative switch, but does not consult it in its contact solver. We retain the value and use the PhysJS speculative margin for either setting. Static tree rebuild commands invalidate the derived PhysJS tree for reconstruction on demand.

Both playback paths pass the speed cap and any requested normal tuning to the stepper as [step hooks](MOTION.md#speed-and-contact-response). Untuned captures with native default settings retain the usual PhysJS contact response. A recorded tuning command selects frequency-based normals, even when it writes native defaults. The [Box2D](../../functions/tests/fixtures/world-control.b2rec) and [Box3D](../../functions/tests/fixtures/world-control.b3rec) experiments start two 0.5 m balls 0.98 m apart, with one fixed. At 2 Hz, damping ratio 0.5 and a 0.06 m/s recovery cap, both native solvers move the dynamic centre to 0.98120004 m in 20 ms and relax its velocity to within 4 × 10⁻⁹ m/s of zero. Subsequent commands test uncapped recovery, disabling and restoring restitution in 2D or toggling speculative collision in 3D. [Both steppers](../../functions/tests/box-world.test.ts) match these samples to 4 × 10⁻⁸ m and 4 × 10⁻⁸ m/s. Multiple simultaneous contacts, changing contact normals, jointed bodies and continuous sweeps can give larger differences.

### Wind, subscriptions and waking neighbors

The [2D](../../functions/tests/fixtures/wind.b2rec) and [3D](../../functions/tests/fixtures/wind.b3rec) wind commands use air density 1.225 kg/m³, the recorded wind minus drag times the local surface velocity, and the projected area facing the flow. Box3D caps the relative speed. The solver applies the resultant forces at the centroid for a ball, at the exposed surface for a capsule and at exposed edge or face centres for polygons and hulls. Lift can change the torque. Planar polygon rounding is ignored. Rotating spatial hulls can differ because PhysJS triangulates the faces independently. A sleeping body receives wind only with the wake flag. Disabled bodies and unsupported shape families receive no load.

The captures use a 5 m/s X and 3 m/s Y wind, drag 0.5, lift 0.35 and a 3 m/s speed cap in 3D. They include a ball, capsule, box and a resting ball explicitly woken on frame two. Both steppers matched the [native samples](../../functions/tests/fixtures/box-shapes.json) of X and Y position, velocity and Z spin to 4 × 10⁻⁷ in the respective SI units.

`subscriptions` maps native shape IDs to their final `sensor`, `contact` and `preSolve` switches. `pairEvents` gives the subscribed overlap transitions, each with a one-based recorded frame number and a PhysJS event. For a sensor overlap, both shapes must opt into sensor reports. For a solid contact, either shape can opt in. The ordinary PhysJS event queue remains available, including unsubscribed overlaps and hit reports. The initial overlap list seeds both queues without reporting a new event. By default, subscriptions are evaluated on each committed PhysJS detection, so switches during an existing overlap or near a fast crossing may produce different transitions from the native solvers.

```ts
const { pairEvents } = replayBoxRecording(data, {
  preSolve: (contact) => contact.normal[1] >= 0,
});
for (const { frame, event } of pairEvents) console.log(frame, event.type);
```

By default, the optional `preSolve` predicate can veto a solid contact when either shape currently enables the switch. [Ordered replay](#when-a-pre-solve-switch-takes-effect) can retain the switch from allocation. Keep it pure because continuous collision detection can run trial steps. Native callback code is absent from the recording. PhysJS cannot recreate native manifold edits. The [planar](../../functions/tests/fixtures/subscriptions.b2rec) and [spatial](../../functions/tests/fixtures/subscriptions.b3rec) captures enter and leave a solid contact and a sensor simultaneously, then return with different subscriptions. The [tests](../../functions/tests/box-shapes.test.ts) match native begin and end counts and verify that a veto leaves the sensor report intact. Box2D body-wide contact edits affect the shapes attached at that command. Default wake-touching uses current solid contact manifolds. [Ordered sleep](#body-changes-and-box2d-waketouching) also preserves native allocation order for separated pairs.

### Contact subscriptions across steps

Set `contactSubscriptions: 'creation'` to use the Box2D 3.2.0 and Box3D 0.1.0 begin/end policy. A pair samples both shapes’ contact switches when the padded bounds first overlap and the pair passes filtering. Either switch enables reports for the life of that contact. This can happen before the first touch. A small separation can end a touch while leaving the contact allocated. Changing a switch affects the next allocation. Sensors, hit thresholds, pre-solve predicates and the ordinary PhysJS event queue keep their independent behavior.

```ts
const replay = replayBoxRecording(data, { contactSubscriptions: 'creation' });
for (const { frame, event, retained } of replay.pairEvents) {
  if (event.type === 'contactEnd') {
    console.log(frame, event.colliderA, event.colliderB, retained);
  }
}
```

On a subscribed end, `retained` indicates whether the original broadphase contact survived that detection. Disabling and immediately enabling a body can retire a contact and begin another in the same frame. Replacing a shape, changing body type and replacing a filter with contact invalidation can also retire an active pair. A native mesh reports once per child, even when several triangles touch. The event names one participating PhysJS collider pair.

Pass the same mode to `decodeBoxSnapshot` to recover `contactState` from a populated image. Pass the decoded result through to `replayBoxCommands`. To resume at retained frame `i`, restore the world, native bindings and other histories at `i`, then supply both `subscriptions: replay.subscriptionHistory.get(i)` and `contactState: replay.contactHistory.get(i)`. The first holds current shape switches. The second holds padded bounds and allocated pairs, including inactive and unsubscribed contacts, keyed by PhysJS handles. A mesh uses its first collider per child. History follows recording capacity. The default `'detection'` mode leaves `contactHistory` empty.

The [planar](../../functions/tests/fixtures/contact-switch.b2rec) and [spatial](../../functions/tests/fixtures/contact-switch.b3rec) recordings use four lanes of radius 0.5 m balls at 60 Hz with zero gravity. Two lanes begin touching and two start with a 6 cm gap. Switches reverse after frame 1. Both native engines report no transitions on frame 2. On frame 3, a 6 cm separation ends one touch and its contact remains valid. A 50 cm separation on frame 5 retires both reported contacts. On frame 10, disabling and re-enabling the bodies produces two ends and two begins. The [native masks](../../functions/tests/fixtures/contact-switch.txt) encode frame, begins, ends and valid ended contacts, one bit per lane starting at the low bit. The [tests](../../functions/tests/box-contact-events.test.ts) match every mask on both steppers, including [2D](../../functions/tests/fixtures/contact-switch-initial.b2rec) and [3D](../../functions/tests/fixtures/contact-switch-initial.b3rec) images captured after reversing the switches. A separate [mesh capture](../../functions/tests/fixtures/contact-switch-mesh.b3rec) crosses a diagonal seam without an extra transition, leaves by 6 cm, returns and then separates by 1.5 m.

Creation mode adds a private spatial index for finite Box shapes. It evaluates the padded bounds at committed PhysJS detections and can call the pure custom filter on separated candidates. It uses the native default length scale, a 2 cm speculative margin and shape-dependent padding up to 5 cm. Compound child bounds are reconstructed in world space. Different detection times, rotated compound bounds, simultaneous joint edits, sleeping pairs, deferred filter updates and floating-point thresholds can change contact lifetimes. No native contact IDs are synthesized.

#### When a pre-solve switch takes effect

Use `contactCallbacks: 'box'` with `constraintOrder: 'box'` and `contactSubscriptions: 'creation'` to follow the discrete pre-solve switches stored in Box2D’s `b2ContactSim` and Box3D’s `b3Contact`. Either shape can request the callback when the engines allocate the pair. This can happen while the shapes are still separated. Enabling a switch later may leave the callback inactive for an existing contact. Disabling it can leave the callback active. A veto suppresses the current response without destroying the subscription. Separating the padded proxies or disabling and re-enabling a body creates a new allocation with the current switches. The default `contactCallbacks: 'detection'` checks the latest switches on each detection.

Pass the same settings to `decodeBoxSnapshot` for a populated recording. Save the corresponding `contactHistory` frame and resume with `contactState`. Each stored pair records `preSolve` independently of `subscriptions`, which always reports the live shape settings. Earlier checkpoints missing the pair value sample the live switches once at resume. The recording does not contain host callback code. Supply the same predicate on restart.

The six-lane [Box2D](../../functions/tests/fixtures/pre-solve-latch-b2.csv) and [Box3D](../../functions/tests/fixtures/pre-solve-latch-b3.csv) controls reverse the switches on frames 2 and 6. Each engine reports 20 calls over 48 samples. Sampling live switches also gives 20 calls but changes the outcome in 26 samples. [Both steppers](../../functions/tests/box-pre-solve.test.ts) check the individual lanes, including a 40 mm gap at creation, a populated image, six vetoes per engine and a restart on the opposite backend.

Continuous sweeps inspect the current switches. A [Box2D bullet](../../functions/tests/fixtures/pre-solve-sweep-b2.csv) and a [Box3D bullet](../../functions/tests/fixtures/pre-solve-sweep-b3.csv) start 40 mm from a static target with an already allocated pair. Disabling the switch before the 70 m/s shot leaves the stop at X = 0.495 m. Enabling it invokes the veto and allows motion to X = −0.16 m. Replay these results with `sweepCallbacks: 'box'` and `preContinuous`. Discrete callbacks remain subject to contact geometry and recycling.

#### Moving a static target

A new static target receives 20 mm of padding outside its 20 mm speculative bounds. On a transform command, the Box engines keep the proxy if it still encloses the new speculative bounds. Otherwise they replace the extra 20 mm with the shape's own margin. For a circle or sphere this is one eighth of its radius, capped at 50 mm. Re-enabling the body restores the insertion margin. Whether a broadphase contact was allocated before a contact switch changed can decide which events follow.

The [Box2D](../../functions/tests/fixtures/static-0-0-b2.csv) and [Box3D](../../functions/tests/fixtures/static-0-0-b3.csv) measurements alternate 40 mm and 480 mm target radii across six lanes. The moving bodies have radius 40 mm. After shifting the targets, the first lane's 55 mm gap prevents allocation and the second lane's 80 mm gap allows it. The previously uniform margin gave the opposite result. On frame eight two transforms issued 4 mm apart leave the second pose inside the first proxy, preserving the first allocation across the switch on frame nine.

The [tests](../../functions/tests/box-static-targets.test.ts) check contact capacity, ordered reports, sweep filters and directional sensor filters. They also cover a populated image from each native engine, cross-backend restart and disabling then re-enabling the targets. Moving the first two targets changes which one reaches each filter, with no physical intersections in either [query](../../functions/tests/fixtures/static-1-0-b2.csv) [capture](../../functions/tests/fixtures/static-1-0-b3.csv).

With `pairDiscovery: 'proxy'`, the [Box3D zero-category control](../../functions/tests/fixtures/static-zero.csv) uses these same two gaps. The larger static target has already found a dynamic visitor before the visitor starts moving. The smaller target has no such allocation. Both PhysJS steppers reproduce the native final X speeds of 1 m/s and approximately zero within 0.000001 m/s. Ordinary positive groups still stop both bodies. The separate zero-category index samples each committed frame, so moving one target several times between frames can still change which pair it discovers.

#### Ordered contact transitions

For the begin and end buffers returned by the Box engines, request a separate contact report. This requires ordered constraints and creation-time subscriptions.

```ts
const run = replayBoxRecording(bytes, {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  reportContactEvents: true,
});
for (const event of run.contactEvents) {
  console.log(event.frame, event.type, event.contactSlot, event.shapeIdA, event.shapeIdB);
  if (event.type === 'contactEnd') console.log('still allocated', event.retained);
}
```

A `BoxContactEvent` follows the solver manifold. A speculative gap can produce a begin even when the shapes have yet to overlap or exchange any impulse. `pairEvents` continues to follow PhysJS overlap and subscription rules. Enabling contact reports leaves `pairEvents`, `world.events` and the world checksum unchanged. [Hit events](#ordered-hit-events) have their own switch and require a confirmed impulse.

The native API separates its end and begin buffers. PhysJS lists ends first for each frame. Command removals follow release order, then detection changes follow ascending contact slots within each buffer. `contactSlot` is zero-based and reusable, even in the same frame. `retained` on an end reports whether that contact remained allocated when the touch ended. The original generation-tagged shape IDs remain available on the event even after a shape is destroyed. Handles can then be stale. Mesh contacts identify the first collider of the native child and survive changes in the participating triangles. The report does not synthesize a native contact generation.

Pass the same three options to `decodeBoxSnapshot` for a populated recording. With these options `contactHistory` also saves the subscribed manifold state in `pairs[].touching`, including sleeping contacts. Restore the matching native bindings and histories described above. Include `shapeSlots` from `shapeSlotHistory` for planar slot reuse. Older checkpoints without manifold flags use graph membership and the touch cache, which can miss a sleeping speculative contact. Narrowphase tolerances, recycled manifolds, motion, pre-solve decisions and different proxy ordering can still change transition timing or endpoint order.

[Native traces](../../functions/tests/fixtures/ordered-transitions.txt) cover 81 frames in seven recordings from Box2D 3.2.0 and Box3D 0.1.0. At a 16 mm gap the first circle pair began touching in Box2D. The corresponding spheres waited for overlap in Box3D. The capsule pairs in both engines stayed active across sleep at a 14 mm gap. Two bodies were disabled and one re-enabled before the third detection in the eight-lane controls. The two ends in command order preceded the lower-numbered slots that ended during detection. A [spatial capsule](../../functions/tests/fixtures/ordered-transitions-2.b3rec) crossed a two-triangle seam without a duplicate transition. The [TypeScript and WASM tests](../../functions/tests/box-transitions.test.ts) compare every slot, shape ID and transition in sequence across both empty and populated starts and checkpoint restores. They match 102 begins, 46 retained ends and 41 destroyed ends.

#### Retaining a contact across a short gap

Use `contactRecycling: 'box'` for ordered playback of previously solved convex contacts through short separations. This requires `constraintOrder: 'box'` and `contactSubscriptions: 'creation'`. It can change motion. A held contact may limit a closing speed before the pair comes within the ordinary 2 cm contact margin. Scene queries continue to use current geometry. The default `'conservative'` leaves the usual detection range unchanged.

```ts
const result = replayBoxRecording(bytes, {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactRecycling: 'box',
  reportContactEvents: true,
  reportContactImpulses: true,
})
```

The Box2D and Box3D contact recycling algorithms in `b2CollideTask` and `b3CollideTask` use motion relative to the last full manifold calculation. PhysJS keeps that reference through successive separations. It requires both bodies to allow recycling at allocation, the same allocated pair to survive and the preceding ordered graph to contain that contact. The relative translation must be strictly below the recorded recycle distance, initially 5 cm. A zero distance disables recycling. Warm starting can be turned off independently. A pre-solve veto still takes precedence in the default callback mode.

For loaded starts, pass the same options to `decodeBoxSnapshot`. The importer uses the stored rotations, anchor offsets and base separations to reconstruct the original relative pose even when recording starts partway through a separation. Save the world and its matching `contactHistory` entry. Passing this entry back as `contactState` implies the same replay mode. The world snapshot contains the reference witnesses.

[TypeScript and WASM tests](../../functions/tests/box-separation.test.ts) compare the [Box2D 3.2.0](../../functions/tests/fixtures/separated-b2.csv) and [Box3D 0.1.0](../../functions/tests/fixtures/separated-b3.csv) results, including populated images, [disabled recycling](../../functions/tests/fixtures/separated-fresh-b2.csv) and [disabled warm starting](../../functions/tests/fixtures/separated-cold-b3.csv). A 0.25 m ball approached a ball or capsule of the same radius at 6 m/s across a 39 mm gap. With a retained contact it stopped at X = 0.5 m in one 10 ms step. With recycling off it reached 0.479 m. In the free-motion lanes, reversing at −8 m/s after three steps of 1.5 m/s outward travel gave X = 0.5 m and 0 m/s with retention, versus 0.464 m and −8 m/s without it.

Across eight recordings, both backends matched all 165 contact transitions and identified the same 182 active point samples. Maximum errors were below 0.05 µm in X, 0.5 µm/s in speed and 0.00006 N s in final normal impulse. The three-substep control compares the last relaxed impulse. The mode also recovers the four transition differences in the [alternating filter experiment](#filtering-a-solid-pair-once).

This extension covers convex solids translating along the contact normal and the sliding and rolling cases below. Other motion falls back to ordinary detection. It excludes sensors and skinned or voxel colliders. [Flat Box2D chains](#crossing-a-flat-box2d-chain-seam) use the separate rules below. [Box3D mesh patches](#reusing-box3d-mesh-materials) have separate retention rules. A sleeping pair without an active graph entry also depends on ordinary detection at wake. Multi-point clipping and tangential friction can still differ. No previously absent contact is created beyond the normal detection range.

#### Empty ball contacts on approach

Select both `contactCallbacks: 'box'` and `contactRecycling: 'box'` with ordered constraints and creation-time subscriptions to reproduce empty manifold reuse in Box2D 3.2.0 and Box3D 0.1.0. This can delay the first impact. A translating circle or sphere approaching another ball or a capsule can keep its last empty result until relative travel reaches the smaller of the recorded recycling distance and 2 cm. Either body disabling recycling at allocation or a zero world distance forces a fresh check. The default callback mode evaluates detected contacts on every step.

In this mode a retained pair skips both material callbacks and the discrete pre-solve handler. Box2D calls both mixers at allocation and again on each fresh check, even when no points survive. Box3D calls them only on fresh active contacts. A veto always blocks that step’s response. Box2D rechecks the vetoed pair on the next step. Box3D can reuse the empty result after the veto. Keep the matching `contactHistory` entry to restore the reference geometry from `pairs[].emptyRoundPose`. Older checkpoints without this field get a fresh check.

The [planar](../../functions/tests/fixtures/empty-round-b2.csv) and [spatial](../../functions/tests/fixtures/empty-round-b3.csv) controls use five lanes at 10 ms per step. Two balls approach a ball and a vertical capsule from gaps of 23 mm in Box2D and 3 mm in Box3D. Each frame resets the incoming speed to 1 m/s. The first check is empty. The default callback mode activates both contacts on frame 3. With both native options they wait until frame 6, after 22 mm of travel. The world recycling distance changes from 5 cm to zero on frame 9 and back on frame 10. One control body has recycling disabled throughout.

The [Box2D veto](../../functions/tests/fixtures/empty-veto-b2.csv) and [Box3D veto](../../functions/tests/fixtures/empty-veto-b3.csv) reject one pair on frame 3 and two on frame 9. Both receive 22 pre-solve calls across 60 samples. Box2D has 45 active samples and Box3D has 40. [Regression tests](../../functions/tests/box-empty-round.test.ts) compare each pair’s callback sequence, activation, X velocity and final normal impulse on both backends, including populated starts and cross-backend resumes. The measured errors stay below 1 µm/s and 14 µN s. Empty reuse excludes rotating supports, compounds, skins and sweeps. The measurements cover per-pair callback order and do not establish order between independent pairs.

#### Crossing a flat Box2D chain seam

To replay Box2D 3.2.0’s delayed transfer of support between chain segments, select all five settings. This can affect friction and the frame on which a character sees the next surface.

```ts
const result = replayBoxRecording(bytes, {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactCallbacks: 'box',
  contactRecycling: 'box',
  cornerPolicy: 'box2d',
  reportContactEvents: true,
})
```

An active segment keeps its old normal, material and point order while relative travel stays below the recorded recycling distance. The neighboring segment can also remember an empty clip. It waits for travel of at least 2 cm or the recorded distance, whichever is smaller. Both distances start at each segment’s last full calculation. A retained edge may keep supporting the visitor beyond the shared endpoint only while its neighbor confirms a compatible support normal. The incoming edge may wait only if the previous support survives. A fresh contact still calls a subscribed `preSolve` handler and honors its veto. With the settings above a retained contact skips that call. Use the default `contactCallbacks: 'detection'` to keep testing every detected segment.

In the [native trace](../../functions/tests/fixtures/rail-seam.csv), a circle, a box and a horizontal capsule travel across a seam and back. A friction edit on frame 2 previously slowed the box from 3 to 2.5 m/s immediately. It now takes effect on frame 6. The circle crosses the seam on frame 3, activates the second segment on frame 4 and releases the first on frame 6. [TypeScript and WASM tests](../../functions/tests/box-rail.test.ts) compare the point counts, begins, ends, callback flags, per-point normal impulses and speeds in all three lanes for 15 frames. The point counts and flags match exactly. Speed errors stay below 1 µm/s and per-point load errors below 1 µN s. The tests also resume a [populated recording](../../functions/tests/fixtures/rail-seam-3.b2rec) after the edit. Keep the matching `contactHistory` entry with the world snapshot. Its optional `emptyChainPose` preserves the empty clip's relative translation and both body angles. Older entries without that information start with a fresh check.

This path covers static and translating kinematic chains with rotation-locked circles, boxes, convex polygons and capsules on flat edges. Multi-point faces with depth variation and contact gaps below 2⁻²⁴ m use the directed edge order and treat those gaps as zero to account for single-precision mass centers. Circles can also cross bends of less than 90° when the contact stays within the angle between the faces. Other bends, rotating visitors, turning supports and unsupported endpoints use fresh geometry.

#### Following a moving Box2D chain

With the same settings, a translating chain’s velocity contributes to both normal and tangential response. Recycling uses relative travel. Changing a body’s recycling permission affects new allocations. Setting the world distance to zero forces a fresh check on the next step, even when both bodies had permitted recycling at creation.

Box2D’s `b2CreateContact` samples friction and restitution once for each new allocation. Then `b2UpdateContact` samples them again for each full clip, including an empty one. The chain supplies the first material ID even if a restored visitor has a lower PhysJS handle. On fresh active clips the two samples precede a subscribed pre-solve veto. A veto invalidates the empty clip and the pair must be tested again. To resume after a veto, retain the same callbacks and the matching `contactHistory` entry. Its optional `emptyChainIndex` preserves order among non-touching entries. Older checkpoints use allocation order until contact history is refreshed.

[Native controls](../../functions/tests/fixtures/bend.csv) compare static convex and concave bends of about 7.1° with flat and bent kinematic tracks moving at (0.5, 0.25) m/s. The 17 steps include friction edits, body recycling toggles and two steps with the world distance at zero. A [second control](../../functions/tests/fixtures/bend-veto.csv) vetoes the second segment’s fresh contacts on frames 4, 7 and 14. On frame 8 the surviving empty entry is checked before the edge that just lost support. [Tests](../../functions/tests/box-bend.test.ts) match the per-visitor order of all three callbacks, point counts and begin/end flags on both backends, including a populated start and a checkpoint restore across backends. The measured speed error was below 5 µm/s and individual normal impulse errors below 1 µN s. These comparisons do not cover the callback order between unrelated visitors, mixed non-chain solver sets, concurrent native workers or swept hits.

#### Recycling permissions and material edits

With `contactRecycling: 'box'`, each broadphase pair remembers whether both bodies allowed recycling when the engines allocated the pair. A later body switch affects subsequent allocations. Separating and touching again inside overlapping proxy bounds can preserve the same allocation. Disabling and re-enabling a body creates a new one. The world distance applies immediately, including a change from zero back to a positive distance. Ordinary replay and direct `setBodyContactRecycling` retain immediate body switches.

A recycled convex contact keeps the last mixed friction, restitution, rolling resistance and surface velocity. Shape edits are visible in the world immediately. Their effect on this contact waits for the next full geometry calculation. A pure host mixer may consequently be called less often. The corresponding `contactHistory` pair stores `recycle` and, where applicable, `material`. Native image starts recover the saved mixed values including the already scaled rolling length. Older checkpoints lacking these fields use the current body settings and recompute the missing mix.

[Tests](../../functions/tests/box-latches.test.ts) use four lanes and eight recordings, including starts immediately after changing materials and with world recycling temporarily disabled. In [Box2D](../../functions/tests/fixtures/latches-b2.csv) and [Box3D](../../functions/tests/fixtures/latches-b3.csv), two balls approach at 2 m/s. At step 2 their recycling switches reverse and both targets gain 0.75 restitution. The contact initially allowed to recycle still gives zero rebound. Its neighbor leaves at 1.5 m/s. After reactivation at step 9 both leave at 1 m/s. TypeScript and WASM match the allocated and touching counts and both event buffers. Position errors stay below 0.5 µm and speed errors below 2 µm/s. The Box2D belt across a 39 mm gap at step 12 previously had a 0.00418 m/s tangential speed error from recomputing the moment arms.

#### Sliding and rolling contacts

For a single contact point involving a circle or sphere, `contactRecycling: 'box'` retains each body’s original moment arm during small slides along the same supporting plane. The arms remain distinct even when their ends no longer meet. The solver uses them for both friction and normal loads, including through substeps and checkpoint restores. A fresh Box2D clip can still warm start the same circle feature on that allocated pair after moving beyond the usual match radius.

A single centered ball spinning against a static support also uses the rotation bound from `b2CollideTask` or `b3CollideTask`. The distance budget includes both the center displacement and an estimate of travel due to spin, measured since the last full clip. Rotation changes the signed gap. The original moment arms still determine the impulse response. A turning support, an offset ball or additional colliders on the spinning body fall outside this extension.

The [sliding tests](../../functions/tests/box-sliding.test.ts) compare [Box2D 3.2.0](../../functions/tests/fixtures/sliding-b2.csv) and [Box3D 0.1.0](../../functions/tests/fixtures/sliding-b3.csv) against a vertical capsule with a changing belt velocity. After 24 mm of lateral travel, a ball approaching at 6 m/s across a 39 mm gap stops at X = 0.5 m in a 10 ms step. With recycling disabled it reaches X = 0.479 m. A separate lane rolls freely under repeated inward pushes. Box2D first refreshes the belt on step 5 and Box3D on step 4. Eight recordings cover creation, a populated start, disabled recycling and disabled warm starts. Both steppers agree with the reference contact counts. Maximum errors stay below 0.8 µm in position, 0.00001 m/s in velocity and 0.000004 rad/s in spin. The largest relaxed normal impulse errors were below 0.0000005 N s in 2D and 0.0012 N s in 3D.

PhysJS checks that the current support still agrees with the cached plane before projecting a slide. This can require a second distance test outside the normal speculative range. The [Box2D](../../functions/tests/fixtures/sliding-end-b2.csv) and [Box3D](../../functions/tests/fixtures/sliding-end-b3.csv) endpoint controls expose a deliberate difference. After moving 38 mm past the end of the capsule’s axis, the ball’s free trajectory would clear the rounded end by about 0.44 mm. Both native engines reused the flat flank and stopped it. PhysJS rejects that stale impulse and retains the −2.6 m/s velocity.

### Shape and query filters

Replay preserves unsigned 64-bit `categoryBits` and `maskBits` as bigints. A pair normally requires each mask to include a category of the other shape. An equal, nonzero signed `groupIndex` overrides this test for contacts. Positive groups permit collision and negative groups exclude it. Sensor discovery also checks the sensor mask against the visitor category. Queries always check both masks and ignore group overrides. Explosions check only the target category against the blast mask.

Pass a pure `customFilter(a, b)` to either replay function to supply the host decision missing from the file. This runs for eligible solid pairs, sensor overlaps and continuous sweeps when either shape enables custom filtering. It can reject a pair before any `preSolve` callback. Each input includes the filter fields, PhysJS `body` and `collider` handles, `sensor` and the stored `shapeId` when available. For a newly created Box2D chain, full recording replay reconstructs each [segment ID](#chain-and-compound-sensor-bindings) from the shape slots. The sensor comes first for sensor–solid pairs. For two sensors use [directional sensor filters](#directional-sensor-filters) to decide each direction separately. Use a symmetric predicate for solids unless handling a [target-first sweep](#target-first-sweep-callbacks). Trial steps can repeat decisions, and the order and count of calls can differ from the native broadphase. Omitting the callback permits all otherwise eligible pairs.

`shapeFilters` maps PhysJS collider handles to the full filters in a decoded image or at the end of replay. Pass it back to `replayBoxCommands` with the other bindings. For an earlier `seekFrame`, use `filterHistory.get(index)` from the same replay. That map follows the frame retention limit. A change after the final step can make the final map differ from the last retained map. A Box3D filter edit takes effect for the next PhysJS collision pass even if native `invokeContacts` was false, so wake and persistent contact timing can differ.

The PhysJS world stores a conservative 32-bit projection for candidate selection. A plain world snapshot contains only this projection. For exact behavior outside replay, keep the matching filter map and pass the helpers below to discrete steps and scene queries. Direct continuous stepping uses the ordinary PhysJS sweep policy. Both replay functions apply the full filter to sweeps.

```ts
import { readFileSync } from 'node:fs';
import { boxContactFilter, boxQueryFilter, decodeBoxSnapshot, raycastAll, step } from '@danielsimonjr/physjs';

const bytes = readFileSync('functions/tests/fixtures/filters.b2rec');
const { world, shapeFilters } = decodeBoxSnapshot(bytes);
const query = boxQueryFilter(shapeFilters, { categoryBits: 1n << 63n, maskBits: 1n << 47n });
console.log(raycastAll(world, [0, 0], [1, 0], 10, query).map(hit => hit.distance)); // [3.5]
step(world, 0.02, { filter: boxContactFilter(world, shapeFilters, (a, b) => a.sensor || b.sensor) });
```

The [Box2D 3.2.0](../../functions/tests/fixtures/filters.b2rec) and [Box3D 0.1.0](../../functions/tests/fixtures/filters.b3rec) captures start with 18 shapes, create a further pair, edit a sensor visitor and remove a body after four 20 ms steps. The [measurements](../../functions/tests/fixtures/filters.json) include an independent repeat of each native scene with a callback vetoing every custom pair. These runs used the native callback API outside recording. Columns `x` and `vx` track body indices 5, 7, 9, 11, 14, 15, 16 and 20 in order. Event arrays give begin and end counts.

- [Both PhysJS steppers](../../functions/tests/box-filters.test.ts) match sensor counts per step and total solid transitions. The +7 pair with disjoint masks stops unless vetoed. The −7 pair and a separate pair using bits 15 and 47 pass through. The high-bit blast yields 0.63662 m/s in 2D and 0.75 m/s in 3D while the low-bit target remains still. Excluding the bullet, position differences stay below 1.05 mm and speed differences below 0.000006 m/s.
- A 240 m/s bullet ignores the first wall. With a veto it also passes the second wall, reaching X = 18.7 m. With the default immediate response and no veto, PhysJS stops it at X = 2.5 m on frame one. Both native engines report X = 2.505 m with the incoming speed on frame one, then resolve the impact on frame two. The largest position difference during recovery is 0.143 m in 2D and 0.255 m in 3D, rounded up.
- AABB, ray, closest-ray and rounded point casts select the same IDs. Ray fractions agree within 0.000001. The rounded point's fraction is 0.3375 in PhysJS and 0.338 in the native captures.

#### Filtering a solid pair once

Use `contactCallbacks: 'box'` with `constraintOrder: 'box'` and `contactSubscriptions: 'creation'` when the host rule changes with time. The default `'detection'` reevaluates the predicate during collision detection. The Box mode calls it when a moved proxy finds an eligible new solid pair. Once accepted, a contact keeps permission while its padded boxes overlap, including gaps without a manifold. A veto leaves no allocation. A later proxy move, filter edit or reactivation can trigger another attempt. A small transform inside the retained proxy generally cannot.

```ts
const result = replayBoxRecording(bytes, {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactCallbacks: 'box',
  customFilter(a, b) {
    if (a.contactFrame === undefined) return true // independent sensor and sweep queries
    const lane = Math.floor((Number(a.shapeId! >> 32n) - 1) / 2)
    return (a.contactFrame + lane) % 2 === 1
  },
})
```

Both inputs carry the same one-based `contactFrame` for a new solid candidate. A native image starts the counter at zero. Include any pre-recording offset in the host rule. The example assumes consecutive two-shape lanes with an empty start. For a PhysJS restart pass the same rule, the matching shape filters and `contactState: result.contactHistory.get(index)` with the other saved bindings. Its `filterFrame` preserves the counter and implies this option. Decode a populated image with the same settings to preserve pending tree moves in `filterMoves`. The image distinguishes a pair waiting for its first test from a stationary pair rejected before capture. Older unmarked checkpoints retain the default mode.

Box2D passes the lower shape slot first. Box3D passes the target before the moving query. Keep callbacks pure and independent of traversal order. Planar tree batching, spatial child bounds, simultaneous proxy moves, parallel interleaving and rounding at box edges can change visit order or eligibility. Sensor and CCD decisions remain independent. The separate pre-solve switch follows the allocation as described [above](#when-a-pre-solve-switch-takes-effect).

The [tests](../../functions/tests/box-admission.test.ts) replay four lanes of 0.25 m circles or spheres, one 10 ms step at a time. Each dynamic shape approaches at 0.5 m/s. The [Box2D 3.2.0](../../functions/tests/fixtures/admission-b2.csv) and [Box3D 0.1.0](../../functions/tests/fixtures/admission-b3.csv) controls use the alternating gate above. Step three separates each pair by another 4 cm, step five by 70 cm. Step eight disables and re-enables two bodies. Step nine shifts the other two lanes by 5 cm.

Both native engines made 15 decisions over ten frames, compared with 68 calls when reevaluating at detection and allocation. The latter changed some speeds by 0.5 m/s. With Box callback timing both steppers matched every decision and capacity across construction, pending moves and populated starts. Position and velocity errors stayed below 0.1 µm and 0.1 µm/s. The native 5 cm manifold recycle distance also retained two contacts at the 4 cm displacement. Ordinary PhysJS transition reports instead agree with the [planar](../../functions/tests/fixtures/admission-fresh-b2.csv) and [spatial](../../functions/tests/fixtures/admission-fresh-b3.csv) zero-recycling controls, which end those two touches at step three and begin them again at four. Filter decisions, allocations and body motion stayed identical in those controls.

#### Fresh Box3D sphere contacts

A Box3D broadphase contact can remain allocated without a manifold. For a fresh sphere/sphere or capsule/sphere pair, a positive gap prevents the contact from waking a sleeping body in ordered replay. Parallel capsules can still have speculative points. A retained moving contact can bridge a short gap when recycling is active.

With `contactCallbacks: 'box'`, the Box3D friction and restitution mixers run before the subscribed `preSolve` decision. Fresh sphere pairs with a gap skip all three callbacks. A veto prevents the contact and its wake transfer. Keep these functions pure. Native recordings do not include the callback code.

```ts
const playback = replayBoxRecording(bytes, {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactCallbacks: 'box',
  sleepOrder: 'box',
  reportContactEvents: true,
  frictionCallback: () => 0,
  restitutionCallback: () => 0,
  preSolve: (contact) => Math.round(contact.points[0]!.position[1] / 3) !== 3,
});
```

The [five-lane controls](../../functions/tests/fixtures/fresh-round.csv) put one body of each pair to sleep and move the other transversely at 0.02 m/s. At a 1 cm gap the sphere and mixed pairs stay asleep while a capsule pair wakes. Of two tangent sphere pairs only the accepted one wakes. Frame 3 moves both separated sphere pairs to tangency. The [tests](../../functions/tests/box-fresh-round.test.ts) match all 45 callback invocations by lane and frame, 10 transitions and 57 move slots in creation and loaded runs, including restarts between TypeScript and WASM. Recycling and CCD are off. Differences below floating-point resolution at tangency, solver-generated patches across triangles and callback interleaving between native workers are outside this comparison.

#### Material callbacks across Box3D seams

With `contactCallbacks: 'box'`, replay follows the [Box3D 0.1.0 mesh path](https://github.com/erincatto/box3d/blob/v0.1.0/src/mesh_contact.c#L1092-L1153). It clips the candidate faces first and samples each mixer once per retained point. The mesh or height-field coefficient and ID come first, even when the solid was created earlier. A triangle can provide several samples. The solver averages the sampled coefficients over the retained points.

**This callback mode bypasses discrete `preSolve` for Box3D meshes and height fields.** Use the default `contactCallbacks: 'detection'` if the host must veto individual triangles. Allocation filters and the separate sweep veto still apply in Box mode.

```ts
const playback = replayBoxRecording(bytes, {
  contactCallbacks: 'box',
  contactSubscriptions: 'creation',
  constraintOrder: 'box',
  frictionCallback: (_a, surfaceId) => surfaceId === 1n ? 0.5 : 0.25,
  restitutionCallback: (_a, surfaceId) => surfaceId === 1n ? 0.25 : 0.75,
});
```

In the [four-lane captures](../../functions/tests/fixtures/seam-callbacks.csv), a locked box hull and a horizontal capsule each strike a square mesh and a flat height field. The incoming velocity is (4, −2, 0) m/s. At X = −0.5 m on the square, the hull gives material IDs 1, 1, 1, 2 and leaves at (3.125, 0.75, 0) m/s. At +0.5 m the samples are 1, 2, 2, 2 and the velocity becomes (3.375, 1.25, 0) m/s. Both orders recur on reversal. The [TypeScript and WASM tests](../../functions/tests/box-seam-callbacks.test.ts) compare all 140 samples per mixer, including their order within each lane, and all 108 velocity components within 10⁻⁵ m/s. The native run registered a veto that always returned false and observed zero discrete veto calls. With ordinary detection the same veto prevents every impact. This comparison disables CCD and contact recycling. Order between independent pairs may differ.

#### Reusing Box3D mesh materials

Add `contactRecycling: 'box'` to the [mesh callback example](#material-callbacks-across-box3d-seams) to keep a patch’s effective material until the next full clip. Box3D’s [contact update](https://github.com/erincatto/box3d/blob/v0.1.0/src/physics_world.c#L646-L728) can transport the existing anchors and skip sampling the new surface. All points in a PhysJS patch must survive. A changed proxy, missing owner or excessive motion forces a new calculation. The replay uses each mesh child’s allocation key even when a different triangle leads the patch. Nearly flat adjacent triangles no longer add a lateral constraint at an internal edge in this mode.

Save `contactHistory.get(frame)` as `contactState` alongside the world snapshot. A retained pair’s `material` can differ from both colliders’ current values. For an initial native image, the importer reads the effective coefficients, rolling length and relative surface velocity from the saved contact. They describe one contact and cannot reconstruct a missing material palette. When a checkpoint lacks the previous mixed properties, replay takes a new sample.

The [six-lane test](../../functions/tests/box-held-seam.test.ts) uses a hull and horizontal capsule on a static mesh, a mesh translating at 0.5 m/s and a static height field. The initial relative X coordinate is 0.25 m. It reaches 0.295 m on frame 4 and 0.31 m on frame 5. With a 5 cm recycling distance, the solid’s material change on frame 2 first affects the solution on frame 5. The [native results](../../functions/tests/fixtures/held-seam.csv) give mesh hull speeds of (3.5, 0.5, 0) m/s before the change and (3.125, 1.375, 0) m/s after it. A second edit on frame 6 takes effect on frame 8. TypeScript and WASM matched 120 samples per mixer and 306 velocity components within 10⁻⁵ m/s from creation and a populated image. The controls disable CCD and lock the solid orientations. They do not cover arbitrary terrain rotations, disjoint patches with independent lifetimes or a fast mesh crossing.

#### Box3D compound contact lifetime

With `contactCallbacks: 'box'`, a moving convex shape queries the compound's local child boxes. Each candidate child gets its own filter decision and allocation. All triangles of one mesh child share that allocation. Leaving a child can end a touch while its allocation and permission persist until the moving proxy leaves the entire compound. This matters when a host rule changes between frames. A return to an accepted child can stop the visitor without another call.

The [Box3D 0.1.0 tests](../../functions/tests/box-child-pairs.test.ts) move a 0.2 m sphere over a box hull, a two-face mesh and three spheres. [Axis-aligned](../../functions/tests/fixtures/child-pairs-0.csv) and [rotated](../../functions/tests/fixtures/child-pairs-1.csv) controls start over a gap. Frame one allocates the mesh and right sphere without touching either. In the [veto run](../../functions/tests/fixtures/child-veto-1.csv) the host rejects new candidates in frames three and nine. Frame three still stops the sphere on the mesh. Frame eight leaves the parent, so both candidates reach the host again in frame nine.

Both steppers reproduce all child slots, contact capacities, callback counts and begin and end slots across 96 frame samples, including populated starts before frame five. The largest velocity error is below 0.1 µm/s. Replay reads `childBounds` from the first collider of each child and retains the visitation order in `childOrder`. Pass `shapeFilters` from the matching frame on restart. Older checkpoints lacking the local boxes keep per-child bounds derived from geometry. Replay checks each child box of an overlapping parent. These measurements cover static compounds with one moving visitor. Very large compounds, simultaneous moving proxies, static transform edits and nearly coincident bounds can differ in traversal cost or order.

#### Static compound edits in Box3D 0.1.0

Box3D compounds belong to static bodies. Moving one with a transform edit can buffer its proxy. The native validation build rejects a compound as a query source. In the measured release build, when only that compound supplies a buffered move, the pair search checks **child zero only**. This also occurs after re-enabling a compound or regenerating its filter. When the visitor supplies a move too, its query takes precedence and visits the compound tree. Regenerating a filter frees the old slots in reverse allocation order across all children.

The existing `contactCallbacks: 'box'` option reproduces this release behavior. It can miss a surface. Use ordinary replay to keep checking the full geometry. The [axis-aligned trace](../../functions/tests/fixtures/shift-pairs-0.csv) puts a hull under the visitor in frame two, then shifts a mesh into its place. Frame three ends the hull touch and leaves the visitor moving at −0.5 m/s. In frame four a round trip outside the visitor proxy discovers the mesh and stops the visitor. Frame seven re-enables the support. Ordered playback again leaves the visitor moving. Ordinary PhysJS detects the mesh in that frame.

The [tests](../../functions/tests/box-child-pairs.test.ts) include [a rotated support](../../functions/tests/fixtures/shift-pairs-1.csv) and [a host rule](../../functions/tests/fixtures/shift-veto-1.csv) that rejects compound-initiated queries after frame five. Both steppers match source IDs, call counts, child slots, capacities and transition slots across 100 frame samples with empty and populated starts. Velocity errors stay below 0.1 µm/s. A cross-backend restart captures the disabled support. These traces use one worker and a static body moved by commands. They do not establish dynamic compound support in the native engine.

#### Simultaneous Box3D proxy updates

With `contactCallbacks: 'box'`, Box3D replay keeps the solver's active body order for proxy moves generated by integration. Removing a body fills its position with the last body in the array. Re-enabling it appends it. When several bodies reach a surface together this order affects callback order, contact slots and the distribution of impulse between fixtures. The CCD setting remains independent.

For a restart, pass `contactState: run.contactHistory.get(frame)` with the matching bindings. Its optional `awakeBodies` lists the handles in active order. When also supplying a sweep or sensor checkpoint, use the same frame. Replay rejects conflicting orders, duplicate handles and missing entries. Older checkpoints without either order use the active bindings in insertion order.

The [Box3D 0.1.0 controls](../../functions/tests/box-simultaneous.test.ts) move five bodies with two spheres each into a ten-child static compound. Four rounds of deactivation and reactivation reorder simultaneous moves. One recording [keeps the original shapes](../../functions/tests/fixtures/simul-0.csv), the other [reuses three slots](../../functions/tests/fixtures/simul-1.csv). In the first recording, binding order previously misplaced 34 of 40 callback ranks and contact slots. The maximum per-shape impulse error was 58.804 N·s even though final speeds agreed.

Across 300 fixture samples from construction and from populated starts before frame two, both steppers match all callback ranks, begin and end slots, capacities and current touch slots. Maximum normal impulse error is below 0.000006 N·s. X position and velocity errors stay below 10⁻⁸ m and 10⁻⁸ m/s. The tests restore a checkpoint after integration with ten moves queued. These bounds apply to a single worker with rotation locked and CCD off. Use ordered island sleep for scenes that also need coordinated sleep and wake transfers.

#### Edits without regenerating contacts

Box3D 0.1.0 accepts a third argument to `b3Shape_SetFilter`. With `false`, ordered playback using `contactCallbacks: 'box'` keeps the existing solid pairs, their warm impulses and their permission to make contact. Even an allocated pair with a small gap can start touching after its masks become incompatible. A newly allowed pair waits for a proxy move. This applies to solids without custom filtering too. Ordinary PhysJS group edits and default playback continue to apply masks immediately.

In this mode, `sensorCallbacks: 'box'` or `pairDiscovery: 'proxy'`, the optional `proxyCategoryBits` on a shape binding retains the category in its Box3D tree leaf. Directed sensors and native scene queries prune against this category before testing the current filter. A real regenerating edit or proxy replacement refreshes the leaf. Repeating an identical filter does nothing even with regeneration requested. Include the corresponding `shapeFilters` from `filterHistory` in a restart. Ordinary checkpoints without this field use the current category. Box2D 3.2.0 regenerates every changed filter.

The [tests](../../functions/tests/box-mask-edits.test.ts) use [planar](../../functions/tests/fixtures/mask-edit-b2.csv) and [spatial](../../functions/tests/fixtures/mask-edit-b3.csv) controls with seven pairs over eight 10 ms frames. Box3D keeps lane zero stopped after the second-frame edit. Lane one first stops in frame four after a round trip beyond its proxy. Lane two first touches in frame three even though its mask is now zero. A high-bit sensor and closest ray both find shape 12 in frame seven, compared with frame two in Box2D. Both steppers on both broadphases match the event counts, contact capacities, ray IDs and total callbacks per lane from construction and from images after two frames. Velocity errors are below 0.1 µm/s. These measurements exclude sweeps, sleeping bodies and compounds.

#### All 64 bits and zero categories

The [planar](../../functions/tests/fixtures/filters-wide.b2rec) and [spatial](../../functions/tests/fixtures/filters-wide.b3rec) recordings test each bit in a separate 20 ms frame. Three visitors start at −1 m/s against fixed targets. Their categories match, differ by 32 bit positions, or differ with a shared +7 group and empty masks. The [native X velocities](../../functions/tests/fixtures/filters-wide.json) repeat for every bit, so `eachBit` stores the common triplet. [Both steppers on both broadphases](../../functions/tests/box-filter-width.test.ts) reproduce the 0, −1, 0 m/s results within 10⁻⁷ m/s and the closest ray's hit ID and 0.3 fraction to seven decimal places.

Frame 65 checks 24 pairs with empty masks and group +42. For each creation order and target type the measured visitor speeds cover category presence on neither shape, visitor only, target only and both. PhysJS and Box2D always honor the positive group. Box3D 0.1.0 misses 12 pairs. Its [tree queries](https://github.com/erincatto/box3d/blob/v0.1.0/src/broad_phase.c#L362-L381) can discard a zero-category candidate before group testing. A static or kinematic target needs a nonzero category here. For two dynamic bodies it was the second created shape that needed one. Use a nonzero category on both shapes for portable behavior.

#### Native target pruning

Use `replayBoxRecording(bytes, { pairDiscovery: 'proxy' })` to reproduce positive-group pruning in Box3D. The default `'groups'` keeps the documented symmetric override. The native tree first tests the candidate’s category. A zero-category proxy can find a nonzero target but cannot be found as a target. When two buffered proxies would produce the same candidate, the native broadphase prefers a dynamic query over a non-dynamic one. For two dynamic proxies it prefers the lower tree index. With just one buffered proxy, only that proxy initiates the search.

The [proxy tests](../../functions/tests/box-proxies.test.ts) match all 24 cases in frame 65 on sweep and tree, with TypeScript and WASM. A separate [native image](../../functions/tests/fixtures/box-proxy.b3rec) contains active pairs, pending movements and 48 sphere bodies. The [48 output rows](../../functions/tests/fixtures/box-proxy.csv) cover both single-query directions, two simultaneous movements, established pairs and static or kinematic targets moved into position. All 96 velocities match within 10⁻⁶ m/s.

`decodeBoxSnapshot` returns the original leaf indices, fat bounds, moved flags and pair membership in `proxyState`. Pass that state alongside the other bindings to `replayBoxCommands` for an initial image. For a retained frame use `proxyState: replay.proxyHistory.get(index)!` with the other bindings for that frame. History is bounded by the replay capacity. The option applies to discrete positive-group contact discovery. Sensors retain their own mask test. Query and sweep filters remain separate.

With `pairDiscovery: 'proxy'`, the recorded trees supply the actual leaf indices, including holes left by retired branches. All shapes compete for those indices, even shapes outside positive groups. Motion beyond a fat bound queues the leaf, including a transform that leaves and returns within a frame. Attachment edits, disable and enable commands, and body type changes update the trees immediately. Native mass bookkeeping keeps sibling allocations and their warm impulses when the local frame is unchanged. A centre or axis change clears stale local anchors. Public PhysJS shape replacement still invalidates the changed geometry.

The [turnover tests](../../functions/tests/box-proxy-slots.test.ts) use eight bodies and twelve balls. Two lanes have two attachments per owner. All shapes have group +42 and empty masks. After disabling all owners, a different reactivation order assigns leaf 21 to a shape that previously had leaf 0. With [zero categories on the left](../../functions/tests/fixtures/slots-0.csv), the first pair then misses and the approaching ball retains 0.5 m/s. Ordinary group filtering stops it. Three shape slots are next reused with new generations. Other commands temporarily retype or disable four owners. A second [high-bit control](../../functions/tests/fixtures/slots-1.csv) uses category bit 63 on both sides.

Both steppers matched every Box3D leaf and contact slot in 384 shape samples across the two ten-frame runs and [two](../../functions/tests/fixtures/slots-0-5.b3rec) [populated](../../functions/tests/fixtures/slots-1-5.b3rec) starts before frame five. The [planar control](../../functions/tests/fixtures/slots-planar.csv) checks 120 contact slots using Box2D shape ordering. Linear speed and spin errors stayed below 5 × 10⁻⁸ m/s and rad/s. Normal impulse errors stayed below 6 × 10⁻⁶ N s. The previous ordinal model missed the contact status in 30 of the 120 mixed-category samples from construction, with speed differences up to 0.501 m/s. Opposite-stepper restarts matched the uninterrupted checksums and impulse reports.

Each retained proxy checkpoint includes the tree, reusable nodes, pending moves and native multi-shape attachment order in `traversal`. This costs space proportional to all tree nodes. Pass the matching shape bindings, filters and mass state when restarting after an edit. Earlier checkpoints without trees still accept command-order discovery. Standalone `decodeBoxSnapshot` retains traversal by default for later use. Explicit `pairDiscovery: 'groups'` and ordinary end-to-end replay skip that extra import. Compound child order, sleeping set permutations and near-equal bounds can still change discovery. A large mixed positive group compares every zero-category member against the nonzero members.

### Query results at command time

Both replay functions return `queries` in stream order. Each `BoxQuery` carries its kind, original `filter`, projected `groups` and `afterFrame`, the number of completed recorded steps at the command. Queries before the first step have index zero. This array persists even when the frame history reaches capacity. `inspectBoxRecording(bytes).queryTags` maps each recorded Box3D key to its original ID and label. A tagged query also has a `tag` field.

```ts
import { readFileSync } from 'node:fs';
import { replayBoxRecording } from '@danielsimonjr/physjs';

const bytes = readFileSync('functions/tests/fixtures/queries.b3rec');
const { queries } = replayBoxRecording(bytes);
for (const q of queries) {
  if (q.kind !== 'castMover') continue;
  console.log(q.tag?.name, q.native.fraction, q.evaluated.fraction);
}
```

- `native` contains the recorded results. Overlaps, ray casts, shape casts and mover planes retain the callback order and return values. Closest-ray misses have no hits. For `castMover`, read the final fraction directly. Box3D also records a list of per-shape filter decisions in `native.hits`.
- `evaluated` runs a fresh PhysJS query on the world at that command. Hits have PhysJS collider handles, plus a native `shapeId` where a binding exists. One native mesh or compound can produce several PhysJS hits. Multi-hit casts sort by travel fraction and include all intersections, even when the original callback stopped early. Query replay never invokes user callbacks. Mover casts exclude native IDs explicitly rejected by their recorded filter.
- Positions and translations are in metres. Bounds are absolute. Proxy points and mover plane points are relative to the query origin. A point cloud can have zero radius or be flat. Box3D can record multiple planes per shape. PhysJS evaluates the closest plane of each collider at overlap. Native enlarged tree bounds, speculative contacts and initial-overlap rules can yield different results.

The [Box2D](../../functions/tests/fixtures/queries.b2rec) and [Box3D](../../functions/tests/fixtures/queries.b3rec) captures start with three fixed balls of radius 0.5 m at X = 4, 7 and 10 m. The filter excludes the third. A 10 m ray from X = 1 m first hits at fractions 0.25 and 0.55. The second closest-ray probe at Y = 2 m misses. Replayed shape and mover casts use [5 mm linear slop](QUERY_INDEX.md#endpoint-rotations-and-sweep-tolerances). A square cloud with half-width 0.25 m and radius 0.125 m first hits at 0.213 in PhysJS and 0.213000014 in each native engine. A vertical capsule with endpoints at Y = ±0.3 m and radius 0.25 m reaches 0.2255 and 0.225500017 respectively. Excluding the first ball in Box3D gives 0.5255 in both engines. A mover already touching can encroach by another 5 mm if its cores remain sufficiently far apart. Placing the capsule at X = 3.35 m yields the same plane penetration of 0.1 m to within 0.1 μm. The [tests](../../functions/tests/box-queries.test.ts) also compare the ray results after each live geometry replacement.

### Querying native shapes across frames

Use `boxSceneQueries(world, bindings)` to read current poses, IDs and materials. `createBoxQueryIndex(world, bindings)` captures all three together. A decoded snapshot or replay supplies both required maps, `shapeFilters` and `surfaces`. After seeking, pass the maps from that frame. The PhysJS snapshot alone does not contain the native bindings.

```ts
import { readFileSync } from 'node:fs';
import { createBoxQueryIndex, replayBoxRecording, seekFrame } from '@danielsimonjr/physjs';

const bytes = readFileSync('functions/tests/fixtures/query-features-1.b3rec');
const replay = replayBoxRecording(bytes);
const index = createBoxQueryIndex(replay.world, replay);
seekFrame(replay.world, replay.history, 1);
index.refresh({
  shapeFilters: replay.filterHistory.get(1)!,
  surfaces: replay.surfaceHistory.get(1)!,
});

const hit = index.raycast([6.8, 4, 0.8], [0, -1, 0], 7);
console.log(hit?.childIndex, hit?.triangleIndex); // 3, 1
console.log(hit?.userMaterialId === 0xfedcba9876543215n); // true
```

The live and captured views expose `raycast`, `raycastAll`, `shapeCast`, `shapeCastAll`, `overlap`, `pointQuery` and `queryAabb`. Use the [ordinary argument order](QUERY_INDEX.md#query-methods) with the world omitted. To select native categories, pass `filter: { categoryBits: 1n, maskBits: 1n << 55n }` in the options. The default category is bit zero in Box2D and all bits in Box3D. Both default masks accept every category. Native masks work alongside PhysJS exclusions and predicates. The index retains its capture until `refresh()` succeeds. Its `size` counts enabled colliders.

- Each result includes a PhysJS `body` and `collider`. A bound result adds `shapeId` including its generation and `userMaterialId` from the active surface, both as unsigned 64-bit bigints. Box3D adds a zero-based `materialIndex`. A local collider without a binding remains individually selectable.
- A compound result also has `childIndex`. Mesh instances each have their own `triangleIndex` numbering. A height-field hole reserves two triangle numbers. The indices belong to the native runtime geometry, which can reorder authored triangles. Older checkpoints without part indices still load and leave unknown indices absent. A change into a primitive clears the obsolete indices.
- By default, a ray or sweep returns the earliest hit per native shape. The closest ray skips initial hits **after** grouping, so starting inside a compound skips that entire shape. Set `skipInitial: false` to include it. All-hit rays and shape casts include initial hits by default. Ray fractions refer to a finite `maxDistance` and are absent on unbounded rays. Sweeps use 5 mm linear slop unless you supply a different value or a `skin`.
- Overlaps report the first matching collider per shape in handle order. Its material identifies that representative part. Use `perCollider: true` to inspect all matching children or triangles for any of these queries. For an existing command transcript, `firstBoxHits(query.evaluated.hits)` keeps the first hit in each shape without changing the source. Each unbound hit remains separate.
- Box3D 0.1.0 can report zero for an inapplicable index on a ray and −1 on a sphere cast. `query.native.hits` preserves those raw values. The evaluated and scene results omit inapplicable fields, leaving index zero unambiguous. Overlap callbacks in the native API report only the parent shape. PhysJS derives the additional fields from the selected collider.

The [command recording](../../functions/tests/fixtures/query-features-0.b3rec) and [populated recording](../../functions/tests/fixtures/query-features-1.b3rec) exercise two instances of a mesh, a sparse height field, stacked compound children, slot-zero material changes, shape replacement, and deletion followed by reuse of the same slot. Each recording contains 144 queries. The [tests](../../functions/tests/box-scene.test.ts) compare 112 cast hits and 21 overlap IDs in the [native trace](../../functions/tests/fixtures/query-features.txt). Grouped live, indexed and replay results agreed on shape IDs, applicable part indices and cast materials, with fraction errors below 4.5 × 10⁻⁸. The closest ray starting inside the upper sphere reached the next shape at fraction 0.471428573. For repeatability the populated fixture clears three unused geometry addresses in the raw shape records. Its registry and all query payloads are unchanged.

### Querying a Box3D body at another pose

Use `bodyAt` on either query view to test a placement without moving the body, updating the broadphase or waking its neighbors. Supply a PhysJS body handle and the absolute position of the original Box3D body origin. The optional quaternion `rotation` uses WXYZ order and defaults to identity. The view copies this pose when bound. To preserve an imported body's offset center of mass and principal axes, pass the decoded snapshot or replay directly as the bindings. After seeking to frame `i`, include `bodyFrames: replay.bodyFrameHistory.get(i)!` alongside the two maps above.

```ts
import { readFileSync } from 'node:fs';
import { createBoxQueryIndex, replayBoxRecording } from '@danielsimonjr/physjs';

const replay = replayBoxRecording(readFileSync('functions/tests/fixtures/body-transform.b3rec'));
const index = createBoxQueryIndex(replay.world, replay);
const body = replay.bodies.get(4294967297n)!;
const target = index.bodyAt(body, { position: [0, 0, 0] });
const ball = { type: 'sphere', radius: 0.2 } as const;
const origin = [0.75, 3, 0];
const travel = [0, -6, 0];

console.log(target.castRay(origin, travel)?.distance); // 2.5 m
console.log(target.castShape(ball, origin, travel, { maxFraction: 0.4 })?.fraction); // 0.384167
console.log(target.overlapShape(ball, [0.75, 0.70024, 0])); // true
console.log(target.collideMover(ball, [1.42, 0, 0], { planeCapacity: 1 })[0]?.offset); // 0.02 m
```

- `castRay` and `castShape` return the closest hit or `undefined`. Supply a translation vector in meters. Each fraction refers to that full translation, even if `maxFraction` clips it to a value in [0, 1]. Rays include the far endpoint. Translating shape casts exclude it and use 5 mm linear slop. Set `canEncroach` for the extra slop permitted to a touching probe. A hit at the initial position has zero normal. Cast points are in world coordinates.
- `overlapShape` returns a boolean using a 0.5 mm tolerance. Both shape methods accept a finite spatial shape or a convex proxy with 1–64 local `points` and an optional nonnegative `radius`. Set the probe's `rotation` independently of the target. All four methods accept a native `filter` with 64-bit category and mask fields.
- `collideMover` takes a sphere or capsule, including a one- or two-point proxy with positive radius. It returns planes in reverse attachment order, up to `planeCapacity`. Each `normal` points toward the mover, `offset` measures penetration in meters and `point` is the obstacle's core point relative to the supplied mover origin, in world axes. Like `b3Body_CollideMover`, it tests standalone spheres, capsules and hulls, including boxes. It skips compound children, meshes, height fields and hulls containing the mover core.
- A body view includes sensors and can inspect a disabled body, even when the scene index is empty. An individually disabled PhysJS collider stays excluded. Live queries scan current colliders. The captured view groups its own records by owner on first use and retains them until a successful `refresh()`. A removed handle raises a stale-handle error on the live view and after refreshing a capture, even if another body reused its slot. Restoring the original generation and bindings makes the view usable again. `bodyAt` is spatial only.

The [populated recording](../../functions/tests/fixtures/body-transform.b3rec) contains four steps and a body disable. Box3D 0.1.0 omits direct body calls from the command stream. The [native results](../../functions/tests/fixtures/body-transform.txt) and [override poses](../../functions/tests/fixtures/body-poses.txt) therefore come from separate public API readouts. The fixture clears one unused hull address in the shape record. The [tests](../../functions/tests/box-body-query.test.ts) compare 216 casts, 144 overlap decisions and 36 mover calls on live and captured geometry after TypeScript and WASM stepping. All 156 hits matched shape and material IDs. Absolute fraction errors were below 5 × 10⁻⁷ and all 32 plane offsets agreed within 6 × 10⁻⁷ m. On parallel features the two solvers can select different points along the same face. The largest observed coordinate difference was 0.107 m. The tests bound separation along the normal to 3 × 10⁻⁶ m in those cases. Internal iteration counts and native tie order among coincident triangles are outside this comparison.

### Live geometry, mass and target transforms

The geometry setters replace planar circles, capsules, segments, polygons and standalone chain segments, or spatial spheres and capsules. The native ID stays bound to the first collider. Replacing a split surface retires the other parts. Segments owned by a chain accept material, subscription and filter edits. Replace the entire chain to change their geometry. Body hit switches affect the shapes attached at command time.

Geometry setters retain the existing body mass and inertia. The same applies to shape creation, removal and density changes when the recorded update flag is false. An explicit mass-from-shapes command or a later immediate update rebuilds mass from the current shapes. Rebuilds fit the combined centre and principal axes with `principalCompound`. A zero-density solid stays in the collision scene with `contributesMass: false` and placeholder density 1. Assigning positive density can activate it again. Repeating the current density leaves any override in force, even with an immediate update flag. A dynamic body with no mass contributors uses the PhysJS default infinite mass and inertia on rebuild. Changing any motion lock in Box2D also rebuilds mass. Box3D does this when a change locks the last free rotational axis or frees at least one previously fully locked axis.

A recorded target transform writes velocities for the specified duration. Those velocities persist until changed. Static and disabled bodies ignore it. Planar spin uses the shortest signed angle. Spatial spin uses twice the vector part of the shortest relative quaternion divided by the duration. Wake decisions use PhysJS linear and angular thresholds. Native code uses the fastest point on the body.

The same captures track a fourth ball at X = 20 m for nine 50 ms frames with two substeps and zero gravity. [Native rows](../../functions/tests/fixtures/queries.json) contain X position, X velocity, Z angular velocity, mass and Z inertia. The target moves it 0.25 m and rotates it 0.25 rad. Frame 2 overrides mass and inertia to 4 kg and 0.5 kg m² before a 1 N s impulse. Frame 3 changes its radius from 0.5 to 0.75 m, retaining that override. Frames 4, 6 and 8 recompute mass. Frame 5 adds a concentric radius 0.5 m ball and increases the larger ball's density from 2 to 3. Frame 7 removes the smaller ball. Both edits defer mass updates.

Across the first eight frames both PhysJS steppers agree with native X positions within 5.4 μm and X speeds within 8 × 10⁻⁸ m/s. The maximum spin errors are below 0.00018 rad/s in 2D and 1.1 × 10⁻⁷ rad/s in 3D. Frame 9 attaches an 18 m, 2 Hz spring to the first body with damping ratio 0.375, applies damping, a 2 N force and a 0.25 N s impulse 0.5 m above the centre. Both native engines reach X = 22.231741 m and 1.900500 m/s. PhysJS reaches 22.236887 m and 2.258333 m/s. The spring response differs substantially at this step size.

### Deferred mass and zero inverse response

A shape can already participate in queries while its body still has the previous mass. Box2D sets `b2_dirtyMass` when inserting a shape with `updateBodyMass` disabled. Box3D has no equivalent flag. Both snapshot readers preserve the stored centre, mass and inertia until the recorded update. The planar reader holds contributing solids on a flagged body out of automatic mass updates. The spatial reader uses the stored mass even if its geometry would give another mass. A matching frame alone cannot distinguish a deferred spatial edit from an explicit override. PhysJS does not reproduce the Box2D debug assertion for stepping with the flag still set.

When native mass and inverse mass are both zero, `getMass` returns `Infinity`. The body stays dynamic, retains its velocity, and responds to damping. Gravity, forces and linear impulses give zero linear acceleration or change in speed. A queued force can act if a rebuild gives the body mass before integration. A native all-zero inertia tensor similarly gives zero angular response while allowing existing spin. Motion locks still constrain spin. Negative mass and inconsistent zero inverse data are rejected. A positive semidefinite spatial inertia with a zero determinant gives zero local inverse response across all three axes, including the axes with positive moments.

The PhysJS world stores the effective gravity scale, zero on a body without mass. Replay keeps the configured scale in `inactiveGravityScales` by PhysJS body handle. Setting gravity scale while mass is zero updates that saved value. A positive mass restores it. For a checkpoint, keep `result.massHistory.get(index)` alongside the matching `history` frame. It contains `bodyFrames`, `pendingMass`, `inactiveGravityScales` and `pendingWorldInertia`. Spread it into the options of `replayBoxCommands` when playing a continuation on the restored world. Other native bindings and world settings must still describe that checkpoint. Ordinary PhysJS stepping uses the stored effective values and has no knowledge of future Box commands.

Box3D 0.1.0 changes the local inverse inertia on a manual override. An angular impulse uses the new value immediately. Torque and off-centre linear impulses can use the previous world-space inverse tensor until a transform, mass rebuild or active step refreshes it. Replay carries this column-major tensor in `pendingWorldInertia`. Snapshot differences below 10⁻⁵ of the largest matrix entry are treated as single-precision rounding. During playback the solver uses the pending world tensor in contact and joint rows for the remainder of the frame. A transform command refreshes the tensor immediately. Outside playback, PhysJS uses the current principal moments.

#### Rank-deficient and cached spatial inertia

The [ordered torque capture](../../functions/tests/fixtures/mixed-torque.b3rec) changes the moment of inertia from 0.5 to 2 kg·m² before applying 5 N·m around Z with angular damping 0.5 s⁻¹. Each 40 ms frame uses four passes. The previous world tensor acts on each restored torque load in the first frame. Both steppers match the native speed of 0.39702475 rad/s within 0.0000001 rad/s. The second frame uses the current tensor. PhysJS damps the new acceleration with the previous velocity, giving 0.487945 rad/s against 0.488439 rad/s in Box3D.

The [Box3D recording](../../functions/tests/fixtures/singular-inertia.b3rec) starts with three 2 kg bodies spinning at (0.125, −0.25, 0.375) rad/s. The first two have a rank-two diagonal tensor and a rank-two coupled tensor. Later edits include a rank-one outer product, a positive diagonal tensor and a rebuild from the sphere. Every 10 ms frame applies torque, an angular impulse and an off-centre linear impulse. The [native samples](../../functions/tests/fixtures/singular-inertia.json) give centre position, velocity and spin in XYZ order. Across the initial state and six frames, both steppers stay within 0.4 μm, 10⁻⁸ m/s and 7 × 10⁻⁸ rad/s per component. The [tests](../../functions/tests/box-singular-inertia.test.ts) resume from frame two and verify the final checksum.

In the [second recording](../../functions/tests/fixtures/cached-inertia.b3rec), a body moving at 1.5 m/s encounters a frictionless sphere or a distance joint with the same 0.5 m moment arm. After a manual inertia change from 0.5 to 2 kg m², both constraints produce 0.75 m/s and 1.5 rad/s. Repeating the transform before stepping changes the result to 0.3 m/s and 0.6 rad/s. The [two-frame samples](../../functions/tests/fixtures/cached-inertia.json) store X speed and Z spin for each constraint in that order, first with the cached tensor and then with the refreshed tensor. Maximum differences are below 1.2 × 10⁻⁶ m/s and 4 × 10⁻⁷ rad/s.

For an otherwise identical [zero inverse mass run](../../functions/tests/fixtures/spin-only.b3rec), linear speed stays at 1.5 m/s. Both the joint and the contact spin the body at 3 rad/s in the first frame. The [native speeds](../../functions/tests/fixtures/spin-only.json) and both PhysJS steppers agree within 0.00005 rad/s over both frames. A rotor with zero linear response still participates in joint and contact rows and connects the worker islands it drives.

A manual mass edit preserves the sleep timer. In [Box2D](../../functions/tests/fixtures/sleeping-inertia.b2rec) and [Box3D](../../functions/tests/fixtures/sleeping-inertia.b3rec), a sleeping 2 kg ball stays asleep through a change of moment from 0.5 to 2 kg m². The planar recording shifts the centre up by 0.25 m. After 10 ms an impulse of 1 N s along X applied 1 m above the centre wakes the ball. The [restart tests](../../functions/tests/box-sleeping-inertia.test.ts) reproduce the final spin of −0.5 rad/s in 2D and −2 rad/s in 3D within 10⁻⁷ rad/s. Reframing temporarily copies the sleep flags and timers of all body slots. A centred edit with unchanged principal axes skips this copy.

Replay checks the determinant using single-precision arithmetic. Box3D 0.1.0 inverts only above 1000 times the smallest positive normal binary32 value. In a native diagonal probe with three equal moments, 2 × 10⁻¹² kg m² gave zero response and 3 × 10⁻¹² kg m² gave a nonzero inverse. Results near zero can depend on floating-point contraction and rounding. PhysJS represents a singular tensor as three infinite principal moments for the response. Replay does not retain the individual nonzero entries, so `rawInertiaTensor` is absent after a recorded mass command. A direct `setMassProperties` call keeps them.

The [planar](../../functions/tests/fixtures/deferred-mass.b2rec) and [spatial](../../functions/tests/fixtures/deferred-mass.b3rec) recordings start under −2 m/s² gravity along Y with a deferred first ball, a deferred second ball on a moving body, a zero-density ball and a 3 kg body with zero inertia. All balls have radius 0.5 m. The first two bodies receive impulses before their explicit mass rebuilds. The third changes damping, gravity scale and density, loses its last shape, then regains one through a motion-lock change. The fourth receives a 1 N m torque for 20 ms. Its initial spin of 0.75 rad/s remains unchanged in Box2D and rises to 0.940985918 rad/s in Box3D. Two later off-centre impulses verify when the cached inverse tensor expires.

The [native samples](../../functions/tests/fixtures/deferred-mass.json) store each body's XY mass centre, XY velocity, Z spin and mass, starting at frame zero. Over eight 20 ms frames with two substeps, [both steppers](../../functions/tests/box-deferred-mass.test.ts) match positions within 3.8 μm, linear speeds within 2 × 10⁻⁷ m/s, spins within 2.5 × 10⁻⁶ rad/s and finite masses within 10⁻⁷ kg. Resuming from frame 3 with a pending density update produces the same final PhysJS checksum as uninterrupted playback.

### Body origins and mass frames

Box authors shapes and joint anchors in a body frame whose origin can be anywhere. PhysJS integrates each dynamic body at its centre of mass along its principal axes. `getPosition` returns this centre and `getLinearVelocity` its velocity. For the native origin and orientation, use `getBoxBodyPose`. The returned position has two or three components. Rotation is a one-element angle in 2D or a WXYZ quaternion in 3D.

```ts
import { readFileSync } from 'node:fs';
import { getBoxBodyPose, getPosition, replayBoxRecording, seekFrame } from '@danielsimonjr/physjs';

const bytes = readFileSync('functions/tests/fixtures/mass-frame.b3rec');
const result = replayBoxRecording(bytes, { integrator: 'angular-momentum' });
const body = result.bodies.get((1n << 32n) | 1n)!;
const finalPose = getBoxBodyPose(result.world, body, result.bodyFrames);
const { index } = seekFrame(result.world, result.history, 2);
const framePose = getBoxBodyPose(result.world, body, result.bodyFrameHistory.get(index)!);
const massCentre = getPosition(result.world, body);
```

`bodyFrames` is keyed by PhysJS body handle. A missing entry means the two frames coincide. Each `BoxBodyFrame` contains a local XYZ centre and the WXYZ orientation of the mass axes in the authored frame, padded even in 2D. `bodyFrameHistory` retains these mappings for exactly the same frame indices as `history`. Keep them with exported snapshots if you need native poses later. For manual playback, pass the complete `decodeBoxSnapshot` result to `replayBoxCommands`. It includes `pendingMass`, the PhysJS solid handles temporarily excluded from automatic mass calculation because of a deferred edit or a mismatch between recorded and geometric mass frames. These handles rejoin the next native mass rebuild. Moving a frame on a manually supplied world requires native bindings for all affected joints.

During a refit, replay transforms local shapes, chain vertices, ghost neighbours and joint frames to preserve their world geometry. A transform command specifies the authored origin. A target command aims at the corresponding world mass centre. Both engines transport linear velocity by ω × Δcentre on geometric rebuilds. Only Box2D does so on explicit mass overrides. The importer checks the agreement of stored world and local centres. It treats up to 1 μm of centroid residual on a single solid as zero and accepts tensor asymmetry up to one part per million of the geometric mean of the two diagonal entries. See [rank-deficient inertia](#rank-deficient-and-cached-spatial-inertia) for tensors with zero principal moments.

The [planar](../../functions/tests/fixtures/mass-frame.b2rec) and [spatial](../../functions/tests/fixtures/mass-frame.b3rec) recordings start with a radius 0.5 m ball of density 2 at local (0.75, 0.25). Ten 20 ms frames with four substeps exercise a target transform, an explicit mass of 4 kg at (−0.25, 0.5), an impulse at the origin, a second ball at (−0.5, −0.375), deferred and immediate density changes and removal. A second body stays tethered at its authored origin while its centre moves. In 2D it also carries two chains, one created during recording. Against the [native rows](../../functions/tests/fixtures/mass-frame.json), [both steppers](../../functions/tests/box-mass.test.ts) reproduce the tracked origin, centre and first ball position within 3.4 μm, velocity within 6.1 μm/s, spin within 1.2 × 10⁻⁶ rad/s and mass within 10⁻⁷ kg.

A separate Box3D body has diagonal inertia (2, 2, 3) kg m² and symmetric XY terms of 0.5 kg m². A 0.15 N m s X impulse produces initial angular velocity (0.08, −0.02, 0) rad/s. After 0.2 s Box3D reports a Z component of −0.00019999966 rad/s. Default semi-implicit Euler keeps it at zero. Selecting `integrator: 'angular-momentum'` on `decodeBoxSnapshot` or `replayBoxRecording` reproduces all three components within 6 × 10⁻⁸ rad/s across these samples. This integrator runs in TypeScript even when a WASM stepper is supplied.

### Supported geometry

Both dimensions support arbitrarily oriented capsules and their degenerate ball case. Planar recordings also support circles, segments, standalone chain segments with ghost vertices and convex polygons with optional rounded borders. The planar decoder also restores complete open and loop chains, per-segment materials and chain removal. Supply a `chains` map for chains present at recording start. Returned `chains` maps stored chain IDs to live PhysJS chain handles. The [chain capture](../../functions/tests/fixtures/chain.b2rec) has a 6 m open chain with two segments and endpoint ghosts plus a triangular loop. Across three frames, segment friction changes from 0.5 to 0.875, all loop frictions change from 0.25 to 0.5, and the loop is removed. Seeking the history restores the segment materials and topology in each frame.

Box3D recordings support spheres and registry hulls, scaled meshes and quantized height fields. PhysJS rebuilds the convex hull from points. Meshes and grid cells become individual two-sided triangles with the recorded winding and diagonal. Hole cells contribute no faces. Negative scale along an odd number of axes reverses the mesh winding. The [material capture](../../functions/tests/fixtures/materials.b3rec) uses a reflected two-triangle mesh, a height field and one sphere with a single material override. Five downward rays selected the recorded friction sequence of 0.25, 0.75, 0.25, 0.75 and 0.25. Mesh indices select individual triangles and height-field indices select both triangles in each cell. Native adjacency, edge flags, tree topology and contact caches are not transferred. A grid with no surface is rejected.

Box3D static compounds use the 64-bit layout. Each compound becomes one group of colliders for its capsules, hulls, meshes and spheres. The decoder applies each local transform, nonuniform mesh scale and child material, including shared hull and mesh references. It discards the native tree and rebuilds the geometry in PhysJS. A [compound capture](../../functions/tests/fixtures/compound.b3rec) checks a horizontal capsule, two instances of the same box hull with one rotated by 90 degrees, a sphere and a scaled twelve-triangle mesh. Downward rays from y = 3 m at z = 0.125 m and x = 0, 4, 8, 12 and 16 m hit heights of 0.21650624, 0.5, 1, 0.61237240 and 1.25 m in Box3D. PhysJS agreed within 0.2 μm for each ray.

### Independent captures

[Tests](../../functions/tests/box-recording.test.ts) read six motion and impact files produced directly by the native libraries. The two `impact` captures repeat the [hit experiment](COLLIDERS.md#impact-comparisons) with a 2.5 m/s threshold and a Z-axis rotation lock on the second body. In 3D the first body also has its X rotation locked at creation. Both engines and PhysJS report one hit at 4 m/s. The `capture` pair starts before creating a body. The `bound` pair starts after creation. The [measured positions and velocities](../../functions/tests/fixtures/box-frames.json) are identical between the two runs of each engine.

To reproduce the captures, disable sleep and start with zero gravity. Use one dynamic circle or sphere of radius 0.5 m and density 2 at the origin with +X speed 1 m/s and zero friction. Set gravity to −2 m/s² along Y, set the recycling distance to 0.02 m and disable recycling on the body. Step five times at 0.02 s with two substeps. Before steps 2–5 respectively, set velocity to (2, −1), apply +1.75 N s along X at the centre, set gravity scale to 0.5, then apply +4 N along Y at the centre. Leave all Z components zero. Save the recording after the fifth step. The tests check each X and Y sample within 3e−8 m and 2e−7 m/s on both PhysJS backends. This experiment exercises command translation and free motion. It does not compare constrained trajectories.


[Geometry tests](../../functions/tests/box-geometry.test.ts) use two more native captures. With gravity disabled, create a dynamic box at x = 30 m with half-extents (0.5, 1) in 2D or (0.5, 1, 1.5) in 3D. Change density to 2 and restitution to 0.625. Move along +X at 2 m/s for two 50 ms frames with two substeps each. The measured masses were 4 and 12 kg. Both native libraries reported x = 30.1000004 and 30.2000008 m. Both PhysJS steppers matched within 1 μm.

The following closest rays start at y = 3 m and travel down 10 m after frame one. Distances are metres. The rounded planar face is 5 mm closer in the geometric PhysJS ray test. The recorded mesh has scale (2, 1, 0.5) and the height field has scale (2, 2, 1) with the second cell omitted. The tests check that friction reaches all twelve mesh triangles, then verify that removing the mesh before frame two removes every face.

| Engine and target | Start x, z | Native | PhysJS |
| --- | --- | ---: | ---: |
| Box2D diagonal capsule | 0 | 2.64644670 | 2.64644661 |
| Box2D segment | 3 | 6 | 6 |
| Box2D rounded polygon | 10 | 2.63000011 | 2.625 |
| Box3D diagonal capsule | 0, 0 | 2.75 | 2.75 |
| Box3D scaled box mesh | 11.5, 0.25 | 2 | 2 |
| Box3D compressed grid | 20.5, 0.25 | 2.62500954 | 2.62500954 |
| Box3D hole | 23, 0.25 | miss | miss |
| Box2D and Box3D moving box | 30, 0 | 2 | 2 |


### Body type changes and motion locks

Both recording formats store lock flags on the body. The decoder and command player preserve them on static and velocity-controlled kinematic bodies, while disabled and through a change of body type. Read them with `getAxisLocks`. A static body ignores recorded velocity commands. An imported lock survives the transition back to dynamic motion. By default, a direct `setAxisLocks` call requires a dynamic body and a direct `setBodyType` call clears the locks. [Options](MOTION.md#world-axis-locks) on both functions select the body-owned behaviour.

Default playback uses `motionLockTiming: 'physical'`. A locked axis cannot respond to a contact or joint impulse. To reproduce the native order of operations when comparing a recording, use the following options.

```ts
const settings = { constraintOrder: 'box', motionLockTiming: 'box' } as const
const result = replayBoxRecording(data, settings)
```

The optional mode lets a velocity command or constraint act along a blocked translation before integration. It keeps fixed rotation at zero inverse inertia. Each substep projects the locks before advancing positions and orientations. Relaxation can then leave a **nonzero velocity on a locked axis**. Box3D additionally zeros the locked components of dynamic bodies when writing back convex contacts, including during warm starting. Joints, mesh contacts and the graph overflow path use a different solve order.

Pass the same settings to `decodeBoxSnapshot` for an image containing residual velocities. Its return value carries the selected timing for `replayBoxCommands`. Preserve that option and the usual replay bindings when resuming a saved frame. The lock flags and velocities themselves travel in the world snapshot. Standalone steps and direct force or impulse helpers keep the ordinary PhysJS projection rules.

[Tests](../../functions/tests/box-locks.test.ts) compare ten recordings with [Box2D 3.2.0](../../functions/tests/fixtures/locks-b2.csv) and [Box3D 0.1.0](../../functions/tests/fixtures/locks-b3.csv). Six bodies include a distance joint and a touching pair. There are eight 10 ms steps, with two substeps on the seventh. In the [planar](../../functions/tests/fixtures/locks-forced-b2.csv) and [spatial](../../functions/tests/fixtures/locks-forced-b3.csv) runs with the lock along the applied load, step 5 leaves the joint body at −0.221319 m/s on X without moving it on X. The contact support retains −0.01354 m/s in Box2D and zero in Box3D. Default playback keeps both blocked speeds at zero.

Across these controls, TypeScript and WASM reproduce the flags and contact counts. Maximum component errors stay below 0.0000004 in metres, m/s and rad/s. Signed joint force errors stay below 0.000007 N in 2D and 0.002 N in 3D. These bounds cover the measured velocity edits, spherical shapes and aligned loads. They do not establish equivalence for oblique torques, contact and joint warm starts sharing one locked body, or changes to a mass frame during a substep.

### Disabled bodies in Box recordings

The decoder accepts disabled static, kinematic and dynamic bodies in the initial image and the `isEnabled` flag on creation. It restores disabled joints from solver set 1 and checks that at least one endpoint is disabled. Use `isBodyEnabled(world, body)` after `seekFrame` to inspect the recorded state. Body, shape and joint handles survive a disable. A joint resumes when both endpoints are enabled.

Replay handles `BodyDisable` and `BodyEnable` (0x36 and 0x37 in Box2D, 0x34 and 0x35 in Box3D). Box stores no velocities for disabled bodies. Replay therefore drops initial velocities on disabled creation and clears both velocities on each state transition. Repeating a command in the same state preserves the current motion. Direct PhysJS calls to `setBodyEnabled` preserve paused velocities.

While a body is disabled, replay validates but ignores velocity, awake, force, torque and impulse commands for that body. Pending loads from before deactivation stay on the body until it resumes or a recorded clear-forces command removes them. Shape queries omit the body, and its attached joints exert no forces while disabled.

The [Box2D](../../functions/tests/fixtures/disabled.b2rec) and [Box3D](../../functions/tests/fixtures/disabled.b3rec) captures use gravity zero, radius 0.5 m, density 2, and six 50 ms frames of two substeps each. [Native samples](../../functions/tests/fixtures/disabled.json) record enabled state, X position, X velocity and Z angular velocity in body creation order. The initial world contains a disabled static anchor at X = 10 m, its welded dynamic follower, a disabled dynamic ball at the origin with 8 N pending along X, and a disabled kinematic ball at X = 20 m. The first commands create another disabled dynamic ball at X = 30 m and request motion and loads on disabled bodies.

On frame 2 the original dynamic ball resumes with the pending force. Its measured X speed was 0.25464791 m/s in Box2D and 0.38197187 m/s in Box3D. A 3 N load applied before disabling it again survives frames 3 and 4. On frame 5 its speeds were 0.09549297 and 0.14323945 m/s. The weld releases when the anchor is disabled on frame 3. On frame 4 the follower is disabled, the anchor is enabled and moved to the measured follower position. On frame 5 the follower resumes under a 10 N load.

[Replay tests](../../functions/tests/box-disabled.test.ts) compare all samples on the TypeScript and WASM steppers. The free and kinematic trajectories agree within 1.2 μm and 2 × 10⁻⁷ m/s. The native solvers allow a small weld displacement after the frame 2 impulse. PhysJS holds the initial position and later corrects the offset to the recorded anchor. The follower differs by up to 1.22 mm and 0.0122 m/s in 2D, and 1.83 mm and 0.0183 m/s in 3D.

### Bullet switches and sleep policy

The default `continuousResponse: 'immediate'` retains compatibility with existing replays. Replay accepts dynamic body bullet flags at creation and later edits. The world continuous switch defaults to true and can be initialized with `options.continuous`. While enabled, a bullet triggers a [selective time-of-impact sweep](MOTION.md#selective-sweeps-and-predictive-contacts). One recorded substep may advance several shorter intervals. Only one history frame is saved per recorded step. Box3D playback sweeps bullets only and allows two selected bullets to collide. Box2D uses the native safety factor, including its creation value and later changes. The playback result's `safetyFactors` maps native body IDs to their final values. Fast non-bullets sweep against static shapes. Bullets also sweep against kinematic and non-bullet dynamic shapes.

For Box2D a predicted displacement plus the rotational arc of the farthest point must exceed the safety factor times the smallest shape extent. The comparison happens on each PhysJS substep. Box2D measures a whole frame and also considers the final velocity. In the [safety factor recording](../../functions/tests/fixtures/safety.b2rec) a non-bullet at 100 m/s travels 2 m through a 0.1 m radius static ball when its initial factor is 50. Setting it to 0.5 before repeating the shot catches the collision. Box2D stops the sweep at x = −0.195 m with 100 m/s remaining. PhysJS resolves the contact within the same frame at x = −0.2 m with zero speed.

[Captured bullet tests](../../functions/tests/box-body.test.ts) use matching 2D and 3D recordings. Fire a dynamic ball of radius 0.1 m from x = −1 m at 100 m/s toward a stationary kinematic ball of the same radius at the origin. Set gravity, friction and restitution to zero. Before each new 0.02 s frame reset the projectile's position and velocity. On frames 1 and 4 both switches are on, on frame 2 the projectile flag is off, and on frame 3 only the world switch is off. With either switch off both engines passed through to x = 1 m. With both on, Box2D 3.2.0 and Box3D 0.1.0 reported x = −0.195 m at 100 m/s. PhysJS resolved the collision at x = −0.2 m with zero final speed in the same frame.

The reader also applies recorded warm starting, sleeping and restitution threshold switches. A disabled global sleep switch wakes resting bodies. A dynamic body's native sleep flag and threshold map to `canSleep` and the two speed thresholds. By default PhysJS compares linear and angular speeds independently. Use [ordered island sleep](#ordered-island-sleep-and-body-events) to combine the speed of the fastest point with a position-correction estimate and transfer connected bodies together.

#### Angular integration during playback

The default orientation update uses the exponential map. With `rotationIntegration: 'box'`, semi-implicit Euler uses the normalized complex increment in 2D or normalized quaternion increment in 3D. If angular speed is ω and the substep lasts h seconds, the turn is atan(ωh) or 2 atan(ωh/2) respectively. Velocity integration limits the spin magnitude to π/(4 Δt) rad/s using the full frame duration Δt. A subsequent constraint impulse can add spin. Bodies with the native `allowFastRotation` bit skip the limit. Pass the returned `fastRotation` set of native body IDs when resuming command playback with host-supplied bindings.

```ts
import { createContactSimplexCache, replayBoxRecording } from '@danielsimonjr/physjs';

const simplexCache = createContactSimplexCache();
const run = replayBoxRecording(bytes, {
  rotationIntegration: 'box',
  continuousResponse: 'deferred',
  useContactDefaults: true,
  simplexCache,
});
console.log(run.world.steps, run.fastRotation.size, simplexCache.stats);
```

The [rotation tests](../../functions/tests/sweep-cache.test.ts) use a 20 ms frame with four substeps and spheres or circles of radius 0.18 m. Create two bodies before starting the recording and two during capture. Give each pair opposite settings of the exemption bit and speeds of +75 rad/s for the first pair and −75 rad/s for the second. The capped speeds have magnitude 39.26991 rad/s. All [eight angles and speeds](../../functions/tests/fixtures/fast-rotation.csv) agree within 0.5 µrad and 5 µrad/s across TypeScript, scalar and automatic WASM.

For the [impact positions](../../functions/tests/fixtures/swept-boxes.csv), use [Box2D](../../functions/tests/fixtures/swept-boxes.b2rec) and [Box3D](../../functions/tests/fixtures/swept-boxes.b3rec) with zero gravity and one 20 ms substep. Fire 32 boxes in each world at 100 m/s from x = −1.2 m toward fixed plates of half-extents 0.1 × 0.55 m. The projectile half-extents are 0.23 × 0.095 m. In 3D the plate and projectile half-depths are 0.4 and 0.155 m. Request a 0.2 rad initial turn around Z and use each engine's recorded starting orientation. Sweep eight offsets from 0 to 0.84 m at spins 0, 12, −25 and 45 rad/s.

| Recording | Stops and misses | Peak X difference with default turns | Peak X difference with Box turns | Verified sweep reuse with Box turns |
| --- | --- | ---: | ---: | ---: |
| Box2D 3.2.0 | 26 and 6 | 28.90 mm | 1.96 mm | 90 of 142 evaluations |
| Box3D 0.1.0 | 26 and 6 | 18.72 mm | 1.19 mm | 49 of 128 evaluations |

Both columns use deferred response. All hit decisions agreed with the native captures and [sweep caching](MOTION.md#reusing-a-search-during-a-continuous-step) left the final checksums unchanged on these recordings. The native engines refine a separating-axis root within a band. PhysJS advances using a conservative bound, so residual differences persist even with matching orientation updates.

#### Refining the time of impact

Set `toiRefinement: 'box'` on `replayBoxRecording` or `replayBoxCommands` to approximate the stopping point chosen by the Box engines. Select deferred CCD explicitly or through ordered replay. Keep the same option when restarting from an intermediate checkpoint.

```ts
const run = replayBoxRecording(bytes, {
  constraintOrder: 'box',
  toiRefinement: 'box',
  preContinuous(hit) {
    console.log(hit.shapeIdA, hit.shapeIdB, hit.fraction, hit.points[0].position);
    return true;
  },
});
```

The default `'conservative'` setting retains the original sweep. The optional pass checks the Box tolerance band even for a grazing shot that falls short of the conservative target. It tracks a separating axis through rotation and alternates bisection with secant estimates to place the core gap within 1.25 mm of the Box target. The solver checks the full geometry again after each projected root. The callback receives the updated fraction, point and normal and can veto the stop. This extra work is specific to recorded motion. Live scene sweeps are unchanged.

The target stays at the pose used for the deferred sweep. A diverging normal, ambiguous root, error outside the tolerance band or correction exceeding 1 cm of bounded core travel keeps the conservative hit. Initial overlap handling stays in effect. A reduced host margin can also prevent refinement. An additional hit requires a full-geometry witness entering the band from outside. A straight sweep without rotation can reach a flat minimum at zero normal speed.

[Replay tests](../../functions/tests/box-toi.test.ts) compare 128 shots from Box2D 3.2.0 and Box3D 0.1.0. The original [straight plates](../../functions/tests/fixtures/swept-boxes.csv) use the same Box turn settings as above. The [tilted plates](../../functions/tests/fixtures/tilted-plates.csv) use a 10 ms stationary step followed by 20 ms at 95 m/s along X, with boxes and capsules spinning between −36 and 33 rad/s. In 3D the plates rotate about a tilted axis. A second unobstructed world supplies the end poses for standalone native time-of-impact queries.

| Recording | Matched hit or miss decisions | Peak X error before refinement | Peak X error after refinement |
| --- | ---: | ---: | ---: |
| Box2D straight | 32/32 | 1.9505 mm | 0.098 µm |
| Box3D straight | 32/32 | 1.1831 mm | 0.076 µm |
| [Box2D tilted](../../functions/tests/fixtures/tilted-plates.b2rec) | 32/32 | 1.363 mm | 10.70 µm |
| [Box3D tilted](../../functions/tests/fixtures/tilted-plates.b3rec) | 31/32 | 5.562 mm | 4.30 µm |

The error columns compare shots with matching decisions. On those tilted shots, the refined motion fractions differed from direct native queries by less than 6.8 × 10⁻⁶. The 54 shared callback points and normals agreed within 5.5 µm and 3.5 × 10⁻⁵ per component. TypeScript and WASM matched on replay, including a checkpoint between the stationary and moving frames.

**Box3D tilted lane 30** illustrates why the extra pass keeps the conservative hit. Both the standalone native query and the recorded step missed a spinning capsule, which finished at X = 0.65 m. At fraction 184/256 the native shape distance query measured 7.496 mm of penetration, beyond the 5 mm target. PhysJS clipped the capsule at fraction 0.7043954 and X = 0.0883513 m with either setting. Including this different decision gives a maximum X difference of 0.562 m.

#### Fast impacts on segments and triangles

For recorded surfaces combine `toiRefinement: 'box'` with `sweepOrder: 'box'` to follow the original proxy order. A candidate at the current stop fraction can share an endpoint or triangle edge with an earlier candidate. If the full geometry confirms a tie within the Box tolerance band, the earlier candidate keeps the stop. A genuinely earlier hit can still replace it, so a callback may see several improving candidates from different shape IDs.

For a projectile approaching a chain, Box2D checks its starting side and approach before casting. This path lets an exposed endpoint stop a fast body even if a ghost vertex suggests a continuation. Standalone segments remain two-sided. Ordinary PhysJS sweeps and discrete manifolds keep their [chain ownership rules](COLLIDERS.md). Box3D rejects back approaches to wound mesh and height-field triangles. The optional pass visits the stored face indices of each standalone mesh or terrain in order, skipping any holes. Compound children use the recorded traversal described below.

The [surface tests](../../functions/tests/box-surface-toi.test.ts) cover [new worlds](../../functions/tests/fixtures/edge-impact-0.csv) and [populated images](../../functions/tests/fixtures/edge-impact-1.csv) with translating and rotating targets. Each recording fires 40 projectiles at 95 m/s. Position and angular errors refer to the end of the 20 ms shot.

| Engine | Native stops in new and populated scenes | Stops with default refinement | Stops with Box refinement | Maximum refined X error |
| --- | ---: | ---: | ---: | ---: |
| Box2D 3.2.0 | 33 + 33 | 26 + 26 | 33 + 33 | 2.63 µm |
| Box3D 0.1.0 | 32 + 33 | 32 + 32 | 32 + 33 | 14.35 µm |

Both steppers matched all 160 decisions and all 133 callback entries, including the shape IDs and order within each shot. Callback points agreed within 8 µm per component, normals within 9 × 10⁻⁵ and angles within 5.4 µrad. The native callback lists the target first. A restored PhysJS chain can have a higher handle than its projectile, so compare the shape IDs before orienting the normal. The [populated Box3D fixture](../../functions/tests/fixtures/edge-impact-1.b3rec) omits redundant in-process geometry addresses. The registry retains the meshes, hulls and terrain.

[Box3D lane 7](../../functions/tests/fixtures/edge-graze.csv) in the moving scene illustrates an extra hit. A separate world supplied the projectile's unobstructed end pose. Across 4,097 native distance samples per triangle, the smallest sampled gap was 5.294 mm. The native step and the direct query against triangle 3 both stopped at fraction 0.795797348, with a gap of 5.767 mm. The optional refinement admits this closing witness while the default sweep continues through the lane.

A separate [clearance sweep](../../functions/tests/fixtures/edge-tangent.csv) moves boxes horizontally past the upper edge of each surface. The nominal vertical gap grows from 5.05 mm to 6.41 mm in steps of 0.08 mm. The planar search includes the extra 1.25 mm band. Box2D and the optional replay both stop 16 of 18 shots. The last stop has a vertical normal and zero closing speed within roundoff. Its X coordinate differs by 8 µm between the two implementations. Box3D mesh sweeps retain tighter candidate bounds and both implementations let all 18 shots pass. The default replay lets all 36 shots pass.

#### Cost of spatial edge projections

When the spatial GJK search tests a two-point simplex, the Gram matrix has one entry, the squared edge length. The projection divides the negative dot product of the edge and its first point by that length squared. This preserves the determinant cutoff and the result of the one-entry MathTS solve. Higher-dimensional simplices still use the matrix solver. The [projection tests](../../functions/tests/gjk-edge.test.ts) compare both witnesses and the distance exactly, in both operand orders and across the unit pivot where MathTS changes its scaling.

In a paired Bun 1.4.2 run of default replay, the [empty](../../functions/tests/fixtures/edge-impact-0.b3rec) and [populated](../../functions/tests/fixtures/edge-impact-1.b3rec) Box3D scenes produced identical bytes across all five frames on TypeScript and WASM. The final checksums were `5d63aaf4` and `8ee5b43b`. Total process CPU time across the four replays fell from 39.08 to 28.78 seconds. Elapsed time fell from 92.94 to 47.11 seconds on a shared host. These figures describe this pair of recordings under variable load. The solver settings, sweep tolerances and history sampling stayed the same.

#### Choosing a Box3D child or triangle

When several children of one solid are within the tolerance band, visiting a different child first can reverse a component of the contact normal. With `toiRefinement: 'box'`, the decoder follows the compound's stored binary tree and retains each child's visit rank in `BoxShapeFilter.childOrder`. Every triangle in one mesh instance shares that rank. Face indices follow depth-first traversal inside each mesh. Two instances of a shared mesh can therefore select the same face number on different children.

A refined `preContinuous` callback can read `childIndexA`, `childIndexB`, `triangleIndexA` and `triangleIndexB` when available. These zero-based indices follow the same collider order as the native shape IDs and normal. Returning false rejects the whole parent pair, even if a different child could also have stopped the projectile.

```ts
// In tree-impact-0.b3rec, leave child 17 of the compound open.
const gateId = 4294967297n;
const openLeaf = 17;
const options = { sweepOrder: 'box', toiRefinement: 'box' } as const;
const initial = decodeBoxSnapshot(bytes, options);
const run = replayBoxCommands(bytes, initial.world, {
  ...initial,
  preContinuous(hit) {
    const child = hit.shapeIdA === gateId ? hit.childIndexA
      : hit.shapeIdB === gateId ? hit.childIndexB : undefined;
    return child !== openLeaf;
  },
});
```

Decode with the same options before replaying a populated image. For interior checkpoints, keep `shapeParts`, the corresponding `filterHistory` entry and [sweep ordering](#deferred-impacts). Old bindings without child ranks retain the original compound order. The decoder rejects cycles, invalid child IDs and incomplete ranks. Changing a compound to a primitive clears the child metadata.

[Reference tests](../../functions/tests/box-tree-impact.test.ts) compare [new](../../functions/tests/fixtures/tree-impact-0.csv) and [populated](../../functions/tests/fixtures/tree-impact-1.csv) Box3D 0.1.0 worlds. Each shot group uses a 28-child static compound with four instances of one 64-face mesh, plus a standalone panel that moves in the populated run. The native callback identifies only the parent shapes. Independent `b3TimeOfImpact` calls in public query order recovered the child and face whose point and normal matched that callback. A second run vetoed one compound and one panel hit.

Across 36 shots the earlier traversal selected a different child on 16. Both steppers matched all 36 child and face selections with the recorded tree. The largest X error fell from about 708 µm to under 0.54 µm. Maximum component errors were 0.86 µm in contact position and 4.5 × 10⁻⁶ in normal. The vetoed shots passed their targets and all other stops remained unchanged.

A [24-shot clearance sweep](../../functions/tests/fixtures/tree-clearance.csv) compares standalone hulls with compound children and standalone mesh triangles. A positive gap can exclude a child or face from the native bounds query even when the same gap would stop a projectile against an individual hull. Refined replay uses unpadded bounds for solid mesh faces and compound children, and includes the tolerance band for standalone convex shapes. The ordinary sweep stopped 16 shots. Box3D and refined replay stopped eight, including a standalone hull with 5.5 mm clearance.

PhysJS keeps conservative world bounds through rotation. Box3D can prune candidates using local bounds at the sweep endpoints. Rotating geometry, nearly coincident features and different sensor budgets can therefore produce different results outside these samples. Body motion and the order of unrelated native shapes still depend on the other replay settings.

### Deferred impacts

To reproduce the frame timing of [Box2D](https://github.com/erincatto/box2d/blob/v3.2.0/src/solver.c) and [Box3D](https://github.com/erincatto/box3d/blob/v0.1.0/src/solver.c), pass the following options to `replayBoxCommands` or `replayBoxRecording`.

```ts
const replay = replayBoxRecording(bytes, {
  continuousResponse: 'deferred',
  useContactDefaults: true,
  preContinuous: (hit) => !ignore.has(hit.shapeIdA) && !ignore.has(hit.shapeIdB),
});
```

Here `ignore` is a `Set<bigint | undefined>` of native shape IDs. Both options also work independently.

- Deferred replay measures motion over a whole recorded frame, including the speed at its end. The safety factor defaults to 0.5. Fast dynamic bodies sweep static shapes. Bullets also test non-bullet dynamic and kinematic shapes in their final poses. Both passes clip the position and orientation of the moving body, retaining velocity for the next contact solve. The target core distance is the larger of 5 mm and the sum of the shape radii less 5 mm. A smaller contact margin can reduce the permitted gap.
- Deferred sweeps, reduced-shape retries and the final orientation at a clipped fraction use normalized interpolation between frame orientations. The native planar blend is singular at opposite orientations. Deferred replay falls back to a constant angular rate for that case. A single pair of frame orientations cannot preserve multiple revolutions.
- `useContactDefaults` enables Box normal response, relaxation and friction timing even when the recording retains the default tuning. Without this flag, replay uses these settings after an explicit tuning command or when starting with nondefault tuning.
- `preContinuous` receives a [sweep witness](MOTION.md#sweeps-and-continuous-motion) plus native shape IDs when available. By default the normal follows increasing PhysJS collider handles. Select `sweepCallbacks: 'box'` to receive the fast shape second. Subscribers are nonsensor pairs with pre-solve enabled on either shape. A false return vetoes the candidate. As in Box3D, the 3D `preSolve` predicate is the fallback. Box2D uses separate predicates. A custom pair filter runs first. These functions come from the host. Keep them pure.

The [2D](../../functions/tests/fixtures/ccd-callback.b2rec) and [3D](../../functions/tests/fixtures/ccd-callback.b3rec) captures have zero gravity. Two balls of radius 0.1 m start at Y = 2.5 m. The kinematic target starts at X = 3 m and travels at 10 m/s. The bullet starts at X = 2 m and travels at 100 m/s. The target subscribes to pre-solve. Repeat the 20 ms frame in a native world with an accepting or rejecting callback. Box2D requires separate recording and callback runs. The native hit was X = 3.10249996 m with normal X = −1 in 2D and −0.99999994 in 3D. The accepted X was 3.00500011 m. A veto let the bullet reach 4 m. Both kept 100 m/s.

The [regression tests](../../functions/tests/box-continuous.test.ts) compare the two PhysJS steppers with these values, the four bullet switches, the safety factor and the 240 m/s filtered bullet. With both options, the latter matches the four native position samples per dimension within 0.34 µm, speeds within 6 µm/s and the contact transition counts on every frame. These bounds apply to the measured trajectories.

The [planar](../../functions/tests/fixtures/rotation.b2rec) and [spatial](../../functions/tests/fixtures/rotation.b3rec) rotating bullet recordings move a vertical capsule at 0.25 m/s and −3.75 rad/s toward a fixed ball at (0.915, 0.59) m. A 0.2 s frame uses four substeps. Both PhysJS steppers [clip the pose](../../functions/tests/endpoint-sweep.test.ts) within 0.5 mm and 0.0012 rad of the [native result](../../functions/tests/fixtures/box-rotation.json). Differences include the integrated free-flight orientation and the native impact tolerance. Earlier discrete contacts in a long sequence of substeps can change the motion before the deferred sweep.

### Recovering a zero-time impact

In deferred replay a projectile can start its sweep already intersecting the target's *final* pose. The first test uses the Box initial tolerance of 1.25 mm around the target core distance. A zero-time result can trigger a second sweep with a smaller shape centred on the projectile's geometric centroid. Its centre follows the original rotation about the body centre of mass. The reduced shape exists only for this test. The original collider, mass and velocity remain intact.

Use the moving **shape's** minimum extent `e`, even on a body with several colliders. For balls and capsules this is the radius. For polygons and hulls it is the smallest centroid-to-face distance, including the polygon's rounding radius. A rounded polygon uses its unrounded centroid.

| Pinned engine and target | Radius of the retry |
| --- | --- |
| Box2D 3.2.0 solid | Circle of radius `e / 4` |
| Box3D 0.1.0 mesh or height field | Sphere of radius `max(e / 2, 5 mm) + 5 mm` |
| Box3D mesh inside a compound | Sphere of radius `max(3 * e / 4, 20 mm) + 5 mm` |
| Box3D convex pair | No retry |

Only a strictly positive hit earlier than the current stop can clip the projectile. A second zero-time hit leaves motion unchanged for this pair. Box3D tests the wound front of each triangle. Box2D chains and Box3D triangles also reject near-parallel approaches that remain in front of the face. A native mesh, grid or compound contributes its earliest eligible sweep candidate, so a veto covers all its children. Pass the saved `shapeFilters` binding when resuming replay to preserve the compound flag.

On a retry, `preContinuous` receives the original IDs, the reduced shape's witness and `hit.recoveryRadius` in metres. An ordinary hit omits this field. Immediate replay and direct `stepContinuous` keep their existing response. Differences can remain at corners, in ghost-edge selection, in the angular bound used to identify fast bodies and in the integration of endpoint orientations. Native solver caches are independent of this test.

The [Box2D recording](../../functions/tests/fixtures/ccd-recovery.b2rec) and [Box3D recording](../../functions/tests/fixtures/ccd-recovery.b3rec) each use 14 independent bullet lanes in one 20 ms frame with zero gravity. Kinematic targets rise from Y = −2 m to 0 at 100 m/s. A ball of radius 0.2 m starts at Y = 0.15 m with velocity −20 m/s. It stops at 0.045 m against a segment, 0.1 m against a mesh and −0.25 m against another ball in 3D. Starting at 0.025 m puts the reduced core inside the floor too, letting the shot reach −0.375 m in both dimensions. A veto also permits free travel. A start at 0.196 m exercises the 1.25 mm tolerance. Further lanes use capsules, a box, an asymmetric rounded polygon, a small second shape on the same body, an offset centre and a 13.5 mm radius projectile.

The two additional static Box3D targets use a compound mesh and a 4 × 4 grid. To isolate the sweep, the native custom filter skips the first discrete pair and accepts the next test. Replay suppresses that discrete contact with `preSolve` and decides the sweep separately. The [native readings](../../functions/tests/fixtures/ccd-recovery.json) contain each callback's two shape indices, X, Y and normal components, followed by body-origin Y and vertical speed from separate accepting and vetoing runs. The [tests](../../functions/tests/box-recovery.test.ts) match all 28 final heights in each run within 0.1 µm and the speeds exactly on TypeScript, scalar WASM and auto-selected WASM. Across these captures the maximum height error was 0.065 µm and the maximum callback component error was 0.68 µm in position and 6 × 10⁻⁸ in normal. These measurements apply to these captures only.

### Sweep order on multi-shape bodies

The standard constant-spin sweep also handles near-tangential contact on long rotating faces. After eight advances the search can carry the separating plane with a rotating body. This gives a second conservative interval when the opposite edge moves much faster than the contact. In the [analytical test](../../functions/tests/box-ccd-bodies.test.ts), a 60 m bar orbits through 0.1 rad while a ball sits just above its centre. The face touches the ball at a rotation of 0.0025 rad. Both shape orders in both dimensions return the expected time fraction of 0.025 within 2 × 10⁻⁷. A shorter sweep ending at 0.0249 misses. The eight moving-target recordings also replay with the default rotation rule. Matching their native event order requires the options below.

Use `sweepOrder: 'box'` with `replayBoxRecording` or `replayBoxCommands` to visit the attached shapes on each fast body in native order. This selects deferred CCD when continuous motion is enabled. It works with `preContinuous` without collecting ordered sensor reports. The default `'legacy'` uses collider order. Setting `sensorTiming: 'box'` selects ordered sweeps automatically. Explicitly selecting immediate CCD or legacy sweeps while requesting native sensor order is an error.

```ts
const replay = replayBoxRecording(bytes, {
  sweepOrder: 'box',
  preContinuous: (hit) => Math.abs(hit.points[0]!.position[1]!) > 0.25,
});
const state = replay.sweepStateHistory.get(frame);
const shapeIds = state?.bodyShapes?.get(bulletHandle);
```

Each fast body visits its newest attached shape first. Geometry and filter edits can rebuild a proxy without changing its place in the body list. Removing and recreating a shape moves it to the front, even when it reuses a slot. Each accepted solid hit reduces the remaining sweep for all shapes on that body. A veto leaves the previous limit intact. Equal times at single precision keep the first accepted hit. By default the callback uses PhysJS handle order. The normal always points from A to B.

To continue after frame `i`, pass `sweepOrder: 'box'` and `sweepState: replay.sweepStateHistory.get(i)` alongside the matching restored world and command bindings. For `sensorTiming: 'box'`, pass only the combined `sensorState` described below. Both histories obey `capacity`. Each `BoxSweepState` stores target proxy traversal and a `bodyShapes` map keyed by PhysJS body handle for bodies with multiple bound shapes. Lists contain packed native IDs in sweep order. Loading the native image reads the original linked lists. Older sensor checkpoints without this field assume `shapeParts` bindings were supplied oldest first. Unbound shapes in a caller-supplied world follow the bound shapes in handle traversal order.

The [native readings](../../functions/tests/fixtures/bullet-order.txt) use one bullet with tips at Y = −0.8, 0 and 0.8 m, moving at 250 m/s for 20 ms from X = −1 m. Each lane has four sensors followed by a wall. The callback above vetoes the middle wall. Every shape has radius 8 cm. The first lane's tip is removed and reinserted before recording, so the initial order is lower, upper, middle. Replacing the middle tip puts its veto first. With the upper wall moved out of reach, the projectile reaches X = 2.745 m. Returning both outer walls to X = 1.6 m and replacing the lower tip gives a tied stop at X = 1.445 m and one callback.

The [tests](../../functions/tests/box-bullet-order.test.ts) cover creation from an empty world, populated images, body reactivation, geometry edits, early stops and generation reuse in both engines. Across 48 sampled frames the callback IDs and decisions matched all 80 native calls in order. The measured maximum errors were 0.217 µm in stopping position and 0.133 µm per witness coordinate. The speed and X normal matched. Switching between TypeScript and WASM with reversed binding insertion order preserved the remaining trace and final checksums. Box2D forbids simultaneous recording and callback registration, so its commands and callback measurements were captured in separate runs with identical inputs.

#### Target-first sweep callbacks

Set `sweepCallbacks: 'box'` to process native sweep decisions in target, projectile order. This selects [ordered deferred motion](#sweep-order-on-multi-shape-bodies). An explicit `sweepOrder: 'legacy'` or `continuousResponse: 'immediate'` is incompatible. The default `'handles'` preserves the original callback conventions. The option leaves discrete contact callbacks unchanged.

```ts
const replay = replayBoxRecording(bytes, {
  sweepCallbacks: 'box',
  customFilter(a, b) {
    if (!a.sweep) return true;
    return a.shapeId !== gateId || b.shapeId !== permittedProjectile;
  },
  preContinuous(hit) {
    return hit.shapeIdA !== oneWayWall || hit.normal[0] < 0;
  },
});
```

1. If either shape requests custom filtering, both arguments have `sweep: true` during the sweep. A is the target. The callback sees one representative collider per native shape before choosing a child or triangle. A wide proxy can trigger a call even when the geometry misses. Rejection skips the entire pair and leaves the current stop unchanged.
2. A subscribed improving hit calls `preContinuous` with the target's collider, body and shape ID in A and the fast shape in B. Its normal points from target to projectile. With [TOI refinement](#refining-the-time-of-impact), any child or triangle IDs follow this same order. Accepting the hit shortens the next sweep for every tip of this projectile. Vetoing it leaves the previous limit available to later targets.
3. Supply the same option and pure predicates when restarting. `decodeBoxSnapshot` retains the selected mode along with the starting sweep order. An interior restart needs the matching sweep state and filter bindings.

The [callback tests](../../functions/tests/box-sweep-callbacks.test.ts) compare eight two-tip projectiles per recording, including two ordinary fast bodies, six bullets, reactivation and shape slot reuse. They check every call and decision against single-worker native runs and switch from TypeScript to WASM immediately before launch.

| Engine and trace | Filter calls | Rejections | Impact calls | Vetoes |
| --- | ---: | ---: | ---: | ---: |
| [Box2D 3.2.0, creation](../../functions/tests/fixtures/interleaved-0-b2.csv) | 88 | 15 | 30 | 7 |
| [Box2D, populated](../../functions/tests/fixtures/interleaved-1-b2.csv) | 88 | 14 | 26 | 4 |
| [Box3D 0.1.0, creation](../../functions/tests/fixtures/interleaved-0-b3.csv) | 78 | 13 | 28 | 7 |
| [Box3D, populated](../../functions/tests/fixtures/interleaved-1-b3.csv) | 88 | 14 | 31 | 6 |

Across the four traces all 457 entries matched in order. The maximum X error over 32 projectiles was under 0.108 µm. Witness component differences stayed under 0.82 µm in position and 10⁻¹⁰ in normal. Each tip crossing three spheres inside one Box3D compound triggered just one custom filter visit. Box2D required separate command and callback runs.

Extra proxy visits for filters cannot generate impacts or consume sensor slots on their own. Conservative swept geometry still reaches the filter, including intermediate rotations the native endpoint query may omit. Proxy padding, sensor timing, multi-worker interleaving and calls during ordinary contact discovery can differ. These measurements cover isolated launches with no starting contacts.

#### Box2D velocity after clipping

With deferred replay and `toiRefinement: 'box'`, a Box2D body that stops at fraction *f* loses the gravity contribution for the remaining time. After choosing the earliest accepted impact among all attached shapes, replay subtracts `(1 - f) * dt * gravityScale * gravity` from velocity on each unlocked axis. Here `dt` is the whole recorded step, including all substeps. The correction leaves the clipped position, force impulses, torques and damping intact. A fully vetoed sweep retains the whole step's gravity. Box3D 0.1.0, immediate response and the default conservative sweep also retain it.

The [Box2D](../../functions/tests/fixtures/time-loss-b2.csv) and [Box3D](../../functions/tests/fixtures/time-loss-b3.csv) controls shoot nine balls twice. Each launch starts 1 m from a target centre at 100 m/s, except for one free flight. The runs include linear locks, a fast ordinary body, kinematic targets, positive and negative gravity scales, applied forces and a gravity change. The first 20 ms frame uses one substep and the next uses four. The [tests](../../functions/tests/box-time-loss.test.ts) also replay each [planar veto](../../functions/tests/fixtures/time-loss-veto-b2.csv) and [spatial veto](../../functions/tests/fixtures/time-loss-veto-b3.csv) with a filter rejecting every candidate.

For the first projectile the two engines stop at X = −0.394999981 m. Box2D returns vertical velocity −0.0604274869 m/s and Box3D returns −0.199999988 m/s. Applying the unused-time correction reduced the largest Box2D velocity component error across the accepted runs from 0.41832 m/s to 0.000014 m/s. The Box3D control stayed within 0.000014 m/s. The correction uses the fraction found by PhysJS, so errors in the impact time still affect velocity.

#### Launch bounds across consecutive Box2D sweeps

With `sweepCallbacks: 'box'`, the next sweep starts from the tight box left by an unblocked fast body. Creation, clipping and setting a transform restore a 20 mm speculative margin, even when reasserting the current transform. The margin can change which targets reach a host filter. Keep the matching `sweepState` or `sensorState` at restart. It contains the prior launch boxes, with zero Z extent in 2D. Older checkpoints without `launchBounds` reconstruct padded bounds on the first step.

In the [Box2D 3.2.0 capture](../../functions/tests/fixtures/launch-0.csv), four circles of radius 4 cm move at 100 m/s for three 20 ms steps. The targets have radius 3.5 cm and lie 12.5, 12.5, 11 and 14 cm off the respective paths. Reassert the projectile transforms before the third shot. Native filter call counts are 3, 1, 3. The [populated recording](../../functions/tests/fixtures/launch-1.csv) begins after shot one and reports 1, 3. Both PhysJS steppers reproduced the target order and measured bounds within 1 μm.

The filter still receives a real intermediate rotational impact outside the endpoint boxes. In the [blade control](../../functions/tests/fixtures/launch-blade.csv) Box2D makes zero visits. PhysJS calls the filter once and stops the 6 m blade at fraction 0.500391 unless the host vetoes the impact. The second bead lies outside the arc and receives no call. Floating-point differences at proxy boundaries can also change callback eligibility.

#### Rotated Box3D sweep candidates

With `sweepCallbacks: 'box'`, Box3D replay takes the union of the launch and arrival boxes of each fast convex source. Hulls, meshes, height fields and compounds use the [native parent box](#rotated-box3d-sensor-bounds) for candidate filtering. A blocked sweep or transform edit adds a 20 mm speculative margin to the next launch. A free sweep leaves its unexpanded endpoint as the next launch box. A body moving through the same clearance can therefore trigger different filter calls on successive frames.

Keep the corresponding `shapeFilters`, mass bindings and `sweepState` when resuming. With ordered sensor timing use `sensorState` instead. The optional `launchBounds` map stores world boxes by the first collider of each native shape. Older checkpoints reconstruct a speculative launch from the current pose, so decisions in the 20 mm band can differ on the first resumed sweep.

The [Box3D 0.1.0 tests](../../functions/tests/box-sweep-bounds.test.ts) use twelve projectiles at 150 m/s with 20 ms steps, one worker and `rotationIntegration: 'box'`. Each entry counts target-first custom filter calls. Two separate stress cases pass through the middle bank.

| Sweep | Earlier replay | Current replay | Native |
| --- | ---: | ---: | ---: |
| [Construction](../../functions/tests/fixtures/sweep-bounds-0.csv), three successive steps | 13, 24, 13 | 15, 23, 13 | 15, 23, 13 |
| [Mid-flight image](../../functions/tests/fixtures/sweep-bounds-1.csv), last two steps | 39, 17 | 23, 13 | 23, 13 |
| Gaps in twelve rotated compounds on step two | 0 | 12 | 12 |
| Beads near a spinning strip on step two | 13 | 1 | 1 |

On the full run the median changed from 13 to 15 and the maximum from 24 to 23. Across both recordings the two steppers match all 87 filter calls and ten impact decisions in order. The largest measured body-origin difference was below 0.26 µm.

A physical collision can occur between disjoint endpoint boxes. In the [rotating strip control](../../functions/tests/fixtures/sweep-bounds-spin.csv) both native bounds end before the padded sphere begins, but a 6 m strip crosses the sphere during the turn. Box3D reports zero sweep callbacks. PhysJS checks the intervening motion and calls the filter once. Acceptance clips the turn at fraction 0.46890054. A veto allows the full turn. This extra decision prevents the endpoint approximation from dropping a real impact.

#### Multiple projectiles and moving targets

For single-worker Box replay, use `sweepOrder: 'box'` and `rotationIntegration: 'box'` together to reproduce the order and endpoint rotation of moving targets. `constraintOrder: 'box'` already selects Box rotation. The sweep option alone leaves the integration method unchanged.

The native solver first clips ordinary fast bodies against stationary obstacles. It then processes bullets against the final poses of stationary, kinematic and non-bullet dynamic targets. A target can cross the path of a bullet midway through the step, finish clear and generate no impact. Each pass follows the awake solver array. Disabling, sleeping or removing a body moves the last awake body into the vacant slot. Reawakening or enabling a non-static body appends it. This makes even a kinematic target's removal capable of changing the order of bullet callbacks. A transform and zero velocity leave a sleeping body asleep in ordered replay. Nonzero velocity wakes it.

Ordered sweeps rebuild moving target trees after the discrete contact pass. Box2D retains adjacent siblings as it collects the moved branches. Box3D partitions enlarged branches in depth-first order. The new traversal applies before clipping bullets in the same frame.

`BoxSweepState` now includes `awakeBodies` in PhysJS handles, a native ID to handle map named `bodies`, the IDs allowed fast rotation and the planar safety factors. On restart, the sweep state or combined sensor state supplies these bindings. When passing `bodies`, `fastRotation` or `safetyFactors` explicitly, use the matching frame. Recycled IDs in the original image or the final bindings can refer to a different generation. Older checkpoints without `awakeBodies` fall back to the supplied body binding order.

The [native readings](../../functions/tests/fixtures/ccd-bodies.txt) use seven projectile lanes, one kinematic and one dynamic capsule rotating at ±32 rad/s, and two kinematic balls moving into or through the path. Six extra translating and rotating capsules compete on a single lane in the last layout. The [tests](../../functions/tests/box-ccd-bodies.test.ts) exercise loaded images and recorded creation, velocity and type changes, body removal, sleep, reactivation, vetoes and slot reuse. Both steppers preserve the callback trace and final checksum when changing backend at a checkpoint before removal or with a projectile disabled.

| Sample 1, layout 0 | Box2D 3.2.0 final X in m | Box3D 0.1.0 final X in m |
| --- | ---: | ---: |
| Kinematic ball ending on the path | 1.545000 | 1.545000 |
| Kinematic capsule turning at +32 rad/s | 2.303681 | 2.272212 |
| Dynamic capsule turning at +32 rad/s | 2.303681 | 2.272213 |
| Kinematic ball ending 0.5 m beyond the path | 4.000000 | 4.000000 |

Across 64 sampled frames all 464 callback IDs and decisions matched in order. All 784 reported awake slots and 448 projectile speeds matched. Maximum position errors were 0.551 µm for a projectile, 0.177 µm per coordinate for the 352 target poses and 0.399 µm per witness coordinate. The largest normal component error was below 8 × 10⁻⁸. The native runs used one worker. Callback interleaving with several native workers can differ. Use [ordered island sleep](#ordered-island-sleep-and-body-events) when a sleeping group needs to return to the awake array together. These traces cover rotating targets with poses taken at the frame endpoint. They do not bound error for arbitrary rotations, compound children or mesh traversal.

### Ordered island sleep and body events

Use `sleepOrder: 'box'` to transfer connected bodies together, including kinematic members, and to read one body move array per recorded frame. This opt-in requires deferred CCD and implies `sweepOrder: 'box'`. Joint and contact solve order remains a separate choice. The default `'legacy'` keeps ordinary PhysJS sleeping and leaves these native reports empty.

```ts
const replay = replayBoxRecording(bytes, {
  sleepOrder: 'box',
  rotationIntegration: 'box',
});
const stopped = replay.bodyEvents.filter((e) => e.fellAsleep);
const changes = replay.sleepEvents.filter((e) => e.frame === 7);
```

Bodies connected by joints or touching solid contacts share an island. A shared static anchor and a sensor overlap do not connect islands. An awake member with sleep disabled keeps the entire island awake. An explicit sleep or wake transfers the group in member order. Removing a member from the awake solver set fills the vacant slot with the last awake body. Waking a sleeping set appends its whole member list. Disabling world sleep wakes occupied sleeping sets in native set index order.

The timer advances once per complete frame, with single-precision rounding. Every member must spend at least 0.5 s at or below the threshold for automatic sleep. Speed includes translation and a rotational contribution at the outer extent. Half the frame's estimated motion divided by the frame duration also participates, so a positional correction can keep the body awake. The planar angular contribution uses the maximum radius. The spatial bound combines the angular contributions along each body axis.

- `bodyEvents` lists the bodies that participated in the frame in awake solver order. Each `BoxBodyEvent` contains the frame number, packed native `bodyId`, native origin pose and `fellAsleep`. A body entering automatic sleep appears for one final frame. A body forced asleep before a step is absent from that step unless woken again.
- `sleepEvents` records individual `sleep` and `wake` transitions, including both halves of a sleep followed by a wake between frames. `source` indicates a command or a simulation step. Commands use the following frame number. This is a replay diagnostic for transitions that a post-step body event array alone cannot show.
- `sweepStateHistory.get(i)?.sleep` retains the ordered islands, sleeping set IDs, free slots and kinematic sleep settings at frame `i`. To resume, pass `sleepOrder: 'box'` with the matching `sweepState`, or the combined `sensorState` when using native sensor timing. Use the same world, joint, mass, shape, filter, surface and subscription bindings as that frame. The per-body timers reside in the world. `capacity` bounds the checkpoints while the two event arrays span the replay.

The [reference data](../../functions/tests/fixtures/island-sleep.txt) include a three-body distance-joint chain, three touching balls, a body that stays awake and two spinning balls. The [tests](../../functions/tests/box-islands.test.ts) cover loaded sleeping and awake sets, creation in the stream, a sleeping kinematic member, a rotating kinematic ball later made static, reversed joint attachment, one and three substeps and restores between TypeScript and WASM. Across 210 measured frames both steppers matched the active sets and the order of all 1,386 move slots including 78 final sleep flags. The rotating axes matched to within 3 × 10⁻⁷ per component.

The small spinning ball has radius 0.25 m and angular speed 0.1 rad/s. Its planar speed bound is 0.025 m/s and the spatial bound is about 0.03536 m/s. At a threshold of 0.032 m/s the planar ball sleeps first. Raising both thresholds to 0.2 m/s lets the remaining spinners sleep. Separately, when the first joint connects body 6 to 3 before 1 joins, waking that group restores the order 6, 3, 1. Reversing that first joint gives 3, 6, 1.

In two additional runs a bullet travels from X = −1 m at 250 m/s toward a fixed target at X = 2 m. Both radii are 0.1 m. After 20 ms both native position getters read about 1.805 m. The Box2D move event includes this correction. The Box3D event retains the pre-clipping X of 4 m. Use the restored body pose when the final clipped position matters.

#### Sleep thresholds and target transforms

With `sleepOrder: 'box'`, writing a low velocity to an already awake body preserves accumulated rest. A real wake restarts its clock. Disabling a body or making it static pauses that clock. The threshold test rounds each squared speed component, the running sum, the square root and the final speed to single precision. A speed equal to the threshold qualifies for sleep. On a sleeping body a recorded target transform with waking enabled uses the opposite inclusive comparison. A 0.0625 m target over one second wakes a body whose threshold is 0.0625 m/s.

The target command combines linear speed and an angular contribution. Box2D multiplies the angular speed by the maximum radius. Box3D takes the length of the componentwise product of angular velocity and the three stored extent components. During ordinary spatial steps the solver instead uses angular motion in the initial body axes. This distinction matters for a body that is narrow on one axis.

The extents in `sweepStateHistory.get(i)?.sleep?.extents` reflect the last native mass update. Replacing a shape while deferring the mass update can leave the old radius active for several steps. A populated recording supplies this value even if the collider geometry is already larger. Older PhysJS checkpoints without extents load by measuring the current shapes. Their earlier deferred values cannot be recovered.

The [threshold tests](../../functions/tests/box-sleep-thresholds.test.ts) cover 20 bodies, including a jointed pair, offset spinners and a velocity one float above the limit. Both the [planar](../../functions/tests/fixtures/sleep-limit-b2.csv) and [spatial](../../functions/tests/fixtures/sleep-limit-b3.csv) runs use twelve 100 ms steps. The populated [2D](../../functions/tests/fixtures/sleep-limit-5.b2rec) and [3D](../../functions/tests/fixtures/sleep-limit-5.b3rec) starts resume on frame five with two bodies paused after 0.3 s of rest. Both return on frame seven and sleep on frame eight. Repeated velocity commands allow the jointed pair to sleep on frames five and ten. A 0.1 rad target leaves a sleeping 0.25 m ball at rest while a 0.04 rad target wakes a 2 m ball.

Both steppers reproduced 800 awake states, 534 move slots and 86 automatic sleep markers across the four starts. Before the change, 188 awake states differed. Timer readings matched the printed reference within 6 × 10⁻¹⁰ s and extents within 1.3 × 10⁻⁷ m. Checkpoints restored on the opposite stepper reproduced uninterrupted body events, sleep events and world checksums.

Box3D 0.1.0 [computes asymmetric extents](https://github.com/erincatto/box3d/blob/v0.1.0/src/shape.c#L728-L789) for offset spheres and capsules. Its sphere calculation subtracts the local centre twice. A capsule lying entirely on the negative X axis can contribute zero to the X extent. Ordered sleep reproduces these effects, which can bring sleep forward or delay it. Collision geometry, CCD bounds and ordinary PhysJS sleep remain independent. Different mass rounding, arbitrary principal frames, moving meshes and heavily loaded contacts can still affect a close decision.

### Island splits and edits during sleep

With `sleepOrder: 'box'`, removing a joint or losing a solid contact marks the island for a connectivity check. A member that has rested for 0.5 s can request a check even if a neighbour cannot sleep. Each frame schedules one check for the following frame. The longest rest time wins. Ties favour the higher native island ID. An explicit sleep command checks its island immediately. Each component keeps the relative order of its surviving bodies.

The [split captures](../../functions/tests/fixtures/island-split.txt) include two rows of four balls with 2 m distance joints. The first ball of each row cannot sleep. After three 100 ms settling steps, remove the middle joint of each row on frame 1. Both engines put bodies 7 and 8 to sleep on frame 3 and bodies 3 and 4 on frame 4. Giving the first row two extra settling steps reverses the priority. Moving a fixed ball away from each row also queues a check even though all four bodies in each row remain connected.

- Removing a Box2D joint wakes both sides. Box3D can remove a joint with `wakeAttached` disabled. Waking the disconnected sleeping set later transfers its original members together until the next split.
- Connecting two sleeping groups combines them without waking them. Changing a distance joint's rest length leaves both groups asleep. An explicit joint wake transfers all members in the merged order. Connecting an awake mobile body to a sleeping one wakes the sleeping group.
- Changing an enabled body between dynamic, static and kinematic wakes its attached groups. Its sleep threshold and permission to sleep survive the change. Static and kinematic policies are kept in `sleep.statics` and `sleep.kinematics` in the sweep checkpoint.
- `sleep.topology` retains the sparse island IDs keyed by first member, the free ID stack, islands awaiting a connectivity check and the selected job. Older checkpoints without topology still load. Their original tie order and any pending job are unavailable.

The [tests](../../functions/tests/box-island-splits.test.ts) compare 20 recordings covering 240 frames across Box2D 3.2.0 and Box3D 0.1.0. All 1,414 move slots, 108 final sleep flags and 240 awake sets matched, including a native image saved with a split already scheduled and restarts across the TypeScript and WASM steppers. The 0.027 m/s threshold on bodies 2 and 6 matched within 10⁻⁹ m/s through the type changes.

The captures used one native worker. Replay checks current joints and accepted solid contacts synchronously. Results can differ for contacts added or removed while a split is pending, speculative contacts, several simultaneous attachment edits, changing compound geometry, off-centre principal frames and close threshold decisions.

#### Waking connected bodies before the next step

With `sleepOrder: 'box'`, replacing geometry, removing a shape or regenerating a collision filter releases its touching solid contacts immediately. Each release wakes the entire sleeping group before the next command runs. This matters for an impulse with `wake = false` applied to a joint-connected peer. Ordinary PhysJS collider edits keep their existing wake policy.

Changing an unattached shape or moving a new surface into a sleeping group does not by itself wake that group during ordered Box replay. A pair first discovered with both endpoints asleep or fixed can have a broadphase slot before its first manifold. Replaying a material change preserves sleep. When a planar chain is destroyed, its segments release contacts in authored order. Within a shape, the newest surviving contact allocation is visited first.

The [paired controls](../../functions/tests/box-wake-edits.test.ts) use four separate 1 m distance joints with two 0.25 m balls each. On frame 3, disable one fixed support’s mask, resize a free mobile ball, enlarge a previously separated support and shrink a second touching support. Give all four peers a 0.125 m/s impulse with waking disabled. Both [Box2D 3.2.0](../../functions/tests/fixtures/wake-edit-b2.csv) and [Box3D 0.1.0](../../functions/tests/fixtures/wake-edit-b3.csv) report only bodies 11, 12, 2 and 3, in that order. Their two free peers reach 0.124999903 m/s. Reversing the edits on sleeping groups at frame 6 transfers no velocity. Removing both touching supports at frame 9 again enables both impulses. The [Box2D rail](../../functions/tests/fixtures/wake-edit-chain.csv) remains asleep after a friction change, then reports 4, 5, 2 and 3 on removal. The tests check move order, sleep flags and peer speeds within 1e-7 m/s on both steppers, including restarts immediately before the edits.

A retained PhysJS touch identifies a releasable contact. Positive-gap speculative points, a changing mesh triangle representative or missing allocation history can change which members wake first. Imported solver sets provide the strongest restart match.

#### Sleeping across a narrow gap

Combine `sleepOrder: 'box'` and `constraintOrder: 'box'` to keep a solid contact in its island while its ordered solver manifold spans a positive gap. A dormant pair keeps that link even when both bodies leave the active constraint graph. A proxy reset can therefore wake its peer before the next command. This works when contact reports are off. Ordinary PhysJS touch events still require geometric contact.

```ts
const replay = replayBoxRecording(bytes, {
  sleepOrder: 'box',
  constraintOrder: 'box',
});
const sleeping = replay.sweepStateHistory.get(frame)?.sleep;
const gapPairs = sleeping?.speculative ?? [];
```

Keep the whole sleep checkpoint when resuming. `speculative` holds ordered collider pairs outside the geometric touch cache. Older checkpoints still load but cannot identify a dormant speculative pair after its last manifold has left the graph. The additional links cover individual solid graph pairs. A multi-triangle patch spanning several allocations can differ.

The [gap tests](../../functions/tests/box-gap-islands.test.ts) use parallel 0.8 m capsule segments and round solids with 0.25 m radii. At a 1 cm gap [Box2D 3.2.0](../../functions/tests/fixtures/gap-islands-b2.csv) links all three pair types. [Box3D 0.1.0](../../functions/tests/fixtures/gap-islands-b3.csv) links capsule pairs but leaves fresh sphere and mixed sphere/capsule pairs separate. At 3 cm neither engine links capsules. After disabling each first endpoint, all seven peers accept a 0.125 m/s impulse with waking disabled in 2D. In 3D the sphere beside a fixed sphere stays asleep. Both steppers match all 20 awake sets, 154 move slots and 35 contact transitions from creation and loaded sleeping images. Peer speeds agree within 10⁻⁷ m/s. These probes disable contact recycling.

#### Body changes and Box2D WakeTouching

With `sleepOrder: 'box'`, disabling a body wakes neighbours when it removes a touching contact. Merely parking its joints in the disabled set preserves sleep. A re-enabled mobile body enters the awake list before its connected sleeping sets. Re-enabling a fixed anchor leaves its attached joints asleep. Destroying a body first unlinks joints in newest-first order and wakes the attached sets, then retires touching contacts. An impulse with waking disabled can therefore affect a connected body before the next step.

Box2D 3.2.0’s [WakeTouching](https://github.com/erincatto/box2d/blob/v3.2.0/src/body.c#L1640-L1675) walks every surviving contact allocation on the body, including separated shapes that still have a slot. For native allocation order and all connected groups, use the following settings.

```ts
const replay = replayBoxRecording(bytes, {
  sleepOrder: 'box',
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  contactCallbacks: 'box',
});
```

For Box2D’s explicit wake command alone, `sleepOrder: 'box'` can also run with the ordinary solver. The recording importer reads each body’s contact links, including allocated pairs that never touched, to recover their age after slot reuse. Newly created pairs follow the survivors. A disabled body or a changed filter can remove a pair before the next detection. Turning the filter back on creates a new allocation only when detection runs.

```ts
const playback = replayBoxRecording(bytes, { sleepOrder: 'box' });
const state = playback.sweepStateHistory.get(frame);
const residentPairs = state?.sleep?.wakeContacts?.pairs;
```

Keep `state` when restarting. With creation-time subscriptions, `contactHistory` holds these pairs instead. With ordered constraints, the world graph does. A per-detection custom filter cannot authorize a separated broadphase candidate unless contact tracking was requested. In that case use the full settings above for allocation-time filtering. A sleep-only checkpoint from an older version can retain just geometric overlaps before its next detection. Default replay keeps its geometric wake query. When restarting before deletion, save the original body and shape bindings. The final maps omit removed objects.

The [slot-reuse tests](../../functions/tests/box-wake-slots.test.ts) keep four balls 4 cm from a common fixed anchor. A fifth at 30 cm stays unpaired. After disabling and re-enabling body 3, [Box2D reports](../../functions/tests/fixtures/wake-slots.csv) bodies 3, 5, 4 and 2 in that order. Masking body 4 leaves 3, 5 and 2. Restoring the mask leaves the same three bodies for the command immediately preceding detection. The next call wakes 4, 3, 5 and 2. TypeScript and WASM match all 42 move slots, contact capacities and 90 peer speeds within 10⁻⁷ m/s from creation and a loaded image. These checks run with ordered constraints, with creation subscriptions alone and with neither.

The [native controls](../../functions/tests/box-body-wake.test.ts) use a fixed anchor, five distance-jointed pairs and a 0.125 m/s impulse on each remote peer with waking disabled. [Box2D](../../functions/tests/fixtures/body-wake-b2.csv) wakes six bodies on the explicit call, including a pair across a 4 cm gap. Disabling the anchor wakes only four in both engines. Destruction wakes eight, starting with the two sets connected by joints. The final two groups occur in opposite orders in [Box3D](../../functions/tests/fixtures/body-wake-b3.csv) and Box2D after the proxy rebuild. Separately, re-enabling link 2 of a sleeping four-body chain yields move order 2, 1, 4, 3, and destroying it yields 1, 4, 3. In a [second mobile run](../../functions/tests/fixtures/body-wake-parked-b2.csv), disable both middle links and destroy link 2. Bodies 1 and 4 still share their original sleeping set, so both wake, even though no joint path remains. Across 72 frames, TypeScript and WASM match the awake sets and all 238 move slots. Peer speed differences stay under 1.2e-6 m/s in the planar anchor case and 1e-7 m/s elsewhere. The tests also resume across steppers with a link disabled or the anchor still attached.

### Frame-end sensors

Use `sensorTiming: 'frame-end'` with `replayBoxRecording` or `replayBoxCommands` to update subscribed sensor pairs after each recorded frame. The default `'detection'` samples them during each PhysJS contact pass. Contact reports and the ordinary event queue keep their previous timing in both modes. For every retained frame, `sensorHistory.get(frame)?.get(sensorHandle)` lists subscribed PhysJS visitor handles in ascending order. A missing entry for a retained frame means there are no reported visitors for that sensor.

Combine frame-end sampling with `continuousResponse: 'deferred'` to collect fast crossings. The visitor must be a fast solid. A static sensor can detect a fast non-bullet. Bullet visitors can also cross kinematic and non-bullet dynamic sensors. Both shapes need sensor reports enabled. Custom rules and collision groups can reject pairs. A sensor cannot shorten motion or veto a solid hit. Each fast body retains up to eight sweep candidates. Crossings at or beyond the earliest solid stop are discarded. Current overlaps and surviving crossings share one entry per pair. Box2D sensors and standalone Box3D convex sensors can report an initial overlap on departure. Swept triangle sensors require a positive impact time and use the recovery sweep above. In frame-end mode, candidate order at the eight-hit limit can differ from the native tree. Two overlapping sensors share one pair report. Use the history to see both visitor lists.

When resuming a command stream at frame `i`, supply `sensorVisitors: replay.sensorHistory.get(i)` and `subscriptions: replay.subscriptionHistory.get(i)` alongside the corresponding world and other bindings. The visitor map can contain pairs that have already separated. Recomputing an overlap on the restored world would lose their pending exits. The [restart test](../../functions/tests/box-sensor-sweep.test.ts) trims the stream after frame one, restores the captured visitor lists and compares the remaining events on WASM to uninterrupted TypeScript replay. Its body and shape handles remain valid throughout. If the stream changes topology, use bindings from the checkpoint. A final shape map may refer to retired handles.

The end-pose pass tests sensors even when the bodies have a joint that disables solid collisions. Both native engines reported one entry for a fixed radius 0.5 m sensor and a welded moving ball of the same radius at its centre after 10 ms. The swept pass still observes joint exclusions. A sensor attached to a clipped body follows its corrected pose before other bullets are tested.

The [Box2D](../../functions/tests/fixtures/sensor-sweep.b2rec) and [Box3D](../../functions/tests/fixtures/sensor-sweep.b3rec) captures have four lanes at Y = 0, 2, 4 and 6 m. Radius 0.1 m bullets start at X = −1 m and travel at 150, 70, 150 and 50 m/s. The stationary sensors of the same radius sit at X = 0, 0.4 and 1.4 m. Disable the middle sensors and the third visitor's subscription. Add a solid stop at X = 0.8 m on the first lane. With zero gravity and 20 ms frames, the native event APIs report three entries on frame 1, one entry and two exits on each of frames 2 and 3, then one exit on frame 4. The [tests](../../functions/tests/box-sensor-sweep.test.ts) compare all ten transitions per dimension and the active pairs on both steppers. Without swept hits only the fourth bullet lands inside a subscribed sensor.

#### Ordered sensor replay

Use `sensorTiming: 'box'` when the order of native entries and exits matters or a fast body can cross more than eight sensors. This mode samples at frame end and uses deferred CCD when continuous motion is enabled. An explicit `continuousResponse: 'immediate'` conflicts with the native ordering. Joint and contact ordering remains a separate choice.

```ts
const replay = replayBoxRecording(bytes, { sensorTiming: 'box' });
for (const event of replay.sensorEvents) {
  if (event.type === 'sensorEnd') {
    const visitorSlot = Number(event.visitorShapeId >> 32n);
    const generation = Number(event.visitorShapeId & 0xffffn);
    console.log(event.frame, event.sensorShapeId, visitorSlot, generation);
  }
}
```

- `sensorEvents` holds directional `BoxSensorEvent` reports. The sensor and visitor use the recording's stored 64-bit shape IDs. Filter by `sensorBegin` or `sensorEnd` to compare each native array in order. A removed visitor's ID can appear after its slot has been reused. Two sensors can each report the other. The ordinary `pairEvents` stream still groups a live overlap by its pair of PhysJS handles.
- `sensorStateHistory.get(i)` holds the ordered sensor array, each sensor's visitors in native slot order, body shape lists and the proxy trees for frame `i`. The initial image preserves pending exits, including visitors from an older generation. Removing a sensor queues its exits immediately and fills its place with the last sensor. A later sensor starts at the end of the array.
- To resume with `replayBoxCommands`, pass `sensorTiming: 'box'` and `sensorState: replay.sensorStateHistory.get(i)` alongside the matching world, shape parts, subscriptions, filters, surfaces, masses and body bindings. The state supplies the current visitor generations and traversal order. Multi-collider checkpoints include exact per-part PhysJS pairs in `childVisitors`. With older checkpoints pass `sensorVisitors: replay.sensorHistory.get(i)` as well. Keep these maps intact through structured cloning. The retained states follow `capacity`. The event list spans the stream.

Both native sweeps visit static, kinematic and dynamic trees in that order for bullets. Only the static tree participates for other fast bodies. [Box2D](https://github.com/erincatto/box2d/blob/v3.2.0/src/dynamic_tree.c) visits sibling leaves immediately before processing queued branches. [Box3D](https://github.com/erincatto/box3d/blob/v0.1.0/src/dynamic_tree.c) pushes both children and visits the second one first. These rules determine which candidates fill the eight-hit buffer. Reporting then follows the sensor array order.

The [measurements](../../functions/tests/fixtures/sensor-order.txt) use a bullet of radius 9 cm moving 5 m in 20 ms through twelve sensors of equal radius spaced 30 cm apart. The table gives the one-based sensor slots reported on the first crossing.

| Sensor creation | Box2D 3.2.0 | Box3D 0.1.0 |
| --- | --- | --- |
| Static in position order | 1, 2, 3, 4, 5, 6, 7, 8 | 1, 2, 3, 4, 5, 6, 7, 8 |
| Static in shuffled order | 2, 4, 5, 6, 8, 9, 10, 12 | 2, 4, 5, 6, 7, 8, 9, 12 |
| Three static, three kinematic, six dynamic | 1, 2, 5, 6, 9, 10, 11, 12 | 1, 2, 5, 6, 9, 10, 11, 12 |

A fourth case loads four overlapping sensors and three visitors. Before recording, sensor 2 is removed and replaced. The native sensor order becomes 1, 4, 3, 2. Visitor 5 is then replaced and visitor 7 unsubscribed. The first step reports eight exits and four entries, including the old and new generations of visitor 5. The next step replaces two sensors and another visitor while restoring visitor 7's subscription.

The [tests](../../functions/tests/box-sensor-order.test.ts) compare every entry, exit and visitor list for both native builds. Across 48 sampled steps the captures contain 234 entries, 234 exits and 382 reported visitors. They also exercise switching steppers during replay, inactive bodies, pending departures, limited history and malformed state.

The [multi-shape sweeps](#sweep-order-on-multi-shape-bodies) share eight candidate slots across all tips. A sensor test that returns the current sweep limit can fill a slot even though final clipping discards it. This matters when a solid obstacle shortens the sweep before later tips are tested. All 164 entries and 100 exits matched the native IDs and order in these captures.

The measured bounds cover circular and spherical shapes. The [multiple-projectile tests](#multiple-projectiles-and-moving-targets) also cover ordered physical hits on moving capsules. Dynamic tree rebuilding near a tie, conservative bounds around near misses and mesh or compound child traversal can change the selected sensor hits. The directional list only includes bound shapes.

#### Continuous sensor slots and missed shapes

Combine `sensorTiming: 'box'` and `sweepCallbacks: 'box'` to count visits that only reach a padded proxy. This applies even without a custom filter. A disabled subscription or a filter veto skips that target. An accepted convex miss reserves a slot at the current sweep limit. The final strict fraction test discards the miss, but the slot stays occupied for this body until the next frame. A solid obstacle can still stop the body with all eight slots full. Without the callback option, the ordered sampler keeps its existing geometric candidate set.

In the [Box2D](../../functions/tests/fixtures/slots-b2.csv) and [Box3D](../../functions/tests/fixtures/slots-b3.csv) controls a bullet of radius 4 cm moves 2 m in 20 ms. Eight static sensors of radius 3.5 cm lie 10 cm off-axis. A ninth sensor on a kinematic body intersects the path. Both native builds query the static targets first.

| Enabled misses | Host decision | Does the ninth sensor report the visitor? |
| --- | --- | --- |
| 0 | Accept all | Yes |
| 7 | Accept all | Yes |
| 8 | Accept all | No |
| 8 | Reject one miss | Yes |

The [regression tests](../../functions/tests/box-sensor-slots.test.ts) compare all 49 filter decisions per engine, the event order and visitor lists, and restart after the seven-miss shot. Both steppers stop within 1 μm of the measured wall stops at 0.430000067 m and −0.569999993 m. The eight-slot limit applies to swept candidates only. A frame-end overlap can still report the same visitor.

Box3D 0.1.0 can also report a zero-fraction visit when a swept box reaches a compound, mesh or height field but the child search returns no impact. The [native control](../../functions/tests/fixtures/slots-gaps.csv) reports three entries and three exits through empty space. To reproduce these historical reports, opt in when decoding or replaying the recording.

```ts
const replay = replayBoxRecording(bytes, {
  sensorTiming: 'box',
  sensorMissReplay: 'box3d-0.1.0',
});
```

This option implies Box sweep callbacks. It adds these reports only to `sensorEvents` and the native visitor IDs in `sensorStateHistory`. The default `'physical'` omits them. No child pair, solid contact, impulse or motion constraint is created for an empty region. The [populated recording](../../functions/tests/fixtures/slots-gaps-loaded.b3rec) starts with all three visitor IDs present. An initial native image stores only shape IDs, so replay checks geometry to recover physical parts in this mode. PhysJS checkpoints keep the exact part list separately, including an empty list, and retain the replay setting. Restore the matching `sensorState` with Box sensor timing. Conflicting mode changes, Box2D input and explicit `sweepCallbacks: 'handles'` are rejected. Tree ties, near-tangent sweeps and intermediate rotational hits outside the native endpoint boxes can still affect membership.

#### Directional sensor filters

Use `sensorCallbacks: 'box'` with `sensorTiming: 'box'` for independent sensor decisions. For example, sensor 1 can ignore sensor 2 while sensor 2 continues to report sensor 1.

```ts
const replay = replayBoxRecording(bytes, {
  sensorTiming: 'box',
  sensorCallbacks: 'box',
  customFilter(sensor, visitor) {
    if (!sensor.sensorQuery) return true;
    return sensor.shapeId !== firstId || visitor.shapeId !== secondId;
  },
});
```

The default `sensorCallbacks: 'pairs'` mirrors an overlap between sensors in both visitor lists. In directional mode each subscribed sensor queries the static, kinematic and dynamic trees in that order after motion. The sensor mask can prune a candidate before a positive group override. If either shape requests custom filtering, both arguments have `sensorQuery: true` and the querying sensor comes first. A candidate can pass through a padded proxy without reaching the sensor. A callback sees the whole bound shape before the child tests. Use [target-first sweep callbacks](#target-first-sweep-callbacks) to distinguish separate fast crossings by `sweep: true`. A crossing and an end-pose overlap share one visitor entry.

Read `sensorEvents` and `sensorStateHistory` for decisions in native ID order, or `sensorHistory` for the live PhysJS collider handles in each direction. The ordinary `pairEvents` stream combines the two directions. Its begin occurs when the first direction becomes active and its end when both have left. The solver's general overlap cache uses the ordinary masks. Pass the same two options, host filter and matching sensor checkpoint on restart. `decodeBoxSnapshot` retains the mode and initial directed visitors. The filter function comes from the host.

The [directional tests](../../functions/tests/box-directional-sensors.test.ts) use six sensors and two visitors, 64-bit masks, subscription changes, disabled bodies and a recycled sensor slot. Each trace covers six 10 ms frames. Box2D 3.2.0 retained a 0.5 µm gap and ended at 2 µm. Box3D 0.1.0 retained a 0.25 mm gap and ended at 0.75 mm. The distance cutoffs are ten single-precision machine epsilons for planar sensors and one tenth of Box3D's 5 mm linear slop for convex spatial sensors.

| Native traces | Filter calls | Rejections | Entries | Exits | Visitor lists |
| --- | ---: | ---: | ---: | ---: | ---: |
| Creation in [2D](../../functions/tests/fixtures/directional-0-b2.csv) and [3D](../../functions/tests/fixtures/directional-0-b3.csv) | 208 | 66 | 76 | 52 | 72 |
| Populated in [2D](../../functions/tests/fixtures/directional-1-b2.csv) and [3D](../../functions/tests/fixtures/directional-1-b3.csv) | 208 | 66 | 44 | 52 | 84 |

All 416 decisions matched in order. The default mirrored mode differed on 70 of the 156 visitor lists in these asymmetric controls. Directional mode matched every list. Box2D required separate command and filter runs. These measurements use one worker and circular or spherical geometry. Callback interleaving with multiple workers, near-boundary rounding, triangle traversal and geometry without native bindings can differ.

#### Rotated Box3D sensor bounds

With `sensorTiming: 'box'` and `sensorCallbacks: 'box'`, the host can receive a filter call for empty space between compound children or above a terrain hole. Box3D rotates the local box of the entire compound, mesh, height field or hull, then adds 20 mm of speculative distance on each side. The target tree adds a second margin. A newly inserted static shape gets another 20 mm. When a transform moves it outside that retained box, the new proxy uses the shape margin. A sphere of radius 125 mm then gets 15.625 mm, while a compound gets 50 mm. The final visitor list still requires a geometric overlap.

Pass `shapeFilters: run.filterHistory.get(frame)` with the matching body, sensor and surface bindings on restart. The first handle of a native shape carries its optional `sensorBounds` in local metres. This includes reflected mesh scaling and any height-field holes. Replacing the shape with a sphere or capsule drops those bounds. Earlier checkpoints without this metadata fall back to projecting child geometry, so some calls in empty space can differ.

The [Box3D 0.1.0 controls](../../functions/tests/box-sensor-bounds.test.ts) compare [construction](../../functions/tests/fixtures/sensor-bounds-0.csv) and [a populated image](../../functions/tests/fixtures/sensor-bounds-1.csv) over 13 frames. Both runs match all 97 calls in order. Tight child bounds and a fixed margin on moved static objects previously gave 53 and 54 calls. Across both traces the 270 visitor lists, 49 entries and 41 exits agree. The largest difference across 540 shape bounds was 0.48 µm. These measurements use one worker, no sweeps and a single-precision release build. Rounding at a box edge can change a filter decision.

Box3D skips mesh and height-field pairs before the host callback. A compound with a mesh as its first child remains eligible. The controls veto nonconvex visitors before the distance test because this native build lacks a convex proxy for them. PhysJS retains per-child tests when a callback allows those visitors.

#### Non-round sensor geometry

With both `sensorTiming: 'box'` and `sensorCallbacks: 'box'`, the frame-end test follows the querying sensor's local geometry. The ordinary overlap cache, mirrored visitor mode and physical contacts continue to use full collider geometry. Save the surface, shape filter and mass bindings alongside the directed visitor checkpoint when restarting.

- **Box2D 3.2.0** subtracts the native body origins before rounding the relative transform to single precision. Replay reconstructs the two closest points with separate rounded weights. In the [rotated capsule control](../../functions/tests/fixtures/sensor-geometry-0-b2.csv) the local translation along Y is 0.2500011623 m on frame five. After subtracting both radii, the two witnesses give a gap of exactly ten single-precision machine epsilons, about 1.192093 µm. The overlap ends because the cutoff is strict.
- **Box3D 0.1.0** tests an unexpanded visitor box against a mesh or height-field triangle in the surface frame before applying the 0.5 mm distance cutoff. Convex compound children first need an overlap with their local tree box. In [frame one](../../functions/tests/fixtures/sensor-geometry-0-b3.csv), a gap of 0.25 mm keeps a visitor on a standalone hull and excludes it on an identical compound child. The controls also visit a tilted mesh, a diagonal edge, a height-field hole and a rotated mesh inside the compound.
- **Large visiting hulls** use the first 64 recorded points, matching the Box3D query buffer. The querying sensor keeps its entire hull. On frame six an 80-vertex prism reports a small sphere while the sphere omits the prism. A host application that needs symmetric, full-hull visits can use the default `sensorCallbacks: 'pairs'`.

The [tests](../../functions/tests/box-sensor-geometry.test.ts) compare creation streams with recordings that start from [planar](../../functions/tests/fixtures/sensor-geometry-1-b2.csv) and [spatial](../../functions/tests/fixtures/sensor-geometry-1-b3.csv) populated worlds. Each stream has twelve 10 ms frames. Both steppers matched the visitor IDs, entry and exit ordering and replay after a checkpoint.

| Native version | Visitor lists | Entries | Exits | List mismatches before and after local tests |
| --- | ---: | ---: | ---: | ---: |
| Box2D 3.2.0 | 125 | 35 | 30 | 2 → 0 |
| Box3D 0.1.0 | 175 | 37 | 37 | 34 → 0 |

The controls use release builds. Box3D's debug build rejects compound sensors at creation. These comparisons cover convex visitors, with one worker and no continuous sweeps. PhysJS checks individual triangle handles and can report more child detail than the one native parent ID. Very small gaps, degenerate support ties, large coordinates and dynamic tree ordering can still change results.

#### Chain and compound sensor bindings

A Box2D chain creation command stores one chain ID. Later material, subscription and filter commands can name individual edges by shape ID. `replayBoxRecording` reconstructs these IDs, including the 16-bit generation and world index, for open chains and loops. Each segment appears in `shapeParts`, filter callbacks and the frame histories. Destroying a chain releases its segments in authored order. Destroying its owner releases all attached shapes newest first. The last released slot is reused first.

For `replayBoxCommands`, pass the `shapeSlots` returned by `decodeBoxSnapshot` or restore `shapeSlots: replay.shapeSlotHistory.get(i)` alongside the matching world and other histories. Mass, ordered sweep and sensor checkpoints include this field. When restoring an older snapshot with updated body bindings, spread the matching mass checkpoint last to recover any IDs created or freed since the snapshot. The `BoxShapeSlots` state supplies live shape and chain bindings, attachment order and the free slots with their previous IDs. A command stream without this state can still create a chain, but cannot resolve a later reference to one of its implicit segment IDs.

With `sensorTiming: 'box'`, a planar sensor tests the distance to both sides of an edge and reports both neighbours at a shared vertex. The distance threshold is ten single-precision machine epsilons, about 1.19 μm at the native metre scale. Solid contacts still use the chain's one-sided corner policy. The [Box2D 3.2.0 captures](../../functions/tests/fixtures/chain-visitors.txt) move a radius 0.2 m sensor across a four-edge rail and a square loop. A 0.5 μm gap retained the visitor and a 2 μm gap ended it. Both steppers matched 144 segment IDs, subscriptions and materials, 28 entries and 30 exits over 36 samples. These include an already active chain, reuse of disordered free slots and a replacement rail on a new body.

A Box3D compound occupies one sensor candidate slot per moving shape. The directional stream reports the native pair once. `sensorHistory` and `pairEvents` also preserve each PhysJS child hit before the solid stop. The [Box3D 0.1.0 captures](../../functions/tests/fixtures/child-visitors.txt) compare a compound of three radius 0.4 m spheres at X = −1, 0 and 1 m with a second world containing three separate sensors. A radius 0.2 m visitor starts on the rightmost sphere or between the last two. Later it crosses all three at 200 m/s in 20 ms. The [tests](../../functions/tests/box-sensor-parts.test.ts) match both initial sets, all three swept children and the single native exit on the next step. They also restore the pending child exits on the other stepper.

Native images retain only a visitor shape ID. Replay infers current compound children from their geometry. If a visitor has already left all children before the image was captured, the directional exit survives but the original child hits cannot be inferred. A PhysJS checkpoint retains these hits after replay has observed them. These measurements cover sphere compounds and do not bound mesh-child attribution or traversal order in crowded scenes.

### Joint recordings

The decoder handles all nine joint creation commands in each of these two recording versions. It also reads type-specific setters, changes to either local frame, collision between the attached bodies, explicit wake requests and removal. The returned `joints` map resolves stored IDs for surviving joints. A body removal drops its attached joints from the map. Automatic import reads the same nine families from the initial snapshot.

| Native joints | PhysJS representation and settings |
| --- | --- |
| Prismatic and revolute | `prismatic`, planar `revolute` or spatial `hinge`. Independent spring, limit and motor switches, frequency, damping, target, bounds, speed and force or torque cap. |
| Wheel | Suspension frequency and damping, travel stops, spin speed and torque. Box3D also records steering switches, spring, target, torque and stops. |
| Motor and weld | Vector drives and compliant frame springs with caps on `motor`. Independent linear and angular spring frequencies and damping on `fixed`. |
| Distance and filter | Rigid or compliant length, force range, stops and drive on `distance`. Collision filtering on `filter`. |
| Box2D mover and pogo | Centre velocity and component caps on `mover`. Spring, rest length, contact normal, force caps and persistent spring state on `pogo`. |
| Box3D spherical and parallel | Swing cone, twist stops, orientation spring and velocity motor on `spherical`. Alignment spring and torque cap on `parallel`. |

Frame orientations matter even if both anchor points coincide. The reference body rotation is the local rotation of frame A times the inverse local rotation of frame B. A rail or suspension follows frame A's X direction. A spatial hinge turns around its Z direction. The two wheel frames define independent Z axle directions. PhysJS converts a spherical target from the joint frame into body A coordinates. A settings edit preserves the reference and handle. Disabling a control retains its recorded values, including subsequent changes, for the next enable command.

Use `seekFrame` to inspect the control state at earlier steps. The example below reads the third and sixth samples from the [spatial capture](../../functions/tests/fixtures/slider-hinge.b3rec).

```ts
import { readFileSync } from 'node:fs';
import { createWorld, getJointCoordinate, replayBoxCommands, seekFrame } from '@danielsimonjr/physjs';

const bytes = readFileSync('functions/tests/fixtures/slider-hinge.b3rec');
const initial = createWorld({ dims: 3, gravity: [0, 0, 0] });
const { world, history, joints } = replayBoxCommands(bytes, initial);
const [slider, hinge] = joints.values();
for (const frame of [3, 6]) {
  seekFrame(world, history, frame);
  console.log(getJointCoordinate(world, slider!), getJointCoordinate(world, hinge!));
}
```

The [playback tests](../../functions/tests/box-joints.test.ts) run both PhysJS steppers against 15-frame [Box2D](../../functions/tests/fixtures/slider-hinge.b2rec) and [Box3D](../../functions/tests/fixtures/slider-hinge.b3rec) recordings. The [native sample rows](../../functions/tests/fixtures/slider-hinge.json) contain slider travel (m), slider speed (m/s), hinge angle (rad) and hinge body angular speed (rad/s) after each step. The angular speed is the planar scalar or the X component in 3D. The native programs use a fixed parent, balls of radius 0.5 m and density 1 at X = 0 and 3 m, zero gravity and two substeps per 1/60 s frame. The rails point up and the hinge starts with a nominal 0.15 rad offset. In 3D a quarter-turn about Y turns the hinge axis toward X.

The initial commands are 0.75 m/s capped at 50 N and 1.5 rad/s capped at 30 N m. Both reach their upper stops on frame 3. Frame 5 disables both motors and limits and edits their settings. Frame 6 restores the switches and reverses motion at −0.6 m/s and −1.2 rad/s. Frames 9–12 engage 2 Hz springs with damping ratio 0.7 and targets of −0.06 m and −0.1 rad. Frame 13 brakes both motors. Frames 14 and 15 change and restore the rail anchor, hinge frame and collision flag.

| Maximum absolute difference from native samples | Box2D | Box3D |
| --- | ---: | ---: |
| Rail travel, all frames | 1.538 mm | 1.680 mm |
| Hinge angle, all frames | 0.005381 rad | 0.007484 rad |
| Rail speed on frame 3 | 0.669484 m/s | 0.450000 m/s |
| Angular speed on frame 3 | 0.713842 rad/s | 0.646266 rad/s |
| Rail speed outside frame 3 | <0.019 m/s | <0.017 m/s |
| Angular speed outside frame 3 | <0.050 rad/s | <0.033 rad/s |

On frame 3 both native solvers report near-zero final speeds after relaxation. Default replay reaches 0.035 m and 0.22 rad using the remaining travel divided by the substep duration, then stops on the next frame. The native solutions move slightly beyond those stops on frame 4. Expect differences from spring integration and finite solver iterations. The [planar](../../functions/tests/fixtures/link-controls.b2rec) and [spatial](../../functions/tests/fixtures/link-controls.b3rec) five-frame captures exercise the remaining families apart from distance. Both measured vector motors reached 1 m/s and 2 rad/s. Spatial wheel Z speed differed by under 0.0005 rad/s. On the frame with the spherical motor disabled the native Z speed was 1.654996 rad/s and PhysJS gave 1.711587 rad/s.

### Ordered contact and joint replay

Choose `constraintOrder: 'box'` for a mechanism that exchanges loads with nearby rigid bodies. For example, this reads the first compression pass on which a joint reached its recorded force or torque threshold.

```ts
import { readFileSync } from 'node:fs';
import { createWasmStepper, replayBoxRecording } from '@danielsimonjr/physjs';

const bytes = readFileSync('functions/tests/fixtures/mixed-order.b3rec');
const result = replayBoxRecording(bytes, {
  constraintOrder: 'box',
  advance: createWasmStepper(), // Omit this line for TypeScript.
});
for (const { frame, substep, jointId, force, torque } of result.jointEvents) {
  console.log(frame, substep, jointId, force, torque);
}
```

The default `'legacy'` path still calls the stepper once per recorded substep. Ordered replay calls it once per **frame** and supplies the recorded pass count to the [live solver](MOTION.md#multiple-substeps-per-contact-update). Detection, filtering and contact transitions run once. The solver holds the initial contact anchors, integrates applied loads over every pass, then relaxes the joint and contact rows after motion. Restitution runs at the end. A custom synchronous `advance` must forward all hooks. Both built-in steppers advance `world.steps` by one per frame in this mode.

- `decodeBoxSnapshot(bytes, { constraintOrder: 'box' })` reads awake joint and touching contact colours, as well as the [loaded weld](#loaded-welds-and-joint-checkpoints), [axis](#loaded-distance-prismatic-and-revolute-joints) and [drive impulses](#loaded-motors-wheels-and-bearings). Pass its result to `replayBoxCommands` to keep these choices. Choosing ordered playback only after decoding starts with a rebuilt graph and no imported weld, axis or drive impulses. Later PhysJS snapshots retain graph colours, compatible relaxed row impulses and the latest compression samples. A restart still needs the corresponding bindings and world controls.
- Joint events report the first qualifying one-based `substep`, including 1 for a single pass. Each joint can report once per frame. Box3D hinge, parallel and spherical thresholds use the [native reporting conventions](MOTION.md#reading-spatial-joint-loads). Use `getJointReaction` for the final signed physical loads.
- The ordered schedule uses recorded contact tuning even at default values, normalized Box rotation and [frame-end CCD](#deferred-impacts). Explicit conflicting options are rejected. Use semi-implicit Euler, sequential friction and a common pass count for the world. The ordinary replay options for sensor timing, contact subscriptions, materials and filters remain separate.
- Regular graph colours reserve each participating dynamic body for one constraint. When all regular colours fill, [overflow joints](#joint-removal-and-overflow) run first, followed by [overflow contacts](#serial-contacts-and-impulses). Both use their own serial lists. Native allocation order, sleeping islands and singular joint axes can also change results.

#### Connected contacts and reactivation

Ordered replay follows the [Box2D 3.2.0 joint creation rule](https://github.com/erincatto/box2d/blob/v3.2.0/src/joint.c) and the [Box3D 0.1.0 rule](https://github.com/erincatto/box3d/blob/v0.1.0/src/joint.c). When a joint is created with collisions disabled, Box2D removes the pair. Box3D retains a previously allocated contact, including a pair separated within its padded bounds. A new pair is still excluded. Setting an already false switch to false again has no effect. Both engines destroy the old contact on a true-to-false edit or body deactivation. A subsequent re-entry can emit an end and a begin in the same recorded frame.

An ordered Box2D or Box3D image and each later PhysJS snapshot retain the proxy bounds and allocated pairs independently of the [contact reporting policy](#contact-subscriptions-across-steps). Restore the matching `jointHistory` entry with the world when resuming. With `contactSubscriptions: 'creation'`, also restore `contactHistory` to preserve the switches sampled at allocation. The [live controls](MOTION.md#connected-pairs-and-body-reactivation) use the same pair rule. Ordered recordings keep the relaxed impulse while an endpoint is disabled. The reported force or torque uses the current inverse pass duration. Disabled links emit no new threshold events. They rejoin the graph once both endpoints are enabled.

The [tests](../../functions/tests/box-topology.test.ts) compare [Box2D](../../functions/tests/fixtures/topology.b2rec) and [Box3D](../../functions/tests/fixtures/topology.b3rec) against [public C API measurements](../../functions/tests/fixtures/topology.txt). Each capture contains five isolated pairs of radius 0.5 m and one three-body chain with two 2 m links. The first five 10 ms frames use one pass and the remaining four use four. With a closing speed of 3 m/s, the first ball of a touching pair reached −1.5 m/s after the excluding joint was created in Box3D and stayed at rest in Box2D. The same difference occurred on closing a 0.06 m gap from the initial image. Moving the centres 2 m apart retired a previously allocated pair in both engines.

Disabling and re-enabling the centre of the chain in frame two put the newer link in colour 0, followed by the older link in colour 1. Both engines measured a centre speed of 1.49347 m/s. The two PhysJS steppers matched every sampled colour count and allocation count, all 90 pair transition decisions and all 36 joint event decisions. Maximum chain component errors were below 0.0000006 m, 0.0000025 m/s and 0.00014 N. Restarts on the other stepper after frames two and three reproduced the uninterrupted checksums. These measurements cover finite ball pairs and active chains. They leave sleeping-set transfers and general native proxy ordering unverified.

#### Joint removal and overflow

Deleting a joint that excludes collisions releases its constraint immediately. In both native versions, removal alone leaves the old broadphase proxies in place. A pair with no existing contact waits for a new search. This also applies when it starts to overlap. With `constraintOrder: 'box'`, both the initial image and checkpoints carry the padded bounds. A checkpoint also records which pairs are waiting for movement. [Switching the joint to allow collisions](MOTION.md#connected-pairs-and-body-reactivation) first requests discovery at the next step.

The [removal tests](../../functions/tests/box-removal.test.ts) compare six pairs and a loaded chain in [Box2D](../../functions/tests/fixtures/removal.b2rec) and [Box3D](../../functions/tests/fixtures/removal.b3rec). The [measurements](../../functions/tests/fixtures/removal.txt) use 0.5 m balls and 10 ms frames. Moving the centre 49 mm from its original position kept one pair waiting. At 51 mm the first ball responded at −0.5 m/s. A different ball moving freely at −1.3 m/s entered contact on frame five. Turning collision on for another joint sharing the selected endpoint also triggered rediscovery. A pair that stayed inside its padded bounds without such an update remained suppressed in Box2D. Box3D retained the contact it had before the temporary joint.

A recycled slot can make a newly attached joint's ID lower than its neighbour's. The restored per-body list here began with slot 8 followed by slot 9. Restoring that order when the centre was re-enabled gave 1.209078 m/s on frame two. Reconstructing it from descending IDs gave 1.929028 m/s. Maximum chain errors were under 0.00000032 m, 0.0000036 m/s and 0.00031 N on both steppers. At frame five the centre was disabled again as the pass count changed from one to four. The force getters then read four times the preceding load without applying a new impulse.

When a joint uses colour 23, its serial index determines when it runs. Removing a joint moves the last entry into the vacated index. Native [Box2D](https://github.com/erincatto/box2d/blob/v3.2.0/src/joint.c) and [Box3D](https://github.com/erincatto/box3d/blob/v0.1.0/src/joint.c) overflow loops solve the rows without collecting joint threshold events. Ordered recording reports follow those versions. Direct `box2DJointEvents` and `box3DJointEvents` still expose physical compression loads for these joints.

The [overflow probes](../../functions/tests/box-overflow.test.ts) put 20 filter joints on a dynamic hub, then attach five distance links and remove the first. Both the [planar](../../functions/tests/fixtures/overflow.b2rec) and [spatial](../../functions/tests/fixtures/overflow.b3rec) recordings change the overflow order through removal, reinsertion and a spoke disable/enable cycle. In the [native traces](../../functions/tests/fixtures/overflow.txt), the four loaded links emit no threshold reports in overflow. All four report when the hub re-enters on frame five with those links in regular colours. Both steppers matched the masks, with errors under 0.0000019 m, 0.0000086 m/s and 0.003 N. Restarts after insertion preserved the final checksums.

These controls cover finite, active pairs. Motion checks use the poses sampled at detection. Intermediate teleports, split compound proxies, previously removed joints absent from an initial image and sleeping-island migration can differ.

#### Serial contacts and impulses

The ordered graph retains a serial list of contacts in colour 23. The initial native image supplies each active contact's position in that list. A point can separate while its padded pair keeps its broadphase slot. As in the [planar](https://github.com/erincatto/box2d/blob/v3.2.0/src/constraint_graph.c) and [spatial](https://github.com/erincatto/box3d/blob/v0.1.0/src/constraint_graph.c) graphs, removal fills the vacancy with the last contact. Re-entering contacts append in increasing slot order. Snapshots retain this order and the available slots.

Use `reportContactImpulses: true` with `constraintOrder: 'box'` for per-point diagnostics. The map follows the recording capacity and starts at frame one. The initial image has no measured interval in PhysJS. With reporting off, the map is empty. The option does not change the solver or warm start.

```ts
const replay = replayBoxRecording(bytes, {
  constraintOrder: 'box',
  reportContactImpulses: true,
});
for (const point of replay.contactImpulseHistory.get(1) ?? []) {
  const { colliderA, colliderB, normalImpulse, transferredNormalImpulse, totalNormalImpulse } = point;
  console.log(colliderA, colliderB, normalImpulse, transferredNormalImpulse, totalNormalImpulse);
}
```

Each `BoxContactImpulse` gives the detection position and unit normal from A to B as world-space triples. Planar Z is zero. All three scalar readings are in N s.

| Field | Reading |
| --- | --- |
| `normalImpulse` | Final pass accumulator after relaxation and restitution. This supplies the next warm start when enabled. |
| `transferredNormalImpulse` | Sum of the normal impulses transferred across the frame. Use this for momentum balance. |
| `totalNormalImpulse` | Native manifold diagnostic. Box2D 3.2.0 sums physical transfer. [Box3D 0.1.0](https://github.com/erincatto/box3d/blob/v0.1.0/src/contact_solver.c) also counts the biased compression accumulator on every pass. |

The [tests](../../functions/tests/box-contact-overflow.test.ts) load a dynamic hub with twenty passive links, a driven distance joint and four independently filtered balls. Contacts enter in spoke order 2, 0, 3, 1. The first point separates and returns before recording, so the image has solver order 1, 0, 3, 2. The [zero-restitution](../../functions/tests/fixtures/crowded.txt) and [0.5-restitution](../../functions/tests/fixtures/crowded-bounce.txt) captures use 10 ms steps with one or four passes. Both include a paused spoke, two same-frame reactivations, three simultaneous re-entries and a released contact slot. In the 3D zero-restitution run, the first spoke transferred 0.500569 N s in frame one. The reported native total was 1.067334 N s.

Across all 62 samples both steppers stayed within 0.00000013 m, 0.0000034 m/s and 0.0008 N of the native positions, velocities and joint forces. Errors were below 0.000006 N s for the final pass, 0.0000032 N s for the native total and 0.000003 N s for the impulse estimated independently from the spoke's mass and velocity change. Restarts on the other stepper after frames 10 and 12 reproduced the final checksums and per-point readings.

#### Ordered hit events

Set `reportHitEvents: true` with `constraintOrder: 'box'` to read frame-end impacts in Box order. This adds a separate `hitEvents` list to the replay. The solver, world checksum and [ordinary PhysJS reports](COLLIDERS.md#impact-comparisons) are independent of the switch.

```ts
import { readFileSync } from 'node:fs';
import { replayBoxRecording } from '@danielsimonjr/physjs';

const replay = replayBoxRecording(readFileSync('functions/tests/fixtures/ordered-hits-2.b3rec'), {
  constraintOrder: 'box',
  reportHitEvents: true,
});
for (const hit of replay.hitEvents) {
  console.log(hit.frame, hit.shapeIdA, hit.userMaterialIdA, hit.point, hit.approachSpeed);
}
```

A hit requires at least one shape with hit events enabled. A point must approach strictly faster than the current world threshold and receive positive total normal impulse in the frame. This includes a speculative impact confirmed on a later substep. Among qualifying points, the fastest wins. A native mesh contact produces a single hit even when multiple triangles contributed to the impulse. Subscriptions for begin/end reports are independent.

- `frame` starts at one. Hits within a frame follow increasing `contactSlot`, the zero-based broadphase index. Slots can be reused. The reports include PhysJS body and collider handles, and full `shapeIdA` and `shapeIdB` bigints for bound shapes. Box3D adds `userMaterialIdA` and `userMaterialIdB` from the selected point.
- The normal points from A to B at detection. Geometry dispatch chooses the reference shape. For like shapes Box2D starts with the lower native shape index. Box3D starts with the target found by the moved proxy. The replay retains this orientation across slot reuse and restores it from the contact list of a loaded world. Older PhysJS checkpoints lack the saved orientation and use collider order for existing like-shaped spatial contacts.
- The world-space point uses the anchors at detection, translated with the centers of mass to the end of the frame. [Box2D](https://github.com/erincatto/box2d/blob/v3.2.0/src/solver.c) uses A's anchor unless B alone is static. [Box3D](https://github.com/erincatto/box3d/blob/v0.1.0/src/solver.c) averages the two translated anchors. Both point and normal are XYZ triples. `approachSpeed` measures initial relative normal speed in m/s.
- To resume from retained frame `i`, include `hitSpeedThreshold: replay.hitThresholdHistory.get(i)!` alongside the matching world snapshot and shape bindings. New shapes and subscription changes then use the correct threshold. This map follows the recording capacity. The hit list spans the complete replay. With reports disabled both are empty.

The [eight-lane controls](../../functions/tests/fixtures/ordered-hits.txt) start from empty and loaded worlds in Box2D 3.2.0 and Box3D 0.1.0. In each 10 ms frame the bodies receive prescribed velocities with one, two or four substeps. The runs change thresholds and subscriptions, temporarily disable a body and exchange two shape slots. A pair with a 12 mm gap approached at 4 m/s. Box2D confirmed a speculative hit on frame one at X = 0.522 m. Box3D required actual contact for those spheres. In another lane the moving pair's detection point was (0.5, 20) m. The first hit was at (0.530661, 20.02) m in 2D and (0.53, 20.02) m in 3D.

The [mesh recording](../../functions/tests/fixtures/ordered-hits-2.b3rec) places a horizontal capsule across a diagonal seam. It approaches at 3 m/s with spin alternating between ±2 rad/s. The faster endpoint reaches 4 m/s, so the selected material alternates between `0x8000000000000321n` and `0xfedcba9876543210n`. The [tests](../../functions/tests/box-hits.test.ts) compare 184 hits across 42 frames, including this six-frame sequence. All reported slots, shape IDs and applicable material IDs agreed. Maximum component errors were below 0.51 µm in position and 0.12 µm/s in approach speed. These bounds cover the measured scenes. Ties in approach speed, proxy allocation, recycled manifolds and differences near the threshold can change the selected point or order. Native contact generations are unavailable.

#### Simultaneous pair allocation

With `constraintOrder: 'box'`, disabling a body retires its newest contacts first. Releasing a contact returns its slot to a stack for reuse. The loaded image supplies the relative ages through each body's contact list. New pairs take slots before this step's geometric separations release their slots. Newly touching contacts compete for regular graph colours in ascending slot order, then enter the serial overflow list.

- [Box2D 3.2.0](https://github.com/erincatto/box2d/blob/v3.2.0/src/broad_phase.c) sorts new pairs by the lower shape index and then the higher one. Replay uses the shape bindings, falling back to collider handles for unbound geometry.
- [Box3D 0.1.0](https://github.com/erincatto/box3d/blob/v0.1.0/src/broad_phase.c) processes moved proxies in queue order. Ordered replay imports the static, kinematic and dynamic trees, the free node lists and the queue. It maintains this state through shape edits, transforms, body activation and integration. The tree order decides which new pair takes a free slot. PhysJS still determines candidate geometry and runs scene queries independently. The extra trees add storage proportional to the number of proxies in each retained frame. Ordinary replay skips them.

In the zero-restitution stress case, disabling and immediately re-enabling the hub in frame 14 replaces all four pairs. PhysJS reproduced spoke slots 1, 3, 2, 4 in Box2D and 4, 3, 1, 2 in Box3D. Over frames 14–16, maximum speed differences fell from 0.465 to 0.0000021 m/s in 2D and from 0.181 to 0.0000014 m/s in 3D.

The [permutation tests](../../functions/tests/box-permutations.test.ts) use the same hub geometry with four body creation orders. Three recordings per engine start with loaded contacts and one begins in an empty world. One layout has only 18 passive joints, leaving one regular colour for the four contacts. The hub is reactivated twice. Three spokes are disabled together and restored in another order. Two spokes move out to 4 m and then return in reverse command order. The last two frames use four substeps.

| Maximum absolute difference across [56 native samples](../../functions/tests/fixtures/permutations.txt) | Box2D | Box3D |
| --- | ---: | ---: |
| Position, m | 0.00000010 | 0.00000010 |
| Speed, m/s | 0.0000056 | 0.0000088 |
| Joint force, N | 0.00089 | 0.000037 |
| Last normal impulse, N s | 0.0000046 | 0.0000010 |
| Native total normal impulse, N s | 0.0000043 | 0.0000095 |

Both steppers reproduced the individual slots, allocation counts, overflow counts and event counts. Restarts after moving the spokes apart and after their return reproduced the uninterrupted checksums and impulse reports on the other stepper. The impulse comparisons start with the first recorded step. These bounds cover the tested active balls. Compound child traversal, simultaneous mesh transitions, sleeping sets and rounding near tree insertion ties can still alter the result. [Recycled slots](#native-target-pruning) have a separate multi-attachment control. Old PhysJS checkpoints without a spatial tree rebuild it from the supplied bindings and may produce a different order.

#### Recorded mixed impacts and angular response

The [comparison](../../functions/tests/box-ordered-replay.test.ts) runs [Box2D](../../functions/tests/fixtures/mixed-order.b2rec) and [Box3D](../../functions/tests/fixtures/mixed-order.b3rec) captures on both steppers. Each of six lanes has a static ball and three dynamic balls with radius 0.5 m and density 1. The joints are a grounded tether, weld, driven slider with stops, motorized pivot and two moving tethers. The last tether was added with collisions enabled after two adjacent contacts had occupied colours 0 and 1. Its imported colour is 2. Each 10 ms frame uses 4, 4, 1, 4, 2, 8 or 4 passes in sequence. The programs change contact tuning, apply loads and turn warm starting off for frame four.

The [native observations](../../functions/tests/fixtures/mixed-order.txt) include 27 notifications and 57 absences. All 84 frame decisions agreed. Native events identify the joint and frame. To estimate the first qualifying pass, independent runs repeated the preceding frames and advanced a shorter final frame with the same substep size. The slider reached the threshold on pass two instead of the first positive prefix on Box2D frame five. The other 83 timings agreed. The occupied-colour mask agreed on all 14 frames.

| Maximum absolute component differences | Five lanes without the slider | Box2D slider | Box3D slider |
| --- | ---: | ---: | ---: |
| XY position, m | <0.0000017 | <0.00011 | <0.00046 |
| XY velocity, m/s | <0.0000017 | <0.0034 | <0.017 |
| Angular velocity, rad/s | <0.0000005 | <0.00008 | <0.00048 |

The five lanes without a slider also agreed on joint force components within 0.003 N. The spatial slider has different stop prediction and [force readback](MOTION.md#box3d-010-mixed-graph-measurements). Under the first impact the native getter put 687.31 N on Z and PhysJS measured 687.31 N along the actual X travel axis.

The [populated joint captures](../../functions/tests/fixtures/embedded.json) use both stops and drive reversals. The maximum hinge speed error over 14 samples fell from 0.7142 to 0.0081 rad/s in 2D and from 0.6464 to 0.0151 rad/s in 3D. At the first stop the ordered speed was within 0.0000085 rad/s in both dimensions. In the five-frame [spatial drive capture](../../functions/tests/fixtures/link-controls.b3rec), wheel Z speed stayed within 0.00000022 rad/s and spherical Z speed within 0.0058 rad/s. Spring and stop responses still differ after the first contact.

### Common joint tuning and threshold events

`jointSettings` maps each remaining native joint ID to its final `hertz`, `dampingRatio`, `forceThreshold` and `torqueThreshold`. The reader recovers these fields from the initial image and joint creation commands. Live edits preserve the joint and its dormant drives. Drawing scale and native user data have no effect.

`jointEvents` contains at most one entry per joint per recorded step. Each entry includes `frame` (one-based), `jointId` (native), `joint` (PhysJS handle) and the measured force and torque magnitudes in N and N m. Meeting either threshold triggers a notification. A zero threshold reports even zero load on an awake solved joint. The joint remains connected. This is separate from PhysJS `breakForce` and `breakTorque` which remove a joint. The native engines test loads during their biased sweep. The default iterative solve reports its converged load, which can miss transient peaks. Entries are ordered by frame and then native joint slot. The native event contains a joint identifier. PhysJS also provides the reaction at the first qualifying substep.

The default 60 Hz and damping ratio 2 at creation preserve ordinary PhysJS stabilization. Other initial values or any explicit tuning command select [frequency-based joint recovery](MOTION.md#speed-and-contact-response). Motor budgets and travel limits still follow the PhysJS solver. Reaction reports include the recovery impulse before relaxation. Constrained stacks, changing axes and coupled motors can yield different final loads from a native simulation.

The [Box2D](../../functions/tests/fixtures/joint-response.b2rec) and [Box3D](../../functions/tests/fixtures/joint-response.b3rec) captures start a radius 0.5 m ball at x = 2.1 m on a 2 m rigid tether. Gravity is zero. The embedded joint starts at 2 Hz with a damping ratio of 0.5. Over five 20 ms steps the commands switch to 1 Hz at ratio 2, then 0 Hz, then 20 Hz at ratio 1. A second ball on a weld receives 2 N m except on the zero-load third frame. Tether force thresholds are 1, 40, 0, 1 and 300 N. Weld torque thresholds are 1, 10, 0, 10 and 1 N m. The [native rows](../../functions/tests/fixtures/joint-response.json) give tether X position and speed, welded Z spin, then event counts for each joint. [Both PhysJS steppers](../../functions/tests/box-joints.test.ts) match all six event notifications in each capture, with position differences below 10⁻⁷ m and speed differences below 1.3 × 10⁻⁷ m/s.

#### Single-sweep weld replay

`replayBoxRecording(bytes, { weldSolver: 'box' })` and `replayBoxCommands` with the same option use the recorded base frequency even at the default settings. The option applies only to welds in the recording. The default `'iterative'` keeps the ordinary PhysJS solve.

The pass groups independent welds before solving them. It assigns moving pairs to the first free dynamic colour and anchored pairs to the last available static colour. Each substep applies the previous relaxed impulses, solves once with positional bias, integrates motion and removes the bias in a second pass. The load report retains the first pass impulse. A trial step can read the saved impulse but only an accepted step can replace it. Editing the joint geometry or moving the mass frame clears its saved impulses.

The [recording tests](../../functions/tests/box-weld-threshold.test.ts) use [384 native samples](../../functions/tests/fixtures/threshold.csv) from Box2D 3.2.0 and Box3D 0.1.0. Each scene has 16 independent chains of two welds with coincident anchors. Both dynamic bodies use unit density and radius 0.5 m. The first weld fixes the first body to ground. The second attaches its neighbour. Initial x speeds or z spin rates of up to 4 m/s or 4 rad/s drive opposing, common and transmitted loads. Each 10 ms frame uses one or four substeps. Force and torque thresholds are 80 N and 4 N m times the substep count. Each chain subscribes to one of those thresholds.

| Engine | Substeps | Native events in three frames | Maximum x error (m) | Maximum angular error (rad) | Maximum linear speed error (m/s) | Maximum spin error (rad/s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Box2D | 1 | 52 | 4.36 × 10⁻⁹ | 2.13 × 10⁻⁵ | 2.02 × 10⁻⁷ | 1.52 × 10⁻⁴ |
| Box2D | 4 | 26 | 6.40 × 10⁻¹⁰ | 2.22 × 10⁻⁷ | 3.74 × 10⁻⁸ | 5.69 × 10⁻⁶ |
| Box3D | 1 | 42 | 7.35 × 10⁻⁹ | 5.34 × 10⁻⁶ | 2.27 × 10⁻⁷ | 3.93 × 10⁻⁵ |
| Box3D | 4 | 24 | 1.26 × 10⁻⁹ | 5.47 × 10⁻⁸ | 4.48 × 10⁻⁸ | 1.45 × 10⁻⁶ |

Both TypeScript and WebAssembly runs matched all 144 notifications and 240 absences. With the default iterative solve, 68 decisions differed. The single sweep here rebuilds colours from active welds only. Contacts and other joint types can change native colours and ordering. Off-centre welds use separate axis rows. The reference integrators also approximate angular motion differently. These tests measure isolated weld chains created within the command stream.

#### Loaded distance, prismatic and revolute joints

Use `constraintOrder: 'box'` when decoding a populated image. Each distance, rail or pivot in `jointState` includes `axisImpulses`. The cache stores the motor, spring, lower stop and upper stop independently. Both stops store positive magnitudes. The rigid distance impulse occupies the spring channel. The rail guide stores transverse impulses in frame A and the angular impulse in world axes. The pivot guide stores the anchor impulse in world axes and, in 3D, the two swing impulses in frame A. These last two drive quaternion derivatives. They are not themselves a world-space torque.

`getJointReaction` reads the previous load immediately after decoding, using the image's inverse substep duration. Pass `'motor'` or `'spring'` to read a single channel. The planar rail and pivot exclude their independent spring from the total, following the ordered solver's convention. The spatial rail reports signed force along its actual axis. Box3D 0.1.0 puts that component last in joint space and adds the upper-stop magnitude in its getter. The [tests](../../functions/tests/box-loaded-axis.test.ts) compare that convention separately.

Each accepted pass stores the relaxed impulses for the next pass. A changed substep duration still applies the previous impulse in full at warm start. The first projection enforces the new motor and spring caps before integration. Box3D distance joints project stops before the motor, while Box2D projects the motor first. A recorded spatial rail starting a frame exactly at its stop uses position recovery. Within that frame it keeps the hard projection for a predicted landing at the boundary. PhysJS predicts across the full travel, so a fast rail may still stop sooner than Box3D.

Changing a rail or pivot enable flag clears only its channel. Editing either local frame or moving a mass frame expires the cache. Disabled rows contribute no new solved impulses. Native distance joints can retain dormant impulses after switching to a rigid tether or disabling a loaded limit. [Box2D distance replay](#box2d-distance-replay-and-joint-reports) can preserve them explicitly. The [checkpoint procedure](#loaded-welds-and-joint-checkpoints) also applies to these joints. Earlier checkpoints without the optional fields remain valid. Switching to legacy playback expires the cache on the first accepted step.

The [Box2D](../../functions/tests/fixtures/loaded-axis.b2rec) and [Box3D](../../functions/tests/fixtures/loaded-axis.b3rec) recordings begin after a 10 ms loading step. Six lanes each have an anchored joint and two touching balls of radius 0.5 m and density 1. They cover rigid and driven distances, rails and pivots at both stops, and spatial guide frames turned 0.69 rad. Recorded frames two and three disable and restore different drives and limits. Frame four turns warm starting off. Frames five and six use two passes each with warm starting on. The [84 native samples](../../functions/tests/fixtures/loaded-axis.txt) include the loaded images, body motion, motor readback, force and occupied colours.

On the first recorded frame, dropping only the axis impulses raised maximum component velocity error from below 0.00000011 m/s to 0.1601 m/s in Box2D and 0.2090 m/s in Box3D. With restoration, both steppers matched the first frame within 0.6 µm and 0.0000006 rad/s. Across all frames the largest position, speed and spin differences stayed below 0.15 mm, 0.004 m/s and 0.016 rad/s. Motor forces and torques agreed within 0.0000003 N or N m. These bounds apply to this fixture. Overflow order, changing contact topology, moving anchors and singular swing axes can produce different results.

#### Box2D distance replay and joint reports

Ordered Box2D playback accepts two independent options. Enable `reportJointReactions` for the signed getters in `jointState` and `jointHistory`. Select `distanceReplay: 'box2d-3.2.0'` to reproduce the effect of retained impulses on motion. The default `'physical'` distance policy clears inactive channels when solved.

```ts
const replay = replayBoxRecording(bytes, {
  constraintOrder: 'box',
  reportJointReactions: true,
  distanceReplay: 'box2d-3.2.0',
});
for (const [id, state] of replay.jointHistory.get(7)!) {
  const { force, torque, motorForce, springForce } = state.nativeReaction!;
  console.log(id, force, torque, motorForce, springForce);
}
```

The [Box2D 3.2.0 distance solver](https://github.com/erincatto/box2d/blob/v3.2.0/src/distance_joint.c) applies the sum of all previous impulses at warm start. An edit can leave an impulse outside the active solve. The explicit historical mode transfers each such impulse once per warm pass. It holds the dormant value while solving the remaining channels and keeps it in `axisImpulses` for the next pass. Switching the motor off clears the motor channel. A cold start clears all channels, even if the spring has zero frequency and no projection remains. The historical mode can continue to accelerate bodies after an edit. Use the default for ordinary physical simulation.

In [run 0](../../functions/tests/fixtures/planar-reaction-0.b2rec), lane 1 switches off its distance limits on frame 5 and its spring on frame 7. The rigid link then reports 6 N of motor force. A separate rigid constraint opposes the drive, giving a net X force of −2.042 N. Default replay reads 0 N from the inactive drive and −2.198 N along X. On frame 10 the commands turn the spring frequency to zero and disable the motor and both stops. The native warm start continues to apply the last −5 N spring reading. [Run 2](../../functions/tests/fixtures/planar-reaction-2.b2rec) changes from four passes to one at frame 10. This gives −1.25 N for the same cached impulse before a cold start on frame 11 clears it.

The planar `nativeReaction` field records the following readings after relaxation. The reporting option alone leaves motion, impulses and event decisions unchanged.

- `force` contains signed X and Y force in N. `torque` contains the signed Z torque in N m. As in the native getters, prismatic and revolute totals omit the independent spring. Use `getJointReaction(world, handle, 'spring')` for that channel.
- The signed `motorForce` applies to distance and prismatic joints. `motorTorque` applies to revolute and wheel joints. `springForce` applies to distance joints. These values use the current inverse pass duration.
- `linearSeparation` and `angularSeparation` use the [Box2D getter conventions](https://github.com/erincatto/box2d/blob/v3.2.0/src/joint.c) in metres and radians. Slider and wheel separation use body A's X axis, even with a rotated guide. Pivot limits use the relative body angle. Rigid weld and slider angular error can be negative. A compliant weld reports zero on its compliant channels. Use `getJointCoordinate` or `getWheelState` for travel in the actual joint frame.
- Box2D omits torque and separation dispatch for movers and pogos. PhysJS supplies zero torque and omits the two separation fields. For a pogo use `getPogoState` for length, speed and signed impulse. Ordered replay restores the force at frame zero and on disabled bodies. In run 2 the disabled pogo holds 0.16 N s as the pass rate changes. Its force magnitude rises from 16 to 64 N without moving the body or issuing a new threshold event.

Supply both desired options when calling `decodeBoxSnapshot`. At an interior restart restore `jointState` from the matching `jointHistory` entry alongside the world and other bindings. Reports follow the same eviction policy. Earlier saved states without reports acquire them after the next recorded step.

The [native measurements](../../functions/tests/fixtures/planar-reaction.txt) cover all nine joint families in twelve independent lanes. Circles have radius 0.5 m and density 1 kg/m². Each run uses 10 ms steps, no gravity, no sleep and no CCD. Runs 0 and 1 use one and four warm passes respectively. Run 2 changes pass count and includes cold starts. All 255 native events and 177 absences matched on [both steppers](../../functions/tests/box-planar-readback.test.ts). Across 468 samples, force components stayed within 0.0011 N, torque within 0.0005 N m, and separation within 4 µm and 0.0001 rad. Restarts on the opposite backend during a disabled pogo and an inactive motor reproduced subsequent reports, events and checksums. The bounds apply to these isolated pairs. Contact order, larger offsets and coupled mechanisms can increase errors.

#### Loaded motors, wheels and bearings

Select `constraintOrder: 'box'` when opening the image. Use `getJointReaction` immediately after decoding or after a step to read signed world-space loads. Pass `'motor'`, `'spring'` or `'steering'` to read an individual channel. The previous relaxed impulses are retained in the optional `driveImpulses` array of each `jointState` entry and each retained `jointHistory` frame. Use the [same restart procedure](#loaded-welds-and-joint-checkpoints) as for welds. A legacy checkpoint without these arrays remains readable.

| Joint | Packed impulse order |
| --- | --- |
| Motor | XYZ linear drive, XYZ angular drive, XYZ linear spring, XYZ angular spring |
| Wheel | Frame A transverse Y and Z, two bearing components, spin, suspension spring and lower and upper stops, steering spring and lower and upper stops |
| Planar mover | World X and Y |
| Spatial parallel | Two quaternion bearing components in frame A |
| Spatial spherical | XYZ anchor, XYZ spring, XYZ motor, lower and upper twist stops, cone stop |

Use the arrays as read-only checkpoint data. Unused planar components are zero. Stop entries are nonnegative magnitudes. Toggling a switch clears the corresponding channel without clearing the remaining loads. Changing steering mode also clears the bearing impulses because the bearing changes between two swing directions and a single camber constraint. A moved anchor, mass frame edit or accepted legacy step expires the imported cache.

The ordered spatial solver uses a coupled three-axis spherical spring with the joint's target quaternion. It updates the swing and twist angles after motion while keeping the stop directions fixed within the frame. The ordinary iterative solver retains the shortest-arc rotation vector and refreshes both directions. A zero-angle cone uses two bilateral alignment rows in PhysJS. Their subsequent warm starts live in the graph's row cache. One native cone impulse does not determine both initial components. Opposite axes, a collapsed steering direction and switching a dormant channel can produce different results.

The [Box2D](../../functions/tests/fixtures/loaded-drives.b2rec) and [Box3D](../../functions/tests/fixtures/loaded-drives.b3rec) captures start after a 10 ms impact between two unit-density balls of radius 0.5 m in each lane. They cover all five families in the table, including simultaneous cone and twist stops and wheels with steering enabled, disabled or no spin drive. The [63 native samples](../../functions/tests/fixtures/loaded-drives.txt) include frame zero and six further 10 ms frames. Controls change on frames two and three. Warm starting is off on frame four. Frames five and six have two passes each.

Both [steppers](../../functions/tests/box-loaded-drives.test.ts) reproduced uninterrupted checksums after restarting on the other backend at frame two. On the first recorded frame, removing only the drive cache increased the velocity error above 0.21 m/s for the planar and steered spatial wheels. With the cache, all lanes except the powered unsteered spatial wheel stayed within 0.4 µm, 0.0000002 m/s and 0.0000004 rad/s per component on that frame. Across all seven samples those lanes stayed within 0.24 mm, 0.0016 m/s and 0.008 rad/s. Including the powered unsteered spatial wheel increases those bounds to 3.2 mm, 0.053 m/s and 1.18 rad/s.

Box3D 0.1.0 has three relevant differences.

- Its [wheel warm start](https://github.com/erincatto/box3d/blob/v0.1.0/src/wheel_joint.c) applies a spin impulse about each frame's Z axis when steering is off. PhysJS applies one impulse about the wheel axle by default. See [Box3D wheel replay](#box3d-wheel-replay) for the explicit historical option. The [isolated capture](../../functions/tests/fixtures/loaded-spin.b3rec) uses a free sphere with inertia π/60 kg m² and a 3 N m motor for four 10 ms passes. [Native controls](../../functions/tests/fixtures/loaded-spin.txt) reach 4.010704 rad/s with warm starting on and steering off, and 2.291831 rad/s in the three other combinations. The default PhysJS response reaches 2.291831 rad/s, consistent with the motor cap.
- Its wheel force getter puts both transverse impulses first and substitutes the lower suspension length for the lower stop impulse. The torque getter gives only the spin contribution. In lane one, the initial native X force reads −31.1335 N. PhysJS reports that guide force along Y and 56.5650 N along X.
- Its [spherical torque getter](https://github.com/erincatto/box3d/blob/v0.1.0/src/spherical_joint.c) adds the positive cone impulse and uses the B axis for twist. PhysJS uses the solver signs and the twist derivative. The initial X torque reads 5.71445 N m in Box3D and −6.29579 N m in PhysJS. The parallel joint getter can also differ because PhysJS uses the current orientations.

#### Box3D joint reaction reports

Use `reportJointReactions: true` with `constraintOrder: 'box'` for a signed, world-space comparison with Box3D 0.1.0's `b3Joint_GetConstraintForce` and `b3Joint_GetConstraintTorque`. The option adds `nativeReaction` to the initial joint image and each recorded frame. It supports all nine spatial joint families. It leaves the solver, wheel warm-start policy, physical readings and threshold decisions unchanged.

```ts
const playback = replayBoxRecording(bytes, {
  constraintOrder: 'box',
  reportJointReactions: true,
});
for (const [id, state] of playback.jointHistory.get(1)!) {
  const { force, torque } = state.nativeReaction!;
  console.log(id, force, torque);
}
```

For a comparison with [the first recording](../../functions/tests/fixtures/reaction-0.b3rec), also set `wheelReplay: 'box3d-0.1.0'` to reproduce its wheel dynamics. For a restart, enable reports in `decodeBoxSnapshot` and use its returned options with `replayBoxCommands`. Restore the matching `jointHistory` entry along with the world. The optional `bearingFrames` field preserves the hinge and parallel orientations used during preparation. Older checkpoints omit these reports. A new solve supplies the missing preparation data.

Use `getJointReaction` for physical forces and torques. Reapplying a getter vector as a load can inject energy. The [Box3D getter conventions](https://github.com/erincatto/box3d/tree/v0.1.0/src) reproduced here include these differences.

- Spherical twist uses B's axis and the cone contribution adds the positive stop magnitude. The event test uses the orientations at frame start and the biased impulses. The getter uses the orientations at frame end and the relaxed impulses.
- The hinge adds axial torque along both the prepared axis and the current axis. The hinge and parallel getters use prepared orientations to convert their two transverse impulses.
- The prismatic getter puts axial force last, adds both stop magnitudes, and rotates the angular impulse through frame A. The wheel getter also puts the axial component last. That component includes a lower suspension **length** in place of a lower stop impulse. Its result is dimensionally inconsistent. Its torque contains only the spin about frame A's Z axis.

The [four captures](../../functions/tests/fixtures/reaction.txt) measure one initial step and 18 recorded 10 ms steps on 14 independent pairs. All movable bodies are spheres of radius 0.5 m and density 1 kg/m³. Gravity, sleeping and CCD are off. Run 0 uses one warm pass, run 1 four warm passes, and run 2 one cold pass. Run 3 changes between one, two and four passes and turns warm starting off and back on. The first six pairs exercise spherical motor reversals, stops, a tilted axis, a free support and a spring. The other eight cover the remaining families.

In lane 0 a 2 N m motor pushes against the cone at 0.15 rad. At the end of frame 1 the physical torque is approximately zero and the native getter reads 4 N m. To measure the trigger, the probe repeated the initial step and frame 1 with 23 successive threshold choices per configuration. Box3D reported an event up to 4.05613708 N m with one warm pass and 5.2265625 N m with four. Increasing either threshold by 0.000016 N m suppressed the event. Both [PhysJS steppers](../../functions/tests/box-joint-readback.test.ts) reproduced all 18 [trigger intervals](../../functions/tests/fixtures/reaction-peaks.txt) within 0.0018 N m. The event API gives the ID only, so this comparison bounds the peak over the passes.

Ordered replay matched all 196 native notifications and 812 absences after load. Using the physical compression torque in the live event query changed 60 decisions. Across 1,064 samples, maximum component differences were below 0.00016 N, 0.006 N m and 0.00043 rad/s. A cross-backend restart on frame 6 of run 3 preserved all subsequent readings, events and the final checksum. In the earlier [contact capture](../../functions/tests/fixtures/loaded-drives.txt), the maximum differences over 42 spatial samples rose to 0.18 N and 0.04 N m. These bounds apply to the measured mechanisms. A zero-angle cone has two alignment rows in PhysJS, so a single native cone channel cannot reproduce its load. Nearly reversed axes and different solver or contact order can also change the result.

#### Box3D wheel replay

For physically torque-limited wheels, keep the default `wheelReplay: 'physical'`. To reproduce the additional angular impulse of Box3D 0.1.0 on a recorded mechanism, set both options below. This historical behavior can exceed the motor's torque cap, even when a command has just set the cap to zero. It applies only to ordered replay of Box3D files. Ordinary simulation, Box2D and the other joint families keep their existing behavior.

```ts
const playback = replayBoxRecording(bytes, {
  constraintOrder: 'box',
  wheelReplay: 'box3d-0.1.0',
});
for (const sample of playback.wheelWarmStarts) {
  console.log(sample.frame, sample.substep, sample.jointId, sample.extraAngularImpulse);
}
```

The historical mode follows three wheel rules.

- With steering off, warm starting adds the cached spin impulse along frame A's Z axis as well as the ordinary spin impulse along frame B's Z axis. `wheelWarmStarts` records each nonzero addition as a world-space angular impulse on B in N m s. A dynamic A receives its opposite. Frame and substep numbers start at one. The list spans the replay and is empty in the default mode. The solver still projects the ordinary motor impulse to its current cap. `getJointReaction(world, joint, 'motor')` and the compression-phase torque threshold use the motor channel alone.
- Enabling or disabling steering resets the bearing impulses. The historical mode retains the steering spring and stop impulses while steering is disabled. They are inactive and available again after re-enabling steering. Cold starting clears the previous frame's impulses. Subsequent substeps can still warm start within the frame.
- At exactly a suspension stop, the first pass uses the recorded joint's soft recovery. This affects the release from a loaded stop after a direction change.

For a restart, pass these options to `decodeBoxSnapshot`. Its returned bindings include `wheelReplay`. Restore the world and `jointState: replay.jointHistory.get(i)` along with the other matching frame bindings. The diagnostics list is output only. Reapplying it at restart would double-count the extra impulse.

The [first capture](../../functions/tests/fixtures/wheel-reversal-0.b3rec) starts one 10 ms step after loading eight wheels. Each wheel is a unit-density sphere of radius 0.5 m with inertia π/60 kg m². The first motor targets +100 rad/s with a 3 N m cap. On the first recorded frame, the speed rises from 0.572958 to 1.718873 rad/s. The 0.03 N m s of extra impulse brings the actual average torque to 6 N m while the getter reads 3 N m. Physical replay reaches 1.145916 rad/s. With two mobile bodies, reversing the drive on frame 2 leaves relative speed unchanged for one step because the old impulse cancels the reversed drive.

The [four recordings](../../functions/tests/fixtures/wheel-reversal.txt) cover one, two or four passes, changing caps and targets, a rotated local axle, steering at both stops and travel limits of ±27 mm. Both [steppers](../../functions/tests/box-wheel-replay.test.ts) matched 466 native joint notifications and 110 absences after load. Physical replay differed on 13 decisions. Across 608 samples, the historical mode matched relative spin speed within 0.000012 rad/s, angular velocity components within 0.000026 rad/s, steering angle within 1 μrad and spin torque within 0.000045 N m. The largest suspension position difference was below 6 nm. Restoring a checkpoint while steering was disabled preserved the later reactions, diagnostics and final checksum on the other stepper.

These bounds apply to isolated spheres with centred anchors. In the earlier [loaded drive capture](../../functions/tests/fixtures/loaded-drives.b3rec), the powered unsteered wheel contacts another sphere. Over seven samples, the largest angular velocity component difference across those two bodies fell from 1.1723 to below 0.00011 rad/s. Position differed by up to 0.123 mm and linear velocity by under 0.000022 m/s.

The native joint event API supplies IDs only. Torque and substep values in replay are PhysJS measurements. The [optional joint reports](#box3d-joint-reaction-reports) reproduce the separate native wheel getter conventions. Large camber, contacts, asymmetric inertia or offsets can change the response.

#### Loaded welds and joint checkpoints

Pass `weldSolver: 'box'` or `constraintOrder: 'box'` to `decodeBoxSnapshot` or `replayBoxRecording` to import the previous relaxed weld impulses. The decoded image also exposes the last weld reaction through `getJointReaction`, using the image's inverse substep duration. Only ordered replay imports the additional axis and drive families described above. Starting from a world decoded with the default `'iterative'` option leaves the first weld sweep cold even if you switch to `'box'` later.

Every replay returns `jointState` for the final command position and `jointHistory` for each retained frame. Each is keyed by stored native joint ID, with an additional outer frame index in `jointHistory`. They preserve all nine joint families in each dimension, including disabled motors, stops and springs, edited local frames, collision settings, event thresholds, tuning and the planar pogo's integrated state. A weld's optional `weldImpulses` contains its last relaxed XYZ linear and XYZ angular impulses on body B, in N s and N m s. The three unused planar components are zero. Treat the control arrays as opaque, read-only data. Unchanged records can be shared between frames.

For an interior checkpoint, seek the world and supply the corresponding joint state along with the other bindings from that same frame. This example uses a weld recording with constant body and collider bindings. `tailBytes` contains the commands following the retained frame.

```ts
const initial = decodeBoxSnapshot(bytes, { weldSolver: 'box' });
const replay = replayBoxCommands(bytes, initial.world, initial);
seekFrame(replay.world, replay.history, frame);
const resumed = replayBoxCommands(tailBytes, replay.world, {
  ...initial,
  jointState: replay.jointHistory.get(frame)!,
});
```

Changing topology, filters, mass frames, subscriptions or world settings requires the corresponding checkpoint bindings too. A complete local world snapshot alone omits the native bindings. `jointHistory` follows recording capacity and drops evicted frames. An explicit wake or a spring tuning command preserves the previous relaxed impulse. A warm-start toggle applies at the start of the recorded step. Later substeps within the step can still reuse relaxed weld impulses. The relaxation pass evaluates spring targets at the integrated pose, while threshold reports keep the first biased load.

The [2D](../../functions/tests/fixtures/weld-checkpoint-1-1.b2rec) and [3D](../../functions/tests/fixtures/weld-checkpoint-1-1.b3rec) captures start after a 10 ms loading step. Eight independent two-weld chains per capture have coincident anchors, unit density balls of radius 0.5 m and initial speed or spin of magnitude 4. Six chains have rigid welds and two use 3 Hz springs with damping ratio 0.5. The first commands wake the joints and reapply the spring frequency. The [native rows](../../functions/tests/fixtures/weld-checkpoint.txt) cover one or four substeps, with warm starting active throughout or disabled for the first recorded step. Each row gives the public joint reaction, event status and body B motion. Frame zero contains the preceding step's measurements and emits no new replay event.

Across eight recordings the [tests](../../functions/tests/box-joint-checkpoint.test.ts) matched all 82 notifications and 430 absences on both steppers. In the one-substep warm recordings, omitting the initial impulses changed eight planar and ten spatial event decisions. The maximum rigid-body speed difference rose from under 0.000003 m/s to 1.17 m/s. With restoration, the largest component errors over all eight recordings were below 0.00000018 m in position, 0.0000026 m/s in speed and 0.00031 rad/s in spin. Dividing the retained relaxed impulses by the substep duration matched native readback within 0.0002 N and 0.0018 N m. Interior restarts on the other stepper reproduced uninterrupted checksums. The probes use isolated chains. They do not establish these bounds for off-centre constraints, mixed contacts or changes to the native graph order.

### Distance joint recordings

The decoder handles creating and removing distance joints, changing their length, and enabling and retuning springs, travel limits and motors. It converts the two recorded local anchors to world anchors at creation. The native spring switch selects variable-length behavior. While disabled, the motor and limit settings are retained for later activation.

The [planar](../../functions/tests/fixtures/tether.b2rec) and [spatial](../../functions/tests/fixtures/tether.b3rec) captures fix the first anchor at x = 1 m and start a radius 0.5 m ball at x = 3 m. Gravity is zero. The first frame holds a rigid length of 2 m. In frame two, the recorded limits (3, 1) are reordered to [1, 3] m by both native engines and PhysJS. A zero-hertz spring with bounds of −40 and 30 N permits changing the length with a −0.5 m/s drive capped at 100 N. Frame three switches the rest length to 1.975 m and reverses the drive to 0.25 m/s. Frame four removes the joint. Using 50 ms frames and two substeps, both native engines measured x positions of 3, 2.974999905, 2.987499952, 3 and 3.012500048 m. [Both PhysJS steppers](../../functions/tests/box-recording.test.ts) matched to 0.1 μm. This experiment checks switching and velocity control without spring oscillation.

### Checkpoint encoding and pose costs

The format 1 writer encodes ASCII keys directly into the output buffer. Non-ASCII keys use UTF-8. The checksum covers only the written range. Poses with the canonical identity rotation use the same values as the normal MathTS quaternion path, including the sign of zero. Each result has independent arrays.

An eight-recording comparison on the revision in PR 194 covered 224 frames per backend and 3,913,794 bytes. All frame bytes and end checksums matched after both optimizations. The median CPU time for replay on both backends together fell from 1,635.3 to 1,237.4 ms in eight paired rounds with Bun 1.4.2 on a shared Linux runner. On a later tree that included the sensor changes, six paired rounds showed an 11.4% reduction. These timings include warm-up effects and collection costs. They apply to these captures only.

### Spatial simplex projection

A candidate simplex edge in GJK requires a single scalar projection. The solver retains the MathTS vector products and the determinant test, then solves the one-entry Gram system directly. Nonfinite inputs still go through the general path. The spatial closest point, both witnesses and simplex membership matched the general solve in 8,192 generated pair comparisons, including 1,432 overlaps.

Four paired Box3D edge-impact replays used 39.078 CPU seconds in aggregate before the change and 28.779 s afterwards. The checks compared 18 frames including warm-ups, 16 event reports and five world checksums on both backends. This 26.35% reduction describes the two recorded worlds and both steppers on the test host. Scheduling contention, allocation and compilation can change the timings in other runs.
