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

Use only trusted, compatible local snapshots. Treat the frame list and its buffers as read-only. Application objects, external callbacks, random sources and external subsystem state must be captured separately by the caller.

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

## Box command recordings

`inspectBoxRecording(bytes)` reads the header and counts framed commands and steps. `replayBoxCommands(bytes, initial, options)` executes supported commands on a private copy of a matching PhysJS world. Both accept a Uint8Array (including a Node Buffer) or ArrayBuffer. Use trusted local recordings only. A large file can request significant amounts of computation and memory.

```ts
import { readFileSync } from 'node:fs';
import { createWorld, inspectBoxRecording, replayBoxCommands, seekFrame } from '@danielsimonjr/physjs';

const bytes = readFileSync('functions/tests/fixtures/capture.b3rec');
const { dims, frames } = inspectBoxRecording(bytes);
const initial = createWorld({ dims, solver: { sleeping: false } });
const { world, history, bodies } = replayBoxCommands(bytes, initial, { capacity: frames + 1 });
seekFrame(world, history, 3);
console.log(world.time, bodies.get(4294967297n));
```

The native snapshot at the start of the file is opaque. Supply the corresponding starting poses, geometry and world settings in `initial`. For bodies that already exist when recording starts, pass `bodies: new Map([[storedId, handle]])` in the options. Use the full unsigned 64-bit value from the native `StoreBodyId` as a bigint. New body IDs and circle or sphere shape IDs are mapped automatically. The returned maps describe the final world. Rewinding the history does not rewind these maps. Frame zero precedes the first command. Each native step adds one sample after all its substeps. Applied loads persist across those substeps. Set `advance` to use a custom synchronous PhysJS stepper. By default the history retains up to 600 frames.

Supported streams use little-endian single-precision positions, metres, and the command framing from [Box2D 3.2.0 format 3.13](https://github.com/erincatto/box2d/blob/v3.2.0/src/recording_ops.inl) or [Box3D 0.1.0 format 2.2](https://github.com/erincatto/box3d/blob/v0.1.0/src/recording_ops.inl). Both have a one-byte opcode and a three-byte payload length. The reader bounds each payload separately and stops before the Box3D geometry registry.

- Supported operations include gravity, motion locks, hit thresholds and recycling changes, active body creation and destruction, transforms, velocities, damping, gravity scale, forces, torques, impulses, sleep, and creating or removing circles and spheres. Each frame can request 1–1024 substeps.
- Native solver internals, state hashes, per-body sleeping thresholds, safety factors, native overlap subscriptions, custom data and display metadata do not drive PhysJS. The returned `hashes` contain the recorded values for comparison with native tools. Use PhysJS checksums for PhysJS replay.
- Default all-bit masks map to all 32 PhysJS bits. Other masks must fit 32 bits. Unsupported filters, deferred mass updates, native bullet bodies, unsupported opcodes such as joint creation and malformed payloads cause a diagnostic with the opcode and byte offset. Commands are evaluated with PhysJS contact, mass and integration rules. Full native snapshot restoration and general geometry registry import remain open.

### Independent captures

[Tests](../../functions/tests/box-recording.test.ts) read six binary files produced directly by the native libraries. The two `impact` captures repeat the [hit experiment](COLLIDERS.md#impact-comparisons) with a 2.5 m/s threshold and a Z-axis rotation lock on the second body. In 3D the first body also has its X rotation locked at creation. Both engines and PhysJS report one hit at 4 m/s. The `capture` pair starts before creating a body. The `bound` pair starts after creation. The [measured positions and velocities](../../functions/tests/fixtures/box-frames.json) are identical between the two runs of each engine.

To reproduce the captures, disable sleep and start with zero gravity. Use one dynamic circle or sphere of radius 0.5 m and density 2 at the origin with +X speed 1 m/s and zero friction. Set gravity to −2 m/s² along Y, set the recycling distance to 0.02 m and disable recycling on the body. Step five times at 0.02 s with two substeps. Before steps 2–5 respectively, set velocity to (2, −1), apply +1.75 N s along X at the centre, set gravity scale to 0.5, then apply +4 N along Y at the centre. Leave all Z components zero. Save the recording after the fifth step. The tests check each X and Y sample within 3e−8 m and 2e−7 m/s on both PhysJS backends. This experiment exercises command translation and free motion. It does not compare constrained trajectories.
